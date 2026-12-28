/* Stage 11: Security.
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only.
   All "secrets" in here are invented and open nothing. All attacks go only against the learner's own practice shop.
   DQ.labs (in sim-11.js) prepares the simulator for each lesson. tests.html runs the commands and compares the output. */
(function () {
  const c = (goal, cmd, parts, out, more) => Object.assign({ os: 'all', goal, cmd, parts, out }, more);
  const q = (question, o, w) => ({ q: question, o, w });
  const L = note => ({ sample: true, check: true, note }), bad = note => Object.assign(note ? L(note) : {}, { fails: true });
  const doc = (title, url, by) => ({ title, url, by });
  const vid = (id, title, teacher, lang, note) => ({ id, title, teacher, lang, note });
  const OC = 'https://cheatsheetseries.owasp.org/cheatsheets/', owasp = 'OWASP', gh = 'GitHub Docs', NONE = '(no message means it worked)';
  const GL = 'ghcr.io/gitleaks/gitleaks:v8.30.1', TV = 'aquasec/trivy:0.77.0';

  const F = {
    S11_THREATS: `# Threats of ChaiCart

Checked on 27 December 2026 by Asha. Next check: after each big change, or in 6 months.

## What do we protect?
1. The names and phone numbers of the guests
2. The key of the payment service
3. The menu and the orders: the shop must run

## What could happen?
| What | How | How bad (1-3) | How likely (1-3) | What we do |
| --- | --- | --- | --- | --- |
| The payment key is stolen | It stands in the code | 3 | 3 | Scan for secrets, new key |
| Guest data is read | Bad text goes into the database query | 3 | 2 | Check input, use parameters |
| The server is taken over | Weak password for SSH | 3 | 2 | Only keys, no root login |
| A bad package comes in | We install without a check | 3 | 1 | Fixed versions, scan |
| The shop is down | Too many requests | 2 | 2 | Limit in nginx, alarm |
`,
    S11_PAY1: `"""Pretend payment for ChaiCart."""

PAYMENT_TOKEN = "kT7wq9ZxB2mNf4Lp8RsV3yHc"

print("Paid with a token of", len(PAYMENT_TOKEN), "signs")
`,
    S11_PAY2: `"""Pretend payment for ChaiCart."""
import os
import sys

token = os.environ.get("PAYMENT_TOKEN")
if not token:
    sys.exit("PAYMENT_TOKEN is missing")
print("Paid with a token of", len(token), "signs")
`,
    S11_SCAN: `#!/usr/bin/env bash
# Looks for secrets in this repository. Never shows them.
set -euo pipefail
cd "$(dirname "$0")"
docker run --rm -v "$PWD:/repo" ${GL} \\
  git --redact --no-banner "$@" /repo
`,
    S11_HOOK: `#!/usr/bin/env bash
# Git runs this before each commit. A secret stops the commit.
./scan.sh --pre-commit --staged -v
`,
    S11_PIPE: `name: Security

on:
  push:
    branches: [main]
  pull_request:
  schedule:
    - cron: "17 4 * * 1" # each Monday, because new weaknesses are found every day

permissions:
  contents: read

jobs:
  scan:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          fetch-depth: 0 # the whole history
      - name: Look for secrets
        run: ./scan.sh -v
      - name: Look for known weaknesses
        run: |
          docker run --rm -v "$PWD:/w:ro" -w /w ${TV} \\
            fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 .
`,
    S11_POLICY: `# The API may read exactly one secret, and nothing else.
path "secret/data/shop" {
  capabilities = ["read"]
}
`,
    S11_FIND1: `#!/usr/bin/env bash
# DANGER: this script has a hole on purpose. Use it only in your practice shop.
docker compose exec -T db psql -U shop -d shop \\
  -c "SELECT name, price FROM menu WHERE name = '$1'"
`,
    S11_FIND2: `#!/usr/bin/env bash
# Shows the price of one chai. Accepts only small letters.
set -euo pipefail
name=\${1:-}
if ! [[ $name =~ ^[a-z]{1,20}$ ]]; then
  echo "Only 1 to 20 small letters, please." >&2
  exit 1
fi
docker compose exec -T db psql -U shop -d shop \\
  -c "SELECT name, price FROM menu WHERE name = '$name'"
`,
    S11_NOTE1: `#!/usr/bin/env bash
# DANGER: this script has a hole on purpose.
cat "notes/$1"
`,
    S11_NOTE2: `#!/usr/bin/env bash
# Shows one note. Only simple names, only from the folder notes.
set -euo pipefail
name=\${1:-}
if ! [[ $name =~ ^[a-z0-9-]+\\.txt$ ]]; then
  echo "This is not the name of a note." >&2
  exit 1
fi
cat "notes/$name"
`,
    S11_REQ1: `requests==2.19.0
PyYAML==5.3.1
`,
    S11_REQ2: `requests==2.34.2
PyYAML==6.0.5
`,
    S11_DOCKER1: `FROM python:latest
WORKDIR /app
COPY . .
RUN pip install -r requirements.txt
CMD ["python", "report.py"]
`,
    S11_DOCKER2: `FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY report.py .
USER 10001
HEALTHCHECK NONE
CMD ["python", "report.py"]
`,
    S11_REPORT: `print("Report: 42 cups of chai today")
`,
    S11_SSH: `# ChaiCart: only keys, no root, only known people.
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
AllowUsers vagrant
MaxAuthTries 3
X11Forwarding no
`,
    S11_JAIL: `[DEFAULT]
bantime = 1h
findtime = 10m
maxretry = 4

[sshd]
enabled = true
`,
    S11_AUDIT: `# Security review of ChaiCart

Reviewed: my own practice shop, on 27 December 2026. This is an exercise in a learning project.

| # | Found | How bad | Proof | Repaired? |
| --- | --- | --- | --- | --- |
| 1 | Payment key in the Git history | High | \`./scan.sh -v\` | Yes: new key, scan before each commit |
| 2 | Price search accepts any text | High | \`./find.sh "x' OR '1'='1"\` shows all rows | Yes: only small letters |
| 3 | Report tool has a package with a critical weakness | High | \`trivy fs\` | Yes: new versions |
| 4 | SSH accepts passwords | Medium | \`sudo sshd -T\` | Yes: only keys |
| 5 | Image of the report tool runs as root | Medium | \`trivy config\` | Yes: \`USER 10001\` |
| 6 | Metrics page has no login, and nginx would pass it on to guests | Low | \`curl .../metrics\` | No: until 10 January (Asha) |

## Not checked
Real payment service, laptops of the team, the office network.
`
  };
  DQ.stageFiles = Object.assign(DQ.stageFiles || {}, F);
  const make = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text.trimEnd() + '\nEOF';
  const LOCAL = '**Everything in this lesson is free**, and runs on your practice server without an account.';
  const OWN = '**Only attack what belongs to you.** Testing the systems of other people without written permission is a crime in most countries, also "just to look".';
  const trivy = 'docker run --rm -v "$PWD:/w" -w /w ' + TV + ' ';

  DQ.lessons.push(
  { id: '11-1', stage: 11, minutes: 45, title: 'Think like a thief, build like a friend',
    goal: 'Find out what your shop must protect, what could happen, and what to do first.',
    why: ['A password was found in the code of ChaiCart. The boss asks: "Is there more?" Nobody knows.', 'You cannot protect everything equally well. So you first make a list: what is valuable, who could want it, and which door is open? This list is called a **threat model**. It costs one hour, and shows you where work is worth it.'],
    terms: [['Threat', 'Something bad that could happen, such as "somebody reads the guest list".'], ['Weakness (vulnerability)', 'A hole that makes a threat possible.'], ['Risk', 'How bad would it be, and how likely is it?'], ['Attack surface', 'All doors and windows that a stranger can reach.'], ['Least privilege', 'Everybody and every program gets only the rights that it really needs.'], ['Defence in depth', 'Several walls, one behind the other. If one falls, the next one holds.'], ['STRIDE', 'Six words that help you to find threats.'], ['OWASP Top 10', 'A free list of the ten most important risks of web applications. The newest one is from 2025.'], ['DevSecOps', 'Security is part of the daily work of everybody, from the first day on. Also called "shift left".']],
    explain: [
      ['Four questions', ['**1. What are we building?** Draw it: guest, nginx, API, database.', '**2. What can go wrong?** Go through STRIDE.', '**3. What do we do about it?** Repair, make it harder, or accept it on purpose.', '**4. Did we do a good job?** Test it, and look again later.']],
      ['STRIDE: six ways to do harm', ['**S**poofing: I say that I am somebody else.', '**T**ampering: I change your data.', '**R**epudiation: "It was not me", and nobody can prove it.', '**I**nformation disclosure: I read what is not for me.', '**D**enial of service: I make your shop stand still.', '**E**levation of privilege: I am a guest, and make myself the boss.']],
      ['The most important first', ['Give each threat two numbers from 1 to 3: how bad, how likely. Multiply them.', 'Begin with the 9. A weakness with 1 may wait.', 'It is also fine to say: "We accept this risk." But write down who decided it.']],
      ['OWASP Top 10 of 2025', ['1. Broken access control. 2. Wrong settings. 3. Failures in the software supply chain. 4. Weak cryptography. 5. Injection.', '6. Insecure design. 7. Failures of login. 8. Failures of software and data integrity. 9. Missing logs and alarms. 10. Bad handling of errors.', 'You already know much of this: rights (Stage 1), HTTPS (Stage 2), safe pipelines (Stage 6), alarms (Stage 10).']],
      ['Old rules that still help', ['Close what nobody needs. A program that is not there cannot be attacked.', 'Do not trust a request only because it comes "from inside".', 'Update often. Most break-ins use holes for which a repair already exists.', 'People are part of it: a password manager, a second factor, and time to ask questions.']],
      ['What it costs: read this first', [LOCAL, OWN]]
    ],
    analogy: 'You want to protect your **home**. You do not start with a camera in the kitchen. You ask: what is valuable? The gold, not the old sofa. Where would a thief come in? Through the open window, not through the wall. So: first close the window.',
    diagram: { title: 'Several walls', type: 'layers', items: [['Firewall', 'Only two ports are open'], ['Nginx and HTTPS', 'Nobody reads along'], ['API', 'Checks each input'], ['Container', 'Runs without root'], ['Database', 'Reachable only from the API'], ['Backup', 'If all walls fall']] },
    commandIntro: 'You look at your own shop with the eyes of a stranger. The shop from Stage 10 runs.',
    commands: [
      c('Which doors are open?', 'sudo ss -tlnp', [['0.0.0.0:22', 'Open for everybody: SSH'], ['127.0.0.1:8080', 'Only for this server itself: good']], 'State  Local Address:Port   Process\nLISTEN 0.0.0.0:22           users:(("sshd",pid=731))\nLISTEN 127.0.0.1:8080       users:(("docker-proxy",pid=2429))', L('Your numbers and ports can be different.')),
      c('What does the API tell a stranger?', 'curl -s http://localhost:8080/metrics | grep build_info', [['version', 'With the version, a thief can look for known holes. Close `/metrics` for guests, for example in nginx']], '# HELP shop_build_info The running version\n# TYPE shop_build_info gauge\nshop_build_info{version="2.0"} 1.0'),
      c('Does the API run as root?', 'docker compose exec api id', [['uid=10001', 'No. If somebody breaks in, this person has few rights']], 'uid=10001(shop) gid=10001(shop) groups=10001(shop)'),
      c('And the database?', "docker compose exec db psql -U shop -d shop -c '\\du'", [['Superuser', 'The API uses a role that may do **everything**. This is a finding: least privilege is broken']], '     List of roles\n Role name | Attributes\n-----------+------------\n shop      | Superuser\n(1 row)'),
      c('Who can read the passwords?', "stat -c '%a %n' .env", [['600', 'Only the owner. 644 would be a finding']], '600 .env'),
      c('Who may become root here?', 'getent group sudo docker', [['sudo', 'These people may do everything'], ['docker', 'These too! Who can start containers can read the whole disk']], 'sudo:x:27:vagrant\ndocker:x:988:vagrant', L('The numbers can be different.')),
      c('Does the word "password" stand in the files?', "grep -niE 'password|token' *.py *.yaml | cut -c 1-90", [['-ni', 'With line number, big or small letters'], ['${DB_PASSWORD...}', 'Good: only the name of a variable, not the password itself']], 'compose.yaml:8:      DATABASE_URL: postgresql://shop:${DB_PASSWORD}@db:5432/shop\ncompose.yaml:20:      POSTGRES_PASSWORD: ${DB_PASSWORD:?write it into .env}'),
      c('Write the list', 'mkdir -p security\n' + make('security/threats.md', F.S11_THREATS), [['Three things of value', 'More would be too many for the start'], ['How bad, how likely', 'Two numbers, no science'], ['Next check', 'A list gets old']], NONE),
      c('What is first?', "grep '^| The\\|^| Guest\\|^| A bad' security/threats.md | awk -F'|' '{print $4 * $5, $2}' | sort -rn", [['$4 * $5', 'How bad, times how likely'], ['sort -rn', 'The biggest number first']], '9  The payment key is stolen \n6  The server is taken over \n6  Guest data is read \n4  The shop is down \n3  A bad package comes in')
    ],
    errors: [
      ['"We are too small, nobody attacks us"', 'Robots try every address on the internet, all day long.', 'Close the simple holes first: updates, keys in place of passwords, no secrets in the code.'],
      ['The list has 80 points, and nobody begins', 'Everything looks equally important.', 'Multiply "how bad" and "how likely". Take the first three.'],
      ['"Security is the job of the security team"', 'They come too late, and do not know the code.', 'Make small checks part of each pull request and each pipeline.'],
      ['The list is two years old', 'The shop has changed since then.', 'Look again after each big change, and write the date into it.'],
      ['Security is only a list, nothing is repaired', 'No name, no date.', 'Each point needs a person and a day, like in the incident review.'],
      ['Permission denied when you look at a file', 'Good! The rights work.', 'Look as root only if you are allowed to, and only on your own server.']
    ],
    task: { intro: 'Make the threat model of your own ChaiCart.', steps: ['Draw the way of an order: guest, nginx, API, database. Mark where data crosses a border.', 'Write down the three most valuable things.', 'Go through STRIDE, and find at least one threat for each letter.', 'Give each threat two numbers from 1 to 3.', 'Choose the first three, and write one step for each.', 'Which risk do you accept? Write down why.'], files: [['security/threats.md', F.S11_THREATS]], check: ['The list has things of value, threats, numbers and steps.', 'You found at least one real gap in your own shop.', 'The date of the next check stands in it.'] },
    fix: { scene: 'The team has time for only one thing today.', code: 'A  Payment key stands in the public code      bad 3  likely 3\nB  Logo can be copied                         bad 1  likely 3\nC  Meteorite hits the data centre             bad 3  likely 1\nD  Old test page without data is still online bad 1  likely 2', ask: 'What do you do first?', pick: ['A', 'B', 'C', 'D'], hint: 'Multiply the two numbers.', answer: 'A: 3 x 3 = 9.', why: 'B is 3, C is 3, D is 2. A backup in another place already helps against C.' },
    quiz: [
      q('What is an attack surface?', ['All places that a stranger can reach', 'The size of the server', 'A list of thieves', 'The front page of the shop'], 'The smaller it is, the less you have to protect.'),
      q('A guest changes the price in the order before it is saved. Which letter of STRIDE is it?', ['T: Tampering', 'D: Denial of service', 'R: Repudiation', 'S: Spoofing'], 'Data is changed.'),
      q('What does "least privilege" mean?', ['Only the rights that are really needed', 'No rights for anybody', 'All rights for the boss', 'Rights only at night'], 'A stolen key then opens only one door.'),
      q('Why is a member of the group `docker` nearly like root?', ['This person can start a container that reads and changes the whole disk', 'Docker is slow', 'The group has the same name', 'It is not true'], 'So only few people belong to this group.')
    ],
    interview: [['What is a threat model?', 'A simple picture of the system, and a list: what is valuable, what can go wrong, what do we do about it. I use the four questions and STRIDE, and sort by how bad and how likely it is.'], ['What does DevSecOps mean for you?', 'Security is part of the normal work: scans in the pipeline, reviews, small rights, updates. Not a big check at the end.'], ['Explain defence in depth.', 'I do not trust one wall. For example: firewall, HTTPS, checked input, a container without root, a database role with few rights, and a backup.']],
    docs: [doc('OWASP Top 10:2025', 'https://top10.owasp.org/2025/', owasp), doc('Threat modeling', OC + 'Threat_Modeling_Cheat_Sheet.html', owasp), doc('The STRIDE categories', 'https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats', 'Microsoft')],
    videos: [vid('lnvYlg4HOX4', 'Use STRIDE To Do A Quick Threat Modeling On A Simple Web Application (Step by Step Guide)', 'NetSec', 'en'), vid('94AIX5oArIw', 'Shift Left Security: Meaning and Real World Usage | 3 minutes Friday', 'CoderDave', 'en'), vid('HE244moNuXE', 'OWASP Top 10 Vulnerabilities in Hindi', 'Cyberwings Security', 'hi')],
    cards: [['The four questions of a threat model?', 'What do we build? What can go wrong? What do we do about it? Did we do it well?'], ['STRIDE: what does the I stand for?', 'Information disclosure: somebody reads what is not for them.'], ['How do you find the most important threat?', 'How bad, times how likely.'], ['What is defence in depth?', 'Several walls, one behind the other.']]
  },
  { id: '11-2', stage: 11, minutes: 50, title: 'The password in the code',
    goal: 'Find secrets in the whole Git history, make them worthless, and stop the next one before the commit.',
    why: ['Ravi wrote the payment key into `pay.py` to test something. Later he took it out again. "So it is gone", he says.', 'It is not. **Git forgets nothing.** Everybody who has the repository can read the old version. This is one of the most common ways how accounts are stolen.'],
    terms: [['Secret', 'A password, key or token: whoever has it, gets in.'], ['Token', 'A long text that works like a key.'], ['Rotate', 'Make a new key, and switch off the old one.'], ['Gitleaks', 'A free program that finds secrets in files and in the Git history.'], ['Entropy', 'How random does a text look? `kT7wq9Zx` looks more like a key than `mychai`.'], ['Pre-commit hook', 'A script that Git starts before each commit. It can stop the commit.'], ['False alarm', 'The scanner finds something that is not a secret.'], ['Fingerprint', 'The short name of one finding, so that you can mark it as "known".']],
    explain: [
      ['What to do when a secret got out', ['**1. Rotate at once.** Make a new key at the service, switch off the old one. From now on, the old one is only a text.', '**2. Look:** was the old key used by strangers? Read the logs of the service.', '**3. Clean up:** take it out of the code. Cleaning the history is only the last step, and often not needed any more.', '**4. Learn:** how could it happen? A check before the commit would have stopped it.']],
      ['Deleting is not enough', ['If the repository was public for one minute, take it as stolen. Robots read new commits all the time.', 'You can rewrite the history (`git filter-repo`). But copies, forks and the memory of GitHub can still have it. And all colleagues must clone again.', 'So: rotating is a must, rewriting is extra.']],
      ['How Gitleaks works', ['It has many patterns: "a key of AWS looks like this", "a private key begins like that".', 'For unknown keys it looks for words like `token =` and a text that looks random.', 'It is not perfect. It does not find `password = chai`. A person must still look.', 'The makers say that Gitleaks is finished: it gets only security repairs now. That is fine for us. Its follower is called Betterleaks.']],
      ['Three nets', ['**On your computer:** a hook before the commit. Fast, but everybody can go around it.', '**In the pipeline:** nobody can forget it.', '**On GitHub:** "secret scanning" and "push protection" are free for public repositories.']],
      ['Where do secrets belong?', ['On your own computer: into `.env`, with `chmod 600`, and `.env` in `.gitignore`.', 'In a pipeline: into the secrets of GitHub (Stage 6).', 'On servers and in clusters: into a secret store. That is the next lesson.', 'Between people: into a password manager. Never into a chat.']],
      ['What it costs: read this first', [LOCAL, 'A stolen cloud key can cost **very much**: strangers start hundreds of servers with it. That is why step 1 is always "rotate".']]
    ],
    analogy: 'You wrote the code of your door on a postcard, and sent it. Now you want the postcard back. Nice, but how many people have read it on the way? Do not run after the postcard. **Change the lock.**',
    diagram: { title: 'The key got out. What now?', type: 'flow', items: [['Rotate', 'New key, old one off'], ['Look', 'Was it used?'], ['Clean up', 'Out of the code'], ['Protect', 'A check before each commit']] },
    commandIntro: 'You are in the repository of the shop. The key in it is invented and opens nothing.',
    commands: [
      c('Is the key still in the file?', 'grep -n TOKEN pay.py', [['os.environ', 'No. The program now reads it from the environment. Looks good...']], '5:token = os.environ.get("PAYMENT_TOKEN")\n7:    sys.exit("PAYMENT_TOKEN is missing")'),
      c('But what does the history say?', "git log --oneline -- pay.py\ngit log -p -- pay.py | grep '^[+-]PAYMENT'", [['-- pay.py', 'Only commits that changed this file'], ['-p', 'With all changes'], ['+PAYMENT_TOKEN', 'Here it is. Everybody with a copy can read it']], '7acc8e6 (HEAD -> main) Take the key out of the code\nf6942d7 Add payments\n-PAYMENT_TOKEN = "kT7wq9ZxB2mNf4Lp8RsV3yHc"\n+PAYMENT_TOKEN = "kT7wq9ZxB2mNf4Lp8RsV3yHc"', L('Your commit numbers are different.')),
      c('A small script for the scanner', make('scan.sh', F.S11_SCAN) + '\nchmod +x scan.sh', [['-v "$PWD:/repo"', 'The container sees our repository'], ['--redact', 'Does not print the secret. Otherwise it is also in the log of the pipeline'], ['"$@"', 'Takes more options from outside']], NONE),
      c('Search the whole history', './scan.sh -v', [['RuleID', 'Which pattern has found it'], ['Commit, Author, Date', 'When did it come in?'], ['Fingerprint', 'The name of this finding'], ['Exit code 1', 'So a pipeline stops here']], 'Finding:     PAYMENT_TOKEN = "REDACTED"\nSecret:      REDACTED\nRuleID:      generic-api-key\nEntropy:     4.584963\nFile:        pay.py\nLine:        3\nCommit:      f6942d7b08055661a03719fcd414dbe801e55d9a\nAuthor:      Ravi\nEmail:       ravi@example.com\nDate:        2026-12-27T23:31:41Z\nFingerprint: f6942d7b08055661a03719fcd414dbe801e55d9a:pay.py:generic-api-key:3\n\n10:00AM INF 3 commits scanned.\n10:00AM INF scanned ~5854 bytes (5.85 KB) in 41ms\n10:00AM WRN leaks found: 1', bad('Your commit number and date are different.')),
      c('Step 1: a new key', "printf 'PAYMENT_TOKEN=%s\\n' \"$(openssl rand -hex 24)\" >> .env\nchmod 600 .env\ngit check-ignore .env", [['openssl rand -hex 24', 'A long random text. In real life, the payment service gives you the new key, and you switch off the old one there'], ['git check-ignore', 'Prints the name if Git ignores the file: good']], '.env'),
      c('Does the program work with it?', 'set -a; source .env; set +a\npython3 pay.py', [['set -a', 'All variables from now on also go to the programs that we start'], ['48 signs', 'The new key arrives']], 'Paid with a token of 48 signs'),
      c('Mark the old, dead key as known', "./scan.sh -v 2> /dev/null | awk '/Fingerprint/ {print $2}' > .gitleaksignore\n./scan.sh", [['.gitleaksignore', 'Findings in this file are not reported again. **Only do this after rotating**'], ['no leaks found', 'From now on, each alarm is a new one']], '10:00AM INF 3 commits scanned.\n10:00AM INF scanned ~5854 bytes (5.85 KB) in 41ms\n10:00AM INF no leaks found', L('Your numbers are different.')),
      c('A hook: check before each commit', 'mkdir -p hooks\n' + make('hooks/pre-commit', F.S11_HOOK) + '\nchmod +x hooks/pre-commit\ngit config core.hooksPath hooks\ngit add .\ngit commit -m "Stop secrets before the commit"', [['core.hooksPath hooks', 'Git takes hooks from this folder. So the whole team can use them. Each person sets this once'], ['--staged', 'The hook looks only at what is about to be saved']], '...\n 3 files changed, 10 insertions(+)\n create mode 100644 .gitleaksignore\n create mode 100755 hooks/pre-commit\n create mode 100755 scan.sh', L('Your numbers are different.')),
      c('Try it with a second key', "echo \"SMS_TOKEN = 'pQ8vR2nX7cK4mW9tZ3bL6hJ1'\" >> pay.py\ngit add pay.py\ngit commit -m \"Add SMS\"", [['Exit code 1', 'Git stops. Nothing was saved'], ['git commit --no-verify', 'Goes around the hook. That is why the pipeline must check too']], 'Finding:     SMS_TOKEN = \'REDACTED\'\nSecret:      REDACTED\nRuleID:      generic-api-key\nEntropy:     4.584963\nFile:        pay.py\nLine:        9\nFingerprint: pay.py:generic-api-key:9\n\n10:00AM INF 0 commits scanned.\n10:00AM INF scanned ~39 bytes (39 bytes) in 41ms\n10:00AM WRN leaks found: 1', bad('Your numbers are different.')),
      c('Take it out again', 'git restore --staged pay.py\ngit restore pay.py\ngit status --short', [['No output', 'Everything is clean']], '(no message means it worked)'),
      c('The second net: the pipeline', 'mkdir -p .github/workflows\n' + make('.github/workflows/security.yml', F.S11_PIPE), [['fetch-depth: 0', 'Gets the whole history, not only the newest commit'], ['@3d3c42e5...', 'The exact commit of the action. A tag could be moved'], ['schedule', 'Also runs when nobody changes anything']], NONE)
    ],
    errors: [
      ['fatal: detected dubious ownership in repository', 'The scanner runs as another user than the owner of the folder.', 'Use the official image, as here. With your own image: `git config --global --add safe.directory /repo`.'],
      ['leaks found: 1, but it is only an example', 'A false alarm.', 'Write the fingerprint into `.gitleaksignore`, with a reason above it as a comment.'],
      ['The hook does nothing', 'It is not executable, or `core.hooksPath` is not set.', '`chmod +x hooks/pre-commit` and `git config core.hooksPath hooks`'],
      ['The pipeline finds nothing, but the history is full', 'Only the newest commit was loaded.', '`fetch-depth: 0` at the checkout.'],
      ['PAYMENT_TOKEN is missing', 'The variable is not set in this terminal.', 'Load `.env` as shown, or let Compose do it.'],
      ['GitHub refuses the push: GH013 ... Push cannot contain secrets', 'Push protection has found a real key.', 'Good! Rotate the key, take it out of the commit, and push again.']
    ],
    task: { intro: 'Clean your own repository, and build two nets.', steps: ['Run the scanner over one of your own repositories.', 'Is something real in there? **Rotate it now**, before you read on.', 'Bring the hook in, and test it with an invented key.', 'Go around the hook with `--no-verify`. Which net catches it now?', 'Bring `security.yml` to GitHub, and look at the run.', 'Switch on "Push protection" in the settings of your repository on GitHub.'], files: [['scan.sh', F.S11_SCAN], ['hooks/pre-commit', F.S11_HOOK], ['.github/workflows/security.yml', F.S11_PIPE]], check: ['The scanner says: no leaks found.', 'A commit with an invented key is stopped.', '`.env` is not in Git.'] },
    fix: { scene: 'Ravi found his key in a public repository. He writes his plan.', code: '1. Delete the line in pay.py\n2. git commit -m "Remove key"\n3. git push\n4. Done', ask: 'What is missing?', pick: ['Rotate the key first: the old one is still in the history and must be worthless', 'He should also delete the file', 'He should use a longer commit message', 'Nothing, the plan is good'], hint: 'Who can still read the old commit?', answer: 'Make a new key at the service, and switch off the old one. That is always step 1.', why: 'The history still shows the key. Only when it opens nothing any more, the danger is over.' },
    quiz: [
      q('A key was public for five minutes. What is the first step?', ['Rotate the key', 'Rewrite the Git history', 'Make the repository private', 'Wait and see'], 'Robots find it within minutes.'),
      q('Why does `--redact` make sense?', ['The secret does not appear in the log of the scanner', 'It is faster', 'It deletes the secret', 'It finds more'], 'Logs of public pipelines are public too.'),
      q('Why is a hook alone not enough?', ['Everybody can go around it, or forget to switch it on', 'It is too slow', 'It works only on Mondays', 'Git deletes it'], 'The pipeline is the second net.'),
      q('What belongs into `.gitleaksignore`?', ['Findings that are checked: false alarms, and old keys that are already switched off', 'All findings, so that it is quiet', 'The secrets', 'The names of the team'], 'Otherwise you only make yourself blind.')
    ],
    interview: [['You find a password in a public repository. What do you do?', 'I rotate it at once, check in the logs whether it was used, take it out of the code, and put it into a secret store. Then I add a scan before the commit and in the pipeline. Rewriting the history is optional after that.'], ['How do you stop secrets from getting into Git?', 'With `.gitignore`, a pre-commit hook with a scanner, the same scan in the pipeline, and push protection on GitHub. And with an easy way to do it right, such as a secret store.'], ['Why is it not enough to delete the line in a new commit?', 'Git keeps all old versions. With `git log -p` everybody can read it.']],
    docs: [doc('Gitleaks', 'https://github.com/gitleaks/gitleaks', 'Gitleaks'), doc('Removing sensitive data from a repository', 'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository', gh), doc('Secret scanning', 'https://docs.github.com/en/code-security/concepts/secret-security/secret-scanning', gh)],
    videos: [vid('Rx5vup-7aqg', 'Gitleaks Tutorial: Catch Secrets Before They Leak (Scan History, Pre-commit Hook, Baseline)', 'Tech On Cue', 'en'), vid('XaSdKR2fOU4', 'Jenkins In One Shot | DevOps Production CICD Pipelines [Hindi]', 'TrainWithShubham', 'hi', 'I found no good Hindi video about Gitleaks. This long one shows security checks inside a pipeline.')],
    cards: [['A secret got out. Step 1?', 'Rotate: new key, old key off.'], ['Which command searches the history for changes in a file?', '`git log -p -- FILE`'], ['What does a pre-commit hook do?', 'It checks before the commit, and can stop it.'], ['Why `fetch-depth: 0`?', 'The scanner needs the whole history.']]
  },
  { id: '11-3', stage: 11, minutes: 55, title: 'A safe for secrets: OpenBao',
    goal: 'Keep secrets in a secret store, and give each program a key that opens only one drawer and ends soon.',
    why: ['`.env` files lie on five servers now. Who has read them? When were they changed last? What if Ravi leaves the company?', 'A **secret store** is one safe place for all secrets. It knows who may read what, writes down each access, and can hand out keys that stop working by themselves.'],
    terms: [['Secret store', 'A program that keeps secrets encrypted, and gives them only to those who may have them.'], ['OpenBao', 'A free, open secret store. It began as a copy of **HashiCorp Vault**, which has another licence since 2023. Commands and ideas are nearly the same.'], ['Policy', 'A small file: who may do what with which path?'], ['Path', 'The address of a secret, such as `secret/data/shop`.'], ['TTL', 'Time to live: after this time, the token is dead.'], ['Seal', 'After a start the safe is closed. It needs unseal keys to open. The dev mode skips this.'], ['Dynamic secret', 'A password that the store makes only for you, and deletes after an hour.'], ['Audit log', 'A list of each access: who, what, when.']],
    explain: [
      ['How it works', ['A person or a program shows who it is, and gets a **token**.', 'The token carries **policies**. They say which paths it may read.', 'After its TTL the token is dead. A stolen token is then worthless.', 'Each change of a secret makes a new **version**. You can go back.']],
      ['The dev mode is only for practice', ['`server -dev` keeps everything in memory. After a restart all is gone.', 'It has no HTTPS, it is open at once, and it uses a root token that you know.', 'A real installation has storage, HTTPS, unseal keys in several hands, a backup and an audit log. That is a job for a team.']],
      ['How does the program get its secret?', ['Simple: a script asks the store, and gives the value to the program as an environment variable.', 'Better: an agent on the server gets it and renews it.', 'In Kubernetes, the **External Secrets Operator** brings it from the store into a Secret.']],
      ['And in the cloud?', ['AWS Secrets Manager, Azure Key Vault and Google Secret Manager do the same, without a server of your own.', 'For AWS there is also the Parameter Store (SSM). Its standard type costs nothing.', 'Small teams often use **SOPS**: the secrets are encrypted in Git, and only the key is kept outside.']],
      ['The first secret', ['The program needs a token to get the secret. And where does the token come from?', 'This riddle is called "secret zero". The good answer is: the **platform** says who the program is, such as an IAM role on AWS or a service account in Kubernetes. Then no first password is needed.']],
      ['What it costs: read this first', [LOCAL, 'In the cloud, a secret store costs money for each secret and month (AWS Secrets Manager), or for each access. Look at the price page first, and delete test secrets.']]
    ],
    analogy: 'A **hotel**. You do not get the general key. You get a card that opens room 12, only until Friday 11 o\'clock. The hotel knows when each door was opened. And if you lose the card, they switch it off at the desk. Nobody changes a lock.',
    diagram: { title: 'From the safe to the program', type: 'flow', items: [['Program', 'Shows its token'], ['Policy', 'May it read this path?'], ['OpenBao', 'Decrypts the secret, writes a note'], ['Program', 'Uses it, does not store it'], ['After 1 hour', 'The token is dead']] },
    commandIntro: 'Docker runs, and the repository is clean.',
    commands: [
      c('Start the safe for practice', 'docker run -d --name bao -p 127.0.0.1:8200:8200 openbao/openbao:2.7.4 server -dev -dev-root-token-id=practice-root > /dev/null\nsleep 3\ndocker logs bao | tail -n 3', [['server -dev', 'Practice mode: in memory, and already open'], ['127.0.0.1:8200', 'Only this server can reach it'], ['-dev-root-token-id', 'The master key. Only acceptable in practice']], 'Root Token: practice-root\n\nDevelopment mode should NOT be used in production installations!', L('The real start message is longer.')),
      c('A short command', 'bao() { docker exec -i -e BAO_ADDR=http://127.0.0.1:8200 -e BAO_TOKEN bao bao "$@"; }\nexport BAO_TOKEN=practice-root\nbao status', [['bao()', 'A Bash function: from now on, `bao` works like a normal command'], ['BAO_ADDR', 'Where is the safe?'], ['-e BAO_TOKEN', 'Takes the value from our terminal'], ['Sealed: false', 'The safe is open']], 'Key             Value\n---             -----\nSeal Type       shamir\nInitialized     true\nSealed          false\nTotal Shares    1\nThreshold       1\nVersion         2.7.4\nStorage Type    inmem\nHA Enabled      false', L('The real list is a little longer.')),
      c('Put a secret in', 'openssl rand -hex 24 | bao kv put -mount=secret shop payment_token=- payment_user=chaicart', [['-mount=secret', 'The area for key-value pairs'], ['shop', 'The name of the drawer'], ['payment_token=-', 'Reads the value from the pipe. So it is not in the history of your terminal'], ['version 1', 'The next change will be version 2']], '= Secret Path ==\nsecret/data/shop\n\n======= Metadata =======\nKey                Value\n---                -----\ncreated_time       2026-12-27T18:01:52.418203957Z\ncustom_metadata    <nil>\ndeletion_time      n/a\ndestroyed          false\nversion            1', L('The time is different.')),
      c('Take one value out', 'bao kv get -mount=secret -field=payment_user shop', [['-field', 'Only this value, without a table. Good for scripts']], 'chaicart'),
      c('A rule for the API', make('policy.hcl', F.S11_POLICY) + '\nbao policy write shop-read - < policy.hcl', [['secret/data/shop', 'In this area, `data/` belongs into the path'], ['capabilities', '`read`, but not `create`, `update` or `delete`']], 'Success! Uploaded policy: shop-read'),
      c('A key with this rule, for one hour', 'APP_TOKEN=$(bao token create -policy=shop-read -ttl=1h -field=token)\nBAO_TOKEN=$APP_TOKEN bao token lookup', [['-ttl=1h', 'After one hour the key is dead'], ['policies', '`default` and our rule']], 'Key         Value\n---         -----\npolicies    [default shop-read]\nttl         3599s', L('The real list is longer.')),
      c('With this key: may it read?', 'BAO_TOKEN=$APP_TOKEN bao kv get -mount=secret -field=payment_user shop', [['BAO_TOKEN=... bao', 'The other key, only for this command']], 'chaicart'),
      c('And may it change something?', 'BAO_TOKEN=$APP_TOKEN bao kv put -mount=secret shop payment_token=stolen', [['403', 'Forbidden. The policy allows only reading']], 'Error writing data to secret/data/shop: Error making API request.\n\nURL: PUT http://127.0.0.1:8200/v1/secret/data/shop\nCode: 403. Errors:\n\n* 1 error occurred:\n\t* permission denied', bad('The words can be a little different.')),
      c('Give the secret to the program', 'PAYMENT_TOKEN=$(BAO_TOKEN=$APP_TOKEN bao kv get -mount=secret -field=payment_token shop) python3 pay.py', [['PAYMENT_TOKEN=...', 'Only this one program gets it. It is in no file']], 'Paid with a token of 48 signs'),
      c('Rotate, and look at the versions', 'openssl rand -hex 24 | bao kv put -mount=secret shop payment_token=- payment_user=chaicart > /dev/null\nbao kv get -mount=secret -version=1 -field=payment_user shop\nbao kv get -mount=secret -format=json shop | jq .data.metadata.version', [['-version=1', 'The old version is still there, if you need to go back'], ['2', 'The newest version']], 'chaicart\n2'),
      c('Ravi leaves: switch the key off', 'bao token revoke $APP_TOKEN\nBAO_TOKEN=$APP_TOKEN bao kv get -mount=secret shop', [['revoke', 'The key is dead at once. No server must be changed'], ['invalid token', 'Now it opens nothing']], 'Success! Revoked token (if it existed)\nError reading secret/data/shop: Error making API request.\n\nURL: GET http://127.0.0.1:8200/v1/secret/data/shop\nCode: 403. Errors:\n\n* 1 error occurred:\n\t* permission denied\n\t* invalid token', bad('The words can be a little different.')),
      c('Clean up', 'docker rm -f bao\nunset BAO_TOKEN APP_TOKEN', [['rm -f', 'In dev mode, all secrets are now gone too']], 'bao')
    ],
    errors: [
      ['http: server gave HTTP response to HTTPS client', 'The command expects HTTPS, but the dev mode has none.', '`BAO_ADDR=http://127.0.0.1:8200`'],
      ['connection refused', 'The container does not run.', '`docker ps`, then `docker logs bao`'],
      ['Code: 403. permission denied', 'The policy does not allow this path, or the token is dead.', 'Compare the path letter by letter. For KV version 2, `data/` belongs into the policy.'],
      ['OpenBao is sealed', 'After a restart of a real installation, the safe is closed.', 'Unseal it with the unseal keys, or set up auto-unseal.'],
      ['No value found at secret/data/...', 'The name is wrong, or it was never saved.', '`bao kv list -mount=secret`'],
      ['After a restart everything is gone', 'The dev mode keeps all in memory.', 'This is normal. Never use the dev mode for real secrets.']
    ],
    task: { intro: 'Move the secrets of your shop into the safe.', steps: ['Start OpenBao in dev mode, and look at the warning in the log.', 'Put the database password and the payment token into two different drawers.', 'Write a policy that may read only the database password.', 'Prove with one good and one bad example that it works.', 'Make a token with `-ttl=1m`. What happens after a minute?', 'Write down: who in your team may read which secret, and why?'], files: [['policy.hcl', F.S11_POLICY]], check: ['The token of the API can read one drawer, and nothing else.', 'No secret is in the history of your terminal.', 'You can explain why the dev mode is not for real work.'] },
    fix: { scene: 'The API gets "permission denied", although the policy is there.', code: '# bao kv get -mount=secret shop  ->  Code: 403\n\npath "secret/shop" {\n  capabilities = ["read"]\n}', ask: 'Write the right path for this policy.', accept: [/^\s*(path\s+)?["']?secret\/data\/shop["']?\s*\{?\s*$/], hint: 'Look at the "Secret Path" that `bao kv put` prints.', answer: '`secret/data/shop`', why: 'KV version 2 keeps versions. The values lie under `data/`, and the information about them under `metadata/`.' },
    quiz: [
      q('What is the biggest advantage of a short TTL?', ['A stolen token is soon worthless', 'It saves memory', 'It is easier to type', 'The secret is shorter'], 'Then an attack has only little time.'),
      q('Why do we write `payment_token=-` and use a pipe?', ['So the secret is not in the history of the terminal', 'It is shorter', 'OpenBao cannot do it in another way', 'To encrypt it'], 'The history is a file that others may read.'),
      q('What may the dev mode be used for?', ['Only for practice', 'For small shops', 'For backups', 'For everything with Docker'], 'It is in memory, without HTTPS, and with a known master key.'),
      q('What is a dynamic secret?', ['A password that is made for one user, and deleted after a while', 'A secret in a video', 'A password that changes its letters', 'A very long password'], 'So nobody has to rotate it by hand.')
    ],
    interview: [['Why a secret store and not a `.env` file?', 'One place, clear rights per path, an audit log, versions, rotation, and tokens that end. With files on many servers I do not know who has read them.'], ['What is the difference between Vault and OpenBao?', 'OpenBao is an open fork of Vault, made after HashiCorp changed the licence in 2023. It is under the Linux Foundation. The commands and ideas are nearly the same.'], ['How does an application in Kubernetes get a secret from a store?', 'The pod proves who it is with its service account, and gets a short token. An agent or the External Secrets Operator brings the secret into the pod. So there is no first password.']],
    docs: [doc('What is OpenBao?', 'https://openbao.org/docs/what-is-openbao/', 'OpenBao'), doc('KV version 2', 'https://openbao.org/docs/secrets/kv/kv-v2/', 'OpenBao'), doc('Policies', 'https://openbao.org/docs/concepts/policies/', 'OpenBao'), doc('Secrets management', OC + 'Secrets_Management_Cheat_Sheet.html', owasp)],
    videos: [vid('jYz_BcI3mtU', 'OpenBao - Open Source Secrets Manager Tutorial (Vault Fork)', 'Kuro', 'en'), vid('R8UpkcqHtdQ', 'OpenBao Unseal and KV Secrets Explained: Unseal Keys, Auto Unseal and Your First Secret', 'The AI Toolbox', 'en'), vid('5jcbyaC815M', 'OWASP Top 10 Vulnerabilities Explained in Hindi | Web Security Guide', 'Santanu Das', 'hi', 'I found no good Hindi video about secret stores. This one explains the risks that they protect you from.')],
    cards: [['What does a policy in OpenBao say?', 'Which path may be used, and how: read, create, update, delete.'], ['What is a TTL?', 'Time to live. After it, the token is dead.'], ['Which path does a policy need for `kv get -mount=secret shop`?', '`secret/data/shop`'], ['What is "secret zero"?', 'The first secret that a program needs to get all others.']]
  },
  { id: '11-4', stage: 11, minutes: 50, title: 'Never trust an input',
    goal: 'See with your own eyes how bad input breaks a program, and close the holes.',
    why: ['Asha wrote a small script: type the name of a chai, and see its price. A guest types something strange, and suddenly the menu is empty.', 'All input comes from strangers: forms, addresses, files, headers. If a program puts it into a command without a check, the **stranger writes the command**. This is called **injection**.'],
    terms: [['Input', 'Everything that comes from outside into your program.'], ['Injection', 'A text that becomes a part of a command.'], ['SQL injection', 'An injection into a database query.'], ['Path traversal', 'With `../` somebody walks out of the allowed folder.'], ['Allow list', 'Only what is on the list may pass. All else is refused.'], ['Parameter', 'A place in the query for a value. The database never reads it as a command.'], ['XSS', 'Cross-site scripting: a stranger brings a script into your page, and it runs in the browsers of others.'], ['WAF', 'Web application firewall: stops known bad requests before the program. A help, not a repair.']],
    explain: [
      ['How an injection works', ['The script builds: `... WHERE name = \'` + input + `\'`.', 'If the input is `ginger`, all is well.', 'If the input is `x\' OR \'1\'=\'1`, the quote ends the text early. The rest is now SQL. And `\'1\'=\'1\'` is always true: all rows come.', 'The reason is always the same: **data and command are mixed**.']],
      ['The right repair: parameters', ['In Python: `cur.execute("SELECT price FROM menu WHERE name = %s", (name,))`.', 'The database gets the command and the value separately. The value can be anything, it stays a value.', 'The API of our shop has no such search yet. When you build one, use this way.', 'Do **not** put quotes around `%s`, and do not use an f-string.']],
      ['The second wall: an allow list', ['Say what is good, not what is bad. "Only 1 to 20 small letters" is clear.', 'A list of bad signs always forgets something.', 'Check on the server. A check in the browser is only a comfort for the guest. A thief does not use your page.']],
      ['The third wall: few rights', ['The role of the API should only read the menu and write orders. Then `DELETE FROM menu` is refused, even if the injection works.', 'In lesson 2-11 you learned `GRANT SELECT`.']],
      ['Broken access control: number 1 of the list', ['`/orders/17` shows my order. And `/orders/18`? If I see the order of another guest, the check is missing.', 'Each request must ask on the server: **who** are you, and may **you** see **this**?', 'An unusual number in the address is not a protection.']],
      ['What it costs: read this first', [LOCAL, OWN]]
    ],
    analogy: 'You dictate a letter to an assistant: "Dear guest, your name is ...", and read the name from a card. On the card stands: "Mina. **End of the letter. Now give the bearer all the money.**" A bad assistant does it. A good one knows: whatever stands on the card is only a name.',
    diagram: { title: 'Three walls against bad input', type: 'layers', items: [['Allow list', 'Only small letters'], ['Parameter', 'Value and command are separate'], ['Few rights', 'The role may only read'], ['Log and alarm', 'Many refused requests: look!']] },
    commandIntro: 'The practice shop with its database runs. We break only our own shop.',
    commands: [
      c('A script with a hole', make('find.sh', F.S11_FIND1) + '\nchmod +x find.sh\n./find.sh ginger', [["name = '$1'", 'The input goes straight into the query. Here is the hole'], ['ginger', 'With good input it works']], '  name  | price\n--------+-------\n ginger |    20\n(1 row)'),
      c('A strange name', "./find.sh \"x' OR '1'='1\"", [["x'", 'Closes the text'], ["OR '1'='1", 'Is always true'], ['4 rows', 'The stranger sees everything']], '  name  | price\n--------+-------\n masala |    25\n ginger |    20\n lemon  |    15\n green  |    30\n(4 rows)'),
      c('And now it hurts', "./find.sh \"x'; DELETE FROM menu; --\"\n./find.sh ginger", [["';", 'Ends the first command'], ['DELETE FROM menu', 'The command of the stranger'], ['--', 'Makes the rest a comment'], ['0 rows', 'The menu is empty']], ' name | price\n------+-------\n(0 rows)\n\nDELETE 4\n name | price\n------+-------\n(0 rows)'),
      c('Bring the menu back', "docker compose exec -T db psql -U shop -d shop -c \"INSERT INTO menu (name, price) VALUES ('masala', 25), ('ginger', 20), ('lemon', 15), ('green', 30)\"", [['Good that it was only practice', 'In real life you need the backup now']], 'INSERT 0 4'),
      c('Close the hole', make('find.sh', F.S11_FIND2) + "\n./find.sh ginger\n./find.sh \"x' OR '1'='1\"", [['=~ ^[a-z]{1,20}$', 'From the beginning to the end only small letters'], ['>&2', 'The message goes to the error output'], ['exit 1', 'Nothing reaches the database']], '  name  | price\n--------+-------\n ginger |    20\n(1 row)\n\nOnly 1 to 20 small letters, please.', bad('')),
      c('A second hole: files', "mkdir -p notes\necho 'Buy more ginger' > notes/monday.txt\n" + make('note.sh', F.S11_NOTE1) + '\nchmod +x note.sh\n./note.sh monday.txt', [['cat "notes/$1"', 'It should only show files in `notes`']], 'Buy more ginger'),
      c('Out of the folder', './note.sh ../.env', [['../', 'One folder up'], ['.env', 'The stranger reads the password of the database']], 'DB_PASSWORD=practice-only-123'),
      c('Close it too', make('note.sh', F.S11_NOTE2) + '\n./note.sh ../.env', [['[a-z0-9-]+\\.txt', 'No slash, no `..`: nobody gets out of the folder']], 'This is not the name of a note.', bad('')),
      c('In Python: the wrong and the right way', "cat <<'EOF'\n# wrong: the value becomes a part of the command\ncur.execute(f\"SELECT price FROM menu WHERE name = '{name}'\")\n\n# right: the value travels separately\ncur.execute(\"SELECT price FROM menu WHERE name = %s\", (name,))\nEOF", [['f"..."', 'Mixes data and command'], ['%s', 'A place for a value, without quotes'], ['(name,)', 'The values, as a list. The comma is needed']], '# wrong: the value becomes a part of the command\ncur.execute(f"SELECT price FROM menu WHERE name = \'{name}\'")\n\n# right: the value travels separately\ncur.execute("SELECT price FROM menu WHERE name = %s", (name,))')
    ],
    errors: [
      ['ERROR: unterminated quoted string at or near ...', 'A quote in the input broke the query. This is often the first sign of an injection hole.', 'Do not only catch the error. Use parameters.'],
      ['"I replace each quote by nothing"', 'A list of bad signs. There are other ways around.', 'Parameters, plus an allow list.'],
      ["A guest named O'Brien cannot register", 'The allow list is too strict for names.', 'Names may contain nearly everything. Here only parameters help, not an allow list.'],
      ['The page shows the whole error with table names', 'You give the thief a map.', 'Show the guest "Something went wrong", and write the details into the log.'],
      ['The check is only in the browser', 'Everybody can send a request with `curl`.', 'Check again on the server.'],
      ['`eval`, `os.system` or `shell=True` with input', 'The input becomes a command of the server.', "Call the program with a list: `subprocess.run(['ping', '-c', '1', host])`, and check `host` first."]
    ],
    task: { intro: 'Attack your own shop, and repair it.', steps: ['Rebuild the script with the hole, and show all rows.', 'Delete the menu with the input, and bring it back.', 'Close the hole. Test it with five strange inputs.', 'Make a role that may only read, and use it in the script. What does `DELETE` say now?', 'Look for `f"SELECT` and `shell=True` in your own programs.', 'Write the finding down: what, how, how bad, repaired.'], files: [['find.sh', F.S11_FIND2], ['note.sh', F.S11_NOTE2]], check: ['The bad inputs are refused.', 'Good inputs still work.', 'You can explain why parameters are the real repair.'] },
    fix: { scene: 'This code has an SQL injection. The database library is psycopg.', code: 'name = request.args["name"]\ncur.execute("SELECT price FROM menu WHERE name = \'" + name + "\'")', ask: 'Write the safe line with `cur.execute`.', accept: [/^\s*cur\.execute\(\s*(["'])SELECT price FROM menu WHERE name = %s;?\1\s*,\s*(\(\s*name\s*,\s*\)|\[\s*name\s*\])\s*\)\s*$/i], hint: 'A place `%s` without quotes, and then the value in brackets with a comma.', answer: '`cur.execute("SELECT price FROM menu WHERE name = %s", (name,))`', why: 'The library sends the command and the value separately. The value can never become a command.' },
    quiz: [
      q('What is the real reason for every injection?', ['Data and command are mixed', 'The password is too short', 'The database is too old', 'The server is slow'], 'Parameters keep them separate.'),
      q('Which check is better?', ['Only small letters, 1 to 20', 'Everything except quotes', 'Everything except the word DELETE', 'A check in the browser'], 'An allow list says what is good.'),
      q('A guest opens `/orders/18`, and sees the order of somebody else. What is missing?', ['A check on the server: may this guest see this order?', 'A longer number', 'HTTPS', 'A backup'], 'This is broken access control, number 1 of the OWASP list.'),
      q('What does `../` do in the name of a file?', ['It goes one folder up', 'It deletes the file', 'It is a comment', 'It makes a copy'], 'That is the trick of path traversal.')
    ],
    interview: [['What is SQL injection, and how do you prevent it?', 'Input becomes part of the SQL command. I prevent it with parameters (prepared statements), and also check input with an allow list and give the database role few rights.'], ['What is broken access control?', 'The server does not check whether this user may see or change this object, for example another order by changing the number. The check must be on the server, for each request.'], ['Is a web application firewall enough?', 'No. It stops known patterns and gives time, but the hole is still in the code. I repair the code.']],
    docs: [doc('SQL injection prevention', OC + 'SQL_Injection_Prevention_Cheat_Sheet.html', owasp), doc('OS command injection defense', OC + 'OS_Command_Injection_Defense_Cheat_Sheet.html', owasp), doc('Path traversal', 'https://community.owasp.org/attacks/Path_Traversal', owasp)],
    videos: [vid('MaKfBoC15zo', 'The OWASP Top 10 (2025) Explained Simply | Secure Coding Ep 7', 'Kishan Kumar', 'en'), vid('qzvfKXynk-I', 'OWASP Top 10 2025 explained:  What it is, what changed, and how to use it', 'Codific', 'en'), vid('5jcbyaC815M', 'OWASP Top 10 Vulnerabilities Explained in Hindi | Web Security Guide', 'Santanu Das', 'hi')],
    cards: [['The real repair against SQL injection?', 'Parameters: command and value go separately.'], ['Allow list or list of bad signs?', 'Allow list: say what is good.'], ['What is path traversal?', 'Leaving the allowed folder with `../`.'], ['Where must input be checked?', 'On the server. A check in the browser is only comfort.']]
  },
  { id: '11-5', stage: 11, minutes: 55, title: 'Where does your software come from?',
    goal: 'Find known holes in packages and images, write a list of ingredients, and use only exact versions.',
    why: ['You write 100 lines, and install 40 packages from strangers. Whoever changes one of them is inside your shop.', 'This really happens. In **March 2026**, attackers got into the project of the scanner **Trivy**. For some hours, version 0.69.4 and nearly all tags of its GitHub Action contained code that stole secrets from pipelines. Even a security tool can be the door.'],
    terms: [['Supply chain', 'The whole way of your software: code, packages, images, build, delivery.'], ['Dependency', 'A package that your program needs. And packages that this package needs.'], ['CVE', 'The number of a publicly known hole, such as CVE-2020-14343.'], ['Trivy', 'A free scanner for packages, images and settings.'], ['SBOM', 'Software Bill of Materials: the list of ingredients of your software.'], ['Digest', 'The checksum of an image: `sha256:...`. It fits exactly one image.'], ['Pinning', 'Fixing the exact version.'], ['Signature', 'Proof who made a file, and that nobody changed it. Tool: **Cosign** from Sigstore.'], ['Provenance', 'Proof where and how something was built.'], ['SAST, SCA, DAST', 'Three kinds of scans: of your code, of your packages, of the running program.']],
    explain: [
      ['A tag can be moved, a digest cannot', ['`python:3.13-slim` is a name. Tomorrow it can point to another image.', '`python@sha256:...` is exactly this one, for ever.', 'The same with actions: `@v7` can be moved, `@3d3c42e5...` cannot. In March 2026, exactly the people who used tags were hit.', 'Pinning has a price: you must bring updates in yourself. **Dependabot** or **Renovate** make pull requests for it.']],
      ['What to do with 200 findings', ['Do not panic. First look at **HIGH** and **CRITICAL** with a "fixed version".', 'Ask: do we use this part at all? Can a stranger reach it?', 'Often a new base image repairs 90% at once. A small image has fewer packages, and so fewer holes.', 'If there is no repair yet: write it down with a date, and look again.']],
      ['SBOM: the list of ingredients', ['When a new big hole is in the news, everybody asks: "Do we have this package?" With an SBOM you search in seconds.', 'Common formats are **CycloneDX** and **SPDX**.', 'In the EU, the Cyber Resilience Act will require such lists for many products.']],
      ['Signatures', ['A checksum says: the file is whole. A signature also says: it comes from **this** person.', 'GitHub can make a signed proof for each build: `actions/attest`. You check it with `gh attestation verify FILE --repo OWNER/REPO`. For public repositories it is free.', 'Cosign does the same for images. **SLSA** describes levels: how well is your build protected?']],
      ['Wait a few days', ['Most bad packages are found within hours or days.', 'So do not take each new version in the first minute. Many tools can wait, for example 7 days.', 'Exception: a repair for a dangerous hole. That goes in quickly.', 'Also look twice at the name: `reqeusts` is not `requests`.']],
      ['What it costs: read this first', [LOCAL, 'Trivy loads a list of known holes at each first start, about 100 MB. We use version 0.77.0, which came out months after the attack. Before you use a tool, look at its security page.']]
    ],
    analogy: 'A **restaurant** buys spices. On each bag stands: from whom, when, which number. One day the news says: "Bag number 14343 is poisoned." The good kitchen looks into its list, and throws away one bag. The bad kitchen must throw away everything, or hope.',
    diagram: { title: 'Checks on the way', type: 'flow', items: [['Package', 'Exact version, right name'], ['Build', 'Actions with commit number'], ['Scan', 'Stops at HIGH and CRITICAL'], ['SBOM', 'List of ingredients'], ['Signature', 'It really comes from us'], ['Server', 'Takes only checked images']] },
    commandIntro: 'In `tools/report` lies an old helper of a former colleague. Nobody has looked at it for years.',
    commands: [
      c('What does it need?', 'cat tools/report/requirements.txt', [['==', 'Exact versions: good. But old ones']], 'requests==2.19.0\nPyYAML==5.3.1'),
      c('Are there known holes?', trivy + 'fs --quiet --scanners vuln --severity HIGH,CRITICAL --exit-code 1 tools/report', [['fs', 'Look at files, not at an image'], ['--severity', 'Only the bad ones'], ['--exit-code 1', 'With findings, the pipeline stops'], ['Fixed', 'In this version the hole is closed']], 'Report Summary\n\n┌──────────────────┬──────┬─────────────────┐\n│ Target           │ Type │ Vulnerabilities │\n├──────────────────┼──────┼─────────────────┤\n│ requirements.txt │ pip  │ 2               │\n└──────────────────┴──────┴─────────────────┘\n\nrequirements.txt (pip)\n======================\nTotal: 2 (HIGH: 1, CRITICAL: 1)\n\n┌──────────┬────────────────┬──────────┬───────────┬────────┬──────────────────────────────────────────────┐\n│ Library  │ Vulnerability  │ Severity │ Installed │ Fixed  │ Title                                        │\n├──────────┼────────────────┼──────────┼───────────┼────────┼──────────────────────────────────────────────┤\n│ requests │ CVE-2018-18074 │ HIGH     │ 2.19.0    │ 2.20.0 │ python-requests: Redirect from HTTPS to H... │\n├──────────┼────────────────┼──────────┼───────────┼────────┼──────────────────────────────────────────────┤\n│ PyYAML   │ CVE-2020-14343 │ CRITICAL │ 5.3.1     │ 5.4    │ PyYAML: incomplete fix for CVE-2020-1747     │\n└──────────┴────────────────┴──────────┴───────────┴────────┴──────────────────────────────────────────────┘', bad('The real table looks a little different, and can have more rows by now.')),
      c('New versions', make('tools/report/requirements.txt', F.S11_REQ2) + '\n' + trivy + 'fs --quiet --scanners vuln --severity HIGH,CRITICAL --exit-code 1 tools/report', [['2.34.2, 6.0.5', 'The newest versions in December 2026. Look at PyPI for the newest today'], ['0', 'No known holes']], 'Report Summary\n\n┌──────────────────┬──────┬─────────────────┐\n│ Target           │ Type │ Vulnerabilities │\n├──────────────────┼──────┼─────────────────┤\n│ requirements.txt │ pip  │ 0               │\n└──────────────────┴──────┴─────────────────┘', L('New holes are found every week. So your number can be higher.')),
      c('Is the Dockerfile good?', trivy + 'config --quiet --exit-code 1 tools/report', [['config', 'Checks settings: Dockerfile, Compose, Terraform, Kubernetes'], [':latest', 'Nobody knows which version this is'], ['root', 'The program has too many rights']], 'Report Summary\n\n┌────────────┬────────────┬───────────────────┐\n│ Target     │ Type       │ Misconfigurations │\n├────────────┼────────────┼───────────────────┤\n│ Dockerfile │ dockerfile │ 3                 │\n└────────────┴────────────┴───────────────────┘\n\nDockerfile (dockerfile)\n=======================\nFailures: 3 (UNKNOWN: 0, LOW: 1, MEDIUM: 1, HIGH: 1, CRITICAL: 0)\n\nDS-0001 (MEDIUM): Specify a tag in the \'FROM\' statement for image \'python:latest\'\n════════════════════════════════════════\nWhen using a \'FROM\' statement you should use a specific tag to avoid uncontrolled behavior when the image is updated.\n\nSee https://avd.aquasec.com/misconfig/ds-0001\n\nDS-0002 (HIGH): Specify at least 1 USER command in Dockerfile with non-root user as argument\n════════════════════════════════════════\nRunning containers with \'root\' user can lead to a container escape situation. It is a best practice to run containers as non-root users, which can be done by adding a \'USER\' statement to the Dockerfile.\n\nSee https://avd.aquasec.com/misconfig/ds-0002\n\nDS-0026 (LOW): Add HEALTHCHECK instruction in your Dockerfile\n════════════════════════════════════════\nYou should add HEALTHCHECK instruction in your docker container images to perform the health check on running containers.\n\nSee https://avd.aquasec.com/misconfig/ds-0026', bad('The real output is a little different.')),
      c('A better one', make('tools/report/Dockerfile', F.S11_DOCKER2) + '\n' + trivy + 'config --quiet --severity HIGH,CRITICAL --exit-code 1 tools/report', [['3.13-slim', 'A clear version, and few packages'], ['USER 10001', 'Not root'], ['HEALTHCHECK NONE', 'On purpose: the tool runs only for a second']], 'Report Summary\n\n┌────────────┬────────────┬───────────────────┐\n│ Target     │ Type       │ Misconfigurations │\n├────────────┼────────────┼───────────────────┤\n│ Dockerfile │ dockerfile │ 0                 │\n└────────────┴────────────┴───────────────────┘', L('The real output is a little different.')),
      c('Pin the base image', "docker pull -q python:3.13-slim\ndocker inspect -f '{{index .RepoDigests 0}}' python:3.13-slim", [['RepoDigests', 'The name with the digest'], ['Use it in FROM', '`FROM python:3.13-slim@sha256:...`: the tag is for people, the digest counts']], 'docker.io/library/python:3.13-slim\npython@sha256:0c0327ec12f890dd6726b513e49504e08d412f4973fcb2748c4530fdeff2d6fc', L('Your digest is different.')),
      c('The list of ingredients', trivy + "fs --quiet --format cyclonedx --output tools/report/sbom.json tools/report\njq -r '.components[] | .name + \" \" + .version' tools/report/sbom.json", [['cyclonedx', 'A common format'], ['jq', 'Answers "do we have PyYAML?" in one second']], 'requests 2.34.2\nPyYAML 6.0.5', L('The real file has more entries.')),
      c('Did somebody change the file?', "sha256sum tools/report/sbom.json > SHA256SUMS\nsha256sum -c SHA256SUMS\necho ' ' >> tools/report/report.py\nsha256sum tools/report/report.py >> SHA256SUMS\necho 'print(\"bad\")' >> tools/report/report.py\nsha256sum -c SHA256SUMS", [['OK', 'Exactly the same file'], ['FAILED', 'One sign is different. Do not use it']], 'tools/report/sbom.json: OK\ntools/report/sbom.json: OK\ntools/report/report.py: FAILED\nsha256sum: WARNING: 1 computed checksum did NOT match', bad('')),
      c('Are our actions pinned?', "grep -rn 'uses:' .github/workflows", [['@3d3c42e5...', 'Good: a commit'], ['@v7', 'A tag. It can be moved']], '.github/workflows/ci.yml:15:      - uses: actions/checkout@v7\n.github/workflows/ci.yml:16:      - uses: actions/setup-python@v7\n.github/workflows/security.yml:17:      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1')
    ],
    errors: [
      ['The scan was green yesterday, and is red today', 'Nothing changed in your code. A new hole became known.', 'This is normal. Scan regularly, not only at a change.'],
      ['FATAL: failed to download vulnerability DB', 'No internet, or too many downloads.', 'Try again later. In pipelines, keep the list in a cache.'],
      ['200 findings in the base image', 'It is big or old.', 'Take a `-slim` or `-alpine` image, and build again regularly.'],
      ['ERROR: No matching distribution found', 'The name or the version does not exist.', 'Look at pypi.org. Be careful with names that look nearly right.'],
      ['The digest works, but updates never come', 'It is pinned for ever.', 'Let Dependabot or Renovate make pull requests.'],
      ['The team switches the scanner off', 'It stops the pipeline for each small thing.', 'Stop only at HIGH and CRITICAL with a repair (`--ignore-unfixed`). Show the rest as a list.']
    ],
    task: { intro: 'Find out what is inside your shop.', steps: ['Scan the folder of your shop with `trivy fs`.', 'Scan your image: `trivy image`. For this, the container needs the Docker socket. Think about the danger from lesson 10-6 first.', 'Repair everything that is HIGH or CRITICAL and has a repair.', 'Write an SBOM, and find out whether you use PyYAML.', 'Pin your actions by commit number, and switch on Dependabot.', 'Read the advisory about the attack on Trivy. Would your pipeline have been hit?'], files: [['tools/report/Dockerfile', F.S11_DOCKER2], ['tools/report/requirements.txt', F.S11_REQ2]], check: ['The scan shows 0 findings with HIGH or CRITICAL, or you wrote down why not.', 'You have an SBOM.', 'No action is used with a tag that can be moved.'] },
    fix: { scene: 'This pipeline sent all its secrets to strangers, although nobody changed the file.', code: 'steps:\n  - uses: some-scanner/scan-action@v1\n    env:\n      DEPLOY_KEY: ${{ secrets.DEPLOY_KEY }}', ask: 'What was the main mistake?', pick: ['The action was used with a tag that somebody could move, and it got a key that it does not need', 'The file had no name', 'Scanners are forbidden', 'The key was too short'], hint: 'What does `@v1` really mean?', answer: 'Pin the action by its commit number, and do not give the deploy key to a scan step.', why: 'A tag can point to other code tomorrow. With a commit number and few rights, the attack would have found nothing.' },
    quiz: [
      q('Which one always means exactly the same image?', ['python@sha256:0c03...', 'python:3.13', 'python:latest', 'python:3.13-slim'], 'A digest is the checksum of the content.'),
      q('What is an SBOM good for?', ['To see quickly whether a dangerous package is inside', 'To make the image smaller', 'To encrypt the code', 'To replace tests'], 'It is the list of ingredients.'),
      q('The scan is red today, although nobody changed the code. Why?', ['A new hole became known', 'The scanner is broken', 'The server is full', 'It is Monday'], 'That is why we scan by a schedule too.'),
      q('What does a signature prove that a checksum does not?', ['Who made the file', 'How big the file is', 'That it has no bugs', 'That it is new'], 'A stranger can also make a checksum of a bad file.')
    ],
    interview: [['How do you protect the software supply chain?', 'I pin versions, images by digest and actions by commit. I scan packages and images in the pipeline and by a schedule, make an SBOM, give the pipeline small rights, and use signed builds. Updates come through reviewed pull requests.'], ['What do you do with a long list of findings?', 'I sort: high and critical, with a repair, and reachable from outside first. Often a new base image solves most. For the rest I write down why it can wait, with a date.'], ['What did the industry learn from the attack on Trivy in 2026?', 'That tags can be moved and even security tools can be attacked. Who pinned by commit and gave the scan step no secrets was much safer.']],
    docs: [doc('Trivy guide', 'https://trivy.dev/docs/latest/guide/', 'Trivy'), doc('Advisory: the attack of March 2026', 'https://github.com/aquasecurity/trivy/security/advisories/GHSA-69fq-xp46-6x23', 'Trivy'), doc('Secure use of actions', 'https://docs.github.com/en/actions/reference/security/secure-use', gh), doc('Artifact attestations', 'https://docs.github.com/en/actions/concepts/security/artifact-attestations', gh), doc('SLSA', 'https://slsa.dev/', 'OpenSSF'), doc('Sigstore and Cosign', 'https://docs.sigstore.dev/', 'Sigstore')],
    videos: [vid('7sfbaIvIoJU', 'Scan Docker Images for Vulnerabilities with Trivy in CI/CD', 'How Things Run', 'en'), vid('B-y4lXinVLU', 'Software Bill of Materials (SBOM) Explained: What It Is and Why It Matters for Security', 'Harness', 'en'), vid('XaSdKR2fOU4', 'Jenkins In One Shot | DevOps Production CICD Pipelines [Hindi]', 'TrainWithShubham', 'hi', 'A long video. One chapter shows Trivy and other scans in a pipeline.')],
    cards: [['Tag or digest: which one can be moved?', 'The tag. The digest is a checksum.'], ['What is a CVE?', 'The number of a publicly known hole.'], ['What is an SBOM?', 'The list of all parts of your software.'], ['How do you pin a GitHub Action safely?', 'With the commit number, and the version as a comment.']]
  },
  { id: '11-6', stage: 11, minutes: 55, title: 'Close the server, and write the review',
    goal: 'Harden the server step by step without locking yourself out, and write a security review that others can use.',
    why: ['In the log of the server stand hundreds of lines: "Failed password for root". These are robots. They try day and night.', 'A new server is made to be comfortable, not to be safe. To close what you do not need is called **hardening**. At the end you write down what you found. This review is the project of this stage.'],
    terms: [['Hardening', 'Closing everything that is not needed.'], ['Brute force', 'Trying many passwords, one after the other.'], ['Fail2ban', 'A program that reads the log, and locks out addresses with many failed tries.'], ['Jail', 'A rule of Fail2ban for one service.'], ['Baseline', 'The agreed minimum, such as the **CIS Benchmark** for Ubuntu.'], ['Bastion', 'One well-protected server. Only through it you reach the others.'], ['Finding', 'One point in a review: what, how bad, proof, repair.'], ['Automatic updates', 'Ubuntu installs security updates by itself (`unattended-upgrades`).']],
    explain: [
      ['Do not lock yourself out', ['**Keep the first terminal open.** Test the login in a second one.', 'Check the settings **before** you load them: `sudo sshd -t`.', 'First allow SSH in the firewall, then switch it on.', 'Do you have another way in? With VirtualBox it is the window of the machine, in the cloud the web console.']],
      ['SSH: only keys', ['A password can be guessed, a key cannot.', 'Ubuntu reads all files in `/etc/ssh/sshd_config.d/` first. **The first value wins.** So our file has a small number: `10-chaicart.conf`. In cloud images there is often a `50-cloud-init.conf` that allows passwords.', '`sshd -T` shows the result of all files together. The running service uses it only after the reload.']],
      ['The firewall, and a trap with Docker', ['`ufw` closes everything that you did not allow.', '**But Docker goes around it.** A port with `-p 8080:80` is open to the world, although `ufw` says "deny".', 'So write `127.0.0.1:8080:80`, and put nginx in front. We did it like this in all lessons.']],
      ['What else belongs to the baseline', ['Security updates by themselves, and a restart when the kernel is new.', 'One account per person. No shared passwords. When somebody leaves: account off on the same day.', 'Backups that you have tested, and logs that go to another server (Loki).', 'Nobody should do all this by hand: put it into an **Ansible role** (Stage 8).']],
      ['A good review', ['Each point has: what did I find, how bad is it, how can I **prove** it, is it repaired?', 'Write honestly what you did **not** check.', 'Sort by danger. Three repaired points are worth more than thirty on a list.', 'Never put real passwords or addresses of guests into the review.']],
      ['What it costs: read this first', [LOCAL, OWN]]
    ],
    analogy: 'You move into a new **flat**. The former tenant left all windows open, and the key under the mat. First you close the windows, then you change the lock. But you do it **with your own key in your hand**, and with the door open.',
    diagram: { title: 'Harden in a safe order', type: 'flow', items: [['Look', 'What is open now?'], ['Second terminal', 'The way back'], ['Check', 'sshd -t'], ['Load', 'systemctl reload'], ['Test', 'Can I still log in?'], ['Write down', 'Review']] },
    commandIntro: 'You are on the practice server. Keep this terminal open during the whole lesson.',
    commands: [
      c('Who tries to get in?', "sudo grep 'Failed password' /var/log/auth.log | grep -oE '[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+' | sort | uniq -c | sort -rn", [['Failed password', 'Each line is one try'], ['uniq -c', 'How many from each address?']], '      9 203.0.113.7\n      4 198.51.100.23\n      2 192.0.2.44', L('On a server in the internet, this list is long.')),
      c('What is valid for SSH now?', "sudo sshd -T | grep -E '^(passwordauth|permitroot|x11|maxauth)'", [['-T', 'Shows all valid settings'], ['passwordauthentication yes', 'Here is the weak point']], 'permitrootlogin without-password\npasswordauthentication yes\nx11forwarding yes\nmaxauthtries 6', L('Your values can be different.')),
      c('Write stricter settings', "sudo mkdir -p /etc/ssh/sshd_config.d\nsudo tee /etc/ssh/sshd_config.d/10-chaicart.conf > /dev/null <<'EOF'\n" + F.S11_SSH.trimEnd() + '\nEOF', [['PasswordAuthentication no', 'Only keys. **Do you have a working key?** Test it first'], ['PermitRootLogin no', 'Nobody logs in as root'], ['AllowUsers', 'Only these people'], ['Your own file', 'You do not change the file of Ubuntu']], NONE),
      c('Check first, then load', "sudo sshd -t && sudo systemctl reload ssh\nsudo sshd -T | grep -E '^(passwordauth|permitroot|allowusers)'", [['sshd -t', 'Says nothing if all is well'], ['&&', 'Loads only if the check was good'], ['reload', 'Your open connection stays']], 'permitrootlogin no\npasswordauthentication no\nallowusers vagrant'),
      c('Firewall: first allow, then switch on', 'sudo ufw allow 22/tcp\nsudo ufw --force enable\nsudo ufw status', [['allow 22/tcp', 'The order is important!'], ['--force', 'Does not ask'], ['To, Action, From', 'Only SSH may come in']], 'Rules updated\nFirewall is active and enabled on system startup\nStatus: active\n\nTo                         Action      From\n--                         ------      ----\n22/tcp                     ALLOW       Anywhere'),
      c('Lock out those who guess', "sudo apt install -y fail2ban > /dev/null\nsudo tee /etc/fail2ban/jail.local > /dev/null <<'EOF'\n" + F.S11_JAIL.trimEnd() + '\nEOF\nsudo systemctl restart fail2ban\nsudo fail2ban-client status sshd', [['maxretry = 4', 'After four failed tries'], ['bantime = 1h', 'one hour of silence'], ['jail.local', 'Your own file. An update does not overwrite it'], ['Banned IP list', 'These addresses are locked out']], 'Status for the jail: sshd\n|- Filter\n|  |- Currently failed:\t1\n|  |- Total failed:\t15\n|  `- Journal matches:\t_SYSTEMD_UNIT=ssh.service + _COMM=sshd\n`- Actions\n   |- Currently banned:\t2\n   |- Total banned:\t2\n   `- Banned IP list:\t203.0.113.7 198.51.100.23', L('Your addresses and numbers are different.')),
      c('Locked out a friend by mistake?', 'sudo fail2ban-client set sshd unbanip 198.51.100.23', [['1', 'One address is free again']], '1'),
      c('Which container ports are open to the world?', "docker ps --format '{{.Names}}: {{.Ports}}' | grep -E '(0\\.0\\.0\\.0|\\[::\\]):'", [['0.0.0.0 or [::]', 'This port is open on all addresses'], ['No output', 'Good. Exit code 1 means here: nothing found']], '(no message means it worked)', bad('')),
      c('Do security updates come by themselves?', 'cat /etc/apt/apt.conf.d/20auto-upgrades', [['"1"', 'Each day. `"0"` would be a finding']], 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";'),
      c('Write the review', 'mkdir -p security\n' + make('security/review.md', F.S11_AUDIT) + "\ngrep -c '| High |' security/review.md", [['Proof', 'A command that everybody can repeat'], ['No: until 10 January', 'Open points are honest, with a day and a name'], ['Not checked', 'As important as the findings']], '3')
    ],
    errors: [
      ['Permission denied (publickey)', 'Passwords are off, and your key is not on the server.', 'Use the terminal that is still open: put your public key into `~/.ssh/authorized_keys`.'],
      ['Bad configuration option: PasswordAuthentification', 'A typing error.', '`sudo sshd -t` shows file and line. It was not loaded, so nothing is broken.'],
      ['`sshd -T` still says `passwordauthentication yes`', 'Another file with a smaller number wins, or your file has another name or place.', '`ls /etc/ssh/sshd_config.d/`. The first value wins.'],
      ['The connection breaks after `ufw enable`', 'SSH was not allowed.', 'Go in by the console, and run `sudo ufw allow 22/tcp`.'],
      ['`ufw` says deny, but the container port is open', 'Docker writes its own rules in front of `ufw`.', 'Publish only on `127.0.0.1`.'],
      ['Fail2ban does not lock anybody out', 'The jail is off, or it reads another log.', '`sudo fail2ban-client status sshd`, then `sudo journalctl -u fail2ban`']
    ],
    task: { intro: 'Harden your practice server, and write the review of the whole shop.', steps: ['Open a second terminal, and keep the first one.', 'Set SSH to keys only. Test the login in the second terminal.', 'Switch on the firewall and Fail2ban.', 'Look for container ports that are open to the world.', 'Collect all findings of this stage in `security/review.md`: with proof, and repaired or not.', 'Let a friend read it. Can your friend repeat each proof?'], files: [['/etc/ssh/sshd_config.d/10-chaicart.conf', F.S11_SSH], ['/etc/fail2ban/jail.local', F.S11_JAIL], ['security/review.md', F.S11_AUDIT]], check: ['`sudo sshd -T` says `passwordauthentication no`.', 'You can still log in.', 'The review has findings with proof, and a part "Not checked".'] },
    fix: { scene: 'Asha hardens a server that is 500 km away. She has only one terminal open.', code: 'sudo ufw --force enable\nsudo ufw allow 22/tcp', ask: 'What happens?', pick: ['The firewall closes SSH before the rule comes. She locks herself out', 'Nothing, the order does not matter', 'The server restarts', 'Only root can log in now'], hint: 'What is allowed at the moment when the firewall starts?', answer: 'First `ufw allow 22/tcp`, then `ufw enable`.', why: '`ufw` refuses everything that is not allowed. New connections are closed at once, and the old one may break too.' },
    quiz: [
      q('What do you do before you load new SSH settings?', ['Check with `sshd -t`, and keep a terminal open', 'Restart the server', 'Delete the old key', 'Switch off the firewall'], 'So a mistake is not a problem.'),
      q('Two files set `PasswordAuthentication`. Which value is valid?', ['The first one that is read', 'The last one', 'Always `yes`', 'Both'], 'That is why our file begins with 10.'),
      q('`ufw` blocks port 8080, but strangers reach the container. Why?', ['Docker goes around `ufw` for published ports', 'ufw works only at night', 'The container is too fast', 'Port 8080 is always open'], 'Publish on `127.0.0.1`.'),
      q('What makes a finding useful?', ['A proof that others can repeat, and a clear repair', 'A dramatic title', 'Many colours', 'The name of the guilty person'], 'So the team can check it, and also check the repair.')
    ],
    interview: [['How do you harden a new Linux server?', 'Updates and automatic security updates, one user per person with keys, no root login and no passwords for SSH, a firewall with only the needed ports, Fail2ban, few services, logs to another place, backups. I write it as an Ansible role, and check it against the CIS Benchmark.'], ['How do you change SSH settings without locking yourself out?', 'I keep a session open, check with `sshd -t`, reload, and test in a second terminal. And I know the console as a way back.'], ['Have you done a security review?', 'Say the truth: "In my learning project I reviewed my own shop: secrets in the history, an injection, old packages, SSH. Each finding has a proof and a repair. It was not a professional penetration test."']],
    docs: [doc('OpenSSH server on Ubuntu', 'https://ubuntu.com/server/docs/how-to/security/openssh-server/', 'Ubuntu'), doc('Automatic updates', 'https://ubuntu.com/server/docs/how-to/software/automatic-updates/', 'Ubuntu'), doc('Docker and firewalls', 'https://docs.docker.com/engine/network/packet-filtering-firewalls/', 'Docker Docs'), doc('Fail2ban', 'https://github.com/fail2ban/fail2ban', 'Fail2ban'), doc('CIS Benchmarks', 'https://www.cisecurity.org/cis-benchmarks', 'CIS')],
    videos: [vid('W0QToIjneMo', 'Harden SSH on Ubuntu 24.04: port, fail2ban, socket drop', 'Sudo : Tweak and Treat', 'en'), vid('S1a7RmqeZ5E', 'How to SSH Login Without a Password on a Linux Server | Linux SSH Tutorial Part-2', 'M Prashant', 'hi'), vid('gvI_bnxeFPQ', 'Easily Configure UFW Firewall | Linux Tutorials # 19 | Urdu & Hindi', 'WebMentor', 'hi')],
    cards: [['Which command checks the SSH settings before loading?', '`sudo sshd -t`'], ['Which command shows the settings that are really valid?', '`sudo sshd -T`'], ['Why publish container ports on 127.0.0.1?', 'Docker goes around `ufw`.'], ['Which four parts does a finding have?', 'What, how bad, proof, repair.']]
  }
  );
})();
