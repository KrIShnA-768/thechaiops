/* ChaiOps simulator, part 2: a pretend network, firewall, Nginx and Apache.
   Loaded after sim.js. Nothing here opens a real connection. */
(function () {
  'use strict';
  const DQ = window.DQ, { HELP, PKGS } = DQ.simParts;
  Object.assign(HELP, {
    ln: 'Make a link to a file. ln -s /full/path/file /other/folder/', ip: 'Show addresses. ip a, ip -br a, ip route', ping: 'Test if a machine answers. -c 2', ss: 'Show open ports. -tln, -tlnp', nc: 'Test one port. nc -zv localhost 80', dig: 'Ask DNS. dig +short example.com, dig example.com MX', getent: 'Look up a name as programs do. getent hosts name',
    curl: 'Send a web request. -I -i -s -v -k -L -o -w -H, --cacert', ufw: 'Firewall. status, allow, deny, delete, enable, disable', nginx: 'Web server (install it first). nginx -t tests the settings', openssl: 'Make or read a certificate. openssl req -x509 ..., openssl x509 -in file -noout -subject -enddate',
    a2ensite: 'Turn on an Apache site', a2dissite: 'Turn off an Apache site', apache2ctl: 'apache2ctl configtest checks the Apache settings', ipcalc: 'Work out a subnet (install it first). ipcalc -b 192.168.56.10/24', sleep: 'Wait. The simulator skips the waiting'
  });
  Object.assign(PKGS, { apache2: ['2.4.58-1ubuntu8', 'apache2'], ipcalc: ['0.51-1', 'ipcalc'] });
  // Made-up answers for names that people often try. The addresses are reserved for examples.
  const ZONE = {
    'example.com': { A: ['203.0.113.10'], NS: ['ns1.example.net.', 'ns2.example.net.'], MX: ['10 mail.example.com.'], TXT: ['"This is a simulated record"'] },
    'www.example.com': { CNAME: ['example.com.'] }, 'mail.example.com': { A: ['203.0.113.25'] }
  };
  const PORTS = { 22: 'ssh', 53: 'domain', 80: 'http', 443: 'https', 5432: 'postgresql', 6379: 'redis', 8080: 'http-alt' };
  const REASON = { 200: 'OK', 301: 'Moved Permanently', 302: 'Moved Temporarily', 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found', 502: 'Bad Gateway', 503: 'Service Temporarily Unavailable' };
  const APPS = { OpenSSH: [22], 'Nginx Full': [80, 443], 'Nginx HTTP': [80], 'Nginx HTTPS': [443], Apache: [80] };
  const ME = ['127.0.0.1', '127.0.1.1', '10.0.2.15', '192.168.56.10'], BACKUP = '192.168.56.20';

  DQ.simPacks.push(k => {
    const { s, Fail, F, D, get, need, read, write, opt, lines, asRoot, rootOnly, now, two, log, hooks, cmds } = k;
    [['/etc/ssl', 0o755], ['/etc/ssl/certs', 0o755], ['/etc/ssl/private', 0o710]].forEach(x => k.sim.put(x[0], D(x[1], 'root', 'root')));
    s.ufw = { on: false, rules: [] }; s.from = ''; s.turn = {};
    const as = (user, f) => { const u = s.user; s.user = user; try { return f(); } finally { s.user = u; } };
    const have = (pkg, cmd) => { if (!s.pkgs[pkg]) throw new Fail(cmd + ': command not found', 127); };

    /* names and ports */
    function hostsFile(name) { for (const l of lines(asRoot(() => read('/etc/hosts')))) { const w = l.replace(/#.*/, '').trim().split(/\s+/); if (w.slice(1).includes(name)) return w[0]; } return null; }
    function dns(name, type) { const z = Object.prototype.hasOwnProperty.call(ZONE, name) ? ZONE[name] : null; if (!z) return null; if (z.CNAME && type !== 'CNAME') return [[name, 'CNAME', z.CNAME[0]]].concat(dns(z.CNAME[0].replace(/\.$/, ''), type) || []); return (z[type] || []).map(v => [name, type, v]); }
    function lookup(name) {
      if (/^\d+\.\d+\.\d+\.\d+$/.test(name)) return name.split('.').every(x => +x < 256) ? name : null;
      if (s.from === 'backup') return { localhost: '127.0.0.1', chaicart: ME[3], 'chaicart.test': ME[3], backup: '127.0.0.1' }[name] || null;
      const h = hostsFile(name); if (h) return h; if (/\.localhost$/.test(name)) return '127.0.0.1';
      const a = (dns(name, 'A') || []).filter(x => x[1] === 'A')[0]; return a ? a[2] : null;
    }
    function listening() {
      const out = [];
      Object.keys(s.units).forEach(n => {
        const u = s.units[n]; if (u.active !== 'active') return;
        const add = (port, addr, prog, x) => out.push(Object.assign({ port, addr, prog, unit: n, u }, x));
        const m = u.def && u.def.exec.match(/http\.server (\d+)(.*)$/);
        if (m) add(+m[1], /127\.0\.0\.1/.test(m[2]) ? '127.0.0.1' : '0.0.0.0', 'python3', { kind: 'py' });
        else if (u.api || (u.def && /\/api\.py\b/.test(u.def.exec))) add(8000, '127.0.0.1', 'python3', { kind: 'api' });
        else if (n === 'ssh') add(22, '0.0.0.0', 'sshd'); else if (n === 'postgresql') add(5432, '127.0.0.1', 'postgres'); else if (n === 'redis-server') add(6379, '127.0.0.1', 'redis-server');
        else if (u.conf) u.conf.ports.forEach(p => add(p, '0.0.0.0', n, { kind: n }));
      });
      if (k.dkPorts) out.push(...k.dkPorts());
      return out.sort((a, b) => a.port - b.port);
    }
    const linkTo = p => Object.assign(F(0o777, s.user, s.user, ''), { ln: p });
    const allowed = (port, ip) => { if (!s.ufw.on) return true; const r = s.ufw.rules.find(x => x.ports.includes(port) && (!x.from || x.from === ip)); return !!r && r.act === 'ALLOW'; };
    // Gives a listener, or the word "refused" or "timeout".
    function connect(ip, port) {
      if (s.from === 'backup' && ip === '127.0.0.1') return port === 22 ? { kind: 'ssh' } : 'refused';
      if (ME.includes(ip)) {
        // Docker writes its own firewall rules, so published ports go past ufw. This is the same on a real server.
        const open = listening().find(l => l.port === port && l.kind === 'dk' && (l.addr === '0.0.0.0' || (!s.from && ip.startsWith('127.')))); if (open) return open;
        if (s.from && !allowed(port, BACKUP)) return 'timeout';
        return listening().find(l => l.port === port && (l.addr === '0.0.0.0' || (!s.from && ip.startsWith('127.')))) || 'refused';
      }
      if (ip === BACKUP) return port === 22 ? { kind: 'ssh' } : 'refused';
      return ip === '203.0.113.10' && (port === 80 || port === 443) ? { kind: 'ext' } : 'timeout';
    }

    /* web answers */
    const stampLog = () => { const d = now(); return two(d.getDate()) + '/' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + '/' + d.getFullYear() + ':' + [d.getHours(), d.getMinutes(), d.getSeconds()].map(two).join(':'); };
    const mix = list => { // the order of Nginx for servers with a weight: evenly mixed. Spare servers get a number below 0.
      const on = list.map((x, i) => ({ i, w: x.w, c: 0, off: x.down || x.backup })).filter(x => !x.off), sum = on.reduce((t, x) => t + x.w, 0), out = []; for (let n = 0; n < Math.min(sum, 1000); n++) { on.forEach(x => { x.c += x.w; }); const b = on.reduce((p, x) => (x.c > p.c ? x : p)); b.c -= sum; out.push(b.i); }
      return out.concat(list.map((x, i) => (x.backup && !x.down ? -1 - i : 0)).filter(x => x < 0));
    };
    const append = (file, text) => asRoot(() => { try { write(file, text + '\n', true); } catch (e) { if (!(e instanceof Fail)) throw e; } });
    const page = (code, server) => '<html>\n<head><title>' + code + ' ' + REASON[code] + '</title></head>\n<body>\n<center><h1>' + code + ' ' + REASON[code] + '</h1></center>\n<hr><center>' + server + '</center>\n</body>\n</html>\n';
    function file(user, root, path, index) {
      return as(user, () => {
        try { let n = get(root + path); if (n && n.d) { if (!path.endsWith('/')) return [301, '']; n = index.map(i => get(root + path + i)).find(Boolean); if (!n) return [403, '']; } if (!n) return [404, '']; if (!k.can(n, 4)) return [403, '']; return [200, n.t]; } catch (e) { if (!(e instanceof Fail)) throw e; return [/Permission/.test(e.message) ? 403 : 404, '']; }
      });
    }
    const reply = (status, body, server, extra) => ({ status, reason: REASON[status] || 'OK', body, headers: [['Server', server]].concat(extra || []) });
    function python(l, q) {
      const r = file(l.u.def.user, l.u.def.wd || '/', q.path.split('?')[0], ['index.html']);
      if (!q.quiet) log(l.unit, 'python3[' + l.u.pid + ']', '127.0.0.1 - - [' + stampLog().replace(':', ' ') + '] "' + q.method + ' ' + q.path + ' HTTP/1.' + (q.via ? 0 : 1) + '" ' + r[0] + ' -');
      return Object.assign(reply(r[0], r[0] === 200 ? r[1] : 'Error code: ' + r[0] + '\nMessage: File not found.\n', 'SimpleHTTP/0.6 Python/3.12.3', [['Content-type', 'text/html']]), { proto: '1.0', reason: r[0] === 404 ? 'File not found' : REASON[r[0]] });
    }
    function nginx(l, q) {
      const conf = l.u.conf, name = 'nginx/1.24.0 (Ubuntu)', on = conf.servers.filter(x => x.listen.some(y => y.port === l.port)), v = on.find(x => x.names.includes(q.host)) || on.find(x => x.listen.some(y => y.port === l.port && y.def)) || on[0];
      const ssl = v.listen.some(y => y.port === l.port && y.ssl);
      const end = r => { if (!q.quiet) append('/var/log/nginx/access.log', (s.from ? BACKUP : '127.0.0.1') + ' - - [' + stampLog() + ' +0000] "' + q.method + ' ' + q.path + ' HTTP/1.1" ' + r.status + ' ' + r.body.length + ' "-" "curl/8.5.0"'); return r; };
      const err = m => { if (q.quiet) return; const d = now(); append('/var/log/nginx/error.log', d.getFullYear() + '/' + two(d.getMonth() + 1) + '/' + two(d.getDate()) + ' ' + [d.getHours(), d.getMinutes(), d.getSeconds()].map(two).join(':') + ' [error] ' + l.u.pid + '#' + l.u.pid + ': *1 ' + m + ', client: 127.0.0.1, server: ' + (v.names[0] || '_') + ', request: "' + q.method + ' ' + q.path + ' HTTP/1.1", ' + (m.includes('upstream') ? 'upstream: "http://' + q.up + q.path + '", ' : '') + 'host: "' + q.host + '"'); };
      const bad = (code, extra) => end(reply(code, page(code, name), name, extra));
      if (ssl && !q.tls) return Object.assign(end(reply(400, page(400, name).replace('<hr>', '<center>The plain HTTP request was sent to HTTPS port</center>\n<hr>'), name)), {});
      const path = q.path.split('?')[0], loc = v.locs.filter(x => x.exact ? x.path === path : path.startsWith(x.path)).sort((a, b) => (b.exact ? 1 : 0) - (a.exact ? 1 : 0) || b.path.length - a.path.length)[0] || {};
      const ret = v.ret || loc.ret;
      if (ret) { const fill = x => (x || '').replace(/\$host/g, q.host).replace(/\$request_uri/g, q.path).replace(/\\n/g, '\n'), c = +ret[0]; return c >= 300 && c < 400 ? bad(c, [['Location', fill(ret[1])]]) : end(reply(c, ret[1] === undefined ? page(c, name) : fill(ret[1]), name)); }
      if (loc.proxy) {
        const m = loc.proxy.match(/^http:\/\/([^/]+)(\/.*)?$/), up = conf.ups[m[1]] || [{ a: m[1], w: 1 }], all = mix(up), seq = all.filter(x => x >= 0), spare = all.filter(x => x < 0).map(x => -1 - x), tried = new Set(), len = seq.length || 1;
        const first = q.quiet ? 0 : (s.turn[m[1]] || 0) % len; if (!all.length) { q.up = m[1]; err('no live upstreams while connecting to upstream'); return bad(502); }
        for (let i = 0; i < seq.length + spare.length; i++) {
          const at = (first + i) % len, no = i < seq.length ? seq[at] : spare[i - seq.length]; if (tried.has(no)) continue; tried.add(no); const [h, p] = up[no].a.split(':'), ip = lookup(h), hit = ip ? connect(ip, +(p || 80)) : 'refused';
          if (typeof hit === 'object' && hit.kind) { if (!q.quiet) s.turn[m[1]] = at + 1; const r = serve(hit, Object.assign({}, q, { via: true, tls: false, host: h, path: m[2] ? m[2] + q.path.slice(loc.path.length) : q.path })); return end(Object.assign(r, { proto: '1.1', headers: [['Server', name]].concat(r.headers.slice(1)), reason: r.reason })); }
          q.up = ip + ':' + (p || 80); err('connect() failed (111: Connection refused) while connecting to upstream');
        }
        return bad(502);
      }
      const r = file('www-data', loc.root || v.root || '/usr/share/nginx/html', path, loc.index || v.index || ['index.html']), full = (loc.root || v.root || '') + path;
      if (r[0] === 200) return end(reply(200, r[1], name, [['Content-Type', 'text/html']].concat(loc.head || [], v.head || [])));
      if (r[0] === 403) err('"' + full + (full.endsWith('/') ? 'index.html' : '') + '" is forbidden (13: Permission denied)'); else if (r[0] === 404) err('open() "' + full + '" failed (2: No such file or directory)');
      return bad(r[0]);
    }
    function apache(l, q) {
      const name = 'Apache/2.4.58 (Ubuntu)', on = l.u.conf.sites.filter(x => x.port === l.port), v = on.find(x => x.names.includes(q.host)) || on[0], r = v ? file('www-data', v.root, q.path.split('?')[0], ['index.html']) : [404, ''];
      if (!q.quiet) append('/var/log/apache2/access.log', '127.0.0.1 - - [' + stampLog() + ' +0000] "' + q.method + ' ' + q.path + ' HTTP/1.1" ' + r[0] + ' ' + r[1].length + ' "-" "curl/8.5.0"');
      return reply(r[0], r[0] === 200 ? r[1] : '<html><head>\n<title>' + r[0] + ' ' + REASON[r[0]] + '</title>\n</head><body>\n<h1>' + REASON[r[0]] + '</h1>\n</body></html>\n', name, [['Content-Type', 'text/html']]);
    }
    function shopApi(l, q) { const [status, body] = k.api(q.path); if (!q.quiet) log(l.unit, 'python3[' + l.u.pid + ']', '127.0.0.1 - - [' + stampLog().replace(':', ' ') + '] "' + q.method + ' ' + q.path + ' HTTP/1.1" ' + status + ' -'); return Object.assign(reply(status, body, 'BaseHTTP/0.6 Python/3.12.3', [['Content-Type', 'application/json']]), { proto: '1.0' }); }
    const serve = (l, q) => (l.kind === 'dk' ? k.dkServe(l, q) : l.kind === 'api' ? shopApi(l, q) : l.kind === 'py' ? python(l, q) : l.kind === 'nginx' ? nginx(l, q) : l.kind === 'apache2' ? apache(l, q) : l.kind === 'ext' ? (q.path === '/' ? reply(200, '<h1>Example Domain</h1>\n', 'simulated', [['Content-Type', 'text/html']]) : reply(404, '<h1>Not Found</h1>\n', 'simulated')) : { junk: true });
    // Sends one request. Gives { err: [code, text] } or an answer.
    function fetchUrl(url, o) {
      if (s.box && s.box.nets && s.box.nets.host && k.onHost) return k.onHost(() => fetchUrl(url, o));
      o = o || {}; const m = url.match(/^(?:(https?):\/\/)?([^/:?]+)(?::(\d+))?(\/.*)?$/); if (!m) return { err: [3, 'URL rejected: Malformed input to a URL function'] };
      const tls = m[1] === 'https', port = +(m[3] || (tls ? 443 : 80)), box = s.box && k.boxNet(m[2], port), ip = box ? (box === 'dns' ? null : box.ip || '172.17.0.1') : lookup(m[2]); if (!ip) return { err: [6, 'Could not resolve host: ' + m[2]] };
      const l = box || connect(ip, port), host = o.host || m[2];
      if (l === 'refused') return { ip, port, err: [7, 'Failed to connect to ' + m[2] + ' port ' + port + " after 0 ms: Couldn't connect to server"] };
      if (l === 'timeout') return { ip, port, err: [28, 'Failed to connect to ' + m[2] + ' port ' + port + ' after 10002 ms: Timeout was reached'] };
      if (tls && l.kind !== 'ext') {
        const v = l.kind === 'nginx' && l.u.conf.servers.find(x => x.listen.some(y => y.port === port && y.ssl)); if (!v) return { ip, port, err: [35, 'OpenSSL/3.0.13: error:0A00010B:SSL routines::wrong version number'] };
        const good = o.ca && o.ca === v.certText, names = ((v.certText || '').match(/SAN=(\S*)/) || [])[1];
        if (!o.insecure && !good) return { ip, port, err: [60, 'SSL certificate problem: self-signed certificate'] };
        if (!o.insecure && !(names || '').split(',').includes(m[2])) return { ip, port, err: [60, "SSL: no alternative certificate subject name matches target host name '" + m[2] + "'"] };
      }
      const r = serve(l, { host, path: m[4] || '/', method: o.method || 'GET', body: o.body, tls, quiet: o.quiet });
      if (r.reset) return { ip, port, err: [56, 'Recv failure: Connection reset by peer'] }; if (r.empty) return { ip, port, err: [52, 'Empty reply from server'] };
      return r.junk ? { ip, port, err: [1, 'Received HTTP/0.9 when not allowed'] } : Object.assign(r, { ip, port });
    }
    k.sim.fetch = (url, o) => fetchUrl(url, Object.assign({ quiet: true }, o)); k.sim.outside = f => { s.from = 'backup'; try { return f(); } finally { s.from = ''; } }; k.sim.listening = listening;

    /* Nginx settings */
    const KNOWN = { server: 0, location: 0, upstream: 0, listen: [1, 9], server_name: [1, 99], root: [1, 1], index: [1, 9], proxy_pass: [1, 1], proxy_set_header: [2, 2], return: [1, 2], try_files: [2, 9], ssl_certificate: [1, 1], ssl_certificate_key: [1, 1], ssl_protocols: [1, 9], access_log: [1, 9], error_log: [1, 9], add_header: [2, 3], expires: [1, 2], least_conn: [0, 0], zone: [1, 2], client_max_body_size: [1, 1], proxy_connect_timeout: [1, 1], proxy_read_timeout: [1, 1] };
    function parseNginx(text, name) {
      const T = []; let line = 1, m; const re = /\s+|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[{};]|[^\s{};"']+/g;
      while ((m = re.exec(text))) { if (!/^(\s|#)/.test(m[0])) T.push([/^["']/.test(m[0]) ? m[0].slice(1, -1) : m[0], line, /^["']/.test(m[0])]); line += (m[0].match(/\n/g) || []).length; }
      const die = (x, n) => { throw new Fail('nginx: [emerg] ' + x + ' in ' + name + ':' + n); }; let i = 0;
      const block = (up, inUp) => {
        const out = []; let w = [];
        for (;;) {
          const t = T[i++]; if (!t) { if (up || w.length) die('unexpected end of file, expecting ' + (w.length ? '";" or "}"' : '"}"'), line); return out; }
          const op = !t[2] && '{};'.includes(t[0]) ? t[0] : '';
          if (!op) { w.push(t); continue; }
          if (op === '}') { if (w.length || !up) die('unexpected "}"', t[1]); return out; }
          if (!w.length) die('unexpected "' + op + '"', t[1]);
          const d = w[0][0], a = w.slice(1).map(x => x[0]); w = [];
          if (!Object.prototype.hasOwnProperty.call(KNOWN, d)) die('unknown directive "' + d + '"', t[1]);
          if (op === '{') { if (KNOWN[d]) die('directive "' + d + '" is not terminated by ";"', t[1]); out.push({ d, a, line: t[1], in: block(true, d === 'upstream') }); } else { if (!KNOWN[d] && !(d === 'server' && inUp)) die('directive "' + d + '" has no opening "{"', t[1]); if (KNOWN[d] && (a.length < KNOWN[d][0] || a.length > KNOWN[d][1])) die('invalid number of arguments in "' + d + '" directive', t[1]); if (!up) die('"' + d + '" directive is not allowed here', t[1]); out.push({ d, a, line: t[1] }); }
        }
      };
      return block(false, false).map(x => Object.assign(x, { file: name }));
    }
    const confFiles = (dir, re) => asRoot(() => { const n = get(dir); return n && n.d ? Object.keys(n.c).filter(f => re.test(f)).sort().map(f => { const x = get(dir + '/' + f); if (!x) throw new Fail(dir.includes('nginx') ? 'nginx: [emerg] open() "' + dir + '/' + f + '" failed (2: No such file or directory) in /etc/nginx/nginx.conf:60' : 'apache2: Could not open configuration file ' + dir + '/' + f + ': No such file or directory'); return [dir + '/' + f, x.t]; }) : []; });
    function loadNginx() {
      const top = confFiles('/etc/nginx/conf.d', /\.conf$/).concat(confFiles('/etc/nginx/sites-enabled', /./)).flatMap(f => parseNginx(f[1], f[0])), conf = { servers: [], ups: {}, ports: [] };
      const die = (x, b, n) => { throw new Fail('nginx: [emerg] ' + x + ' in ' + b.file + ':' + n.line); };
      top.forEach(b => { if (b.d === 'upstream') { conf.ups[b.a[0]] = b.in.filter(x => x.d === 'server').map(x => { const o = { a: x.a[0], w: 1 }; x.a.slice(1).forEach(y => { const w = y.match(/^weight=(\d+)$/); if (w && +w[1] > 0) o.w = +w[1]; else if (y === 'down' || y === 'backup') o[y] = true; else if (!/^(max_fails|max_conns)=\d+$|^fail_timeout=\d+\w*$/.test(y)) die('invalid parameter "' + y + '"', b, x); }); return o; }); if (!conf.ups[b.a[0]].length) die('no servers are inside upstream', b, b); } });
      top.forEach(b => {
        if (b.d !== 'server') { if (b.d === 'location') die('"location" directive is not allowed here', b, b); return; }
        const v = { listen: [], names: [], locs: [], head: [] };
        const common = (x, o) => { if (x.d === 'root') o.root = x.a[0].replace(/\/$/, ''); if (x.d === 'index') o.index = x.a; if (x.d === 'return') o.ret = x.a; if (x.d === 'add_header') (o.head = o.head || []).push([x.a[0], x.a[1]]); };
        b.in.forEach(x => {
          common(x, v);
          if (x.d === 'listen') { if (x.a[0].startsWith('[')) return; const p = +x.a[0].split(':').pop(); if (!p || p > 65535) die('invalid port in "' + x.a[0] + '" of the "listen" directive', b, x); x.a.slice(1).forEach(y => { if (!/^(ssl|default_server|http2|reuseport|proxy_protocol|\w+=.*)$/.test(y)) die('invalid parameter "' + y + '"', b, x); }); v.listen.push({ port: p, ssl: x.a.includes('ssl'), def: x.a.includes('default_server') }); }
          if (x.d === 'server_name') v.names.push(...x.a); if (x.d === 'ssl_certificate') v.cert = x.a[0]; if (x.d === 'ssl_certificate_key') v.key = x.a[0];
          if (x.d === 'location') { const o = { path: x.a[x.a.length - 1], exact: x.a[0] === '=' }; x.in.forEach(y => { common(y, o); if (y.d === 'proxy_pass') { const h = (y.a[0].match(/^http:\/\/([^/:]+)/) || [])[1]; if (!h) die('invalid URL prefix', b, y); if (!conf.ups[h] && !lookup(h)) die('host not found in upstream "' + h + '"', b, y); o.proxy = y.a[0]; } }); v.locs.push(o); }
        });
        if (!v.listen.length) v.listen.push({ port: 80 });
        if (v.listen.some(x => x.ssl)) [['cert', 'certificate'], ['key', 'certificate key']].forEach(([w, t]) => { if (!v[w]) die('no "ssl_certificate" is defined for the "listen ... ssl" directive', b, b); const n = asRoot(() => get(v[w])); if (!n) throw new Fail('nginx: [emerg] cannot load ' + t + ' "' + v[w] + '": BIO_new_file() failed (SSL: error:80000002:system library::No such file or directory)'); if (w === 'cert') v.certText = n.t; });
        conf.servers.push(v); v.listen.forEach(x => { if (!conf.ports.includes(x.port)) conf.ports.push(x.port); });
      });
      return conf;
    }
    /* Apache settings */
    const APACHE = ['ServerName', 'ServerAlias', 'ServerAdmin', 'DocumentRoot', 'ErrorLog', 'CustomLog', 'Require', 'Options', 'AllowOverride'];
    function loadApache() {
      const conf = { ports: [], sites: [] };
      lines(asRoot(() => read('/etc/apache2/ports.conf'))).forEach((l, i) => { const w = l.trim().split(/\s+/); if (w[0] === 'Listen') conf.ports.push(+w[1]); else if (w[0] && w[0][0] !== '#') throw new Fail('AH00526: Syntax error on line ' + (i + 1) + " of /etc/apache2/ports.conf:\nInvalid command '" + w[0] + "', perhaps misspelled or defined by a module not included in the server configuration"); });
      confFiles('/etc/apache2/sites-enabled', /\.conf$/).forEach(([f, t]) => {
        let v = null, open = [];
        lines(t).forEach((l, i) => {
          const x = l.trim(), bad = m => { throw new Fail('AH00526: Syntax error on line ' + (i + 1) + ' of ' + f + ':\n' + m); }; if (!x || x[0] === '#') return;
          const o = x.match(/^<(\w+)\s*([^>]*)>$/), c = x.match(/^<\/(\w+)>$/);
          if (o) { if (!['VirtualHost', 'Directory'].includes(o[1])) bad("Invalid command '<" + o[1] + "'"); open.push(o[1]); if (o[1] === 'VirtualHost') { v = { port: +(o[2].split(':')[1] || 80), names: [], root: '/var/www/html' }; conf.sites.push(v); } return; }
          if (c) { if (open.pop() !== c[1]) bad('</' + c[1] + '> without matching <' + c[1] + '> section'); return; }
          const w = x.split(/\s+/); if (!APACHE.includes(w[0])) bad("Invalid command '" + w[0] + "', perhaps misspelled or defined by a module not included in the server configuration");
          if (v && (w[0] === 'ServerName' || w[0] === 'ServerAlias')) v.names.push(...w.slice(1)); if (v && w[0] === 'DocumentRoot') v.root = w[1].replace(/^"|"$/g, '').replace(/\/$/, '');
        });
        if (open.length) throw new Fail('AH00526: Syntax error in ' + f + ':\n<' + open[0] + '> was not closed.');
      });
      return conf;
    }
    const taken = (name, ports) => listening().find(l => ports.includes(l.port) && l.unit !== name);
    const mkdir = (p, o, g, m) => k.sim.put(p, D(m || 0o755, o || 'root', g || 'root'));
    const web = (name, desc, load) => {
      const u = s.units[name] = { desc, active: 'inactive', enabled: true, pid: 0, file: '/usr/lib/systemd/system/' + name + '.service' };
      const go = again => { let c; try { c = load(); } catch (e) { if (!(e instanceof Fail)) throw e; return e.message; } const t = taken(name, c.ports); if (t) return name === 'nginx' ? 'nginx: [emerg] bind() to 0.0.0.0:' + t.port + ' failed (98: Address already in use)' : '(98)Address already in use: AH00072: make_sock: could not bind to address 0.0.0.0:' + t.port; u.conf = c; if (again) log(name, 'systemd[1]', 'Reloaded ' + name + '.service - ' + desc + '.'); return ''; };
      u.check = () => go(false); u.reload = () => go(true); k.start(name, u);
    };
    hooks.nginx = () => {
      if (!get('/etc/nginx')) {
        mkdir('/etc/nginx'); mkdir('/etc/nginx/conf.d'); mkdir('/etc/nginx/sites-available'); mkdir('/etc/nginx/sites-enabled');
        k.sim.put('/etc/nginx/nginx.conf', F(0o644, 'root', 'root', '# The main file. It includes conf.d/*.conf and sites-enabled/*\n'));
        const d = F(0o644, 'root', 'root', 'server {\n    listen 80 default_server;\n    root /var/www/html;\n    index index.html index.nginx-debian.html;\n    server_name _;\n    location / {\n        try_files $uri $uri/ =404;\n    }\n}\n');
        k.sim.put('/etc/nginx/sites-available/default', d); k.sim.put('/etc/nginx/sites-enabled/default', linkTo('/etc/nginx/sites-available/default'));
        if (!get('/var/www/html')) mkdir('/var/www/html'); k.sim.put('/var/www/html/index.nginx-debian.html', F(0o644, 'root', 'root', '<h1>Welcome to nginx!</h1>\n'));
        mkdir('/var/log/nginx', 'root', 'adm'); ['access.log', 'error.log'].forEach(f => k.sim.put('/var/log/nginx/' + f, F(0o640, 'www-data', 'adm', '')));
      }
      web('nginx', 'A high performance web server and a reverse proxy server', loadNginx);
    };
    hooks.apache2 = () => {
      if (!get('/etc/apache2')) {
        mkdir('/etc/apache2'); mkdir('/etc/apache2/sites-available'); mkdir('/etc/apache2/sites-enabled'); k.sim.put('/etc/apache2/ports.conf', F(0o644, 'root', 'root', '# Ports that Apache listens on\nListen 80\n'));
        const d = F(0o644, 'root', 'root', '<VirtualHost *:80>\n    DocumentRoot /var/www/html\n    ErrorLog ${APACHE_LOG_DIR}/error.log\n    CustomLog ${APACHE_LOG_DIR}/access.log combined\n</VirtualHost>\n');
        k.sim.put('/etc/apache2/sites-available/000-default.conf', d); k.sim.put('/etc/apache2/sites-enabled/000-default.conf', linkTo('/etc/apache2/sites-available/000-default.conf'));
        if (!get('/var/www/html')) mkdir('/var/www/html'); k.sim.put('/var/www/html/index.html', F(0o644, 'root', 'root', '<h1>Apache2 Default Page: It works!</h1>\n'));
        mkdir('/var/log/apache2', 'root', 'adm', 0o750); ['access.log', 'error.log'].forEach(f => k.sim.put('/var/log/apache2/' + f, F(0o640, 'root', 'adm', '')));
      }
      web('apache2', 'The Apache HTTP Server', loadApache);
    };

    const ruleOf = a => {
      a = a.filter(x => x !== 'proto' && x !== 'tcp'); let from = '';
      if (a[0] === 'from') { from = a[1]; if (!/^\d+\.\d+\.\d+\.\d+$/.test(from) || a.slice(2, 5).join(' ') !== 'to any port') throw new Fail('ERROR: Wrong number of arguments', 1); a = [a[5]]; }
      const t = a.join(' '); if (APPS[t]) return { to: t, ports: APPS[t], from }; const m = t.match(/^(\d+)(\/tcp|\/udp)?$/) || ({ ssh: ['', '22', '/tcp'], http: ['', '80', '/tcp'], https: ['', '443', '/tcp'] })[t];
      if (!m) throw new Fail(/^[A-Z]/.test(t) ? "ERROR: Could not find a profile matching '" + t + "'" : "ERROR: Could not find a profile matching '" + t + "'", 1); if (+m[1] > 65535 || +m[1] < 1) throw new Fail('ERROR: Bad port', 1); return { to: m[1] + (m[2] || ''), ports: [+m[1]], from };
    };
    const same = (x, y) => x.to === y.to && x.from === y.from;

    return {
      ln(a, io) {
        const [f, r] = opt('ln', a, 'sf'); if (!f.s || r.length !== 2) throw new Fail('ln: the simulator supports ln -s /full/path/file /other/folder/');
        if (r[0][0] !== '/') throw new Fail('ln: the simulator needs the full path of the file, starting with /'); const t = get(r[1]), end = t && t.d ? r[1].replace(/\/$/, '') + '/' + r[0].split('/').pop() : r[1], i = end.lastIndexOf('/');
        const bad = m => { throw new Fail("ln: failed to create symbolic link '" + end + "': " + m); }, dir = get(i < 0 ? '.' : end.slice(0, i) || '/'); if (!dir) bad('No such file or directory'); if (dir.c[end.slice(i + 1)] && !f.f) bad('File exists'); if (!k.can(dir, 2)) bad('Permission denied'); dir.c[end.slice(i + 1)] = linkTo(r[0]);
      },
      sleep(a) { const n = parseFloat(a[0]); if (isNaN(n)) throw new Fail('sleep: missing operand'); s.skew += Math.min(n, 86400); },
      ip(a, io) {
        const t = a.join(' ');
        if (/^-br (a|addr|address)$/.test(t)) io.out('lo               UNKNOWN        127.0.0.1/8\neth0             UP             10.0.2.15/24\neth1             UP             192.168.56.10/24');
        else if (/^(a|addr|address)( show)?$/.test(t)) io.out('1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    inet 10.0.2.15/24 brd 10.0.2.255 scope global dynamic eth0\n3: eth1: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    inet 192.168.56.10/24 brd 192.168.56.255 scope global eth1');
        else if (/^(r|route)( show)?$/.test(t)) io.out('default via 10.0.2.2 dev eth0\n10.0.2.0/24 dev eth0 proto kernel scope link src 10.0.2.15\n192.168.56.0/24 dev eth1 proto kernel scope link src 192.168.56.10');
        else throw new Fail('ip: the simulator supports ip a, ip -br a and ip route');
      },
      ping(a, io) {
        const [f, r] = opt('ping', a, '', 'cW'), n = Math.min(+f.c || 0, 10); if (!r[0]) throw new Fail('ping: usage error: Destination address required'); if (!n) throw new Fail('ping: the real command runs until Ctrl+C. Here, add -c 2');
        const ip = lookup(r[0]); if (!ip) throw new Fail('ping: ' + r[0] + ': Name or service not known', 2); const ok = ME.includes(ip) || ip === BACKUP || ip === '203.0.113.10' || ip === '10.0.2.2', near = /^(192\.168\.56|10\.0\.2)\./.test(ip);
        io.out('PING ' + r[0] + ' (' + ip + ') 56(84) bytes of data.'); for (let i = 1; i <= n; i++) { if (ok) io.out('64 bytes from ' + ip + ': icmp_seq=' + i + ' ttl=64 time=0.' + (30 + i * 3) + ' ms'); else if (near) io.out('From 192.168.56.10 icmp_seq=' + i + ' Destination Host Unreachable'); }
        io.out('\n--- ' + r[0] + ' ping statistics ---\n' + n + ' packets transmitted, ' + (ok ? n : 0) + ' received, ' + (ok ? '0% packet loss' : (near ? '+' + n + ' errors, ' : '') + '100% packet loss')); if (!ok) io.code = 1;
      },
      ss(a, io) { const [f] = opt('ss', a, 'tlnpau'); if (!f.l) throw new Fail('ss: the simulator supports ss -tln and ss -tlnp'); io.out('State  Local Address:Port   ' + (f.p ? 'Process' : '')); listening().forEach(l => io.out(('LISTEN ' + (l.addr + ':' + l.port).padEnd(20) + ' ' + (f.p && (s.user === 'root' || (l.u && l.u.def && l.u.def.user === s.user)) ? 'users:(("' + l.prog + '",pid=' + l.u.pid + '))' : '')).trimEnd())); },
      nc(a, io) { const [f, r] = opt('nc', a, 'zv', 'w'); if (!f.z || r.length !== 2) throw new Fail('nc: the simulator supports nc -zv host port'); const ip = lookup(r[0]), p = +r[1]; if (!ip) throw new Fail('nc: getaddrinfo for host "' + r[0] + '" port ' + r[1] + ': Name or service not known'); const c = connect(ip, p); if (typeof c === 'string') throw new Fail('nc: connect to ' + r[0] + ' (' + ip + ') port ' + p + ' (tcp) failed: ' + (c === 'refused' ? 'Connection refused' : 'Connection timed out')); io.err('Connection to ' + r[0] + ' (' + ip + ') ' + p + ' port [tcp/' + (PORTS[p] || '*') + '] succeeded!'); },
      getent(a, io) { if (a[0] === 'group' && a[1]) { a.slice(1).forEach(n => { const x = s.groups[n]; if (x) io.out(n + ':x:' + x[0] + ':' + (x[1] || []).join(',')); else io.code = 2; }); return; } if (a[0] !== 'hosts' || !a[1]) throw new Fail('getent: the simulator supports getent hosts name and getent group name'); const ip = lookup(a[1]); if (!ip) { io.code = 2; return; } io.out(ip.padEnd(15) + ' ' + a[1]); },
      dig(a, io) {
        const short = a.includes('+short'), r = a.filter(x => x[0] !== '+' && x[0] !== '@'), type = (r.find(x => /^(A|AAAA|MX|NS|TXT|CNAME)$/i.test(x)) || 'A').toUpperCase(), name = (r.find(x => !/^(A|AAAA|MX|NS|TXT|CNAME)$/i.test(x)) || '').replace(/\.$/, ''); if (!name) throw new Fail('dig: name a domain, such as dig example.com');
        const ans = dns(name, type); if (short) { (ans || []).forEach(x => io.out(x[2])); return; }
        io.out('; <<>> DiG 9.18 (simulated) <<>> ' + a.join(' ') + '\n;; ->>HEADER<<- opcode: QUERY, status: ' + (ans ? 'NOERROR' : 'NXDOMAIN') + ', id: 4242\n\n;; QUESTION SECTION:\n;' + name + '.\t\tIN\t' + type); if (ans && ans.length) io.out('\n;; ANSWER SECTION:\n' + ans.map(x => x[0] + '.\t300\tIN\t' + x[1] + '\t' + x[2]).join('\n')); io.out('\n;; SERVER: 127.0.0.53#53(127.0.0.53) (UDP)');
      },
      curl(a, io) {
        let ca; const i = a.indexOf('--cacert'); if (i >= 0) { try { ca = read(a[i + 1] || ''); } catch (e) { throw new Fail('curl: (77) error setting certificate file: ' + a[i + 1], 77); } a.splice(i, 2); }
        let data = null, json = false; for (let j = 0; j < a.length; j++) { if (/^(-d|--data|--data-raw|--data-binary|--json)$/.test(a[j])) { json = json || a[j] === '--json'; let v = a[j + 1]; if (v === undefined) throw new Fail('curl: option ' + a[j] + ': requires parameter', 2); if (v === '@-') v = io.in || ''; else if (v[0] === '@' && a[j] !== '--data-raw') { try { v = read(v.slice(1)); } catch (e) { throw new Fail('curl: option ' + a[j] + ': error encountered when reading a file', 26); } } data = data === null ? v : data + '&' + v; a.splice(j--, 2); } }
        const LONG = { '--silent': '-s', '--show-error': '-S', '--fail': '-f', '--location': '-L', '--include': '-i', '--head': '-I', '--output': '-o', '--header': '-H', '--write-out': '-w', '--request': '-X', '--max-time': '-m' }; for (let j = 0; j < a.length; j++) { if (/^--retry(-delay|-max-time)?$/.test(a[j])) a.splice(j--, 2); else if (/^--retry-(connrefused|all-errors)$/.test(a[j])) a.splice(j--, 1); else if (LONG[a[j]]) a[j] = LONG[a[j]]; }
        const [f, r] = opt('curl', a, 'sSIivkLf', 'oHwXm'); if (!r[0]) throw new Fail("curl: try 'curl --help' for more information", 2);
        const o = { insecure: f.k, ca, body: data, json, method: f.I ? 'HEAD' : f.X || (data !== null ? 'POST' : 'GET'), host: (f.H || '').match(/^Host:\s*(.+)$/i) ? f.H.replace(/^Host:\s*/i, '') : '' }; let url = r[0], x;
        for (let hop = 0; hop < 6; hop++) {
          x = fetchUrl(url, o);
          if (x.err) { if (!f.s || f.S) io.err('curl: (' + x.err[0] + ') ' + x.err[1]); if (f.w) io.raw(f.w.replace(/%\{http_code\}/g, '000').replace(/\\n/g, '\n')); io.code = x.err[0]; return; }
          const u = url.replace(/^https?:\/\//, ''), path = u.includes('/') ? u.slice(u.indexOf('/')) : '/', head = 'HTTP/' + (x.proto || '1.1') + ' ' + x.status + ' ' + x.reason + '\n' + x.headers.concat([['Content-Length', new TextEncoder().encode(x.body).length]]).map(h => h[0] + ': ' + h[1]).join('\n') + '\n';
          if (f.v) io.err('* Connected to ' + u.split('/')[0].split(':')[0] + ' (' + x.ip + ') port ' + x.port + '\n> ' + o.method + ' ' + path + ' HTTP/1.1\n> Host: ' + (o.host || u.split('/')[0]) + '\n>\n' + head.trim().split('\n').map(h => '< ' + h).join('\n') + '\n<');
          if (f.I || f.i) io.raw(head + '\n');
          const to = (x.headers.find(h => h[0] === 'Location') || [])[1]; if (!f.L || !to) break; url = to; o.host = '';
        }
        if (f.f && x.status >= 400) { if (!f.s || f.S) io.err('curl: (22) The requested URL returned error: ' + x.status); io.code = 22; } else if (!f.I) { if (f.o) { try { write(f.o, x.body); } catch (e) { throw new Fail('curl: (23) Failure writing output to destination', 23); } } else io.raw(x.body); }
        if (f.w) io.raw(f.w.replace(/%\{http_code\}/g, x.status).replace(/\\n/g, '\n'));
      },
      ufw(a, io) {
        rootOnly('ERROR: You need to be root to run this script'); a = a.filter(x => x !== '--force'); const v = a.shift(), w = s.ufw;
        if (v === 'status') { io.out('Status: ' + (w.on ? 'active' : 'inactive')); if (!w.on || !w.rules.length) return; const num = a[0] === 'numbered'; io.out('\n' + (num ? '     ' : '') + 'To'.padEnd(27) + 'Action'.padEnd(12) + 'From\n' + (num ? '     ' : '') + '--'.padEnd(27) + '------'.padEnd(12) + '----'); w.rules.forEach((x, i) => io.out((num ? '[' + String(i + 1).padStart(2) + '] ' : '') + x.to.padEnd(27) + x.act.padEnd(12) + (x.from || 'Anywhere'))); return; }
        if (v === 'enable') { w.on = true; io.out('Firewall is active and enabled on system startup'); if (!allowed(22, BACKUP)) io.note('Warning: there is no rule for SSH. On a real remote server you would lock yourself out. Run: sudo ufw allow OpenSSH'); return; }
        if (v === 'disable') { w.on = false; io.out('Firewall stopped and disabled on system startup'); return; } if (v === 'app' && a[0] === 'list') { io.out('Available applications:\n' + (s.pkgs.apache2 ? '  Apache\n' : '') + (s.pkgs.nginx ? '  Nginx Full\n  Nginx HTTP\n  Nginx HTTPS\n' : '') + '  OpenSSH'); return; }
        if (v === 'allow' || v === 'deny') { const x = Object.assign(ruleOf(a), { act: v.toUpperCase() }), i = w.rules.findIndex(y => same(x, y)); if (i >= 0 && w.rules[i].act === x.act) { io.out('Skipping adding existing rule'); return; } if (i >= 0) w.rules[i] = x; else w.rules.push(x); io.out(w.on ? (i >= 0 ? 'Rule updated' : 'Rule added') : 'Rules updated'); return; }
        if (v === 'delete') { const i = /^\d+$/.test(a[0]) && a.length === 1 ? +a[0] - 1 : (() => { const act = (a.shift() || '').toUpperCase(), x = ruleOf(a); return w.rules.findIndex(y => same(x, y) && y.act === act); })(); if (!w.rules[i]) throw new Fail('Could not delete non-existent rule'); w.rules.splice(i, 1); io.out('Rule deleted'); return; }
        throw new Fail('ufw: the simulator supports status, allow, deny, delete, enable, disable and app list');
      },
      nginx(a, io) { have('nginx', 'nginx'); if (a[0] === '-v') { io.err('nginx version: nginx/1.24.0 (Ubuntu)'); return; } if (a[0] !== '-t') throw new Fail('nginx: the simulator supports nginx -t and nginx -v. Use systemctl to start and stop it'); rootOnly('nginx: [alert] could not open error log file: open() "/var/log/nginx/error.log" failed (13: Permission denied)'); try { loadNginx(); } catch (e) { if (!(e instanceof Fail)) throw e; throw new Fail(e.message + '\nnginx: configuration file /etc/nginx/nginx.conf test failed'); } io.err('nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful'); },
      apache2ctl(a, io) { have('apache2', 'apache2ctl'); if (a[0] !== 'configtest' && a[0] !== '-t') throw new Fail('apache2ctl: the simulator supports apache2ctl configtest'); loadApache(); io.err('Syntax OK'); },
      a2ensite(a, io) { return site(a, io, true); }, a2dissite(a, io) { return site(a, io, false); },
      ipcalc(a, io) {
        have('ipcalc', 'ipcalc'); const [, r] = opt('ipcalc', a, 'bn'), m = (r[0] || '').match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/); if (!m || m.slice(1, 5).some(x => +x > 255) || +m[5] > 30) throw new Fail('ipcalc: give an address and a size up to /30, such as 192.168.56.10/24');
        const n = +m[5], ip = m.slice(1, 5).reduce((t, x) => t * 256 + +x, 0), size = Math.pow(2, 32 - n), net = ip - ip % size, dot = x => [24, 16, 8, 0].map(b => Math.floor(x / Math.pow(2, b)) % 256).join('.');
        io.out(['Address:   ' + dot(ip), 'Netmask:   ' + dot(4294967296 - size) + ' = ' + n, 'Wildcard:  ' + dot(size - 1), '=>', 'Network:   ' + dot(net) + '/' + n, 'HostMin:   ' + dot(net + 1), 'HostMax:   ' + dot(net + size - 2), 'Broadcast: ' + dot(net + size - 1), 'Hosts/Net: ' + (size - 2)].join('\n'));
      },
      openssl(a, io) {
        const val = x => { const i = a.indexOf(x); return i < 0 ? '' : a[i + 1] || ''; };
        if (a[0] === 'req') {
          const cn = (val('-subj').match(/\/CN=([^/]+)/) || [])[1], out = val('-out'), key = val('-keyout'); if (!a.includes('-x509') || !cn || !out || !key || !(a.includes('-nodes') || a.includes('-noenc'))) throw new Fail('openssl: the simulator needs -x509, -nodes, -keyout, -out and -subj "/CN=name"');
          const san = (val('-addext').match(/subjectAltName\s*=\s*(.*)/) || [])[1] || '', d = new Date(+now() + (parseInt(val('-days'), 10) || 30) * 864e5), names = san.split(',').map(x => x.trim().replace(/^DNS:/, '')).join(',');
          try { write(key, 'SIMULATED PRIVATE KEY. NOT A REAL KEY.\n'); get(key).m = 0o600; write(out, '-----BEGIN CERTIFICATE-----\nSIMULATED CN=' + cn + ' SAN=' + names + ' END=' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + '\n-----END CERTIFICATE-----\n'); } catch (e) { if (!(e instanceof Fail)) throw e; throw new Fail('req: Can\'t open "' + key + '" for writing, ' + e.message); } io.err('-----'); return;
        }
        if (a[0] === 'x509') { let t; try { t = read(val('-in')); } catch (e) { throw new Fail("Could not open file or uri for loading certificate from " + val('-in')); } const m = t.match(/CN=(\S+) SAN=(\S*) END=(\S+)/); if (!m) throw new Fail('Could not find certificate from ' + val('-in')); if (a.includes('-subject')) io.out('subject=CN = ' + m[1]); if (a.includes('-enddate')) io.out('notAfter=' + new Date(m[3] + 'T10:00:00').toDateString().slice(4, 10) + ' 10:00:00 ' + m[3].slice(0, 4) + ' GMT'); return; }
        if (a[0] === 'rand' && a.includes('-hex')) { const n = Math.min(+a[a.length - 1] || 0, 64); if (!n) throw new Fail('openssl: use openssl rand -hex 16'); io.out(Array.from({ length: n * 2 }, () => Math.floor(Math.random() * 16).toString(16)).join('')); return; }
        throw new Fail('openssl: the simulator supports openssl req -x509, openssl x509 and openssl rand -hex');
      }
    };
    function site(a, io, on) {
      const cmd = on ? 'a2ensite' : 'a2dissite'; have('apache2', cmd); const n = (a[0] || '').replace(/\.conf$/, ''); if (!n) throw new Fail(cmd + ': name a site'); const src = get('/etc/apache2/sites-available/' + n + '.conf'); if (!src) throw new Fail('ERROR: Site ' + n + ' does not exist!'); rootOnly('ERROR: Could not create /etc/apache2/sites-enabled/' + n + '.conf: Permission denied');
      const dir = get('/etc/apache2/sites-enabled').c, k2 = n + '.conf'; if (on === !!dir[k2]) { io.out('Site ' + n + ' already ' + (on ? 'enabled' : 'disabled')); return; } if (on) dir[k2] = linkTo('/etc/apache2/sites-available/' + k2); else delete dir[k2]; io.out((on ? 'Enabling' : 'Site') + (on ? ' site ' + n + '.' : ' ' + n + ' disabled.') + '\nTo activate the new configuration, you need to run:\n  systemctl reload apache2');
    }
  });
})();
