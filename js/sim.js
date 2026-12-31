/* ChaiOps: a small imitation of a Linux shell, for practice only.
   It never touches the learner's computer. Unsupported things say so, so nobody mistakes it for real Linux. */
(function () {
  'use strict';
  const DQ = window.DQ;
  const G30 = 30 * 1024 * 1024 * 1024;
  const LOG = '192.168.1.10 09:00:01 GET /menu 200\n192.168.1.11 09:00:05 GET /menu 200\n192.168.1.12 09:01:12 GET /menoo 404\n192.168.1.10 09:02:30 POST /order 500\n192.168.1.13 09:03:02 GET /menu 200\n192.168.1.10 09:03:40 POST /order 500\n192.168.1.14 09:04:11 GET /about 200\n192.168.1.11 09:05:00 POST /order 200\n192.168.1.12 09:05:45 GET /menu 200\n192.168.1.10 09:06:20 POST /order 500\n';
  DQ.practice = {
    menu: 'masala 25\nginger 20\nlemon 15\ngreen 30\n',
    orders: 'id,customer,item,qty,price\n1,Asha,masala,2,25\n2,Ravi,ginger,1,20\n3,Meena,masala,3,25\n4,John,lemon,2,15\n5,Asha,green,1,30\n6,Ravi,masala,1,25\n',
    log: LOG,
    unit: '[Unit]\nDescription=ChaiCart web page\nAfter=network.target\n\n[Service]\nUser=vagrant\nWorkingDirectory=/home/vagrant/shop/site\nExecStart=/usr/bin/python3 -m http.server 8080\nRestart=on-failure\n\n[Install]\nWantedBy=multi-user.target\n'
  };
  const HELP = {
    ls: 'List files. Options: -l -a -h -d', cd: 'Change folder', pwd: 'Print the folder you are in', cat: 'Print a file', head: 'First lines. -n 5', tail: 'Last lines. -n 5', wc: 'Count lines (-l), words (-w), bytes (-c)',
    mkdir: 'Make a folder. -p', touch: 'Make an empty file', cp: 'Copy. -r for folders', mv: 'Move or rename', rm: 'Delete for ever. -r -f', rmdir: 'Delete an empty folder', echo: 'Print text. Use > or >> to write it to a file', tree: 'Draw a folder (install it first)',
    find: 'Find files. -name -type -size', grep: 'Find lines. -i -v -n -c -r -E', sed: 'Change text. sed \'s/old/new/\' file, -i, -n \'2p\'', awk: 'Print columns. awk \'{print $1}\' file, -F,', sort: 'Sort lines. -n -r -h -k 2 -u', uniq: 'Join repeated lines. -c', cut: 'Cut columns. -d, -f2',
    chmod: 'Change permissions. chmod 640 file, chmod u+x file, -R', chown: 'Change the owner. chown user:group file, -R', stat: 'File details. stat -c \'%a %n\' file', sudo: 'Run one command as root. sudo -u name command', id: 'Show a user and groups', groups: 'Show groups', whoami: 'Show your user name',
    useradd: 'Add a user. -m -s /bin/bash -G group', usermod: 'Change a user. -aG group user', groupadd: 'Add a group', userdel: 'Delete a user. -r', passwd: 'Set a password (pretend)',
    ps: 'Show processes. ps aux, --sort=-%cpu', pgrep: 'Find a process number. -a', kill: 'Stop a process. kill 123, kill -9 123', free: 'Show memory. -h', uptime: 'Show load', nproc: 'Show how many processor cores there are', systemctl: 'Manage services. status start stop restart enable disable is-active daemon-reload', journalctl: 'Read service logs. -u name -n 20 -p err', curl: 'Ask a web server. curl localhost:8080', logger: 'Write one line to the log',
    apt: 'Manage packages. update, install, remove, upgrade, list --installed', which: 'Show where a command is', df: 'Show free disk space. -h -i', du: 'Show sizes. -s -h -d 1', truncate: 'Empty a file. truncate -s 0 file', tee: 'Write to a file and the screen. -a', tar: 'Pack files. -czf -tzf -xzf',
    'ssh-keygen': 'Make a key pair. -t ed25519', 'ssh-copy-id': 'Copy your public key to a server', ssh: 'Run a command on another server. ssh vagrant@backup hostname', crontab: 'Timed jobs. -l, -r, or a file name', bash: 'Run a script', date: 'Show the date. +%F', hostname: 'Show the server name', history: 'Show earlier commands', clear: 'Clear the screen', man: 'Explain a command', help: 'Show this list'
  };
  const REAL = ['top', 'htop', 'vim', 'vi', 'nano', 'less', 'more', 'xargs', 'tr', 'awk', 'dig', 'ping', 'ip', 'ss', 'wget', 'git', 'docker', 'python3', 'mount', 'umount', 'lsblk', 'su', 'reboot', 'shutdown', 'scp', 'rsync', 'logrotate', 'dpkg', 'snap', 'watch', 'nohup', 'jobs', 'fg', 'bg', 'diff', 'zip', 'gzip', 'ln', 'env', 'export', 'printf', 'test', 'nginx', 'jq', 'ncdu', 'at', 'visudo', 'adduser', 'deluser', 'chgrp', 'pkill', 'killall', 'dmesg', 'lsof', 'source', 'seq', 'yes', 'fallocate'];
  const PKGS = { tree: ['2.1.1-2ubuntu3', 'tree'], htop: ['3.3.0-4build1', 'htop'], nginx: ['1.24.0-2ubuntu7', 'nginx'], jq: ['1.7.1-3build1', 'jq'], ncdu: ['1.19-0.1', 'ncdu'] };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const two = n => String(n).padStart(2, '0');
  const stamp = d => MON[d.getMonth()] + ' ' + String(d.getDate()).padStart(2, ' ') + ' ' + two(d.getHours()) + ':' + two(d.getMinutes());
  const human = b => { if (b < 1024) return String(b); const u = ['K', 'M', 'G', 'T']; let i = -1; do { b /= 1024; i++; } while (b >= 1024 && i < 3); return (b < 10 ? (Math.ceil(b * 10) / 10).toFixed(1) : String(Math.ceil(b))) + u[i]; };
  const globRe = g => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
  // grep and sed without -E read ( ) + ? { } | as plain signs, and \( \) \+ \? \{ \} \| as special ones.
  const bre = p => p.replace(/\[\^?\]?[^\]]*\]|\\[\s\S]|\$(?!$|\\[)|])|[+?|(){}]/g, m => (m[0] === '[' ? m.replace(/\[:(\w+):\]?/g, '$&') : m[0] === '\\' ? (/[+?|(){}]/.test(m[1]) ? m[1] : m) : '\\' + m));
  class Fail extends Error { constructor(msg, code) { super(msg); this.code = code || 1; } }
  const D = (m, o, g, c) => ({ d: 1, m, o, g, c: c || {}, at: 'Dec 27 09:00' });
  const F = (m, o, g, t, z) => ({ m, o, g, t: t || '', z, at: 'Dec 27 09:00' });

  // The shell itself is in sim-bash.js. Other files add commands: see sim-net.js, sim-db.js, sim-git.js and sim-py.js.
  DQ.simParts = { HELP, PKGS }; DQ.simPacks = [];

  DQ.makeSim = function (setup) {
    const now = () => new Date(+DQ.clock() + s.skew * 1000);
    const s = {
      user: 'vagrant', host: 'chaicart', cwd: '/home/vagrant', code: 0, skew: 0, vars: {}, history: [], updated: false, crontab: '', known: false, depth: 0,
      users: { root: 0, vagrant: 1000 }, groups: { root: [0, []], adm: [4, ['vagrant']], sudo: [27, ['vagrant']], vagrant: [1000, []] },
      pkgs: { curl: '8.5.0-2ubuntu10', openssh: '1:9.6p1-3ubuntu13', python3: '3.12.3-0ubuntu2', cron: '3.0pl1-184ubuntu2' }, bin: {},
      procs: [
        { pid: 1, user: 'root', cpu: 0, mem: .6, cmd: '/sbin/init' }, { pid: 412, user: 'root', cpu: 0, mem: .8, cmd: '/usr/lib/systemd/systemd-journald' },
        { pid: 688, user: 'root', cpu: 0, mem: .3, cmd: '/usr/sbin/cron -f -P', unit: 'cron' }, { pid: 731, user: 'root', cpu: 0, mem: .7, cmd: 'sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups', unit: 'ssh' },
        { pid: 1204, user: 'vagrant', cpu: 0, mem: .5, cmd: '-bash' }],
      nextPid: 1510, units: { ssh: { desc: 'OpenBSD Secure Shell server', active: 'active', enabled: true, pid: 731, file: '/usr/lib/systemd/system/ssh.service' }, cron: { desc: 'Regular background program processing daemon', active: 'active', enabled: true, pid: 688, file: '/usr/lib/systemd/system/cron.service' } },
      journal: [], loaded: {}
    };
    const V = (t, m) => F(m || 0o644, 'vagrant', 'vagrant', t);
    const P = DQ.practice;
    s.fs = D(0o755, 'root', 'root', {
      bin: D(0o755, 'root', 'root'), boot: D(0o755, 'root', 'root'), dev: D(0o755, 'root', 'root'),
      etc: D(0o755, 'root', 'root', {
        hostname: F(0o644, 'root', 'root', 'chaicart\n'), hosts: F(0o644, 'root', 'root', '127.0.0.1 localhost\n127.0.1.1 chaicart\n192.168.56.20 backup\n'),
        'os-release': F(0o644, 'root', 'root', 'PRETTY_NAME="Ubuntu 24.04 LTS (simulated)"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nVERSION_CODENAME=noble\n'),
        passwd: F(0o644, 'root', 'root', 'root:x:0:0:root:/root:/bin/bash\nvagrant:x:1000:1000::/home/vagrant:/bin/bash\n'), shadow: F(0o640, 'root', 'root', '(simulated password data)\n'),
        ssh: D(0o755, 'root', 'root', { sshd_config: F(0o644, 'root', 'root', '#Port 22\n#PasswordAuthentication yes\n') }), systemd: D(0o755, 'root', 'root', { system: D(0o755, 'root', 'root') })
      }),
      home: D(0o755, 'root', 'root', { vagrant: D(0o750, 'vagrant', 'vagrant', { '.bashrc': V('# settings for Bash\n'), '.ssh': D(0o700, 'vagrant', 'vagrant'), shop: D(0o755, 'vagrant', 'vagrant', { 'menu.txt': V(P.menu), 'orders.csv': V(P.orders), 'access.log': V(P.log), site: D(0o755, 'vagrant', 'vagrant', { 'index.html': V('<h1>ChaiCart</h1>\n') }), backup: D(0o755, 'vagrant', 'vagrant') }) }) }),
      opt: D(0o755, 'root', 'root'), root: D(0o700, 'root', 'root'), srv: D(0o755, 'root', 'root'), tmp: D(0o1777, 'root', 'root'), usr: D(0o755, 'root', 'root', { bin: D(0o755, 'root', 'root'), share: D(0o755, 'root', 'root') }),
      var: D(0o755, 'root', 'root', { log: D(0o775, 'root', 'adm', { 'auth.log': F(0o640, 'root', 'adm', 'Dec 27 08:58:11 chaicart sshd[731]: Server listening on 0.0.0.0 port 22.\nDec 27 08:59:40 chaicart sshd[1190]: Accepted publickey for vagrant from 10.0.2.2 port 51022 ssh2\n'), syslog: F(0o640, 'root', 'adm', 'Dec 27 08:58:09 chaicart systemd[1]: Started cron.service - Regular background program processing daemon.\n') }), www: D(0o755, 'root', 'root') })
    });

    /* files and permissions */
    const inGroup = (u, g) => u === g || !!(s.groups[g] && s.groups[g][1].includes(u));
    const can = (n, bit) => s.user === 'root' || !!((s.user === n.o ? n.m >> 6 : inGroup(s.user, n.g) ? n.m >> 3 : n.m) & bit);
    const home = () => (s.user === 'root' ? '/root' : '/home/' + s.user);
    function abs(p) {
      if (p === '~' || p.startsWith('~/')) p = home() + p.slice(1);
      const out = [];
      (p[0] === '/' ? p : s.cwd + '/' + p).split('/').forEach(x => { if (x === '..') out.pop(); else if (x && x !== '.') out.push(x); });
      return '/' + out.join('/');
    }
    function get(p, hop) { // returns the node, or null when it does not exist. Links (ln) are followed by path
      let n = s.fs;
      for (const x of abs(p).split('/').filter(Boolean)) {
        if (!n.d) throw new Fail('Not a directory');
        if (!can(n, 1)) throw new Fail('Permission denied');
        n = Object.prototype.hasOwnProperty.call(n.c, x) ? n.c[x] : null;
        if (n && n.ln) { if (hop > 5) throw new Fail('Too many levels of symbolic links'); n = get(n.ln, (hop || 0) + 1); }
        if (!n) return null;
      }
      return n;
    }
    const split = p => { const a = abs(p), i = a.lastIndexOf('/'); return [a.slice(0, i) || '/', a.slice(i + 1)]; };
    const need = p => { const n = get(p); if (!n) throw new Fail('No such file or directory'); return n; };
    function parent(p, write) {
      const [dir, name] = split(p), n = need(dir);
      if (!n.d) throw new Fail('Not a directory');
      if (write && !can(n, 2)) throw new Fail('Permission denied');
      return [n, name];
    }
    function read(p) {
      if (abs(p) === '/dev/null') return '';
      const n = need(p);
      if (n.d) throw new Fail('Is a directory');
      if (!can(n, 4)) throw new Fail('Permission denied');
      return n.t;
    }
    function write(p, text, append) {
      if (abs(p) === '/dev/null') return;
      let n = get(p);
      if (n && n.d) throw new Fail('Is a directory');
      if (n) { if (!can(n, 2)) throw new Fail('Permission denied'); }
      else { const [dir, name] = parent(p, true); if (usedDisk() >= G30) throw new Fail('No space left on device'); n = dir.c[name] = F(0o644, s.user, s.user, ''); }
      if (text && usedDisk() >= G30) throw new Fail('No space left on device');
      n.t = (append ? n.t : '') + text; if (!append) delete n.z;
      n.at = stamp(now());
    }
    const bytes = n => (n.ln ? n.ln.length : n.z !== undefined ? n.z : new TextEncoder().encode(n.t).length);
    const blocks = n => (n.d ? 4096 + Object.values(n.c).reduce((a, x) => a + blocks(x), 0) : Math.ceil(bytes(n) / 4096) * 4096);
    const usedDisk = () => 5.6 * 1024 * 1024 * 1024 + blocks(s.fs) + (s.extra || 0);
    const mode = n => (n.ln ? 'l' : n.d ? 'd' : '-') + [6, 3, 0].map((k, i) => { const b = (n.m >> k) & 7; return (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (i === 2 && n.m & 0o1000 ? (b & 1 ? 't' : 'T') : b & 1 ? 'x' : '-'); }).join('');
    const copy = n => JSON.parse(JSON.stringify(n));
    const owned = n => { n.o = n.g = s.user; n.at = stamp(now()); if (n.d) Object.values(n.c).forEach(owned); return n; };
    const each = (n, f, p) => { f(n, p); if (n.d) Object.keys(n.c).sort().forEach(k => each(n.c[k], f, (p === '/' ? '' : p) + '/' + k)); };

    /* logs, processes and services */
    const log = (unit, prog, msg, pri) => { const d = now(); s.journal.push({ unit, pri: pri || 'info', text: MON[d.getMonth()] + ' ' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds()) + ' chaicart ' + prog + ': ' + msg }); };
    const spawn = (user, cmd, extra) => { const p = Object.assign({ pid: s.nextPid, user, cpu: 0, mem: .4, cmd }, extra); s.nextPid += 7; s.procs.push(p); return p; };
    const unitPath = n => '/etc/systemd/system/' + n + '.service';
    const asRoot = f => { const u = s.user; s.user = 'root'; try { return f(); } finally { s.user = u; } };
    function parseUnit(t, inst) { const v = k => { const m = (t.match(new RegExp('^' + k + '=(.*)$', 'm')) || [])[1]; return m && m.replace(/%i/g, inst); }; return { raw: t, desc: v('Description') || '', user: v('User') || 'root', wd: v('WorkingDirectory'), exec: v('ExecStart') || '' }; }
    function unit(name) {
      name = name.replace(/\.service$/, '');
      const at = name.indexOf('@'), src = at > 0 ? name.slice(0, at + 1) : name, f = asRoot(() => get(unitPath(src))); // name@8001 uses the file name@.service
      if (!s.units[name] && f) { const d = parseUnit(f.t, name.slice(at + 1)); s.units[name] = { desc: d.desc, active: 'inactive', enabled: false, file: unitPath(src), def: d }; }
      return s.units[name] ? [name, s.units[name]] : null;
    }
    const changed = u => { const f = u.def && asRoot(() => get(u.file)); return !!f && f.t !== u.def.raw; };
    function stop(n, u) { if (u.active === 'active') { s.procs = s.procs.filter(p => p.pid !== u.pid); log(n, 'systemd[1]', 'Stopping ' + n + '.service - ' + u.desc + '...'); log(n, 'systemd[1]', 'Stopped ' + n + '.service - ' + u.desc + '.'); } u.active = 'inactive'; u.pid = 0; u.why = ''; }
    function start(n, u) {
      if (u.active === 'active') return true;
      const why = u.check ? u.check() : '';
      if (why) { why.split('\n').forEach(x => log(n, n + '[' + s.nextPid + ']', x, 'err')); log(n, 'systemd[1]', n + ".service: Failed with result 'exit-code'.", 'warning'); u.active = 'failed'; u.pid = s.nextPid; u.why = '1/FAILURE'; s.nextPid += 7; return false; }
      const d = u.def, pid = s.nextPid, bin = d && d.exec.split(' ')[0];
      const wd = d && d.wd ? asRoot(() => get(d.wd)) : true;
      const known = !d || /^\/usr\/bin\/(python3|bash|sleep)$/.test(bin) || !!asRoot(() => get(bin || '/none'));
      if (!wd || !known) {
        s.nextPid += 7;
        const [what, code] = wd ? ['Failed at step EXEC spawning ' + bin + ': No such file or directory', '203/EXEC'] : ['Changing to the requested working directory failed: No such file or directory', '200/CHDIR'];
        log(n, '(' + bin.split('/').pop() + ')[' + pid + ']', n + '.service: ' + what, 'err');
        log(n, 'systemd[1]', n + '.service: Main process exited, code=exited, status=' + code, 'notice'); log(n, 'systemd[1]', n + ".service: Failed with result 'exit-code'.", 'warning');
        u.active = 'failed'; u.pid = pid; u.why = code; return true;
      }
      const p = spawn(d ? d.user : 'root', d ? d.exec : '/usr/sbin/' + n, { unit: n, mem: .9 });
      u.active = 'active'; u.pid = p.pid; u.why = '';
      log(n, 'systemd[1]', 'Started ' + n + '.service - ' + u.desc + '.');
      return true;
    }

    /* options such as -la or -n 5 */
    function opt(name, args, flags, vals) {
      const f = {}, rest = [];
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '--') { rest.push(...args.slice(i + 1)); break; }
        if (a.length < 2 || a[0] !== '-') { rest.push(a); continue; }
        if (a.startsWith('--')) throw new Fail(name + ': the simulator does not support ' + a);
        for (let j = 1; j < a.length; j++) {
          if ((vals || '').includes(a[j])) { f[a[j]] = a.slice(j + 1) || args[++i]; if (f[a[j]] === undefined) throw new Fail(name + ": option requires an argument -- '" + a[j] + "'"); break; }
          if (!flags.includes(a[j])) throw new Fail(name + ': the simulator does not support -' + a[j]);
          f[a[j]] = true;
        }
      }
      return [f, rest];
    }
    const lines = t => { const a = t.split('\n'); if (a[a.length - 1] === '') a.pop(); return a; };
    // Runs f for each input file, or for piped text when no file is named.
    function inputs(name, files, io, f) {
      if (!files.length) { if (io.in === null) throw new Fail(name + ': name a file, or send text with |'); f(io.in, ''); return; }
      files.forEach(p => { let t; try { t = read(p); } catch (e) { io.err(name + ': ' + p + ': ' + e.message); io.code = name === 'grep' ? 2 : 1; return; } f(t, p); });
    }
    const wrap = (name, verb, p, fn, io) => { try { return fn(); } catch (e) { if (!(e instanceof Fail)) throw e; io.err(name + ': ' + verb + " '" + p + "': " + e.message); io.code = 1; return undefined; } };
    const rootOnly = (msg, code) => { if (s.user !== 'root') throw new Fail(msg, code); };

    const cmds = {
      help(a, io) { io.out('This simulator knows these commands:'); Object.keys(HELP).sort().forEach(k => io.out('  ' + k.padEnd(12) + HELP[k])); },
      man(a, io) { if (!a[0]) throw new Fail('What manual page do you want?\nFor example, try \'man ls\'.'); if (!HELP[a[0]]) throw new Fail('No manual entry for ' + a[0], 16); io.out(a[0] + ': ' + HELP[a[0]] + '\n(This is a short summary. The real manual has much more.)'); },
      clear(a, io) { io.root.clear = true; }, history(a, io) { s.history.forEach((h, i) => io.out(String(i + 1).padStart(5) + '  ' + h)); },
      pwd(a, io) { io.out(s.cwd); }, whoami(a, io) { io.out(s.user); }, hostname(a, io) { io.out(s.host); }, true() {}, false(a, io) { io.code = 1; }, exit(a, io) { io.note('This is a simulation, so there is nothing to leave.'); }, 
      echo(a, io) { const n = a[0] === '-n'; io.raw((n ? a.slice(1) : a).join(' ') + (n ? '' : '\n')); },
      date(a, io) { const d = now(), w = a.findIndex(x => /^(-d|--date)$/.test(x)); if (w >= 0) { const v = a.splice(w, 2)[1] || '', m = v.match(/^([+-]?\d+) (minute|hour|day|week)s?( ago)?$/), t = v.match(/^\d{4}-\d\d-\d\d$/); if (m) d.setTime(d.getTime() + m[1] * (m[3] ? -1 : 1) * { minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5 }[m[2]]); else if (t) { const q = v.split('-').map(Number); d.setTime(new Date(q[0], q[1] - 1, q[2]).getTime()); } else if (v !== 'now' && v !== 'today') throw new Fail("date: invalid date '" + v + "' (the simulator knows for example '+84 days')", 1); } const Z = { F: d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()), T: two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds()), S: two(d.getSeconds()), s: Math.floor(d / 1000), j: String(Math.ceil((d - new Date(d.getFullYear(), 0, 0)) / 864e5)).padStart(3, '0'), A: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()], u: d.getDay() || 7, H: two(d.getHours()), M: two(d.getMinutes()), Y: d.getFullYear(), m: two(d.getMonth() + 1), d: two(d.getDate()) }; io.out(a[0] && a[0][0] === '+' ? a[0].slice(1).replace(/%([FTHMSYmdsjAu])/g, (_, k) => Z[k]) : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] + ' ' + stamp(d) + ':' + two(d.getSeconds()) + ' ' + d.getFullYear()); },
      cd(a) { const p = a[0] || '~'; try { const n = need(p); if (!n.d) throw new Fail('Not a directory'); if (!can(n, 1)) throw new Fail('Permission denied'); } catch (e) { throw new Fail('bash: cd: ' + p + ': ' + e.message); } s.cwd = abs(p); },
      ls(a, io) {
        const [f, r] = opt('ls', a, 'lahdt1'), list = r.length ? r : ['.'], files = [], dirs = [];
        list.forEach(p => { try { const n = need(p); (n.d && !f.d ? dirs : files).push([p, n]); } catch (e) { io.err("ls: cannot access '" + p + "': " + e.message); io.code = 2; } });
        const show = (items, total) => {
          if (!f.l) { if (items.length) io.out(items.map(x => x[0]).join(f['1'] || io.piped ? '\n' : '  ')); return; }
          if (total) io.out('total ' + items.reduce((t, x) => t + (x[1].d ? 4 : Math.ceil(bytes(x[1]) / 4096) * 4), 0));
          const rows = items.map(([k0, n]) => { const k = n.ln ? k0 + ' -> ' + n.ln : k0; return [mode(n), String(n.d ? 2 + Object.values(n.c).filter(x => x.d).length : 1), n.o, n.g, f.h ? human(n.d ? 4096 : bytes(n)) : String(n.d ? 4096 : bytes(n)), n.at, k]; }), w = i => Math.max(...rows.map(x => x[i].length));
          rows.forEach(x => io.out(x[0] + ' ' + x[1].padStart(w(1)) + ' ' + x[2].padEnd(w(2)) + ' ' + x[3].padEnd(w(3)) + ' ' + x[4].padStart(w(4)) + ' ' + x[5] + ' ' + x[6]));
        };
        show(files);
        dirs.forEach(([p, n], i) => {
          if (!can(n, 4)) { io.err("ls: cannot open directory '" + p + "': Permission denied"); io.code = 2; return; }
          if (dirs.length + files.length > 1) io.out((i || files.length ? '\n' : '') + p + ':');
          const names = Object.keys(n.c).filter(k => f.a || k[0] !== '.').sort((x, y) => x.replace(/^\./, '').localeCompare(y.replace(/^\./, '')));
          show((f.a ? [['.', n], ['..', get(p + '/..') || n]] : []).concat(names.map(k => [k, n.c[k]])), true);
        });
      },
      tree(a, io) { const p = a[0] || '.', n = need(p); let d = 0, f = 0; io.out(p); (function walk(x, pre) { const k = Object.keys(x.c).filter(z => z[0] !== '.').sort(); k.forEach((z, i) => { const last = i === k.length - 1, y = x.c[z]; io.out(pre + (last ? '└── ' : '├── ') + z); if (y.d) { d++; walk(y, pre + (last ? '    ' : '│   ')); } else f++; }); })(n, ''); io.out('\n' + d + ' director' + (d === 1 ? 'y' : 'ies') + ', ' + f + ' file' + (f === 1 ? '' : 's')); },
      cat(a, io) { const [f, r] = opt('cat', a, 'n'); let k = 0; inputs('cat', r, io, t => { if (f.n) lines(t).forEach(l => io.out(String(++k).padStart(6) + '\t' + l)); else io.raw(t); }); },
      head(a, io) { return ends('head', a, io); }, tail(a, io) { return ends('tail', a, io); },
      wc(a, io) { const [f, r] = opt('wc', a, 'lwc'), all = !f.l && !f.w && !f.c; inputs('wc', r, io, (t, p) => { const v = []; if (f.l || all) v.push((t.match(/\n/g) || []).length); if (f.w || all) v.push(t.split(/\s+/).filter(Boolean).length); if (f.c || all) v.push(new TextEncoder().encode(t).length); io.out((v.length > 1 ? v.map(x => String(x).padStart(3)).join(' ') : v[0]) + (p ? ' ' + p : '')); }); },
      mkdir(a, io) {
        const [f, r] = opt('mkdir', a, 'p'); if (!r.length) throw new Fail('mkdir: missing operand');
        r.forEach(p => wrap('mkdir', 'cannot create directory', p, () => {
          const parts = f.p ? abs(p).split('/').filter(Boolean).map((_, i, x) => '/' + x.slice(0, i + 1).join('/')) : [p];
          parts.forEach(q => { const n = get(q); if (n) { if (f.p && n.d) return; throw new Fail('File exists'); } const [d, k] = parent(q, true); d.c[k] = D(0o755, s.user, s.user); d.c[k].at = stamp(now()); });
        }, io));
      },
      rmdir(a, io) { a.forEach(p => wrap('rmdir', 'failed to remove', p, () => { const n = need(p); if (!n.d) throw new Fail('Not a directory'); if (Object.keys(n.c).length) throw new Fail('Directory not empty'); const [d, k] = parent(p, true); delete d.c[k]; }, io)); },
      touch(a, io) { let old = 0; const w = a.findIndex(x => /^(-d|--date)$/.test(x)); if (w >= 0) { const v = a.splice(w, 2)[1] || '', m = v.match(/^(\d+) (minute|hour|day|week)s? ago$/); if (!m) throw new Fail("touch: the simulator needs a time such as '10 days ago'", 1); old = m[1] * { minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5 }[m[2]]; } a.forEach(p => wrap('touch', 'cannot touch', p, () => { const n = get(p); if (n) n.at = stamp(now()); else write(p, ''); if (old) { const z = get(p), t = new Date(now().getTime() - old); z.at = stamp(t); z.ms = t.getTime(); } else if (n) delete n.ms; }, io)); },
      cp(a, io) { return move('cp', a, io); }, mv(a, io) { return move('mv', a, io); },
      rm(a, io) {
        const [f, r] = opt('rm', a, 'rRfi'); if (!r.length) throw new Fail('rm: missing operand');
        r.forEach(p => wrap('rm', 'cannot remove', p, () => { if (abs(p) === '/') { throw new Fail('it is dangerous to delete everything. On a real server this destroys the system'); } const n = get(p); if (!n) { if (f.f) return; throw new Fail('No such file or directory'); } if (n.d && !f.r && !f.R) throw new Fail('Is a directory'); const [d, k] = parent(p, true); delete d.c[k]; }, io));
      },
      find(a, io) {
        const roots = []; while (a.length && a[0][0] !== '-') roots.push(a.shift());
        const tests = []; let deep = 99, least = 0, del = false; const gone = [];
        while (a.length) {
          const k = a.shift(); if (k === '-print') continue; if (k === '-delete') { del = true; continue; } const v = a.shift();
          if (v === undefined) throw new Fail('find: missing argument to `' + k + "'");
          if (k === '-name') { const re = globRe(v); tests.push((n, p) => re.test(p.split('/').pop())); } else if (k === '-type') tests.push(n => (v === 'd' ? !!n.d : !n.d));
          else if (k === '-maxdepth') deep = +v; else if (k === '-mindepth') least = +v; else if (/^-m(time|min)$/.test(k)) { const m = v.match(/^([+-]?)(\d+)$/); if (!m) throw new Fail('find: invalid argument `' + v + "' to `" + k + "'"); const u = k === '-mmin' ? 6e4 : 864e5; tests.push(n => { const g = n.ms ? Math.floor((now().getTime() - n.ms) / u) : 0; return m[1] === '+' ? g > +m[2] : m[1] === '-' ? g < +m[2] : g === +m[2]; }); }
          else if (k === '-size') { const m = v.match(/^([+-]?)(\d+)([kMG])$/); if (!m) throw new Fail('find: the simulator needs a size such as +100M'); const u = { k: 1024, M: 1048576, G: 1073741824 }[m[3]]; tests.push(n => { const x = Math.ceil((n.d ? 4096 : bytes(n)) / u); return m[1] === '+' ? x > +m[2] : m[1] === '-' ? x < +m[2] : x === +m[2]; }); } else throw new Fail('find: the simulator does not support ' + k);
        }
        (roots.length ? roots : ['.']).forEach(p => { let n; try { n = need(p); } catch (e) { io.err("find: '" + p + "': " + e.message); io.code = 1; return; } (function go(x, q, lv) { if (lv >= least && tests.every(t => t(x, q))) { if (del) gone.push(q); else io.out(q); } if (x.d && lv < deep) { if (!can(x, 5)) { io.err("find: '" + q + "': Permission denied"); io.code = 1; return; } Object.keys(x.c).sort().forEach(k => go(x.c[k], q.replace(/\/$/, '') + '/' + k, lv + 1)); } })(n, p, 0); }); gone.reverse().forEach(p => wrap('find', 'cannot delete', p, () => { const [d, k] = parent(p, true); if (d.c[k].d && Object.keys(d.c[k].c).length) throw new Fail('Directory not empty'); delete d.c[k]; }, io));
      },
      grep(a, io) {
        const [f, r] = opt('grep', a, 'ivncrERwqox'); if (!r.length) throw new Fail('Usage: grep [OPTION]... PATTERNS [FILE]...', 2);
        const pat = r.shift(); let re; try { re = new RegExp((f.x ? '^(?:' : f.w ? '\\b(?:' : '') + (f.E ? pat : bre(pat)) + (f.x ? ')$' : f.w ? ')\\b' : ''), f.i ? 'i' : ''); } catch (e) { throw new Fail('grep: the simulator could not read this pattern', 2); }
        let files = r, any = false;
        if (f.r || f.R) { files = []; (r.length ? r : ['.']).forEach(p => each(need(p), (n, q) => { if (!n.d) files.push(q); }, p)); }
        inputs('grep', files, io, (t, p) => { const pre = files.length > 1 || f.r ? p + ':' : ''; let c = 0; lines(t).forEach((l, i) => { if (re.test(l) !== !!f.v) { c++; any = true; if (f.o && !f.v && !f.c && !f.q) (l.match(new RegExp(re.source, re.flags + 'g')) || []).filter(Boolean).forEach(z => io.out(pre + (f.n ? i + 1 + ':' : '') + z)); else if (!f.c && !f.q) io.out(pre + (f.n ? i + 1 + ':' : '') + l); } }); if (f.c) io.out(pre + c); });
        if (!any && !io.code) io.code = 1;
      },
      sed(a, io) {
        const [f, r] = opt('sed', a, 'inE'), prog = r.shift() || ''; let fn;
        const sub = prog.match(/^s(.)((?:\\.|(?!\1).)*)\1((?:\\.|(?!\1).)*)\1([gi]*)$/), pr = prog.match(/^(\d+)(?:,(\d+))?p$/), del = prog.match(/^(\d+)(?:,(\d+))?d$/) || prog.match(/^\/(.+)\/d$/), put = prog.match(/^(\d+)([aic])\s*\\?\s*([\s\S]+)$/), rx = (x, g) => { try { return new RegExp(f.E ? x : bre(x), g || ''); } catch (e) { throw new Fail('sed: -e expression #1, char ' + prog.length + ': Unmatched ( or [, or another mistake in the pattern'); } };
        if (sub) { const re = rx(sub[2].replace(new RegExp('\\\\' + (sub[1] === '/' ? '\\/' : '\\' + sub[1]), 'g'), sub[1]), (sub[4].includes('g') ? 'g' : '') + (sub[4].includes('i') ? 'i' : '')), to = sub[3].replace(/\\([\s\S])|\$|&/g, (m, x) => (m === '&' ? '$&' : m === '$' || x === '$' ? '$$' : /\d/.test(x) ? '$' + x : x === 'n' ? '\n' : x)); fn = t => lines(t).map(l => l.replace(re, to)); }
        else if (pr && f.n) fn = t => lines(t).slice(pr[1] - 1, pr[2] || pr[1]); else if (del) fn = t => lines(t).filter((l, i) => (prog[0] === '/' ? !rx(del[1]).test(l) : i + 1 < +del[1] || i + 1 > +(del[2] || del[1])));
        else if (put) fn = t => lines(t).flatMap((l, i) => (i + 1 !== +put[1] ? [l] : put[2] === 'a' ? [l, put[3]] : put[2] === 'i' ? [put[3], l] : [put[3]]));
        else if (prog === '$d') fn = t => lines(t).slice(0, -1);
        else throw new Fail("sed: the simulator supports 's/old/new/', 's/old/new/g', '2d', '$d', '/word/d', '2a text' and -n '2,4p'");
        inputs('sed', r, io, (t, p) => { const x = fn(t).map(l => l + '\n').join(''); if (f.i && p) { try { write(p, x); } catch (e) { throw new Fail("sed: couldn't open temporary file: " + e.message, 4); } } else io.raw(x); });
      },
      awk(a, io) {
        const [f, r] = opt('awk', a, '', 'F'), prog = (r.shift() || '').trim(), sep = f.F, bad = new Fail("awk: the simulator supports '{print $1, $2}', '$5 == 500 {print $1}', '/word/ {print $2}' and '{t += $4*$5} END {print t}'", 2);
        const sum = prog.match(/^(NR\s*>\s*\d+\s*)?\{\s*(\w+)\s*\+=\s*\$(\d+)(?:\s*\*\s*\$(\d+))?\s*\}\s*END\s*\{\s*print\s+(?:"([^"]*)"\s*,\s*)?(\w+)\s*\}$/), m = prog.match(/^(?:(\$\d+|NR)\s*(==|!=|>=|<=|>|<)\s*("[^"]*"|[\d.]+)|\/([^/]+)\/)?\s*(?:\{\s*print\s*([^{}]*?)\s*\})?$/);
        if (!prog || (!sum && !m)) throw bad;
        let total = 0;
        inputs('awk', r, io, t => lines(t).forEach((l, i) => {
          const c = sep ? l.split(sep) : l.trim().split(/\s+/), val = k => (k === '0' ? l : c[k - 1] === undefined ? '' : c[k - 1]);
          if (sum) { if (!sum[1] || i + 1 > +sum[1].match(/\d+/)[0]) total += (parseFloat(val(sum[3])) || 0) * (sum[4] ? parseFloat(val(sum[4])) || 0 : 1); return; }
          if (m[4] && !new RegExp(m[4]).test(l)) return;
          if (m[1]) { let x = m[1] === 'NR' ? i + 1 : val(m[1].slice(1)), y = m[3]; if (y[0] === '"') y = y.slice(1, -1); else if (x !== '' && !isNaN(x)) { x = +x; y = +y; } if (!{ '==': x === y, '!=': x !== y, '>=': x >= y, '<=': x <= y, '>': x > y, '<': x < y }[m[2]]) return; }
          if (!m[5]) { io.out(l); return; }
          io.out(m[5].split(/\s*,\s*/).map(e => { const q = e.match(/^\$(NF|\d+)$/); if (q) return val(q[1] === 'NF' ? c.length : q[1]); if (e === 'NR') return i + 1; if (/^"[^"]*"$/.test(e)) return e.slice(1, -1); const x2 = e.match(/^\$(\d+)\s*\*\s*\$(\d+)$/); if (x2) return String((parseFloat(val(x2[1])) || 0) * (parseFloat(val(x2[2])) || 0)); throw bad; }).join(' '));
        }));
        if (sum) io.out((sum[5] ? sum[5] + ' ' : '') + total);
      },
      sort(a, io) {
        const [f, r] = opt('sort', a, 'nrhu', 'kt'); let all = []; inputs('sort', r, io, t => { all = all.concat(lines(t)); });
        const unitOf = x => { const m = x.trim().match(/^([\d.]+)([KMGT]?)/); return m ? m[1] * Math.pow(1024, ' KMGT'.indexOf(m[2] || ' ')) : 0; }, key = l => (f.k ? (f.t ? l.split(f.t) : l.trim().split(/\s+/)).slice(parseInt(f.k, 10) - 1).join(' ') : l);
        const num = x => parseFloat(x) || 0, cmp = (x, y) => (f.h ? unitOf(key(x)) - unitOf(key(y)) : f.n ? num(key(x)) - num(key(y)) : key(x).localeCompare(key(y))) || x.localeCompare(y);
        all.sort((x, y) => (f.r ? -cmp(x, y) : cmp(x, y))); (f.u ? [...new Set(all)] : all).forEach(l => io.out(l));
      },
      uniq(a, io) { const [f, r] = opt('uniq', a, 'cd'); inputs('uniq', r, io, t => { const g = []; lines(t).forEach(l => { const z = g[g.length - 1]; if (z && z[1] === l) z[0]++; else g.push([1, l]); }); g.filter(x => !f.d || x[0] > 1).forEach(x => io.out((f.c ? String(x[0]).padStart(7) + ' ' : '') + x[1])); }); },
      cut(a, io) { const [f, r] = opt('cut', a, '', 'dfc'); if (f.c) { const w = f.c.split(',').map(x => { const m = x.match(/^(\d*)(-?)(\d*)$/); if (!m || !(m[1] || m[3])) throw new Fail("cut: invalid byte or character list"); return [+(m[1] || 1), m[2] ? +(m[3] || Infinity) : +m[1]]; }); inputs('cut', r, io, t => lines(t).forEach(l => io.out([...l].filter((_, i) => w.some(z => i + 1 >= z[0] && i + 1 <= z[1])).join('')))); return; } if (!f.f) throw new Fail('cut: you must specify a list of bytes, characters, or fields'); const w = f.f.split(',').map(x => { const m = x.match(/^(\d*)(-?)(\d*)$/); if (!m || !(m[1] || m[3])) throw new Fail('cut: invalid field range'); return [+(m[1] || 1), m[2] ? +(m[3] || Infinity) : +m[1]]; }); inputs('cut', r, io, t => lines(t).forEach(l => { const d = f.d || '\t', c = l.split(d); io.out(c.length < 2 ? l : c.filter((_, i) => w.some(z => i + 1 >= z[0] && i + 1 <= z[1])).join(d)); })); },
      tee(a, io) { const [f, r] = opt('tee', a, 'a'); r.forEach(p => { try { write(p, io.in || '', f.a); } catch (e) { io.err('tee: ' + p + ': ' + e.message); io.code = 1; } }); io.raw(io.in || ''); },
      truncate(a, io) { const [f, r] = opt('truncate', a, '', 's'); if (f.s !== '0') throw new Fail('truncate: the simulator supports only -s 0'); r.forEach(p => wrap('truncate', 'cannot open', p, () => { need(p); write(p, ''); }, io)); },
      stat(a, io) { const [f, r] = opt('stat', a, '', 'c'); if (!f.c) throw new Fail("stat: the simulator needs -c, such as stat -c '%a %U %n' file"); r.forEach(p => wrap('stat', 'cannot statx', p, () => { const n = need(p); io.out(f.c.replace(/%([aAUGsn])/g, (_, k) => ({ a: (n.m & 0o7777).toString(8), A: mode(n), U: n.o, G: n.g, s: n.d ? 4096 : bytes(n), n: p }[k]))); }, io)); },
      chmod(a, io) {
        const R = a[0] === '-R'; if (R) a.shift(); const m = a.shift(); if (!a.length) throw new Fail('chmod: missing operand');
        const oct = /^[0-7]{3,4}$/.test(m), sy = m.split(',').map(x => x.match(/^([ugoa]*)([+=-])([rwx]*)$/)); if (!oct && sy.some(x => !x)) throw new Fail("chmod: invalid mode: '" + m + "'");
        a.forEach(p => wrap('chmod', 'cannot access', p, () => { const set = n => { if (s.user !== 'root' && s.user !== n.o) throw new Fail('changing permissions: Operation not permitted'); if (oct) { n.m = parseInt(m, 8); return; } sy.forEach(([, who, op, w]) => { const b = (w.includes('r') ? 4 : 0) | (w.includes('w') ? 2 : 0) | (w.includes('x') ? 1 : 0); [['u', 6], ['g', 3], ['o', 0]].forEach(([k, sh]) => { if (who && !who.includes(k) && !who.includes('a')) return; if (op === '+') n.m |= b << sh; else if (op === '-') n.m &= ~(b << sh); else n.m = (n.m & ~(7 << sh)) | (b << sh); }); }); }; const n = need(p); if (R) each(n, set, p); else set(n); }, io));
      },
      chown(a, io) {
        const R = a[0] === '-R'; if (R) a.shift(); const [u, g] = (a.shift() || '').split(':');
        if (u && s.users[u] === undefined) throw new Fail("chown: invalid user: '" + u + "'"); if (g && !s.groups[g]) throw new Fail("chown: invalid group: '" + u + ':' + g + "'"); if (!a.length) throw new Fail('chown: missing operand');
        a.forEach(p => { try { const n = need(p); if (s.user !== 'root') { io.err("chown: changing ownership of '" + p + "': Operation not permitted"); io.code = 1; return; } const set = x => { if (u) x.o = u; if (g) x.g = g; }; if (R) each(n, set, p); else set(n); } catch (e) { io.err("chown: cannot access '" + p + "': " + e.message); io.code = 1; } });
      },
      id(a, io) { const u = a[0] || s.user; if (s.users[u] === undefined) throw new Fail("id: '" + u + "': no such user"); const g = groupsOf(u); io.out('uid=' + s.users[u] + '(' + u + ') gid=' + s.groups[g[0]][0] + '(' + g[0] + ') groups=' + g.map(x => s.groups[x][0] + '(' + x + ')').join(',')); },
      groups(a, io) { const u = a[0] || s.user; if (s.users[u] === undefined) throw new Fail("groups: '" + u + "': no such user"); io.out((a[0] ? u + ' : ' : '') + groupsOf(u).join(' ')); },
      groupadd(a) { rootOnly('groupadd: Permission denied.\ngroupadd: cannot lock /etc/group; try again later.', 10); const g = a[0]; if (!/^[a-z][\w-]*$/.test(g || '')) throw new Fail('groupadd: give one group name in small letters'); if (s.groups[g]) throw new Fail("groupadd: group '" + g + "' already exists", 9); s.groups[g] = [nextId(), []]; },
      useradd(a) {
        rootOnly('useradd: Permission denied.\nuseradd: cannot lock /etc/passwd; try again later.'); const [f, r] = opt('useradd', a, 'mr', 'sG'), u = r[0];
        if (!/^[a-z][\w-]*$/.test(u || '')) throw new Fail('useradd: give one user name in small letters'); if (s.users[u] !== undefined) throw new Fail("useradd: user '" + u + "' already exists", 9);
        const extra = f.G ? f.G.split(',') : []; extra.forEach(g => { if (!s.groups[g]) throw new Fail("useradd: group '" + g + "' does not exist", 6); });
        const n = nextId(); s.users[u] = n; s.groups[u] = [n, []]; extra.forEach(g => s.groups[g][1].push(u));
        s.fs.c.etc.c.passwd.t += u + ':x:' + n + ':' + n + '::/home/' + u + ':' + (f.s || '/bin/sh') + '\n'; if (f.m) s.fs.c.home.c[u] = D(0o750, u, u);
      },
      usermod(a) { rootOnly('usermod: Permission denied.\nusermod: cannot lock /etc/passwd; try again later.'); const [f, r] = opt('usermod', a, 'a', 'G'), u = r[0]; if (!f.G) throw new Fail('usermod: the simulator supports usermod -aG group user'); if (s.users[u] === undefined) throw new Fail("usermod: user '" + u + "' does not exist", 6); f.G.split(',').forEach(g => { if (!s.groups[g]) throw new Fail("usermod: group '" + g + "' does not exist", 6); }); if (!f.a) Object.keys(s.groups).forEach(g => { s.groups[g][1] = s.groups[g][1].filter(x => x !== u); }); f.G.split(',').forEach(g => { if (!s.groups[g][1].includes(u)) s.groups[g][1].push(u); }); },
      userdel(a) { rootOnly('userdel: Permission denied.\nuserdel: cannot lock /etc/passwd; try again later.'); const [f, r] = opt('userdel', a, 'r'), u = r[0]; if (s.users[u] === undefined) throw new Fail("userdel: user '" + u + "' does not exist", 6); if (u === 'vagrant' || u === 'root') throw new Fail('userdel: user ' + u + ' is currently used by process 1', 8); delete s.users[u]; delete s.groups[u]; Object.values(s.groups).forEach(g => { g[1] = g[1].filter(x => x !== u); }); if (f.r) delete s.fs.c.home.c[u]; s.fs.c.etc.c.passwd.t = s.fs.c.etc.c.passwd.t.replace(new RegExp('^' + u + ':.*\n', 'm'), ''); },
      passwd(a, io) { io.note('The simulator does not use passwords. Never type a real password here.'); },
      sudo(a, io) {
        let u = 'root'; if (a[0] === '-u') { u = a[1]; a = a.slice(2); } if (!a.length) throw new Fail('usage: sudo command');
        if (!inGroup(s.user, 'sudo') && s.user !== 'root') throw new Fail(s.user + ' is not in the sudoers file.'); if (s.users[u] === undefined) throw new Fail('sudo: unknown user ' + u);
        if (a[0] === 'cd') throw new Fail('sudo: cd: command not found'); const old = s.user; s.user = u; try { call(a, io); } finally { s.user = old; }
      },
      ps(a, io) {
        const x = a.join(' '), sortBy = (x.match(/--sort=-(%cpu|%mem)/) || [])[1], full = /aux|-ef/.test(x);
        if (a.some(v => !/^(aux|-ef|--sort=-%(cpu|mem))$/.test(v))) throw new Fail('ps: the simulator supports ps, ps aux and ps aux --sort=-%cpu or --sort=-%mem');
        let p = s.procs.slice(); if (sortBy) { const k = sortBy.slice(1); p.sort((m, n) => n[k] - m[k]); }
        if (!full) { io.out('    PID TTY          TIME CMD'); io.out('   1204 pts/0    00:00:00 bash'); return; }
        io.out('USER         PID %CPU %MEM COMMAND'); p.forEach(q => io.out(q.user.padEnd(8) + String(q.pid).padStart(8) + ' ' + q.cpu.toFixed(1).padStart(4) + ' ' + q.mem.toFixed(1).padStart(4) + ' ' + q.cmd));
      },
      pgrep(a, io) { const [f, r] = opt('pgrep', a, 'af'), hit = s.procs.filter(p => (f.f || f.a ? p.cmd : p.cmd.split(' ')[0]).includes(r[0])); if (!hit.length) io.code = 1; hit.forEach(p => io.out(p.pid + (f.a ? ' ' + p.cmd : ''))); },
      kill(a, io) {
        let sig = '15'; if (a[0] && a[0][0] === '-') sig = a.shift().slice(1).replace(/^(SIG)?KILL$/, '9').replace(/^(SIG)?TERM$/, '15'); if (!['9', '15'].includes(sig)) throw new Fail('kill: the simulator supports -15 (TERM) and -9 (KILL)');
        if (!a.length) throw new Fail('kill: usage: kill [-s sigspec | -n signum | -sigspec] pid');
        a.forEach(v => { const p = s.procs.find(q => String(q.pid) === v), say = m => { io.err('bash: kill: ' + m); io.code = 1; }; if (!/^\d+$/.test(v)) return say(v + ': arguments must be process or job IDs'); if (!p) return say('(' + v + ') - No such process'); if (s.user !== 'root' && p.user !== s.user) return say('(' + v + ') - Operation not permitted'); if (p.pid === 1) return undefined; if (p.stubborn && sig === '15') { p.asked = true; return undefined; } s.procs = s.procs.filter(q => q !== p); if (p.unit && s.units[p.unit]) { const u = s.units[p.unit]; u.active = sig === '9' ? 'failed' : 'inactive'; u.pid = 0; u.why = ''; if (sig === '9' && u.def && /^Restart=(on-failure|always)$/m.test(u.def.raw)) { log(p.unit, 'systemd[1]', p.unit + '.service: Main process exited, code=killed, status=9/KILL', 'notice'); log(p.unit, 'systemd[1]', p.unit + '.service: Scheduled restart job, restart counter is at 1.'); start(p.unit, u); } } return undefined; });
      },
      free(a, io) { const m = s.procs.reduce((t, p) => t + p.mem, 0) / 100 * 1967 + 160; io.out('               total        used        free      shared  buff/cache   available'); io.out('Mem:           1.9Gi' + (Math.round(m) + 'Mi').padStart(12) + (Math.round(1967 - m - 420) + 'Mi').padStart(12) + '       1.0Mi       420Mi' + (Math.round(1967 - m) + 'Mi').padStart(12)); io.out('Swap:             0B          0B          0B'); },
      nproc(a, io) { io.out('2'); },
      uptime(a, io) { if (a.includes('-p')) return io.out('up 2 hours, 14 minutes'); const d = now(), l = Math.max(.02, s.procs.reduce((t, p) => t + p.cpu, 0) / 100); io.out(' ' + two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds()) + ' up  2:14,  1 user,  load average: ' + l.toFixed(2) + ', ' + (l * .8).toFixed(2) + ', ' + (l * .5).toFixed(2)); },
      systemctl(a, io) {
        const now_ = a.includes('--now'); a = a.filter(x => !/^--(now|no-pager)$/.test(x)); const v = a.shift(), names = a;
        if (v === 'daemon-reload') { rootOnly('Failed to reload daemon: Access denied'); Object.values(s.units).forEach(u => { if (u.def) { const f = asRoot(() => get(u.file)); if (f) { const n = Object.keys(s.units).find(x => s.units[x] === u); u.def = parseUnit(f.t, n.slice(n.indexOf('@') + 1)); u.desc = u.def.desc; } } }); return; }
        if (!['status', 'start', 'stop', 'restart', 'enable', 'disable', 'is-active', 'is-enabled', 'reload'].includes(v)) throw new Fail('systemctl: the simulator supports status, start, stop, restart, reload, enable, disable, is-active, is-enabled and daemon-reload');
        if (!names.length) throw new Fail('systemctl: name a service, such as ssh');
        names.forEach(x => {
          const q = unit(x); if (!q) { io.err(v === 'status' ? 'Unit ' + x.replace(/\.service$/, '') + '.service could not be found.' : 'Failed to ' + v + ' ' + x.replace(/\.service$/, '') + '.service: Unit ' + x.replace(/\.service$/, '') + '.service not found.'); io.code = v === 'status' ? 4 : 5; return; }
          const [n, u] = q; if (!/^(status|is-)/.test(v)) rootOnly('Failed to ' + v + ' ' + n + '.service: Access denied\nSee system logs and \'systemctl status ' + n + '.service\' for details.', 4);
          const up = ok => { if (!ok) { io.err('Job for ' + n + '.service failed because the control process exited with error code.\nSee "systemctl status ' + n + '.service" and "journalctl -xeu ' + n + '.service" for details.'); io.code = 1; } };
          if (changed(u) && !/^is-/.test(v)) io.err('Warning: The unit file, source configuration file or drop-ins of ' + n + ".service changed on disk. Run 'systemctl daemon-reload' to reload units.");
          if (v === 'is-active') { io.out(u.active); if (u.active !== 'active') io.code = 3; } else if (v === 'is-enabled') { io.out(u.enabled ? 'enabled' : 'disabled'); if (!u.enabled) io.code = 1; }
          else if (v === 'enable' || v === 'disable') { if (u.enabled !== (v === 'enable')) io.err(v === 'enable' ? 'Created symlink /etc/systemd/system/multi-user.target.wants/' + n + '.service → ' + u.file + '.' : 'Removed "/etc/systemd/system/multi-user.target.wants/' + n + '.service".'); u.enabled = v === 'enable'; if (now_) { if (v === 'enable') up(start(n, u)); else stop(n, u); } }
          else if (v === 'start') up(start(n, u)); else if (v === 'stop') stop(n, u); else if (v === 'restart') { stop(n, u); up(start(n, u)); }
          else if (v === 'reload') { if (!u.reload) { io.err('Failed to reload ' + n + '.service: Job type reload is not applicable for unit ' + n + '.service.'); io.code = 1; } else if (u.active !== 'active') { io.err(n + '.service is not active, cannot reload.'); io.code = 1; } else { const why = u.reload(); if (why) why.split('\n').forEach(x => log(n, n + '[' + u.pid + ']', x, 'err')); up(!why); } }
          else {
            const mark = { active: '●', failed: '×', inactive: '○' }[u.active], main = u.def ? u.def.exec : '/usr/sbin/' + n;
            io.out(mark + ' ' + n + '.service - ' + u.desc); io.out('     Loaded: loaded (' + u.file + '; ' + (u.enabled ? 'enabled' : 'disabled') + '; preset: enabled)');
            io.out('     Active: ' + (u.active === 'active' ? 'active (running)' : u.active === 'failed' ? 'failed (Result: ' + (u.why ? 'exit-code' : 'signal') + ')' : 'inactive (dead)'));
            if (u.active === 'active') io.out('   Main PID: ' + u.pid + ' (' + main.split(' ')[0].split('/').pop() + ')'); else if (u.why) io.out('   Main PID: ' + u.pid + ' (code=exited, status=' + u.why + ')');
            const j = s.journal.filter(e => e.unit === n).slice(-5); if (j.length) io.out('\n' + j.map(e => e.text).join('\n')); if (u.active !== 'active') io.code = 3;
          }
        });
      },
      journalctl(a, io) {
        const [f] = opt('journalctl', a.filter(x => x !== '--no-pager'), 'fxe', 'unp'); let j = s.journal.filter(e => !f.u || e.unit === f.u.replace(/\.service$/, '')); if (f.p) { if (!/^(err|error|3)$/.test(f.p)) throw new Fail('journalctl: the simulator supports only -p err'); j = j.filter(e => e.pri === 'err'); }
        if (f.n) j = j.slice(-Number(f.n)); if (!j.length) io.out('-- No entries --'); j.forEach(e => io.out(e.text)); if (f.f) io.note('The real command keeps waiting for new lines. Press Ctrl+C there to stop.');
      },
      logger(a) { log('', s.user + '[' + s.nextPid + ']', a.join(' ')); s.fs.c.var.c.log.c.syslog.t += s.journal[s.journal.length - 1].text + '\n'; },
      apt(a, io) {
        const v = a[0], names = a.slice(1).filter(x => x[0] !== '-'), lock = () => rootOnly('E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?', 100);
        if (v === 'update') { lock(); s.updated = true; io.out('Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nReading package lists... Done\nBuilding dependency tree... Done\nAll packages are up to date.'); }
        else if (v === 'upgrade') { lock(); io.out('Reading package lists... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.'); }
        else if (v === 'list') Object.keys(s.pkgs).sort().forEach(k => io.out(k + '/noble,now ' + s.pkgs[k] + ' amd64 [installed]'));
        else if (v === 'install') { lock(); io.out('Reading package lists... Done\nBuilding dependency tree... Done'); names.forEach(n => { if (s.pkgs[n]) { io.out(n + ' is already the newest version (' + s.pkgs[n] + ').'); return; } if (!PKGS[n] || !s.updated) { io.err('E: Unable to locate package ' + n); io.code = 100; return; } s.pkgs[n] = PKGS[n][0]; io.out('The following NEW packages will be installed:\n  ' + n + '\nUnpacking ' + n + ' (' + PKGS[n][0] + ') ...\nSetting up ' + n + ' (' + PKGS[n][0] + ') ...'); if (hooks[n]) asRoot(hooks[n]); }); }
        else if (v === 'remove' || v === 'purge') { lock(); names.forEach(n => { if (!s.pkgs[n]) { io.out("Package '" + n + "' is not installed, so not removed"); return; } if (!PKGS[n]) throw new Fail('apt: the simulator keeps ' + n + ', because it needs it'); if (s.units[n]) { stop(n, s.units[n]); delete s.units[n]; } delete s.pkgs[n]; io.out('The following packages will be REMOVED:\n  ' + n + '\nRemoving ' + n + ' (' + PKGS[n][0] + ') ...'); }); }
        else throw new Fail('apt: the simulator supports update, upgrade, install, remove and list --installed');
      },
      which(a, io) { a.forEach(n => { if (PKGS[n] ? s.pkgs[n] : HELP[n] || ['nano', 'less', 'top', 'python3', 'vim'].includes(n)) { if (!['cd', 'help', 'history'].includes(n)) { io.out('/usr/bin/' + n); return; } } io.code = 1; }); },
      df(a, io) { const [f, r] = opt('df', a, 'hiT'); if (r[0]) need(r[0]); if (f.i) { io.out('Filesystem      Inodes  IUsed   IFree IUse% Mounted on\n/dev/sda1      1966080  84211 1881869    5% /'); return; } const used = Math.min(usedDisk(), G30), pc = Math.ceil(used / G30 * 100), h = x => (f.h ? human(x) : String(Math.round(x / 1024))); io.out('Filesystem      Size  Used Avail Use% Mounted on'); io.out('/dev/sda1  ' + h(G30).padStart(9) + ' ' + h(used).padStart(5) + ' ' + h(G30 - used).padStart(5) + ' ' + (pc + '%').padStart(4) + ' /'); if (!r[0]) io.out('tmpfs      ' + h(984 * 1048576).padStart(9) + ' ' + h(0).padStart(5) + ' ' + h(984 * 1048576).padStart(5) + '   0% /dev/shm'); },
      du(a, io) { const [f, r] = opt('du', a.map(x => x.replace(/^--max-depth=/, '-d')), 'sh', 'd'); (r.length ? r : ['.']).forEach(p => { let n; try { n = need(p); } catch (e) { io.err("du: cannot access '" + p + "': " + e.message); io.code = 1; return; } const show = (x, q) => io.out((f.h ? human(blocks(x)) : blocks(x) / 1024) + '\t' + q), max = f.s ? 0 : f.d === undefined ? 99 : Number(f.d); (function go(x, q, k) { if (x.d && k < max) { if (!can(x, 4)) { io.err("du: cannot read directory '" + q + "': Permission denied"); io.code = 1; } else Object.keys(x.c).sort().forEach(z => { if (x.c[z].d) go(x.c[z], q.replace(/\/$/, '') + '/' + z, k + 1); }); } show(x, q); })(n, p, 0); }); },
      tar(a, io) {
        if (a[0] === '-C' && a.length > 2) { const to = a.splice(0, 2); a.splice(2, 0, ...to); } // the folder may also come first
        const m = (a.shift() || '').replace(/^-/, ''), file = a.shift(); if (!/^[cxt]z?v?f$/.test(m) || !file) throw new Fail('tar: the simulator supports -czf, -tzf and -xzf');
        if (m[0] === 'c') { if (a[0] === '-C') { s.tmpcwd = s.cwd; s.cwd = abs(a[1]); a = a.slice(2); } try { const ar = a.map(p => [p.replace(/^\/+/, ''), copy(need(p))]); if (a.some(p => p[0] === '/')) io.err("tar: Removing leading `/' from member names"); if (s.tmpcwd) { s.cwd = s.tmpcwd; delete s.tmpcwd; } write(file, '(simulated compressed data)\n'); get(file).ar = ar; } catch (e) { if (s.tmpcwd) { s.cwd = s.tmpcwd; delete s.tmpcwd; } throw new Fail('tar: ' + e.message + '\ntar: Exiting with failure status due to previous errors', 2); } return; }
        const n = get(file); if (!n || !n.ar) throw new Fail(n ? 'gzip: stdin: not in gzip format\ntar: Child returned status 1' : 'tar: ' + file + ': Cannot open: No such file or directory', 2);
        if (m[0] === 't') n.ar.forEach(([p, x]) => each(x, (y, q) => io.out(q + (y.d ? '/' : '')), p.replace(/\/$/, ''))); else { const to = a[0] === '-C' ? a[1] : '.'; n.ar.forEach(([p, x]) => { cmds.mkdir(['-p', to + '/' + (p.replace(/\/$/, '').split('/').slice(0, -1).join('/') || '.')], io); const [d, k] = parent(to + '/' + p, true); d.c[k] = copy(x); }); }
      },
      'ssh-keygen'(a, io) { const [f] = opt('ssh-keygen', a, '', 'tfNC'); if (f.t && f.t !== 'ed25519') throw new Fail('ssh-keygen: the simulator supports only -t ed25519'); const p = f.f || home() + '/.ssh/id_ed25519'; if (get(p)) { io.err(p + ' already exists. The simulator keeps the old key.'); io.code = 1; return; } write(p, 'SIMULATED PRIVATE KEY. NOT A REAL KEY.\n'); get(p).m = 0o600; write(p + '.pub', 'ssh-ed25519 SIMULATED-NOT-A-REAL-KEY ' + (f.C || s.user + '@' + s.host) + '\n'); io.out('Generating public/private ed25519 key pair.\nYour identification has been saved in ' + p + '\nYour public key has been saved in ' + p + '.pub'); io.note('The real command also asks for a passphrase. Use one on real servers.'); },
      'ssh-copy-id'(a, io) { const h = remote(a[a.length - 1], 'ssh-copy-id'); if (!get(home() + '/.ssh/id_ed25519.pub')) throw new Fail('/usr/bin/ssh-copy-id: ERROR: No identities found'); s.known = true; io.out('Number of key(s) added: 1\n\nNow try logging into the machine, with:   "ssh ' + h + '"'); },
      ssh(a, io) {
        const h = remote(a[0], 'ssh'), k = home() + '/.ssh/id_ed25519', n = get(k);
        if (n && n.m & 0o077) { io.err('@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\n@         WARNING: UNPROTECTED PRIVATE KEY FILE!          @\n@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\nPermissions 0' + n.m.toString(8) + " for '" + k + "' are too open.\nThis private key will be ignored."); }
        if (!n || n.m & 0o077 || !s.known) throw new Fail(h + ': Permission denied (publickey).', 255);
        const c = a.slice(1).join(' '); if (c === 'hostname') io.out('backup'); else if (c === 'whoami') io.out('vagrant'); else if (c === 'uptime') io.out(' 10:12:44 up 5 days,  3:02,  0 users,  load average: 0.01, 0.02, 0.00'); else if (['curl', 'nc'].includes(a[1])) { s.from = 'backup'; try { cmds[a[1]](a.slice(2), io); } finally { s.from = ''; } } else io.note('You are connected. The simulator can only run hostname, whoami, uptime, curl or nc there, such as: ssh ' + h + ' hostname');
      },
      crontab(a, io) {
        if (a[0] === '-l') { if (!s.crontab) throw new Fail('no crontab for ' + s.user); io.raw(s.crontab); return; } if (a[0] === '-r') { s.crontab = ''; return; } if (a[0] === '-e') {
          if (!io.root.edit) { io.note('crontab -e opens an editor in the lesson page.'); return; }
          io.root.edit({ path: 'crontab', name: 'crontab', text: s.crontab || '# minute hour day-of-month month day-of-week command\n', isNew: !s.crontab, save(x) { try { cmds.crontab(['-'], { in: x === '' || x.endsWith('\n') ? x : x + '\n' }); return ''; } catch (e) { if (e instanceof Fail) return e.message; throw e; } } }); return;
        }
        let t; try { t = a[0] === '-' || !a[0] ? io.in : read(a[0]); } catch (e) { throw new Fail(a[0] + ': ' + e.message); }
        if (t === null) { io.note('crontab waits for text here. Use: crontab jobs.txt, or crontab -e'); return; } if (t && !t.endsWith('\n')) throw new Fail('new crontab file is missing newline before EOF, can\'t install.');
        lines(t).forEach((l, i) => { if (!l.trim() || l.trim()[0] === '#' || /^[A-Z_]+=/.test(l)) return; const c = l.trim().split(/\s+/), lim = [[0, 59, 'minute'], [0, 23, 'hour'], [1, 31, 'day-of-month'], [1, 12, 'month'], [0, 7, 'day-of-week']], no = w => { throw new Fail('"' + a[0] + '":' + i + ': bad ' + w + '\nerrors in crontab file, can\'t install.'); }; if (/^@(reboot|hourly|daily|weekly|monthly)$/.test(c[0])) { if (c.length < 2) no('command'); return; } lim.forEach((x, k) => { if (!c[k] || !c[k].split(',').every(z => { const m = z.match(/^(\*|\d+(?:-(\d+))?)(\/\d+)?$/); return m && (m[1] === '*' || (parseInt(m[1], 10) >= x[0] && Number(m[2] || parseInt(m[1], 10)) <= x[1])); })) no(x[2]); }); if (c.length < 6) no('command'); }); s.crontab = t;
      },
      bash(a, io) {
        const o = {}; let only = false; while (/^-[neux]+$/.test(a[0] || '')) { if (a[0].includes('n')) only = true; [...a[0].slice(1)].forEach(x => { if (x !== 'n') o[x] = true; }); a = a.slice(1); }
        if (!a[0]) { io.note('You are already using a pretend Bash.'); return; }
        if (a[0] === '-c') { if (a[1] === undefined) throw new Fail('bash: -c: option requires an argument', 2); io.code = shell.script(a[1], a[2] || 'bash', a.slice(3), io.ctx, o); return; }
        let t; try { t = read(a[0]); } catch (e) { throw new Fail('bash: ' + a[0] + ': ' + e.message, e.message === 'Permission denied' ? 126 : 127); }
        if (only) { const m = shell.check(t, a[0]); if (m) { io.err(m); io.code = 2; } return; }
        io.code = shell.script(t, a[0], a.slice(1), io.ctx, o);
      }
    };
    const hooks = {};
    const nextId = () => Math.max(...Object.values(s.users), ...Object.values(s.groups).map(g => g[0])) + 1;
    const groupsOf = u => [u].concat(Object.keys(s.groups).filter(g => g !== u && s.groups[g][1].includes(u)));
    function remote(h, name) { if (!/^\w+@[\w.-]+$/.test(h || '')) throw new Fail(name + ': use user@server, such as vagrant@backup'); const host = h.split('@')[1]; if (host !== 'backup' && host !== '192.168.56.20') throw new Fail('ssh: Could not resolve hostname ' + host + ': Name or service not known', 255); return h; }
    function ends(name, a, io) {
      a = a.map(x => x.replace(/^-(\d+)$/, '-n$1')); const [f, r] = opt(name, a, name === 'tail' ? 'f' : '', 'n'), k = parseInt(f.n || 10, 10); if (isNaN(k)) throw new Fail(name + ": invalid number of lines: '" + f.n + "'");
      inputs(name, r, io, (t, p) => { if (r.length > 1) io.out('==> ' + p + ' <=='); const l = lines(t), x = name === 'head' ? l.slice(0, k) : /^\+/.test(f.n || '') ? l.slice(Math.max(0, k - 1)) : k ? l.slice(-k) : []; if (x.length) io.raw(x.join('\n') + '\n'); }); if (f.f) io.note('The real command keeps waiting for new lines. Press Ctrl+C there to stop.');
    }
    function move(name, a, io) {
      const [f, r] = opt(name, a, name === 'cp' ? 'rRa' : 'f'); if (r.length < 2) throw new Fail(name + (r.length ? ": missing destination file operand after '" + r[0] + "'" : ': missing file operand'));
      const to = r.pop(), t = get(to); if (r.length > 1 && !(t && t.d)) throw new Fail(name + ": target '" + to + "': " + (t ? 'Not a directory' : 'No such file or directory'));
      r.forEach(p => {
        const bad = m => { io.err(name + ': ' + m); io.code = 1; }; let n; try { n = need(p); } catch (e) { return bad("cannot stat '" + p + "': " + e.message); }
        if (name === 'cp' && n.d && !f.r && !f.R && !f.a) return bad("-r not specified; omitting directory '" + p + "'"); if (name === 'cp' && !can(n, 4)) return bad("cannot open '" + p + "' for reading: Permission denied");
        const end = t && t.d ? to.replace(/\/$/, '') + '/' + split(p)[1] : to; if (abs(end) === abs(p)) return bad("'" + p + "' and '" + end + "' are the same file"); if (n.d && (abs(end) + '/').startsWith(abs(p) + '/')) return bad("cannot " + (name === 'cp' ? 'copy' : 'move') + " a directory, '" + p + "', into itself, '" + end + "'");
        try { const [d, k] = parent(end, true); if (name === 'mv') { const [d0, k0] = parent(p, true); delete d0.c[k0]; d.c[k] = n; } else d.c[k] = owned(copy(n)); } catch (e) { return bad((name === 'mv' ? "cannot move '" + p + "' to '" + end : "cannot create regular file '" + end) + "': " + e.message); } return undefined;
      });
    }
    // Starts a script file. The first line says which program reads it.
    function script(name, args, io, opts) {
      const bin = get(name); if (bin && bin.go) return hooks.goProgram(name, args, io, bin); if (bin && bin.gobin) return cmds[bin.gobin](args, io);
      const t = read(name), m = t.match(/^#!\s*(\S+)(?:\s+(\S+))?/), prog = m ? (m[1].endsWith('/env') ? m[2] || '' : m[1]).split('/').pop() : 'bash';
      if (prog === 'python3') return cmds.python3([name].concat(args), io);
      if (!/^(ba|da)?sh$/.test(prog)) throw new Fail('bash: ' + name + ': ' + (m[1].endsWith('/env') ? "/usr/bin/env: '" + prog + "': No such file or directory" : 'cannot execute: required file not found'), 127);
      io.code = shell.script(t, name, args, io.ctx, opts); return undefined;
    }
    function call(argv, io) {
      const name = argv[0], a = argv.slice(1);
      if (Object.prototype.hasOwnProperty.call(cmds, name) && (!PKGS[name] || s.pkgs[name])) return cmds[name](a, io);
      if (name.includes('/')) { let n; try { n = get(name); } catch (e) { throw new Fail('bash: ' + name + ': ' + e.message, 126); } if (!n) { const b = name.match(/^\/(?:usr\/)?s?bin\/([\w-]+)$/); if (b && cmds[b[1]]) return cmds[b[1]](a, io); throw new Fail('bash: ' + name + ': No such file or directory', 127); } if (n.d) throw new Fail('bash: ' + name + ': Is a directory', 126); if (!(s.user === 'root' ? n.m & 0o111 : can(n, 1))) throw new Fail('bash: ' + name + ': Permission denied', 126); if (!can(n, 4)) throw new Fail('bash: ' + name + ': Permission denied', 126); return script(name, a, io); }
      if (REAL.includes(name) && !PKGS[name] && !s.box) return io.note(name + ' is a real command, but the simulator does not have it. Use your practice server.');
      throw new Fail((s.user === 'root' ? 'sudo: ' : '') + name + ': command not found', 127);
    }

    const sim = {
      s, get: p => asRoot(() => { try { return get(p); } catch (e) { return null; } }), put(p, node) { asRoot(() => { const [d, k] = parent(p); d.c[k] = node; }); }, F, D, spawn, start: n => { const q = unit(n); start(q[0], q[1]); }, unit: n => (unit(n) || [])[1], log,
      prompt: () => s.user + '@' + s.host + ':' + (s.cwd === home() ? '~' : s.cwd.startsWith(home() + '/') ? '~' + s.cwd.slice(home().length) : s.cwd) + '$',
      // screen.edit opens the editor of the page, when there is one.
      run(line, screen) {
        const out = [], root = { clear: false, edit: screen && screen.edit };
        line = line.trim(); if (line) { s.history.push(line); shell.prompt(line, { o: x => out.push(['', x]), e: x => out.push(['e', x]), i: x => out.push(['i', x]), in: null, tty: true, root }); }
        return { clear: root.clear, lines: out, code: s.code, out: out.filter(x => !x[0]).map(x => x[1]).join(''), err: out.filter(x => x[0] === 'e').map(x => x[1]).join('') };
      }
    };
    const kit = { s, sim, Fail, F, D, abs, get, need, read, write, opt, lines, can, asRoot, rootOnly, now, two, log, start, stop, spawn, hooks, cmds, home, call, used: usedDisk };
    const shell = kit.shell = DQ.makeShell(kit); sim.shell = shell;
    DQ.simPacks.forEach(f => Object.assign(cmds, f(kit)));
    if (setup) setup(sim);
    return sim;
  };
})();
