from celery import shared_task
from django.db import transaction
from django.utils import timezone
from assets.models import Target
from findings.models import Finding
from remediation.models import StatusEvent
from .models import Scan
from .scanners import run_nmap, run_zap


@shared_task(bind=True, max_retries=0)
def run_scan(self, scan_id):
    scan = Scan.objects.select_related("target").filter(pk=scan_id).first()
    if scan is None:
        return {"error": "scan record not found"}
    target = scan.target
    lab_ok = (
        target.enabled
        and target.target_type == Target.TargetType.LAB
        and target.slug in {"juice-shop", "dvwa"}
        and target.authorized_lab
    )
    live_ok = (
        target.enabled
        and target.target_type == Target.TargetType.LIVE
        and target.authorization_confirmed
        and target.authorization_confirmed_at is not None
        and len((target.authorization_note or "").strip()) >= 8
    )
    if not scan.authorized or not (lab_ok or live_ok):
        scan.status = Scan.Status.FAILED
        scan.error_summary = "Target authorization or scope validation failed."
        scan.finished_at = timezone.now()
        scan.save(update_fields=["status", "error_summary", "finished_at"])
        return {"error": scan.error_summary}

    if (
        scan.profile not in {"baseline", "active"}
        or not scan.scanners
        or not set(scan.scanners).issubset({"nmap", "zap"})
    ):
        scan.status = Scan.Status.FAILED
        scan.error_summary = "Invalid scanner configuration."
        scan.finished_at = timezone.now()
        scan.save(update_fields=["status", "error_summary", "finished_at"])
        return {"error": scan.error_summary}

    if scan.profile == Scan.Profile.ACTIVE and (
        "zap" not in scan.scanners or not scan.active_confirmation
    ):
        scan.status = Scan.Status.FAILED
        scan.error_summary = "Active-scan confirmation is missing."
        scan.finished_at = timezone.now()
        scan.save(update_fields=["status", "error_summary", "finished_at"])
        return {"error": scan.error_summary}

    scan.status = Scan.Status.RUNNING
    scan.started_at = timezone.now()
    scan.save(update_fields=["status", "started_at"])
    results = {"nmap": [], "zap": []}
    try:
        for scanner in scan.scanners:
            if scanner == "nmap":
                observations = run_nmap(scan.target)
            elif scanner == "zap":
                observations = run_zap(scan.target, active=(scan.profile == Scan.Profile.ACTIVE), scan_id=scan.pk)
            else:
                raise RuntimeError("Unknown scanner profile rejected by worker.")
            results[scanner] = observations

        with transaction.atomic():
            for scanner, observations in results.items():
                for item in observations:
                    if item.get("source") != scanner:
                        raise RuntimeError("Scanner provenance mismatch.")
                    finding, created = Finding.objects.get_or_create(
                        fingerprint=item["fingerprint"],
                        defaults={
                            "target": scan.target,
                            "source_scan": scan,
                            "source": scanner,
                            "title": item["title"],
                            "category": item.get("category", ""),
                            "severity": item.get("severity", "Informational"),
                            "cvss_score": item.get("cvss_score"),
                            "cvss_source": item.get("cvss_source", ""),
                            "url": item.get("url", ""),
                            "recommendation": item.get("recommendation", ""),
                            "evidence": item.get("evidence", ""),
                        },
                    )
                    if created:
                        StatusEvent.objects.create(finding=finding, from_status="", to_status=Finding.Status.OPEN, note=f"First observed by {scanner}.")
                    else:
                        previous = finding.status
                        finding.source_scan = scan
                        finding.title = item["title"]
                        finding.severity = item.get("severity", finding.severity)
                        finding.cvss_score = item.get("cvss_score")
                        finding.cvss_source = item.get("cvss_source", "")
                        finding.evidence = item.get("evidence", "")
                        finding.url = item.get("url", "")
                        finding.recommendation = item.get("recommendation", "")
                        finding.last_seen_at = timezone.now()
                        if previous in {Finding.Status.FIXED, Finding.Status.VERIFIED}:
                            finding.status = Finding.Status.OPEN
                        finding.save()
                        if previous != finding.status:
                            StatusEvent.objects.create(finding=finding, from_status=previous, to_status=finding.status, note="The same fingerprint reappeared in a completed scan; reopened for review.")
            observed_fingerprints = {
                scanner: {
                    item["fingerprint"]
                    for item in results.get(scanner, [])
                }
                for scanner in scan.scanners
            }

            fixed_findings = Finding.objects.filter(
                target=scan.target,
                status=Finding.Status.FIXED,
                source__in=scan.scanners,
            )

            for finding in fixed_findings:
                if observed_fingerprints.get(finding.source) and finding.fingerprint not in observed_fingerprints[finding.source]:
                    finding.status = Finding.Status.VERIFIED
                    finding.save(update_fields=["status"])
                    StatusEvent.objects.create(
                        finding=finding,
                        from_status=Finding.Status.FIXED,
                        to_status=Finding.Status.VERIFIED,
                        note=f"Not detected by {finding.source} in completed scan #{scan.pk}.",
                    )

            scan.results = results
            scan.status = Scan.Status.COMPLETED
            scan.finished_at = timezone.now()
            scan.error_summary = ""
            scan.save(update_fields=["results", "status", "finished_at", "error_summary"])
        return {"scan_id": scan.pk, "status": scan.status, "observation_count": sum(len(v) for v in results.values())}
    except Exception as exc:
        scan.status = Scan.Status.FAILED
        scan.finished_at = timezone.now()
        scan.error_summary = f"{type(exc).__name__}: {str(exc)[:190]}"
        scan.save(update_fields=["status", "finished_at", "error_summary"])
        raise

