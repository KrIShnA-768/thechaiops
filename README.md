# ChaiOps

A free web app that teaches DevOps and MLOps to complete beginners through one project: ChaiCart, a fictional tea shop. It builds junior-level skills and project evidence. It cannot promise anyone a job.

**In this version:** Stage 0 (Basics), 7 lessons, Stage 1 (Linux), 12 lessons, Stage 2 (Networking, web servers and databases), 12 lessons, Stage 3 (Git and GitHub), 7 lessons, Stage 4 (Scripting), 7 lessons, Stage 5 (Docker), 8 lessons, Stage 6 (CI/CD), 9 lessons, Stage 7 (Cloud, AWS), 10 lessons, Stage 8 (Infrastructure as Code), 6 lessons, Stage 9 (Kubernetes), 11 lessons, Stage 10 (Observability), 9 lessons, Stage 11 (Security), 6 lessons, Stage 12 (AI in DevOps), 6 lessons, Stage 13 (Job preparation), 7 lessons, the optional Stage 14 (Go), 5 lessons, and Stage 15 (MLOps), 10 lessons, for a second career path. There are two separate roadmaps, DevOps (`#/roadmap/devops`) and MLOps (`#/roadmap/mlops`), and they share no lesson. DevOps has Stages 0 to 13 (117 lessons). MLOps has 8 steps: step 1 is only information about the DevOps subjects that an MLOps job needs, and the other steps are the 10 lessons of Stage 15, its project and the job preparation. On each roadmap you can make it your goal. The daily plan, the counters, the "next" buttons and the study guide follow the goal (`DQ.paths` in `js/data/stages.js`). The page "Study guide" turns all lessons into a book that can be printed or saved as PDF. Stages 1 to 15 have a simulated terminal. The full route is in `PLAN.md`.

## Open it

Double-click `index.html`. No installation, login or API key is needed.

To run it through a local web server on Windows:

```powershell
powershell -ExecutionPolicy Bypass -File tools\serve.ps1
```

Then open http://localhost:8123/

Progress is kept separately for each address, so choose one way and stay with it, or move your progress with Export and Import in Settings.

## Test it

Open `tests.html`. The tests use separate storage and do not touch saved progress.

## Colours

The palette is at the top of `css/theme.css`. The app uses the Inter font when it is installed, and a system font when it is not.

## Privacy

Progress and notes stay in the browser (localStorage). There is one optional exception: if you save a GitHub name in Settings, your browser sends that name to api.github.com to show your public activity on the Portfolio page. Nothing else is sent. Documentation and video links open other websites.

## Add a stage

1. Create `js/data/stage-NN.js` and `js/data/demos-NN.js` in the same shape as the Stage 0 files. Simulator goals go in `js/data/sim-NN.js`. The same file sets `DQ.labs`, the state in which each lesson starts. The simulator itself is in `js/sim.js` (Linux), `js/sim-net.js` (network and web servers), `js/sim-db.js` (databases), `js/sim-git.js` (Git and a pretend GitHub), `js/sim-bash.js` (the Bash language), `js/sim-py.js` (a small part of Python, `jq` and ShellCheck), `js/sim-docker.js` (Docker, Compose and a pretend registry), `js/sim-ci.js` (`make` and a pretend GitHub Actions), `js/sim-aws.js` (the `aws` command and a pretend AWS, as the free program Moto gives it), `js/sim-hcl.js` and `js/sim-iac.js` (the Terraform language and the `terraform` command), `js/sim-ansible.js` (the `ansible` commands), `js/sim-k8s.js` (`kubectl`, `k3d` and a pretend cluster), `js/sim-helm.js` (`helm` and a pretend Argo CD), `js/sim-mon.js` (monitoring, logs and traces), `js/sim-sec.js` (security tools), `js/sim-ai.js` (a pretend Ollama with fixed answers), and `js/sim-go.js`, `js/sim-gorun.js` and `js/sim-gotool.js` (reads and checks Go, runs it, and the `go` command). `js/sim-ml.js` knows the scripts of Stage 15 and does the work of pandas, scikit-learn, DVC and MLflow for them. The resume and the mock interview are in `js/career.js`. The study guide is in `js/book.js`: it makes its pages from the lessons, so there is nothing to update there. The tables "Same job, other names" are in `js/data/same.js`. `tests-lang.js` holds small Bash and Python programs with the output of the real languages.
2. Add both to `index.html` and `tests.html`.
3. In `js/data/stages.js`, set `ready: true` and add the stage project.
   Does a lesson install or create something? Add its undo steps to `js/data/undo.js`. A test fails if they are missing.
4. Open every link, then run `tests.html`.
5. Before you publish, change the number after `?v=` in `index.html`. Otherwise a browser may mix old and new files for some minutes.

In quiz questions and "pick" challenges, the first option is always the correct one. The app shuffles them.
