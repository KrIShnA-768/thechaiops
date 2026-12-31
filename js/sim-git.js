/* ChaiOps: a small imitation of Git, of GitHub and of the tool gh, for the simulated terminal.
   Nothing here reaches the internet. YOUR-NAME stands for the learner's own GitHub name.
   A repository lives on the node of its .git folder (node.repo). A tree is { path: 'x' or '-' + text }; the first sign says if the file may be run. */
(function () {
  'use strict';
  const DQ = window.DQ, { HELP, PKGS } = DQ.simParts;
  Object.assign(HELP, {
    git: 'Keep the history of your files. init status add commit log diff show restore revert reset switch branch merge remote push pull fetch clone stash tag reflog config',
    gh: 'GitHub from the terminal (install it first). ssh-key add, repo create, pr create, pr list, pr view, pr diff, pr review, pr merge'
  });
  PKGS.gh = ['2.45.0-1ubuntu0.3', 'gh'];
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), at = (o, k) => (has(o, k) ? o[k] : undefined);
  const count = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  function sha1(text) {
    const src = new TextEncoder().encode(text), n = src.length, b = new Uint8Array(((n + 8 >> 6) + 1) * 64), v = new DataView(b.buffer);
    b.set(src); b[n] = 128; v.setUint32(b.length - 4, n * 8);
    const h = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0], w = new Array(80), rot = (x, k) => (x << k) | (x >>> (32 - k));
    for (let p = 0; p < b.length; p += 64) {
      for (let i = 0; i < 80; i++) w[i] = i < 16 ? v.getUint32(p + i * 4) : rot(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
      let [a, c, d, e, f] = h;
      for (let i = 0; i < 80; i++) { const [x, k] = i < 20 ? [(c & d) | (~c & e), 0x5A827999] : i < 40 ? [c ^ d ^ e, 0x6ED9EBA1] : i < 60 ? [(c & d) | (c & e) | (d & e), 0x8F1BBCDC] : [c ^ d ^ e, 0xCA62C1D6], t = (rot(a, 5) + x + f + k + w[i]) | 0; f = e; e = d; d = rot(c, 30); c = a; a = t; }
      [a, c, d, e, f].forEach((x, i) => { h[i] = (h[i] + x) | 0; });
    }
    return h.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
  const blob = v => (v === undefined ? '0000000' : sha1('blob ' + new TextEncoder().encode(v.slice(1)).length + '\0' + v.slice(1)).slice(0, 7));
  const modeOf = v => (v[0] === 'x' ? '100755' : '100644');

  /* comparing text, line by line. A last line without a line end carries the mark \0 */
  const cut = t => { if (!t) return []; const a = t.split('\n'); if (a[a.length - 1] === '') a.pop(); else a[a.length - 1] += '\0'; return a; };
  const glue = a => a.map(l => (l.endsWith('\0') ? l.slice(0, -1) : l + '\n')).join('');
  function compare(a, b) { // gives [sign, line] for each line: ' ' same, '-' removed, '+' added
    const n = a.length, m = b.length, out = [];
    if (n * m > 4e6) return a.map(l => ['-', l]).concat(b.map(l => ['+', l]));
    const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0, j = 0;
    while (i < n || j < m) { if (i < n && j < m && a[i] === b[j]) { out.push([' ', a[i]]); i++; j++; } else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) out.push(['-', a[i++]]); else out.push(['+', b[j++]]); }
    return out;
  }
  function hunks(a, b) {
    const ops = compare(a, b), out = [], marks = ops.map((o, i) => (o[0] === ' ' ? -1 : i)).filter(i => i >= 0);
    for (let k = 0; k < marks.length;) {
      let e = k; while (e + 1 < marks.length && marks[e + 1] - marks[e] <= 7) e++;
      const from = Math.max(0, marks[k] - 3), to = Math.min(ops.length, marks[e] + 4), part = ops.slice(from, to), before = ops.slice(0, from);
      const x = before.filter(o => o[0] !== '+').length, y = before.filter(o => o[0] !== '-').length, nx = part.filter(o => o[0] !== '+').length, ny = part.filter(o => o[0] !== '-').length;
      const head = a.slice(0, x).reverse().find(l => /^[A-Za-z_$]/.test(l)), pos = (s, n) => (n ? s + 1 : s) + (n === 1 ? '' : ',' + n);
      out.push('@@ -' + pos(x, nx) + ' +' + pos(y, ny) + ' @@' + (head ? ' ' + head.replace('\0', '').slice(0, 80) : ''));
      part.forEach(o => out.push(o[0] + (o[1].endsWith('\0') ? o[1].slice(0, -1) + '\n\\ No newline at end of file' : o[1])));
      k = e + 1;
    }
    return out;
  }
  function merge3(base, a, b, la, lb) { // joins two changed versions of one file
    const B = cut(base), A = cut(a), C = cut(b), same = (x, y) => x.length === y.length && x.every((l, i) => l === y[i]);
    const match = to => { const m = []; let j = 0; compare(B, to).forEach(o => { if (o[0] === ' ') m.push(j++); else if (o[0] === '-') m.push(-1); else j++; }); return m; };
    const ma = match(A), mb = match(C), out = []; let i = 0, x = 0, y = 0, bad = false;
    for (;;) {
      while (i < B.length && ma[i] === x && mb[i] === y) { out.push(B[i]); i++; x++; y++; }
      if (i >= B.length && x >= A.length && y >= C.length) break;
      let j = i; while (j < B.length && (ma[j] < 0 || mb[j] < 0)) j++;
      const xe = j < B.length ? ma[j] : A.length, ye = j < B.length ? mb[j] : C.length, cb = B.slice(i, j); let ca = A.slice(x, xe), cc = C.slice(y, ye);
      if (same(ca, cb)) out.push(...cc); else if (same(cc, cb) || same(ca, cc)) out.push(...ca);
      else {
        bad = true; const end = [];
        while (ca.length && cc.length && ca[0] === cc[0]) { out.push(ca.shift()); cc.shift(); }
        while (ca.length && cc.length && ca[ca.length - 1] === cc[cc.length - 1]) { end.unshift(ca.pop()); cc.pop(); }
        const full = l => l.map(z => z.replace('\0', '')); out.push('<<<<<<< ' + la, ...full(ca), '=======', ...full(cc), '>>>>>>> ' + lb, ...end);
      }
      i = j; x = xe; y = ye;
    }
    return { text: glue(out), bad };
  }
  const paths = (...t) => [...new Set(t.flatMap(x => Object.keys(x)))].sort();
  function changes(a, b) { // what changed between two trees. A file that only moved counts as renamed
    let list = paths(a, b).filter(p => at(a, p) !== at(b, p)).map(p => ({ p, a: at(a, p), b: at(b, p), k: !has(a, p) ? 'A' : !has(b, p) ? 'D' : 'M' }));
    list.filter(c => c.k === 'A' && c.b.length > 1).forEach(c => { const d = list.find(x => x.k === 'D' && x.a === c.b); if (d) { list = list.filter(x => x !== d); c.k = 'R'; c.from = d.p; c.a = d.a; } });
    return list;
  }
  const tally = c => { const o = compare(cut((c.a || '-').slice(1)), cut((c.b || '-').slice(1))); return [o.filter(x => x[0] === '+').length, o.filter(x => x[0] === '-').length]; };
  function summary(list, bars) {
    const t = list.map(tally), add = t.reduce((n, x) => n + x[0], 0), del = t.reduce((n, x) => n + x[1], 0), names = list.map(c => (c.k === 'R' ? c.from + ' => ' + c.p : c.p)), w = Math.max(0, ...names.map(n => n.length)), big = Math.max(1, ...t.map(x => x[0] + x[1])), nw = String(big).length, k = big > 50 ? 50 / big : 1;
    return (bars ? t.map((x, i) => ' ' + names[i].padEnd(w) + ' | ' + String(x[0] + x[1]).padStart(nw) + (x[0] + x[1] ? ' ' + '+'.repeat(Math.ceil(x[0] * k)) + '-'.repeat(Math.ceil(x[1] * k)) : '')) : [])
      .concat(' ' + count(list.length, 'file') + ' changed' + (add || !del ? ', ' + count(add, 'insertion') + '(+)' : '') + (del || !add ? ', ' + count(del, 'deletion') + '(-)' : ''));
  }
  const modes = list => list.filter(c => c.k !== 'M').map(c => (c.k === 'R' ? ' rename ' + c.from + ' => ' + c.p + ' (100%)' : ' ' + (c.k === 'A' ? 'create' : 'delete') + ' mode ' + modeOf(c.b || c.a) + ' ' + c.p));
  function patch(c) {
    const out = ['diff --git a/' + (c.from || c.p) + ' b/' + c.p], A = c.a && modeOf(c.a), B = c.b && modeOf(c.b);
    if (c.k === 'R') return out.concat('similarity index 100%', 'rename from ' + c.from, 'rename to ' + c.p);
    if (!A) out.push('new file mode ' + B); else if (!B) out.push('deleted file mode ' + A); else if (A !== B) out.push('old mode ' + A, 'new mode ' + B);
    const x = cut((c.a || '-').slice(1)), y = cut((c.b || '-').slice(1)), h = hunks(x, y);
    if (!A || !B || h.length) out.push('index ' + blob(c.a) + '..' + blob(c.b) + (A && A === B ? ' ' + A : ''));
    if (h.length) out.push('--- ' + (A ? 'a/' + c.p : '/dev/null'), '+++ ' + (B ? 'b/' + c.p : '/dev/null'), ...h);
    return out;
  }
  function mergeTrees(base, ours, theirs, la, lb) {
    const tree = {}, bad = {}, auto = [];
    paths(base, ours, theirs).forEach(p => {
      const b = at(base, p), o = at(ours, p), t = at(theirs, p), keep = v => { if (v !== undefined) tree[p] = v; };
      if (o === t || b === t) return keep(o); if (b === o) return keep(t);
      if (o === undefined || t === undefined) { keep(o || t); bad[p] = { kind: o ? 'deleted by them' : 'deleted by us', o, t }; return undefined; }
      auto.push(p); const m = merge3((b || '-').slice(1), o.slice(1), t.slice(1), la, lb); tree[p] = o[0] + m.text;
      if (m.bad) bad[p] = { kind: b === undefined ? 'both added' : 'both modified', o, t }; return undefined;
    });
    return { tree, bad, auto, clean: !Object.keys(bad).length };
  }

  /* history */
  const treeOf = (r, h) => (h ? r.commits[h].tree : {});
  function reach(r, starts) { const seen = new Set(), q = starts.filter(Boolean); while (q.length) { const h = q.pop(); if (seen.has(h) || !r.commits[h]) continue; seen.add(h); q.push(...r.commits[h].parents); } return seen; }
  const newest = (r, set) => [...set].sort((a, b) => r.commits[b].n - r.commits[a].n);
  const baseOf = (r, a, b) => { const x = reach(r, [a]); return newest(r, [...reach(r, [b])].filter(h => x.has(h)))[0]; };
  const short = h => h.slice(0, 7), title = c => c.msg.split('\n')[0];
  const send = (from, to, tip) => reach(from, [tip]).forEach(h => { to.commits[h] = from.commits[h]; });

  // -q: no normal messages. Errors are still shown.
  const quiet = (io, keepErr) => { const z = Object.create(io); z.out = () => {}; if (!keepErr) z.err = () => {}; Object.defineProperty(z, 'code', { get: () => io.code, set: v => { io.code = v; } }); return z; };
  DQ.simPacks.push(kit => {
    const { s, sim, Fail, F, D, get, read, write, asRoot, now, two, cmds, abs } = kit;
    kit.gitTools = { baseOf, mergeTrees, treeOf };
    s.pkgs.git = '1:2.43.0-1ubuntu7'; s.gitconf = {}; s.gitseq = 0; s.hub = { key: false, repos: {} };
    const die = (m, code) => { throw new Fail('fatal: ' + m, code || 128); }, oops = (m, code) => { throw new Fail('error: ' + m, code || 1); };
    const stampOf = d => DAYS[d.getDay()] + ' ' + MONTHS[d.getMonth()] + ' ' + d.getDate() + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds()) + ' ' + d.getFullYear() + ' +0000';

    // Reads options. spec: name -> 1 when the option needs a value, 0 when not.
    function take(name, a, spec) {
      const f = {}, r = []; let sep = -1;
      const no = x => { throw new Fail(name + ': the simulator does not support ' + x, 129); };
      for (let i = 0; i < a.length; i++) {
        const x = a[i], val = k => { if (++i >= a.length) throw new Fail('error: ' + (k.length > 1 ? "option `" + k + "' requires a value" : "switch `" + k + "' requires a value"), 129); return a[i]; };
        if (x === '--') { sep = r.length; r.push(...a.slice(i + 1)); break; }
        if (x[0] !== '-' || x.length < 2) { r.push(x); continue; }
        if (/^-\d+$/.test(x) && has(spec, 'n')) { f.n = x.slice(1); continue; }
        if (x.startsWith('--')) { const [k, ...v] = x.slice(2).split('='); if (!has(spec, k)) no(x); f[k] = spec[k] ? (v.length ? v.join('=') : val(k)) : true; continue; }
        for (let j = 1; j < x.length; j++) { const k = x[j]; if (!has(spec, k)) no('-' + k); if (spec[k]) { f[k] = x.slice(j + 1) || val(k); break; } f[k] = true; }
      }
      return [f, r, sep];
    }

    /* the repository around the current folder */
    function find() {
      let d = s.cwd;
      for (;;) { const n = asRoot(() => get(d + '/.git')); if (n && n.repo) return { root: d, r: n.repo, node: n }; if (d === '/') die('not a git repository (or any of the parent directories): .git'); d = d.slice(0, d.lastIndexOf('/')) || '/'; }
    }
    const tip = r => (r.head ? at(r.branches, r.head) : r.at);
    const point = (r, h, why) => { if (r.head) r.branches[r.head] = h; else r.at = h; r.moves.unshift([h, why]); };
    const fresh = () => ({ head: 'main', at: '', branches: {}, commits: {}, index: {}, tags: {}, conf: {}, remotes: {}, far: {}, up: {}, merge: null, moves: [], stash: [] });
    function files(g) {
      const out = {};
      (function walk(n, p) { Object.keys(n.c).sort().forEach(k => { const x = n.c[k]; if (k === '.git' || k === '__proto__' || x.ln) return; if (x.d) { if (!x.c['.git']) walk(x, p + k + '/'); } else out[p + k] = (x.m & 0o100 ? 'x' : '-') + x.t; }); })(asRoot(() => get(g.root)), '');
      return out;
    }
    const spot = (g, p) => (g.root === '/' ? '' : g.root) + '/' + p;
    function put(g, p, v) { // writes one file, or deletes it
      const full = spot(g, p);
      if (v === undefined) {
        const parts = full.split('/');
        for (let i = parts.length - 1; i > 0; i--) { const dir = parts.slice(0, i).join('/') || '/', d = asRoot(() => get(dir)); if (!d || !d.d) return; if (i < parts.length - 1 && (Object.keys(d.c[parts[i]].c).length || dir.length < g.root.length || dir + '/' + parts[i] === s.cwd)) return; delete d.c[parts[i]]; }
        return;
      }
      cmds.mkdir(['-p', full.slice(0, full.lastIndexOf('/')) || '/'], { err() {}, out() {} });
      try { write(full, v.slice(1)); } catch (e) { oops("unable to create file " + p + ': ' + e.message); }
      const n = get(full); n.m = v[0] === 'x' ? n.m | 0o111 : n.m & ~0o111;
    }
    function toPath(g, a) { const p = abs(a); if (p === g.root) return ''; const base = g.root === '/' ? '/' : g.root + '/'; if (!p.startsWith(base)) die(a + ": '" + a + "' is outside repository at '" + g.root + "'"); return p.slice(base.length); }
    const inside = (p, spec) => spec === '' || p === spec || p.startsWith(spec + '/');
    function rel(g, p) { const here = s.cwd.slice(g.root.length).split('/').filter(Boolean), to = p.split('/'); while (here.length && to.length > 1 && here[0] === to[0]) { here.shift(); to.shift(); } return '../'.repeat(here.length) + to.join('/'); }

    /* .gitignore: the simulator reads the file in the main folder of the repository, and the ones in the folders directly below */
    function rules(g) {
      const top = asRoot(() => get(g.root)), sub = Object.keys((top && top.c) || {}).filter(d => d !== '.git' && top.c[d].d && (top.c[d].c || {})['.gitignore']);
      return [''].concat(sub.map(d => d + '/')).flatMap(d => ruleFile(g, d));
    }
    function ruleFile(g, dirName) {
      const n = asRoot(() => get(spot(g, dirName + '.gitignore'))), pre = dirName.replace(/[.+^${}()|[\]\\]/g, '\\$&'); if (!n || n.d) return [];
      return n.t.split('\n').map((raw, i) => {
        let p = raw.trim(); if (!p || p[0] === '#') return null;
        const not = p[0] === '!'; if (not) p = p.slice(1); const dir = p.endsWith('/'); p = p.replace(/\/$/, ''); const deep = !p.includes('/'); p = p.replace(/^\//, '');
        const re = p.split(/(\*\*\/|\*\*|\*|\?)/).map(x => ({ '**/': '(?:.*/)?', '**': '.*', '*': '[^/]*', '?': '[^/]' }[x] || x.replace(/[.+^${}()|[\]\\]/g, '\\$&'))).join('');
        return { line: i + 1, raw: raw.trim(), not, dir, re: new RegExp('^' + pre + (deep ? '(?:.*/)?' : '') + re + '$') };
      }).filter(Boolean);
    }
    function ruleFor(list, p) { // the rule that hides a path, or null
      const parts = p.split('/');
      for (let i = 1; i <= parts.length; i++) { const q = parts.slice(0, i).join('/'), hit = list.filter(x => (!x.dir || i < parts.length) && x.re.test(q)).pop(); if (hit && !hit.not) return hit; }
      return null;
    }

    function resolve(r, name) { // main, HEAD~1, a tag or the start of a commit number
      const m = String(name).match(/^(.*?)((?:~\d*|\^)*)$/s); if (!m) return null;
      let k = m[1] === '@' ? 'HEAD' : m[1], h; const back = k.match(/^HEAD@\{(\d+)\}$/);
      if (k === 'HEAD') h = tip(r); else if (back) h = (r.moves[back[1]] || [])[0]; else h = at(r.branches, k) || at(r.far, k) || at(r.tags, k);
      if (!h && /^[0-9a-f]{4,40}$/.test(k)) { const x = Object.keys(r.commits).filter(z => z.startsWith(k)); if (x.length === 1) h = x[0]; }
      (m[2].match(/~\d*|\^/g) || []).forEach(z => { for (let n = z === '^' || z === '~' ? 1 : +z.slice(1); n > 0 && h; n--) h = r.commits[h].parents[0]; });
      return h || null;
    }
    const must = (r, x) => resolve(r, x) || die("ambiguous argument '" + x + "': unknown revision or path not in the working tree.\nUse '--' to separate paths from revisions, like this:\n'git <command> [<revision>...] -- [<file>...]'");
    const conf = (r, k) => (r && at(r.conf, k) !== undefined ? r.conf[k] : at(s.gitconf, k));
    function who(r) {
      const name = conf(r, 'user.name'), email = conf(r, 'user.email');
      if (!name || !email) throw new Fail('Author identity unknown\n\n*** Please tell me who you are.\n\nRun\n\n  git config --global user.email "you@example.com"\n  git config --global user.name "Your Name"\n\nto set your account\'s default identity.\nOmit --global to set the identity only in this repository.\n\nfatal: unable to auto-detect email address (got \'' + s.user + '@' + s.host + ".(none)')", 128);
      return [name, email];
    }
    function record(r, tree, msg, parents, by, date) {
      const c = { tree: Object.assign({}, tree), msg, parents: parents.filter(Boolean), name: by[0], email: by[1], date: date || stampOf(now()), n: ++s.gitseq };
      const h = sha1('commit ' + JSON.stringify([c.tree, msg, c.parents, by, c.date, c.n])); r.commits[h] = c; return h;
    }

    // Moves the files from one tree to another. Files with other changes stay, or stop the command.
    function moveTo(g, to, verb, advice) {
      const from = treeOf(g.r, tip(g.r)), w = files(g), list = changesRaw(from, to), lost = [], extra = [];
      list.forEach(p => { const i = at(g.r.index, p), f = at(w, p), t = at(to, p); if (i === undefined && at(from, p) === undefined) { if (f !== undefined && f !== t) extra.push(p); } else if ((i !== at(from, p) || f !== at(from, p)) && !(i === t && f === t)) lost.push(p); });
      if (lost.length) oops('Your local changes to the following files would be overwritten by ' + verb + ':\n' + lost.map(p => '\t' + p).join('\n') + '\nPlease commit your changes or stash them before you ' + advice + '.\nAborting');
      if (extra.length) oops('The following untracked working tree files would be overwritten by ' + verb + ':\n' + extra.map(p => '\t' + p).join('\n') + '\nPlease move or remove them before you ' + advice + '.\nAborting');
      list.forEach(p => { const t = at(to, p); if (at(w, p) !== t) put(g, p, t); if (t === undefined) delete g.r.index[p]; else g.r.index[p] = t; });
    }
    const changesRaw = (a, b) => paths(a, b).filter(p => at(a, p) !== at(b, p));

    /* status */
    function look(g) {
      const r = g.r, w = files(g), ig = rules(g), bad = r.merge ? r.merge.bad : {};
      const staged = changes(treeOf(r, tip(r)), r.index).filter(c => !has(bad, c.p)), dirty = Object.keys(r.index).sort().filter(p => !has(bad, p) && at(w, p) !== r.index[p]).map(p => ({ p, k: has(w, p) ? 'M' : 'D' }));
      const known = Object.keys(r.index).concat(Object.keys(bad)), names = new Set();
      Object.keys(w).filter(p => !has(r.index, p) && !has(bad, p) && !ruleFor(ig, p)).forEach(p => { const parts = p.split('/'); let show = p; for (let i = 1; i < parts.length; i++) { const d = parts.slice(0, i).join('/') + '/'; if (!known.some(k => k.startsWith(d))) { show = d; break; } } names.add(show); });
      return { staged, dirty, bad, news: [...names].sort(), clean: !staged.length && !dirty.length && !Object.keys(bad).length };
    }
    function gap(r) { // how far the branch is from its copy on GitHub
      const up = r.head && at(r.up, r.head), far = up && at(r.far, up), mine = tip(r); if (!far || !mine) return up ? { up, gone: !far } : null;
      const a = reach(r, [mine]), b = reach(r, [far]); return { up, ahead: [...a].filter(h => !b.has(h)).length, behind: [...b].filter(h => !a.has(h)).length };
    }
    function gapText(r) {
      const x = gap(r); if (!x) return ''; if (x.gone) return "Your branch is based on '" + x.up + "', but the upstream is gone.\n  (use \"git branch --unset-upstream\" to fixup)";
      if (!x.ahead && !x.behind) return "Your branch is up to date with '" + x.up + "'.";
      if (!x.behind) return "Your branch is ahead of '" + x.up + "' by " + count(x.ahead, 'commit') + '.\n  (use "git push" to publish your local commits)';
      if (!x.ahead) return "Your branch is behind '" + x.up + "' by " + count(x.behind, 'commit') + ', and can be fast-forwarded.\n  (use "git pull" to update your local branch)';
      return "Your branch and '" + x.up + "' have diverged,\nand have " + x.ahead + ' and ' + x.behind + ' different commits each, respectively.\n  (use "git pull" if you want to integrate the remote branch with yours)';
    }
    function statusText(g) {
      const r = g.r, x = look(g), out = [r.head ? 'On branch ' + r.head : 'HEAD detached at ' + short(r.at)], word = { A: 'new file:   ', M: 'modified:   ', D: 'deleted:    ', R: 'renamed:    ' }, bad = Object.keys(x.bad), gt = gapText(r);
      if (gt) out.push(gt); if (!tip(r)) out.push('', 'No commits yet');
      if (r.merge) { if (gt) out.push(''); if (bad.length) out.push('You have unmerged paths.', '  (fix conflicts and run "git commit")', '  (use "git merge --abort" to abort the merge)'); else out.push('All conflicts fixed but you are still merging.', '  (use "git commit" to conclude merge)'); }
      const block = (head, hints, list) => { if (list.length) { if (out.length > 1 || head !== 'x') out.push(...(needGap() ? [''] : [])); out.push(head, ...hints, ...list.map(l => '\t' + l), ''); } }, needGap = () => out[out.length - 1] !== '' && (out.length > 1);
      block('Changes to be committed:', r.merge ? [] : [tip(r) ? '  (use "git restore --staged <file>..." to unstage)' : '  (use "git rm --cached <file>..." to unstage)'], x.staged.map(c => word[c.k] + (c.k === 'R' ? rel(g, c.from) + ' -> ' : '') + rel(g, c.p)));
      block('Unmerged paths:', ['  (use "git add <file>..." to mark resolution)'], bad.map(p => (x.bad[p].kind + ':').padEnd(17) + rel(g, p)));
      block('Changes not staged for commit:', ['  (use "git add' + (x.dirty.some(c => c.k === 'D') ? '/rm' : '') + ' <file>..." to update what will be committed)', '  (use "git restore <file>..." to discard changes in working directory)'], x.dirty.map(c => word[c.k] + rel(g, c.p)));
      block('Untracked files:', ['  (use "git add <file>..." to include in what will be committed)'], x.news.map(p => rel(g, p)));
      if (!x.staged.length) { if (needGap() && (gt || !tip(r) || r.merge)) out.push(''); out.push(x.dirty.length || bad.length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : x.news.length ? 'nothing added to commit but untracked files present (use "git add" to track)' : !tip(r) ? 'nothing to commit (create/copy files and use "git add" to track)' : 'nothing to commit, working tree clean'); }
      return out.join('\n').replace(/\n+$/, '\n').replace(/\n$/, x.staged.length ? '\n' : '');
    }

    /* showing history */
    function names(r, h) { // the names in brackets behind a commit
      const down = o => Object.keys(o).sort().reverse(), out = [];
      if (tip(r) === h) out.push(r.head ? 'HEAD -> ' + r.head : 'HEAD');
      down(r.tags).forEach(k => { if (r.tags[k] === h) out.push('tag: ' + k); }); down(r.far).forEach(k => { if (r.far[k] === h) out.push(k); }); down(r.branches).forEach(k => { if (r.branches[k] === h && k !== r.head) out.push(k); });
      return out.length ? ' (' + out.join(', ') + ')' : '';
    }
    const card = (r, h, io) => { const c = r.commits[h]; return ['commit ' + h + (io.piped ? '' : names(r, h))].concat(c.parents.length > 1 ? 'Merge: ' + c.parents.map(short).join(' ') : [], 'Author: ' + c.name + ' <' + c.email + '>', 'Date:   ' + c.date, '', c.msg.split('\n').map(l => '    ' + l)).flat(); };
    const own = (r, h) => changes(treeOf(r, r.commits[h].parents[0]), r.commits[h].tree);
    function graph(r, starts, label) {
      const all = reach(r, starts), kids = {}, out = [], lanes = []; all.forEach(h => r.commits[h].parents.forEach(p => { kids[p] = (kids[p] || 0) + 1; }));
      const stack = newest(r, new Set(starts.filter(h => !kids[h]))).reverse();
      while (stack.length) {
        const h = stack.pop(), c = r.commits[h]; let i = lanes.indexOf(h); if (i < 0) { lanes.push(h); i = lanes.length - 1; }
        out.push(lanes.map((_, k) => (k === i ? '*' : '|')).join(' ') + (c.parents.length > 1 ? '   ' : ' ') + label(h));
        if (!c.parents.length) lanes.splice(i, 1); else { lanes[i] = c.parents[0]; if (c.parents[1]) { out.push(lanes.map((_, k) => (k === i ? '|\\' : k > i ? '\\' : '|')).join(' ') + '  '); lanes.splice(i + 1, 0, c.parents[1]); } }
        for (let k = lanes.length - 1; k > 0; k--) { const first = lanes.indexOf(lanes[k]); if (first < k) { out.push(lanes.map((_, z) => (z === k - 1 ? '|/' : z === k ? '' : '|')).filter(Boolean).join(' ') + '  '); lanes.splice(k, 1); } }
        c.parents.forEach(p => { if (!--kids[p]) stack.push(p); });
      }
      return out;
    }

    /* the pretend GitHub */
    const HELP_ACCESS = '\nfatal: Could not read from remote repository.\n\nPlease make sure you have the correct access rights\nand the repository exists.';
    function far(url, pushing) {
      const m = String(url).match(/^(?:(git@github\.com:)|https:\/\/github\.com\/)([\w-]+)\/([\w.-]+?)(?:\.git)?$/);
      if (!m && url !== undefined && !/:/.test(url) && get(abs(url) + '/.git') && get(abs(url) + '/.git').repo) { const L = get(abs(url) + '/.git').repo; return { repo: Object.assign({}, L, { main: L.head }), local: true, show: abs(url), web: abs(url) }; }
        if (!m) die("'" + url + "' does not appear to be a git repository\nThe simulator knows only addresses such as git@github.com:YOUR-NAME/chaicart.git");
      if (m[1] && !(s.hub.key && get(sshKey()))) throw new Fail('git@github.com: Permission denied (publickey).' + HELP_ACCESS, 128);
      if (!m[1] && pushing) throw new Fail("remote: Invalid username or token. Password authentication is not supported for Git operations.\nfatal: Authentication failed for '" + url + "'", 128);
      const repo = at(s.hub.repos, m[3]); if (!repo) throw new Fail('ERROR: Repository not found.' + HELP_ACCESS, 128);
      return { repo, show: m[1] ? 'github.com:' + m[2] + '/' + m[3] : 'https://github.com/' + m[2] + '/' + m[3], web: 'https://github.com/' + m[2] + '/' + m[3] };
    }
    const sshKey = () => (s.user === 'root' ? '/root' : '/home/' + s.user) + '/.ssh/id_ed25519';
    const remoteOf = (r, name) => at(r.remotes, name) || die("'" + name + "' does not appear to be a git repository" + HELP_ACCESS.replace('\nfatal: ', '\nfatal: '));
    function fetch(r, name, io, prune) {
      const x = far(remoteOf(r, name)), list = [];
      Object.keys(x.repo.branches).sort().forEach(b => { const h = x.repo.branches[b], k = name + '/' + b, old = at(r.far, k); if (old === h) return; send(x.repo, r, h); r.far[k] = h; list.push(old ? '   ' + short(old) + '..' + short(h) + '  ' + b.padEnd(10) + ' -> ' + k : ' * [new branch]      ' + b.padEnd(10) + ' -> ' + k); });
      if (prune) Object.keys(r.far).filter(k => k.startsWith(name + '/') && k !== name + '/HEAD' && !has(x.repo.branches, k.slice(name.length + 1))).forEach(k => { delete r.far[k]; list.push(' - [deleted]         (none)     -> ' + k); });
      Object.keys(x.repo.tags || {}).filter(t => !has(r.tags, t)).forEach(t => { send(x.repo, r, x.repo.tags[t]); r.tags[t] = x.repo.tags[t]; list.push(' * [new tag]         ' + t.padEnd(10) + ' -> ' + t); });
      if (list.length) io.err(['From ' + x.show].concat(list).join('\n')); return x;
    }

    function join(g, h, label, msg, io, noFast) { // git merge
      const r = g.r, mine = tip(r);
      if (mine && reach(r, [mine]).has(h)) { io.out('Already up to date.'); return; }
      const base = mine && baseOf(r, mine, h), old = treeOf(r, mine);
      if (!mine || (base === mine && !noFast)) { const to = treeOf(r, h); moveTo(g, to, 'merge', 'merge'); point(r, h, 'merge ' + label + ': Fast-forward'); const l = changes(old, to); if (mine) io.out('Updating ' + short(mine) + '..' + short(h) + '\nFast-forward' + (l.length ? '\n' + summary(l, true).concat(modes(l)).join('\n') : '')); return; }
      if (!base) die('refusing to merge unrelated histories');
      const by = who(r), m = mergeTrees(treeOf(r, base), old, treeOf(r, h), 'HEAD', label); moveTo(g, m.tree, 'merge', 'merge');
      m.auto.forEach(p => io.out('Auto-merging ' + p));
      if (!m.clean) {
        Object.keys(m.bad).forEach(p => { const k = m.bad[p].kind; io.out(k === 'both modified' ? 'CONFLICT (content): Merge conflict in ' + p : k === 'both added' ? 'CONFLICT (add/add): Merge conflict in ' + p : 'CONFLICT (modify/delete): ' + p + ' deleted in ' + (k === 'deleted by us' ? 'HEAD' : label) + ' and modified in ' + (k === 'deleted by us' ? label : 'HEAD') + '.  Version ' + (k === 'deleted by us' ? label : 'HEAD') + ' of ' + p + ' left in tree.'); });
        r.merge = { h, msg, bad: m.bad }; io.out('Automatic merge failed; fix conflicts and then commit the result.'); io.code = 1; return;
      }
      point(r, record(r, m.tree, msg, [mine, h], by), 'merge ' + label + ": Merge made by the 'ort' strategy."); const l = changes(old, m.tree);
      io.out("Merge made by the 'ort' strategy." + (l.length ? '\n' + summary(l, true).concat(modes(l)).join('\n') : ''));
    }
    const into = r => (r.head && !['main', 'master'].includes(r.head) ? ' into ' + r.head : '');
    function goTo(g, name, io) { // git switch
      const r = g.r; if (r.merge) die('cannot switch branch while merging\nConsider "git merge --quit" or "git worktree add".');
      if (name === r.head) { io.err("Already on '" + name + "'"); return; }
      moveTo(g, treeOf(r, r.branches[name]), 'checkout', 'switch branches'); const was = r.head || r.at; r.head = name; r.at = ''; r.moves.unshift([r.branches[name], 'checkout: moving from ' + was + ' to ' + name]);
      look(g).staged.concat(look(g).dirty).forEach(c => io.out(c.k + '\t' + c.p)); io.err("Switched to branch '" + name + "'"); const t = gapText(r); if (t) io.out(t);
    }
    function make(r, name, start) { if (!/^(?!.*(\.\.|\/\/|\.lock$))[\w][\w./-]*$/.test(name) || name === 'HEAD' || name === '__proto__') die("'" + name + "' is not a valid branch name"); if (has(r.branches, name)) die("a branch named '" + name + "' already exists"); const h = start ? must(r, start) : tip(r); if (h) r.branches[name] = h; else if (start === undefined && !r.head) die('not a valid object name'); return h; }
    const line = (r, h, extra) => '[' + (r.head || 'detached HEAD') + (extra || '') + ' ' + short(h) + '] ' + title(r.commits[h]);

    const git = {
      config(a, io) {
        const [f, r] = take('git config', a, { global: 0, local: 0, list: 0, l: 0, get: 0, unset: 0 }); let g = null; try { g = find().r; } catch (e) { /* outside a repository */ }
        if (f.list || f.l) { [s.gitconf, g ? g.conf : {}].forEach(o => Object.keys(o).forEach(k => io.out(k.toLowerCase() + '=' + o[k]))); return; }
        const key = Object.keys(Object.assign({}, s.gitconf, g ? g.conf : {}, { 'user.name': 1, 'user.email': 1, 'init.defaultBranch': 1, 'pull.rebase': 1, 'core.editor': 1 })).find(k => k.toLowerCase() === String(r[0]).toLowerCase()) || r[0];
        if (!r.length) throw new Fail('usage: git config [<options>]', 129); if (!/^[a-z][\w-]*\.[\w.-]+$/i.test(key) || key.includes('__proto__')) oops('key does not contain a section: ' + r[0], 2);
        const box = f.global ? s.gitconf : g ? g.conf : null;
        if (f.unset) { if (box) delete box[key]; } else if (r.length < 2) { const v = f.global ? at(s.gitconf, key) : conf(g, key); if (v === undefined) io.code = 1; else io.out(v); return; }
        else { if (!box) die('not in a git directory'); box[key] = r[1]; }
        if (box === s.gitconf) { const sec = {}; Object.keys(box).forEach(k => { const i = k.indexOf('.'); (sec[k.slice(0, i)] = sec[k.slice(0, i)] || []).push('\t' + k.slice(i + 1) + ' = ' + box[k]); }); write('~/.gitconfig', Object.keys(sec).map(k => '[' + k + ']\n' + sec[k].join('\n') + '\n').join('')); }
      },
      init(a, io) {
        const [f, r] = take('git init', a, { b: 1, 'initial-branch': 1 }), dir = abs(r[0] || '.'); if (!get(dir)) cmds.mkdir(['-p', dir], io); const old = get(dir + '/.git');
        if (old) { io.out('Reinitialized existing Git repository in ' + dir + '/.git/'); return; }
        const d = get(dir); if (!kit.can(d, 2)) die('cannot mkdir ' + dir + '/.git: Permission denied', 1);
        const x = fresh(); x.head = f.b || f['initial-branch'] || s.gitconf['init.defaultBranch'] || 'master';
        d.c['.git'] = Object.assign(D(0o755, s.user, s.user, { HEAD: F(0o644, s.user, s.user, 'ref: refs/heads/' + x.head + '\n'), config: F(0o644, s.user, s.user, '[core]\n\tbare = false\n') }), { repo: x });
        if (x.head === 'master') io.err("hint: Using 'master' as the name for the initial branch. This default branch name\nhint: is subject to change. To use another name, run:\nhint:\nhint: \tgit config --global init.defaultBranch <name>"); io.out('Initialized empty Git repository in ' + dir + '/.git/');
      },
      status(a, io) {
        const [f] = take('git status', a, { s: 0, short: 0, b: 0 }), g = find(); if (!f.s && !f.short) { io.raw(statusText(g) + '\n'); return; }
        const x = look(g), m = {}, set = (p, i, c) => { m[p] = m[p] || [' ', ' ']; m[p][i] = c; }; x.staged.forEach(c => set(c.p, 0, c.k)); x.dirty.forEach(c => set(c.p, 1, c.k)); Object.keys(x.bad).forEach(p => { m[p] = x.bad[p].kind === 'both added' ? ['A', 'A'] : x.bad[p].kind === 'deleted by us' ? ['D', 'U'] : x.bad[p].kind === 'deleted by them' ? ['U', 'D'] : ['U', 'U']; });
        Object.keys(m).sort().forEach(p => { const c = x.staged.find(z => z.p === p && z.k === 'R'); io.out(m[p].join('') + ' ' + (c ? rel(g, c.from) + ' -> ' : '') + rel(g, p)); }); x.news.forEach(p => io.out('?? ' + (rel(g, p) || './')));
      },
      add(a, io) {
        const [f, r] = take('git add', a, { A: 0, all: 0, f: 0, force: 0, u: 0 }), g = find(), w = files(g), ig = rules(g), every = f.A || f.all;
        if (!r.length && !every) { io.err("Nothing specified, nothing added.\nhint: Maybe you wanted to say 'git add .'?"); return; }
        const hidden = [], todo = [];
        (r.length ? r : [g.root]).forEach(x => {
          const p = toPath(g, x), hit = paths(w, g.r.index).filter(q => inside(q, p)); if (!hit.length && !get(x)) die("pathspec '" + x + "' did not match any files");
          const ok = hit.filter(q => has(g.r.index, q) || f.f || f.force || !ruleFor(ig, q)); if (p && hit.length && !ok.length) hidden.push(p); todo.push(...ok);
        });
        todo.forEach(p => { if (has(w, p)) { try { read(spot(g, p)); } catch (e) { oops('open("' + p + '"): ' + e.message + "\nerror: unable to index file '" + p + "'\nfatal: adding files failed", 128); } g.r.index[p] = w[p]; } else delete g.r.index[p]; if (g.r.merge) delete g.r.merge.bad[p]; });
        if (hidden.length) throw new Fail('The following paths are ignored by one of your .gitignore files:\n' + hidden.join('\n') + '\nhint: Use -f if you really want to add them.', 1);
      },
      commit(a, io) {
        if (a.some(x => /^(-q[am]*|--quiet)$/.test(x))) { io = quiet(io, true); a = a.map(x => (/^-q[am]+$/.test(x) ? '-' + x.slice(2) : x)).filter(x => x !== '-q' && x !== '--quiet'); }
        const [f] = take('git commit', a, { m: 1, message: 1, a: 0, all: 0, amend: 0, 'no-edit': 0, 'allow-empty': 0, 'no-verify': 0 }), g = find(), r = g.r, old = tip(r); let msg = f.m !== undefined ? f.m : f.message;
        if (r.merge && Object.keys(r.merge.bad).length && !(f.a || f.all)) io.out(Object.keys(r.merge.bad).sort().map(q => "U\t" + q).join("\n")), oops("Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use 'git add/rm <file>'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.", 128);
        if (f.a || f.all) { const w = files(g); Object.keys(r.index).forEach(p => { if (has(w, p)) r.index[p] = w[p]; else delete r.index[p]; }); if (r.merge) r.merge.bad = {}; }
        if (f.amend && !old) die('You have nothing to amend.');
        const by = who(r), parents = f.amend ? r.commits[old].parents : r.merge ? [old, r.merge.h] : [old], before = treeOf(r, parents[0]);
        if (msg === undefined) { if (f.amend && f['no-edit']) msg = r.commits[old].msg; else if (r.merge) msg = r.merge.msg; else { io.note('Without -m, the real command opens a text editor for your message. The simulator does not. Use: git commit -m "your message"'); io.code = 1; return; } }
        if (!f.amend && !r.merge && !f['allow-empty'] && !changesRaw(before, r.index).length) { io.raw(statusText(g) + '\n'); io.code = 1; return; }
        if (!msg.trim()) throw new Fail('Aborting commit due to empty commit message.', 1);
        const hp = conf(r, 'core.hooksPath') || '.git/hooks', hook = get(hp[0] === '/' ? hp + '/pre-commit' : spot(g, hp + '/pre-commit')); if (hook && !hook.d && !f['no-verify']) { if (!(hook.m & 0o100)) io.err("hint: The '" + hp + "/pre-commit' hook was ignored because it's not set as executable."); else { const at = s.cwd, code = io.code; s.cwd = g.root; io.code = 0; try { cmds.bash([(hp[0] === '/' ? '' : g.root + '/') + hp + '/pre-commit'], io); } finally { s.cwd = at; } if (io.code) return; io.code = code; } }
        const c = f.amend ? r.commits[old] : null, h = record(r, r.index, msg.trim(), parents, c ? [c.name, c.email] : by, c && c.date), l = changes(before, r.index);
        point(r, h, 'commit' + (f.amend ? ' (amend)' : r.merge ? ' (merge)' : !old ? ' (initial)' : '') + ': ' + title(r.commits[h]));
        io.out(line(r, h, !parents.filter(Boolean).length ? ' (root-commit)' : '') + (c ? '\n Date: ' + c.date : '')); if (!r.merge && l.length) io.out(summary(l).concat(modes(l)).join('\n')); r.merge = null;
      },
      log(a, io) {
        let form = null, word = null, kids = 0; const span = []; a = a.filter(x => { const m = x.match(/^--(?:pretty|format)=(?:t?format:)?([\s\S]*)$/), w = x.match(/^--grep=(.+)$/); if (m && m[1] === 'oneline') return true; if (m && m[1].includes('%')) { form = m[1]; return false; } if (w) { word = new RegExp(w[1]); return false; } if (x === '--no-merges') { kids = 1; return false; } if (x === '--merges') { kids = 2; return false; } return true; });
        const [f, rest0, sep] = take('git log', a, { oneline: 0, n: 1, graph: 0, all: 0, p: 0, stat: 0, decorate: 0 }), g = find(), r = g.r, revs = [], only = []; const rest = rest0.filter((x, i) => { const m = (sep < 0 || i < sep) && x.match(/^([^.]\S*?)\.\.([^.]\S*)?$/); if (!m) return true; span.push(must(r, m[1])); revs.push(must(r, m[2] || 'HEAD')); return false; });
        rest.forEach((x, i) => { if ((sep < 0 || i < sep) && resolve(r, x)) revs.push(resolve(r, x)); else if (sep >= 0 && i >= sep || get(x) || has(r.index, toPath(g, x))) only.push(toPath(g, x)); else must(r, x); });
        if (!tip(r) && !revs.length) die("your current branch '" + r.head + "' does not have any commits yet");
        const starts = [...new Set((f.all ? [tip(r)].concat(Object.values(r.branches), Object.values(r.far), Object.values(r.tags)) : revs.length ? revs : [tip(r)]).filter(Boolean))], one = h => short(h) + (io.piped ? '' : names(r, h)) + ' ' + title(r.commits[h]);
        if (f.graph) { if (!f.oneline) throw new Fail('git log: the simulator supports --graph only together with --oneline'); graph(r, starts, one).slice(0, f.n ? +f.n : undefined).forEach(l => io.out(l)); return; }
        let list = newest(r, reach(r, starts)); if (span.length) { const old = reach(r, span); list = list.filter(h => !old.has(h)); } if (word) list = list.filter(h => word.test(r.commits[h].msg)); if (kids) list = list.filter(h => (kids === 2) === (r.commits[h].parents.length > 1)); if (only.length) list = list.filter(h => own(r, h).some(c => only.some(p => inside(c.p, p) || (c.from && inside(c.from, p))))); if (f.n) list = list.slice(0, +f.n);
        if (form !== null) { list.forEach(h => { const c = r.commits[h]; io.out(form.replace(/%(an|ae|s|h|H|n)/g, (_, k) => ({ an: c.name, ae: c.email, s: title(c), h: short(h), H: h, n: '\n' }[k]))); }); return; }
        list.forEach((h, i) => { const l = own(r, h), more = r.commits[h].parents.length > 1 ? [] : f.p ? l.flatMap(patch) : f.stat ? summary(l, true) : []; if (f.oneline) { io.out([one(h)].concat(more).join('\n')); return; } io.out((i ? '\n' : '') + card(r, h, io).concat(more.length ? [''].concat(more) : []).join('\n')); });
      },
      show(a, io) {
        const [f, rest] = take('git show', a, { stat: 0, oneline: 0, 'name-only': 0 }), g = find(), r = g.r, x = rest[0] || 'HEAD', i = x.indexOf(':');
        if (i > 0) { const h = must(r, x.slice(0, i)), p = x.slice(i + 1).replace(/^\.\//, ''), v = at(r.commits[h].tree, p); if (v === undefined) die("path '" + p + "' does not exist in '" + x.slice(0, i) + "'"); io.raw(v.slice(1)); return; }
        const h = must(r, x), l = own(r, h), body = r.commits[h].parents.length > 1 ? [] : f.stat ? summary(l, true) : f['name-only'] ? l.map(c => c.p) : l.flatMap(patch); io.out((f.oneline ? [short(h) + names(r, h) + ' ' + title(r.commits[h])] : card(r, h, io).concat('')).concat(body).join('\n'));
      },
      diff(a, io) {
        const [f, rest, sep] = take('git diff', a, { staged: 0, cached: 0, stat: 0, 'name-only': 0, check: 0 }), g = find(), r = g.r, w = files(g), revs = [], only = [];
        rest.forEach((x, i) => { const two_ = x.match(/^(.*?)\.\.(\.?)(.*)$/); if ((sep < 0 || i < sep) && two_) { const A = must(r, two_[1] || 'HEAD'), B = must(r, two_[3] || 'HEAD'); revs.push(two_[2] ? baseOf(r, A, B) : A, B); } else if ((sep < 0 || i < sep) && resolve(r, x)) revs.push(resolve(r, x)); else if (sep >= 0 && i >= sep || get(x) || has(r.index, toPath(g, x))) only.push(toPath(g, x)); else must(r, x); });
        const tracked = o => { const t = {}; Object.keys(o).forEach(p => { if (has(w, p)) t[p] = w[p]; }); return t; };
        const bad = r.merge && !revs.length ? Object.keys(r.merge.bad) : [];
        if (f.check) { let hit = 0; Object.keys(r.index).filter(p => has(w, p) && (bad.includes(p) || w[p] !== at(treeOf(r, tip(r)), p))).forEach(p => cut(w[p].slice(1)).forEach((l, i) => { if (/^(<{7}|={7}|>{7})( |\0|$)/.test(l)) { io.out(p + ':' + (i + 1) + ': leftover conflict marker'); hit = 2; } })); io.code = hit; return; }
        const [A, B] = revs.length > 1 ? [treeOf(r, revs[0]), treeOf(r, revs[1])] : f.staged || f.cached ? [treeOf(r, revs[0] || tip(r)), r.index] : revs.length ? [treeOf(r, revs[0]), tracked(Object.assign({}, r.commits[revs[0]].tree, r.index))] : [r.index, tracked(r.index)];
        const l = changes(A, B).filter(c => !bad.includes(c.p) && (!only.length || only.some(p => inside(c.p, p))));
        if (bad.length) io.note('The real git diff also shows both sides of ' + bad.join(', ') + '. In the simulator, read the file with cat.');
        if (l.length) io.out((f.stat ? summary(l, true) : f['name-only'] ? l.map(c => c.p) : l.flatMap(patch)).join('\n'));
      },
      restore(a, io) {
        const [f, rest] = take('git restore', a, { staged: 0, S: 0, worktree: 0, W: 0, source: 1, s: 1 }), g = find(), r = g.r, src = f.source || f.s, st = f.staged || f.S, w = files(g);
        if (!rest.length) die('you must specify path(s) to restore'); if (st && !tip(r)) die('could not resolve HEAD');
        const from = src ? treeOf(r, must(r, src)) : st ? treeOf(r, tip(r)) : r.index;
        rest.forEach(x => { const p = toPath(g, x), hit = paths(from, r.index).filter(q => inside(q, p)); if (!hit.length) oops("pathspec '" + x + "' did not match any file(s) known to git"); if (!st && r.merge && hit.some(q => has(r.merge.bad, q))) oops("path '" + p + "' is unmerged"); hit.forEach(q => { const v = at(from, q); if (st) { if (v === undefined) delete r.index[q]; else r.index[q] = v; } if (!st || f.worktree || f.W) { if (at(w, q) !== v) put(g, q, v); } }); });
      },
      rm(a, io) {
        const [f, rest] = take('git rm', a, { cached: 0, r: 0, f: 0 }), g = find(), r = g.r, w = files(g); if (!rest.length) die('No pathspec was given. Which files should I remove?');
        rest.forEach(x => {
          const p = toPath(g, x), hit = Object.keys(r.index).sort().filter(q => inside(q, p)); if (!hit.length) die("pathspec '" + x + "' did not match any files"); if (hit[0] !== p && !f.r) die("not removing '" + x + "' recursively without -r");
          const changed = hit.filter(q => !f.f && !f.cached && has(w, q) && w[q] !== at(treeOf(r, tip(r)), q)); if (changed.length) oops('the following file has local modifications:\n    ' + changed.join('\n    ') + '\n(use --cached to keep the file, or -f to force removal)');
          hit.forEach(q => { delete r.index[q]; if (r.merge) delete r.merge.bad[q]; if (!f.cached) put(g, q, undefined); io.out("rm '" + q + "'"); });
        });
      },
      mv(a, io) { const [, rest] = take('git mv', a, { f: 0 }), g = find(); if (rest.length !== 2) throw new Fail('usage: git mv <source> <destination>', 129); const p = toPath(g, rest[0]), hit = Object.keys(g.r.index).filter(q => inside(q, p)); if (!hit.length) die((get(rest[0]) ? 'not under version control' : 'bad source') + ', source=' + rest[0] + ', destination=' + rest[1]); const t = get(rest[1]), to = toPath(g, rest[1]) + (t && t.d ? '/' + p.split('/').pop() : ''); if (get(spot(g, to))) die('destination exists, source=' + p + ', destination=' + to); cmds.mv([rest[0], rest[1]], io); if (io.code) return; hit.forEach(q => { g.r.index[to + q.slice(p.length)] = g.r.index[q]; delete g.r.index[q]; }); },
      revert(a, io) {
        const [f, rest] = take('git revert', a, { 'no-edit': 0, m: 1 }), g = find(), r = g.r; if (!rest.length) throw new Fail('usage: git revert [--no-edit] <commit>', 129);
        const h = must(r, rest[0]), c = r.commits[h], by = who(r); if (c.parents.length > 1 && !f.m) throw new Fail('error: commit ' + h + ' is a merge but no -m option was given.\nfatal: revert failed', 128);
        if (!look(g).clean) oops("your local changes would be overwritten by revert.\nhint: commit your changes or stash them to proceed.\nfatal: revert failed", 128);
        const m = mergeTrees(c.tree, treeOf(r, tip(r)), treeOf(r, c.parents[(f.m || 1) - 1]), 'HEAD', 'parent of ' + short(h) + ' (' + title(c) + ')');
        if (!m.clean) { io.note('Here the real command stops with a conflict, because later commits changed the same lines. The simulator changes nothing.'); throw new Fail('error: could not revert ' + short(h) + '... ' + title(c), 1); }
        const l = changes(treeOf(r, tip(r)), m.tree); if (!l.length) { io.raw(statusText(g) + '\n'); io.code = 1; return; }
        moveTo(g, m.tree, 'merge', 'merge'); const n = record(r, m.tree, 'Revert "' + title(c) + '"\n\nThis reverts commit ' + h + '.', [tip(r)], by); point(r, n, 'revert: Revert "' + title(c) + '"'); io.out([line(r, n), ' Date: ' + r.commits[n].date].concat(summary(l), modes(l)).join('\n')); if (!f['no-edit']) io.note('The real command opens an editor first. Add --no-edit to skip it.');
      },
      reset(a, io) {
        const [f, rest] = take('git reset', a, { hard: 0, soft: 0, mixed: 0 }), g = find(), r = g.r; if (!tip(r)) die("ambiguous argument 'HEAD': unknown revision or path not in the working tree.");
        if (rest[0] && !resolve(r, rest[0]) && (get(rest[0]) || has(r.index, toPath(g, rest[0])))) { git.restore(['--staged'].concat(rest), io); return; }
        const h = must(r, rest[0] || 'HEAD'), w = files(g), to = treeOf(r, h);
        if (f.hard) paths(r.index, to).forEach(p => { if (at(w, p) !== at(to, p)) put(g, p, at(to, p)); }); if (!f.soft) { r.index = Object.assign({}, to); r.merge = null; }
        if (h !== tip(r)) point(r, h, 'reset: moving to ' + (rest[0] || 'HEAD')); if (f.hard) io.out('HEAD is now at ' + short(h) + ' ' + title(r.commits[h])); else if (!f.soft) { const d = look(g).dirty; if (d.length) io.out('Unstaged changes after reset:\n' + d.map(c => c.k + '\t' + c.p).join('\n')); }
      },
      reflog(a, io) { const r = find().r; r.moves.forEach(([h, why], i) => io.out(short(h) + names(r, h) + ' HEAD@{' + i + '}: ' + why)); },
      branch(a, io) {
        const [f, rest] = take('git branch', a, { a: 0, all: 0, r: 0, d: 0, delete: 0, D: 0, m: 0, M: 0, 'show-current': 0, v: 0, 'unset-upstream': 0 }), g = find(), r = g.r;
        if (f['show-current']) { if (r.head) io.out(r.head); return; } if (f['unset-upstream']) { delete r.up[r.head]; return; }
        if (f.d || f.delete || f.D) {
          rest.forEach(b => {
            const h = at(r.branches, b); if (!h) oops("branch '" + b + "' not found"); if (b === r.head) oops("cannot delete branch '" + b + "' used by worktree at '" + g.root + "'");
            const up = at(r.far, at(r.up, b) || ''), inHead = reach(r, [tip(r)]).has(h); if (!f.D && !(up ? reach(r, [up]).has(h) : inHead)) oops("the branch '" + b + "' is not fully merged.\nIf you are sure you want to delete it, run 'git branch -D " + b + "'");
            if (!f.D && up && !inHead) io.err("warning: deleting branch '" + b + "' that has been merged to\n         'refs/remotes/" + r.up[b] + "', but not yet merged to HEAD"); delete r.branches[b]; delete r.up[b]; io.out('Deleted branch ' + b + ' (was ' + short(h) + ').');
          }); return;
        }
        if (f.m || f.M) { const to = rest.pop(), from = rest[0] || r.head; if (!to) die('branch name required'); if (from !== r.head && !has(r.branches, from)) die("no branch named '" + from + "'"); const h = at(r.branches, from); if (to !== from) { if (h) { make(r, to, from); delete r.branches[from]; } if (has(r.up, from)) { r.up[to] = r.up[from]; delete r.up[from]; } if (r.head === from) r.head = to; } return; }
        if (rest.length) { if (!tip(r) && !rest[1]) die("not a valid object name: '" + r.head + "'"); make(r, rest[0], rest[1]); return; }
        const row = (n, h, on) => (on ? '* ' : '  ') + n + (f.v ? ' ' + short(h) + ' ' + title(r.commits[h]) : '');
        if (!f.r) { if (!r.head) io.out('* (HEAD detached at ' + short(r.at) + ')'); Object.keys(r.branches).sort().forEach(b => io.out(row(b, r.branches[b], b === r.head))); } if (f.a || f.all || f.r) Object.keys(r.far).sort().forEach(b => io.out(row((f.r ? '' : 'remotes/') + b, r.far[b])));
      },
      switch(a, io) {
        const [f, rest] = take('git switch', a, { c: 1, create: 1, detach: 0, q: 0, quiet: 0 }), g = find(), r = g.r, name = f.c || f.create || rest[0]; if (f.q || f.quiet) io = Object.assign(Object.create(io), { out() {}, err() {} }); if (!name) die('missing branch or commit argument'); if (r.merge) die('cannot switch branch while merging\nConsider "git merge --quit" or "git worktree add".');
        if (f.c || f.create) { const h = make(r, name, rest[0]); if (rest[0]) moveTo(g, treeOf(r, h), 'checkout', 'switch branches'); const was = r.head || r.at; r.head = name; r.at = ''; if (h) r.moves.unshift([h, 'checkout: moving from ' + was + ' to ' + name]); if (rest[0] && has(r.far, rest[0])) { r.up[name] = rest[0]; io.out("branch '" + name + "' set up to track '" + rest[0] + "'."); } io.err("Switched to a new branch '" + name + "'"); return; }
        if (f.detach) { const h = must(r, name); moveTo(g, treeOf(r, h), 'checkout', 'switch branches'); const was = r.head || r.at; r.head = null; r.at = h; r.moves.unshift([h, 'checkout: moving from ' + was + ' to ' + name]); io.err('HEAD is now at ' + short(h) + ' ' + title(r.commits[h])); return; }
        if (!has(r.branches, name)) { if (has(r.far, 'origin/' + name)) { r.branches[name] = r.far['origin/' + name]; r.up[name] = 'origin/' + name; moveTo(g, treeOf(r, r.branches[name]), 'checkout', 'switch branches'); const was = r.head || r.at; r.head = name; r.at = ''; r.moves.unshift([r.branches[name], 'checkout: moving from ' + was + ' to ' + name]); io.out("branch '" + name + "' set up to track 'origin/" + name + "'."); io.err("Switched to a new branch '" + name + "'"); return; } if (resolve(r, name)) die("a branch is expected, got commit '" + name + "'\nhint: If you want to detach HEAD at the commit, try again with the --detach option."); die('invalid reference: ' + name); }
        goTo(g, name, io);
      },
      checkout(a, io) {
        const [f, rest, sep] = take('git checkout', a, { b: 1, ours: 0, theirs: 0, q: 0, quiet: 0 }), g = find(), r = g.r; if (f.q || f.quiet) io = Object.assign(Object.create(io), { out() {}, err() {} }); if (f.b) { git.switch(['-c', f.b].concat(rest), io); return; }
        if (f.ours || f.theirs) { rest.forEach(x => { const p = toPath(g, x), c = r.merge && at(r.merge.bad, p); if (!c) oops("path '" + p + "' does not have " + (f.ours ? 'our' : 'their') + ' version'); put(g, p, f.ours ? c.o : c.t); }); io.err('Updated ' + count(rest.length, 'path') + ' from the index'); return; }
        if (sep < 0 && rest.length === 1 && (has(r.branches, rest[0]) || has(r.far, 'origin/' + rest[0]))) { git.switch(rest, io); return; } if (sep < 0 && rest.length === 1 && resolve(r, rest[0])) { git.switch(['--detach', rest[0]], io); return; }
        if (!rest.length) return; const src = sep === 1 || (sep < 0 && rest.length > 1 && resolve(r, rest[0])) ? rest.shift() : ''; git.restore((src ? ['--staged', '--worktree', '--source', src] : []).concat(rest), io);
      },
      merge(a, io) {
        const [f, rest] = take('git merge', a, { abort: 0, 'no-ff': 0, 'no-edit': 0, m: 1, 'ff-only': 0 }), g = find(), r = g.r;
        if (f.abort) { if (!r.merge) die('There is no merge to abort (MERGE_HEAD missing).'); git.reset(['--hard'], { out() {} }); return; }
        if (r.merge) die('You have not concluded your merge (MERGE_HEAD exists).\nPlease, commit your changes before you merge.'); if (!rest.length) die('No remote for the current branch.'); const h = resolve(r, rest[0]); if (!h) { throw new Fail('merge: ' + rest[0] + ' - not something we can merge', 1); }
        if (f['ff-only'] && baseOf(r, tip(r), h) !== tip(r) && !reach(r, [tip(r)]).has(h)) die('Not possible to fast-forward, aborting.');
        join(g, h, rest[0], f.m || (has(r.branches, rest[0]) ? "Merge branch '" : has(r.far, rest[0]) ? "Merge remote-tracking branch '" : "Merge commit '") + rest[0] + "'" + into(r), io, f['no-ff']);
      },
      stash(a, io) {
        const g = find(), r = g.r, v = a[0] && a[0][0] !== '-' ? a.shift() : 'push';
        if (v === 'list') { r.stash.forEach((x, i) => io.out('stash@{' + i + '}: ' + x.msg)); return; }
        if (v === 'push') { const [f] = take('git stash', a, { m: 1 }), x = look(g); if (!tip(r)) die('You do not have the initial commit yet'); if (r.merge) oops('could not write index'); if (x.clean) { io.out('No local changes to save'); return; } const w = files(g), t = {}; Object.keys(r.index).forEach(p => { if (has(w, p)) t[p] = w[p]; }); const c = r.commits[tip(r)], msg = (f.m ? 'On ' + (r.head || '(no branch)') + ': ' + f.m : 'WIP on ' + (r.head || '(no branch)') + ': ' + short(tip(r)) + ' ' + title(c)); r.stash.unshift({ msg, tree: t, base: c.tree }); git.reset(['--hard'], { out() {} }); io.out('Saved working directory and index state ' + msg); return; }
        if (v === 'pop' || v === 'apply') { if (!r.stash.length) oops('No stash entries found.'); const x = r.stash[0], m = mergeTrees(x.base, treeOf(r, tip(r)), x.tree, 'Updated upstream', 'Stashed changes'); if (!look(g).clean) oops('Your local changes to the following files would be overwritten by merge:\n' + look(g).dirty.map(c => '\t' + c.p).join('\n') + '\nPlease commit your changes or stash them before you merge.\nAborting'); if (!m.clean) { io.note('Here the real command leaves a conflict in the file, and keeps the stash. The simulator changes nothing.'); throw new Fail('CONFLICT (content): Merge conflict in ' + Object.keys(m.bad).join(', '), 1); } changesRaw(treeOf(r, tip(r)), m.tree).forEach(p => { put(g, p, at(m.tree, p)); if (!has(r.index, p)) r.index[p] = m.tree[p]; }); io.raw(statusText(g) + '\n'); if (v === 'pop') { r.stash.shift(); io.out('Dropped refs/stash@{0} (' + sha1(x.msg) + ')'); } return; }
        throw new Fail('git stash: the simulator supports git stash, git stash list, git stash pop and git stash apply', 129);
      },
      tag(a, io) { const [f, rest] = take('git tag', a, { a: 0, m: 1, d: 0, l: 0 }), r = find().r; if (!rest.length) { Object.keys(r.tags).sort().forEach(t => io.out(t)); return; } if (f.d) { rest.forEach(t => { if (!has(r.tags, t)) oops("tag '" + t + "' not found."); io.out("Deleted tag '" + t + "' (was " + short(r.tags[t]) + ')'); delete r.tags[t]; }); return; } if (!/^\w[\w.-]*$/.test(rest[0]) || rest[0] === '__proto__') die("'" + rest[0] + "' is not a valid tag name."); if (has(r.tags, rest[0])) die("tag '" + rest[0] + "' already exists"); r.tags[rest[0]] = must(r, rest[1] || 'HEAD'); },
      remote(a, io) {
        const g = find(), r = g.r, v = a[0];
        if (!v || v === '-v') { Object.keys(r.remotes).sort().forEach(k => { if (v) io.out(k + '\t' + r.remotes[k] + ' (fetch)\n' + k + '\t' + r.remotes[k] + ' (push)'); else io.out(k); }); return; } const name = a[1];
        if (v === 'add') { if (a.length !== 3) throw new Fail('usage: git remote add <name> <url>', 129); if (!/^\w[\w-]*$/.test(name) || name === '__proto__') die("'" + name + "' is not a valid remote name"); if (has(r.remotes, name)) oops('remote ' + name + ' already exists.', 3); r.remotes[name] = a[2]; return; } if (!has(r.remotes, name)) oops("No such remote: '" + name + "'", 2);
        if (v === 'remove' || v === 'rm') { delete r.remotes[name]; Object.keys(r.far).forEach(k => { if (k.startsWith(name + '/')) delete r.far[k]; }); Object.keys(r.up).forEach(k => { if (r.up[k].startsWith(name + '/')) delete r.up[k]; }); } else if (v === 'set-url' && a[2]) r.remotes[name] = a[2]; else if (v === 'get-url') io.out(r.remotes[name]); else throw new Fail('git remote: the simulator supports add, remove, set-url, get-url and -v', 129);
      },
      fetch(a, io) { const [f, rest] = take('git fetch', a, { prune: 0, p: 0, all: 0 }), r = find().r; if (!rest.length && !has(r.remotes, 'origin')) return; fetch(r, rest[0] || 'origin', io, f.prune || f.p); },
      push(a, io) {
        if (a.includes('-q') || a.includes('--quiet')) { io = quiet(io); a = a.filter(x => x !== '-q' && x !== '--quiet'); }
        const [f, rest] = take('git push', a, { u: 0, 'set-upstream': 0, delete: 0, d: 0, f: 0, force: 0, 'force-with-lease': 0, tags: 0 }), g = find(), r = g.r, name = rest[0] || 'origin', up = f.u || f['set-upstream'];
        if (!rest.length && !Object.keys(r.remotes).length) die('No configured push destination.\nEither specify the URL from the command-line or configure a remote repository using\n\n    git remote add <name> <url>\n\nand then push using the remote name\n\n    git push <name>');
        if (!rest[1] && !f.tags) { if (!r.head) die('You are not currently on a branch.'); if (!up && !has(r.up, r.head)) die('The current branch ' + r.head + ' has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream ' + name + ' ' + r.head + '\n'); }
        const x = far(remoteOf(r, name), true), to = 'To ' + x.show + '.git', b = rest[1] || r.head, no = "\nerror: failed to push some refs to '" + x.show + ".git'", hub = x.repo;
        if (f.delete || f.d) { if (!has(hub.branches, b)) throw new Fail("error: unable to delete '" + b + "': remote ref does not exist" + no, 1); if (b === hub.main) throw new Fail(to + '\n ! [remote rejected] ' + b + ' (refusing to delete the current branch: refs/heads/' + b + ')' + no, 1); delete hub.branches[b]; delete r.far[name + '/' + b]; io.err(to + '\n - [deleted]         ' + b); return; }
        const marks = f.tags ? Object.keys(r.tags) : has(r.tags, b) && !has(r.branches, b) ? [b] : null;
        if (marks) { const t = marks.filter(k => !has(hub.tags, k)); t.forEach(k => { send(r, hub, r.tags[k]); hub.tags[k] = r.tags[k]; }); io.err(t.length ? to + '\n' + t.map(k => ' * [new tag]         ' + k + ' -> ' + k).join('\n') : 'Everything up-to-date'); if (kit.ci) t.forEach(k => kit.ci.tag(hub, k, io)); return; }
        const h = at(r.branches, b); if (!h) throw new Fail('error: src refspec ' + b + ' does not match any' + no, 1); const old = at(hub.branches, b);
        if (old !== h) {
          if (hub.protect && b === hub.main && old) throw new Fail('remote: error: GH013: Repository rule violations found for refs/heads/' + b + '.\nremote:\nremote: - Changes must be made through a pull request.\nremote:\n' + to + '\n ! [remote rejected] ' + b + ' -> ' + b + ' (push declined due to repository rule violations)' + no, 1);
          const force = f.f || f.force || f['force-with-lease'], ff = !old || reach(r, [h]).has(old);
          if (!ff && !force) throw new Fail(to + '\n ! [rejected]        ' + b + ' -> ' + b + (r.commits[old] ? ' (non-fast-forward)' : ' (fetch first)') + no + '\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. If you want to integrate the remote changes, use\nhint: \'git pull\' before pushing again.', 1);
          send(r, hub, h); hub.branches[b] = h; if (!hub.main) hub.main = b; r.far[name + '/' + b] = h;
          io.err((!old && b !== hub.main ? "remote: Create a pull request for '" + b + "' on GitHub by visiting:\nremote:      " + x.web + '/pull/new/' + b + '\n' : '') + to + '\n' + (old ? (ff ? '   ' : ' + ') + short(old) + (ff ? '..' : '...') + short(h) + '  ' + b + ' -> ' + b + (ff ? '' : ' (forced update)') : ' * [new branch]      ' + b + ' -> ' + b));
        } else { r.far[name + '/' + b] = h; io.err('Everything up-to-date'); }
        if (up) { r.up[b] = name + '/' + b; io.out("branch '" + b + "' set up to track '" + name + '/' + b + "'."); }
        if (old !== h && kit.ci) kit.ci.push(hub, b, h, io);
      },
      pull(a, io) {
        const [f, rest] = take('git pull', a, { 'no-rebase': 0, 'ff-only': 0, rebase: 0, 'no-edit': 0 }), g = find(), r = g.r; if (f.rebase) throw new Fail('git pull: the simulator does not support --rebase. Use git pull --no-rebase', 129); if (r.merge) oops('You have not concluded your merge (MERGE_HEAD exists).\nhint: Please, commit your changes before merging.\nfatal: Exiting because of unfinished merge.', 128);
        const up = rest[1] ? rest[0] + '/' + rest[1] : at(r.up, r.head || ''); if (!up) throw new Fail('There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\nSee git-pull(1) for details.\n\n    git pull <remote> <branch>', 1);
        const x = fetch(r, up.split('/')[0], io), h = at(r.far, up); if (!h) die("couldn't find remote ref " + up.split('/').slice(1).join('/')); const mine = tip(r);
        if (mine && !reach(r, [mine]).has(h) && !reach(r, [h]).has(mine)) { if (f['ff-only']) die('Not possible to fast-forward, aborting.'); if (!f['no-rebase'] && conf(r, 'pull.rebase') !== 'false') throw new Fail('hint: You have divergent branches and need to specify how to reconcile them.\nhint: You can do so by running one of the following commands sometime before\nhint: your next pull:\nhint:\nhint:   git config pull.rebase false  # merge\nhint:   git config pull.rebase true   # rebase\nhint:   git config pull.ff only       # fast-forward only\nfatal: Need to specify how to reconcile divergent branches.', 128); }
        join(g, h, h, "Merge branch '" + up.split('/').slice(1).join('/') + "' of " + x.show + into(r), io);
      },
      clone(a, io) {
        const [, rest] = take('git clone', a, {}), url = rest[0]; if (!url) die('You must specify a repository to clone.'); const dir = rest[1] || url.replace(/\/$/, '').split(/[/:]/).pop().replace(/\.git$/, ''), old = get(dir); if (old && (!old.d || Object.keys(old.c).length)) die("destination path '" + dir + "' already exists and is not an empty directory.");
        io.err("Cloning into '" + dir + "'..."); const x = far(url); git.init(['-b', x.repo.main || 'main', dir], { out() {}, err() {} }); const back = s.cwd; s.cwd = abs(dir);
        try { const g = find(); g.r.remotes.origin = x.local ? x.show : url; if (!x.repo.main) { io.err('warning: You appear to have cloned an empty repository.'); return; } fetch(g.r, 'origin', { err() {} }); const h = x.repo.branches[x.repo.main]; g.r.far['origin/HEAD'] = h; g.r.up[g.r.head] = 'origin/' + g.r.head; moveTo(g, treeOf(g.r, h), 'checkout', 'switch branches'); point(g.r, h, 'clone: from ' + url); if (x.local) io.err('done.'); } finally { s.cwd = back; }
      },
      'check-ignore'(a, io) { const [f, rest] = take('git check-ignore', a, { v: 0 }), g = find(), ig = rules(g); let hit = 0; rest.forEach(x => { const p = toPath(g, x), n = get(x), q = ruleFor(ig, p + (n && n.d ? '/.' : '')); if (q) { hit = 1; io.out((f.v ? '.gitignore:' + q.line + ':' + q.raw + '\t' : '') + x); } }); if (!hit) io.code = 1; },
      'rev-parse'(a, io) { const [f, rest] = take('git rev-parse', a, { short: 0, 'abbrev-ref': 0, 'show-toplevel': 0 }), g = find(); if (f['show-toplevel']) { io.out(g.root); return; } rest.forEach(x => { if (f['abbrev-ref'] && x === 'HEAD') { io.out(g.r.head || 'HEAD'); return; } const h = must(g.r, x); io.out(f.short ? short(h) : h); }); },
      'ls-files'(a, io) { const g = find(), w = a.filter(x => x[0] !== '-').map(x => x.replace(/\/+$/, '')); Object.keys(g.r.index).sort().map(p => rel(g, p)).filter(p => !w.length || w.some(x => x === '.' || p === x || p.startsWith(x + '/'))).forEach(p => io.out(p)); }
    };

    /* gh: only what the lessons need */
    function hubRepo() { const g = find(), x = far(at(g.r.remotes, 'origin') || (() => { throw new Fail('no git remotes found', 1); })()); return Object.assign(g, x); }
    const pick = (x, n) => { const p = x.repo.prs.find(z => String(z.n) === String(n || '')) || (!n && x.repo.prs.find(z => z.head === x.r.head && z.state === 'OPEN')); if (!p) throw new Fail(n ? "GraphQL: Could not resolve to a PullRequest with the number of " + n + '. (repository.pullRequest)' : 'no pull requests found for branch "' + x.r.head + '"', 1); return p; };
    const trees = (x, p) => { const b = x.repo.branches[p.base], h = p.tip || x.repo.branches[p.head], base = p.from || baseOf(x.repo, b, h); return { b, h, base }; };
    function gh(a, io) {
      const area = a.shift(), verb = a.shift(), usage = 'gh: the simulator supports gh ssh-key add, gh repo create, and gh pr create, list, view, diff, checks, review and merge, gh run, gh workflow, gh secret and gh variable';
      if (!s.ghNote) { s.ghNote = true; io.note('In real life you run "gh auth login" once, and sign in with your browser. The simulator is already signed in to a pretend GitHub.'); }
      if (area === 'auth') { io.out('github.com\n  ✓ Logged in to github.com account YOUR-NAME (simulated)'); return; }
      if (area === 'ssh-key' && verb === 'add') { const p = a.find(x => x[0] !== '-'); if (!p) throw new Fail(usage, 1); const t = read(p); if (/PRIVATE/.test(t)) throw new Fail('That is your private key. Never send it to anyone. Use the file that ends in .pub', 1); if (!/^ssh-ed25519 /.test(t)) throw new Fail('HTTP 422: Validation Failed (https://api.github.com/user/keys)\nkey is invalid. You must supply a key in OpenSSH public key format', 1); s.hub.key = true; io.out('✓ Public key added to your account'); return; }
      if (area === 'repo' && verb === 'create') { const [f, r] = take('gh repo create', a, { public: 0, private: 0, description: 1, d: 1 }), n = (r[0] || '').split('/').pop(); if (!/^[\w.-]+$/.test(n) || n === '__proto__') throw new Fail('gh repo create: give the repository a name', 1); if (!f.public && !f.private) throw new Fail('`--public`, `--private`, or `--internal` required when not running interactively', 1); if (has(s.hub.repos, n)) throw new Fail('GraphQL: Name already exists on this account (createRepository)', 1); s.hub.repos[n] = { branches: {}, commits: {}, tags: {}, prs: [], main: '', open: !!f.public }; io.out('✓ Created repository YOUR-NAME/' + n + ' on GitHub\n  https://github.com/YOUR-NAME/' + n); return; }
      if (kit.ci && ['run', 'workflow', 'secret', 'variable', 'api'].includes(area)) { kit.ci.gh(area, verb, a, io, hubRepo); return; }
      if (area !== 'pr') throw new Fail(usage, 1);
      const x = hubRepo();
      if (verb === 'create') {
        const [f] = take('gh pr create', a, { title: 1, t: 1, body: 1, b: 1, fill: 0, base: 1, B: 1, head: 1, H: 1 }), head = f.head || f.H || x.r.head, base = f.base || f.B || x.repo.main, h = at(x.repo.branches, head), t = f.title || f.t || (f.fill && h && title(x.repo.commits[h]));
        if (!t) throw new Fail('must provide `--title` and `--body` (or `--fill` or `fill-first` or `--fillverbose`) when not running interactively', 1); if (!h) throw new Fail('aborted: you must first push the current branch to a remote, or use the --head flag', 1); if (head === base || reach(x.repo, [x.repo.branches[base]]).has(h)) throw new Fail('pull request create failed: GraphQL: No commits between ' + base + ' and ' + head + ' (createPullRequest)', 1);
        if (x.repo.prs.some(p => p.head === head && p.state === 'OPEN')) throw new Fail('a pull request for branch "' + head + '" into branch "' + base + '" already exists', 1); const n = x.repo.prs.length + 1; x.repo.prs.push({ n, title: t, body: f.body || f.b || '', head, base, state: 'OPEN', by: 'YOUR-NAME', notes: [] }); io.out(x.web + '/pull/' + n); if (kit.ci) kit.ci.pr(x.repo, x.repo.prs[n - 1], io); return;
      }
      if (verb === 'list') { const l = x.repo.prs.filter(p => p.state === 'OPEN'); if (!l.length) { io.err('no open pull requests in ' + x.web.slice(19)); return; } l.forEach(p => io.out('#' + p.n + '  ' + p.title + '  ' + p.head)); return; }
      const num = a[0] && a[0][0] !== '-' ? a.shift() : '', p = pick(x, num), id = x.web.slice(19) + '#' + p.n;
      if (verb === 'view') { io.out(p.title + ' #' + p.n + '\n' + p.state[0] + p.state.slice(1).toLowerCase() + ' • ' + p.by + ' wants to merge into ' + p.base + ' from ' + p.head + '\n\n  ' + (p.body || 'No description provided') + (p.notes.length ? '\n\n' + p.notes.map(n => n[0] + ' (' + n[1] + '): ' + n[2]).join('\n') : '')); return; }
      if (verb === 'checks' && kit.ci) { const c = kit.ci.checks(x.repo, p.tip || x.repo.branches[p.head]), n = Object.keys(c).sort(), num_ = w => n.filter(k => w.includes(c[k].conclusion)).length, bad = num_(['failure', 'cancelled']); if (!n.length) throw new Fail("no checks reported on the '" + p.head + "' branch", 1); const wait = num_(['queued']), w = Math.max(...n.map(k => k.length)); io.out((bad ? 'Some checks were not successful' : wait ? 'Some checks are still pending' : 'All checks were successful') + '\n' + num_(['cancelled']) + ' cancelled, ' + num_(['failure']) + ' failing, ' + num_(['success']) + ' successful, ' + num_(['skipped']) + ' skipped, and ' + wait + ' pending checks\n'); n.forEach(k => io.out(({ success: '\u2713', failure: 'X', cancelled: 'X', skipped: '-', queued: '*' }[c[k].conclusion]) + '  ' + c[k].run.name + '/' + k.padEnd(w) + '  ' + c[k].secs + 's')); if (bad) io.code = 1; else if (wait) io.code = 8; return; }
      if (verb === 'diff') { const t = trees(x, p); io.out(changes(treeOf(x.repo, t.base), treeOf(x.repo, t.h)).flatMap(patch).join('\n')); return; }
      if (verb === 'review') { const [f] = take('gh pr review', a, { approve: 0, a: 0, comment: 0, c: 0, 'request-changes': 0, r: 0, body: 1, b: 1 }), t = f.body || f.b || ''; const kind = f.approve || f.a ? 'approved' : f.comment || f.c ? 'commented' : f['request-changes'] || f.r ? 'requested changes' : ''; if (!kind) throw new Fail('--approve, --request-changes, or --comment required when not running interactively', 1); if (p.by === 'YOUR-NAME' && kind !== 'commented') throw new Fail('failed to create review: GraphQL: Review Can not ' + (kind === 'approved' ? 'approve' : 'request changes on') + ' your own pull request (addPullRequestReview)', 1); if (kind !== 'approved' && !t) throw new Fail('body cannot be blank for ' + (kind === 'commented' ? 'comment' : 'request-changes') + ' review', 1); p.notes.push(['YOUR-NAME', kind, t || 'Looks good']); io.out((kind === 'approved' ? '✓ Approved' : kind === 'commented' ? '- Reviewed' : '+ Requested changes to') + ' pull request ' + id); return; }
      if (verb === 'merge') {
        const [f] = take('gh pr merge', a, { merge: 0, m: 0, squash: 0, s: 0 }); if (p.state !== 'OPEN') { io.err('! Pull request ' + id + ' was already merged'); return; } if (!(f.merge || f.m || f.squash || f.s)) throw new Fail('--merge, --rebase, or --squash required when not running interactively', 1);
        const t = trees(x, p), m = mergeTrees(treeOf(x.repo, t.base), treeOf(x.repo, t.b), treeOf(x.repo, t.h), p.base, p.head); if (!m.clean) throw new Fail('X Pull request ' + id + ' is not mergeable: the merge commit cannot be cleanly created.\nTo have the pull request merged after all the requirements have been met, add the `--auto` flag.', 1);
        const miss = kit.ci ? kit.ci.missing(x.repo, p) : []; if (miss.length) { io.note('A rule of the repository says that these checks must be green: ' + miss.join(', ')); throw new Fail('X Pull request ' + id + ' is not mergeable: the base branch policy prohibits the merge.\nTo have the pull request merged after all the requirements have been met, add the `--auto` flag.\nTo use administrator privileges to immediately merge the pull request, add the `--admin` flag.', 1); }
        const sq = f.squash || f.s, by = who(x.r); p.from = t.base; p.tip = t.h; x.repo.branches[p.base] = record(x.repo, m.tree, sq ? p.title + ' (#' + p.n + ')' : 'Merge pull request #' + p.n + ' from YOUR-NAME/' + p.head + '\n\n' + p.title, sq ? [t.b] : [t.b, t.h], by); p.state = 'MERGED'; io.out('✓ ' + (sq ? 'Squashed and merged' : 'Merged') + ' pull request ' + id + ' (' + p.title + ')'); if (kit.ci) kit.ci.push(x.repo, p.base, x.repo.branches[p.base], io); return;
      }
      throw new Fail(usage, 1);
    }

    /* for the lessons: the state of a repository, and a teammate who works on GitHub */
    sim.git = path => { const n = sim.get(path + '/.git'); if (!n || !n.repo) return null; const r = n.repo, g = { root: path, r, node: n }, h = tip(r); return { r, head: h, tree: treeOf(r, h), last: h ? r.commits[h] : null, log: h ? newest(r, reach(r, [h])).map(k => r.commits[k].msg.split('\n')[0]) : [], look: () => look(g), gap: () => gap(r) }; };
    sim.hub = s.hub;
    sim.teammate = (repo, branch, files_, msg, start) => { const x = s.hub.repos[repo], old = x.branches[branch] || x.branches[start || x.main], tree = Object.assign({}, treeOf(x, old)); Object.keys(files_).forEach(p => { if (files_[p] === null) delete tree[p]; else tree[p] = '-' + files_[p]; }); x.branches[branch] = record(x, tree, msg, [old], ['Ravi', 'ravi@example.com']); return x; };

    const oldSsh = cmds.ssh;
    return {
      git(a, io) {
        if (a[0] === '--version' || a[0] === 'version') { io.out('git version 2.43.0'); return; }
        if (!a.length || a[0] === 'help' || a[0] === '--help') { io.out('The simulator knows these: ' + Object.keys(git).sort().join(', ')); return; }
        const v = a.shift(); if (!has(git, v)) { if (/^(rebase|cherry-pick|blame|bisect|clean|worktree|submodule|gc|shortlog|describe|am|apply|archive|grep|ls-remote|ls-tree|cat-file|notes|format-patch)$/.test(v)) { io.note('git ' + v + ' is a real command, but the simulator does not have it. Use your practice server.'); io.code = 1; return; } throw new Fail("git: '" + v + "' is not a git command. See 'git --help'.", 1); }
        git[v](a, io);
        try { const g = find(); g.node.c.HEAD.t = g.r.head ? 'ref: refs/heads/' + g.r.head + '\n' : g.r.at + '\n'; } catch (e) { /* not in a repository, or HEAD was deleted by hand */ }
      },
      gh,
      ssh(a, io) {
        const i = a.findIndex(x => /@github\.com$/.test(x)); if (i < 0) return oldSsh(a, io);
        if (!(s.hub.key && get(sshKey()))) throw new Fail(a[i] + ': Permission denied (publickey).', 255);
        io.err("Hi YOUR-NAME! You've successfully authenticated, but GitHub does not provide shell access."); io.code = 1; return undefined;
      }
    };
  });
})();
