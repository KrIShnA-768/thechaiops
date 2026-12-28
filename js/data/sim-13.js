/* Goals for the simulated terminal in Stage 13, and DQ.labs: the state in which each lesson's own commands start.
   ok(sim, r): r has line, out, err and code of the last command. "way" is one correct solution, used by tests.html. */
(function () {
  const F = DQ.stageFiles, shop = '/home/vagrant/shop';
  const g = (what, tip, ok, way) => ({ do: what, tip, ok, way });
  const mine = (s, name, text, mode) => { const p = name.split('/').slice(0, -1).join('/'); if (p) s.run('mkdir -p ~/shop/' + p); s.put(shop + '/' + name, s.F(mode || 0o644, 'vagrant', 'vagrant', text)); };
  const write = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text.trimEnd() + '\nEOF';
  const lab = (...parts) => s => { s.run('cd ~/shop'); parts.forEach(f => (typeof f === 'string' ? s.run(f) : f(s))); s.s.history = []; s.s.code = 0; };

  /* building blocks for the starting states */
  const engine = 'sudo apt update; sudo apt install -y docker.io docker-buildx docker-compose-v2 jq; sudo usermod -aG docker vagrant';
  const app = s => { mine(s, 'app.py', F.S10_APP1); mine(s, 'requirements.txt', F.S10_REQ1); mine(s, 'Dockerfile', F.S5_SAFE); mine(s, '.dockerignore', F.S5_IGNORE); mine(s, 'init.sql', F.S5_INIT); mine(s, 'compose.yaml', F.S10_COMPOSE1); mine(s, '.env', F.S10_ENV1, 0o600); };
  const repo = s => { ['git config --global init.defaultBranch main', 'git config --global user.name "Asha"', 'git config --global user.email "asha@example.com"', 'git init'].forEach(x => s.run(x)); mine(s, '.gitignore', '*.log\norders.csv\n.env\nbackup/\n__pycache__/\n'); s.run('rm -rf site menu.txt'); s.run('git add .'); s.run('git commit -m "Add the menu API with its database"'); };
  const final = s => { mine(s, 'docs/architecture.md', F.S13_ARCH); mine(s, 'smoke.sh', F.S13_SMOKE, 0o755); mine(s, '.env.example', F.S13_ENVX); s.run('git add .'); s.run('git commit -m "Add architecture, smoke test and example settings"'); };
  const readme = s => { mine(s, 'README.md', F.S13_README); s.run("git log --pretty='- %s' > CHANGELOG.md"); s.run('git add .'); s.run('git commit -m "Write the README"'); s.run('git tag -a v1.0.0 -m "First complete version"'); };
  const papers = s => { s.run('mkdir -p ~/application; cd ~/application'); [['advert.txt', F.S13_ADVERT], ['resume1.md', F.S13_CV1]].forEach(([n, t]) => s.put('/home/vagrant/application/' + n, s.F(0o644, 'vagrant', 'vagrant', t))); };
  const board = s => mine(s, 'board.csv', F.S13_BOARD);

  DQ.labs = Object.assign(DQ.labs || {}, {
    '13-1': lab(engine, app, repo), '13-2': lab(engine, app, repo, final), '13-3': lab(papers), '13-4': lab(engine, app, repo, final, readme, board, 'git add board.csv; git commit -m "Add a copy of the board"'),
    '13-5': lab(engine, app, repo, 'docker compose up -d', 'sleep 60', 'docker compose stop db', 'sleep 20', 'curl -s http://localhost:8080/menu > /dev/null'),
    '13-6': s => { DQ.labs['9-5'](s); s.s.history = []; s.s.code = 0; },
    '13-7': s => { DQ.labs['2-7'](s); s.run("sudo sed -i 's#/var/www/chaicart;#/var/www/chaicard;#' /etc/nginx/sites-available/chaicart"); s.run('sudo systemctl stop nginx'); s.s.history = []; s.s.code = 0; }
  });

  const text = (s, p) => { const n = s.get(p[0] === '/' ? p : shop + '/' + p); return n && n.t !== undefined ? n.t : ''; }, was = (r, re) => re.test(r.line), log = s => { const x = s.git(shop); return x ? x : null; };
  const page = s => { const r = s.fetch('http://chaicart.test/'); return r.err ? 0 : r.status; };

  Object.assign(DQ.missions, {
    '13-1': { intro: 'Your repository has the code. Make it ready for strangers.', setup: DQ.labs['13-1'], goals: [
      g('Write `docs/architecture.md` with a Mermaid picture and at least three decisions.', 'A table with question, decision and why', s => { const t = text(s, 'docs/architecture.md'); return /```mermaid[\s\S]*-->[\s\S]*```/.test(t) && (t.match(/^\|/gm) || []).length >= 5; }, 'mkdir -p docs\n' + write('docs/architecture.md', F.S13_ARCH)),
      g('Write `smoke.sh`, start the shop, and get only "ok" lines.', '`docker compose up -d`, wait some seconds', (s, r) => was(r, /smoke\.sh/) && r.code === 0 && /ok\s+\/menu/.test(r.out) && !/WRONG/.test(r.out), write('smoke.sh', F.S13_SMOKE) + '\nchmod +x smoke.sh; docker compose up -d; sleep 10; ./smoke.sh'),
      g('Write `.env.example` without a real password, and make sure that `.env` is not in Git.', '`git check-ignore .env`', (s, r) => /DB_PASSWORD=/.test(text(s, '.env.example')) && !/practice-only/.test(text(s, '.env.example')) && was(r, /check-ignore|ls-files|status/), write('.env.example', F.S13_ENVX) + '\ngit check-ignore .env'),
      g('Save everything in a commit.', '`git add .` and `git commit`', s => { const x = log(s); return !!x && !!x.tree['smoke.sh'] && x.tree['smoke.sh'][0] === 'x' && !!x.tree['.env.example'] && !x.tree['.env']; }, 'git add .; git commit -m "Add architecture, smoke test and example settings"'),
      g('Clone the repository into the empty folder `~/fresh`, and look whether the smoke test is there.', '`git clone . ~/fresh`', s => !!s.get('/home/vagrant/fresh/smoke.sh') && !s.get('/home/vagrant/fresh/.env'), 'git clone . ~/fresh; ls ~/fresh'),
      g('Give it the version `v1.0.0`.', '`git tag -a`', s => { const x = log(s); return !!x && !!x.r.tags['v1.0.0']; }, 'git tag -a v1.0.0 -m "First complete version"')] },
    '13-2': { intro: 'The project is ready, but nobody can understand it yet.', setup: DQ.labs['13-2'], goals: [
      g('Write the checker `look.sh`, and let it tell you what is missing.', 'It must complain about the README', (s, r) => was(r, /look\.sh/) && /no README/.test(r.out) && r.code !== 0, write('look.sh', F.S13_LOOK) + '\nchmod +x look.sh; ./look.sh'),
      g('Write a `README.md` that says honestly what this is.', '"learning project" must stand in it', s => /learning project/i.test(text(s, 'README.md')) && /^## Start/m.test(text(s, 'README.md')), write('README.md', F.S13_README)),
      g('Get "All good" from the checker.', 'One file is missing: `CHANGELOG.md`', (s, r) => was(r, /look\.sh/) && /All good/.test(r.out), "git log --no-merges --pretty='- %s' > CHANGELOG.md; ./look.sh"),
      g('The README must have fewer than 300 words. Prove it.', '`wc -w`', (s, r) => was(r, /wc/) && +(r.out.match(/\d+/) || [999])[0] < 300 && /README/.test(r.out), 'wc -w README.md'),
      g('Save it in Git.', '`git add .` and `git commit`', s => { const x = log(s); return !!x && !!x.tree['README.md'] && !!x.tree['CHANGELOG.md']; }, 'git add .; git commit -m "Write the README"')] },
    '13-3': { intro: 'In this folder lie a job advert and a first resume.', setup: DQ.labs['13-3'], goals: [
      g('Find the sentences in `resume1.md` that sound big or empty.', '`grep -niE "expert|responsible"`', (s, r) => was(r, /grep/) && /DevOps Expert/.test(r.out) && /Responsible/.test(r.out), "grep -niE 'expert|responsible' resume1.md"),
      g('Write `match.sh`, and compare the advert with `resume1.md`.', 'Some skills must be "missing"', (s, r) => was(r, /match\.sh/) && /missing\s+linux/.test(r.out), write('match.sh', F.S13_MATCH) + '\nchmod +x match.sh; ./match.sh advert.txt resume1.md'),
      g('Write a better `resume2.md`. ChaiCart must stand under "Learning projects".', 'And not under "Jobs"', s => { const t = text(s, '/home/vagrant/application/resume2.md'), i = t.search(/^## .*learning project/im), j = t.search(/^## Jobs/m), k = t.search(/ChaiCart/); return i >= 0 && k > i && (j < 0 || j < i || !/ChaiCart/.test(t.slice(j))); }, write('resume2.md', F.S13_CV2)),
      g('Compare again. Linux, Docker and Git must be in both.', '`./match.sh advert.txt resume2.md`', (s, r) => was(r, /match\.sh/) && ['linux', 'docker', 'git'].every(x => new RegExp('both\\s+' + x).test(r.out)), './match.sh advert.txt resume2.md'),
      g('Show that it has no more than 400 words.', '`wc -w`', (s, r) => was(r, /wc/) && /resume2/.test(r.out) && +(r.out.match(/\d+/) || [999])[0] <= 400, 'wc -w resume2.md')] },
    '13-4': { intro: 'The board of the team is in `board.csv`. You are Asha.', setup: DQ.labs['13-4'], goals: [
      g('How many tickets does each person have in "doing"?', '`grep`, `cut`, `sort`, `uniq -c`', (s, r) => /3 Asha/.test(r.out) && /1 Ravi/.test(r.out), "grep ',doing,' board.csv | cut -d, -f4 | sort | uniq -c"),
      g('Make a branch for CHAI-12.', 'The number belongs into the name', s => { const x = log(s); return !!x && /^CHAI-12/.test(x.r.head); }, 'git switch -c CHAI-12-price-digits'),
      g('Make a commit whose message begins with `CHAI-12:`.', 'Change the README a little', s => { const x = log(s); return !!x && Object.values(x.r.commits).some(c => /^CHAI-12:/.test(c.msg)); }, 'echo "Prices always have two digits: 20.50" >> README.md; git add .; git commit -m "CHAI-12: Explain how prices are written"'),
      g('Bring it into `main`.', '`git switch main` and `git merge`', s => { const x = log(s); return !!x && x.r.head === 'main' && /two digits/.test(x.tree['README.md'] || ''); }, 'git switch main; git merge --no-ff CHAI-12-price-digits -m "Merge CHAI-12"'),
      g('Find all commits of this ticket.', '`git log --grep`', (s, r) => was(r, /--grep/) && /CHAI-12: /.test(r.out), 'git log --oneline --grep=CHAI-12'),
      g('Show what is new since `v1.0.0`, as a list.', "`git log v1.0.0..HEAD --pretty='- %s'`", (s, r) => was(r, /v1\.0\.0\.\./) && /^- CHAI-12/m.test(r.out) && !/Add the menu API/.test(r.out), "git log v1.0.0..HEAD --no-merges --pretty='- %s'")] },
    '13-5': { intro: 'Alarm! "The menu is not there." You are on call. Something is really broken.', setup: DQ.labs['13-5'], goals: [
      g('What do the guests see? Show the status number of `/menu`.', "`curl -s -o /dev/null -w '%{http_code}'`", (s, r) => was(r, /curl/) && /5\d\d/.test(r.out), "curl -s -o /dev/null -w '%{http_code}\\n' http://localhost:8080/menu"),
      g('Write `triage.sh`, run it, and save the result in `incident.txt`.', '`| tee incident.txt`', s => /db: Exited/.test(text(s, 'incident.txt')), write('triage.sh', F.S13_TRIAGE) + '\nchmod +x triage.sh; ./triage.sh | tee incident.txt'),
      g('Read the last lines of the database log.', '`docker compose logs db`', (s, r) => was(r, /logs/) && /shut\s?down/i.test(r.out), 'docker compose logs --tail 3 db'),
      g('Help the guests: the menu must work again.', 'One change', s => { const r = s.fetch('http://localhost:8080/menu'); return !r.err && r.status === 200; }, 'docker compose start db; sleep 10'),
      g('Write a line with the time and what you did into `incident.txt`.', '`$(date +%H:%M)`', s => { const l = text(s, 'incident.txt').trim().split('\n').pop(); return /^\d\d:\d\d .*\b(db|database|started|start)\b/i.test(l); }, 'echo "$(date +%H:%M) started db again, menu gives 200" >> incident.txt'),
      g('Write `handover.md` with what happened, what is open and what to watch.', 'Three headings with `##`', s => { const t = text(s, 'handover.md'); return (t.match(/^## /gm) || []).length >= 3 && /open/i.test(t) && /watch/i.test(t); }, write('handover.md', F.S13_HANDOVER))] },
    '13-6': { intro: 'Your cluster runs. Work as in an exam: quick, and without a search engine.', setup: DQ.labs['13-6'], goals: [
      g('Which day is it in 84 days?', "`date -d '+84 days'`", (s, r) => was(r, /date.*84/) && /\d{4}-\d\d-\d\d|20\d\d/.test(r.out), "date -d '+84 days' +%F"),
      g('Write the file `tea.yaml` for a deployment `tea` with 2 copies of `nginx:1.28-alpine`, without typing YAML.', '`--dry-run=client -o yaml`', s => /kind: Deployment/.test(text(s, 'tea.yaml')) && /replicas: 2/.test(text(s, 'tea.yaml')), 'kubectl create deployment tea --image=nginx:1.28-alpine --replicas=2 --dry-run=client -o yaml > tea.yaml'),
      g('Bring it into the cluster. Both copies must be ready.', '`apply`, then `rollout status`', (s, r) => /successfully rolled out/.test(r.out) && was(r, /tea/), 'kubectl apply -f tea.yaml; kubectl rollout status deployment tea'),
      g('Make a Service for it on port 80.', '`kubectl expose`', (s, r) => /service\/tea exposed/.test(r.out) || (was(r, /svc|service/) && /\btea\b.*80\/TCP/.test(r.out)), 'kubectl expose deployment tea --port=80'),
      g('Break it with the image `nginx:9.99`, and show the state of the new pod.', '`set image`, wait, `get pods`', (s, r) => /ImagePullBackOff|ErrImagePull/.test(r.out), 'kubectl set image deployment tea nginx=nginx:9.99; sleep 20; kubectl get pods -l app=tea'),
      g('Go back to the good version.', '`rollout undo`', (s, r) => /rolled back/.test(r.out), 'kubectl rollout undo deployment tea')] },
    '13-7': { intro: 'Live task in an interview: "http://chaicart.test does not work." Say aloud what you do. There are two faults.', setup: DQ.labs['13-7'], goals: [
      g('Look at what the guest sees.', '`curl -sS http://chaicart.test/`', (s, r) => was(r, /curl.*chaicart\.test/) && /refused|Failed to connect/.test(r.err + r.out), 'curl -sS http://chaicart.test/'),
      g('Does the web server run?', '`systemctl is-active nginx`', (s, r) => was(r, /systemctl/) && /inactive/.test(r.out), 'systemctl is-active nginx'),
      g('Check the settings, and start it.', '`sudo nginx -t`', s => page(s) > 0, 'sudo nginx -t && sudo systemctl start nginx'),
      g('Find the second fault in the error log.', '`/var/log/nginx/error.log`', (s, r) => /chaicard/.test(r.out) && /error\.log|sites-available|nginx -T/.test(r.line), 'curl -s http://chaicart.test/ > /dev/null; sudo tail -n 1 /var/log/nginx/error.log'),
      g('Repair it. The guest must see the page.', 'One change, `nginx -t`, reload, `curl`', s => page(s) === 200, "sudo sed -i 's/chaicard/chaicart/' /etc/nginx/sites-available/chaicart; sudo nginx -t && sudo systemctl reload nginx"),
      g('Write `90-days.md` with three parts.', 'Understand, help, carry', s => (text(s, '90-days.md').match(/^## /gm) || []).length >= 3, write('90-days.md', F.S13_DAYS))] }
  });
})();
