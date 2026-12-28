/* Goals for the simulated terminal in Stage 3, and DQ.labs: the state in which each lesson's own commands start.
   ok(sim, r): r has line, out, err and code of the last command. "way" is one correct solution, used by tests.html. */
(function () {
  const F = DQ.stageFiles, shop = '/home/vagrant/shop', U = DQ.practice.unit;
  const g = (what, tip, ok, way) => ({ do: what, tip, ok, way });
  const all = (s, list) => list.forEach(x => s.run(x));
  const mine = (s, name, text) => s.put(shop + '/' + name, s.F(0o644, 'vagrant', 'vagrant', text));
  const file = (s, p) => (s.get(shop + '/' + p) || {}).t || '';
  const repo = s => s.git(shop) || { log: [], tree: {}, r: { branches: {}, remotes: {}, tags: {}, index: {} }, look: () => ({ staged: [], dirty: [], bad: {}, news: [], clean: false }), gap: () => null };
  const onHub = s => s.hub.repos.chaicart || { branches: {}, commits: {}, prs: [], tags: {} };
  const hubTree = s => { const x = onHub(s), h = x.branches[x.main]; return h ? x.commits[h].tree : {}; };

  /* building blocks for the starting states */
  const me = s => all(s, ['git config --global user.name "Asha"', 'git config --global user.email "asha@example.com"', 'git config --global init.defaultBranch main']);
  const first = s => { me(s); all(s, ['git init', 'git add menu.txt site', 'git commit -m "Add the menu and the shop page"']); };
  const ignored = s => { first(s); mine(s, '.gitignore', F.IGNORE); all(s, ['git add .gitignore', 'git commit -m "Add the list of ignored files"']); };
  const conflict = s => { ignored(s); all(s, ['git switch -c new-prices', "sed -i 's/masala 25/masala 30/' menu.txt", 'git commit -am "Raise masala to 30"', 'git switch main', "sed -i 's/masala 25/masala 27/' menu.txt", 'git commit -am "Raise masala to 27"']); };
  const account = s => all(s, ['ssh-keygen -t ed25519', 'sudo apt update', 'sudo apt install -y gh', 'gh repo create chaicart --public']);
  const key = s => s.run('gh ssh-key add ~/.ssh/id_ed25519.pub');
  const shared = s => { ignored(s); account(s); key(s); all(s, ['git remote add origin git@github.com:YOUR-NAME/chaicart.git', 'git push -u origin main']); };
  const service = s => { s.put('/etc/systemd/system/chaicart.service', s.F(0o644, 'root', 'root', U)); s.start('chaicart'); };
  const protect = s => { onHub(s).protect = true; };
  const lab = (...parts) => s => { s.run('cd ~/shop'); parts.forEach(f => f(s)); s.s.history = []; s.s.code = 0; };

  DQ.labs = Object.assign(DQ.labs || {}, {
    '3-1': lab(), '3-2': lab(first), '3-3': lab(ignored), '3-4': lab(conflict), '3-5': lab(ignored, account, key), '3-6': lab(shared),
    '3-7': lab(shared, service, s => { mine(s, 'README.md', F.README); mine(s, 'runbook.md', F.RUNBOOK); })
  });

  Object.assign(DQ.missions, {
    '3-1': { intro: 'Start the history of the shop. You are in `~/shop`, and Git is installed.', setup: DQ.labs['3-1'], goals: [
      g('Tell Git your name and your email address. You can use `asha@example.com`.', '`git config --global user.name "Asha"`, then the same with `user.email`', s => !!s.s.gitconf['user.name'] && !!s.s.gitconf['user.email'], 'git config --global user.name "Asha" && git config --global user.email "asha@example.com"'),
      g('Start a repository in `~/shop`, with the branch `main`.', '`git init -b main`', s => !!s.git(shop) && s.git(shop).r.head === 'main', 'git init -b main'),
      g('Pick `menu.txt` for the first commit.', '`git add menu.txt`', s => !!repo(s).r.index['menu.txt'], 'git add menu.txt'),
      g('Save the commit with a message.', '`git commit -m "Add the menu"`', s => repo(s).log.length >= 1 && !!repo(s).tree['menu.txt'], 'git commit -m "Add the menu"'),
      g('Add a tea to `menu.txt` and commit that change too.', '`echo "rose 35" >> menu.txt`, then `git add` and `git commit`', s => repo(s).log.length >= 2 && (repo(s).tree['menu.txt'] || '').split('\n').length > 5, 'echo "rose 35" >> menu.txt && git add menu.txt && git commit -m "Add rose tea"'),
      g('Read your history, one line for each commit.', '`git log --oneline`', (s, r) => /^git log/.test(r.line) && /oneline/.test(r.line) && r.code === 0 && repo(s).log.length >= 2, 'git log --oneline')] },
    '3-2': { intro: 'Someone committed a wrong price, and there are files that do not belong in Git.', setup: lab(first, s => all(s, ["sed -i 's/masala 25/masala 250/' menu.txt", 'git commit -am "Change the price of masala"', 'echo "coffee 99" >> menu.txt'])), goals: [
      g('See the change in `menu.txt` that is not committed.', '`git diff`', (s, r) => /^git diff/.test(r.line) && /\+coffee 99/.test(r.out), 'git diff'),
      g('Throw that change away. ChaiCart sells no coffee.', '`git restore menu.txt`', s => !/coffee/.test(file(s, 'menu.txt')) && /masala/.test(file(s, 'menu.txt')), 'git restore menu.txt'),
      g('Look at the last commit. What did it do?', '`git show`', (s, r) => /^git (show|log -p)/.test(r.line) && /\+masala 250/.test(r.out), 'git show'),
      g('Undo that commit with a new commit.', '`git revert --no-edit HEAD`', s => /^Revert/.test(repo(s).log[0] || '') && /masala 25\n/.test(repo(s).tree['menu.txt'] || ''), 'git revert --no-edit HEAD'),
      g('Hide all `.log` files and `orders.csv` from Git.', '`echo "*.log" > .gitignore`, then `echo "orders.csv" >> .gitignore`', s => { const n = repo(s).look().news; return !!s.get(shop + '/.gitignore') && !!s.git(shop) && !n.includes('access.log') && !n.includes('orders.csv') && !!s.get(shop + '/orders.csv'); }, 'echo "*.log" > .gitignore && echo "orders.csv" >> .gitignore'),
      g('Commit `.gitignore`, so that the whole team has it.', '`git add .gitignore`, then commit', s => !!repo(s).tree['.gitignore'] && !repo(s).tree['orders.csv'], 'git add .gitignore && git commit -m "Ignore logs and customer data"')] },
    '3-3': { intro: 'Prepare the festival menu in its own branch.', setup: DQ.labs['3-3'], goals: [
      g('Make the branch `festival-menu` and go there.', '`git switch -c festival-menu`', s => repo(s).r.head === 'festival-menu', 'git switch -c festival-menu'),
      g('Add the line `saffron 45` to `menu.txt` and commit it.', '`echo "saffron 45" >> menu.txt`, then `git commit -am "Add saffron chai"`', s => { const r = repo(s).r, h = r.branches['festival-menu']; return !!h && /saffron 45/.test(r.commits[h].tree['menu.txt']); }, 'echo "saffron 45" >> menu.txt && git commit -am "Add saffron chai"'),
      g('Go back to `main`. Print the menu there. Saffron is not in it.', '`git switch main`, then `cat menu.txt`', (s, r) => repo(s).r.head === 'main' && /cat menu/.test(r.line) && /masala/.test(r.out) && !/saffron/.test(r.out), 'git switch main && cat menu.txt'),
      g('On `main`, add `<p>Welcome</p>` to `site/index.html` and commit it.', '`echo "<p>Welcome</p>" >> site/index.html`, then commit', s => { const r = repo(s).r, h = r.branches.main; return !!h && /Welcome/.test(r.commits[h].tree['site/index.html']); }, 'echo "<p>Welcome</p>" >> site/index.html && git commit -am "Say welcome"'),
      g('Merge the festival menu into `main`.', '`git merge festival-menu`', s => { const r = repo(s).r, h = r.branches.main; return !!h && /saffron/.test(r.commits[h].tree['menu.txt']) && /Welcome/.test(r.commits[h].tree['site/index.html']); }, 'git merge --no-edit festival-menu'),
      g('See both lines of work in the graph.', '`git log --oneline --graph`', (s, r) => /--graph/.test(r.line) && /\|\\/.test(r.out), 'git log --oneline --graph'),
      g('Delete the branch `festival-menu`.', '`git branch -d festival-menu`', s => !!s.git(shop) && !repo(s).r.branches['festival-menu'] && /saffron/.test(repo(s).tree['menu.txt'] || ''), 'git branch -d festival-menu')] },
    '3-4': { intro: 'The branches `main` and `new-prices` have different prices for masala chai. You can use `sed`, or the small editor `nano menu.txt`.', setup: DQ.labs['3-4'], goals: [
      g('Merge `new-prices` into `main`, and read the message.', '`git merge new-prices`', (s, r) => /CONFLICT/.test(r.out), 'git merge new-prices'),
      g('Look at the file with both versions.', '`cat menu.txt`', (s, r) => /cat/.test(r.line) && /<<<<<<< HEAD/.test(r.out), 'cat menu.txt'),
      g('Stop the merge. The file must be clean again.', '`git merge --abort`', (s, r) => /abort/.test(r.line) && !repo(s).r.merge && !/<<</.test(file(s, 'menu.txt')) && repo(s).look().clean !== undefined, 'git merge --abort'),
      g('Merge again. Then remove the three marker lines.', "`git merge new-prices`, then `sed -i '/^[<=>]/d' menu.txt`", s => !!repo(s).r.merge && !/^[<=>]{7}/m.test(file(s, 'menu.txt')) && /masala/.test(file(s, 'menu.txt')), "git merge new-prices; sed -i '/^[<=>]/d' menu.txt"),
      g('Keep only the line `masala 30`. Delete `masala 27`.', "`sed -i '/masala 27/d' menu.txt`", s => !!repo(s).r.merge && /^masala 30$/m.test(file(s, 'menu.txt')) && !/masala 27/.test(file(s, 'menu.txt')) && !/^[<=>]{7}/m.test(file(s, 'menu.txt')), "sed -i '/masala 27/d' menu.txt"),
      g('Say that the conflict is solved, and finish the merge.', '`git add menu.txt`, then `git commit --no-edit`', s => { const x = repo(s); return !x.r.merge && !!x.last && x.last.parents.length === 2 && /masala 30/.test(x.tree['menu.txt']) && !/masala 27|<<</.test(x.tree['menu.txt']); }, 'git add menu.txt && git commit --no-edit')] },
    '3-5': { intro: 'A pretend GitHub is ready, with an empty repository `chaicart`. Type `YOUR-NAME` exactly like that. The tool `gh` replaces the clicks on the website.', setup: lab(ignored, account), goals: [
      g('Try to connect to GitHub. It does not know your key yet.', '`ssh -T git@github.com`', (s, r) => /^ssh/.test(r.line) && /Permission denied/.test(r.err), 'ssh -T git@github.com'),
      g('Give GitHub your **public** key.', '`gh ssh-key add ~/.ssh/id_ed25519.pub`', s => s.hub.key, 'gh ssh-key add ~/.ssh/id_ed25519.pub'),
      g('Connect your repository with the address of `chaicart`, under the name `origin`.', '`git remote add origin git@github.com:YOUR-NAME/chaicart.git`', s => /github\.com[:/][\w-]+\/chaicart/.test(repo(s).r.remotes.origin || ''), 'git remote add origin git@github.com:YOUR-NAME/chaicart.git'),
      g('Push `main` and remember the pair.', '`git push -u origin main`', s => !!onHub(s).branches.main && !!repo(s).r.up.main, 'git push -u origin main'),
      g('Clone the repository into `/tmp/copy`.', '`git clone git@github.com:YOUR-NAME/chaicart.git /tmp/copy`', s => !!s.git('/tmp/copy') && !!s.get('/tmp/copy/menu.txt'), 'git clone git@github.com:YOUR-NAME/chaicart.git /tmp/copy'),
      g('Your teammate Ravi pushed a commit just now. Get it.', '`git pull`', s => /mint/.test(file(s, 'menu.txt')) && /Ravi/.test((repo(s).last || {}).name + (repo(s).log.join() )) || /Add mint tea/.test(repo(s).log.join()), 'git pull')] },
    '3-6': { intro: 'main is protected on the pretend GitHub. Bring a change there with a pull request. `gh` is installed.', setup: lab(shared, protect), goals: [
      g('Make the branch `opening-hours`, add a line with `Open` to `site/index.html`, and commit it.', '`git switch -c opening-hours`, then `echo "<p>Open 7 to 21</p>" >> site/index.html`, then commit', s => { const r = repo(s).r, h = r.branches['opening-hours']; return !!h && /Open/.test(r.commits[h].tree['site/index.html']); }, 'git switch -c opening-hours && echo "<p>Open 7 to 21</p>" >> site/index.html && git commit -am "Add opening hours"'),
      g('Push the branch.', '`git push -u origin opening-hours`', s => !!onHub(s).branches['opening-hours'], 'git push -u origin opening-hours'),
      g('Open a pull request with a title and a text.', '`gh pr create --title "Add opening hours" --body "Customers ask for them."`', s => onHub(s).prs.some(p => p.head === 'opening-hours' && p.title && p.body), 'gh pr create --title "Add opening hours" --body "Customers ask for them."'),
      g('Read the change as a reviewer.', '`gh pr diff 1`', (s, r) => /^gh pr diff/.test(r.line) && /\+.*Open/.test(r.out), 'gh pr diff 1'),
      g('Try to approve your own pull request. Read the answer.', '`gh pr review 1 --approve`', (s, r) => /approve/.test(r.line) && /your own pull request/.test(r.err), 'gh pr review 1 --approve'),
      g('Merge the pull request.', '`gh pr merge 1 --merge`', s => onHub(s).prs.some(p => p.head === 'opening-hours' && p.state === 'MERGED') && /Open/.test(hubTree(s)['site/index.html'] || ''), 'gh pr merge 1 --merge'),
      g('Go to `main` and get the merged change.', '`git switch main`, then `git pull`', s => repo(s).r.head === 'main' && /Open/.test(repo(s).tree['site/index.html'] || ''), 'git switch main && git pull')] },
    '3-7': { intro: 'Write a README for the shop. Later you repair the service with the runbook in `docs/runbook.md`.', setup: lab(shared, service, s => { s.run('mkdir docs'); mine(s, 'docs/runbook.md', F.RUNBOOK); all(s, ['git add docs', 'git commit -m "Add a runbook"', 'git push', 'sudo systemctl stop chaicart']); }), goals: [
      g('Make `README.md` with the title `# ChaiCart` in the first line.', '`echo "# ChaiCart" > README.md`', s => /^# ChaiCart/.test(file(s, 'README.md')), 'echo "# ChaiCart" > README.md'),
      g('Add a sentence with the words `learning project`.', '`echo "This is a learning project." >> README.md`', s => /^# ChaiCart/.test(file(s, 'README.md')) && /learning project/i.test(file(s, 'README.md')), 'echo "This is a learning project." >> README.md'),
      g('Commit the README.', '`git add README.md`, then commit', s => /learning project/i.test(repo(s).tree['README.md'] || ''), 'git add README.md && git commit -m "Add a README"'),
      g('The shop page is down. Do step 1 of the runbook, and look only.', '`cat docs/runbook.md`, then `systemctl status chaicart`', (s, r) => /systemctl status chaicart/.test(r.line) && /inactive/.test(r.out), 'systemctl status chaicart'),
      g('Do step 2, and prove that the page answers with 200.', '`sudo systemctl start chaicart`, then `curl -I http://localhost:8080`', (s, r) => /curl/.test(r.line) && /200 OK/.test(r.out), 'sudo systemctl start chaicart && curl -I http://localhost:8080'),
      g('Mark this version as `v1.0`.', '`git tag v1.0`', s => !!repo(s).r.tags['v1.0'], 'git tag v1.0'),
      g('Send your commits and the tag to GitHub.', '`git push`, then `git push origin v1.0`', s => !!onHub(s).tags['v1.0'] && !!hubTree(s)['README.md'], 'git push && git push origin v1.0')] }
  });

  // In lesson 5 Ravi pushes a commit as soon as the learner has cloned the repository.
  const last = DQ.missions['3-5'].goals[4], cloned = last.ok;
  last.ok = (s, r) => { const yes = cloned(s, r); if (yes && !s.s.raviPushed) { s.s.raviPushed = true; s.teammate('chaicart', 'main', { 'menu.txt': (hubTree(s)['menu.txt'] || '-').slice(1) + 'mint 25\n' }, 'Add mint tea'); } return yes; };
  DQ.missions['3-5'].goals[5].ok = s => /Add mint tea/.test(repo(s).log.join('\n')) && /mint 25/.test(file(s, 'menu.txt'));
})();
