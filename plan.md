# SentinelX project plan

## Approved scope and constraints

Extend the existing responsive SentinelX console into a documented, local-first, lab-only security assessment project. Keep the hosted WebDev Preview as an honest static demo: it must never imply that it can reach scanners or real targets. The local Docker Compose stack will provide Django, PostgreSQL, Celery and Redis, Nmap, and OWASP ZAP, plus the intentionally vulnerable OWASP Juice Shop and DVWA targets. No arbitrary URL, IP, shell argument, or scanner command is accepted by the application. Only seeded target IDs are selectable. The scanner worker and lab targets communicate on isolated Compose networks; the web UI is bound to loopback only.

Preserve the original project constraints: two student contributors, a 16-week project framing, and a ৳0 planned software-purchase budget for local coursework. Do not imply that every dependency has identical licensing terms; review upstream licenses before redistribution or production use. These are project assumptions, not a claim that all hosting, hardware, internet, or electricity is free. Use this only for owned or expressly authorized local labs. Do not provide a path to scan public or third-party systems.

## Implementation approach

Retain the dependency-free HTML/CSS/JavaScript console and its synthetic browser demo. Add a runtime configuration file that selects either `demo` or `local-api`; the static build defaults to `demo`, while the Compose Nginx container mounts the local API configuration and proxies same-origin `/api/` requests to Django. Live mode loads seeded targets, scan history, findings, workflow states, and measured analytics from the API. Mutations use CSRF protection. A scan request identifies a database-seeded target and selected scanner profile, includes an authorization acknowledgement, and contains no free-form host or command field.

The Django project is divided into six apps: `assets`, `scans`, `findings`, `remediation`, `reports`, and `analytics`. PostgreSQL stores targets, scan jobs/results, normalized findings, and status-event history. Redis is the Celery broker. The dedicated Celery worker is the only application service attached to both the internal application network and the separate internal lab network. The Django/Nginx/database/Redis services do not join the lab network. ZAP and seeded lab targets are not exposed to the application network. The Django API never runs scanner commands.

Nmap is invoked only through a fixed argument list and a target fetched from the seeded database; output is written as XML and parsed with a hardened XML parser. The only ports are Juice Shop TCP/3000 and the current DVWA container TCP/4280. Do not use shell interpolation, `-A`, arbitrary ports, scripts, user-supplied flags, or text-output parsing. ZAP is controlled through the current official Python client package `zaproxy`, with a secret API key and an internal Compose address. The default profile uses bounded spidering and passive checks only. An active ZAP profile is separate, requires an additional, explicit confirmation in the UI and API, and remains restricted to seeded vulnerable labs. The ZAP API is not published on the host.

Findings are normalized, attributed to their scanner and target, and prioritized by available CVSS data; when a source supplies no CVSS score, the UI must say that its priority is an estimate derived from the scanner risk rather than present it as a measured CVSS vector. Remediation states are Open, In Progress, Fixed, and Verified, with an audit trail and notes. Re-scans may supply verification evidence; a rescan is not by itself proof that every finding is fixed. CSV and printable PDF reports include scan scope, time, tools, limitations, and evidence. Effectiveness analytics are derived only from stored events and scan history; metrics such as false-positive reduction or MTTR must show “insufficient data” until the required observations exist.

## Project structure

- `index.html`, `styles.css`, `app.js`, `config.js`: existing console, extended with a local API mode while retaining the default static demo.
- `backend/manage.py`, `backend/sentinelx/`: Django settings, URLs, Celery configuration, and WSGI/ASGI entry points.
- `backend/assets/`: seeded target registry and read-only target API; only bundled Juice Shop and DVWA targets are enabled.
- `backend/scans/`: scan records, safe profile validation, Celery tasks, Nmap/ZAP adapters, and scan-result normalization.
- `backend/findings/`: normalized finding model, status API, deduplication/fingerprints, and evidence fields.
- `backend/remediation/`: status transition rules and append-only status-event history.
- `backend/reports/`: CSV and generated PDF report endpoints.
- `backend/analytics/`: evidence-backed workflow and effectiveness metrics.
- `backend/requirements.txt`, `backend/Dockerfile`: pinned Python dependencies and backend/worker image.
- `deploy/nginx/`: same-origin static serving and `/api/` reverse proxy configuration.
- `docker-compose.yml`, `.env.example`, `.dockerignore`: loopback-only local stack, non-secret examples, and build context exclusions.
- `docs/START_HERE_EN_BN.md`: English/Bangla project purpose, use, safety rules, Antigravity setup, terminal commands, troubleshooting, and demo walkthrough.
- `README.md`, `plan.md`, `TODO.md`: project handoff and tracked outcomes.

## Design

Reuse the existing precision operations instrument panel: graphite surfaces, phosphor mint for actionable states, and restrained amber/coral risk accents. Keep scope and data provenance visible. The live mode should feel continuous with the demo, not suggest that the public Preview has scanner access. Keep controls explicit, keyboard accessible, and safe by default. The scan dialog identifies the seeded target, chosen profile, passive/active impact, and authorization confirmation before queueing. Keep the custom SentinelX shield/pulse mark and existing typography hierarchy.

## Local serving and constraints

Compose publishes only `127.0.0.1:3000` for the UI, `127.0.0.1:3001` for Juice Shop, and `127.0.0.1:8081` for DVWA's container port 4280. Postgres, Redis, ZAP API, Celery, and Django have no host port mappings. The Compose application and lab networks are both `internal: true`; only the worker bridges those networks. ZAP active scans can alter target state and must remain opt-in. Never run the stack on public interfaces or modify the allowlist to include external systems.

The current execution Sandbox has no Docker CLI. Python/static validation, unit tests, source checks, and YAML parsing can be run here after dependencies are available. Actual image builds, network isolation, Celery task execution, scanner results, and browser flows must be verified by the user on a machine with Docker Compose. Do not report those runtime checks as passed until there is evidence.
