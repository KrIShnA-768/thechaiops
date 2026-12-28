/* Goals for the simulated terminal in Stage 11, and DQ.labs: the state in which each lesson's own commands start.
   ok(sim, r): r has line, out, err and code of the last command. "way" is one correct solution, used by tests.html.
   sim.sec() looks at the pretend secret store and at the settings of the SSH server. */
(function () {
  const F = DQ.stageFiles, shop = '/home/vagrant/shop';
  const g = (what, tip, ok, way) => ({ do: what, tip, ok, way });
  const mine = (s, name, text, mode) => { const p = name.split('/').slice(0, -1).join('/'); if (p) s.run('mkdir -p ~/shop/' + p); s.put(shop + '/' + name, s.F(mode || 0o644, 'vagrant', 'vagrant', text)); };
  const write = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text.trimEnd() + '\nEOF';
  const lab = (...parts) => s => { s.run('cd ~/shop'); parts.forEach(f => (typeof f === 'string' ? s.run(f) : f(s))); s.s.history = []; s.s.code = 0; };

  /* building blocks for the starting states */
  const engine = 'sudo apt update; sudo apt install -y docker.io docker-buildx docker-compose-v2 jq; sudo usermod -aG docker vagrant';
  const app = s => { mine(s, 'app.py', F.S10_APP1); mine(s, 'requirements.txt', F.S10_REQ1); mine(s, 'Dockerfile', F.S5_SAFE); mine(s, '.dockerignore', F.S5_IGNORE); mine(s, 'init.sql', F.S5_INIT); mine(s, 'compose.yaml', F.S10_COMPOSE1); mine(s, '.env', F.S10_ENV1, 0o600); };
  const repo = s => { ['git config --global init.defaultBranch main', 'git config --global user.name "Asha"', 'git config --global user.email "asha@example.com"', 'git init'].forEach(x => s.run(x)); mine(s, '.gitignore', '*.log\norders.csv\n.env\nbackup/\n__pycache__/\n'); s.run('git add .'); s.run('git commit -m "Add the menu API"'); };
  const leak = s => { mine(s, 'pay.py', F.S11_PAY1); ['git config user.name "Ravi"', 'git config user.email "ravi@example.com"', 'git add pay.py', 'git commit -m "Add payments"'].forEach(x => s.run(x)); mine(s, 'pay.py', F.S11_PAY2); ['git commit -am "Take the key out of the code"', 'git config user.name "Asha"', 'git config user.email "asha@example.com"'].forEach(x => s.run(x)); };
  const report = s => { mine(s, 'tools/report/requirements.txt', F.S11_REQ1); mine(s, 'tools/report/Dockerfile', F.S11_DOCKER1); mine(s, 'tools/report/report.py', F.S11_REPORT); mine(s, '.github/workflows/security.yml', F.S11_PIPE); mine(s, '.github/workflows/ci.yml', F.S6_CI); };
  const pull = x => 'docker pull -q ' + x, GL = 'ghcr.io/gitleaks/gitleaks:v8.30.1', TV = 'aquasec/trivy:0.77.0';
  const server = s => {
    const n = s.get('/var/log'), L = []; [['203.0.113.7', 'root', 9], ['198.51.100.23', 'ravi', 4], ['192.0.2.44', 'admin', 2]].forEach(([ip, who, k], i) => { for (let j = 0; j < k; j++) L.push('Dec 27 09:' + (10 + i * 10 + j) + ':07 chaicart sshd[' + (1300 + i * 20 + j) + ']: Failed password for ' + who + ' from ' + ip + ' port ' + (41000 + i * 100 + j) + ' ssh2'); });
    void n; s.s.fs.c.var.c.log.c['auth.log'].t += L.join('\n') + '\n'; const e = s.s.fs.c.etc.c, d = c => s.D(0o755, 'root', 'root', c); e.apt = e.apt && e.apt.d ? e.apt : d({}); e.apt.c['apt.conf.d'] = d({ '20auto-upgrades': s.F(0o644, 'root', 'root', 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";\n') });
  };
  const up = 'docker compose up -d';

  DQ.labs = Object.assign(DQ.labs || {}, {
    '11-1': lab(engine, app, up), '11-2': lab(engine, app, repo, leak, pull(GL)), '11-3': lab(engine, app, repo, leak, pull('openbao/openbao:2.7.4')), '11-4': lab(engine, app, up),
    '11-5': lab(engine, app, report, repo, pull(TV)), '11-6': lab(engine, app, up, server)
  });

  const text = (s, p) => { const n = s.get(p[0] === '/' ? p : shop + '/' + p); return n && n.t !== undefined ? n.t : ''; }, was = (r, re) => re.test(r.line), root = (s, p) => { const u = s.s.user; s.s.user = 'root'; try { return text(s, p); } finally { s.s.user = u; } };
  const trivy = 'docker run --rm -v "$PWD:/w" -w /w ' + TV + ' ', bao = 'bao() { docker exec -i -e BAO_ADDR=http://127.0.0.1:8200 -e BAO_TOKEN bao bao "$@"; }; export BAO_TOKEN=practice-root', store = s => s.sec().bao, seen = (s, k) => (s.s.did = s.s.did || {})[k];
  const note = (s, k, yes) => { s.s.did = s.s.did || {}; if (yes) s.s.did[k] = 1; return !!s.s.did[k]; };

  Object.assign(DQ.missions, {
    '11-1': { intro: 'The shop runs. Look at it with the eyes of a stranger.', setup: DQ.labs['11-1'], goals: [
      g('Show which ports listen on this server, with the program behind them.', '`sudo ss -tlnp`', (s, r) => was(r, /\bss\b/) && /sshd/.test(r.out), 'sudo ss -tlnp'),
      g('Does the API container run as root? Show its user.', '`docker compose exec api id`', (s, r) => was(r, /\bid\b|whoami/) && /10001|shop/.test(r.out), 'docker compose exec api id'),
      g('Which rights has the database role of the API?', '`\\du` in `psql`', (s, r) => /Superuser/.test(r.out), "docker compose exec db psql -U shop -d shop -c '\\du'"),
      g('Show the rights of `.env` as a number.', "`stat -c '%a %n' .env`", (s, r) => /^600 /m.test(r.out), "stat -c '%a %n' .env"),
      g('Write a list of threats: `security/threats.md`, with at least three rows and two numbers in each.', 'A table like in the lesson', s => (text(s, 'security/threats.md').match(/^\|[^|]+\|[^|]+\|\s*[1-3]\s*\|\s*[1-3]\s*\|[^|]+\|\s*$/gm) || []).length >= 3, 'mkdir -p security\n' + write('security/threats.md', F.S11_THREATS)),
      g('Sort the threats: the most dangerous first.', '`awk` multiplies two columns, `sort -rn` sorts', (s, r) => was(r, /sort/) && /^9 /m.test(r.out) && +(r.out.match(/^\d+/) || [0])[0] === 9, "grep '^| The\\|^| Guest\\|^| A bad' security/threats.md | awk -F'|' '{print $4 * $5, $2}' | sort -rn")] },
    '11-2': { intro: 'You are in the repository of the shop. Ravi says: "The key is gone, I deleted it."', setup: DQ.labs['11-2'], goals: [
      g('Show that the key is still in the history of `pay.py`.', '`git log -p -- pay.py`', (s, r) => was(r, /git/) && /kT7wq9ZxB2mNf4Lp8RsV3yHc/.test(r.out), 'git log -p -- pay.py | grep PAYMENT'),
      g('Write `scan.sh`, and let Gitleaks find it.', 'Do not forget `chmod +x`. Use `--redact`', (s, r) => /RuleID/.test(r.out) && /Commit:/.test(r.out), write('scan.sh', F.S11_SCAN) + '\nchmod +x scan.sh\n./scan.sh -v'),
      g('Rotate: write a new, random key into `.env`.', '`openssl rand -hex 24`', s => /^PAYMENT_TOKEN=[0-9a-f]{40,}$/m.test(text(s, '.env')), "printf 'PAYMENT_TOKEN=%s\\n' \"$(openssl rand -hex 24)\" >> .env"),
      g('Mark the old key as known. The scan must be clean.', 'The fingerprint goes into `.gitleaksignore`', (s, r) => /no leaks found/.test(r.out + r.err) && /generic-api-key/.test(text(s, '.gitleaksignore')), "./scan.sh -v 2> /dev/null | awk '/Fingerprint/ {print $2}' > .gitleaksignore; ./scan.sh"),
      g('Build the hook, and make a commit with it.', '`hooks/pre-commit` and `git config core.hooksPath hooks`', s => { const x = s.git(shop); return !!x && x.r.conf['core.hooksPath'] === 'hooks' && !!x.tree['hooks/pre-commit'] && x.tree['hooks/pre-commit'][0] === 'x'; }, 'mkdir -p hooks\n' + write('hooks/pre-commit', F.S11_HOOK) + '\nchmod +x hooks/pre-commit; git config core.hooksPath hooks; git add .; git commit -m "Stop secrets before the commit"'),
      g('Try to save an invented key. The hook must stop you.', 'Add a line such as `SMS_TOKEN = \'pQ8vR2nX7cK4mW9tZ3bL6hJ1\'`', (s, r) => was(r, /commit/) && /WRN leaks found/.test(r.out + r.err) && r.code !== 0, "echo \"SMS_TOKEN = 'pQ8vR2nX7cK4mW9tZ3bL6hJ1'\" >> pay.py; git add pay.py; git commit -m 'Add SMS'")] },
    '11-3': { intro: 'Docker runs. Build a safe for the secrets of the shop.', setup: DQ.labs['11-3'], goals: [
      g('Start OpenBao in dev mode, with the name `bao`, only on `127.0.0.1`.', 'See the first command of the lesson', s => { const c = s.docker.box('bao'); return !!store(s) && !!c && c.ports.every(p => p.ip === '127.0.0.1'); }, 'docker run -d --name bao -p 127.0.0.1:8200:8200 openbao/openbao:2.7.4 server -dev -dev-root-token-id=practice-root'),
      g('Make the short command `bao`, and put a random `payment_token` into the drawer `shop`.', '`openssl rand -hex 24 | bao kv put -mount=secret shop payment_token=-`', s => { const b = store(s), e = b && b.kv.shop; return !!e && /^[0-9a-f]{32,}$/.test(e.v[e.v.length - 1].d.payment_token || ''); }, bao + '; openssl rand -hex 24 | bao kv put -mount=secret shop payment_token=- payment_user=chaicart'),
      g('Write a policy `shop-read` that may only read this drawer.', 'Path `secret/data/shop`, capability `read`', s => { const p = (store(s) || { pol: {} }).pol['shop-read'] || ''; return /secret\/data\/shop"/.test(p) && /\["read"\]/.test(p) && !/create|update|delete|\*/.test(p.replace(/#.*/g, '')); }, write('policy.hcl', F.S11_POLICY) + '\nbao policy write shop-read - < policy.hcl'),
      g('Make a token with this policy that lives one hour. Save it in `APP_TOKEN`.', '`APP_TOKEN=$(bao token create -policy=shop-read -ttl=1h -field=token)`', s => { const b = store(s); return !!b && Object.values(b.tokens).some(t => t.pol.includes('shop-read') && !t.pol.includes('root') && t.end); }, 'APP_TOKEN=$(bao token create -policy=shop-read -ttl=1h -field=token)'),
      g('Prove that this token may not change anything.', '`BAO_TOKEN=$APP_TOKEN bao kv put ...` must fail with 403', (s, r) => was(r, /kv put/) && /403/.test(r.out + r.err), 'BAO_TOKEN=$APP_TOKEN bao kv put -mount=secret shop payment_token=stolen'),
      g('Rotate the secret: there must be a version 2.', 'Put a new random value into the same drawer', s => { const b = store(s), e = b && b.kv.shop; return !!e && e.v.length >= 2 && e.v[0].d.payment_token !== e.v[1].d.payment_token; }, 'openssl rand -hex 24 | bao kv put -mount=secret shop payment_token=- payment_user=chaicart')] },
    '11-4': { intro: 'Your own practice shop runs. Attack it, then close the holes.', setup: DQ.labs['11-4'], goals: [
      g('Write the script `find.sh` with the hole, and show the price of `ginger`.', 'Copy it from the lesson', (s, r) => was(r, /find\.sh/) && /ginger \|\s+20/.test(r.out) && /\(1 row\)/.test(r.out), write('find.sh', F.S11_FIND1) + '\nchmod +x find.sh; ./find.sh ginger'),
      g('Show all rows of the menu with a strange name.', "The name must end the text early: `x' OR ...`", (s, r) => was(r, /find\.sh/) && /\(4 rows\)/.test(r.out), "./find.sh \"x' OR '1'='1\""),
      g('Close the hole. The strange name must be refused, before it reaches the database.', 'An allow list with `=~`', (s, r) => was(r, /find\.sh/) && /'/.test(r.line) && r.code !== 0 && !/rows|ERROR/.test(r.out + r.err) && /=~|case/.test(text(s, 'find.sh')), write('find.sh', F.S11_FIND2) + "\n./find.sh \"x' OR '1'='1\""),
      g('But `ginger` must still work.', '`./find.sh ginger`', (s, r) => was(r, /find\.sh\s+ginger/) && /=~|case/.test(text(s, 'find.sh')) && /ginger \|\s+20/.test(r.out), './find.sh ginger'),
      g('Write `note.sh` with the second hole, and read `.env` with it.', '`./note.sh ../.env`', (s, r) => was(r, /note\.sh/) && /DB_PASSWORD=/.test(r.out), 'mkdir -p notes; echo "Buy more ginger" > notes/monday.txt\n' + write('note.sh', F.S11_NOTE1) + '\nchmod +x note.sh; ./note.sh ../.env'),
      g('Close it too.', 'Allow only simple names that end with `.txt`', (s, r) => was(r, /note\.sh.*\.\.\//) && r.code !== 0 && !/DB_PASSWORD/.test(r.out + r.err), write('note.sh', F.S11_NOTE2) + '\n./note.sh ../.env')] },
    '11-5': { intro: 'In `tools/report` lies an old helper. Find out what is wrong with it.', setup: DQ.labs['11-5'], goals: [
      g('Scan the packages with Trivy: only HIGH and CRITICAL.', '`trivy fs --scanners vuln --severity HIGH,CRITICAL`', (s, r) => /CVE-2020-14343/.test(r.out), trivy + 'fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 tools/report'),
      g('Write newer versions, and scan again: 0 findings.', '`requests==2.34.2` and `PyYAML==6.0.5`', (s, r) => was(r, /trivy/) && was(r, /\bfs\b/) && /│ pip\s+│ 0/.test(r.out), write('tools/report/requirements.txt', F.S11_REQ2) + '\n' + trivy + 'fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 tools/report'),
      g('Check the Dockerfile with `trivy config`.', '`trivy config tools/report`', (s, r) => /DS-0002/.test(r.out), trivy + 'config tools/report'),
      g('Repair it: a clear version, and not root.', '`FROM python:3.13-slim` and `USER 10001`', s => { const t = text(s, 'tools/report/Dockerfile'); return /^FROM python:3\.\d+/m.test(t) && !/latest/.test(t) && /^USER (?!root|0\b)\S+/m.test(t); }, write('tools/report/Dockerfile', F.S11_DOCKER2)),
      g('Write an SBOM in the format CycloneDX to `tools/report/sbom.json`.', '`--format cyclonedx --output`', s => { try { const j = JSON.parse(text(s, 'tools/report/sbom.json')); return j.bomFormat === 'CycloneDX' && j.components.length > 1; } catch (e) { return false; } }, trivy + 'fs --format cyclonedx --output tools/report/sbom.json tools/report'),
      g('Pull `python:3.13-slim`, and show its digest.', "`docker inspect -f '{{index .RepoDigests 0}}'`", (s, r) => was(r, /inspect|digests/) && /python(@|.*)sha256:[0-9a-f]{64}/.test(r.out), "docker pull -q python:3.13-slim; docker inspect -f '{{index .RepoDigests 0}}' python:3.13-slim")] },
    '11-6': { intro: 'You are on the server. Keep this terminal open.', setup: DQ.labs['11-6'], goals: [
      g('Which addresses tried to guess a password, and how often?', '`grep`, `sort`, `uniq -c`', (s, r) => /\b9 203\.0\.113\.7/.test(r.out), "sudo grep 'Failed password' /var/log/auth.log | grep -oE '[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+' | sort | uniq -c | sort -rn"),
      g('Write your own SSH settings: only keys, no root.', '`/etc/ssh/sshd_config.d/10-chaicart.conf`', s => { const c = s.sec().sshFile; return !c.bad.length && c.o.passwordauthentication === 'no' && c.o.permitrootlogin === 'no'; }, "sudo mkdir -p /etc/ssh/sshd_config.d; sudo tee /etc/ssh/sshd_config.d/10-chaicart.conf > /dev/null <<'EOF'\n" + F.S11_SSH.trimEnd() + '\nEOF'),
      g('Check the settings, and load them.', '`sudo sshd -t && sudo systemctl reload ssh`', s => { const c = s.sec().ssh; return !!c && c.passwordauthentication === 'no'; }, 'sudo sshd -t && sudo systemctl reload ssh'),
      g('Switch on the firewall. SSH must stay open.', 'First `allow`, then `enable`', s => s.s.ufw.on && s.s.ufw.rules.some(x => x.ports.includes(22) && x.act === 'ALLOW'), 'sudo ufw allow 22/tcp; sudo ufw --force enable'),
      g('Install Fail2ban, and lock out after 4 failed tries.', '`/etc/fail2ban/jail.local`, then `fail2ban-client status sshd`', (s, r) => /maxretry\s*=\s*4/.test(root(s, '/etc/fail2ban/jail.local')) && /Banned IP list:\s*.*203\.0\.113\.7/.test(r.out), "sudo apt install -y fail2ban; sudo tee /etc/fail2ban/jail.local > /dev/null <<'EOF'\n" + F.S11_JAIL.trimEnd() + '\nEOF\nsudo systemctl restart fail2ban; sudo fail2ban-client status sshd'),
      g('Write the review `security/review.md`: at least three findings, and a part "Not checked".', 'Use the table of the lesson', s => { const t = text(s, 'security/review.md'); return (t.match(/^\|\s*\d+\s*\|/gm) || []).length >= 3 && /## Not checked/.test(t); }, 'mkdir -p security\n' + write('security/review.md', F.S11_AUDIT))] }
  });
  void seen; void note;
})();
