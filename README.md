\# SentinelX CTEM

\### Continuous Threat Exposure Management Platform



SentinelX is a local-first Continuous Threat Exposure Management (CTEM) platform designed to identify, monitor, analyze, and manage security exposures across authorized web applications and lab environments.



It integrates vulnerability scanning, security findings management, remediation tracking, and report generation into a centralized dashboard.



> \*\*Important:\*\* SentinelX is intended for authorized security testing and educational purposes only. Always obtain explicit permission before scanning any live system.



\---



\## Project Overview



Traditional vulnerability scanners often provide raw security alerts without a centralized workflow for managing and tracking remediation.



SentinelX addresses this challenge by providing a centralized platform where security teams can:



\- Register and manage authorized targets.

\- Perform baseline and active security assessments.

\- Identify potential vulnerabilities and security misconfigurations.

\- Review findings by severity and category.

\- Track remediation progress.

\- Generate security assessment reports.



\## Key Features



\### 1. Target Management

\- Register and manage web application targets.

\- Support local lab targets and authorized live websites.

\- Validate target authorization before scanning.

\- Maintain target information centrally.



\### 2. Vulnerability Scanning

\- OWASP ZAP integration for web application security testing.

\- Nmap integration for network and service discovery.

\- Baseline scanning for passive security assessment.

\- Active scanning for deeper testing of authorized targets.



\### 3. Security Findings Management

\- Centralized vulnerability findings.

\- Severity-based classification.

\- Finding status tracking.

\- Remediation workflow.

\- Verification tracking for resolved findings.



\### 4. Dashboard

\- Centralized security overview.

\- Target and scan monitoring.

\- Vulnerability statistics.

\- Security findings visibility.



\### 5. Reporting

\- Export findings in CSV format.

\- Generate PDF security reports.

\- Review assessment results for documentation and remediation planning.



\### 6. Local Vulnerable Lab

SentinelX supports controlled testing using intentionally vulnerable applications:



\- OWASP Juice Shop

\- Damn Vulnerable Web Application (DVWA)



These environments provide a safe way to demonstrate vulnerability assessment workflows.



\---



\## Technology Stack



| Component | Technology |

|---|---|

| Backend | Python, Django |

| Frontend | HTML, CSS, JavaScript |

| Database | PostgreSQL |

| Background Tasks | Celery |

| Message Broker | Redis |

| Web Security Scanner | OWASP ZAP |

| Network Scanner | Nmap |

| Containerization | Docker, Docker Compose |

| Testing Environment | OWASP Juice Shop, DVWA |



\---



\## Architecture Overview



```text

&#x20;                SentinelX Dashboard

&#x20;                        |

&#x20;                        v

&#x20;                  Django Backend

&#x20;                        |

&#x20;            +-----------+-----------+

&#x20;            |           |           |

&#x20;            v           v           v

&#x20;        PostgreSQL    Redis      API Layer

&#x20;                        |

&#x20;                        v

&#x20;                   Celery Worker

&#x20;                        |

&#x20;                 +------+------+

&#x20;                 |             |

&#x20;                 v             v

&#x20;              OWASP ZAP      Nmap

&#x20;                 |             |

&#x20;                 +------+------+

&#x20;                        |

&#x20;                        v

&#x20;                 Scan Results

&#x20;                        |

&#x20;                        v

&#x20;              Findings Management

&#x20;                        |

&#x20;               +--------+--------+

&#x20;               |                 |

&#x20;               v                 v

&#x20;         Remediation       PDF / CSV Reports

```



\---



\## Installation and Setup



\### Prerequisites



Install the following:



\- Docker Desktop

\- Docker Compose

\- Git



\### 1. Clone the Repository



```bash

git clone https://github.com/EftiMasrafi/SentinelX-CTEM.git

cd SentinelX-CTEM

```



\### 2. Configure Environment Variables



Create your local `.env` file using the example:



```bash

cp .env.example .env

```



On Windows PowerShell:



```powershell

Copy-Item .env.example .env

```



Update the environment variables with appropriate local values. Use strong, unique secrets.



\### 3. Start the Application



```bash

docker compose up -d --build

```



\### 4. Access the Dashboard



Open your browser:



```text

http://localhost:3000

```



The application is designed for local demonstration and controlled testing.



\---



\## Example Testing Environments



| Application | Purpose |

|---|---|

| OWASP Juice Shop | Web application vulnerability testing |

| DVWA | Practical security assessment and learning |



Only scan systems for which you have explicit authorization.



\---



\## Security and Ethical Use



SentinelX is developed for:



\- Cybersecurity education.

\- Authorized vulnerability assessments.

\- Controlled penetration-testing laboratories.

\- Security monitoring and remediation demonstrations.



Do not use this platform to scan, attack, or test systems without permission.



The project should be deployed with appropriate security controls before any production use. Do not expose the local demonstration stack directly to the public internet.



\---



\## Project Goals



The main goal of SentinelX is to demonstrate how multiple security assessment tools can work together in a centralized CTEM workflow.



It focuses on:



1\. Asset and target management.

2\. Exposure identification.

3\. Vulnerability prioritization.

4\. Remediation tracking.

5\. Security reporting.



\---



\## Author



\*\*Efti Masrafi\*\*



GitHub: https://github.com/EftiMasrafi



\---



\## License



No license has been specified yet. All rights reserved unless a license is added to this repository.



