/* ChaiOps simulator, part 0: a small Bash. It reads scripts, if, loops, functions, quotes and redirection.
   sim.js calls DQ.makeShell. What it does not know, it refuses with a clear message. */
(function () {
  'use strict';
  const DQ = window.DQ, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  class Syn extends Error { constructor(msg, line, open) { super(msg); this.line = line; this.open = open; } } // open: more input could complete it
  class Exit extends Error { constructor(code) { super('exit'); this.code = code; } }
  class Ret extends Error { constructor(code) { super('return'); this.code = code; } }
  class Jump extends Error { constructor(kind, n) { super(kind); this.kind = kind; this.n = n; } }
  class Halt extends Error {}
  class Drop extends Error { constructor(code) { super('drop'); this.code = code; } } // Bash leaves the rest of this line and goes on with the next one
  const RES = ['if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'until', 'do', 'done', 'case', 'esac', '{', '}', '!', '[[', 'function'];
  const OPS = /^(&&|\|\||;;|&>>|&>|<<<|<<-|<<|\d?>>|\d?>&\d|\d?>\||\d?>|<|;|\||&|\(|\))/;

  /* ---------- reading the text ---------- */
  function Parser(src, line0) {
    let p = 0, line = line0 || 1, tok, wait = [], regex = false;
    const nonly = parts => (parts.every(x => x.t === 'lit' && !x.q) ? parts.map(x => x.v).join('') : null);
    const count = t => { line += (t.match(/\n/g) || []).length; };
    const eof = q => new Syn("unexpected EOF while looking for matching `" + q + "'", line, true);
    const no = what => new Syn('simulator: ' + what + ' is not supported here. Use your practice server.', line);
    const lit = (parts, v, q) => { const l = parts[parts.length - 1]; if (l && l.t === 'lit' && l.q === q) l.v += v; else parts.push({ t: 'lit', v, q }); };

    // Finds the end of $( ) or ( ), and steps over quotes.
    function close(from, end) {
      let d = 0, i = from; const open = end === ')' ? '(' : '{';
      for (; i < src.length; i++) {
        const c = src[i];
        if (c === '\\') i++;
        else if (c === "'" ) { i = src.indexOf("'", i + 1); if (i < 0) throw eof("'"); }
        else if (c === '"') { for (i++; i < src.length && src[i] !== '"'; i++) { if (src[i] === '\\') i++; else if (src.startsWith('$(', i)) i = close(i + 2, ')'); } if (i >= src.length) throw eof('"'); }
        else if (c === open) d++; else if (c === end) { if (!d) return i; d--; }
      }
      throw eof(end);
    }
    function dollar(parts, q) {
      const l0 = line;
      if (src.startsWith('$((', p)) { const e = close(p + 3, ')'); if (src[e + 1] !== ')') throw no('this form of $(( ))'); parts.push({ t: 'ar', src: src.slice(p + 3, e), q }); p = e + 2; return; }
      if (src.startsWith('$(', p)) { const e = close(p + 2, ')'), t = src.slice(p + 2, e); parts.push({ t: 'cmd', src: t, line: l0, q }); count(t); p = e + 1; return; }
      if (src.startsWith('${', p)) { const e = close(p + 2, '}'); parts.push(param(src.slice(p + 2, e), q)); p = e + 1; return; }
      const m = src.slice(p, p + 200).match(/^\$([A-Za-z_]\w*|[0-9?#@*$!-])/);
      if (!m) { if (src[p + 1] === "'" && !q) { const e = src.indexOf("'", p + 2); if (e < 0) throw eof("'"); lit(parts, esc(src.slice(p + 2, e)), true); p = e + 1; return; } lit(parts, '$', q); p++; return; }
      parts.push({ t: 'var', name: m[1], q }); p += m[0].length;
    }
    function param(t, q) {
      let m = t.match(/^#([A-Za-z_]\w*|[@*#])(?:\[([@*])\])?$/); if (m) return { t: 'var', name: m[1], idx: m[2], len: true, q };
      m = t.match(/^([A-Za-z_]\w*|\d+|[?#@*$!])(?:\[([^\]]+)\])?([\s\S]*)$/); if (!m) return { t: 'badsub', src: t };
      const o = { t: 'var', name: m[1], idx: m[2], q }, r = m[3]; if (!r) return o;
      const k = r.match(/^(:-|:=|:\?|:\+|-|=|\?|\+|##|#|%%|%|\/\/|\/|:|\^\^|,,|\^|,)([\s\S]*)$/); if (!k) return { t: 'badsub', src: t };
      o.op = k[1];
      if (o.op === '/' || o.op === '//') { const i = k[2].search(/[^\\]\//); o.a = Parser(i < 0 ? k[2] : k[2].slice(0, i + 1), line).frag(q); o.b = Parser(i < 0 ? '' : k[2].slice(i + 2), line).frag(q); } else if (o.op === ':') o.a = k[2]; else o.a = Parser(k[2], line).frag(q);
      return o;
    }
    const esc = t => t.replace(/\\(n|t|\\|'|"|r|e)/g, (_, c) => ({ n: '\n', t: '\t', r: '\r', e: '\x1b' }[c] || c));
    function dq(parts, end) { const l0 = line; // inside " ", or a here-document when end is empty
      while (p < src.length && (!end || src[p] !== end)) {
        const c = src[p];
        if (c === '$') dollar(parts, true); else if (c === '`') back(parts, true);
        else if (c === '\\' && /[$`"\\\n]/.test(src[p + 1] || '') && (end || src[p + 1] !== '"')) { if (src[p + 1] === '\n') line++; else lit(parts, src[p + 1], true); p += 2; } else { if (c === '\n') line++; lit(parts, c, true); p++; }
      }
      if (end) { if (p >= src.length) { line = l0; throw eof(end); } p++; }
      return parts;
    }
    function back(parts, q) { const e = src.indexOf('`', p + 1); if (e < 0) throw eof('`'); parts.push({ t: 'cmd', src: src.slice(p + 1, e), line, q }); p = e + 1; }
    function word() {
      const parts = []; const start = p;
      while (p < src.length) {
        const c = src[p];
        if (regex ? /\s/.test(c) : /[\s;|&<>()]/.test(c)) {
          const n = c === '(' && !regex && nonly(parts); if (!n || !/^[A-Za-z_]\w*\+?=$/.test(n)) break;
          p++; const list = []; for (;;) { while (/\s/.test(src[p] || '')) { if (src[p] === '\n') line++; p++; } if (p >= src.length) throw eof(')'); if (src[p] === '#') { while (p < src.length && src[p] !== '\n') p++; continue; } if (src[p] === ')') { p++; break; } if (/[;|&<>(]/.test(src[p])) throw new Syn("syntax error near unexpected token `" + src[p] + "'", line); list.push(word().w); }
          return { k: 'word', w: parts, list, raw: src.slice(start, p), line };
        }
        if (c === "'") { const e = src.indexOf("'", p + 1); if (e < 0) throw eof("'"); const t = src.slice(p + 1, e); lit(parts, t, true); count(t); p = e + 1; }
        else if (c === '"') { p++; if (src[p] === '"') { parts.push({ t: 'lit', v: '', q: true }); p++; } else dq(parts, '"'); }
        else if (c === '\\') { if (src[p + 1] === '\n') line++; else lit(parts, src[p + 1] === undefined ? '\\' : src[p + 1], true); p += 2; }
        else if (c === '$') dollar(parts, false); else if (c === '`') back(parts, false); else { lit(parts, c, false); p++; }
      }
      return { k: 'word', w: parts, raw: src.slice(start, p), line };
    }
    function next() {
      for (;;) { if (/[ \t\r]/.test(src[p] || '')) p++; else if (src.startsWith('\\\n', p)) { p += 2; line++; } else if (src[p] === '#') { while (p < src.length && src[p] !== '\n') p++; } else break; }
      if (p >= src.length) { wait.forEach(h => { h.body = []; }); wait = []; return (tok = { k: 'eof', line }); }
      if (src[p] === '\n') {
        const at = line; p++; line++;
        wait.forEach(h => { let t = ''; for (;;) { if (p >= src.length) { h.short = true; break; } let e = src.indexOf('\n', p); if (e < 0) e = src.length; let l = src.slice(p, e); p = e + 1; line++; if (h.tabs) l = l.replace(/^\t+/, ''); if (l === h.end) break; t += l + '\n'; } h.body = h.quoted ? [{ t: 'lit', v: t, q: true }] : Parser(t, at + 1).here(); }); wait = [];
        return (tok = { k: 'nl', v: 'newline', line: at });
      }
      if (/^[<>]\(/.test(src.slice(p, p + 2))) throw no(src.slice(p, p + 2) + ' )');
      const m = !regex && src.slice(p, p + 4).match(OPS); if (m && !(/^\d/.test(m[0]) && !/[><]/.test(m[0]))) { const at = p; p += m[0].length; return (tok = { k: 'op', v: m[0], line, at }); }
      return (tok = word());
    }
    const isOp = v => tok.k === 'op' && tok.v === v, plain = () => (tok.k === 'word' && !tok.list ? nonly(tok.w) : null), isWord = v => plain() === v;
    const odd = () => (tok.k === 'eof' ? new Syn('syntax error: unexpected end of file', tok.line, true) : new Syn("syntax error near unexpected token `" + (tok.k === 'word' ? tok.raw : tok.v) + "'", tok.line));
    const want = v => { if (!isWord(v)) throw odd(); next(); }, skip = () => { while (tok.k === 'nl') next(); };

    function list(ends) {
      const items = []; skip();
      while (!(tok.k === 'eof' || isOp(')') || isOp(';;') || (tok.k === 'word' && ends.includes(plain())))) { items.push(chain()); if (isOp(';') || tok.k === 'nl') { next(); skip(); } else break; }
      if (!items.length) throw odd(); return { t: 'list', items };
    }
    function chain() { const first = pipe(), rest = []; while (isOp('&&') || isOp('||')) { const o = tok.v; next(); skip(); rest.push([o, pipe()]); } if (isOp('&')) throw no('a command in the background (&)'); return rest.length ? { t: 'chain', first, rest } : first; }
    function pipe() { let neg = false; while (isWord('!')) { neg = !neg; next(); } const cmds = [command()]; while (isOp('|')) { next(); skip(); cmds.push(command()); } return { t: 'pipe', cmds, neg }; }
    function redir(out) {
      if (tok.k !== 'op' || !/[<>]/.test(tok.v)) return false; const o = tok.v; next();
      if (/&\d$/.test(o)) { out.push({ dup: +o.slice(-1), fd: /^\d/.test(o) ? +o[0] : 1 }); return true; }
      if (tok.k !== 'word') throw odd(); const r = { fd: /^\d/.test(o) ? +o[0] : o[0] === '<' ? 0 : 1, op: o.replace(/^\d/, '').replace('|', ''), w: tok.w };
      if (o === '<<' || o === '<<-') { r.quoted = tok.w.some(x => x.q); r.end = tok.w.map(x => x.v).join(''); r.tabs = o === '<<-'; wait.push(r); }
      out.push(r); next(); return true;
    }
    const wrap = n => { n.redirs = []; while (redir(n.redirs)); return n; };
    function command() {
      const at = tok.line;
      if (isOp('(')) { if (src[p] === '(') { const e = close(p + 1, ')'), t = src.slice(p + 1, e); if (src[e + 1] !== ')') throw no('this form of (( ))'); p = e + 2; next(); return wrap({ t: 'arith', src: t, line: at }); } next(); const body = list([]); if (!isOp(')')) throw odd(); next(); return wrap({ t: 'sub', body }); }
      if (tok.k !== 'word') throw odd();
      const k = plain();
      if (k === 'if') { const arms = []; let other = null; next(); let c = list(['then']); want('then'); arms.push([c, list(['elif', 'else', 'fi'])]); while (isWord('elif')) { next(); c = list(['then']); want('then'); arms.push([c, list(['elif', 'else', 'fi'])]); } if (isWord('else')) { next(); other = list(['fi']); } want('fi'); return wrap({ t: 'if', arms, other }); }
      if (k === 'while' || k === 'until') { next(); const c = list(['do']); want('do'); const body = list(['done']); want('done'); return wrap({ t: 'while', until: k === 'until', c, body }); }
      if (k === 'for') {
        next(); if (isOp('(') && src[p] === '(') { const e = close(p + 1, ')'), x = src.slice(p + 1, e).split(';'); p = e + 2; next(); if (isOp(';')) next(); skip(); want('do'); const body = list(['done']); want('done'); return wrap({ t: 'cfor', x, body }); }
        const name = plain(); if (!name) throw odd(); if (!/^[A-Za-z_]\w*$/.test(name)) throw new Syn("`" + name + "': not a valid identifier", tok.line); next(); let ws = null; skip(); if (isWord('in')) { next(); ws = []; while (tok.k === 'word') { ws.push(tok.w); next(); } if (!isOp(';') && tok.k !== 'nl') throw odd(); }
        if (isOp(';')) next(); skip(); want('do'); const body = list(['done']); want('done'); return wrap({ t: 'for', name, ws, body, line: at });
      }
      if (k === 'case') { next(); if (tok.k !== 'word') throw odd(); const w = tok.w, arms = []; next(); skip(); want('in'); skip(); while (!isWord('esac')) { if (isOp('(')) next(); const pats = []; for (;;) { if (tok.k !== 'word') throw odd(); pats.push(tok.w); next(); if (!isOp('|')) break; next(); } if (!isOp(')')) throw odd(); next(); skip(); const body = isOp(';;') || isWord('esac') ? null : list(['esac']); arms.push([pats, body]); if (isOp(';;')) { next(); skip(); } else if (!isWord('esac')) throw odd(); } next(); return wrap({ t: 'case', w, arms }); }
      if (k === '{') { next(); const body = list(['}']); want('}'); return wrap({ t: 'group', body }); }
      if (k === '[[') { next(); const x = cond(); if (!isWord(']]')) throw odd(); next(); return wrap({ t: 'cond', x, line: at }); }
      if (k === 'function') { next(); const name = plain(); if (!name) throw odd(); next(); if (isOp('(')) { next(); if (!isOp(')')) throw odd(); next(); } skip(); return { t: 'def', name, body: command() }; }
      if (RES.includes(k)) throw odd();
      const n = { t: 'simple', sets: [], words: [], redirs: [], line: at };
      for (;;) {
        if (redir(n.redirs)) continue; if (tok.k !== 'word') break;
        const f = tok.w[0], m = !n.words.length && f && f.t === 'lit' && !f.q && f.v.match(/^([A-Za-z_]\w*)(?:\[(\w+)\])?(\+?)=/);
        if (m) n.sets.push({ name: m[1], idx: m[2], add: !!m[3], list: tok.list, w: [{ t: 'lit', v: f.v.slice(m[0].length), q: false }].concat(tok.w.slice(1)).filter((x, i) => i || x.v) });
        else n.words.push(tok.w);
        const only = n.words.length === 1 && !n.sets.length && plain(); next();
        if (only && isOp('(')) { next(); if (!isOp(')')) throw odd(); next(); skip(); return { t: 'def', name: only, body: command() }; }
      }
      return n;
    }
    function cond() { let a = condAnd(); while (isOp('||')) { next(); a = ['or', a, condAnd()]; } return a; }
    function condAnd() { let a = condNot(); while (isOp('&&')) { next(); a = ['and', a, condNot()]; } return a; }
    function condNot() {
      if (isWord('!')) { next(); return ['not', condNot()]; } if (isOp('(')) { next(); const a = cond(); if (!isOp(')')) throw odd(); next(); return a; }
      if (tok.k !== 'word') throw odd(); const a = tok.w, u = plain(); next();
      if (/^-[a-zA-Z]$/.test(u || '') && tok.k === 'word' && !isWord(']]')) { const b = tok.w; next(); return ['un', u, b]; }
      const o = tok.k === 'op' && (tok.v === '<' || tok.v === '>') ? tok.v : plain();
      if (/^(==?|!=|=~|<|>|-(eq|ne|lt|le|gt|ge|nt|ot))$/.test(o || '')) { regex = o === '=~'; next(); regex = false; if (tok.k !== 'word') throw odd(); const b = tok.w; next(); return ['bin', o, a, b]; }
      return ['un', '-n', a];
    }
    return {
      // Gives one complete line at a time, as Bash does: earlier lines run before a later mistake is found.
      line() { if (!tok) next(); skip(); if (tok.k === 'eof') return null; const items = []; for (;;) { items.push(chain()); if (isOp(';')) { next(); if (tok.k === 'nl' || tok.k === 'eof') break; } else break; } if (tok.k !== 'nl' && tok.k !== 'eof') throw odd(); return { t: 'list', items }; },
      frag(q) { const parts = []; while (p < src.length) { const c = src[p]; if (!q && c === "'") { const e = src.indexOf("'", p + 1); if (e < 0) throw eof("'"); lit(parts, src.slice(p + 1, e), true); p = e + 1; } else if (c === '"') { p++; if (src[p] === '"') { parts.push({ t: 'lit', v: '', q: true }); p++; } else dq(parts, '"'); } else if (c === '\\') { lit(parts, src[p + 1] || '', true); p += 2; } else if (c === '$') dollar(parts, q); else { lit(parts, c, q && !/[*?[\]]/.test(c)); p++; } } return parts; },
      here() { return dq([], ''); }
    };
  }

  /* ---------- running it ---------- */
  DQ.makeShell = function (k) {
    const { s, Fail, abs, get, read, write, can, home, call, cmds } = k;
    const fresh = (name, args, script) => ({ name, args, script, opts: {}, traps: {}, cond: 0, line: 1, frames: [], sub: 0, code: 0 });
    let sh = fresh('bash', [], false), steps = 0, funcs = Object.create(null), exported = new Set(), deep = 0;
    s.vars = Object.create(null);
    const tick = () => { if (++steps > 20000) throw new Halt('The simulator stopped this. It looks like an endless loop. On a real server you press Ctrl+C.'); };
    const say = (c, msg) => c.e((sh.script ? sh.name + ': line ' + sh.line + ': ' : 'bash: ') + msg + '\n');

    /* variables */
    const BUILT = { HOME: home, USER: () => s.user, LOGNAME: () => s.user, PWD: () => s.cwd, HOSTNAME: () => s.host, SHELL: () => '/bin/bash', UID: () => String(s.users[s.user]), EUID: () => String(s.users[s.user]), RANDOM: () => String(Math.floor(Math.random() * 32768)), LINENO: () => String(sh.line), SECONDS: () => '0' };
    function val(n) {
      if (n === '?') return String(s.code); if (n === '#') return String(sh.args.length); if (n === '@' || n === '*') return sh.args.join(' '); if (n === '0') return sh.name; if (/^\d+$/.test(n)) return sh.args[n - 1]; if (n === '$') return '1204'; if (n === '!' || n === '-') return '';
      const v = s.vars[n]; if (v !== undefined) return Array.isArray(v) ? v[0] : v; if (n === 'PATH') return '/usr/local/bin:/usr/bin:/bin'; return has(BUILT, n) ? BUILT[n]() : undefined;
    }
    const readonly = new Set();
    const drop = f => { f.drop = true; return f; };
    function put(n, v) { if (readonly.has(n)) throw drop(new Fail('bash: ' + n + ': readonly variable')); s.vars[n] = v; if (sh.opts.a) exported.add(n); }
    const env = () => { const e = { HOME: home(), USER: s.user, PATH: val('PATH'), PWD: s.cwd, SHELL: '/bin/bash' }; exported.forEach(n => { if (s.vars[n] !== undefined && !Array.isArray(s.vars[n])) e[n] = s.vars[n]; }); return e; };

    /* arithmetic */
    function calc(text, c) { try { return calc0(text.replace(/^\s+/, ''), c); } catch (e) { if (e instanceof Fail && !e.fatal) drop(e); throw e; } }
    function calc0(text, c) {
      const t = text.replace(/\$\{?(\w+|#)\}?/g, (_, n) => { const v = val(n); if (v === undefined) unset(n); return v || '0'; }).match(/\s+|\d+|[A-Za-z_]\w*|\*\*|\+\+|--|&&|\|\||[<>=!]=|[-+*/%]=|[-+*/%<>!=()?:,]|./g) || []; const T = t.filter(x => x.trim()); let i = 0;
      const bad = () => new Fail('bash: ' + text + ': syntax error: operand expected (error token is "' + (T[i] || (text.match(/[^\w\s]\s*$/) || [''])[0]) + '")'), num = n => { const v = val(n); if (v === undefined) unset(n); if (v === undefined || v === '') return 0; if (/^\s*-?\d+\s*$/.test(v)) return parseInt(v, 10); if (/^[A-Za-z_]\w*$/.test(v) && v !== n) return num(v); throw new Fail('bash: ' + v + ': syntax error: invalid arithmetic operator (error token is "' + v.replace(/^\s*-?\d*/, '') + '")'); };
      const lv = [['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%'], ['**']];
      const two = (o, a, b) => { switch (o) { case '||': return +(!!a || !!b); case '&&': return +(!!a && !!b); case '==': return +(a === b); case '!=': return +(a !== b); case '<': return +(a < b); case '>': return +(a > b); case '<=': return +(a <= b); case '>=': return +(a >= b); case '+': return a + b; case '-': return a - b; case '*': return a * b; case '**': return Math.pow(a, b); default: if (!b) throw new Fail('bash: ' + text + ': division by 0 (error token is "' + T[i - 1] + '")'); return o === '/' ? Math.trunc(a / b) : a % b; } };
      function bin(n) { if (n >= lv.length) return unary(); let a = bin(n + 1); while (lv[n].includes(T[i])) { const o = T[i++]; a = two(o, a, bin(n + 1)); } return a; }
      function unary() { const x = T[i]; if (x === '-') { i++; return -unary(); } if (x === '+') { i++; return unary(); } if (x === '!') { i++; return +!unary(); } if (x === '++' || x === '--') { i++; const n = T[i++], v = num(n) + (x === '++' ? 1 : -1); put(n, String(v)); return v; } if (x === '(') { i++; const v = top(); if (T[i++] !== ')') throw bad(); return v; } if (/^\d+$/.test(x || '')) { i++; if (/^0\d/.test(x)) { if (/[89]/.test(x)) throw new Fail('bash: ' + x + ': value too great for base (error token is "' + x + '")'); return parseInt(x, 8); } return parseInt(x, 10); } if (/^[A-Za-z_]/.test(x || '')) { i++; if (T[i] === '++' || T[i] === '--') { const v = num(x); put(x, String(v + (T[i++] === '++' ? 1 : -1))); return v; } return num(x); } throw bad(); }
      function top() { const n = T[i], o = T[i + 1]; if (/^[A-Za-z_]/.test(n || '') && /^[-+*/%]?=$/.test(o || '')) { i += 2; const v = top(), r = o === '=' ? v : two(o[0], num(n), v); put(n, String(r)); return r; } const a = bin(0); if (T[i] === '?') { i++; const y = top(); if (T[i++] !== ':') throw bad(); const z = top(); return a ? y : z; } return a; }
      if (!T.length) return 0; const r = top(); if (i < T.length) throw bad(); return r;
    }
    const unset = n => { if (sh.opts.u) { const e = new Fail('bash: ' + (/^\d/.test(n) ? '$' : '') + n + ': unbound variable'); e.fatal = true; throw e; } };

    /* patterns: a field holds its text and a pattern in which quoted signs are plain */
    const safe = t => t.replace(/[\\*?[\]]/g, '\\$&');
    function patRe(p, ends) { let r = '', i = 0; while (i < p.length) { const ch = p[i]; if (ch === '\\') { r += (p[i + 1] || '').replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'); i += 2; } else if (ch === '*') { r += '[\\s\\S]*'; i++; } else if (ch === '?') { r += '[\\s\\S]'; i++; } else if (ch === '[') { const e = p.indexOf(']', i + 2); if (e < 0) { r += '\\['; i++; } else { r += '[' + p.slice(i + 1, e).replace(/^!/, '^').replace(/\\/g, '\\\\').replace(/\[:(\w+):\]?/g, '') + ']'; i = e + 1; } } else { r += ch.replace(/[.+^${}()|\]\\/]/g, '\\$&'); i++; } } return new RegExp(ends === undefined ? '^' + r + '$' : ends.replace('X', r)); }
    function glob(f) {
      if (!f.g || !/(^|[^\\])[*?[]/.test(f.p)) return [f.v]; const root = f.p[0] === '/', seg = f.p.split('/').filter(Boolean); let hits = [root ? '/' : ''];
      seg.forEach((x, i) => { const magic = /(^|[^\\])[*?[]/.test(x), name = x.replace(/\\(.)/g, '$1'), nextHits = []; hits.forEach(h => { let n; try { n = get(h || '.'); } catch (e) { n = null; } if (!n || !n.d) return; if (!magic) { if (name === '.' || name === '..' || has(n.c, name)) nextHits.push(h + name + (i < seg.length - 1 ? '/' : '')); return; } if (!can(n, 4)) return; const re = patRe(x); Object.keys(n.c).filter(z => re.test(z) && (z[0] !== '.' || x[0] === '.')).sort().forEach(z => { if (i === seg.length - 1 || n.c[z].d) nextHits.push(h + z + (i < seg.length - 1 ? '/' : '')); }); }); hits = nextHits; });
      if (hits.length && f.p.endsWith('/')) hits = hits.filter(h => { try { return get(h).d; } catch (e) { return false; } }).map(h => h + '/'); return hits.length ? hits : [f.v];
    }

    /* turning words into text */
    function param(x, c) { // gives a string, a list (for "$@" and arrays) or undefined
      let arr = null, v;
      if ((x.name === '@' || x.name === '*') && !x.idx) arr = sh.args; else if (x.idx === '@' || x.idx === '*') { const a = s.vars[x.name]; arr = a === undefined ? [] : Array.isArray(a) ? a.filter(z => z !== undefined) : [a]; }
      else if (x.idx !== undefined) { const a = s.vars[x.name]; v = Array.isArray(a) ? a[calc(x.idx, c)] : calc(x.idx, c) === 0 ? a : undefined; } else v = val(x.name);
      if (x.len) { if (arr) return String(arr.length); if (x.name === '#') return String(sh.args.length); if (v === undefined) unset(x.name); return String((v || '').length); }
      if (arr && !x.op) return x.name === '*' || x.idx === '*' ? { star: true, arr } : { arr };
      if (!x.op) { if (v === undefined) unset(x.idx ? x.name + '[' + x.idx + ']' : x.name); return v; }
      if (arr) v = arr.length ? arr.join(' ') : undefined; const empty = x.op[0] === ':' ? !v : v === undefined, o = x.op.replace(/^:(?=.)/, '');
      if (x.op === ':') { if (v === undefined) unset(x.name); const m = x.a.split(':'), t = v || '', a = calc(m[0], c), from = a < 0 ? t.length + a : a; if (m[1] === undefined) return t.slice(from); const l = calc(m[1], c); return l < 0 ? t.slice(from, l) : t.substr(from, l); }
      if (o === '-') return empty ? text(x.a, c) : v; if (o === '+') return empty ? '' : text(x.a, c); if (o === '=') { if (empty) { v = text(x.a, c); put(x.name, v); } return v; }
      if (o === '?') { if (empty) { const e = new Fail('bash: ' + x.name + ': ' + (text(x.a, c) || 'parameter null or not set')); e.fatal = true; throw e; } return v; }
      if (v === undefined) unset(x.name); v = v || ''; if (o === '^^') return v.toUpperCase(); if (o === ',,') return v.toLowerCase(); if (o === '^') return v.slice(0, 1).toUpperCase() + v.slice(1); if (o === ',') return v.slice(0, 1).toLowerCase() + v.slice(1);
      const p = pattern(x.a, c);
      if (o === '/' || o === '//') { if (!p) return v; const lazy = patRe(p, 'X'), r = text(x.b, c); return v.replace(new RegExp(lazy.source, o === '//' ? 'g' : ''), () => r); }
      const re = patRe(p); if (o[0] === '#') { for (let i = o === '#' ? 0 : v.length; i >= 0 && i <= v.length; i += o === '#' ? 1 : -1) if (re.test(v.slice(0, i))) return v.slice(i); } else for (let i = o === '%' ? v.length : 0; i >= 0 && i <= v.length; i += o === '%' ? -1 : 1) if (re.test(v.slice(i))) return v.slice(0, i); return v;
    }
    function part(x, c) { if (x.t === 'lit') return x.v; if (x.t === 'ar') return String(calc(x.src, c)); if (x.t === 'cmd') return capture(x.src, c, x.line); if (x.t === 'badsub') throw drop(new Fail('bash: ${' + x.src + '}: bad substitution')); return param(x, c); }
    const flat = v => (v === undefined ? '' : v.arr ? v.arr.join(' ') : v);
    const tilde = v => (/^~(\/|$)/.test(v) ? home() + v.slice(1) : v);
    function text(w, c) { return w.map((x, i) => { const v = flat(part(x, c)); return !i && x.t === 'lit' && !x.q ? tilde(v) : v; }).join(''); }
    function pattern(w, c) { return w.map(x => { const v = flat(part(x, c)); return x.q ? safe(v) : x.t === 'lit' ? v.replace(/\\/g, '\\\\') : v; }).join(''); }
    function braces(w) { // {a,b} and {1..3}
      for (let i = 0; i < w.length; i++) { const m = w[i].t === 'lit' && !w[i].q && w[i].v.match(/^([\s\S]*?)\{([^{}\s]*,[^{}\s]*|(-?\d+)\.\.(-?\d+))\}([\s\S]*)$/); if (!m) continue; let list; if (m[3] !== undefined) { const a = +m[3], b = +m[4], pad = /^0\d/.test(m[3]) ? m[3].length : 0; if (Math.abs(b - a) > 5000) return [w]; list = []; for (let n = a; a <= b ? n <= b : n >= b; n += a <= b ? 1 : -1) list.push(String(n).padStart(pad, '0')); } else list = m[2].split(','); return list.flatMap(z => braces(w.slice(0, i).concat([{ t: 'lit', v: m[1] + z + m[5], q: false }], w.slice(i + 1)))); } return [w];
    }
    function fields(words, c) {
      const out = [];
      words.flatMap(braces).forEach(w => {
        let cur = null; const add = (v, p, g) => { cur = cur || { v: '', p: '', g: false }; cur.v += v; cur.p += p; cur.g = cur.g || g; }, cut = () => { if (cur) out.push(...glob(cur)); cur = null; };
        w.forEach((x, i) => {
          const v = part(x, c); if (x.t === 'lit') { const y = !i && !x.q ? tilde(x.v) : x.v; add(y, x.q ? safe(y) : y.replace(/\\/g, '\\\\'), !x.q); return; }
          if (v && v.arr) { if (x.q && v.star) { add(v.arr.join(' '), safe(v.arr.join(' ')), false); return; } v.arr.forEach((y, j) => { if (j) cut(); if (x.q) add(y, safe(y), false); else split(y); }); return; }
          if (x.q) { add(v || '', safe(v || ''), false); return; } if (v) split(v);
        });
        function split(v) { const ifs = s.vars.IFS === undefined ? ' \t\n' : s.vars.IFS; if (!ifs) { add(v, v, true); return; } const white = new RegExp('[' + (ifs.replace(/[^ \t\n]/g, '') || '\\0') + ']'); let i = 0; while (i < v.length) { if (ifs.includes(v[i])) { if (!white.test(v[i]) && !cur) add('', '', false); cut(); i++; while (white.test(v[i] || '')) i++; } else { add(v[i], v[i], true); i++; } } }
        cut();
      });
      return out;
    }

    /* smaller shells: $( ), ( ) and pipes keep their changes to themselves */
    function inside(f) {
      const keep = { vars: Object.assign(Object.create(null), s.vars), cwd: s.cwd, funcs, exported, opts: sh.opts, args: sh.args, traps: sh.traps };
      Object.keys(keep.vars).forEach(n => { if (Array.isArray(keep.vars[n])) keep.vars[n] = keep.vars[n].slice(); }); funcs = Object.assign(Object.create(null), funcs); exported = new Set(exported); sh.opts = Object.assign({}, sh.opts); sh.traps = {}; sh.sub++;
      if (++deep > 40) { deep = 0; throw new Halt('The simulator stopped this. A script or function calls itself again and again.'); }
      try { return f(); } catch (e) { if (e instanceof Exit || e instanceof Drop) return (s.code = e.code); throw e; } finally { deep--; sh.sub--; s.vars = keep.vars; s.cwd = keep.cwd; funcs = keep.funcs; exported = keep.exported; sh.opts = keep.opts; sh.args = keep.args; sh.traps = keep.traps; }
    }
    function capture(src, c, line) { let o = ''; const cc = Object.assign({}, c, { o: x => { o += x; }, tty: false }); inside(() => { sh.opts.e = false; sh.plus = (sh.plus || 0) + 1; try { return lines(src, cc, line); } finally { sh.plus--; } }); sh.last = s.code; return o.replace(/\n+$/, ''); }
    const go = (n, c) => { try { run(n, c); } catch (e) { if (!(e instanceof Drop)) throw e; s.code = e.code; } };
    function lines(src, c, line) { const P = Parser(src, line); s.code = 0; for (;;) { const n = P.line(); if (!n) return s.code; go(n, c); } }

    /* files: >, >>, <, 2>&1, << */
    function open(redirs, c) {
      if (!redirs || !redirs.length) return c; const n = Object.assign({}, c);
      redirs.forEach(r => {
        if (r.dup !== undefined) { if (r.fd === 2) n.e = r.dup === 1 ? n.o : n.e; else n.o = r.dup === 2 ? n.e : n.o; return; }
        if (r.op === '<<' || r.op === '<<-') { n.in = { t: r.body.map(x => flat(part(x, c))).join('') }; return; } if (r.op === '<<<') { n.in = { t: text(r.w, c) + '\n' }; return; }
        const f = fields([r.w], c); if (f.length !== 1) throw new Fail('bash: ' + (f.length ? '$' : '') + 'ambiguous redirect'); const name = f[0], u = s.user, full = abs(name), as = fn => { const v = s.user; s.user = u; try { fn(); } finally { s.user = v; } };
        try { if (r.op === '<') { n.in = { t: read(name) }; return; } if (!name) throw new Fail('No such file or directory'); write(name, '', r.op.endsWith('>>')); } catch (e) { if (!(e instanceof Fail)) throw e; throw new Fail('bash: ' + name + ': ' + e.message); }
        const to = x => as(() => { try { write(full, x, true); } catch (e) { if (!(e instanceof Fail)) throw e; throw new Fail('bash: ' + name + ': ' + e.message); } });
        if (r.op[0] === '&') n.o = n.e = to; else if (r.fd === 2) n.e = to; else n.o = to; if (r.fd !== 2) n.tty = false;
      });
      return n;
    }

    /* the nodes */
    const soft = f => { sh.cond++; try { return f(); } finally { sh.cond--; } };
    function run(n, c) {
      tick();
      switch (n.t) {
        case 'list': n.items.forEach(x => run(x, c)); return s.code;
        case 'chain': { let code = n.rest.length ? soft(() => run(n.first, c)) : run(n.first, c); n.rest.forEach(([o, x], i) => { if ((o === '&&') === (code === 0)) code = i < n.rest.length - 1 ? soft(() => run(x, c)) : run(x, c); }); return code; }
        case 'pipe': return pipe(n, c);
        default:
      }
      if (n.t === 'simple') return simple(n, c);
      if (n.t === 'def') { funcs[n.name] = n.body; return (s.code = 0); }
      if (n.line) sh.line = n.line;
      let d; try { d = open(n.redirs, c); } catch (e) { return trouble(e, c); }
      const loop = body => { try { run(body, d); } catch (e) { if (!(e instanceof Jump)) throw e; if (e.n > 1) { e.n--; throw e; } return e.kind; } return ''; };
      try {
        switch (n.t) {
          case 'group': return run(n.body, d);
          case 'sub': return inside(() => run(n.body, d));
          case 'if': for (const [q, b] of n.arms) if (soft(() => run(q, d)) === 0) return run(b, d); s.code = 0; return n.other ? run(n.other, d) : 0;
          case 'while': { let code = 0; while ((soft(() => run(n.c, d)) === 0) !== n.until) { tick(); const j = loop(n.body); code = s.code; if (j === 'break') { code = 0; break; } } return (s.code = code); }
          case 'for': { const list = n.ws ? fields(n.ws, d) : sh.args; s.code = 0; for (const x of list) { tick(); put(n.name, x); if (loop(n.body) === 'break') { s.code = 0; break; } } return s.code; }
          case 'cfor': { calc(n.x[0] || '', d); s.code = 0; while (!(n.x[1] || '').trim() || calc(n.x[1], d)) { tick(); if (loop(n.body) === 'break') { s.code = 0; break; } calc(n.x[2] || '', d); } return s.code; }
          case 'case': { const v = text(n.w, d); s.code = 0; for (const [pats, b] of n.arms) if (pats.some(p => patRe(pattern(p, d)).test(v))) return b ? run(b, d) : 0; return 0; }
          case 'arith': try { return (s.code = calc(n.src, d) ? 0 : 1); } catch (e) { if (e.drop) { e.drop = false; e.message = e.message.replace(/^bash: /, 'bash: ((: '); } throw e; }
          case 'cond': return (s.code = truth(n.x, d) ? 0 : 1);
          default: throw new Fail('simulator: this is not supported');
        }
      } catch (e) { return trouble(e, d); }
    }
    function trouble(e, c) {
      if (e instanceof Syn) { if (/^simulator/.test(e.message)) c.e(e.message + '\n'); else say(c, e.message); s.code = 2; return 2; }
      if (!(e instanceof Fail)) throw e; const m = e.message.match(/^bash: ([\s\S]*)$/); if (m) say(c, m[1]); else if (m || (sh.script && /^[^:\s]+: command not found$/.test(e.message))) say(c, e.message); else c.e(e.message + '\n');
      s.code = e.code; if ((e.fatal || (e.drop && sh.opts.e && !sh.cond)) && (sh.script || sh.sub)) throw new Exit(e.code); if (e.drop) throw new Drop(e.code); return e.code;
    }
    function pipe(n, c) {
      let code;
      if (n.cmds.length === 1) code = n.neg ? soft(() => run(n.cmds[0], c)) : run(n.cmds[0], c);
      else { let feed = c.in; const codes = n.cmds.map((x, i) => { const last = i === n.cmds.length - 1, buf = []; const d = Object.assign({}, c, { in: feed }, last ? {} : { o: t => buf.push(t), tty: false }); inside(() => run(x, d)); feed = { t: buf.join('') }; return s.code; }); code = codes[codes.length - 1]; if (sh.opts.pipefail && !code) code = codes.filter(Boolean).pop() || 0; }
      if (n.neg) code = code ? 0 : 1; s.code = code;
      if (code && !n.neg && !sh.cond) { if (sh.traps.ERR) { const t = sh.traps.ERR; sh.traps.ERR = ''; lines(t, c, sh.line); sh.traps.ERR = t; s.code = code; } if (sh.opts.e) throw new Exit(code); }
      return code;
    }
    function truth(x, c) {
      if (x[0] === 'or') return truth(x[1], c) || truth(x[2], c); if (x[0] === 'and') return truth(x[1], c) && truth(x[2], c); if (x[0] === 'not') return !truth(x[1], c);
      if (x[0] === 'un') return file(x[1], text(x[2], c)); const [, o, a, b] = x, v = text(a, c);
      if (o === '==' || o === '=') return patRe(pattern(b, c)).test(v); if (o === '!=') return !patRe(pattern(b, c)).test(v); if (o === '<') return v < text(b, c); if (o === '>') return v > text(b, c);
      if (o === '=~') { let m; try { m = v.match(new RegExp(b.map(z => (z.q && z.t === 'lit' ? z.v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : flat(part(z, c)))).join(''))); } catch (e) { throw new Fail('bash: this pattern is not correct', 2); } s.vars.BASH_REMATCH = m ? [...m].map(z => z || '') : []; return !!m; }
      return compare(o, calc(v || '0', c), calc(text(b, c) || '0', c));
    }
    const compare = (o, a, b) => ({ '-eq': a === b, '-ne': a !== b, '-lt': a < b, '-le': a <= b, '-gt': a > b, '-ge': a >= b }[o]);
    function file(o, v) {
      if (o === '-n') return v !== ''; if (o === '-z') return v === ''; if (o === '-v') return s.vars[v] !== undefined; if (o === '-t') return true; let n; try { n = v === '' ? null : v === '/dev/null' ? { t: '', m: 0o666, o: 'root', g: 'root' } : get(v); } catch (e) { n = null; }
      if (!n) return false; switch (o) { case '-e': case '-a': return true; case '-f': return !n.d; case '-d': return !!n.d; case '-s': return !!n.d || n.z > 0 || n.t.length > 0; case '-r': return can(n, 4); case '-w': return can(n, 2); case '-x': return s.user === 'root' ? !!(n.m & 0o111) || !!n.d : can(n, 1); case '-L': case '-h': return false; default: throw new Fail('bash: test: ' + o + ': the simulator does not support this', 2); }
    }

    function simple(n, c) {
      sh.line = n.line; let argv, d;
      try {
        sh.last = 0; argv = fields(n.words, c); d = open(n.redirs, c);
        const sets = n.sets.map(x => [x, x.list ? fields(x.list, c) : text(x.w, c)]);
        const assign = ([x, v]) => { if (x.list) { put(x.name, x.add ? [].concat(s.vars[x.name] === undefined ? [] : s.vars[x.name], v) : v); return; } if (x.idx !== undefined) { const a = [].concat(s.vars[x.name] === undefined ? [] : s.vars[x.name]); a[calc(x.idx, c)] = v; put(x.name, a); return; } if (Array.isArray(s.vars[x.name]) && !x.add) { s.vars[x.name][0] = v; return; } put(x.name, x.add ? (val(x.name) || '') + v : v); };
        if (sh.opts.x && (argv.length || sets.length)) c.e('+'.repeat(1 + (sh.plus || 0)) + ' ' + sets.map(([x, v]) => x.name + '=' + show(v)).concat(argv.map(show)).join(' ') + '\n');
        if (!argv.length) { sets.forEach(assign); return (s.code = sh.last); }
        const old = sets.map(([x]) => [x.name, s.vars[x.name], exported.has(x.name)]); sets.forEach(z => { assign(z); exported.add(z[0].name); });
        try { return (s.code = act(argv, d)); } finally { old.forEach(([a, b, e]) => { if (b === undefined) delete s.vars[a]; else s.vars[a] = b; if (!e) exported.delete(a); }); }
      } catch (e) { return trouble(e, d || c); }
    }
    const show = v => (Array.isArray(v) ? '(' + v.map(show).join(' ') + ')' : v === '' || /[^\w@%+=:,./-]/.test(v) ? "'" + v.replace(/'/g, "'\\''") + "'" : v);
    function makeIo(c) {
      const io = { code: 0, piped: !c.tty, root: c.root, ctx: c, raw: x => { if (x !== '' && x !== undefined) c.o(String(x)); }, out: x => c.o(x + '\n'), err: x => c.e(x + '\n'), note: x => c.i(x + '\n') }; let took;
      Object.defineProperty(io, 'in', { enumerable: true, get() { if (took === undefined) { took = c.in ? c.in.t : null; if (c.in) c.in.t = ''; } return took; }, set(v) { took = v; } }); return io;
    }
    function act(argv, c) {
      const name = argv[0], io = makeIo(c);
      if (funcs[name]) return invoke(funcs[name], argv.slice(1), c);
      if (has(builtin, name)) { const r = builtin[name](argv.slice(1), io, c); return typeof r === 'number' ? r : io.code; }
      call(argv, io); return io.code;
    }
    function invoke(body, args, c) {
      const old = sh.args; sh.args = args; sh.frames.push(Object.create(null)); if (++deep > 40) { deep = 0; throw new Halt('The simulator stopped this. A function calls itself again and again.'); }
      try { return run(body, c); } catch (e) { if (e instanceof Ret) return (s.code = e.code); throw e; } finally { deep--; sh.args = old; const f = sh.frames.pop(); Object.keys(f).forEach(n => { if (f[n] === undefined) delete s.vars[n]; else s.vars[n] = f[n]; }); }
    }
    const codeOf = (a, name) => { if (a[0] === undefined) return s.code; if (!/^-?\d+$/.test(a[0])) { const e = new Fail('bash: ' + name + ': ' + a[0] + ': numeric argument required', 2); throw e; } return ((+a[0] % 256) + 256) % 256; };
    const setVars = (a, f) => a.forEach(x => { const m = x.match(/^([A-Za-z_]\w*)(?:=([\s\S]*))?$/); if (!m) throw new Fail("bash: `" + x + "': not a valid identifier"); f(m[1], m[2]); });

    const builtin = {
      ':'() {}, true() { return 0; }, false() { return 1; },
      exit(a, io, c) { if (!sh.script && !sh.sub) { io.note('This is a simulation, so there is nothing to leave.'); return 0; } throw new Exit(codeOf(a, 'exit')); },
      return(a) { if (!sh.frames.length && !sh.sourced) throw new Fail("bash: return: can only `return' from a function or sourced script"); throw new Ret(codeOf(a, 'return')); },
      break(a) { throw new Jump('break', +(a[0] || 1)); }, continue(a) { throw new Jump('continue', +(a[0] || 1)); },
      cd(a, io) { if (a[0] === '-') { if (!sh.back) throw new Fail('bash: cd: OLDPWD not set'); a = [sh.back]; io.out(sh.back); } const was = s.cwd; cmds.cd(a, io); sh.back = was; },
      shift(a) { const n = +(a[0] || 1); if (n > sh.args.length) return 1; sh.args = sh.args.slice(n); return 0; },
      set(a, io) {
        if (!a.length) { Object.keys(s.vars).sort().forEach(n => io.out(n + '=' + show(s.vars[n]))); return; }
        for (let i = 0; i < a.length; i++) {
          const x = a[i]; if (x === '--') { sh.args = a.slice(i + 1); return; } if (!/^[-+][a-zA-Z]+$/.test(x)) { sh.args = a.slice(i); return; }
          for (const ch of x.slice(1)) { const on = x[0] === '-'; if (ch === 'o') { const o = a[++i], m = { errexit: 'e', nounset: 'u', pipefail: 'pipefail', xtrace: 'x' }[o]; if (!m) throw new Fail('bash: set: ' + o + ': invalid option name', 2); flag(m, on); } else if ('aeux'.includes(ch)) flag(ch, on); else if (!'EhBm'.includes(ch)) throw new Fail('bash: set: ' + x[0] + ch + ': the simulator does not support this option', 2); }
        }
        function flag(m, on) { if (!sh.script && !sh.sub && m === 'e') io.note('At the prompt, set -e would close your terminal after the next error. The simulator ignores it here. Use it in scripts.'); else sh.opts[m] = on; }
      },
      export(a, io) { if (!a.length || a[0] === '-p') { const e = env(); Object.keys(e).sort().forEach(n => io.out('declare -x ' + n + '="' + e[n] + '"')); return; } setVars(a, (n, v) => { if (v !== undefined) put(n, v); exported.add(n); }); },
      readonly(a) { setVars(a, (n, v) => { if (v !== undefined) put(n, v); readonly.add(n); }); },
      local(a) { if (!sh.frames.length) throw new Fail('bash: local: can only be used in a function'); const f = sh.frames[sh.frames.length - 1]; setVars(a, (n, v) => { if (!(n in f)) f[n] = s.vars[n]; if (v === undefined) delete s.vars[n]; else put(n, v); }); return 0; },
      declare(a) { if (/^-/.test(a[0] || '')) { if (a[0] === '-a') a = a.slice(1); else throw new Fail('simulator: declare ' + a[0] + ' is not supported here. Use your practice server.', 2); } setVars(a, (n, v) => { if (v !== undefined) put(n, v); else if (s.vars[n] === undefined) s.vars[n] = []; }); },
      unset(a) { a.forEach(n => { if (n === '-f' || n === '-v') return; if (readonly.has(n)) throw new Fail('bash: unset: ' + n + ': cannot unset: readonly variable'); delete s.vars[n]; delete funcs[n]; exported.delete(n); }); },
      trap(a, io) { if (!a.length) { Object.keys(sh.traps).forEach(t => io.out("trap -- '" + sh.traps[t] + "' " + t)); return; } if (a.length < 2) throw new Fail('bash: trap: usage: trap [-lp] [[arg] signal_spec ...]', 2); a.slice(1).forEach(t => { t = t.replace(/^SIG/, ''); if (!['EXIT', 'ERR', 'INT', 'TERM', 'HUP', '0'].includes(t)) throw new Fail('bash: trap: ' + t + ': invalid signal specification'); if (a[0] === '-') delete sh.traps[t]; else sh.traps[t === '0' ? 'EXIT' : t] = a[0]; }); },
      read(a, io, c) {
        let raw = false, names = [], prompt = ''; for (let i = 0; i < a.length; i++) { if (a[i] === '-p') prompt = a[++i]; else if (a[i] === '-rp') { raw = true; prompt = a[++i]; } else if (a[i] === '-r') raw = true; else if (a[i] === '-s') ; else if (a[i][0] === '-') throw new Fail('simulator: read ' + a[i] + ' is not supported here'); else names.push(a[i]); }
        if (!c.in) { if (prompt) c.o(prompt + '\n'); io.note('The simulator cannot wait for your answer. Send one in: echo "Asha" | ./script.sh'); names.forEach(n => put(n, '')); return 1; }
        if (c.in.t === '') { names.forEach(n => put(n, '')); return 1; } const e = c.in.t.indexOf('\n'); let l = e < 0 ? c.in.t : c.in.t.slice(0, e); c.in.t = e < 0 ? '' : c.in.t.slice(e + 1); if (!raw) l = l.replace(/\\(.)/g, '$1');
        if (!names.length) { put('REPLY', l); return e < 0 ? 1 : 0; } const ifs = s.vars.IFS === undefined ? ' \t\n' : s.vars.IFS, ws = z => z !== '' && ' \t\n'.includes(z) && ifs.includes(z); let i = 0; while (ws(l[i] || '')) i++; let end = l.length; while (end > i && ws(l[end - 1])) end--; l = l.slice(i, end);
        names.forEach((n, j) => { if (j === names.length - 1) { put(n, l); return; } let k2 = 0; while (k2 < l.length && !(ifs && ifs.includes(l[k2]))) k2++; put(n, l.slice(0, k2)); let q = k2; while (ws(l[q] || '')) q++; if (q < l.length && ifs.includes(l[q]) && !ws(l[q])) { q++; while (ws(l[q] || '')) q++; } l = l.slice(Math.max(q, k2)); }); return e < 0 ? 1 : 0;
      },
      source(a, io, c) { if (!a[0]) throw new Fail('bash: source: filename argument required', 2); let t; try { t = read(a[0]); } catch (e) { if (!(e instanceof Fail)) throw e; throw new Fail('bash: ' + a[0] + ': ' + e.message); } const was = sh.sourced; sh.sourced = true; try { return lines(t, c); } catch (e) { if (e instanceof Ret) return e.code; throw e; } finally { sh.sourced = was; } },
      eval(a, io, c) { return lines(a.join(' '), c, sh.line); },
      test(a) { return test(a, 'test'); }, '['(a) { if (a[a.length - 1] !== ']') throw new Fail("bash: [: missing `]'", 2); return test(a.slice(0, -1), '['); },
      echo(a, io) { let n = false, e = false; while (/^-[neE]+$/.test(a[0] || '')) { if (a[0].includes('n')) n = true; if (a[0].includes('e')) e = true; a = a.slice(1); } const t = a.join(' '); io.raw((e ? back(t) : t) + (n ? '' : '\n')); },
      printf(a, io) {
        if (!a.length) throw new Fail('bash: printf: usage: printf [-v var] format [arguments]', 2); const f = back(a[0]); let i = 1, guard = 0;
        do { const start = i; io.raw(f.replace(/%(%|([-0+ ]*)(\d*)(?:\.(\d+))?([sdifxb]))/g, (all, w, fl, wid, pr, t) => { if (w === '%') return '%'; let v = a[i++]; if (t === 's' || t === 'b') { v = v === undefined ? '' : t === 'b' ? back(v) : v; if (pr !== undefined) v = v.slice(0, +pr); } else { const x = v === undefined || v === '' ? 0 : Number(v); if (isNaN(x)) { say(io.ctx, 'printf: ' + v + ': invalid number'); io.code = 1; v = 0; } else v = x; v = t === 'f' ? v.toFixed(pr === undefined ? 6 : +pr) : t === 'x' ? Math.trunc(v).toString(16) : String(Math.trunc(v)); if (fl.includes('+') && v[0] !== '-') v = '+' + v; } return fl.includes('-') ? v.padEnd(+wid) : fl.includes('0') && t !== 's' ? (v[0] === '-' ? '-' + v.slice(1).padStart(+wid - 1, '0') : v.padStart(+wid, '0')) : v.padStart(+wid); })); if (i === start) break; } while (i < a.length && ++guard < 999); return io.code;
      },
      type(a, io) { a.forEach(n => { if (funcs[n]) io.out(n + ' is a function'); else if (has(builtin, n)) io.out(n + ' is a shell builtin'); else { const f = find(n); if (f) io.out(n + ' is ' + f); else { say(io.ctx, 'type: ' + n + ': not found'); io.code = 1; } } }); },
      command(a, io, c) { if (!a.length) return 0; if (a[0] !== '-v') { call(a, io); return io.code; } a.slice(1).forEach(n => { const f = funcs[n] || has(builtin, n) ? n : find(n); if (f) io.out(f); else io.code = 1; }); return io.code; },
      env(a, io, c) { if (!a.length) { const e = env(); Object.keys(e).forEach(n => io.out(n + '=' + e[n])); return 0; } const sets = []; while (/^[A-Za-z_]\w*=/.test(a[0] || '')) sets.push(a.shift()); return inside(() => { setVars(sets, (n, v) => { put(n, v); exported.add(n); }); return (s.code = act(a, c)); }); }, printenv(a, io) { const e = env(); if (a[0]) { if (e[a[0]] === undefined) return 1; io.out(e[a[0]]); return 0; } Object.keys(e).forEach(n => io.out(n + '=' + e[n])); return 0; },
      wait() { return 0; }
    };
    builtin['.'] = builtin.source;
    const back = t => t.replace(/\\(n|t|r|\\|"|e|033|a)/g, (_, c) => ({ n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', a: '' }[c] !== undefined ? { n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', a: '' }[c] : ''));
    const find = n => { let o = ''; try { cmds.which([n], { out: x => { o = x; }, code: 0 }); } catch (e) { o = ''; } return o; };
    function test(a, name) {
      const no = m => new Fail('bash: ' + name + ': ' + m, 2), int = v => { if (!/^\s*[-+]?\d+\s*$/.test(v)) throw no(v + ': integer expression expected'); return +v; };
      const one = x => {
        if (x[0] === '!' && x.length > 1) return !one(x.slice(1)); if (!x.length) return false; if (x.length === 1) return x[0] !== '';
        if (x.length === 2) { if (!/^-[a-zA-Z]$/.test(x[0])) throw no(x[0] + ': unary operator expected'); return file(x[0], x[1]); }
        if (x.length === 3) { const [p, o, r] = x; if (o === '=' || o === '==') return p === r; if (o === '!=') return p !== r; if (o === '<' || o === '>') return o === '<' ? p < r : p > r; if (/^-(eq|ne|lt|le|gt|ge)$/.test(o)) return compare(o, int(p), int(r)); if (o === '-a') return p !== '' && r !== ''; if (o === '-o') return p !== '' || r !== ''; throw no(o + ': binary operator expected'); }
        let i = x.indexOf('-o'); if (i > 0) return one(x.slice(0, i)) || one(x.slice(i + 1)); i = x.indexOf('-a'); if (i > 0) return one(x.slice(0, i)) && one(x.slice(i + 1)); throw no('too many arguments');
      };
      return one(a) ? 0 : 1;
    }

    // Runs a script file in its own shell. ctx is the place for its output.
    function script(t, name, args, c, opts) {
      const old = { sh, funcs, exported, vars: s.vars, cwd: s.cwd }; if (++deep > 20) { deep = 0; throw new Halt('The simulator stopped this. A script starts itself again and again.'); }
      const vars = Object.create(null); exported.forEach(n => { vars[n] = s.vars[n]; }); sh = fresh(name, args, true); Object.assign(sh.opts, opts); funcs = Object.create(null); exported = new Set(exported); s.vars = vars; let code = 0;
      const guard = f => { try { return f(); } catch (e) { if (e instanceof Exit) return e.code; if (e instanceof Jump || e instanceof Ret) return s.code; if (e instanceof Syn) { if (/^simulator/.test(e.message)) c.e(e.message + '\n'); else { c.e(name + ': line ' + e.line + ': ' + e.message + '\n'); if (/^syntax error near/.test(e.message)) c.e(name + ': line ' + e.line + ': `' + (t.split('\n')[e.line - 1] || '') + "'\n"); } return 2; } throw e; } };
      try { code = guard(() => lines(t, c)); s.code = code; if (sh.traps.EXIT) { const x = sh.traps.EXIT; sh.traps = {}; sh.opts.e = false; const z = guard(() => { const P = Parser(x, 1); for (;;) { const n = P.line(); if (!n) return code; go(n, c); } }); code = z; } } finally { deep--; sh = old.sh; funcs = old.funcs; exported = old.exported; s.vars = old.vars; s.cwd = old.cwd; }
      return (s.code = code);
    }
    // Only reads the script and reports mistakes in its form: bash -n
    function check(t, name) { const P = Parser(t); try { while (P.line()); return ''; } catch (e) { if (!(e instanceof Syn)) throw e; return name + ': line ' + e.line + ': ' + e.message + (/^syntax error near/.test(e.message) ? '\n' + name + ': line ' + e.line + ': `' + (t.split('\n')[e.line - 1] || '') + "'" : ''); } }

    function prompt(t, c) {
      steps = 0; deep = 0; sh.cond = 0; sh.frames = []; sh.sub = 0; const old = s.code, P = Parser(t);
      try { for (;;) { const n = P.line(); if (!n) return; go(n, c); } }
      catch (e) {
        if (e instanceof Syn) { c.e((/^simulator/.test(e.message) ? '' : 'bash: ') + e.message + '\n'); if (e.open) c.i('The command is not complete. A real terminal now waits for the rest. Here, write it on one line, press Shift+Enter for a new line, or use nano to make a file.\n'); s.code = 2; }
        else if (e instanceof Halt) { c.i(e.message + '\n'); s.code = 130; } else if (e instanceof Fail) trouble(e, c); else if (e instanceof Exit || e instanceof Ret || e instanceof Jump) s.code = e.code || 0; else throw e;
      }
      return old;
    }
    return { prompt, script, check, env, inShell: (t, c) => inside(() => lines(t, c)), Halt };
  };
  DQ.bashParser = Parser;
})();
