/* Goals for the simulated terminal in Stage 1.
   ok(sim, r): r has line, out, err and code of the last command. "way" is one correct solution, used by tests.html. */
(function () {
  const shop = '/home/vagrant/shop/', P = DQ.practice;
  const inShop = f => s => { s.run('cd ~/shop'); s.s.history = []; if (f) f(s); };
  const g = (what, tip, ok, way) => ({ do: what, tip, ok, way });
  const has = p => s => !!s.get(p);
  const used = (r, re) => re.test(r.line) && r.code === 0;
  const unitFile = (s, dir) => s.put('/etc/systemd/system/chaicart.service', s.F(0o644, 'root', 'root', P.unit.replace('/home/vagrant/shop/site', dir || '/home/vagrant/shop/site')));
  DQ.missions = {
    '1-1': { intro: 'No virtual machine yet? Meet Linux here first. The simulator behaves like the server you are building.', setup: null, goals: [
      g('Find out which user you are.', 'Type `whoami` and press Enter.', (s, r) => used(r, /^whoami$/), 'whoami'),
      g('See the name of the server.', 'Type `hostname`.', (s, r) => used(r, /^hostname$/), 'hostname'),
      g('List the practice files.', 'Type `ls ~/shop`.', (s, r) => r.code === 0 && /menu\.txt/.test(r.out) && /^ls/.test(r.line), 'ls ~/shop'),
      g('Read the menu.', 'Type `cat ~/shop/menu.txt`.', (s, r) => r.code === 0 && r.out.includes(P.menu.trim()), 'cat ~/shop/menu.txt')] },
    '1-2': { intro: 'You start in `~/shop`. Tidy the folder.', setup: inShop(s => { s.put(shop + 'old-1.txt', s.F(0o644, 'vagrant', 'vagrant', 'old menu\n')); s.put(shop + 'old-2.txt', s.F(0o644, 'vagrant', 'vagrant', 'older menu\n')); }), goals: [
      g('Show all files, including hidden ones, with details.', 'Use `ls` with `-l` and `-a`.', (s, r) => used(r, /^ls\s/) && /drwx.*\s\.\./.test(r.out), 'ls -la'),
      g('Make a folder `archive/2026` with one command.', '`mkdir -p` makes the parent folder too.', has(shop + 'archive/2026'), 'mkdir -p archive/2026'),
      g('Copy `menu.txt` into it.', '`cp from to`', has(shop + 'archive/2026/menu.txt'), 'cp menu.txt archive/2026/'),
      g('Rename that copy to `menu-january.txt`.', 'Use `mv` with the old path and the new path.', s => !!s.get(shop + 'archive/2026/menu-january.txt') && !s.get(shop + 'archive/2026/menu.txt'), 'mv archive/2026/menu.txt archive/2026/menu-january.txt'),
      g('Find every `.txt` file here.', '`find . -name "*.txt"`', (s, r) => used(r, /^find\s/) && /menu\.txt/.test(r.out) && !/\.csv/.test(r.out), 'find . -name "*.txt"'),
      g('Delete `old-1.txt` and `old-2.txt`, and keep `menu.txt`.', 'List with `ls old*` first. Then use `rm` with the same pattern.', s => !s.get(shop + 'old-1.txt') && !s.get(shop + 'old-2.txt') && !!s.get(shop + 'menu.txt'), 'rm old*')] },
    '1-3': { intro: 'Ask the log some questions.', setup: inShop(), goals: [
      g('Count the lines in `access.log`.', '`wc -l`', (s, r) => /wc/.test(r.line) && /^10\b/.test(r.out.trim()), 'wc -l access.log'),
      g('Show only the requests with status 500.', '`grep " 500" access.log`', (s, r) => r.code === 0 && (r.out.match(/ 500/g) || []).length === 3 && r.out.trim().split('\n').length === 3, 'grep " 500" access.log'),
      g('Print only the addresses (column 1).', "`awk '{print $1}' access.log`", (s, r) => r.out.trim().split('\n').length === 10 && /^192\.168\.1\.10\n192/.test(r.out) && !/GET/.test(r.out), "awk '{print $1}' access.log"),
      g('Count how many requests each address made.', 'Add `| sort | uniq -c`.', (s, r) => /\b4 192\.168\.1\.10\b/.test(r.out) && /\b2 192\.168\.1\.11\b/.test(r.out), "awk '{print $1}' access.log | sort | uniq -c"),
      g('Add up all sales in `orders.csv`. The answer is 230.', "`awk -F, 'NR>1 {t += $4*$5} END {print t}' orders.csv`", (s, r) => /^awk/.test(r.line) && r.out.trim() === '230', "awk -F, 'NR>1 {t += $4*$5} END {print t}' orders.csv"),
      g('Change the price of lemon from 15 to 18 in the file.', "`sed -i 's/lemon 15/lemon 18/' menu.txt`", s => /lemon 18/.test(s.get(shop + 'menu.txt').t) && /masala 25/.test(s.get(shop + 'menu.txt').t), "sed -i 's/lemon 15/lemon 18/' menu.txt")] },
    '1-4': { intro: 'Set up Priya\'s account.', setup: null, goals: [
      g('Create the user `priya` with a home folder.', '`sudo useradd -m priya`', s => s.s.users.priya !== undefined && !!s.get('/home/priya'), 'sudo useradd -m -s /bin/bash priya'),
      g('Create the group `shopteam`.', '`sudo groupadd shopteam`', s => !!s.s.groups.shopteam, 'sudo groupadd shopteam'),
      g('Add Priya to `shopteam`.', '`sudo usermod -aG shopteam priya`', s => !!s.s.groups.shopteam && s.s.groups.shopteam[1].includes('priya'), 'sudo usermod -aG shopteam priya'),
      g('Check Priya\'s groups.', '`groups priya` or `id priya`', (s, r) => /^(groups|id)\s+priya$/.test(r.line) && /shopteam/.test(r.out), 'groups priya'),
      g('Prove that Priya cannot read `/etc/shadow`.', '`sudo -u priya cat /etc/shadow` should fail.', (s, r) => /-u priya/.test(r.line) && /shadow: Permission denied/.test(r.err), 'sudo -u priya cat /etc/shadow')] },
    '1-5': { intro: 'Protect the orders, then run a script. The user `priya` and the group `shopteam` already exist.', setup: inShop(s => { ['sudo useradd -m priya', 'sudo groupadd shopteam', 'sudo usermod -aG shopteam priya', 'sudo useradd -m tester', 'sudo chmod 755 /home/vagrant'].forEach(x => s.run(x)); s.put(shop + 'open.sh', s.F(0o644, 'vagrant', 'vagrant', 'echo "Shop is open"\n')); s.s.history = []; }), goals: [
      g('Give `orders.csv` to the group `shopteam`.', '`sudo chown vagrant:shopteam orders.csv`', s => s.get(shop + 'orders.csv').g === 'shopteam' && s.get(shop + 'orders.csv').o === 'vagrant', 'sudo chown vagrant:shopteam orders.csv'),
      g('Set it so the owner reads and writes, the group reads, and others get nothing.', '4 is read, 2 is write. Owner 6, group 4, others 0.', s => (s.get(shop + 'orders.csv').m & 0o777) === 0o640, 'chmod 640 orders.csv'),
      g('Prove that Priya can read it.', '`sudo -u priya cat orders.csv`', (s, r) => /-u priya/.test(r.line) && /Meena/.test(r.out) && (s.get(shop + 'orders.csv').m & 7) === 0, 'sudo -u priya cat orders.csv'),
      g('Prove that `tester` cannot read it.', '`sudo -u tester cat orders.csv` should fail.', (s, r) => /-u tester/.test(r.line) && /orders\.csv: Permission denied/.test(r.err), 'sudo -u tester cat orders.csv'),
      g('Try `./open.sh`, read the error, then make it run.', '`chmod u+x open.sh`, then `./open.sh`', (s, r) => /open\.sh/.test(r.line) && /Shop is open/.test(r.out) && r.code === 0 && !!(s.get(shop + 'open.sh').m & 0o100), 'chmod u+x open.sh && ./open.sh')] },
    '1-6': { intro: 'The server is slow. One program is stuck, and it does not react to a polite request.', setup: inShop(s => { s.spawn('vagrant', '/usr/bin/python3 /home/vagrant/shop/report.py', { cpu: 98.7, mem: 6.2, stubborn: true }); s.spawn('vagrant', '/usr/bin/python3 -m http.server 8080', { cpu: .3, mem: 1.1 }); }), goals: [
      g('Look at the load of the server.', '`uptime`', (s, r) => used(r, /^uptime$/), 'uptime'),
      g('List the processes with the busiest first.', '`ps aux --sort=-%cpu`', (s, r) => used(r, /--sort=-%cpu/), 'ps aux --sort=-%cpu | head -n 3'),
      g('Ask the stuck report program to stop.', 'Use plain `kill` with its PID.', s => s.s.procs.some(p => p.asked) || !s.s.procs.some(p => p.stubborn), 'kill 1510'),
      g('It is still there. Now force only that program to stop.', '`kill -9` with the same PID. Keep the web server running.', s => !s.s.procs.some(p => p.stubborn) && s.s.procs.some(p => /http\.server/.test(p.cmd)), 'kill -9 1510')] },
    '1-7': { intro: 'The shop is down. The service `chaicart` exists, but it does not start.', setup: s => { unitFile(s, '/home/vagrant/shop/website'); s.run('cd ~/shop'); s.start('chaicart'); s.s.history = []; }, goals: [
      g('Look at the state of `chaicart`.', '`systemctl status chaicart`. Read the last lines.', (s, r) => /^(sudo )?systemctl status chaicart/.test(r.line), 'systemctl status chaicart'),
      g('Correct the folder in the unit file. The right folder is `/home/vagrant/shop/site`.', "`sudo sed -i 's/website/site/' /etc/systemd/system/chaicart.service`", s => /WorkingDirectory=\/home\/vagrant\/shop\/site$/m.test(s.get('/etc/systemd/system/chaicart.service').t), "sudo sed -i 's/website/site/' /etc/systemd/system/chaicart.service"),
      g('Tell systemd about the change, and start the service.', '`sudo systemctl daemon-reload`, then `sudo systemctl restart chaicart`', s => s.unit('chaicart').active === 'active', 'sudo systemctl daemon-reload && sudo systemctl restart chaicart'),
      g('Open the page.', '`curl localhost:8080`', (s, r) => /^curl/.test(r.line) && /ChaiCart/.test(r.out), 'curl localhost:8080'),
      g('Make it start at every boot.', '`sudo systemctl enable chaicart`', s => s.unit('chaicart').enabled, 'sudo systemctl enable chaicart')] },
    '1-8': { intro: 'This server is brand new. Its package list is empty.', setup: inShop(), goals: [
      g('Refresh the package list.', 'It needs root: `sudo apt update`', s => s.s.updated, 'sudo apt update'),
      g('Install `tree`.', '`sudo apt install tree`', s => !!s.s.pkgs.tree, 'sudo apt install tree'),
      g('Draw the shop folder with it.', '`tree`', (s, r) => /^tree/.test(r.line) && /└──/.test(r.out), 'tree'),
      g('Show the installed packages.', '`apt list --installed`', (s, r) => /installed\]/.test(r.out), 'apt list --installed'),
      g('Remove `tree` again.', '`sudo apt remove tree`', (s, r) => /(remove|purge)\s.*tree/.test(r.line) && r.code === 0 && !s.s.pkgs.tree, 'sudo apt remove tree')] },
    '1-9': { intro: 'Find out why the service failed.', setup: s => { unitFile(s, '/home/vagrant/shop/website'); s.run('cd ~/shop'); s.start('chaicart'); s.s.history = []; }, goals: [
      g('Read the log of the service `chaicart`.', '`journalctl -u chaicart`', (s, r) => /journalctl.*-u\s*chaicart/.test(r.line) && /CHDIR/.test(r.out), 'journalctl -u chaicart'),
      g('Show only the errors.', '`journalctl -p err`', (s, r) => /journalctl.*-p\s*err/.test(r.line) && /No such file/.test(r.out), 'journalctl -p err'),
      g('Look at the last login lines.', '`tail /var/log/auth.log`. It may need `sudo`.', (s, r) => /tail/.test(r.line) && /Accepted publickey/.test(r.out), 'sudo tail -n 2 /var/log/auth.log'),
      g('Write your own line to the system log.', '`logger "Checked by me"`', (s, r) => used(r, /^logger\s+\S/), 'logger "Checked by me"'),
      g('Find your line.', '`journalctl -n 5`', (s, r) => /journalctl/.test(r.line) && /vagrant\[\d+\]: /.test(r.out), 'journalctl -n 5')] },
    '1-10': { intro: 'New orders fail with "No space left on device". Find the cause and free the space.', setup: inShop(s => { s.put('/var/log/chaicart', s.D(0o755, 'root', 'root', { 'debug.log': s.F(0o644, 'root', 'root', 'DEBUG checking cup 881203\nDEBUG checking cup 881204\nDEBUG checking cup 881205\n', 25 * 1024 * 1024 * 1024) })); }), goals: [
      g('See how full the disk is.', '`df -h`', (s, r) => used(r, /^df\s+-h/) && /100%/.test(r.out), 'df -h'),
      g('Find the largest folder under `/var`.', '`sudo du -h -d 1 /var | sort -h`', (s, r) => used(r, /du\s/) && /26G\s+\/var\/log\b/.test(r.out), 'sudo du -h -d 1 /var | sort -h'),
      g('Find the exact file, larger than 100 MB.', '`sudo find /var -type f -size +100M`', (s, r) => /find|du|ls/.test(r.line) && /debug\.log/.test(r.out), 'sudo find /var -type f -size +100M'),
      g('Look at its last lines before you act.', '`tail -n 2 /var/log/chaicart/debug.log`', (s, r) => /tail/.test(r.line) && /DEBUG/.test(r.out), 'tail -n 2 /var/log/chaicart/debug.log'),
      g('Empty the file, but do not delete it.', '`sudo truncate -s 0 /var/log/chaicart/debug.log`', s => { const f = s.get('/var/log/chaicart/debug.log'); return !!f && f.t === '' && f.z === undefined; }, 'sudo truncate -s 0 /var/log/chaicart/debug.log'),
      g('Prove that there is space again.', '`df -h`', (s, r) => used(r, /^df\s+-h/) && !/100%/.test(r.out), 'df -h')] },
    '1-11': { intro: 'There is a second server called `backup`. Set up key login. These keys are pretend keys.', setup: inShop(), goals: [
      g('Make a key pair of the type ed25519.', '`ssh-keygen -t ed25519`', has('/home/vagrant/.ssh/id_ed25519'), 'ssh-keygen -t ed25519'),
      g('Check that the private key has mode 600.', '`ls -l ~/.ssh`', (s, r) => /^(ls|stat)/.test(r.line) && /-rw-------|^600/m.test(r.out), 'ls -l ~/.ssh'),
      g('Copy your public key to `vagrant@backup`.', '`ssh-copy-id vagrant@backup`', s => s.s.known, 'ssh-copy-id vagrant@backup'),
      g('Run `hostname` on the other server.', '`ssh vagrant@backup hostname`', (s, r) => /^ssh\s/.test(r.line) && r.out.trim() === 'backup', 'ssh vagrant@backup hostname'),
      g('Now break it: give the private key mode 644, and try to connect. Read the warning.', '`chmod 644 ~/.ssh/id_ed25519`, then the same `ssh` command', (s, r) => /UNPROTECTED/.test(r.err), 'chmod 644 ~/.ssh/id_ed25519 && ssh vagrant@backup hostname'),
      g('Repair the key.', '`chmod 600 ~/.ssh/id_ed25519`', (s, r) => /chmod/.test(r.line) && r.code === 0 && !!s.get('/home/vagrant/.ssh/id_ed25519') && (s.get('/home/vagrant/.ssh/id_ed25519').m & 0o777) === 0o600, 'chmod 600 ~/.ssh/id_ed25519')] },
    '1-12': { intro: '`backup.sh` is already in `~/shop`. Test it, restore it, and give it a time.', setup: inShop(s => s.put(shop + 'backup.sh', s.F(0o644, 'vagrant', 'vagrant', DQ.stageFiles.BACKUP))), goals: [
      g('Make the script executable and run it.', '`chmod u+x backup.sh`, then `./backup.sh`', (s, r) => /backup finished/.test(r.out), 'chmod u+x backup.sh && ./backup.sh'),
      g('List what is inside the new archive.', '`tar -tzf backup/*.tar.gz`', (s, r) => /^tar\s+-?t/.test(r.line) && /orders\.csv/.test(r.out), 'tar -tzf backup/*.tar.gz'),
      g('Restore it into `/tmp/restore`.', '`mkdir -p /tmp/restore`, then `tar -xzf backup/*.tar.gz -C /tmp/restore`', has('/tmp/restore/orders.csv'), 'mkdir -p /tmp/restore && tar -xzf backup/*.tar.gz -C /tmp/restore'),
      g('Write a job for every day at 02:00 into `jobs.txt`.', '`echo "0 2 * * * /home/vagrant/shop/backup.sh" > jobs.txt`', s => { const f = s.get(shop + 'jobs.txt'); return !!f && /^0 2 \* \* \* \/home\/vagrant\/shop\/backup\.sh/m.test(f.t); }, 'echo "0 2 * * * /home/vagrant/shop/backup.sh" > jobs.txt'),
      g('Install the job, and check it with `crontab -l`.', '`crontab jobs.txt`, then `crontab -l`', (s, r) => /crontab -l/.test(r.line) && /backup\.sh/.test(r.out), 'crontab jobs.txt && crontab -l')] }
  };
})();
