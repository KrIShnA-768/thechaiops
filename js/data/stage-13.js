/* Stage 13: Job preparation.
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only.
   Rule for all texts here: ChaiCart is a learning project. It is never shown as job experience.
   Prices and rules of certificates were read on 27 December 2026 on the official pages. They change.
   DQ.labs (in sim-13.js) prepares the simulator for each lesson. tests.html runs the commands and compares the output. */
(function () {
  const c = (goal, cmd, parts, out, more) => Object.assign({ os: 'all', goal, cmd, parts, out }, more);
  const q = (question, o, w) => ({ q: question, o, w });
  const L = note => ({ sample: true, check: true, note }), bad = note => Object.assign(note ? L(note) : {}, { fails: true });
  const doc = (title, url, by) => ({ title, url, by });
  const vid = (id, title, teacher, lang, note) => ({ id, title, teacher, lang, note });
  const gh = 'GitHub Docs', GD = 'https://docs.github.com/en/', TS = 'TrainWithShubham', NONE = '(no message means it worked)';

  const F = {
    S13_ARCH: `# How ChaiCart works

\`\`\`mermaid
flowchart LR
  guest[Guest] --> nginx[Nginx, HTTPS]
  nginx --> api[Menu API, Python]
  api --> db[(PostgreSQL)]
  api -.-> prom[Prometheus and Grafana]
\`\`\`

## Decisions
| Question | Decision | Why |
| --- | --- | --- |
| Where does it run? | Docker Compose on one server | Enough for a small shop, easy to repair |
| Why not Kubernetes? | A second version runs on k3d, to learn it | One server does not need it |
| How do secrets come in? | \`.env\`, readable only for you (600), not in Git | Simple. For a team: OpenBao |
`,
    S13_README: `# ChaiCart: a small shop, built to learn DevOps

**This is a learning project.** ChaiCart is a made-up shop, there are no real guests.

A menu API in Python with PostgreSQL, in containers, with tests, a pipeline and monitoring.

## Start it
You need Docker. It takes about 3 minutes.

\`\`\`bash
cp .env.example .env   # then choose your own password
chmod 600 .env
docker compose up -d
./smoke.sh
\`\`\`

## What is inside
- How it works, with a picture: [docs/architecture.md](docs/architecture.md)
- Test after each start: [smoke.sh](smoke.sh)
- What changed: [CHANGELOG.md](CHANGELOG.md)

## What I learned
- The first image had 1 GB. With a smaller base image and two steps it has about 130 MB.
- A health check must also ask the database. Mine first said "ok" while the database was down.

## Not finished
- The metrics page is open for everybody. Next step: close it in Nginx.
- Parts of the scripts were first written with the help of an AI. I tested and changed them.
`,
    S13_SMOKE: `#!/usr/bin/env bash
# A quick test after each start: does the shop really work?
set -uo pipefail
base=\${1:-http://localhost:8080}
wrong=0
check() {
  code=$(curl -s -m 5 -o /dev/null -w '%{http_code}' "$base$1")
  if [[ $code == "$2" ]]; then
    echo "ok     $1 gives $code"
  else
    echo "WRONG  $1 gives $code, not $2"
    wrong=1
  fi
}
check /health 200
check /menu 200
check /nothing-here 404
exit $wrong
`,
    S13_ENVX: `# Copy this file to .env, and choose your own password
DB_PASSWORD=change-me
`,
    S13_LOOK: `#!/usr/bin/env bash
# Would a stranger like this repository? Looks at the README.
set -uo pipefail
wrong=0
say() { echo "OPEN: $1"; wrong=1; }
[[ -f README.md ]] || { echo "OPEN: there is no README.md"; exit 1; }
grep -qi 'learning project' README.md || say "say that it is a learning project"
grep -qi '^## Start' README.md || say "explain how to start it"
grep -qi '^## What I learned' README.md || say "write what you learned"
for file in $(grep -oE '\\]\\([^)]+\\)' README.md | tr -d '[]()'); do
  [[ $file == http* || -e $file ]] || say "the link to $file is broken"
done
if git ls-files | grep -qx '.env'; then say "the file .env is in Git"; fi
if [[ $wrong == 0 ]]; then echo "All good."; fi
exit $wrong
`,
    S13_PROFILE: `# Hello, I am Asha

I am learning DevOps and looking for a first job as a junior engineer. I live in Pune.

**My biggest project:** [ChaiCart](https://github.com/your-name/chaicart), a learning project: a small shop from one web page to containers, a pipeline and monitoring.

**What I can explain:** Linux, Git, Docker, GitHub Actions, Terraform basics, Prometheus.

**What I learn now:** Kubernetes.

Before that I worked for four years in a call centre. So I stay calm when something is broken.
`,
    S13_ADVERT: `Junior DevOps Engineer (all genders), Pune

You help our team to run our web shop.
- You know Linux and Bash.
- You have worked with Docker and Git, in a job or in your own projects.
- You have seen a cloud before, best AWS.
- Good to have: Terraform, Python, Jenkins.
- You explain things well, in English.
`,
    S13_CV1: `# Asha
DevOps Expert

I am a highly motivated expert and passionate about all technologies.

## Experience
DevOps Engineer, ChaiCart, 2025 to 2026
- Responsible for servers
- Worked with Docker
`,
    S13_CV2: `# Asha
Junior DevOps Engineer, Pune, asha@example.com, github.com/your-name

I worked for four years in a call centre and now change to DevOps. In my learning project
I took a small shop from one web page to containers with monitoring. I am looking for a
junior job where I can work with Linux and pipelines.

## Skills
Linux, Bash, Git, Docker, GitHub Actions, AWS basics, Terraform basics, Python basics, English

## Learning projects (not job experience)
ChaiCart, a made-up shop, 2026, github.com/your-name/chaicart
- Made the Docker image smaller, from about 1 GB to about 130 MB
- Built a pipeline that tests each change and goes back by itself when the health check fails
- Wrote an alert with a test, and a review of a practice incident

## Jobs
Call centre agent, Example Ltd, Pune, 2021 to 2025
- Answered about 60 calls a day, also in the night shift
- Wrote a guide for new colleagues, it is still in use
`,
    S13_MATCH: `#!/usr/bin/env bash
# Which skills of the advert are in my resume?
# Add only what you really can.
set -euo pipefail
advert=$1
resume=$2
for word in linux bash python git docker kubernetes jenkins terraform ansible aws azure english; do
  if grep -qiw "$word" "$advert"; then
    if grep -qiw "$word" "$resume"; then
      echo "both     $word"
    else
      echo "missing  $word"
    fi
  fi
done
`,
    S13_TICKET: `# CHAI-12: Show the price of tea with two digits

**Who needs it?** The guests. Now they see "20.5", and ask in the shop what it means.

**What should be true at the end?**
- [ ] The menu shows 20.50
- [ ] A test checks it
- [ ] The README says how prices are written

**Not part of it:** other currencies.

**How big?** Small, about half a day.
`,
    S13_BOARD: `id,title,state,who
CHAI-9,Close the metrics page,todo,
CHAI-10,New photo for the front page,todo,
CHAI-11,Backup test each month,doing,Ravi
CHAI-12,Show the price with two digits,doing,Asha
CHAI-13,Faster menu page,doing,Asha
CHAI-14,Update PostgreSQL,doing,Asha
CHAI-8,Alarm for a full disk,done,Meera
`,
    S13_TRIAGE: `#!/usr/bin/env bash
# First look at an alarm. It changes nothing.
echo "== $(date '+%F %T') first look"
echo "-- what do guests see?"
curl -s -m 5 -o /dev/null -w 'menu: %{http_code}\\n' http://localhost:8080/menu
echo "-- containers"
docker compose ps -a --format '{{.Service}}: {{.Status}}'
echo "-- disk and memory"
df -h / | tail -n 1
free -h | grep Mem
echo "-- last errors of the API"
docker compose logs --no-log-prefix --tail 50 api | grep -iE 'error|refused|could not' | tail -n 3
echo "-- last changes"
git log --oneline -n 3
`,
    S13_HANDOVER: `# On-call handover, 27 December 2026, Asha to Ravi

## What happened this week
- Sunday 10:05: the menu gave errors for 8 minutes. Cause: the database container was stopped. Started again, works.

## Still open
- Why was the database stopped? CHAI-15, Asha, until Tuesday.
- The backup of last night ran, but nobody has tested it yet.

## Please watch
- The disk is at 78%. Alarm comes at 85%. Runbook: runbooks/disk.md

## Quiet alarms
- "HighLatency" is silent until Monday 08:00, because we move the photos.
`,
    S13_PLAN: `# My plan for one certificate

- Which one, and why? KCNA, because three adverts in my city ask for Kubernetes.
- Price on the official page: written down on the day when I looked, with the date.
- Day of the exam: in 12 weeks. I book it only when I reach 80% in two practice tests.
- Each week: 5 hours. 3 hours practice on a real cluster, 2 hours reading.
- Every second Sunday: one practice test with a clock.
- If I fail: I read the rules about a second try before I book.
`,
    S13_DAYS: `# My first 90 days

## Days 1 to 30: understand
- Meet each person of the team for 20 minutes. Ask: what do you do, what annoys you?
- Draw the system, and let somebody correct it.
- Repair the setup guide while I use it. That is my first pull request.

## Days 31 to 60: help
- Take small tickets, and finish them completely.
- Sit next to somebody who is on call.
- Write down questions, and ask them once a day in one go.

## Days 61 to 90: carry
- Own one small thing: a runbook, an alarm, a pipeline.
- Ask for feedback: what should I do more, what less?
`
  };
  DQ.stageFiles = Object.assign(DQ.stageFiles || {}, F);
  const make = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text.trimEnd() + '\nEOF';
  const FREE = '**Everything in this lesson is free.**';

  DQ.lessons.push(
  { id: '13-1', stage: 13, minutes: 60, title: 'The final project: everything together',
    goal: 'Bring your ChaiCart to a finished version 1.0 that a stranger can start in a few minutes.',
    why: ['You have built many parts: scripts, containers, pipelines, alarms. They lie in different folders, some half finished. For a company, that looks like a workshop, not like a shop.', 'One finished project says more than ten started ones. In this lesson you choose what belongs to it, and what you leave out **on purpose**.'],
    terms: [['Scope', 'What belongs to the project, and what does not.'], ['Definition of done', 'A short list: when is it finished?'], ['Smoke test', 'A very quick test after each start: does it work at all?'], ['Architecture diagram', 'A picture of the parts, and how they talk to each other.'], ['Mermaid', 'Text that GitHub shows as a diagram.'], ['Trade-off', 'You get one thing, and give up another. Good engineers can name both.'], ['Changelog', 'A list for people: what is new in which version?'], ['Semantic versioning', '`1.4.2`: big change, new function, repair.']],
    explain: [
      ['Choose small, finish completely', ['**Must be in:** code in Git, containers, a pipeline with tests, a deployment with a way back, monitoring with one alarm, a README.', '**Choose one more thing** that fits the jobs that you want: Terraform, Kubernetes, security or AI.', '**Leave out** what does not run. A sentence under "Not finished" is honest, and gives a good question in the interview.']],
      ['Definition of done', ['A stranger can start it with the README alone.', 'The smoke test is green.', 'No secret is in Git.', 'There is a picture, and a table with your decisions.', 'It has a version, such as `v1.0.0`.']],
      ['The best test: start from zero', ['Clone your own repository into an empty folder, and follow only your README. Nearly always something is missing: a file, a password, a step that is only in your head.', 'Better still: let a friend do it, and say nothing.']],
      ['Decisions are worth gold', ['Everybody can copy a YAML file. What interviewers want to know is **why**.', 'Write down three decisions: the question, your choice, the reason. "One server is enough" is a very good reason.']],
      ['Say what it is', ['ChaiCart is a **learning project**. No real guests, no real money.', 'This is not a weakness. Making it look like a job is one: the first question will show it.']],
      ['What it costs: read this first', [FREE, 'If you want to show it on the internet: the web page can lie on GitHub Pages for free. For the containers, a short video or screenshots are enough. A cloud server costs money each day. If you use one, set a budget alarm, and delete it after the interview.']]
    ],
    analogy: 'A cook wants to show what they can do. They do not put 30 half-cooked pots on the table. They serve **one plate**: warm, complete, tasted. And they can say why there is lemon on it.',
    diagram: { title: 'From workshop to version 1.0', type: 'flow', items: [['Choose', 'What is in, what is out?'], ['Clean up', 'One repository, one way to start'], ['Start from zero', 'Only with the README'], ['Smoke test', 'Green?'], ['Version', 'Tag v1.0.0']] },
    commandIntro: 'You are in your repository `shop`. The containers do not run yet.',
    commands: [
      c('What do we have?', 'git ls-files\ngit log --oneline', [['git ls-files', 'All files that Git knows. Does each one belong here?']], '.dockerignore\n.gitignore\nDockerfile\napp.py\ncompose.yaml\ninit.sql\nrequirements.txt\ncc6a060 (HEAD -> main) Add the menu API with its database', L('Your files and numbers are different.')),
      c('A picture and the decisions', 'mkdir -p docs\n' + make('docs/architecture.md', F.S13_ARCH), [['```mermaid', 'GitHub makes a picture from these lines'], ['[( )]', 'The sign for a database'], ['Decisions', 'Three rows are enough']], NONE),
      c('A smoke test', make('smoke.sh', F.S13_SMOKE) + '\nchmod +x smoke.sh', [['check /menu 200', 'This address must give this number'], ['404', 'Also test something that must **not** exist'], ['exit $wrong', 'So a pipeline can use it']], NONE),
      c('An example for the settings', make('.env.example', F.S13_ENVX) + '\ngit check-ignore .env', [['.env.example', 'Goes into Git: names without real values'], ['.env', 'Never goes into Git']], '.env'),
      c('Save it', 'git add .\ngit commit -m "Add architecture, smoke test and example settings"', [['git add .', 'Look with `git status` first']], '...\n 3 files changed, 36 insertions(+)\n create mode 100644 .env.example\n create mode 100644 docs/architecture.md\n create mode 100755 smoke.sh', L('Your numbers are different.')),
      c('Now the honest test: start from zero', 'git clone . ~/fresh\ncd ~/fresh\ncp .env.example .env\nchmod 600 .env\ndocker compose up -d 2> /dev/null\nsleep 10\n./smoke.sh', [['~/fresh', 'An empty folder, like for a stranger'], ['Only what is in Git', 'Whatever you forgot is missing here']], 'ok     /health gives 200\nok     /menu gives 200\nok     /nothing-here gives 404\nCloning into \'/home/vagrant/fresh\'...\ndone.', L('The first start takes some minutes.')),
      c('Stop the copy, and delete it', 'docker compose down -v 2> /dev/null\ncd ~/shop\nrm -rf ~/fresh', [['down -v', 'Also deletes the practice data of the copy'], ['rm -rf ~/fresh', 'Look twice at the name']], NONE),
      c('A list of changes, and a version', "git log --no-merges --pretty='- %s' > CHANGELOG.md\ncat CHANGELOG.md\ngit add CHANGELOG.md\ngit commit -m 'Add the changelog' > /dev/null\ngit tag -a v1.0.0 -m 'First complete version'\ngit tag", [["--pretty='- %s'", 'Only the first line of each commit, as a list'], ['v1.0.0', 'From now on, you can always go back to this version']], '- Add architecture, smoke test and example settings\n- Add the menu API with its database\nv1.0.0', L('Your commits are different.'))
    ],
    errors: [
      ['It works only on my computer', 'A file or a setting is not in Git.', 'Clone into an empty folder, and follow only the README.'],
      ['The project is never finished', 'You always add one more tool.', 'Write a definition of done, and set a day. New ideas go into a list for version 2.'],
      ['The picture shows other parts than the code', 'It was drawn once, and never changed.', 'Mermaid in Git: change picture and code in the same pull request.'],
      ['WRONG /menu gives 500, not 200', 'The API runs, but the database does not answer yet.', 'Wait some seconds, then `docker compose logs api`.'],
      ['.env is in the Git history', 'It was added before `.gitignore`.', 'Lesson 11-2: rotate the password first.'],
      ['The repository has 900 MB', 'Images, videos or backups are in Git.', 'Keep big files outside. One short video can be a link.']
    ],
    task: { intro: 'Finish your ChaiCart.', steps: ['Write down what is in, what is out, and the day when it is finished.', 'Bring everything into one repository, and delete what does not run.', 'Draw the parts, and write three decisions with reasons.', 'Write the smoke test, and run it in your pipeline.', 'Start it from zero in an empty folder. Repair the README until it works.', 'Make the tag `v1.0.0`.'], files: [['docs/architecture.md', F.S13_ARCH], ['smoke.sh', F.S13_SMOKE]], check: ['A friend can start it without asking you.', 'The smoke test is green.', 'You can explain each decision in two sentences.'] },
    fix: { scene: 'Asha has two weeks left before she sends her first application.', code: 'Done:        API, containers, tests, pipeline\nHalf done:   Kubernetes, Terraform, chat helper\nNot started: README, picture, monitoring', ask: 'What should she do?', pick: ['Take the half-done parts out for now, and finish README, picture and one alarm', 'Start two more tools, so that the list is longer', 'Send it as it is', 'Write into the README that everything is finished'], hint: 'What does a stranger see in the first minute?', answer: 'Finish a small version 1.0. The other parts come into version 2.', why: 'A small thing that runs and is explained shows more than a big thing that does not start.' },
    quiz: [
      q('What is the best test for your README?', ['Start the project in an empty folder, only with the README', 'Read it aloud', 'Count the words', 'Ask an AI whether it is good'], 'So you find each forgotten step.'),
      q('What does a smoke test do?', ['It checks quickly whether the main things work at all', 'It tests each line of code', 'It looks for smoke in the data centre', 'It measures the speed'], 'Some seconds, after each start.'),
      q('Something is not finished. What do you do?', ['Write it honestly into the README, or take it out', 'Hide it', 'Say that it works', 'Delete the whole project'], 'An open point is a good topic in an interview.'),
      q('How do you call ChaiCart on your resume?', ['A learning project', 'My last job', 'A start-up', 'A customer'], 'Never as job experience.')
    ],
    interview: [['Show me your project in two minutes.', 'What it is (a learning project), a picture of the parts, one decision with the reason, one problem and how I solved it, and what I would do next.'], ['Why did you not use Kubernetes for it?', 'For one small shop on one server, Compose is enough: easier to run and to repair. I built a second version on k3d to learn it. I would change when we need several servers or many teams.'], ['What would you do differently today?', 'One honest thing, for example: "I would write the smoke test on the first day, because I looked for the same mistake three times."']],
    docs: [doc('Mermaid', 'https://mermaid.js.org/', 'Mermaid'), doc('About READMEs', GD + 'repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes', gh)],
    videos: [vid('J9klX0wr8nA', 'DevOps Projects For Resume & How To Explain It | DevOps Shack', 'DevOps Shack', 'en'), vid('Jx47st0Sld8', 'Top 3 DevOps Projects to get you High paying Jobs as Freshers [Hindi]', TS, 'hi')],
    cards: [['What is a definition of done?', 'A short list: when is it finished?'], ['How do you test a README?', 'Start from zero in an empty folder.'], ['What is a trade-off?', 'You get one thing, and give up another.'], ['What belongs into `.env.example`?', 'The names of the settings, without real values.']]
  },
  { id: '13-2', stage: 13, minutes: 45, title: 'Show your work: README and GitHub profile',
    goal: 'Write a README that is understood in one minute, and a GitHub profile that looks cared for.',
    why: ['A person in a company opens 40 applications in the morning. Your link gets perhaps **one minute**. If there is only "This is my project", the tab is closed.', 'In this minute, they want to know: what is it, does it run, what did **you** do, and are you honest?'],
    terms: [['README', 'The first page of your repository.'], ['Portfolio', 'A small collection of work that you can show.'], ['Profile README', 'A text on your GitHub page. It lies in a repository with the same name as you.'], ['Pinned repositories', 'Up to six repositories that you put at the top of your profile.'], ['Badge', 'A small picture in the README, for example "tests passed".'], ['Licence', 'Says what others may do with your code. Without one, they may do nearly nothing.'], ['Demo', 'A short video or some pictures that show it running.']],
    explain: [
      ['The first five lines decide', ['**What is it?** One sentence.', '**Honest:** "This is a learning project."', '**What is inside?** Three or four tools, not twenty.', 'Then: a picture or a screenshot, and how to start it.']],
      ['What I learned', ['This part is the most interesting one, and most people forget it.', 'Not: "I learned Docker." Better: "The first image had 1 GB. With a smaller base image it has 130 MB."', 'One number, one cause, one repair.']],
      ['Clean up your profile', ['Pin two or three good repositories.', 'Old exercises may stay, but archive them.', 'A clear name, a friendly photo or none. No jokes that you would not tell in an interview.', 'Small, regular commits look better than one with "final final 2".']],
      ['What must not be in there', ['Passwords and keys, also old ones. Run the scan from lesson 11-2.', 'Data of real people, code of an employer, long texts of others.', 'Copied projects without a word about it. It is fine to start from a course: say which one, and what you changed.', 'Certificates that you do not have.']],
      ['A talk of three minutes', ['Practise it: 30 seconds what, 60 seconds picture, 60 seconds one problem, 30 seconds what comes next.', 'Say it aloud, with a clock. The page "Interview" in this app helps.']],
      ['What it costs: read this first', [FREE, 'Public repositories, Actions for public repositories and GitHub Pages are free. You do not need an own domain name.']]
    ],
    analogy: 'A **shop window**. People walk past. They do not come in to look for something good in the cellar. In the window stand three good things, clean, with a price tag. And the door opens.',
    diagram: { title: 'One minute with your README', type: 'flow', items: [['5 seconds', 'What is it?'], ['15 seconds', 'Picture'], ['20 seconds', 'What did you learn?'], ['20 seconds', 'One look into the code'], ['Invitation', 'Or the next tab']] },
    commandIntro: 'Your repository has the parts from the last lesson, but no README. In this example, `CHANGELOG.md` is missing too, so that the checker finds something. If you made it in lesson 1, you see "All good." one step earlier.',
    commands: [
      c('A small checker for repositories', make('look.sh', F.S13_LOOK) + '\nchmod +x look.sh\n./look.sh', [['grep -qi', 'Looks for a word, without printing'], ['tr -d', 'Takes the brackets away, so the file name is left'], ['Exit code 1', 'Something is open']], 'OPEN: there is no README.md', bad('')),
      c('Write the README', make('README.md', F.S13_README), [['Line 3', 'Honest at once'], ['## Start it', 'Can be copied and pasted'], ['## What I learned', 'With numbers'], ['## Not finished', 'And the help of an AI is mentioned']], NONE),
      c('Check again', './look.sh', [['broken', 'The README has a link to a file that is not there']], 'OPEN: the link to CHANGELOG.md is broken', bad('')),
      c('Bring the missing file', "git log --no-merges --pretty='- %s' > CHANGELOG.md\n./look.sh", [['All good', 'A stranger finds everything']], 'All good.'),
      c('How long is it?', 'wc -w README.md\ngrep -c "^## " README.md', [['Under 300 words', 'Can be read in a minute or two'], ['4', 'Four parts are enough']], '169 README.md\n4'),
      c('Save it', 'git add .\ngit commit -m "Write the README"\ngit log -n 1 --stat', [['--stat', 'Which files, how many lines?']], '[main e519c22] Write the README\n 3 files changed, 45 insertions(+)\n create mode 100644 CHANGELOG.md\n create mode 100644 README.md\n create mode 100755 look.sh\ncommit e519c226cc2f75fcd7c6fcd97ec3f205726b6552 (HEAD -> main)\nAuthor: Asha <asha@example.com>\nDate:   Sun Dec 27 23:52:36 2026 +0000\n\n    Write the README\n\n CHANGELOG.md |  2 ++\n README.md    | 28 ++++++++++++++++++++++++++++\n look.sh      | 15 +++++++++++++++\n 3 files changed, 45 insertions(+)', L('Your numbers are different.')),
      c('A text for your profile', 'mkdir -p ~/your-name\ncd ~/your-name\n' + make('README.md', F.S13_PROFILE) + '\nwc -w README.md', [['~/your-name', 'On GitHub, the repository must have exactly your user name'], ['call centre', 'Your former life is a plus: say what it gives you']], '79 README.md')
    ],
    errors: [
      ['The README lists 25 tools', 'It looks like a word list.', 'Name only what a stranger can see in this repository.'],
      ['The picture is not shown', 'The path is wrong, or it lies only on your computer.', 'Put it into `docs/`, use a relative link, and look at the page in a private window.'],
      ['The link to the demo is dead', 'The free server was switched off.', 'Use a short video or pictures. They do not break.'],
      ['The profile README does not appear', 'The repository has another name than you, or it is private.', 'Name it exactly like your user name, and make it public.'],
      ['"Is this from a course?"', 'The interviewer knows the project.', 'Say yes, and show what you changed and why.'],
      ['All commits are from one evening', 'It looks copied.', 'Commit small steps while you work. Do not invent old dates.']
    ],
    task: { intro: 'Make your shop window.', steps: ['Write the README of your project, with at most 300 words.', 'Add one picture: a screenshot of the dashboard or the pipeline.', 'Run `look.sh` and the secret scan.', 'Write a profile README with at most 100 words.', 'Pin two or three repositories, and archive old exercises.', 'Give a friend one minute. Then ask: "What have I built?"'], files: [['look.sh', F.S13_LOOK], ['README.md', F.S13_README]], check: ['The friend can say what you built.', '`look.sh` says: All good.', 'It says clearly that it is a learning project.'] },
    fix: { scene: 'This is the whole README of a good project.', code: '# project-final-v2\n\nDevOps project with Docker, K8s, Jenkins, Terraform, AWS, Helm.\n\nThank you for visiting!!!', ask: 'What is missing the most?', pick: ['What it does, how to start it, and what the person learned', 'More tools', 'More exclamation marks', 'A longer name'], hint: 'You are the stranger. Do you know now what it is?', answer: 'One sentence about what it is, the way to start it, and one thing learned with a number.', why: 'A list of tools says nothing about you. Hundreds of pages look the same.' },
    quiz: [
      q('What should stand at the very top of the README?', ['What it is, in one sentence', 'The licence', 'Your life story', 'All tools'], 'The first five lines decide.'),
      q('Which sentence is the best?', ['"The image is now 130 MB instead of 1 GB, because I use a slim base image."', '"I learned Docker."', '"I am an expert in Docker."', '"Docker is great."'], 'A number, a cause, a repair.'),
      q('You started from a course project. What do you do?', ['Say it, and show what you changed', 'Hide it', 'Change only the name', 'Delete the history'], 'Honesty is easier than explaining later.'),
      q('Where does a profile README lie?', ['In a public repository with the same name as your user', 'In the settings', 'In each repository', 'On your own server'], 'GitHub shows it on your page.')
    ],
    interview: [['I see a project on your GitHub. What exactly did you do yourself?', 'I say clearly what came from a course or an AI and what I built or changed. Then I show one place in the code, and explain the reason.'], ['How do you document your work?', 'A short README with purpose, start and open points, a picture as code, decisions with reasons, and runbooks for problems. I change them together with the code.']],
    docs: [doc('About READMEs', GD + 'repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes', gh), doc('Personalize your profile', GD + 'account-and-profile/tutorials/personalize-your-profile', gh)],
    videos: [vid('7UcpQBWQehc', 'How to Get a DevOps Job with NO Experience (step-by-step framework)', 'Tech Tutorials with Piyush', 'en'), vid('B5vSRtJnZJU', 'How to Add Projects to Resume for DevOps Engineers (Hindi)', TS, 'hi')],
    cards: [['The four parts of a good README?', 'What it is, how to start, what I learned, what is not finished.'], ['How long does a stranger look at your page?', 'About one minute.'], ['What must never be in a public repository?', 'Secrets, data of real people, code of an employer.'], ['What makes "I learned Docker" better?', 'A number, a cause and a repair.']]
  },
  { id: '13-3', stage: 13, minutes: 45, title: 'An honest resume on one page',
    goal: 'Write a resume that fits the job advert, that a program can read, and in which each word is true.',
    why: ['Ravi wrote: "DevOps Engineer at ChaiCart, 2025 to 2026". The interviewer asks: "How many colleagues did you have?" After ten seconds, the talk is over. Not because Ravi knows too little, but because nobody believes him any more.', 'Learning projects are something good. They only must stand in the **right place**.'],
    terms: [['Resume or CV', 'One or two pages about you, for a job.'], ['Job advert', 'The text in which a company describes the job.'], ['ATS', 'Applicant tracking system: a program that collects and searches applications.'], ['Keyword', 'A word from the advert, such as "Terraform".'], ['Bullet point', 'One short line about one result.'], ['Cover letter', 'A short letter: why this company, why you?'], ['Referral', 'Somebody in the company recommends you.'], ['Career changer', 'A person who comes from another kind of job.']],
    explain: [
      ['The order for a beginner', ['Name, wanted job, place, email, links.', 'Three sentences about you.', 'Skills that you can explain.', '**Learning projects**, clearly named like this.', 'Jobs, also outside of IT. Then education, certificates, languages.']],
      ['A good line', ['**Verb + what + result.** "Made the Docker image smaller, from 1 GB to 130 MB."', 'Not: "Responsible for Docker." Nobody knows what you did.', 'Only true numbers. If you did not measure it, leave the number out.']],
      ['Skills: the two-minute rule', ['Write down only what you can talk about for two minutes.', '"Kubernetes basics" is stronger than "Kubernetes expert".', 'Take the words of the advert when they are true for you: if they write "Amazon Web Services", write it too.']],
      ['For the program that reads it', ['One column, normal headings, normal letters. No text inside pictures, no bars with "80% Linux".', 'Send a PDF if nothing else is asked. Look whether you can mark and copy the text.', 'Do not hide white words. It is found, and it is cheating.']],
      ['Your former job counts', ['Night shifts, angry guests, responsibility for money, explaining things: teams need exactly this.', 'You do not need all points of the advert. If you have about half of them and learn quickly, apply.', 'Leave out birthday, photo and family, if it is not usual in your country.']],
      ['What it costs: read this first', [FREE, 'The page **Resume** in this app builds it for you, without an account. Your data stays in your browser.', 'Never pay for a job, for an interview or for "guaranteed work". Real companies do not take money from you. In India you can report such cases at cybercrime.gov.in.']]
    ],
    analogy: 'A **menu card** with one page. The guest sees at once what there is, and what it costs. If it says "fresh fish" and it comes from a can, the guest never comes back. "Homemade soup, small" is honest, and people order it.',
    diagram: { title: 'A resume for a beginner', type: 'layers', items: [['Name and links', 'How do they reach you?'], ['About me', 'Three sentences'], ['Skills', 'Only what you can explain'], ['Learning projects', 'With this name, and with a link'], ['Jobs', 'Also outside of IT'], ['Education', 'And real certificates']] },
    commandIntro: 'In the folder `application` lie a job advert and the first resume.',
    commands: [
      c('What does the advert ask for?', 'cat advert.txt', [['in a job or in your own projects', 'So learning projects are welcome here'], ['Good to have', 'Not a must']], 'Junior DevOps Engineer (all genders), Pune\n\nYou help our team to run our web shop.\n- You know Linux and Bash.\n- You have worked with Docker and Git, in a job or in your own projects.\n- You have seen a cloud before, best AWS.\n- Good to have: Terraform, Python, Jenkins.\n- You explain things well, in English.'),
      c('The first resume', 'cat resume1.md', [['Expert', 'A big word without a proof'], ['DevOps Engineer, ChaiCart', 'Wrong: this is not a job'], ['Responsible for', 'What did they do?']], '# Asha\nDevOps Expert\n\nI am a highly motivated expert and passionate about all technologies.\n\n## Experience\nDevOps Engineer, ChaiCart, 2025 to 2026\n- Responsible for servers\n- Worked with Docker'),
      c('Compare advert and resume', make('match.sh', F.S13_MATCH) + '\nchmod +x match.sh\n./match.sh advert.txt resume1.md', [['grep -qiw', 'Whole words, big or small letters'], ['missing', 'Can you do it? Then write it down. If not: leave it out']], 'missing  linux\nmissing  bash\nmissing  python\nmissing  git\nboth     docker\nmissing  jenkins\nmissing  terraform\nmissing  aws\nmissing  english'),
      c('A better resume', make('resume2.md', F.S13_CV2), [['Learning projects (not job experience)', 'Clear for everybody'], ['Made ... from ... to ...', 'Verb, what, result'], ['Call centre', 'A real job, with a result']], NONE),
      c('Compare again', './match.sh advert.txt resume2.md', [['missing  jenkins', 'Asha has not used Jenkins enough. So it is honestly not in there']], 'both     linux\nboth     bash\nboth     python\nboth     git\nboth     docker\nmissing  jenkins\nboth     terraform\nboth     aws\nboth     english'),
      c('Look for big words and for ChaiCart as a job', "grep -niE 'expert|guru|passionate|responsible for' resume*.md", [['Only resume1.md', 'The second one is clean']], 'resume1.md:2:DevOps Expert\nresume1.md:4:I am a highly motivated expert and passionate about all technologies.\nresume1.md:8:- Responsible for servers'),
      c('Does it fit on one page?', 'wc -w resume2.md', [['Under 400 words', 'Fits on one page']], '162 resume2.md')
    ],
    errors: [
      ['No answer to 50 applications', 'The same text for everybody, or jobs that ask for 5 years.', 'Fewer and better: 5 good ones each week, each fitted to the advert. And ask people that you know.'],
      ['The program reads only strange signs', 'Two columns, pictures or a rare font.', 'Simple layout. Copy the text out of your PDF to test it.'],
      ['"Tell me about your job at ChaiCart"', 'The project looks like a job.', 'Put it under "Learning projects".'],
      ['The interviewer asks about Terraform, and you do not know anything', 'You wrote too many skills.', 'The two-minute rule.'],
      ['Three pages', 'Everything is in there.', 'Take out what does not help for this job.'],
      ['A company wants money for "training" before you start', 'It is a fraud.', 'Stop the contact. Do not send money, and do not send copies of your papers.']
    ],
    task: { intro: 'Write your resume for one real advert.', steps: ['Find three real adverts for junior jobs in your region or for work from home.', 'Mark the words that come in all three. Which ones can you explain for two minutes?', 'Fill in the page "Resume" in this app.', 'Rewrite three lines: verb, what, result.', 'Run `match.sh` with the advert and your resume.', 'Let a friend read it for 30 seconds. What do they remember?'], files: [['match.sh', F.S13_MATCH]], check: ['One page, each word true.', 'Projects are called learning projects.', 'All checks on the page "Resume" are done.'] },
    fix: { scene: 'This line stands in a resume.', code: 'Responsible for Docker at ChaiCart (2026)', ask: 'Which line is better, and honest?', pick: ['Learning project ChaiCart: made the Docker image smaller, from 1 GB to 130 MB', 'Docker expert with many years at ChaiCart', 'Used Docker, Docker Compose, Docker Hub and Docker Desktop', 'Head of Docker at a fast-growing shop'], hint: 'Verb, what, result. And is it a job?', answer: 'It says that it is a learning project, and shows a result.', why: 'The reader sees at once what you did. And you can talk about it without fear.' },
    quiz: [
      q('Where does ChaiCart belong on the resume?', ['Under learning projects', 'Under jobs', 'Under education, as a university', 'Nowhere'], 'It is a good project. It is not a job.'),
      q('Which skills do you write down?', ['Those that you can talk about for two minutes', 'All words from the advert', 'All tools that exist', 'None'], 'Each word can become a question.'),
      q('What is the best form of a line?', ['Verb, what, result', 'Responsible for ...', 'One word', 'A long story'], '"Built a pipeline that tests each change."'),
      q('Somebody offers you a job, if you first pay a fee. What is it?', ['Very likely a fraud', 'Normal in IT', 'A good sign', 'A tax'], 'Never pay to get a job.')
    ],
    interview: [['Walk me through your resume.', 'Two minutes, from old to new, with a red line: "In the call centre I learned to stay calm. Then I automated my first list, liked it, and started with DevOps. The best example is this learning project."'], ['You have a gap in your resume. What did you do?', 'Short and true. For example: "I cared for my family, and since March I have been learning DevOps." I do not need to tell private details.']],
    docs: [doc('What goes into a CV', 'https://nationalcareers.service.gov.uk/careers-advice/cv-sections', 'National Careers Service (UK)'), doc('Report online fraud in India', 'https://cybercrime.gov.in/', 'Government of India')],
    videos: [vid('vf7EIaHuwzU', 'My DevOps Resume | How to Build DevOps Resume in 2025 [MUST WATCH]', 'Cloud Champ', 'en'), vid('QPSAImWidb0', 'This Resume made him a DevOps Engineer from Non-IT Fresher // Tips and Tricks (Hindi)', TS, 'hi')],
    cards: [['The form of a good line?', 'Verb + what + result.'], ['The two-minute rule?', 'Write down only what you can talk about for two minutes.'], ['What is an ATS?', 'A program that collects and searches applications.'], ['How do you call your projects?', 'Learning projects, not job experience.']]
  },
  { id: '13-4', stage: 13, minutes: 45, title: 'Tickets and teamwork',
    goal: 'Work with tickets, small branches and a board, as teams do each day.',
    why: ['Alone, you know in your head what to do next. In a team, five people ask: "Who does this? Is it finished? Why did we change it?"', 'A **ticket** answers these questions. In most jobs, your day begins with looking at a board. The tools have different names: Jira, GitHub Projects, Trello. The idea is the same.'],
    terms: [['Ticket or issue', 'One piece of work, with a number.'], ['Board', 'Columns such as "to do", "doing", "done".'], ['Backlog', 'The sorted list of everything that waits.'], ['Kanban', 'A way of working: make work visible, and do only a few things at once.'], ['Scrum', 'A way of working in short rounds with fixed meetings.'], ['Sprint', 'Such a round, often two weeks.'], ['Stand-up', 'A very short meeting each day: what is stuck?'], ['WIP limit', 'Work in progress: how many tickets may be "doing" at the same time?'], ['Acceptance criteria', 'What must be true so that the ticket is finished?']],
    explain: [
      ['A good ticket', ['**Who** needs it, and **why**?', '**What** must be true at the end? A list that one can tick off.', 'What does **not** belong to it?', 'Small: half a day to two days. A bigger one is cut into pieces.']],
      ['The way of a ticket', ['Take it and put your name on it. Make a branch with its number: `CHAI-12-price-digits`.', 'Write the number into the commit. Later everybody finds the reason with `git log --grep`.', 'Pull request, review, merge, test, ticket to "done".', 'On GitHub, `Closes #12` in the pull request closes the issue by itself.']],
      ['Finish before you start', ['Three things half done help nobody. So many teams have a limit: at most two tickets for each person in "doing".', 'If you are stuck, say it on the same day. A ticket that stands still for a week is a question that nobody asked.']],
      ['Scrum in one minute', ['**Planning:** what do we take into this sprint?', '**Daily stand-up:** 15 minutes. What is stuck? It is not a report to the boss.', '**Review:** show what is ready. **Retrospective:** how can we work better?', 'Teams that run systems often like Kanban more, because alarms do not follow a plan.']],
      ['How to ask for help', ['"It does not work" gets no answer.', 'Better: what I want, what I did, what I see (as text, not as a photo), what I already tried.', 'First 30 minutes alone, then ask. Both too early and too late cost the team time.']],
      ['What it costs: read this first', [FREE, 'GitHub issues and projects are free. Jira has a free plan for small teams. For learning, one of them is enough.']]
    ],
    analogy: 'The **slips in a kitchen**. Each order hangs on the board. The cook takes one, cooks it, and hangs it to "ready". If a cook takes seven slips at once, seven guests wait, and the soup gets cold.',
    diagram: { title: 'A board', type: 'board', items: [['To do', ['CHAI-9: close the metrics page', 'CHAI-10: new photo']], ['Doing (at most 2 each)', ['CHAI-12: price with two digits (Asha)']], ['Review', ['CHAI-11: backup test (Ravi)']], ['Done', ['CHAI-8: alarm for a full disk (Meera)']]] },
    commandIntro: 'You are in your repository. The file `board.csv` is a copy of the board of the team.',
    commands: [
      c('Who does what?', "cat board.csv\ngrep -c ',doing,' board.csv\ngrep ',doing,' board.csv | cut -d, -f4 | sort | uniq -c | sort -rn", [["cut -d, -f4", 'The fourth column: who?'], ['3 Asha', 'Three tickets at once. Too many']], 'id,title,state,who\nCHAI-9,Close the metrics page,todo,\nCHAI-10,New photo for the front page,todo,\nCHAI-11,Backup test each month,doing,Ravi\nCHAI-12,Show the price with two digits,doing,Asha\nCHAI-13,Faster menu page,doing,Asha\nCHAI-14,Update PostgreSQL,doing,Asha\nCHAI-8,Alarm for a full disk,done,Meera\n4\n      3 Asha\n      1 Ravi'),
      c('A good ticket', 'mkdir -p tickets\n' + make('tickets/CHAI-12.md', F.S13_TICKET), [['Who needs it?', 'So we do not build the wrong thing'], ['- [ ]', 'GitHub makes boxes to tick'], ['Not part of it', 'Keeps the ticket small']], NONE),
      c('A branch with the number', 'git switch -c CHAI-12-price-digits', [['CHAI-12', 'Everybody sees where it belongs']], 'Switched to a new branch \'CHAI-12-price-digits\''),
      c('Do the work, and write the number into the commit', 'echo "Prices always have two digits: 20.50" >> README.md\ngit add .\ngit commit -m "CHAI-12: Explain how prices are written"', [['CHAI-12:', 'The reason for this change can be found for ever']], '...\n[CHAI-12-price-digits 650d80e] CHAI-12: Explain how prices are written\n 2 files changed, 13 insertions(+)\n create mode 100644 tickets/CHAI-12.md', L('Your numbers are different.')),
      c('Bring it into main', 'git switch main\ngit merge --no-ff CHAI-12-price-digits -m "Merge CHAI-12"\ngit branch -d CHAI-12-price-digits', [['--no-ff', 'Keeps a merge commit. On GitHub, the button does it after the review'], ['branch -d', 'Clean up. Git refuses if it is not merged']], 'Merge made by the \'ort\' strategy.\n README.md          |  1 +\n tickets/CHAI-12.md | 12 ++++++++++++\n 2 files changed, 13 insertions(+)\n create mode 100644 tickets/CHAI-12.md\nDeleted branch CHAI-12-price-digits (was 650d80e).\nSwitched to branch \'main\'', L('Your numbers are different.')),
      c('Half a year later: why did we do this?', 'git log --oneline --grep=CHAI-12', [['--grep', 'Searches in the messages of the commits']], '8b506cf (HEAD -> main) Merge CHAI-12\n650d80e CHAI-12: Explain how prices are written', L('Your numbers are different.')),
      c('Ticket done', "sed -i 's/^\\(CHAI-12,.*\\),doing,/\\1,done,/' board.csv\ngrep '^CHAI-12' board.csv", [['sed', 'Here it is a file. In real life you move the card']], 'CHAI-12,Show the price with two digits,done,Asha'),
      c('What is new since the last version?', "git log v1.0.0..HEAD --no-merges --pretty='- %s (%an)'", [['v1.0.0..HEAD', 'Everything after this version'], ['%an', 'The name of the author']], '- CHAI-12: Explain how prices are written (Asha)\n- Add a copy of the board (Asha)')
    ],
    errors: [
      ['"Repair the server" as a ticket', 'Nobody knows when it is finished.', 'Which server, what is wrong, what must be true at the end?'],
      ['A ticket stands on "doing" for three weeks', 'It is too big, or somebody is stuck.', 'Cut it into pieces, and ask in the stand-up.'],
      ['The commit says "fix"', 'Nobody understands it later.', '`CHAI-12: Show prices with two digits`'],
      ['error: the branch is not fully merged', 'There is work in it that is not in main.', 'Look with `git log main..BRANCH` before you delete with `-D`.'],
      ['The stand-up takes 45 minutes', 'Problems are solved with everybody.', 'Only say what is stuck. Two people talk afterwards.'],
      ['"It does not work, please help"', 'Nobody can answer that.', 'Goal, steps, exact message, what you tried.']
    ],
    task: { intro: 'Run your final project like a team.', steps: ['Make a board on GitHub (Projects) with three columns.', 'Write five tickets for your own project. Each one has "what must be true at the end".', 'Take one, make a branch with the number, and a pull request with `Closes #...`.', 'Wait one day, then review it yourself with fresh eyes. Or ask a friend.', 'Set a limit of two tickets in "doing", and keep it for a week.', 'Write one question for help in the good form.'], files: [['tickets/CHAI-12.md', F.S13_TICKET]], check: ['One ticket went the whole way.', 'The commit has the number of the ticket.', 'Never more than two tickets are in "doing".'] },
    fix: { scene: 'A colleague writes this into the team chat.', code: 'Hi! The deployment is broken!!! Can somebody help ASAP???\n[blurry photo of a screen]', ask: 'What should they write in place of it?', pick: ['Goal, steps, exact message as text, and what they already tried', 'The same again, in capital letters', 'A longer photo', 'Only "???"'], hint: 'What do you need to know to help quickly?', answer: '"I want to deploy version 1.4 to staging. Step 3 stops with `ImagePullBackOff`. The tag exists in the registry. I tried it twice. Logs: ..."', why: 'With this, somebody can answer in one message. Often you find the mistake yourself while you write it.' },
    quiz: [
      q('What makes a ticket "finished"?', ['The points under "what must be true at the end" are fulfilled', 'Somebody has started', 'It is Friday', 'The code is on your computer'], 'So everybody means the same.'),
      q('Why do teams limit the work in progress?', ['Finished things help, half-done ones do not', 'To save paper', 'Because Git can do only two branches', 'To have more meetings'], 'Fewer things at once are finished earlier.'),
      q('How do you find all commits for CHAI-12?', ['`git log --grep=CHAI-12`', '`git find CHAI-12`', '`git status CHAI-12`', '`git grep --all CHAI-12`'], 'If the number stands in the message.'),
      q('You have been stuck for two hours. What do you do?', ['Ask, with goal, message and what you tried', 'Wait until the next sprint', 'Hide it', 'Start three other tickets'], 'Nobody is angry about a good question.')
    ],
    interview: [['How do you work with tickets?', 'I read the goal, ask if something is unclear, make a small branch with the number, a pull request with a test, and move the card. If it gets bigger, I say so and cut it.'], ['Scrum or Kanban: what is the difference?', 'Scrum has fixed rounds and meetings. Kanban has a flow with a limit for work in progress. For operations with many unplanned tasks, Kanban often fits better.'], ['What do you do when you do not finish in time?', 'I say it as early as I can, explain why, and offer choices: less scope, more time or help.']],
    docs: [doc('About issues', GD + 'issues/tracking-your-work-with-issues/learning-about-issues/about-issues', gh), doc('About projects', GD + 'issues/planning-and-tracking-with-projects/learning-about-projects/about-projects', gh), doc('Getting started with Jira', 'https://www.atlassian.com/software/jira/guides/getting-started/introduction', 'Atlassian')],
    videos: [vid('fiWaMGCMyk8', 'Jira  - Tutorial for Beginners in 12 MINUTES !  [ COMPLETE GUIDE 2025 ]', 'Skills Factory', 'en'), vid('0Agnug61EUE', 'Jira tutorial in Hindi #7 |  What is Scrum framework', 'Code Step By Step', 'hi')],
    cards: [['Four parts of a good ticket?', 'Who and why, what must be true, what is not part of it, how big.'], ['What is a WIP limit?', 'The most tickets that may be "doing" at the same time.'], ['How does a commit show its reason?', 'With the ticket number in the message.'], ['How do you ask for help well?', 'Goal, steps, exact message, what you tried.']]
  },
  { id: '13-5', stage: 13, minutes: 50, title: 'On call: calm at three in the morning',
    goal: 'Answer an alarm step by step, write good notes, and hand over the shift.',
    why: ['Your phone rings at 3:12. "ShopDown". Your heart beats fast. What do you do first?', 'Many DevOps jobs have **on-call** weeks. Nobody expects that you know everything. They expect a calm order, honest notes, and that you call for help **early**. You can practise all three.'],
    terms: [['On call', 'You are the person who gets the alarms, for some days.'], ['Triage', 'The quick first look: how bad is it, and where?'], ['Acknowledge (ack)', 'You tell the alarm system: "I look at it."'], ['Severity', 'How bad is it? For example SEV1: all guests are hit.'], ['Escalation', 'You bring in the next person.'], ['Workaround', 'Not a real repair, but the guests can work again.'], ['Handover', 'You pass everything important to the next person.'], ['Alert fatigue', 'Too many alarms. People stop looking.']],
    explain: [
      ['The first five minutes', ['**1. Take it:** press "ack", so that nobody else gets up too.', '**2. Look:** what do guests see? Since when? One thing or everything?', '**3. Say it:** one short message to the team.', '**4. What was changed last?** In most cases, this is the cause.', '**5. Runbook:** is there one? Follow it.']],
      ['First help, then understand', ['Go back to the last good version, start the container again, switch the page to "back soon". The cause can wait until the morning.', 'But save the traces first: logs and times. After a restart they can be gone.', 'Change **one** thing, look, write it down. Then the next one.']],
      ['When do you call somebody?', ['After 15 to 30 minutes without an idea. Or at once, when all guests are hit, when data could be lost, or when it could be an attack.', '"I do not know this part" is a good sentence. Waking somebody is normal, and better than a deleted database.']],
      ['A good handover', ['What happened? What is still open? What must be watched? Which alarms are silent, and until when?', 'Written down, and a talk of five minutes. The next person must not find surprises at night.']],
      ['On call must be fair', ['Teams share it, for example one week in five or six. It should be paid or given back as free time. Ask about it in the interview: how often, how many alarms, what is paid?', 'An alarm that nobody must act on should be deleted. Then people can sleep.', 'After a bad night, you begin later. Tired people make mistakes.']],
      ['What it costs: read this first', [FREE, 'We break only our own practice shop.']]
    ],
    analogy: 'A **night nurse**. A bell rings. She does not run in all directions. She looks: is the person breathing? She helps first, writes the time on the sheet, and calls the doctor early. In the morning she tells the day shift: "Room 4 had fever at 2, look again at 9."',
    diagram: { title: 'An alarm in the night', type: 'flow', items: [['Ack', 'I look at it'], ['Triage', 'What do guests see?'], ['Help', 'Go back, restart, workaround'], ['Notes', 'With the time'], ['Handover', 'And a review in the next days']] },
    commandIntro: 'You are on call for ChaiCart. The phone rings: "The menu is not there." Something is really broken in this practice shop.',
    commands: [
      c('Prepare a script for the first look', make('triage.sh', F.S13_TRIAGE) + '\nchmod +x triage.sh', [['It changes nothing', 'So you can always run it without fear'], ['git log -n 3', 'What was changed last?']], NONE),
      c('Run it, and keep the result', './triage.sh | tee incident.txt', [['menu: 503', 'The guests see an error'], ['db: Exited', 'Here is a strong hint'], ['tee', 'Shows it, and saves it. The traces are safe']], '== 2026-12-27 23:54:32 first look\n-- what do guests see?\nmenu: 503\n-- containers\napi: Up About a minute (healthy)\ndb: Exited (0) 27 seconds ago\nguests: Up About a minute\n-- disk and memory\n/dev/sda1        30G  6.0G   25G  20% /\nMem:           1.9Gi       235Mi      1312Mi       1.0Mi       420Mi      1732Mi\n-- last errors of the API\n{"time": "2026-12-27T18:24:32.238Z", "level": "error", "path": "/menu", "status": 503, "ms": 3691, "error": "the database does not answer"}\n{"time": "2026-12-27T18:24:32.288Z", "level": "error", "path": "/menu", "status": 503, "ms": 3211, "error": "the database does not answer"}\n{"time": "2026-12-27T18:24:35.239Z", "level": "error", "path": "/menu", "status": 503, "ms": 3391, "error": "the database does not answer"}\n-- last changes\ncc6a060 Add the menu API with its database', L('Your times and numbers are different.')),
      c('Look closer, before you touch anything', 'docker compose logs --no-log-prefix --tail 2 db', [['received fast shutdown request', 'The database did not crash. Somebody or something stopped it'], ['--tail 2', 'Only the last lines']], 'LOG:  received fast shutdown request\nLOG:  database system is shut down', L('The real log is longer, and has times.')),
      c('Help first: start it again', 'docker compose start db 2> /dev/null\nsleep 10\ncurl -s -o /dev/null -w "menu: %{http_code}\\n" http://localhost:8080/menu', [['start db', 'One change'], ['menu: 200', 'The guests see the menu again']], 'menu: 200'),
      c('Write down what you did', 'echo "$(date +%H:%M) started db again, menu gives 200" >> incident.txt\ntail -n 1 incident.txt', [['date +%H:%M', 'The time is the most important thing in the notes']], '23:54 started db again, menu gives 200', L('Your time is different.')),
      c('Is everything really well?', './triage.sh | grep -E "menu|api|db"', [['Again the same script', 'So you compare the same things']], 'menu: 200\napi: Up About a minute (healthy)\ndb: Up 11 seconds (healthy)\ncc6a060 Add the menu API with its database', L('Your times are different.')),
      c('Hand over the shift', make('handover.md', F.S13_HANDOVER) + "\ngrep '^## ' handover.md", [['Still open', 'With ticket, name and day'], ['Quiet alarms', 'A forgotten silence is dangerous']], '## What happened this week\n## Still open\n## Please watch\n## Quiet alarms')
    ],
    errors: [
      ['You change five things at once', 'Stress. Now nobody knows what helped.', 'One change, look, write down.'],
      ['The logs are gone after the restart', 'They were not saved.', '`./triage.sh | tee incident.txt` first. And send logs to Loki.'],
      ['Nobody knows that you are working on it', 'You forgot the message.', 'One line: "I look at it. Menu gives 503 since 3:10. Next message at 3:30."'],
      ['20 alarms in one night, none was important', 'Bad alarms.', 'Delete them, or change them, on the next day. Alarms only for what guests notice.'],
      ['You were ashamed to call', 'And lost an hour.', 'Agree before the shift: after 20 minutes without an idea, I call.'],
      ['The same alarm comes back each week', 'Only the workaround was done.', 'A ticket for the real cause, with a name and a day.']
    ],
    task: { intro: 'Play an on-call night.', steps: ['Ask a friend to break one thing in your practice shop, without telling you what. Or write five faults on paper, and draw one.', 'Start a clock. Run `triage.sh`.', 'Send yourself the first message after at most five minutes.', 'Repair it, one change at a time, with notes.', 'Write the handover, and one ticket for the real cause.', 'Which alarm would have told you earlier?'], files: [['triage.sh', F.S13_TRIAGE], ['handover.md', F.S13_HANDOVER]], check: ['Your notes have times.', 'The shop works again.', 'A second person understands your handover.'] },
    fix: { scene: 'It is 3:15. All guests see errors. The last deployment was at 3:02.', code: '03:02  deployment of version 1.9\n03:05  errors go up to 100%\n03:12  alarm, you wake up', ask: 'What do you do first?', pick: ['Go back to version 1.8, then look for the cause', 'Read all the new code', 'Wait until 8 o\'clock', 'Write a new version 2.0'], hint: 'What was changed last? And what helps the guests at once?', answer: 'Rollback. The time fits, and it is quick and safe.', why: 'First help the guests. With the logs you find the cause in the morning, with coffee.' },
    quiz: [
      q('What is the very first thing in an alarm?', ['Take it (ack), and look what guests see', 'Restart everything', 'Write the review', 'Delete the alarm'], 'Then everybody knows that somebody looks.'),
      q('Why do you save the logs before a restart?', ['They can be gone afterwards', 'To make the disk full', 'Because the boss wants paper', 'Restart does not work otherwise'], 'You need them for the cause.'),
      q('You have no idea after 20 minutes. What now?', ['Call the next person', 'Go back to bed', 'Try random commands as root', 'Switch the alarm off'], 'That is what escalation is for.'),
      q('What belongs into a handover?', ['What happened, what is open, what to watch, which alarms are silent', 'Only "all good"', 'The passwords', 'The names of guilty people'], 'No surprises for the next shift.')
    ],
    interview: [['It is 3 o\'clock at night, the shop is down. What do you do?', 'I take the alarm, look at what guests see and what changed last, tell the team in one line, and help first: rollback or restart. I save logs, write times, and call for help after 20 minutes. The cause and a review come the next day.'], ['Have you been on call before?', 'Honest: "Not in a job. I practised it: a friend broke my practice shop, and I found it with a script and wrote a review." If you had night shifts in another job, say it.'], ['What makes a good alarm?', 'It tells about something that guests notice, a person must act now, and it has a link to a runbook. Everything else is a ticket or a graph.']],
    docs: [doc('Being on-call', 'https://sre.google/sre-book/being-on-call/', 'Google SRE Book'), doc('On-call in practice', 'https://sre.google/workbook/on-call/', 'Google SRE Workbook')],
    videos: [vid('NUmOZ3nnS7I', 'Incident Management in SRE Explained (Google SRE Book)', 'Tech Tutorials with Piyush', 'en'), vid('-v5Ay-Pp-sE', 'I answered DevOps Scenario-based Interview Questions & Answers for you', TS, 'hi', 'I found no good Hindi video about on-call work. This one goes through situations from daily work.')],
    cards: [['The first five steps in an alarm?', 'Ack, look, say it, what changed, runbook.'], ['Help first or understand first?', 'Help first. But save the logs.'], ['When do you call somebody?', 'After about 20 minutes without an idea, or at once if data is in danger.'], ['Four parts of a handover?', 'What happened, open, watch, silent alarms.']]
  },
  { id: '13-6', stage: 13, minutes: 50, title: 'Certificates: which one, and when?',
    goal: 'Decide whether a certificate helps you now, plan it, and practise for an exam with a clock.',
    why: ['On the internet, everybody shows certificates. A friend paid for four of them, and still has no job. Another one has none, and got the job with a good project.', 'A certificate can **open a door**. It does not walk through it. It costs money and weeks. So decide with facts, not with fear.'],
    terms: [['Certificate', 'A paper that says: this person passed our exam.'], ['Vendor certificate', 'From a company, about its own product. Example: AWS.'], ['CKA', 'Certified Kubernetes Administrator. A practical exam in the terminal.'], ['KCNA', 'Kubernetes and Cloud Native Associate. The entry exam, with questions to choose from.'], ['Multiple choice', 'You choose from given answers.'], ['Performance-based', 'You must solve real tasks on a system.'], ['Voucher', 'A code with which the exam costs less or nothing.'], ['Brain dump', 'Stolen exam questions. Forbidden: you can lose the certificate.'], ['Badge (digital)', 'A link with which a company can check the certificate.']],
    explain: [
      ['When does it help?', ['When adverts in your region ask for it. Count: 20 adverts, how often does it stand there?', 'When you change from another job, and need a first proof.', 'When an employer pays for it. Many do. Ask.', 'It does **not** replace a project. Best is: one project and at most one certificate.']],
      ['Common ones (read on 27 December 2026)', ['**AWS Cloud Practitioner:** first overview, 90 minutes, 65 questions, 100 USD.', '**AWS Solutions Architect Associate:** 130 minutes, 65 questions, 150 USD. Much more valued than the first one.', '**KCNA:** 90 minutes, questions to choose from, 250 USD.', '**CKA:** 2 hours, real tasks in the terminal, 445 USD. Hard, and well known.', '**Terraform Associate** and **GitHub Actions:** look at the official page for the price.', 'Prices are without tax, and change. There are often discounts, for example at the end of November.']],
      ['My advice for the order', ['First the project. Then **one** certificate that fits the adverts.', 'Cloud jobs: Solutions Architect Associate. You may skip the Practitioner.', 'Kubernetes jobs: practise on your cluster, then the CKA.', 'No money? Leave it out. Free courses and your project are enough for the first applications.']],
      ['How to learn for it', ['Read the official list of topics. Tick what you can already do.', 'Practise more than you read. For the CKA, everything in the terminal.', 'Book the exam only when you reach 80% in two practice tests.', 'Read the rules about the second try, your identity card, and the room, before you pay.']],
      ['Free proofs', ['Many providers give free courses with a digital badge. They are nice, but small. Do not fill your resume with 20 of them.', 'A merged pull request in an open project is worth more than most badges.']],
      ['What it costs: read this first', ['The commands of this lesson are free: they run on your own small cluster.', '**An exam costs real money.** Decide with a clear head, and never take a loan for a certificate. This course does not need any.']]
    ],
    analogy: 'A **driving licence** says that you passed the test. It opens the door to a job as a driver. But the boss still wants to see you drive. And nobody needs four licences for one car.',
    diagram: { title: 'Do I need a certificate now?', type: 'flow', items: [['Adverts', 'Do 20 adverts ask for it?'], ['Project', 'Is version 1.0 ready?'], ['Money', 'Can I pay it easily, or does somebody pay?'], ['Practice', '80% in two tests'], ['Exam', 'Now it makes sense']] },
    commandIntro: 'Your small cluster from Stage 9 runs. We practise like in the CKA: with a clock, and without a search engine.',
    commands: [
      c('When could the exam be?', "date -d '+84 days' '+%A, %F'\n" + make('plan.md', F.S13_PLAN) + "\ngrep -c '^- ' plan.md", [['+84 days', 'In 12 weeks'], ['80% in two practice tests', 'A clear rule against hope']], 'Sunday, 2027-03-21\n6', L('Your day is different.')),
      c('Task 1: write YAML without typing it', 'kubectl create deployment tea --image=nginx:1.28-alpine --replicas=2 --dry-run=client -o yaml > tea.yaml\nhead -n 12 tea.yaml', [['--dry-run=client', 'Does nothing in the cluster'], ['-o yaml', 'Prints the file. This saves minutes in the exam']], 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  labels:\n    app: tea\n  name: tea\n  namespace: shop\nspec:\n  replicas: 2\n  selector:\n    matchLabels:\n      app: tea', L('The real output is a little different.')),
      c('Bring it into the cluster, and wait until it is ready', 'kubectl apply -f tea.yaml\nkubectl rollout status deployment tea', [['rollout status', 'Do not guess. Wait for the proof']], 'deployment.apps/tea created\ndeployment "tea" successfully rolled out'),
      c('Task 2: make it reachable, and prove it', 'kubectl expose deployment tea --port=80\nkubectl get endpointslices -l kubernetes.io/service-name=tea', [['expose', 'Writes the Service for you'], ['ENDPOINTS', 'Two addresses: the Service has found both pods']], 'service/tea exposed\nNAME        ADDRESSTYPE   PORTS   ENDPOINTS             AGE\ntea-bv4h6   IPv4          80      10.42.0.7,10.42.1.6   0s', L('Your names and addresses are different.')),
      c('Forgot a field? The help is allowed', 'kubectl explain deployment.spec.replicas', [['explain', 'The documentation in the terminal']], 'GROUP:      apps\nKIND:       Deployment\nVERSION:    v1\n\nFIELD: replicas <integer>\n\nDESCRIPTION:\n    Number of desired pods. This is a pointer to distinguish between explicit zero and not specified. Defaults to 1.', L('The real text is a little longer.')),
      c('Task 3: a broken update', 'kubectl set image deployment tea nginx=nginx:9.99\nsleep 20\nkubectl get pods -l app=tea --no-headers | awk \'{print $3}\' | sort | uniq -c', [['nginx:9.99', 'This version does not exist'], ['ImagePullBackOff', 'The new pod waits, the old ones still work']], 'deployment.apps/tea image updated\n      1 ImagePullBackOff\n      2 Running', L('Shortly before, you can see `ErrImagePull`.')),
      c('Repair it in one line', 'kubectl rollout undo deployment tea\nkubectl rollout status deployment tea', [['undo', 'Back to the last good version']], 'deployment.apps/tea rolled back\ndeployment "tea" successfully rolled out'),
      c('Clean up', 'kubectl delete service,deployment tea', [['service,deployment', 'Two kinds with the same name in one command']], 'service "tea" deleted from shop namespace\ndeployment.apps "tea" deleted from shop namespace', L('The words can be a little different.'))
    ],
    errors: [
      ['You know everything, but the time is over', 'You wrote YAML by hand.', 'Practise with `create --dry-run=client -o yaml`, `expose`, `set image`, and with a clock.'],
      ['The right answer in the wrong place', 'In the exam there are several clusters and namespaces.', 'At each task, first run the given command for the context.'],
      ['You buy "real exam questions"', 'These are stolen questions. You can be locked out for ever.', 'Official practice tests and your own cluster.'],
      ['The certificate is no longer valid', 'Most end after two or three years.', 'Write the day into your calendar. On the resume, write the year.'],
      ['Five beginner certificates, no project', 'It looks like collecting.', 'One project that you can explain.'],
      ['The exam room was refused', 'A second screen, papers on the table, or a wrong name on the identity card.', 'Read the rules a week before, and test your computer.']
    ],
    task: { intro: 'Decide with facts.', steps: ['Read 20 adverts for jobs that you want. Count which certificates are asked for.', 'Look up price, length and rules on the official page. Write down the date.', 'Decide: now, later or not at all? Write one sentence with the reason.', 'Do the three tasks of this lesson again with a clock. How many minutes?', 'Break a deployment in another way, and repair it.', 'If you choose one: write the plan, with a rule for booking.'], files: [['plan.md', F.S13_PLAN]], check: ['You have a decision with a reason.', 'You know the price from the official page.', 'The three tasks take less than 10 minutes.'] },
    fix: { scene: 'A friend has 450 dollars saved, no project yet, and wants a first job.', code: 'A  Pay for the CKA tomorrow\nB  Finish a project first, count the adverts, then decide\nC  Buy stolen exam questions\nD  Take a loan for four exams', ask: 'What do you advise?', pick: ['B', 'A', 'C', 'D'], hint: 'What can your friend show in the interview?', answer: 'B: first the project, then perhaps one exam that fits.', why: 'Without practice, the CKA is hard to pass. And with a project, the friend can already apply.' },
    quiz: [
      q('What does a certificate do for you?', ['It can open a door. The project and the talk do the rest', 'It guarantees a job', 'It replaces practice', 'Nothing at all, ever'], 'A help, no guarantee.'),
      q('What is special about the CKA?', ['You solve real tasks in a terminal', 'It is free', 'There are only yes and no questions', 'You may bring a friend'], 'It is performance-based.'),
      q('Which command saves the most time in the exam?', ['`kubectl create ... --dry-run=client -o yaml`', '`kubectl delete --all`', '`kubectl version`', '`kubectl get everything`'], 'It writes the YAML for you.'),
      q('What are "brain dumps"?', ['Stolen exam questions. Keep away', 'Official practice tests', 'A backup of the cluster', 'Free courses'], 'They can cost you all certificates.')
    ],
    interview: [['Why do you have no certificate?', 'I put my time and money into a project that I can show. If a certificate is important for this job, I would start with ..., and I have a plan for it.'], ['What did you learn for your certificate that you use?', 'One concrete thing with an example. Not a list of topics.']],
    docs: [doc('CKA', 'https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/', 'Linux Foundation'), doc('AWS Solutions Architect Associate', 'https://aws.amazon.com/certification/certified-solutions-architect-associate/', 'AWS'), doc('AWS Cloud Practitioner', 'https://aws.amazon.com/certification/certified-cloud-practitioner/', 'AWS'), doc('Terraform certificates', 'https://developer.hashicorp.com/certifications', 'HashiCorp'), doc('GitHub certificates', GD + 'get-started/showcase-your-expertise-with-github-certifications/about-github-certifications', gh)],
    videos: [vid('LeL1bdaLlPk', 'Are Certifications Really Worth it? DevOps Certification 2025 [MUST Watch!]', 'Cloud Champ', 'en'), vid('dwXNNKo0bgY', 'FREE DevOps Courses with Certificate for DevOps Engineers and Freshers (Hindi)', TS, 'hi')],
    cards: [['When does a certificate make sense?', 'When adverts ask for it, the project is ready, and the money does not hurt.'], ['CKA or KCNA: which one is practical?', 'The CKA.'], ['How do you get YAML quickly?', '`kubectl create ... --dry-run=client -o yaml`'], ['When do you book the exam?', 'With 80% in two practice tests.']]
  },
  { id: '13-7', stage: 13, minutes: 60, title: 'The interview, and your first 90 days',
    goal: 'Answer questions with real examples, solve a live problem aloud, and begin well in the new job.',
    why: ['Asha knows the answer. But in the interview, her head is empty. She says "Docker is... a tool..." and stops.', 'An interview is a skill of its own, and you can train it, like cooking. Two things help the most: **stories** that you have ready, and **thinking aloud**.'],
    terms: [['STAR', 'Situation, Task, Action, Result: a form for good answers.'], ['Technical interview', 'Questions about tools and problems, often with a live task.'], ['Thinking aloud', 'You say what you check, and why.'], ['Feedback', 'What was good, what can be better?'], ['Probation', 'The first months, in which both sides can end the contract more easily.'], ['Onboarding', 'The time in which you get to know the company.'], ['Buddy', 'A colleague who helps you at the beginning.'], ['Range', 'From ... to ...: how you talk about salary.']],
    explain: [
      ['STAR: a story in one minute', ['**Situation:** "In my learning project, the menu suddenly gave errors."', '**Task:** "I had to find out why, without deleting data."', '**Action:** "I looked at the status, the logs and the last change. The database was stopped." Say **I**, not we.', '**Result:** "After 8 minutes it worked. Now an alarm tells me earlier."', 'Prepare five stories: a problem, a mistake, a dispute, something learned quickly, something you are proud of.']],
      ['The live task', ['You get a broken server. They do not only want the solution. They want to see your **way**.', 'Ask first: what should happen, what happens, since when?', 'Say aloud: "I check whether the service runs, because ..."', 'If you do not know something: "I do not know this option. I would look into `man`."']],
      ['When you do not know the answer', ['Never invent something. Say: "I have not used that yet. I know a similar thing: ... I would find it out like this: ..."', 'Good interviewers ask until you do not know any more. That is normal.']],
      ['Before and after', ['Before: read the page of the company, try camera and sound, water on the table, your five stories on one sheet.', 'Ask two or three questions of your own: first month, on-call, who helps?', 'After: write down the questions that you could not answer. This is your learning list. Say thank you with a short message.', 'A refusal is normal, also for good people. Ask politely for feedback.']],
      ['Money and contract', ['Look up normal salaries for your city. Say a range.', 'Read the contract without hurry: working time, on-call, probation, notice, repayment of training costs.', 'Be careful when the job is only in a chat, very well paid for nothing, or when you should pay or send copies of your papers before a talk.']],
      ['The first 90 days', ['**1 to 30: understand.** Ask much, write down everything. **31 to 60: help** with small things that you finish. **61 to 90: carry** something small alone.', 'Mistakes happen. Say them early. That builds more trust than being perfect.']],
      ['What it costs: read this first', [FREE, 'The page **Interview** in this app asks you real questions from all lessons, with a clock.']]
    ],
    analogy: 'A **driving test with an examiner**. He does not only look whether you arrive. He listens: "Mirror, shoulder, now I turn." If you say aloud what you see, he trusts you. Also when you once take the wrong street and say: "Sorry, I turn around."',
    diagram: { title: 'A STAR answer', type: 'flow', items: [['Situation', 'Where and when? One sentence'], ['Task', 'What did you have to do?'], ['Action', 'What did YOU do? The longest part'], ['Result', 'What came out? What did you learn?']] },
    commandIntro: 'A typical live task: "The page http://chaicart.test does not work. Please find out why, and talk to us while you do it." There are two faults.',
    commands: [
      c('"First I look at what the guest sees."', 'curl -sS -m 5 http://chaicart.test/', [['Connection refused', 'The computer answers, but no program listens on port 80']], 'curl: (7) Failed to connect to chaicart.test port 80 after 0 ms: Couldn\'t connect to server', bad('')),
      c('"So I check whether the web server runs."', 'systemctl is-active nginx\nsudo ss -tlnp | grep ":80 "', [['inactive', 'It is stopped'], ['No line from ss', 'Nobody listens on port 80. Both fit together']], 'inactive', bad('')),
      c('"Before I start it, I check the settings."', 'sudo nginx -t && sudo systemctl start nginx\nsystemctl is-active nginx', [['nginx -t', 'So I do not start something that is broken'], ['active', 'It runs']], 'active\nnginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful'),
      c('"Is it good now for the guest?"', "curl -s -o /dev/null -w '%{http_code}\\n' http://chaicart.test/", [['404', 'A second fault. Always check from the beginning again']], '404'),
      c('"Which folder does Nginx really use? I look into the settings."', 'grep -n "root" /etc/nginx/sites-available/chaicart', [['/var/www/chaicard', 'With a **d** at the end. A typing error'], ['Why not the error log?', 'With `try_files`, Nginx answers 404 and does not write a missing file into the error log']], '4:    root /var/www/chaicard;'),
      c('"I compare the settings with the disk."', "grep -n 'root' /etc/nginx/sites-available/chaicart\nls /var/www", [['chaicard', 'In the settings'], ['chaicart', 'On the disk']], '4:    root /var/www/chaicard;\nchaicart  html'),
      c('"One change, then check, then load."', "sudo sed -i 's/chaicard/chaicart/' /etc/nginx/sites-available/chaicart\nsudo nginx -t && sudo systemctl reload nginx\ncurl -s -o /dev/null -w '%{http_code}\\n' http://chaicart.test/", [['200', 'Now it works for the guest too'], ['Last sentence', '"I would now write a note, and add a test for this page, so that it is noticed earlier"']], '200\nnginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful'),
      c('Your plan for the first 90 days', make('90-days.md', F.S13_DAYS) + "\ngrep '^## ' 90-days.md", [['Understand, help, carry', 'You can also show this in the interview']], '## Days 1 to 30: understand\n## Days 31 to 60: help\n## Days 61 to 90: carry')
    ],
    errors: [
      ['Your head is empty', 'Stress. It happens to everybody.', '"May I think for a moment?" Drink water. Then begin with what you know.'],
      ['You talk for ten minutes', 'No form.', 'STAR, one to two minutes. Then ask: "Do you want more details?"'],
      ['You always say "we"', 'Nobody knows what you did.', 'Say "I" for your part, and "the team" for the rest.'],
      ['You are silent in the live task', 'They cannot see what you think.', 'Say each step aloud, also the wrong ways.'],
      ['"No, I have no questions"', 'It sounds as if you do not care.', 'Prepare three questions.'],
      ['Ten refusals', 'Normal at the beginning.', 'After each talk: which questions were hard? Learn these, change one thing, go on.']
    ],
    task: { intro: 'Train for the real talk.', steps: ['Write five STAR stories, five lines each.', 'Do one interview on the page "Interview" in this app, aloud.', 'Let a friend break your practice web server. Repair it while you talk.', 'Record yourself for three minutes with your phone, and listen once. Then delete it.', 'Prepare three questions for the company.', 'Write your plan for the first 90 days.'], files: [['90-days.md', F.S13_DAYS]], check: ['You can tell each story in under two minutes.', 'You talk while you repair.', 'You have done at least one mock interview.'] },
    fix: { scene: 'The interviewer asks: "Tell me about a problem that you solved."', code: 'A  "We had problems, but the team solved them."\nB  "I never have problems."\nC  "In my learning project the menu gave errors. I looked at status, logs and the\n    last change, found the stopped database, and started it. Since then I have an alarm."\nD  "Docker is a container tool from 2013."', ask: 'Which answer is the best?', pick: ['C', 'A', 'B', 'D'], hint: 'Situation, task, action, result.', answer: 'C has all four parts, says "I", and is honest about the project.', why: 'The others show nothing about what you can do.' },
    quiz: [
      q('What does the A in STAR stand for?', ['Action: what did you do yourself?', 'Answer', 'Application', 'Alarm'], 'It is the longest part.'),
      q('You do not know the answer. What do you say?', ['"I have not used that yet. I would find it out like this ..."', 'Something that sounds good', 'Nothing', '"That is not important."'], 'Honest, and it shows your way of working.'),
      q('What do interviewers want to see in a live task?', ['How you think: so say it aloud', 'Only speed', 'That you never need help', 'Many windows at once'], 'The way counts as much as the solution.'),
      q('What is the best goal for the first 30 days?', ['To understand people and systems', 'To rebuild everything', 'To work alone', 'To be silent'], 'Then help, then carry.')
    ],
    interview: [['Tell me about yourself.', 'One minute: who I am today, what brought me here, one project that fits, and what I look for. For example: "I worked in a call centre, automated my first list there, and since then I have been learning DevOps. In my learning project ... I look for a team in which I can grow."'], ['The website does not work. What do you do?', 'I look at what the guest sees, then I follow the way of the request: name, port, web server, app, database. At each step I say what I expect and what I see. Then one change, and a new test from the outside.'], ['Do you have questions for us?', 'Yes: What does the first month look like? How do you handle on-call, and how many alarms are there in a week? What would I have done after three months, so that you are happy?']],
    docs: [doc('The STAR method', 'https://nationalcareers.service.gov.uk/careers-advice/interview-advice/the-star-method', 'National Careers Service (UK)'), doc('DevOps exercises and questions', 'https://github.com/bregman-arie/devops-exercises', 'Arie Bregman'), doc('DevOps roadmap', 'https://roadmap.sh/devops', 'roadmap.sh')],
    videos: [vid('7UcpQBWQehc', 'How to Get a DevOps Job with NO Experience (step-by-step framework)', 'Tech Tutorials with Piyush', 'en'), vid('N1vd5o-EA5E', "DON'T do this in a DEVOPS Interview // Common Questions (Hindi)", TS, 'hi'), vid('x-Uw4M8dooU', 'Practice these DevOps interview Questions before your next Interview (Hindi)', TS, 'hi')],
    cards: [['What does STAR mean?', 'Situation, Task, Action, Result.'], ['What do you do in a live task?', 'Think aloud, one step after the other.'], ['How do you answer when you do not know?', 'Say so, name something similar, and how you would find out.'], ['The first 90 days in three words?', 'Understand, help, carry.']]
  }
  );
})();
