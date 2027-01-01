# ChaiOps: build plan

Status: all stages, 0 to 14, are built and tested.

## Decisions

- Plain HTML, CSS and JavaScript. No framework, build step, login or API key.
- It opens by double-clicking `index.html` and also runs on GitHub Pages.
- Each stage's lessons live in their own file, so adding a stage does not disturb earlier ones.
- ChaiCart starts as one web page and grows into a small Python (Flask) shop with a PostgreSQL database.
- Progress and notes stay in the browser (localStorage), with export and import to a file.
- Videos: English and Hindi choices to start. Videos are links only.

## Stages

| Stage | Lessons | ChaiCart story | Work the learner can submit |
|---|---|---|---|
| 0. Basics | 7 | First day: learn how the shop's web page reaches customers | ChaiCart page and app lifecycle diagram |
| 1. Linux | 12 | The shop's server is messy and nobody knows it | Practice server built with Vagrant, health checklist and cron job |
| 2. Networking, web servers and databases | 12 | Customers cannot reach the shop, and orders are kept in a text file | Nginx reverse proxy with HTTPS, and an orders database with a tested backup |
| 3. Git and GitHub | 7 | Two people overwrite each other's work | Public repository with a reviewed pull request |
| 4. Scripting | 7 | Daily checks are done by hand | Bash backup script and Python health checker |
| 5. Docker | 8 | "It works on my machine" | ChaiCart and database running with Compose |
| 6. CI/CD | 9 | A Friday release breaks the shop | Tested pipeline with a working rollback |
| 7. Cloud (AWS) | 10 | The shop needs to run beyond one computer | Architecture, budget alarm, cloud or local deployment |
| 8. IaC | 6 | Nobody remembers how the servers were set up | Terraform module and Ansible playbook |
| 9. Kubernetes | 11 | Festival sale traffic is coming | ChaiCart on a local cluster, packaged with Helm |
| 10. Observability and SRE | 9 | The shop is slow and customers notice first | Dashboard, alert, SLO and incident review |
| 11. Security | 6 | A password is found in the code | Security review with fixes |
| 12. AI in DevOps | 6 | ChaiCart adds a small AI helper | AI helper with cost, quality and privacy checks |
| 13. Job preparation | 7 | Present the finished project honestly | Portfolio, resume and mock interview record |
| Optional: Go basics | 5 | The shop needs a small, fast health-check tool | Health checker written in Go |

| 15. MLOps (second career path) | 10 | ChaiCart wants to know how much chai it sells tomorrow | Sales forecast from data to cluster |

Total: 117 core lessons, plus 10 MLOps lessons for the second career path and 5 optional Go lessons.

## Topics added by request

- **VirtualBox and Vagrant (Stage 1):** one lesson on building a free practice Linux server on your own computer. WSL is offered as a lighter choice for computers with little memory or without support for VirtualBox.
- **Apache (Stage 2):** one lesson on serving ChaiCart with Apache and comparing it with Nginx.
- **Database basics (Stage 2):** two lessons. Tables and simple SQL with PostgreSQL, then users, backup and restore.
- **Grafana Loki (Stage 10):** one lesson on collecting and searching logs next to Prometheus metrics.
- **Go basics (optional stage):** can start any time after Stage 4. It never blocks the main route or the daily plan.

## Gaps filled after review

| Stage | New lesson | Why it was missing something important |
|---|---|---|
| 1 | Search and change text with grep, sed and awk | Daily work with logs |
| 2 | Caching and message queues | Common parts of real systems |
| 3 | Documentation and runbooks | Teams rely on clear written steps |
| 5 | Image registries | Images must be stored and shared |
| 6 | Build tools and artifacts | Pipelines package code before deploying it |
| 6 | Blue-green, canary and feature flags | Safer ways to release |
| 7 | Serverless, and AWS compared with Azure and Google Cloud | Jobs use different clouds |
| 7 | Backup and disaster recovery | A backup counts only when a restore works |
| 9 | GitOps with Argo CD | A common way to deploy to Kubernetes |
| 10 | Tracing with OpenTelemetry | Follow one request across services |
| 11 | Secret stores, SBOM and image signing | Know what is inside your software |
| 13 | Final project | One complete piece of evidence |
| 13 | Tickets, on-call work and certificates | How junior work is organised |

## Second review (28 December 2026)

- All 122 lessons were read again. About 100 texts were repaired: steps that could not work, wrong sample outputs, two lessons that said different things, and old versions (Alpine 3.24, registry 3, Ubuntu 24.04 in WSL). No marked quiz answer was wrong.
- New section "Good to know next" (`js/data/extras.js`): 63 short topics under 50 lessons, for example symbolic links, mounting disks, rebase, ECS and Fargate, taints, drain, operators, load tests and job titles. They are optional: no quiz, no XP, not in the simulator. The number of lessons stays 122.
- **Undo and uninstall (`js/data/undo.js`, page `#/undo`):** step-by-step removal of everything that the lessons create or install: the whole practice server (Vagrant, WSL, Multipass), programs on the laptop, single parts per stage, and things on GitHub, Docker Hub and AWS. Each lesson that makes something shows its own steps in "Undo this on your computer". The search finds them too. Both books end with a chapter "Undo and uninstall"; the MLOps book has only the parts that it needs. The Linux, Docker, Terraform, Kubernetes, Vagrant, Multipass and `wsl --unregister` steps ran for real in throw-away systems (Vagrant with containers in place of VirtualBox, Multipass on Linux). Not run: the uninstall windows of VS Code, Vagrant and VirtualBox on Windows, everything on a Mac, and `wsl --uninstall`. **Terraform: the AWS provider is fixed to 6.0.0**, because newer ones (seen with 6.30.0 and 6.75.0) ask `ACCOUNT.127.0.0.1` for bucket tags, which does not work with Moto.
- Previous and Next are now two large buttons with the lesson title, plus small ones at the top of each lesson. Stage and checkpoint pages have them too.
- Added 108 public videos from the channel Abhishek.Veeramalla to 81 lessons (`js/data/videos.js`). All videos of the course were checked on YouTube, and one that had become members-only was removed.
- gnu.org could not be opened in several checks, so all links to it now go to the Ubuntu manual pages.

## Third step (30 December 2026)

- **MLOps (Stage 15, second career path, not optional):** DevOps and MLOps have separate roadmaps that share no lesson (`DQ.paths`), and the learner makes one of them the goal. DevOps has Stages 0 to 13. On the MLOps roadmap, step 1 is information: the DevOps subjects to know first, with links. Steps 2 to 8 are the lessons of Stage 15 in five groups, the project, and the job preparation. The mock interview has a topic for MLOps jobs. Content: pandas, a first model, repeatable training with tests, DVC, MLflow, FastAPI with Docker, GitHub Actions, Kubernetes, drift and retraining, and SageMaker next to Azure Machine Learning and the Gemini platform (Vertex AI). All scripts ran on Ubuntu 24.04, and the simulator shows the same numbers. The workflow for GitHub Actions was checked with actionlint, but did not run on the real GitHub.
- **Study guide:** a book with the same page for each lesson, a chapter for each stage, a page for error messages, a repeat plan, and PDF print. It is made from the lessons.
- **Same job, other names:** 43 lessons show what does the same job at AWS, Azure, Google Cloud and elsewhere.
- **New job topics:** Active Directory and Entra ID, Azure DevOps, ticket systems and ITIL words.

## Improvements made while building

- Added a Stage 0 lesson on setting up a computer and installing software safely.
- Every stage ends with a 10-question checkpoint (80% to pass). Learners can take it early to test what they know.
- Each lesson is split into four steps, so it fits a daily plan of 15, 30 or 60 minutes.
- Commands are shown for Windows and for Mac or Linux.
- Added a glossary of every new word.
- Safe habits (safe installs, no blame, rollback) start in Stage 0 and do not wait for the security stage.
- Added an automatic test page, `tests.html`.

## When each feature arrives

- With Stage 0: roadmap, lessons, daily plan, XP, streaks, badges, quizzes, notes, search, dark mode, cheat sheets, spaced-repetition flashcards, video preferences, weekly review, portfolio, export and import.
- With Stage 1: simulated terminal with goals for every Linux lesson and a free practice page, labelled as a simulation. Commands are added in later stages. The app also moved to its blue palette.
- With Stage 2: the simulator also has a pretend network, firewall, Nginx, Apache, PostgreSQL and Redis.
- With Stage 3: the simulator also has Git, the `gh` tool and a pretend GitHub. The Portfolio page shows live GitHub activity through the public API (public data only, limited requests per hour, works without it when offline).
- With Stage 4: the simulator runs real Bash scripts and a small part of Python 3. It has a small editor for `nano` and `crontab -e`, a pretend web API, `jq` and ShellCheck.
- With Stage 5: the simulator also has a pretend Docker with images, builds, containers, volumes, networks, Compose and a registry. Nothing is downloaded, and no container really runs.
- With Stage 6: the simulator also has `make`, checksums and a pretend GitHub Actions with runs, logs, secrets, artifacts, caches, required checks and a pretend image registry. Nothing goes to the real GitHub.
- With Stage 7: all lessons use Moto, a pretend AWS in a container, so no account is needed. The simulator has the `aws` command for 12 services, and also `diff`, `cmp`, `xargs`, `time`, `zip` and `base64`. A real AWS account is optional in each lesson, always after the costs.
- With Stage 8: OpenTofu and the licence of Terraform, state with a lock file in S3 (the DynamoDB lock is outdated), tests with a mock, drift checks, import and moved blocks, Ansible Vault, and where Packer, CloudFormation, CDK and Pulumi fit. The simulator now knows `terraform` and `ansible`.
- With Stage 9: a free local cluster with k3d, Helm 4, Argo CD, Pod Security, network policies, and the Gateway API as the successor of the Ingress (ingress-nginx is retired since March 2026). The simulator now knows `kubectl`, `k3d` and `helm`, with a pretend cluster and a pretend Argo CD.
- With Stage 10: a pretend Prometheus, Grafana, Loki, Alloy, Alertmanager and Jaeger in the simulator, and a small part of PromQL and LogQL.
- With Stage 11: pretend security tools in the simulator, for finding secrets, weak packages, and mistakes in images and settings.
- With Stage 12: a pretend Ollama in the simulator with fixed answers. It is not a real AI, and the lessons say so.
- With Stage 13: resume builder (with print, PDF and Markdown) and mock interviews with a clock. The resume refuses ChaiCart as a job. Git, dates and Compose in the simulator know more options.
- With Stage 14: a small Go in the simulator, written for ChaiOps: compiler messages, goroutines, tests, builds for other systems, an image from scratch and a pipeline. It knows only a part of the language and was not compared with the real Go.

A feature does not appear in the app until it works.

## Every lesson contains

Why it matters, simple explanation, analogy, diagram, commands part by part, expected output, common errors, hands-on task, break-and-fix challenge, quiz, interview questions, personal notes. New terms are defined on first use.

## Rules for each stage

1. Use official documentation and well-known free resources. Open every link before adding it; mark any that could not be checked.
2. Before every cloud step, warn about possible charges and give a free local alternative.
3. Portfolio shows submitted work only, labelled as a learning project and never as job experience.
4. Test at phone and desktop sizes, in light and dark mode, by keyboard, and with saved progress reloaded, exported and imported.
5. Run commands for real where possible. List whatever could not be tested.
