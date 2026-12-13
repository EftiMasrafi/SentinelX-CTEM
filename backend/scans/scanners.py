
import hashlib
import ipaddress
import re
import socket
import subprocess
import time
from urllib.parse import urlparse

from defusedxml import ElementTree as SafeET
from django.conf import settings


class TargetScopeError(RuntimeError):
    pass


FIXED_TARGETS = {
    "juice-shop": "http://juice-shop:3000/",
    "dvwa": "http://dvwa:80/",
}

FIXED_PORTS = {
    "juice-shop": "3000",
    "dvwa": "80",
}


def resolve_seeded_target(target):
    expected_url = FIXED_TARGETS.get(target.slug)

    if (
        not target.enabled
        or not target.authorized_lab
        or expected_url is None
        or target.base_url != expected_url
    ):
        raise TargetScopeError(
            "Target is not an exact seeded local lab record."
        )

    parsed = urlparse(expected_url)

    if parsed.scheme != "http" or parsed.hostname not in {
        "juice-shop",
        "dvwa",
    }:
        raise TargetScopeError("Unexpected target URL configuration.")

    try:
        resolved = socket.gethostbyname(parsed.hostname)
        address = ipaddress.ip_address(resolved)
        lab_network = ipaddress.ip_network(
            settings.SENTINELX_LAB_CIDR,
            strict=False,
        )
    except (OSError, ValueError) as exc:
        raise TargetScopeError(
            "The seeded lab target did not resolve inside "
            "the configured Docker lab network."
        ) from exc

    if address not in lab_network:
        raise TargetScopeError(
            "Resolved target is outside the internal lab network."
        )

    return expected_url, str(address)



def resolve_scan_target(target):
    if target.target_type == "lab":
        url, address = resolve_seeded_target(target)
        return url, address, int(FIXED_PORTS[target.slug]), urlparse(url).hostname

    if (
        target.target_type != "live"
        or not target.enabled
        or not target.authorization_confirmed
        or not target.authorization_confirmed_at
        or len((target.authorization_note or "").strip()) < 8
    ):
        raise TargetScopeError("Live target authorization is missing or incomplete.")

    parsed = urlparse(target.base_url)
    hostname = (parsed.hostname or "").lower().rstrip(".")
    port = parsed.port or (443 if parsed.scheme == "https" else 80)

    if (
        parsed.scheme not in {"http", "https"}
        or not hostname
        or parsed.username or parsed.password
        or parsed.query or parsed.fragment
        or parsed.path not in {"", "/"}
        or port not in {80, 443, 8080, 8443}
        or hostname != (target.name or "").lower()
    ):
        raise TargetScopeError("Live target URL is outside the registered origin.")

    try:
        ipaddress.ip_address(hostname)
        raise TargetScopeError("IP-address targets are not allowed.")
    except ValueError as exc:
        if "IP-address targets" in str(exc):
            raise

    try:
        addresses = {
            item[4][0]
            for item in socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
        }
        if not addresses or any(
            not ipaddress.ip_address(address).is_global
            for address in addresses
        ):
            raise TargetScopeError("Live target must resolve only to public IP addresses.")
    except (OSError, ValueError) as exc:
        raise TargetScopeError("Live target DNS validation failed.") from exc

    return target.base_url, sorted(addresses)[0], port, hostname

def _fingerprint(*parts):
    return hashlib.sha256(
        "|".join(
            str(part).strip().lower() for part in parts
        ).encode("utf-8")
    ).hexdigest()


def run_nmap(target):
    _, address, port, _ = resolve_scan_target(target)

    command = [
        "nmap",
        "-n",
        "-sT",
        "-sV",
        "-Pn",
        "-T3",
        "--open",
        "-p",
        str(port),
        "-oX",
        "-",
        address,
    ]

    try:
        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=150,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise RuntimeError(
            "Nmap exceeded the fixed 150-second lab scan limit."
        ) from exc

    if result.returncode != 0:
        raise RuntimeError(
            "Nmap failed; inspect the worker log for the scanner error."
        )

    if len(result.stdout) > 2_000_000:
        raise RuntimeError(
            "Nmap XML output exceeded the 2 MB safety limit."
        )

    try:
        root = SafeET.fromstring(result.stdout)
    except Exception as exc:
        raise RuntimeError(
            "Nmap did not return valid XML output."
        ) from exc

    observations = []

    for port in root.findall(".//port"):
        state = port.find("state")

        if state is None or state.get("state") != "open":
            continue

        protocol = port.get("protocol", "tcp")
        port_id = port.get("portid", "")
        service = port.find("service")

        service_name = (
            service.get("name", "unknown")
            if service is not None
            else "unknown"
        )

        product = (
            service.get("product", "")
            if service is not None
            else ""
        )

        version = (
            service.get("version", "")
            if service is not None
            else ""
        )

        summary = " ".join(
            value for value in (product, version) if value
        ).strip()

        observations.append({
            "fingerprint": _fingerprint(
                target.slug,
                "nmap",
                protocol,
                port_id,
                service_name,
            ),
            "source": "nmap",
            "title": (
                f"Open service: {service_name} "
                f"on {protocol.upper()}/{port_id}"
            ),
            "category": "Network exposure",
            "severity": "Informational",
            "cvss_score": None,
            "cvss_source": "No vulnerability score supplied by Nmap",
            "url": "",
            "recommendation": (
                "Confirm this service is required in the isolated lab; "
                "restrict or disable unnecessary listeners."
            ),
            "evidence": (
                f"Nmap observed {protocol}/{port_id} open; "
                f"service={service_name}; "
                f"{summary or 'version not identified'}."
            ),
        })

    return observations


def _zap_client():
    from zapv2 import ZAPv2

    api_key = settings.SENTINELX_ZAP_API_KEY

    if not api_key:
        raise RuntimeError(
            "ZAP_API_KEY is missing; the ZAP client will not connect "
            "without an API key."
        )

    endpoint = settings.SENTINELX_ZAP_URL

    return ZAPv2(
        apikey=api_key,
        proxies={
            "http": endpoint,
            "https": endpoint,
        },
        validate_status_code=True,
    )


def run_zap(target, active=False, scan_id=None):
    target_url, _, port, hostname = resolve_scan_target(target)
    parsed_target = urlparse(target_url)
    default_port = 443 if parsed_target.scheme == "https" else 80
    scan_url = (
        f"{parsed_target.scheme}://{hostname}"
        f"{'' if port == default_port else ':' + str(port)}/"
    )
    zap = _zap_client()

    zap.core.new_session(
        name=f"sentinelx-{scan_id or int(time.time())}",
        overwrite="true",
    )

    context_name = None
    if hostname:
        context_name = f"sentinelx-live-{scan_id or int(time.time())}"
        context_id = zap.context.new_context(context_name)
        origin_pattern = (
            r"^" + re.escape(scan_url) + r".*$"
        )
        zap.context.include_in_context(context_name, origin_pattern)

    # Ensure the exact authorized origin exists in ZAP's site tree.

    zap.spider.set_option_max_children(20)
    zap.spider.set_option_max_depth(5)
    zap.spider.set_option_max_duration(5)

    spider_id = zap.spider.scan(
        scan_url,
        recurse="true",
        maxchildren=20,
        **({"contextname": context_name} if context_name else {}),
    )

    deadline = time.monotonic() + 360

    while (
        time.monotonic() < deadline
        and int(zap.spider.status(spider_id)) < 100
    ):
        time.sleep(1)

    if int(zap.spider.status(spider_id)) < 100:
        zap.spider.stop(spider_id)
        raise RuntimeError(
            "ZAP spider exceeded the fixed 180-second limit."
        )

    passive_timeout = 480
    passive_deadline = time.monotonic() + passive_timeout
    zero_queue_checks = 0

    while time.monotonic() < passive_deadline:
        queued = int(zap.pscan.records_to_scan)

        if queued == 0:
            zero_queue_checks += 1
            if zero_queue_checks >= 5:
                break
        else:
            zero_queue_checks = 0

        time.sleep(1)

    remaining = int(zap.pscan.records_to_scan)

    if remaining > 0 or zero_queue_checks < 5:
        raise RuntimeError(
            f"ZAP passive queue did not drain within {passive_timeout}s; "
            f"{remaining} records remain."
        )

    discovered_urls = zap.spider.results(spider_id)
    site_urls = zap.core.urls(scan_url)

    if not discovered_urls and not site_urls:
        raise RuntimeError(
            f"ZAP could not discover any URLs for {scan_url}. "
            "Check target reachability, DNS, firewall, and HTTP/HTTPS access."
        )

    if active:
        if not site_urls:
            raise RuntimeError(
                f"Active scan skipped: {scan_url} is missing from the ZAP site tree."
            )

        active_id = zap.ascan.scan(
            scan_url,
            recurse="true",
            **({"contextid": context_id} if context_name else {}),
        )

        deadline = time.monotonic() + 900

        while (
            time.monotonic() < deadline
            and int(zap.ascan.status(active_id)) < 100
        ):
            time.sleep(1)

        if int(zap.ascan.status(active_id)) < 100:
            zap.ascan.stop(active_id)
            raise RuntimeError(
                "Active ZAP scan exceeded the fixed 900-second limit."
            )

    alert_rows = zap.core.alerts(
        baseurl=scan_url,
        start=0,
        count=1000,
    )

    risk_map = {
        "informational": "Informational",
        "low": "Low",
        "medium": "Medium",
        "high": "High",
    }

    observations = []

    for alert in alert_rows:
        name = alert.get("alert", "ZAP alert")
        risk = alert.get("risk", "Informational")
        url = str(alert.get("url") or "")
        cwe = str(alert.get("cweid") or "")

        try:
            cvss = round(float(alert.get("cvss", "")), 1)

            if not 0 <= cvss <= 10:
                cvss = None

        except (TypeError, ValueError):
            cvss = None

        location = urlparse(url).path or "/"

        observations.append({
            "fingerprint": _fingerprint(
                target.slug,
                "zap",
                name,
                location,
                cwe,
            ),
            "source": "zap",
            "title": name[:240],
            "category": str(
                alert.get("alertRef") or "Web application security"
            )[:120],
            "severity": risk_map.get(
                str(risk).lower(),
                "Informational",
            ),
            "cvss_score": cvss,
            "cvss_source": (
                "OWASP ZAP alert metadata"
                if cvss is not None
                else "Severity mapped from ZAP risk; CVSS not supplied"
            ),
            "url": url[:500],
            "recommendation": str(
                alert.get("solution")
                or "Review the scanner evidence and verify the fix manually."
            )[:2500],
            "evidence": (
                str(alert.get("description") or "")
                + "\nEvidence: "
                + str(alert.get("evidence") or "")
                + "\nConfidence: "
                + str(alert.get("confidence") or "unknown")
            )[:3500],
        })

    return observations
