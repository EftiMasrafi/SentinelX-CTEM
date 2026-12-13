# SentinelX local cybersecurity lab — setup and student guide

**SentinelX is a learning console for vulnerability management, not a public-target scanner.** The live Docker Compose stack includes only two intentionally vulnerable training targets—OWASP Juice Shop and DVWA—and the scanner worker refuses any other target URL, hostname, or port. Docker Compose service names let the containers communicate on their private networks; a host-mapped port is separate from the container port, so SentinelX binds the UI and lab targets to `127.0.0.1` only.[2]

## English

### What the website does

SentinelX has two deliberately separate modes. The hosted/static Preview defaults to **demo mode**, which uses synthetic records and does not run scanners or contact targets. The local Compose stack overrides that setting and serves the dashboard through Nginx, with a same-origin Django API behind it.

In local mode you can select one seeded lab, ask Celery to run Nmap and/or OWASP ZAP, review normalized findings, record analyst notes, move findings through **Open → In Progress → Fixed → Verified**, and export CSV or PDF reports. The baseline ZAP option spiders a bounded number of pages and waits for passive analysis. Active ZAP tests send attack payloads, are a separate opt-in, and can change or disrupt the lab. Nmap is fixed to one web-service port per target and emits XML for parsing rather than parsing human-readable terminal output.[6] [7]

A finding is not marked **Verified** just because a scan task ran. SentinelX requires a completed scan that started after the finding was marked Fixed, used the same scanner, and did not reproduce that finding’s fingerprint. CVSS is displayed when a source supplies it; when only scanner severity is available, the interface says that prioritization is an estimate.

The analytics are derived from stored scan and analyst-event records. False-positive backlog reduction is calculated as confirmed false-positive findings divided by all unique recorded fingerprints; it measures the portion of the stored finding queue removed from active work by analyst review. It is **not** a before/after scanner-precision comparison. MTTR is the average time from first observation to Verified, incomplete-fix rate is based on findings that reappear after Fixed, and unresolved backlog excludes Verified and analyst-confirmed false positives. A measure stays blank until the required records exist.

### Why this is cybersecurity

Security teams need to identify exposed services, validate application findings, decide which issues matter, assign remediation, and check whether fixes hold. SentinelX demonstrates that vulnerability-management workflow with two deliberately vulnerable applications. Nmap performs a limited network-service inventory; ZAP performs web application spidering and passive analysis by default. The dashboard makes scope, evidence, scanner provenance, prioritization, status history, and verification visible. Scanners produce leads—not proof that an application is secure—so findings still need human validation.

### Safety boundary and limitations

Use only the seeded Juice Shop and DVWA containers on your own computer. The scan API does not accept a custom URL, host, IP address, port, Nmap argument, shell command, or ZAP destination. Every scan request requires an authorization acknowledgement; active ZAP additionally requires a separate impact acknowledgement. This checkbox is a coursework safeguard, **not** an identity, account, or legal-authorization system.

The dashboard is intended for one trusted local user. It has no login or role-based access control and is not production-hardened. Do not put it on a public server, bind it to `0.0.0.0`, remove the loopback bindings, or aim it at public, school, work, neighbor, or other third-party systems. DVWA’s maintainers explicitly warn against Internet-facing deployment.[9] The Compose configuration publishes only the dashboard at `127.0.0.1:3000`, Juice Shop at `127.0.0.1:3001`, and DVWA at `127.0.0.1:8081`. Django, PostgreSQL, Redis, and the ZAP API have no host-published port. Only the Celery worker joins both the app and lab networks.[2]

First startup needs internet access to download the images and Python packages. Afterward, application containers are attached only to internal Compose networks; the scanner can communicate with the two lab targets but is not offered an arbitrary internet destination. Image tags are pinned, but tags are still registry references, not immutable digests. Juice Shop `v20.4.0` and DVWA `502ac15` were verified in their upstream registries during this project. ZAP’s `stable` tag is maintained upstream and can change; for a reproducible long-running class, record and review the image digest before updating it.[7] [11] [12]

### Architecture and useful files

- `docker-compose.yml` defines the web UI, API, single Celery worker, PostgreSQL, Redis, ZAP, Juice Shop, DVWA, and separate internal `app` and `lab` networks. Juice Shop listens on container port `3000`; DVWA’s current image listens on `4280`. Compose maps them to local host ports `3001` and `8081` respectively.[9] [11] [12]
- `backend/assets/` contains the two-target seed list. `backend/scans/` validates scan requests and contains the fixed Nmap/ZAP adapters and Celery task. `backend/findings/` stores normalized evidence and remediation status. `backend/remediation/` stores status events. `backend/reports/` builds CSV/PDF output. `backend/analytics/` calculates evidence-based measures.
- `backend/*/migrations/` records database schema; `backend/sentinelx/settings.py` contains local service/network settings; `backend/sentinelx/test_settings.py` uses an in-memory SQLite database for isolated tests.
- `deploy/nginx/local-config.js` selects live API mode only inside Compose. Root `config.js` remains demo mode. `scripts/init_env.py` generates local secrets and refuses to overwrite an existing `.env`.
- `TODO.md` tracks delivered prototype and local-stack outcomes. `plan.md` describes the architecture. `docs/TECHNICAL_REFERENCES.md` keeps upstream source links.

The components are intended to be run without purchasing a commercial product license for this local classroom project; this is a **৳0 planned software-purchase budget**, not a legal opinion about redistribution. Computer, electricity, and internet costs are excluded. Review each component’s terms before distributing images or using the stack outside private coursework. The Compose image set uses PostgreSQL, Django, Celery, Redis, Nmap, ZAP, Juice Shop, and DVWA.[1] [3] [4] [5] [6] [7] [8] [9]

### Open the project in Antigravity and start the lab

1. Install Google Antigravity from its official getting-started page. In the app, use **New Project → Add Folder**, choose the existing `sentinelx` folder, and create the project. Antigravity’s guide describes selecting local Git repositories or working directories this way.[10]
2. Open Antigravity’s integrated terminal in the project root—the folder containing `docker-compose.yml`. Confirm Docker Engine/Desktop and Compose v2 are available:

   ```sh
   docker version
   docker compose version
   ```

3. Generate the local secrets. The helper creates `.env` from `.env.example`, uses fresh random values, sets restrictive file permissions where supported, and refuses to overwrite an existing secret file:

   ```sh
   python3 scripts/init_env.py
   ```

   On Windows, use `py scripts/init_env.py`. `.env` is in `.gitignore`; never commit, paste into Antigravity chat, or share it. If you already have a `.env`, keep it and do not rerun the helper.

4. Build and start the local stack:

   ```sh
   docker compose up --build -d
   docker compose ps
   ```

   Wait until `web`, `api`, `db`, `redis`, and `zap` show healthy. Open `http://127.0.0.1:3000/`. Open the training targets directly, if needed, at `http://127.0.0.1:3001/` and `http://127.0.0.1:8081/`. Juice Shop is deliberately insecure. DVWA’s upstream container currently listens on port `4280`, despite older guides and images that used port 80.[8] [9]

5. In SentinelX, open **Findings** or **Overview → Run authorized lab scan**, select only Juice Shop or DVWA, choose Nmap and/or ZAP, and start with **Passive baseline**. Confirm that you are authorized to use the selected local lab. For an active ZAP scan, select Active and separately accept its impact warning; do not use active mode if you are unsure.

6. Review scanner evidence and the CVSS/source note. Add an optional analyst note as you change remediation status. To mark a finding a false positive, use **Review FP** and enter an evidence note of at least eight characters. Apply the fix in the local lab, select **Fixed**, then queue a completed rescan using the same scanner. Only when that rescan does not reproduce the fingerprint can you select **Verified**.

7. Download the CSV or PDF under **Reports**. Keep the scope and limitations disclosure with any report you share. Explain metrics using the formula notes on **Analytics**; do not present an empty or null metric as zero or claim that it proves scanner accuracy.

### Run tests and debug in Antigravity

The Sandbox used to build this repository has no Docker CLI, so it cannot prove the images start or real Nmap/ZAP scans work. On your Docker-enabled computer, use `docker compose config` before startup to check the merged Compose configuration. The project’s Python tests use SQLite and do not contact real targets:

```sh
python3 -m venv .venv
# macOS / Linux:
. .venv/bin/activate
# Windows PowerShell instead:
# .\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements.txt

# macOS / Linux:
PYTHONPATH=backend DJANGO_SETTINGS_MODULE=sentinelx.test_settings python backend/manage.py check
PYTHONPATH=backend DJANGO_SETTINGS_MODULE=sentinelx.test_settings python backend/manage.py makemigrations --check --dry-run
PYTHONPATH=backend DJANGO_SETTINGS_MODULE=sentinelx.test_settings python backend/manage.py test assets scans findings reports analytics

# Windows PowerShell: set the variables for this terminal, then run the same Django commands.
# $env:PYTHONPATH = "backend"
# $env:DJANGO_SETTINGS_MODULE = "sentinelx.test_settings"
# python backend/manage.py check
# python backend/manage.py makemigrations --check --dry-run
# python backend/manage.py test assets scans findings reports analytics
```

The editor settings in `.vscode/settings.json` point Antigravity to `.venv` and the Django source root. Use **Terminal → New Terminal** to run the commands above. Use `node --check app.js` and `node --check live-api.js` for browser-script syntax checks.

Useful Compose diagnostics:

```sh
docker compose ps
docker compose logs --tail=100 web api worker db redis zap juice-shop dvwa
docker compose logs -f api worker
```

If port 3000, 3001, or 8081 is already in use, stop the other local app or change the host-side port mapping while keeping it bound to `127.0.0.1` and updating the dashboard links. If the API reports that the task queue is unavailable, check Redis and the worker logs. If a scan says the target did not resolve inside the lab network, verify that Compose started both target containers and that the worker is attached to the `lab` network. If the schema check reports missing migrations, inspect the relevant model change, create and commit its migration, and rerun the test commands. Do not fix networking by switching to host networking or enabling arbitrary destinations.

To stop the services but keep the saved database:

```sh
docker compose down
```

To delete the database and all local scan/finding history as well:

```sh
docker compose down -v
```

This deletion is irreversible. The static demo can run without Docker using `python3 -m http.server 3000 --bind 127.0.0.1`; it remains synthetic and does not scan anything.

### Two-person, 16-week coursework plan

For two team members, one can own Django/data models/Celery/scanner integration and the other can own the dashboard, reports, documentation, and test evidence. Both should review the scope and network boundary, pair on integration, and rehearse the final demonstration.

Weeks 1–2: approve lab-only scope, assign roles, sketch the workflow, and install the toolchain. Weeks 3–4: define targets, normalized finding fields, status transitions, and dashboard wireframes. Weeks 5–6: implement Django models, migrations, API, seed command, and tests. Weeks 7–8: assemble Compose networks and verify loopback-only access. Weeks 9–10: add fixed-port Nmap XML parsing and ZAP passive baseline; review active-scan safeguards. Weeks 11–12: add status-event history, verification rescans, and CSV/PDF reports. Weeks 13–14: calculate evidence-backed metrics and test negative/unauthorized cases. Weeks 15–16: fix integration defects, document limitations, rehearse the teacher demo, and present evidence rather than invented performance claims.

### Teacher demo sequence

Start with the architecture and explain that the hosted Preview uses demo data while the live scanner is local only. Show Compose networks and the three loopback ports. Open Juice Shop, then queue a passive Nmap/ZAP baseline from the dashboard against Juice Shop only. Show that Nmap checks the one configured service port, inspect one finding and its evidence, and explain why CVSS is blank or estimated when the scanner did not supply a score. Demonstrate the status history and rescan gate; if a fix is available, rescan and show the evidence required for Verified. Finish with a PDF/CSV scope disclosure and the analytics formulas. Keep active scanning optional and avoid presenting a scanner result as proof that a system is secure.

## বাংলা

### SentinelX কী করে

SentinelX একটি **স্থানীয় cybersecurity coursework lab**। এটি public website বা যেকোনো IP scan করার tool নয়। এখানে দুটি ইচ্ছাকৃতভাবে vulnerable training app আছে: OWASP Juice Shop এবং DVWA। Static/hosted Preview-তে dashboard **demo mode**-এ থাকে—synthetic data দেখায়, scanner চালায় না। নিজের কম্পিউটারে Docker Compose চালালে তবেই live API mode চালু হয়।

Local mode-এ আপনি একটি seeded lab বেছে Nmap এবং/অথবা OWASP ZAP scan request দিতে পারবেন। Celery কাজটি queue করে; Django API, PostgreSQL database, Redis queue, Nmap ও ZAP একসঙ্গে কাজ করে। Nmap প্রতিটি target-এর শুধু নির্দিষ্ট একটি web port দেখে এবং XML output পড়ে। ZAP-এর default হলো সীমিত spider ও passive checks; active scan আলাদা অপশন, attack payload পাঠাতে পারে, app-এর data বদলাতে বা lab-কে বিঘ্নিত করতে পারে।[2] [6] [7]

Dashboard-এ findings, scanner evidence, CVSS score/source, analyst note, CSV/PDF report এবং remediation lifecycle দেখা যায়: **Open → In Progress → Fixed → Verified**। একই finding-কে Verified করতে scan task শুধু চললেই হবে না। Fixed হওয়ার পরে একই scanner দিয়ে সফল scan হতে হবে এবং আগের fingerprint আর পাওয়া যাবে না। Scanner CVSS না দিলে UI সেটিকে CVSS বলে দেখায় না; severity-ভিত্তিক ranking-কে estimate বলে।

Analytics-এর মান database-এ থাকা scan ও review record থেকে হিসাব হয়। False-positive backlog reduction হলো মোট recorded unique finding-এর মধ্যে analyst যেগুলো false positive নিশ্চিত করেছেন তার শতাংশ। এটি baseline বনাম পরের scan-এর accuracy comparison নয়। MTTR প্রথম দেখা থেকে Verified হওয়া পর্যন্ত গড় সময়; incomplete-fix rate হলো Fixed হওয়ার পরে আবার দেখা finding-এর হার; unresolved backlog হলো Verified নয় এবং false-positive হিসেবে বাদও পড়েনি—এমন finding। প্রয়োজনীয় record না থাকলে metric ফাঁকা দেখাবে; সেটিকে শূন্য ধরে নেওয়া যাবে না।

### কেন এটি cybersecurity-এর অংশ

Security team-কে exposed service খুঁজতে হয়, web finding যাচাই করতে হয়, কোন issue আগে ঠিক করা দরকার তা নির্ধারণ করতে হয়, কাজের দায়িত্ব দিতে হয়, পরে fix সত্যি কাজ করেছে কি না যাচাই করতে হয়। SentinelX vulnerability-management-এর এই ধাপগুলো শেখায়। Nmap সীমিত network-service inventory দেয়; ZAP web application-এর spider ও passive analysis করে। Scanner-এর ফল হলো তদন্তের সূত্র—এটি নিজে থেকে প্রমাণ করে না যে app secure। মানুষকে evidence যাচাই করতেই হবে।

### নিরাপত্তার নিয়ম ও সীমাবদ্ধতা

শুধু নিজের কম্পিউটারের Compose stack-এর Juice Shop এবং DVWA ব্যবহার করুন। API-তে custom URL, hostname, IP, port, Nmap argument, shell command বা ZAP destination দেওয়া যায় না। প্রতিটি scan request-এ authorization acknowledgement লাগে; active ZAP-এর জন্য আলাদা impact confirmation লাগে। এই checkbox কেবল coursework-এর safeguard—এটি login, user identity, বা আইনগত অনুমতির বিকল্প নয়।

এটি একজন trusted local user-এর learning project। এতে login বা role-based access control নেই; production hardening-ও করা হয়নি। Public server-এ চালাবেন না, `0.0.0.0`-এ bind করবেন না, loopback mapping সরাবেন না, এবং public/স্কুল/অফিস/অন্য কারও system scan করবেন না। DVWA maintainer-রাও Internet-facing server-এ এটি না চালাতে সতর্ক করেছে।[9] Dashboard `127.0.0.1:3000`, Juice Shop `127.0.0.1:3001`, DVWA `127.0.0.1:8081`-এ থাকে। Django, PostgreSQL, Redis এবং ZAP API-র host port প্রকাশ করা হয় না। শুধু Celery worker app ও lab—দুই network-এ যুক্ত।[2]

প্রথমবার image ও Python package নামাতে internet লাগবে। এরপর app container-গুলো internal Compose network-এ থাকে; scanner শুধু দুই lab target-এর সঙ্গে কথা বলবে, arbitrary internet target পাবে না। Image version tag নির্দিষ্ট করা আছে, তবে tag digest-এর মতো immutable নয়। এই কাজের সময় Juice Shop `v20.4.0` এবং DVWA `502ac15` upstream registry-তে যাচাই করা হয়েছে। ZAP `stable` tag upstream থেকে বদলাতে পারে; একই build আবার দরকার হলে image digest নথিভুক্ত করে update করুন।[7] [11] [12]

### Antigravity-তে project খুলে চালানো

1. Google-এর official getting-started page থেকে Antigravity install করুন। App-এ **New Project → Add Folder** নির্বাচন করে আপনার `sentinelx` folder যোগ করুন। Official guide-এ local Git repository বা working directory-কে এভাবেই project হিসেবে যোগ করার কথা আছে।[10]
2. Antigravity-র integrated terminal-এ project root খুলুন—যে folder-এ `docker-compose.yml` আছে। Docker Engine/Desktop ও Compose v2 আছে কি না পরীক্ষা করুন:

   ```sh
   docker version
   docker compose version
   ```

3. Local secret file তৈরি করুন:

   ```sh
   python3 scripts/init_env.py
   ```

   Windows-এ লিখুন `py scripts/init_env.py`। Script `.env.example` থেকে নতুন random password, Django secret এবং ZAP API key তৈরি করে। `.env` Git-এ commit হয় না। এটি কারও সঙ্গে শেয়ার করবেন না, Antigravity chat-এ paste করবেন না। `.env` আগে থেকেই থাকলে script চালাবেন না; এটি overwrite করবে না।

4. Stack build ও start করুন:

   ```sh
   docker compose up --build -d
   docker compose ps
   ```

   `web`, `api`, `db`, `redis`, `zap` healthy হওয়া পর্যন্ত অপেক্ষা করুন। Dashboard খুলুন `http://127.0.0.1:3000/`। Lab app-এর ঠিকানা `http://127.0.0.1:3001/` এবং `http://127.0.0.1:8081/`। Juice Shop ইচ্ছাকৃতভাবে vulnerable। DVWA-এর বর্তমান upstream image container-এর ভেতরে port `4280` ব্যবহার করে; পুরনো guide বা পুরনো image-এ port 80 দেখা যেতে পারে।[8] [9]

5. SentinelX-এ **Findings** বা **Overview → Run authorized lab scan** খুলুন। Juice Shop অথবা DVWA বেছে Nmap এবং/অথবা ZAP নির্বাচন করুন। প্রথমে **Passive baseline** ব্যবহার করুন। নির্বাচিত local target-এ অনুমতি আছে—এটি নিশ্চিত করুন। Active ZAP করতে Active বেছে আলাদা warning-এ সম্মতি দিতে হবে; ঝুঁকি বুঝতে না পারলে active scan করবেন না।

6. Finding evidence ও CVSS/source note পড়ুন। Status বদলানোর সময় optional analyst note যোগ করুন। **Review FP** চাপলে false positive নিশ্চিত করার জন্য অন্তত আট অক্ষরের evidence note লিখুন। Local lab-এ fix করার পরে **Fixed** নির্বাচন করুন। একই scanner দিয়ে scan চালিয়ে fingerprint না থাকলে **Verified** করুন।

7. **Reports** থেকে CSV বা PDF নামান। Share করলে lab scope ও limitation note-সহ share করুন। **Analytics**-এর formula note ব্যাখ্যা করুন; ফাঁকা metric-কে শূন্য বা scanner accuracy-এর প্রমাণ বলবেন না।

### Antigravity-তে পরীক্ষা ও debugging

এই Sandbox-এ Docker CLI/daemon নেই, তাই এখানে image build বা বাস্তব Nmap/ZAP scan পরীক্ষা করা যায়নি। আপনার Docker-enabled কম্পিউটারে আগে Compose configuration validate করুন:

```sh
docker compose config
```

Python test SQLite ব্যবহার করে এবং real target-এ যায় না। Python environment তৈরি ও test চালাতে:

```sh
python3 -m venv .venv
# macOS/Linux:
. .venv/bin/activate
# Windows PowerShell-এ বিকল্প:
# .\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements.txt

# macOS/Linux:
PYTHONPATH=backend DJANGO_SETTINGS_MODULE=sentinelx.test_settings python backend/manage.py check
PYTHONPATH=backend DJANGO_SETTINGS_MODULE=sentinelx.test_settings python backend/manage.py makemigrations --check --dry-run
PYTHONPATH=backend DJANGO_SETTINGS_MODULE=sentinelx.test_settings python backend/manage.py test assets scans findings reports analytics

# Windows PowerShell:
# $env:PYTHONPATH = "backend"
# $env:DJANGO_SETTINGS_MODULE = "sentinelx.test_settings"
# python backend/manage.py check
# python backend/manage.py makemigrations --check --dry-run
# python backend/manage.py test assets scans findings reports analytics
```

`.vscode/settings.json` Antigravity-কে `.venv` interpreter ও Django source folder দেখায়। Integrated terminal খুলে উপরকার command চালান। JavaScript syntax যাচাইয়ের জন্য `node --check app.js` এবং `node --check live-api.js` ব্যবহার করুন।

Compose log/debug command:

```sh
docker compose ps
docker compose logs --tail=100 web api worker db redis zap juice-shop dvwa
docker compose logs -f api worker
```

Port `3000`, `3001` বা `8081` আগে থেকেই ব্যবহৃত হলে অন্য local app বন্ধ করুন, অথবা host-side port বদলালেও সেটি `127.0.0.1`-এ bind রাখুন এবং dashboard link-ও মিলিয়ে বদলান। API যদি task queue unavailable বলে, Redis ও worker log দেখুন। Target lab network-এ resolve না হলে দুই target container চালু আছে কি না এবং worker-এর `lab` network আছে কি না যাচাই করুন। Migration check-এ পরিবর্তন দেখালে model change পর্যালোচনা করে migration তৈরি ও commit করুন, তারপর test আবার চালান। সমস্যা সমাধানের নামে host networking বা arbitrary target চালু করবেন না।

Data রেখে stack থামাতে:

```sh
docker compose down
```

PostgreSQL-এর scan/finding history-সহ সব local data মুছতে:

```sh
docker compose down -v
```

এই deletion ফেরানো যায় না। Docker ছাড়া শুধু static demo চালাতে `python3 -m http.server 3000 --bind 127.0.0.1` চালান। সেটি synthetic data দেখাবে, কোনো scan করবে না।

### দুই সদস্য, ১৬ সপ্তাহের project plan

একজন Django, data model, Celery এবং scanner integration-এর দায়িত্ব নিতে পারেন। অন্যজন dashboard, report, documentation এবং test evidence দেখতে পারেন। দুজনেই scope/network boundary review করবেন, integration-এ জুটি বেঁধে কাজ করবেন এবং শেষ demo একসঙ্গে rehearse করবেন।

সপ্তাহ ১–২: lab-only scope অনুমোদন, দায়িত্ব বণ্টন, workflow sketch ও toolchain setup। সপ্তাহ ৩–৪: target, finding schema, status transition ও dashboard wireframe। সপ্তাহ ৫–৬: Django model, migration, API, seed command ও test। সপ্তাহ ৭–৮: Compose network এবং loopback access যাচাই। সপ্তাহ ৯–১০: fixed-port Nmap XML parser, ZAP passive baseline এবং active scan safeguard। সপ্তাহ ১১–১২: remediation event history, verification rescan, CSV/PDF। সপ্তাহ ১৩–১৪: evidence-derived metric এবং unauthorized/negative test। সপ্তাহ ১৫–১৬: integration bug fix, limitation documentation, teacher demo rehearsal ও প্রমাণসহ presentation।

### শিক্ষকের সামনে demo sequence

প্রথমে architecture দেখান এবং বোঝান যে hosted Preview synthetic demo, আর বাস্তব scanner শুধু local Compose-এ চলে। Compose network ও তিনটি loopback port দেখান। Juice Shop খুলে dashboard থেকে শুধুমাত্র Juice Shop-এর passive Nmap/ZAP scan queue করুন। দেখান Nmap শুধু নির্দিষ্ট একটি service port পরীক্ষা করে। একটি finding-এর evidence ও CVSS source ব্যাখ্যা করুন। Fix করার পর status history এবং একই scanner দিয়ে পুনরায় scan না করলে Verified না হওয়ার নিয়ম দেখান। শেষে PDF/CSV scope disclosure ও analytics formula দেখান। Active scanning ঐচ্ছিক রাখুন; scanner ফলকে কখনো “সিস্টেম নিরাপদ”—এর প্রমাণ হিসেবে দেখাবেন না।

## References

[1]: https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/ "Django 5.2 deployment checklist"
[2]: https://docs.docker.com/compose/how-tos/networking/ "Networking in Compose"
[3]: https://hub.docker.com/_/postgres "Official PostgreSQL Docker image"
[4]: https://docs.celeryq.dev/en/stable/django/first-steps-with-django.html "Celery first steps with Django"
[5]: https://docs.celeryq.dev/en/stable/getting-started/backends-and-brokers/redis.html "Celery Redis broker and result backend"
[6]: https://nmap.org/book/output-formats-xml-output.html "Nmap XML output"
[7]: https://www.zaproxy.org/docs/docker/about/ "OWASP ZAP Docker user guide"
[8]: https://devguide.owasp.org/en/07-training-education/01-vulnerable-apps/01-juice-shop/ "OWASP Juice Shop training guide"
[9]: https://github.com/digininja/DVWA "Damn Vulnerable Web Application"
[10]: https://antigravity.google/docs/getting-started/ "Google Antigravity getting started"
[11]: https://hub.docker.com/r/bkimminich/juice-shop/tags "OWASP Juice Shop image tags"
[12]: https://github.com/digininja/DVWA/pkgs/container/dvwa "DVWA GitHub Container Registry package"
