# SentinelX

SentinelX is a local-only cybersecurity coursework lab: a dashboard for authorized vulnerability-management practice against two intentionally vulnerable containers, OWASP Juice Shop and DVWA. The local Docker Compose stack connects Django, PostgreSQL, Celery/Redis, Nmap, and OWASP ZAP. Scanner destinations are fixed in code; the UI and lab targets bind to host loopback, and the API, database, queue, and ZAP API are not published to host ports.

The hosted static Preview stays in **demo mode** with synthetic data and no scanner access. Only the local Compose configuration switches the dashboard to the live API. This is a single-user learning project, not a production service or a way to scan public systems.

## Start here

Read the [English and Bangla setup guide for Antigravity, Docker Compose, safe use, tests, and the teacher demo](docs/START_HERE_EN_BN.md). From the project root, generate ignored local secrets and start the lab:

```sh
python3 scripts/init_env.py
docker compose up --build -d
```

Open `http://127.0.0.1:3000/`. Juice Shop and DVWA are also available locally at `http://127.0.0.1:3001/` and `http://127.0.0.1:8081/`. Do not expose those services beyond loopback. Stop with `docker compose down`; `docker compose down -v` also deletes local PostgreSQL findings and scan history.

## Project contents

- `index.html`, `app.js`, `live-api.js`, `config.js`, and `styles.css` — responsive dashboard; `config.js` defaults to demo mode.
- `backend/` — Django API, six apps, migrations, Nmap/ZAP adapters, Celery worker task, findings workflow, reports, and tests.
- `docker-compose.yml`, `Dockerfile.frontend`, and `backend/Dockerfile` — isolated local stack.
- `deploy/nginx/` — local-only API-mode override and same-origin API proxy.
- `scripts/init_env.py` and `.env.example` — create local random secrets without overwriting an existing `.env`.
- `docs/START_HERE_EN_BN.md` — bilingual project explanation, safe operation, setup/debug commands, team plan, and teacher demo.
- `docs/TECHNICAL_REFERENCES.md` — official component and container references.

## Current validation boundary

The Sandbox used to modify this project has no Docker CLI/daemon. Python/Django tests, static JavaScript checks, and YAML parsing can be run here, but Docker image builds and real Nmap/ZAP scans must be verified on a Docker-enabled local machine using the commands in the guide. No external-target scan is implemented or authorized.
