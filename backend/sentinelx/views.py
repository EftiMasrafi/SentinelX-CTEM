
import json
import ipaddress
import socket
from urllib.parse import urlparse

from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_http_methods

from assets.models import Target
from findings.models import Finding
from remediation.models import FindingReviewEvent, StatusEvent
from scans.models import Scan
from scans.tasks import run_scan


@ensure_csrf_cookie
def csrf_token_view(request):
    return JsonResponse({"csrfToken": get_token(request)})


@require_http_methods(["GET", "POST"])
def targets_view(request):
    if request.method == "GET":
        rows = Target.objects.filter(enabled=True).order_by("name")
        local_urls = {
            "juice-shop": "http://127.0.0.1:3001/",
            "dvwa": "http://127.0.0.1:8081/",
        }
        return JsonResponse({
            "targets": [
                {
                    "id": row.pk,
                    "slug": row.slug,
                    "name": row.name,
                    "kind": row.kind,
                    "target_type": row.target_type,
                    "local_url": local_urls.get(row.slug, ""),
                    "findings": row.findings.count(),
                }
                for row in rows
                if row.target_type == Target.TargetType.LAB
                or (request.user.is_authenticated and request.user.is_staff and row.authorization_confirmed)
            ]
        })

    if not request.user.is_authenticated or not request.user.is_active or not request.user.is_staff:
        return JsonResponse({"error": "Staff login required."}, status=403)

    if request.content_type != "application/json":
        return JsonResponse({"error": "JSON required."}, status=415)

    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Invalid JSON."}, status=400)

    if not isinstance(data, dict):
        return JsonResponse({"error": "JSON object required."}, status=400)

    raw_url = data.get("url", "")
    note = data.get("authorization_note", "")
    if not isinstance(raw_url, str) or not isinstance(note, str):
        return JsonResponse({"error": "URL and authorization note must be text."}, status=400)
    note = note.strip()

    if data.get("authorization_confirmed") is not True or not 8 <= len(note) <= 500:
        return JsonResponse({"error": "Explicit authorization confirmation and an 8-500 character note are required."}, status=400)

    try:
        parsed = urlparse(raw_url.strip())
        hostname = (parsed.hostname or "").lower().rstrip(".")
        if parsed.scheme not in {"http", "https"} or not hostname:
            raise ValueError("Invalid URL.")
        if parsed.username or parsed.password or parsed.query or parsed.fragment or parsed.path not in {"", "/"}:
            raise ValueError("Only a website origin URL is accepted.")
        port = parsed.port or (443 if parsed.scheme == "https" else 80)
        if port not in {80, 443, 8080, 8443} or "." not in hostname:
            raise ValueError("Unsupported hostname or port.")
        try:
            ipaddress.ip_address(hostname)
            raise ValueError("IP-address targets are not accepted.")
        except ValueError as exc:
            if str(exc) == "IP-address targets are not accepted.":
                raise
        addresses = {
            item[4][0]
            for item in socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
        }
        if not addresses or any(not ipaddress.ip_address(address).is_global for address in addresses):
            raise ValueError("Target must resolve only to public IP addresses.")
    except (ValueError, OSError) as exc:
        return JsonResponse({"error": str(exc) or "Invalid URL or DNS resolution failed."}, status=400)

    slug = slugify(hostname)[:70]
    if not slug or Target.objects.filter(slug=slug).exists():
        return JsonResponse({"error": "A target with this hostname already exists."}, status=409)

    target = Target.objects.create(
        slug=slug,
        name=hostname,
        base_url=f"{parsed.scheme}://{hostname}:{port}/",
        kind="Website",
        target_type=Target.TargetType.LIVE,
        authorized_lab=False,
        enabled=True,
        authorization_confirmed=True,
        authorization_note=note,
        authorization_confirmed_at=timezone.now(),
    )

    return JsonResponse({
        "created": True,
        "id": target.pk,
        "name": target.name,
        "target_type": target.target_type,
    }, status=201)


def serialize_scan(scan):
    return {
        "id": scan.pk,
        "target": scan.target.name,
        "target_slug": scan.target.slug,
        "scanners": scan.scanners,
        "profile": scan.profile,
        "status": scan.status,
        "results": scan.results,
        "error_summary": scan.error_summary,
        "created_at": scan.created_at.isoformat(),
        "started_at": (
            scan.started_at.isoformat() if scan.started_at else None
        ),
        "finished_at": (
            scan.finished_at.isoformat() if scan.finished_at else None
        ),
    }


@require_http_methods(["GET", "POST"])
def scans_view(request):
    if request.method == "GET":
        scans = (
            Scan.objects.select_related("target")
            .order_by("-created_at")[:20]
        )

        return JsonResponse({
            "scans": [serialize_scan(scan) for scan in scans]
        })

    if request.content_type != "application/json":
        return JsonResponse(
            {"error": "Content-Type must be application/json."},
            status=415,
        )

    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Invalid JSON body."}, status=400)

    if not isinstance(data, dict):
        return JsonResponse({"error": "JSON body must be an object."}, status=400)

    if not request.user.is_authenticated or not request.user.is_active or not request.user.is_staff:
        return JsonResponse({"error": "Staff login required."}, status=403)

    target_slug = data.get("target")
    if not isinstance(target_slug, str):
        return JsonResponse({"error": "A valid target slug is required."}, status=400)

    target = Target.objects.filter(slug=target_slug, enabled=True).first()
    if target is None:
        return JsonResponse({"error": "Target is not registered or enabled."}, status=404)

    if target.target_type == Target.TargetType.LAB:
        if target.slug not in {"juice-shop", "dvwa"} or not target.authorized_lab:
            return JsonResponse({"error": "Only the seeded authorized lab targets are allowed."}, status=403)
    elif target.target_type == Target.TargetType.LIVE:
        if not target.authorization_confirmed or not target.authorization_confirmed_at or len(target.authorization_note.strip()) < 8:
            return JsonResponse({"error": "Live target authorization record is incomplete."}, status=403)
    else:
        return JsonResponse({"error": "Unsupported target type."}, status=403)

    profile = data.get("profile", "baseline")
    if profile not in {"baseline", "active"}:
        return JsonResponse({"error": "Profile must be baseline or active."}, status=400)

    scanners = data.get("scanners", ["nmap", "zap"])
    if (
        not isinstance(scanners, list)
        or not scanners
        or any(not isinstance(scanner, str) for scanner in scanners)
        or len(scanners) != len(set(scanners))
        or any(scanner not in {"nmap", "zap"} for scanner in scanners)
    ):
        return JsonResponse(
            {"error": "Scanners must be a non-empty list containing nmap and/or zap."},
            status=400,
        )

    active_confirmation = data.get("active_confirmation") is True
    if profile == "active" and ("zap" not in scanners or not active_confirmation):
        return JsonResponse({"error": "Active ZAP requires ZAP selection and separate confirmation."}, status=400)

    scan = Scan.objects.create(
        target=target,
        scanners=scanners,
        profile=profile,
        authorized=True,
        active_confirmation=active_confirmation,
        status=Scan.Status.QUEUED,
    )

    # Dispatch only after the database transaction commits.
    transaction.on_commit(
        lambda scan_id=scan.pk: run_scan.delay(scan_id)
    )

    return JsonResponse(
        {
            "message": "Baseline scan queued successfully.",
            "scan": serialize_scan(scan),
        },
        status=202,
    )


@require_http_methods(["GET"])
def scan_detail_view(request, scan_id):
    scan = (
        Scan.objects.select_related("target")
        .filter(pk=scan_id)
        .first()
    )

    if scan is None:
        return JsonResponse({"error": "Scan not found."}, status=404)

    return JsonResponse({"scan": serialize_scan(scan)})


@require_http_methods(["GET"])
def findings_view(request):
    findings = Finding.objects.select_related("target").order_by(
        "-last_seen_at"
    )

    target_slug = request.GET.get("target")
    if target_slug:
        findings = findings.filter(target__slug=target_slug)

    rows = findings[:100]

    return JsonResponse({
        "findings": [
            {
                "id": item.pk,
                "target": item.target.name,
                "target_slug": item.target.slug,
                "source": item.source,
                "title": item.title,
                "category": item.category,
                "severity": item.severity,
                "cvss_score": item.cvss_score,
                "url": item.url,
                "recommendation": item.recommendation,
                "evidence": item.evidence,
                "status": item.status,
                "is_false_positive": item.is_false_positive,
                "analyst_note": item.analyst_note,
                "last_seen_at": item.last_seen_at.isoformat(),
            }
            for item in rows
        ]
    })


@require_http_methods(["POST"])
def auth_login_view(request):
    from django.contrib.auth import authenticate, login

    if request.content_type != "application/json":
        return JsonResponse({"error": "Content-Type must be application/json."}, status=415)

    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Invalid JSON."}, status=400)

    if not isinstance(data, dict):
        return JsonResponse({"error": "JSON object required."}, status=400)

    user = authenticate(
        request,
        username=data.get("username", ""),
        password=data.get("password", ""),
    )

    if user is None or not user.is_active or not user.is_staff:
        return JsonResponse({"error": "Invalid credentials or staff access required."}, status=403)

    login(request, user)
    return JsonResponse({"authenticated": True, "username": user.username})


@require_http_methods(["POST"])
def auth_logout_view(request):
    from django.contrib.auth import logout
    logout(request)
    return JsonResponse({"authenticated": False})


@require_http_methods(["GET"])
def auth_me_view(request):
    user = request.user
    return JsonResponse({
        "authenticated": user.is_authenticated,
        "username": user.username if user.is_authenticated else None,
        "is_staff": bool(user.is_authenticated and user.is_staff),
    })

@require_http_methods(["POST"])
def finding_review_view(request, finding_id):

    if not request.user.is_authenticated or not request.user.is_active or not request.user.is_staff:
        return JsonResponse({"error": "Staff login required."}, status=403)

    if request.content_type != "application/json":
        return JsonResponse({"error": "JSON required."}, status=415)

    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Invalid JSON."}, status=400)

    if not isinstance(data, dict):
        return JsonResponse({"error": "JSON object required."}, status=400)

    with transaction.atomic():
        try:
            finding = Finding.objects.select_for_update().get(pk=finding_id)
        except Finding.DoesNotExist:
            return JsonResponse({"error": "Finding not found."}, status=404)

        if finding.target.target_type != Target.TargetType.LAB or not finding.target.enabled or not finding.target.authorized_lab:
            return JsonResponse({"error": "Target is not authorized for review."}, status=403)
        if "status" in data and "is_false_positive" not in data:
            new_status = data.get("status")
            note = data.get("note", "")

            if new_status not in ["Open", "In Progress", "Fixed"]:
                return JsonResponse({"error": "Invalid status."}, status=400)
            if not isinstance(note, str) or len(note) > 500:
                return JsonResponse({"error": "Invalid note."}, status=400)

            old_status = finding.status
            if old_status != new_status:
                finding.status = new_status
                finding.analyst_note = note
                finding.save(update_fields=["status", "analyst_note"])
                StatusEvent.objects.create(
                    finding=finding,
                    from_status=old_status,
                    to_status=new_status,
                    note=note,
                )

            return JsonResponse({"updated": True, "status": finding.status})

        if data.get("is_false_positive") is True and "status" not in data:
            note = data.get("note", "")
            if not isinstance(note, str) or not 8 <= len(note.strip()) <= 500:
                return JsonResponse({"error": "Note must contain 8-500 characters."}, status=400)

            if not finding.is_false_positive:
                finding.is_false_positive = True
                finding.analyst_note = note.strip()
                finding.save(update_fields=["is_false_positive", "analyst_note"])
                FindingReviewEvent.objects.create(
                    finding=finding,
                    reviewer=request.user,
                    action="false_positive_marked",
                    note=note.strip(),
                )

            return JsonResponse({"updated": True, "is_false_positive": True})

    return JsonResponse({"error": "Provide one valid review action."}, status=400)






