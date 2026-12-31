/* The whole route. A stage opens only when "ready" is true and its lessons are loaded. */
DQ.stages = [
  { n: 0, title: 'Basics', count: 7, ready: true,
    story: 'Your first day at ChaiCart. Learn how the shop page reaches a customer.',
    project: {
      title: 'ChaiCart page and lifecycle map',
      brief: 'Put your Stage 0 work together: a simple shop page and a map showing how a change to that page travels from an idea to customers.',
      steps: [
        'Open the `index.html` you made in lesson 4. Check that it shows a shop name, three products with prices, and opening hours.',
        'Draw the eight lifecycle steps from lesson 5 on paper or in a free drawing tool.',
        'Under each step, write one sentence about ChaiCart. Example: "Test: check every price before release."',
        'Mark two steps you would automate first and write why.',
        'Submit it below. A link is optional. You will get a public GitHub link in Stage 3.'
      ]
    } },
  { n: 1, title: 'Linux', count: 12, ready: true, adds: 'Includes a free practice server with VirtualBox and Vagrant, and searching text with grep, sed and awk.', story: 'The shop server is messy and nobody knows it.',
    project: { title: 'ChaiCart server: built, checked and backed up', brief: 'Bring everything from this stage together on your practice server. The result is a server that another person can rebuild, check and restore.', steps: [
      'Rebuild your server from the `Vagrantfile` with `vagrant destroy` and `vagrant up`. With WSL or Multipass, run `setup.sh` again.',
      'Create a user and a group for the shop team. Protect `orders.csv` with mode 640.',
      'Run the ChaiCart page as a systemd service that starts at boot.',
      'Write `health.sh`. It prints the date, `uptime`, `free -h`, `df -h /` and `systemctl is-active chaicart`.',
      'Run `health.sh` every hour with cron and save the output in `health.log`.',
      'Run your backup every night. Restore it once and compare the files.',
      'Write a one-page checklist: "How to check this server in five minutes".',
      'Submit it below. Say what you tested and what went wrong. You will put these files on GitHub in Stage 3.'
    ] } },
  { n: 2, title: 'Networking, web servers and databases', count: 12, adds: 'Includes Nginx, Apache, database basics, caching and message queues.', story: 'Customers cannot reach the shop, and orders are kept in a text file.', ready: true,
    project: { title: 'ChaiCart online: HTTPS, two copies and a safe database', brief: 'Bring everything from this stage together on your practice server. Customers reach the shop by name, one failure does not close it, and the orders can be restored.', steps: [
      'Draw the network: your computer, the server, the ports, Nginx, both copies of the app and the database. Mark what is open to customers.',
      'Run two copies of the shop with `chaicart@8001` and `chaicart@8002`. They listen only on `127.0.0.1`.',
      'Join two settings files from the lessons: port 80 redirects to HTTPS, and the block for port 443 uses `proxy_pass` to reach both copies.',
      'Turn on the firewall with only SSH, 80 and 443 open. Test it from your own computer.',
      'Keep the orders in PostgreSQL. Make the role `reporter`, which can only read.',
      'Back up the database every night with cron. Restore it once into `shop_test` and compare the numbers.',
      'Stop one copy while you reload the shop. Write down what customers would see. Then stop both, and find the error in the Nginx log.',
      'Write a one-page runbook, a short guide for bad days: "The shop does not open. What do I check, in which order?"',
      'Submit it below. Say what you tested and what went wrong. Do not include private keys, passwords or real names.'
    ] } },
  { n: 3, title: 'Git and GitHub', count: 7, adds: 'Includes writing good documentation and runbooks.', story: 'Two people overwrite each other\'s work.', ready: true,
    project: { title: 'ChaiCart on GitHub: a clean repository and a reviewed change', brief: 'Bring your work from Stages 0 to 3 into one public repository. A stranger can understand it, start it, and see how you work. It is free, and you need no payment card.', steps: [
      'Put the page, the scripts, the service files, the web server settings, `shop.sql` and the `Vagrantfile` into `~/shop`, in folders with clear names.',
      'Before you publish, check every file and every old commit for passwords, keys, real names and work files.',
      'Write a `.gitignore`, a `README.md` and `docs/runbook.md`.',
      'Push it to a public repository `chaicart`. Use your private GitHub email address in the commits.',
      'Protect `main`, so that changes need a pull request.',
      'Open an issue, solve it in a branch, and open a pull request with what, why and how you tested it.',
      'Ask a friend or a study partner to review it. Answer each comment. If you have no reviewer, write your own comments and say so honestly.',
      'Cause one merge conflict on purpose, solve it, and describe it in two sentences in the pull request.',
      'Mark the result with the tag `v1.0`. Test the README on a clean practice server.',
      'Submit it below with the link to your repository. Say what you tested, and if another person reviewed it.'
    ] } },
  { n: 4, title: 'Scripting', count: 7, adds: 'Includes small tests for your scripts, JSON, web APIs and ShellCheck.', story: 'Daily checks are done by hand.', ready: true,
    project: { title: 'ChaiCart helpers: a backup script and a health checker', brief: 'Replace the daily work by hand with two small tools that another person can trust: a backup in Bash and a health checker in Python. Everything runs on your own practice server. It is free.', steps: [
      'Put `backup.sh`, `healthcheck.py` and `test_healthcheck.py` into the folder `scripts` of your repository.',
      '`backup.sh` uses strict mode, writes a log line with the time, tests the archive, and keeps the seven newest copies.',
      'Restore one backup into `/tmp/restore`, and compare it with `diff -r`.',
      'Add the database from Stage 2 to the backup: `pg_dump shop` into a second file. Test what happens when the database is stopped.',
      '`healthcheck.py` has `--help`, `--timeout` and `--retries`. It gives exit code 1 when an address fails.',
      'Write at least five unit tests. Break the code once on purpose, and see a test fail.',
      'Run ShellCheck on every Bash script, and repair what it finds.',
      'Let cron run both tools. Read the logs after one day.',
      'Test three bad days: a full disk or a missing folder, a stopped shop, and a wrong option. Write down each message and exit code.',
      'Update the README and the runbook. Bring the change to `main` with a pull request.',
      'Submit it below with the link. Say what you tested and what went wrong. Check first that no password is in the files.'
    ] } },
  { n: 5, title: 'Docker', count: 8, adds: 'Includes image registries.', story: 'The shop works on one laptop and fails on another.', ready: true,
    project: { title: 'ChaiCart and its database, running with Compose', brief: 'Pack the shop API into a small and safe image, and start it together with PostgreSQL with one command. Everything runs on your own practice server. It is free, and you need no account.', steps: [
      'Put `app.py`, `requirements.txt`, `Dockerfile`, `.dockerignore`, `compose.yaml` and `init.sql` into your repository.',
      'The image has two stages, a fixed base version, a normal user and a health check. Write its size into the README.',
      'Check the image for secrets with `docker history` and `docker run --rm IMAGE ls -la`.',
      'The database has a named volume and no published port. The API waits until it is healthy, and is published only on `127.0.0.1`.',
      'The password is only in `.env`. Git ignores this file. Commit an `.env.example` without real values.',
      'Put the Nginx from Stage 2 in front of the API, on the server or as a third service.',
      'Prove that the data survives: change a price, run `docker compose down` and `docker compose up -d`, and read the price again.',
      'Back up the database with `pg_dump`, and restore it once into a second, empty database container.',
      'Test three bad days: the database is stopped, the password is wrong, and the port is taken. Write down what you see, and how you find the reason.',
      'Push the image to your own registry on `localhost:5000`, delete it on the server, and start the shop from the registry image.',
      'Test your README on a clean practice server: a stranger needs only Docker, Git and your text.',
      'Bring the change to `main` with a pull request, and submit it below with the link. Say what you tested and what went wrong.'
    ] } },
  { n: 6, title: 'CI/CD', count: 9, adds: 'Includes build tools, blue-green and canary releases, and feature flags.', story: 'A Friday release breaks the shop.', ready: true,
    project: { title: 'A tested pipeline with a working rollback', brief: 'Build the way from a pull request to a running version. Every change is tested, each image has the number of its commit, and a bad version goes back by itself. Use a public practice repository: there the normal GitHub runners are free. The deploy runs on your own practice server.', steps: [
      'Write at least five tests for the shop API. One of them would have found the wrong port of the Friday release.',
      'Write a Makefile with `test`, `package` and `clean`. The pipeline uses the same commands as you.',
      'Write `ci.yml`: lint and tests run on each pull request, side by side, with a timeout.',
      'Protect `main`: changes need a pull request, and the checks must be green. Prove it with a red pull request.',
      'Write `image.yml`: test, build, smoke test, and push to `ghcr.io` with the commit number as the tag.',
      'Give every workflow the smallest `permissions`, and pin the actions to commit numbers.',
      'Search the repository and its history for secrets. Write down how you searched.',
      'Write `compose.yaml` and `deploy.sh` with a health check. Deploy two good versions from the registry.',
      'Deploy a bad version on purpose. Measure how long it takes until the old one is back.',
      'Choose blue-green or canary, build it with Nginx, and show with a `curl` loop what customers see.',
      'Write a `RUNBOOK.md`: how to deploy, how to go back, what to do when the database has changed.',
      'Submit the project below with the link. Say what you tested, what went wrong, and that this is a learning project.'
    ] } },
  { n: 7, title: 'Cloud (AWS)', count: 10, adds: 'Includes serverless, disaster recovery, and how Azure and Google Cloud compare.', story: 'The shop outgrows one computer.', ready: true,
    project: { title: 'The shop in the cloud, planned, priced and rebuilt', brief: 'Plan the cloud for ChaiCart, set the budget alarm first, and build it with scripts in the pretend AWS on your computer. This costs nothing and needs no account. A small part in the real AWS is optional. Then prove that you can lose a region and come back.', steps: [
      'Create a budget with two e-mail alarms before anything else. In a real account do the same, and switch on MFA for the root user.',
      'Draw the architecture on one page: region, two zones, subnets, ports, database, files, backups. Answer the six questions from lesson 10.',
      'Calculate the price of one month with `costs.py`. Name the most expensive part, and one cheaper way.',
      'Build the network with `network.sh`. Prove with commands that the database is not public, and that only the shop servers may reach it.',
      'Write the policies for a reader, an editor, the server and the pipeline. No policy has `*` for both Action and Resource.',
      'Build the load balancer and the scaling group with 2 to 4 servers. Break one server, and show that it is replaced.',
      'Run the shop for real, free and local: two containers behind Nginx, with PostgreSQL in a container. Say clearly in the README what really runs, and what is only pretended.',
      'Make a backup in two regions, delete the first bucket, restore, and check the checksum. Write down RPO and RTO that you measured.',
      'Write `DISASTER.md` and `CLEANUP.md`. Run `leftovers.sh` for each region. The result must be empty.',
      'Submit the project below with the link. Say what you tested, what went wrong, what was pretended, and that this is a learning project.'
    ] } },
  { n: 8, title: 'Infrastructure as Code', count: 6, adds: 'Includes OpenTofu, tests for your infrastructure, Ansible Vault, and where Packer, CloudFormation and Pulumi fit.', story: 'Nobody remembers how the servers were set up.', ready: true,
    project: { title: 'A Terraform module and an Ansible playbook for ChaiCart', brief: 'Write the shop down as code: a tested Terraform module for the network, used for a test shop and for the real shop, and an Ansible role that sets up the web server. Everything runs free on your own computer. Then delete it, and build it again from the files.', steps: [
      'Make a repository with the folders `platform` and `servers`. The first commit has a `.gitignore` that keeps the state, `.terraform/` and `.vault-pass` out.',
      'Write the module `modules/network` with variables, a validation, outputs and a `README.md` with an example. Say what each part costs in a real account.',
      'Use it in `dev` and `prod`, each with its own state in a bucket with versions and a lock. Keep `allowed_account_ids` in the provider.',
      'Write at least four tests with a mock. Show in the README one mistake that a test found.',
      'Let GitHub Actions run `fmt`, `validate` and `test` for each pull request. No cloud key is stored in GitHub.',
      'Make drift by hand, find it with `plan -detailed-exitcode`, and write down how you decided to repair it.',
      'Write the role `web` with defaults, a template and a handler. The second run must say `changed=0`.',
      'Lock a practice password with Ansible Vault. Prove that no readable secret is in Git, also not in the old commits.',
      'The big test: destroy `dev`, remove the web server settings, and build both again only from the repository. Measure the time.',
      'Submit the project below with the link. Say what ran in the pretend AWS, what ran for real, what went wrong, and that this is a learning project.'
    ] } },
  { n: 9, title: 'Kubernetes', count: 11, adds: 'Includes GitOps with Argo CD.', story: 'Festival sale traffic is coming.', ready: true,
    project: { title: 'ChaiCart on a local cluster, packaged with Helm', brief: 'Bring the shop into a small Kubernetes cluster on your own computer: the API, the database, a front door, health checks, automatic scaling and safe rights. Pack the API as a Helm chart, and let Argo CD keep the cluster equal to your Git repository. It is all free.', steps: [
      'Make a folder `k8s` in your ChaiCart repository, with `k3d.yaml` and a short text: how do I start the cluster, and how do I delete it?',
      'Run the API as a Deployment with probes, requests and a memory limit. Settings come from a ConfigMap, the password from a Secret that is **not** in Git.',
      'Run the database as a StatefulSet with a claim. Prove that the data survives when the pod is deleted.',
      'Make the backup each night with a CronJob, and restore it once. Write down how long it took.',
      'Open the shop through the Ingress. Show a 404 and a 503, and explain the difference in the README.',
      'Do the festival test: start the load, and write down the number of pods every 30 seconds, up and down again.',
      'Close the doors: a role that only reads, the Pod Security level `restricted`, and a NetworkPolicy for the database. Write down how you tested each one.',
      'Pack the API as a Helm chart. Install a test shop and the real shop from it, and show a bad upgrade that goes back by itself.',
      'Let Argo CD follow your repository. Change something by hand, and show that it is taken back. Go back once with `git revert`.',
      'Submit the project below with the link. Say what ran in your cluster and what only in the simulator, what went wrong, and that this is a learning project.'
    ] } },
  { n: 10, title: 'Observability and SRE', count: 9, adds: 'Includes Prometheus, Grafana, Loki and tracing with OpenTelemetry.', story: 'Customers notice problems before the team does.', ready: true,
    project: { title: 'Dashboard, alert, SLO and incident review', brief: 'Give ChaiCart eyes and ears: metrics, a dashboard, tested alerts, logs in one place and traces. Set a clear target, break the shop on purpose, and write an honest review. It is all free, on your own computer.', steps: [
      'Make a folder `monitoring` in your ChaiCart repository. Write in the README how to start the whole stack, and how to delete it.',
      'Give the API metrics and JSON logs. Explain in two sentences why no label contains a guest number.',
      'Let Prometheus collect from the API and the server. Show all targets as `up`.',
      'Build a dashboard from a file with at most six panels. Each one has a title and a unit. Add a screenshot.',
      'Write at least two alerts with a runbook, and a test with `promtool test rules`. Run the test in your pipeline.',
      'Bring all logs to Loki, and write down three useful LogQL questions with their answers.',
      'Add tracing, and show one slow request: which span took the time?',
      'Write the SLO of the shop: what do you measure, which target, which window, how many minutes of budget?',
      'Do an incident exercise with a friend. Write the timeline, a review without blame, and two or three tasks.',
      'Submit the project below with the link. Say what ran on your computer and what only in the simulator, what went wrong, and that this is an exercise in a learning project.'
    ] } },
  { n: 11, title: 'Security', count: 6, adds: 'Includes secret stores, and checking where your software comes from.', story: 'A password is found in the code.', ready: true,
    project: { title: 'Security review with fixes', brief: 'Look at your own ChaiCart like a thief, and repair it like a friend. Find secrets, unsafe input, old packages and open doors, prove each finding, and close the worst ones. Only your own practice shop. It is all free.', steps: [
      'Make a folder `security` in your ChaiCart repository. Write a threat model: three things of value, at least five threats, two numbers for each.',
      'Scan the whole Git history for secrets. If something real is there, rotate it first.',
      'Add the hook and the pipeline file. Show that a commit with an invented key is stopped.',
      'Bring one secret into OpenBao, with a policy that may only read this one. Show one allowed and one refused request.',
      'Show one injection in your own practice shop, repair it, and show that good input still works.',
      'Scan packages and settings with Trivy. Repair everything HIGH or CRITICAL that has a repair.',
      'Write an SBOM, and pin your actions and your base image.',
      'Harden your practice server: SSH with keys only, firewall, Fail2ban, automatic updates. Keep a way back.',
      'Write `security/review.md`: finding, how bad, proof, repair, and what you did not check. Leave out real passwords and addresses.',
      'Submit the project below with the link. Say that it is an exercise on your own learning project, not a professional penetration test.'
    ] } },
  { n: 12, title: 'AI in DevOps', count: 6, story: 'The shop adds a small AI helper.', ready: true,
    project: { title: 'AI helper with cost, quality and privacy checks', brief: 'Build a small helper that answers questions from the runbooks of ChaiCart. It runs on your own computer, shows its sources, is tested with known questions, and cannot do harm. It is free: no account, no key.', steps: [
      'Make a folder `helper` in your ChaiCart repository. Write in the README how to start Ollama and which model you use. Start it only on `127.0.0.1`.',
      'Write `helper.py` with a timeout, a limit for the answer, and a log that contains only numbers.',
      'Bring in at least five runbooks, and answer questions with the name of the file.',
      'Write a test set with at least 15 questions. Three of them have no answer in the files.',
      'Agree on a percentage before the test. Show the result, and one bad change that the test stops.',
      'Show tokens and time for one question. Calculate the cost for 1000 questions a day with prices that you looked up, with the date.',
      'Take personal data and secrets out before the model sees a text. Show one thing that your patterns do not find.',
      'Try three attacks with a changed prompt. Explain why no harm can happen.',
      'Write half a page: which data goes in, where it runs, what is stored, and where a person decides.',
      'Submit the project below with the link. Say which parts an AI wrote, how you checked them, and that this is a learning project.'
    ] } },
  { n: 13, title: 'Job preparation', count: 7, adds: 'Includes a final project, tickets, on-call work and certificates.', story: 'Present the finished project honestly.', ready: true,
    project: { title: 'Portfolio, resume and mock interview record', brief: 'Show your finished project honestly, and train for the real talk.', steps: ['Finish ChaiCart as version 1.0. A friend must be able to start it only with the README.', 'Write a README with a picture, three decisions, one thing that you learned with a number, and what is not finished.', 'Fill in the page "Resume" until all checks are done. Your projects stand under "Learning projects".', 'Write a review of one practice incident, and a handover for the next shift.', 'Do at least three mock interviews on the page "Interview", aloud, on three different days.', 'Note after each one: which question was hard, and what do you say next time?', 'Choose three real adverts, compare them with your resume, and send your first application.'], check: ['A friend started your project without help.', 'All checks on the resume page are done.', 'Three mock interviews are in the list.', 'Nothing in your papers calls a learning project a job.'] } },
  { n: 14, label: 'Go', optional: true, title: 'Go basics (optional)', count: 5, adds: 'You can start it any time after Stage 4.', story: 'The shop needs a small, fast health-check tool.', ready: true,
    project: { title: 'Health checker written in Go', brief: 'A small, tested program that tells ChaiCart what is down. One file, for each system.', steps: ['Finish the checker: timeout, several addresses at once with a limit, exit codes 0, 1 and 2.', 'Write table tests for check, and one test for checkAll. See them fail once.', 'Build it for Linux, Windows and Mac, with a version number.', 'Make an image from scratch: under 15 MB, not root, with certificates.', 'Put it into its own repository with a pipeline: gofmt, vet, test, build.', 'Write a short README: what it does, how to start it, what the exit codes mean, and that it is a learning project.'], check: ['It finds a closed port, a missing page and a server that is too slow.', 'It never waits longer than the timeout.', 'go test ./... is green in the pipeline.', 'The README does not call it job experience.'] } },
  { n: 15, label: 'MLOps', career: 'MLOps career', title: 'MLOps', count: 10, adds: 'Includes pandas, DVC, MLflow, drift, and SageMaker next to Azure and Google Cloud.', story: 'ChaiCart wants to know how much chai it sells tomorrow.', ready: true,
    project: { title: 'Sales forecast from data to cluster', brief: 'A small model that says how many cups ChaiCart will sell. Anyone can repeat the training, a pipeline tests it, it runs as a service, and it says when it gets too old. Free, on your own computer, without a graphics card.', steps: ['Make a folder `forecast` with the data, the training and exact versions of all packages.', 'Look at the data, and write down three facts and all holes.', 'Compare the model with a simple guess. Agree on a limit for the error before the test.', 'Give the data versions with DVC, and show that you can go back.', 'Keep a lab book with at least five tries in MLflow. Give the best one the name tag `champion`.', 'Put the model behind an API that refuses impossible questions, and pack it into an image without root.', 'Let a pipeline train and test at each change. Show one pull request that the gate has stopped.', 'Run two copies on your cluster. Bring a new version, and go back.', 'Write a drift check, and train a challenger with new days. Show the comparison.', 'Write half a page: what the model can do, what it cannot do, and which services you would use at AWS, Azure and Google Cloud. Say that the data is invented, and that this is a learning project.'], check: ['A new clone gives the same numbers.', 'A bad model cannot get through the pipeline.', 'The API, the container and the cluster give the same answer.', 'The drift check has found the coffee shop.', 'The README does not call it job experience.'] } }
];

/* Two careers, each with its own roadmap (#/roadmap/devops and #/roadmap/mlops). They share no lesson.
   DevOps: "order" is the list of stages. MLOps: only what is new for MLOps. What it needs from DevOps is information in step 1
   ("needs" before, "later" at the end), and "steps" groups the lessons of Stage 15.
   DQ.route() gives the stages of the chosen career. Daily plan, counters, book and "next" buttons follow it. */
DQ.paths = {
  devops: { name: 'DevOps', lead: 'The whole way to a junior DevOps job, one step after the other.', text: 'You build, deliver and run software: servers as code, clusters, monitoring and security.', jobs: 'Junior DevOps Engineer, Cloud Support, Site Reliability, Build and Release', order: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
    why: { 0: 'You see how a page travels from an idea to a customer.', 1: 'Most servers run Linux. You will use it every day.', 2: 'You find out why a page does not open.', 3: 'Every change goes through Git, also the settings of the servers.', 4: 'You let the computer do the boring work.', 5: 'You pack a program so that it runs everywhere.', 6: 'You bring a change to the customers, tested and without fear.', 7: 'The place where most companies run their software.', 8: 'You write servers down as code. Most DevOps adverts ask for it.', 9: 'Many programs, many computers, one way to run them.', 10: 'You see a problem before the customers do.', 11: 'You find secrets and weak packages before a thief does.', 12: 'You run a small AI helper, and check it like any other software.', 13: 'You show ChaiCart as your main project.' } },
  mlops: { name: 'MLOps', lead: 'Only what is new for MLOps, one step after the other.', text: 'You bring machine learning models into daily use, and keep them good: data, training, delivery and watching.', jobs: 'Junior MLOps Engineer, ML Platform, DevOps in an AI team', order: [15], needs: [0, 1, 2, 3, 4, 5, 6, 7, 9, 10], later: [12, 13],
    why: { 0: 'how a program reaches people', 1: 'training and models run on Linux servers', 2: 'ports, addresses and HTTPS for the model service', 3: 'versions of code, and later of data', 4: 'Python, the language of machine learning', 5: 'a model packed with exactly the right packages', 6: 'pipelines that later train and test the model', 7: 'storage, rights and costs in the cloud', 9: 'the place where the model runs', 10: 'the tools that later watch the model', 12: 'ready-made language models, often called LLMOps', 13: 'resume, interview and first 90 days', 15: 'Data, training, versions, delivery and drift.' },
    steps: [
      { title: 'Data and your first model', text: 'You look at the sales of ChaiCart, find holes, and train a small model that says how many cups it sells tomorrow.', lessons: ['15-1', '15-2'], icon: 4 },
      { title: 'Training that anyone can repeat', text: 'You fix the versions of code, packages and data, and write down each try.', lessons: ['15-3', '15-4', '15-5'], icon: 3 },
      { title: 'From a model to a service', text: 'The model gets a door for questions and a container. A pipeline trains it, tests it, and stops a bad one.', lessons: ['15-6', '15-7'], icon: 5 },
      { title: 'Run it and watch it', text: 'You run the model on Kubernetes, notice when it gets old, and replace it only with a better one.', lessons: ['15-8', '15-9'], icon: 9 },
      { title: 'The same in the big clouds', text: 'Amazon SageMaker, Azure Machine Learning and Google side by side, and which jobs ask for them.', lessons: ['15-10'], icon: 7 },
      { title: 'Your project: a sales forecast', text: 'You bring everything together, from the data to the cluster. This is the project for your MLOps resume.', project: 15, icon: 'star' },
      { title: 'Ready for the job', text: 'You say your answers aloud, and make a resume for MLOps jobs.', job: true, icon: 'interview' }
    ] }
};
DQ.goal = () => (DQ.state && DQ.state.settings.path) || 'devops';
DQ.route = goal => DQ.paths[goal || DQ.goal()].order.map(n => DQ.stages.find(s => s.n === n));
DQ.badges = [
  { id: 'first-step', name: 'First step', how: 'Finish any lesson step', test: d => Object.keys(d.state.awards).some(k => k.startsWith('step:')) },
  { id: 'first-lesson', name: 'Lesson complete', how: 'Finish all four steps of a lesson', test: d => d.lessons.some(l => d.lessonDone(l.id)) },
  { id: 'fixer', name: 'Fixer', how: 'Solve 3 break-and-fix challenges without opening the answer', test: d => d.lessons.filter(l => d.stepDone(l.id, 'fix') && !d.peek(l.id).fixHelp).length >= 3 },
  { id: 'full-marks', name: 'Full marks', how: 'Score 100% on a lesson quiz', test: d => d.lessons.some(l => (d.peek(l.id).quiz || {}).best === 100) },
  { id: 'streak-3', name: '3-day streak', how: 'Study 3 days in a row', test: d => d.streak() >= 3 },
  { id: 'streak-7', name: '7-day streak', how: 'Study 7 days in a row', test: d => d.streak() >= 7 },
  { id: 'streak-30', name: '30-day streak', how: 'Study 30 days in a row', test: d => d.streak() >= 30 },
  { id: 'cards-50', name: 'Good memory', how: 'Review 50 flashcards', test: d => Object.values(d.state.days).reduce((a, x) => a + x.cards, 0) >= 50 },
  { id: 'reflect', name: 'Looking back', how: 'Save a weekly review', test: d => Object.keys(d.state.weekly).length > 0 },
  { id: 'resume', name: 'Honest paper', how: 'Finish your resume: all checks are done', test: d => !!d.career && d.career.ready() },
  { id: 'mock-5', name: 'Calm voice', how: 'Finish 5 mock interviews', test: d => (d.state.mock || []).length >= 5 },
  { id: 'builder', name: 'Builder', how: 'Submit a stage project', test: d => d.state.submissions.length > 0 },
  { id: 'stage-0', name: 'Basics cleared', how: 'Finish every Stage 0 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 0); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[0] || {}).passed; } },
  { id: 'terminal-5', name: 'At home in the terminal', how: 'Finish the simulator goals in 5 lessons', test: d => Object.keys(d.state.awards).filter(k => k.startsWith('sim:')).length >= 5 },
  { id: 'stage-1', name: 'Linux cleared', how: 'Finish every Stage 1 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 1); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[1] || {}).passed; } },
  { id: 'stage-2', name: 'Networks cleared', how: 'Finish every Stage 2 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 2); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[2] || {}).passed; } },
  { id: 'stage-3', name: 'History keeper', how: 'Finish every Stage 3 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 3); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[3] || {}).passed; } },
  { id: 'stage-4', name: 'Script writer', how: 'Finish every Stage 4 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 4); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[4] || {}).passed; } },
  { id: 'stage-5', name: 'Container captain', how: 'Finish every Stage 5 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 5); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[5] || {}).passed; } },
  { id: 'stage-6', name: 'Pipeline pilot', how: 'Finish every Stage 6 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 6); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[6] || {}).passed; } },
  { id: 'stage-7', name: 'Cloud navigator', how: 'Finish every Stage 7 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 7); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[7] || {}).passed; } },
  { id: 'stage-8', name: 'Blueprint keeper', how: 'Finish every Stage 8 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 8); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[8] || {}).passed; } },
  { id: 'stage-9', name: 'Captain of the cluster', how: 'Finish every Stage 9 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 9); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[9] || {}).passed; } },
  { id: 'stage-10', name: 'Night watch', how: 'Finish every Stage 10 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 10); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[10] || {}).passed; } },
  { id: 'stage-11', name: 'Door keeper', how: 'Finish every Stage 11 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 11); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[11] || {}).passed; } },
  { id: 'stage-12', name: 'Careful with the robot', how: 'Finish every Stage 12 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 12); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[12] || {}).passed; } },
  { id: 'stage-13', name: 'Ready to talk', how: 'Finish every Stage 13 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 13); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[13] || {}).passed; } },
  { id: 'stage-14', name: 'Gopher', how: 'Finish every Stage 14 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 14); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[14] || {}).passed; } },
  { id: 'stage-15', name: 'Model keeper', how: 'Finish every Stage 15 lesson and pass the checkpoint', test: d => { const l = d.lessons.filter(x => x.stage === 15); return l.length > 0 && l.every(x => d.lessonDone(x.id)) && !!(d.state.checkpoints[15] || {}).passed; } }
];
