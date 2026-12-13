# SentinelX technical references

These are the official maintainers' sources for the pinned or configured components. Image tags and APIs can change; check the linked upstream documentation before changing the Compose pins.

## Container platform

- Docker Compose networking: https://docs.docker.com/compose/how-tos/networking/ — Compose services share named networks and resolve each other by service name. SentinelX isolates its app and lab networks and gives only the Celery worker access to both.
- Docker Compose service configuration: https://docs.docker.com/reference/compose-file/services/ — `ports`, `depends_on`, health checks, and service-level security options. SentinelX publishes only loopback-bound UI/lab ports.
- Official PostgreSQL image: https://hub.docker.com/_/postgres — documents database environment variables and persistent data directory behavior.

## Application and queue

- Django deployment checklist: https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/ — production security settings and deployment checks. This coursework project is local-only and deliberately has no multi-user identity or production deployment hardening.
- Celery with Django: https://docs.celeryq.dev/en/stable/django/first-steps-with-django.html — application integration, task discovery, and worker setup.
- Celery Redis broker: https://docs.celeryq.dev/en/stable/getting-started/backends-and-brokers/redis.html — Redis broker/backend configuration. In this project, Redis holds queue/result state only; PostgreSQL stores durable records.

## Scanners and intentionally vulnerable labs

- Nmap reference guide: https://nmap.org/book/man.html — command-line options, service/version detection, and XML output (`-oX`). SentinelX uses fixed arguments and the XML format, and restricts Nmap to each lab's one web-service port.
- OWASP ZAP Docker user guide: https://www.zaproxy.org/docs/docker/about/ — documents `ghcr.io/zaproxy/zaproxy:stable`, daemon mode, API-key configuration, health checks, and why API access should be restricted. SentinelX limits the API to the worker's lab subnet/loopback.
- OWASP Juice Shop project: https://owasp.org/www-project-juice-shop/ and Docker Hub tags: https://hub.docker.com/r/bkimminich/juice-shop/tags — intentionally insecure training target; Compose pins `bkimminich/juice-shop:v20.4.0`.
- Damn Vulnerable Web Application (DVWA): https://github.com/digininja/DVWA and GHCR package: https://github.com/digininja/DVWA/pkgs/container/dvwa — intentionally vulnerable web app for legal security training; upstream currently documents container port `4280` and warns against Internet-facing deployment. Compose uses `ghcr.io/digininja/dvwa:502ac15`, maps container port `4280` to host loopback `8081`, and avoids the outdated Docker Hub build.

## Antigravity and local operation

- Google Antigravity documentation: https://antigravity.google/docs — IDE setup and usage reference. Open the existing SentinelX folder; do not use Antigravity's agent features to scan targets outside the bundled local labs.

`docker compose` is not installed in the Manus Sandbox used for implementation. Python tests, source checks, and YAML parsing are separate from Docker image builds and scanner runtime validation; users should run the commands in `START_HERE_EN_BN.md` on their own Docker-enabled machine.
