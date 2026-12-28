/* ChaiOps simulator, part 3: a very small imitation of PostgreSQL and Redis, for practice only. */
(function () {
  'use strict';
  const DQ = window.DQ, { HELP, PKGS } = DQ.simParts;
  Object.assign(HELP, { psql: 'Talk to PostgreSQL (install it first). psql shop -c "SELECT * FROM products"', createdb: 'Make a database', dropdb: 'Delete a database', createuser: 'Make a database user. --superuser', pg_dump: 'Back up a database. pg_dump shop > shop.sql', pg_isready: 'Check if PostgreSQL answers', 'redis-cli': 'Talk to Redis (install it first). SET GET TTL DEL INCR LPUSH RPOP LLEN LRANGE' });
  Object.assign(PKGS, { postgresql: ['16+257build1.1', 'psql'], 'redis-server': ['5:7.0.15-1build2', 'redis-cli'] });
  class SqlError extends Error {}
  const bad = m => { throw new SqlError('ERROR:  ' + m); };

  /* one SQL session */
  function Session(pg, dbName, role) {
    let db = pg.dbs[dbName], cur = role, saved = null, failed = false;
    const su = () => (pg.roles[cur] || {}).su;
    function tokens(q) { const out = []; const re = /\s+|--[^\n]*|'((?:''|[^'])*)'|"([^"]*)"|(\d+(?:\.\d+)?)|([A-Za-z_]\w*)|(<>|!=|<=|>=|\|\||[-+*/(),.;=<>])/y; let m; while (re.lastIndex < q.length) { const at = re.lastIndex; m = re.exec(q); if (!m) bad(q[at] === "'" ? 'unterminated quoted string at or near "' + q.slice(at, at + 20) + '"' : 'syntax error at or near "' + q[at] + '"'); if (m[1] !== undefined) out.push({ k: 's', v: m[1].replace(/''/g, "'") }); else if (m[2] !== undefined) out.push({ k: 'i', v: m[2] }); else if (m[3]) out.push({ k: 'n', v: +m[3] }); else if (m[4]) out.push({ k: 'i', v: m[4].toLowerCase(), raw: m[4] }); else if (m[5]) out.push({ k: 'o', v: m[5] }); } return out; }
    const table = n => { if (!Object.prototype.hasOwnProperty.call(db.tables, n)) bad('relation "' + n + '" does not exist'); return db.tables[n]; };
    const may = (n, act) => { const t = table(n); if (su() || t.owner === cur || (t.grants[cur] || []).includes(act)) return t; return bad('permission denied for table ' + n); };
    const cmp = (a, b) => (a === null ? (b === null ? 0 : 1) : b === null ? -1 : typeof a === 'number' && typeof b === 'number' ? a - b : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0);
    const fit = (c, v) => { if (v === null) return v; if (c.type === 'int' || c.type === 'num') { const n = typeof v === 'number' ? v : Number(v); if (isNaN(n) || v === '') bad('invalid input syntax for type ' + (c.type === 'int' ? 'integer' : 'numeric') + ': "' + v + '"'); return c.type === 'int' ? Math.round(n) : n; } return String(v); };

    function run(list) { // list of tokens for one statement
      let i = 0; const T = list, at = () => T[i], is = v => !!T[i] && T[i].k !== 's' && T[i].v === v, eat = v => (is(v) ? (i++, true) : false);
      const near = () => bad(T[i] ? 'syntax error at or near "' + (T[i].raw || T[i].v) + '"' : 'syntax error at end of input'), want = v => { if (!eat(v)) near(); }, ident = () => { if (!T[i] || T[i].k !== 'i') near(); return T[i++].v; }, list_ = f => { const o = [f()]; while (eat(',')) o.push(f()); return o; }, end = () => { if (T[i]) near(); };
      /* expressions become functions of (row, group) */
      const node = (f, o) => Object.assign({ f, agg: false }, o), two = (a, b, f) => node((r, g) => { const x = a.f(r, g), y = b.f(r, g); return x === null || y === null ? null : f(x, y); }, { agg: a.agg || b.agg, cols: (a.cols || []).concat(b.cols || []) });
      const or = () => { let a = and(); while (eat('or')) { const x = a, b = and(); a = node((r, g) => x.f(r, g) || b.f(r, g)); } return a; }, and = () => { let a = not(); while (eat('and')) { const x = a, b = not(); a = node((r, g) => x.f(r, g) && b.f(r, g)); } return a; }, not = () => { if (eat('not')) { const a = not(); return node((r, g) => { const v = a.f(r, g); return v === null ? null : !v; }); } return comp(); };
      const comp = () => {
        const a = add(), neg = is('not') && T[i + 1] && ['in', 'like', 'ilike'].includes(T[i + 1].v) ? (i++, true) : false, t = at();
        if (t && t.k === 'o' && ['=', '<>', '!=', '<', '>', '<=', '>='].includes(t.v)) { i++; return two(a, add(), (x, y) => { if (typeof x === 'number' && typeof y === 'string') { if (isNaN(y) || y === '') bad('invalid input syntax for type integer: "' + y + '"'); y = +y; } const c = cmp(x, y); return { '=': c === 0, '<>': c !== 0, '!=': c !== 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[t.v]; }); }
        if (eat('is')) { const n = eat('not'); want('null'); return node((r, g) => (a.f(r, g) === null) !== n); }
        if (is('like') || is('ilike')) { const ic = T[i++].v === 'ilike'; return two(a, add(), (x, y) => new RegExp('^' + y.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', ic ? 'i' : '').test(x) !== neg); }
        if (eat('in')) { want('('); const o = list_(add); want(')'); return node((r, g) => o.some(x => cmp(x.f(r, g), a.f(r, g)) === 0) !== neg); }
        return a;
      };
      const add = () => { let a = mul(); while (is('+') || is('-') || is('||')) { const o = T[i++].v, x = a, b = mul(); a = two(x, b, (p, q) => (o === '+' ? p + q : o === '-' ? p - q : String(p) + q)); } return a; };
      const mul = () => { let a = prim(); while (is('*') || is('/')) { const o = T[i++].v, x = a, b = prim(); a = two(x, b, (p, q) => { if (o === '*') return p * q; if (q === 0) bad('division by zero'); return Number.isInteger(p) && Number.isInteger(q) ? Math.trunc(p / q) : p / q; }); } return a; };
      const prim = () => {
        const t = at(); if (!t) near(); i++;
        if (t.k === 's' || t.k === 'n') return node(() => t.v, { name: '?column?' }); if (t.v === '(') { const a = or(); want(')'); return a; } if (t.v === '-') { const a = prim(); return node((r, g) => -a.f(r, g)); }
        if (t.k !== 'i' || ['from', 'where', 'group', 'order', 'limit', 'join', 'on', 'values', 'as'].includes(t.v)) { i--; near(); } if (t.v === 'null') return node(() => null); if (t.v === 'true' || t.v === 'false') return node(() => t.v === 'true');
        if (eat('(')) {
          if (['count', 'sum', 'avg', 'min', 'max'].includes(t.v)) {
            const star = t.v === 'count' && eat('*'), dis = !star && eat('distinct'), a = star ? null : or(); want(')');
            return node((r, g) => { if (!g) return null; let v = star ? g : g.map(x => a.f(x)).filter(x => x !== null); if (dis) v = [...new Set(v)]; if (t.v === 'count') return v.length; if (!v.length) return null; if (t.v === 'min' || t.v === 'max') return v.reduce((x, y) => ((cmp(x, y) < 0) === (t.v === 'min') ? x : y)); const n = v.reduce((x, y) => x + y, 0); return t.v === 'sum' ? n : +(n / v.length).toFixed(4); }, { agg: true, name: t.v });
          }
          const fn = { lower: x => String(x).toLowerCase(), upper: x => String(x).toUpperCase(), length: x => String(x).length, round: x => Math.round(x) }[t.v]; if (!fn) bad('function ' + t.v + '(unknown) does not exist'); const a = or(); want(')'); return node((r, g) => { const v = a.f(r, g); return v === null ? null : fn(v); }, { agg: a.agg, name: t.v, cols: a.cols });
        }
        let n = t.v; if (eat('.')) n += '.' + ident();
        return node(r => { if (!r || !Object.prototype.hasOwnProperty.call(r, n)) { if (n.includes('.') && !(r && r['$' + n.split('.')[0]])) bad('missing FROM-clause entry for table "' + n.split('.')[0] + '"'); bad('column ' + (n.includes('.') ? n : '"' + n + '"') + ' does not exist'); } if (r[n] && r[n].twice) bad('column reference "' + n + '" is ambiguous'); return r[n]; }, { name: n.split('.').pop(), cols: [n.split('.').pop()] });
      };
      const rowOf = (t, alias, v) => { const o = { ['$' + alias]: true }; t.cols.forEach((c, j) => { o[c.n] = v ? v[j] : null; o[alias + '.' + c.n] = v ? v[j] : null; }); return o; };
      const join = (a, b) => { const o = Object.assign({}, a); Object.keys(b).forEach(x => { o[x] = x in a && !x.includes('.') ? { twice: true } : b[x]; }); return o; };
      const check = (t, name, v, self) => {
        t.cols.forEach((c, j) => {
          if (v[j] === null && (c.nn || c.pk)) bad('null value in column "' + c.n + '" of relation "' + name + '" violates not-null constraint');
          if (c.check && v[j] !== null && !c.check(rowOf(t, name, v))) bad('new row for relation "' + name + '" violates check constraint "' + name + '_' + c.n + '_check"\nDETAIL:  Failing row contains (' + v.join(', ') + ').');
          if ((c.pk || c.uniq) && t.rows.some(r => r !== self && r[j] === v[j])) bad('duplicate key value violates unique constraint "' + name + (c.pk ? '_pkey' : '_' + c.n + '_key') + '"\nDETAIL:  Key (' + c.n + ')=(' + v[j] + ') already exists.');
          if (c.ref && v[j] !== null) { const o = table(c.ref[0]), k = o.cols.findIndex(x => x.n === c.ref[1]); if (!o.rows.some(r => r[k] === v[j])) bad('insert or update on table "' + name + '" violates foreign key constraint "' + name + '_' + c.n + '_fkey"\nDETAIL:  Key (' + c.n + ')=(' + v[j] + ') is not present in table "' + c.ref[0] + '".'); }
        });
      };
      const usedBy = (name, row) => Object.keys(db.tables).forEach(o => db.tables[o].cols.forEach((c, j) => { if (c.ref && c.ref[0] === name) { const k = db.tables[name].cols.findIndex(x => x.n === c.ref[1]); if (db.tables[o].rows.some(r => r[j] === row[k])) bad('update or delete on table "' + name + '" violates foreign key constraint "' + o + '_' + c.n + '_fkey" on table "' + o + '"\nDETAIL:  Key (' + c.ref[1] + ')=(' + row[k] + ') is still referenced from table "' + o + '".'); } }));

      const verb = at().v;
      if (failed && !['rollback', 'commit', 'end'].includes(verb)) bad('current transaction is aborted, commands ignored until end of transaction block');
      if (eat('begin')) { eat('transaction'); end(); saved = [copyOf(), db]; return { tag: 'BEGIN' }; }
      if (eat('commit') || eat('end')) { end(); const f = failed; if (f && saved) undo(); saved = null; failed = false; return { tag: f ? 'ROLLBACK' : 'COMMIT' }; }
      if (eat('rollback')) { end(); if (saved) undo(); saved = null; failed = false; return { tag: 'ROLLBACK' }; }
      if (eat('select')) {
        const items = list_(() => { if (eat('*')) return { star: true }; const e = or(); if (eat('as')) e.name = ident(); else if (at() && at().k === 'i' && !['from', 'where', 'group', 'order', 'limit'].includes(at().v)) e.name = ident(); return e; });
        let rows = [{}], tabs = [];
        if (eat('from')) {
          const src = () => { const n = ident(), t = may(n, 'select'); eat('as'); const al = at() && at().k === 'i' && !['join', 'inner', 'on', 'where', 'group', 'order', 'limit', 'left'].includes(at().v) ? ident() : n; tabs.push([t, al]); return [t, al]; };
          const [t, al] = src(); rows = t.rows.map(r => rowOf(t, al, r)); let empty = rowOf(t, al);
          while (is('join') || is('inner')) { eat('inner'); want('join'); const [t2, a2] = src(); want('on'); const on = or(); on.f(join(empty, rowOf(t2, a2))); empty = join(empty, rowOf(t2, a2)); rows = rows.flatMap(r => t2.rows.map(x => join(r, rowOf(t2, a2, x))).filter(x => on.f(x))); }
          rows.empty = empty;
        }
        const empty = rows.empty || {}; if (eat('where')) { const w = or(); if (w.agg) bad('aggregate functions are not allowed in WHERE'); w.f(empty); rows = rows.filter(r => w.f(r) === true); }
        let cols = items.flatMap(e => (e.star ? tabs.flatMap(([t, al]) => t.cols.map(c => node(r => r[al + '.' + c.n], { name: c.n, cols: [c.n], num: c.type !== 'text' }))) : [e])), out;
        let by = null; if (eat('group')) { want('by'); by = list_(or); } const grouped = by || cols.some(c => c.agg);
        const val = e => (r, g) => e.f(r, g), names = cols.map(c => c.name || '?column?');
        if (grouped) { const ok = (by || []).flatMap(b => b.cols || []); cols.forEach(c => { if (!c.agg) (c.cols || []).forEach(n => { if (!ok.includes(n)) bad('column "' + ((tabs.find(x => x[0].cols.some(y => y.n === n)) || [0, ''])[1]) + '.' + n + '" must appear in the GROUP BY clause or be used in an aggregate function'); }); }); const m = new Map(); rows.forEach(r => { const key = JSON.stringify((by || []).map(b => b.f(r))); if (!m.has(key)) m.set(key, []); m.get(key).push(r); }); if (!by && !m.size) m.set('', []); out = [...m.values()].map(g => ({ r: g[0] || empty, g })); } else { cols.forEach(c => c.f(empty)); out = rows.map(r => ({ r, g: null })); }
        out.forEach(o => { o.v = cols.map(c => val(c)(o.r, o.g)); });
        if (eat('order')) { want('by'); const keys = list_(() => { const j = at() && at().k === 'i' && (!T[i + 1] || T[i + 1].v !== '.') ? names.indexOf(at().v) : at() && at().k === 'n' ? at().v - 1 : -1; let f; if (j >= 0) { i++; f = o => o.v[j]; } else { const e = or(); f = o => e.f(o.r, o.g); } const d = eat('desc') ? -1 : (eat('asc'), 1); return [f, d]; }); out.forEach(o => { o.k = keys.map(k => k[0](o)); }); out.sort((a, b) => { for (let j = 0; j < keys.length; j++) { const c = cmp(a.k[j], b.k[j]) * keys[j][1]; if (c) return c; } return 0; }); }
        if (eat('limit')) { const n = at(); if (!n || n.k !== 'n') near(); i++; out = out.slice(0, n.v); } end();
        return { names, rows: out.map(o => o.v), num: cols.map((c, j) => c.num || (out.length ? out.some(o => o.v[j] !== null) && out.every(o => o.v[j] === null || typeof o.v[j] === 'number') : false)) };
      }
      if (eat('insert')) {
        want('into'); const name = ident(), t = may(name, 'insert'); let cols = t.cols.map(c => c.n); if (eat('(')) { cols = list_(ident); want(')'); } let over = false; if (eat('overriding')) { want('system'); want('value'); over = true; } cols.forEach(n => { if (!t.cols.some(c => c.n === n)) bad('column "' + n + '" of relation "' + name + '" does not exist'); }); want('values');
        const sets = list_(() => { want('('); const v = list_(or).map(e => e.f({})); want(')'); if (v.length > cols.length) bad('INSERT has more expressions than target columns'); if (v.length < cols.length && T.some(x => x.v === '(')) bad('INSERT has more target columns than expressions'); return v; }); end();
        const add_ = []; sets.forEach(v => { const row = t.cols.map(c => { const j = cols.indexOf(c.n); if (c.ident) { if (j < 0) return t.seq++; if (!over) bad('cannot insert a non-DEFAULT value into column "' + c.n + '"\nDETAIL:  Column "' + c.n + '" is an identity column defined as GENERATED ALWAYS.'); t.seq = Math.max(t.seq, v[j] + 1); } return j < 0 ? (c.def === undefined ? null : c.def) : fit(c, v[j]); }); try { check(t, name, row); } catch (e) { t.rows = t.rows.filter(r => !add_.includes(r)); throw e; } t.rows.push(row); add_.push(row); }); return { tag: 'INSERT 0 ' + sets.length };
      }
      if (eat('update')) { const name = ident(), t = may(name, 'update'); want('set'); const set = list_(() => { const n = ident(), j = t.cols.findIndex(c => c.n === n); if (j < 0) bad('column "' + n + '" of relation "' + name + '" does not exist'); want('='); return [j, or()]; }); const w = eat('where') ? or() : null; end(); if (w) w.f(rowOf(t, name)); const hit = t.rows.filter(r => !w || w.f(rowOf(t, name, r)) === true), next = hit.map(r => { const n = r.slice(); set.forEach(([j, e]) => { n[j] = fit(t.cols[j], e.f(rowOf(t, name, r))); }); check(t, name, n, r); return n; }); hit.forEach((r, j) => next[j].forEach((v, k) => { r[k] = v; })); return { tag: 'UPDATE ' + hit.length }; }
      if (eat('delete')) { want('from'); const name = ident(), t = may(name, 'delete'), w = eat('where') ? or() : null; end(); if (w) w.f(rowOf(t, name)); const hit = t.rows.filter(r => !w || w.f(rowOf(t, name, r)) === true); hit.forEach(r => usedBy(name, r)); t.rows = t.rows.filter(r => !hit.includes(r)); return { tag: 'DELETE ' + hit.length }; }
      if (eat('create')) {
        if (eat('database')) { const n = ident(); end(); if (!su() && !(pg.roles[cur] || {}).createdb) bad('permission denied to create database'); if (pg.dbs[n]) bad('database "' + n + '" already exists'); pg.dbs[n] = { owner: cur, tables: {} }; return { tag: 'CREATE DATABASE' }; }
        if (eat('role') || eat('user')) { const n = ident(); if (!su()) bad('permission denied to create role'); if (pg.roles[n]) bad('role "' + n + '" already exists'); const w = T.slice(i).map(x => x.v); pg.roles[n] = { su: w.includes('superuser'), login: T[1].v === 'user' || w.includes('login') }; return { tag: 'CREATE ROLE' }; }
        want('table'); const name = ident(); if (db.tables[name]) bad('relation "' + name + '" already exists'); if (!su() && db.owner !== cur) bad('permission denied for schema public'); want('(');
        const cols = list_(() => {
          const c = { n: ident() }, ty = ident(); c.type = ['int', 'integer', 'bigint', 'smallint'].includes(ty) ? 'int' : ['numeric', 'decimal'].includes(ty) ? 'num' : ['text', 'varchar', 'date', 'timestamp', 'timestamptz'].includes(ty) ? 'text' : bad('type "' + ty + '" does not exist'); c.show = { int: 'integer', num: 'numeric', text: ty === 'varchar' ? 'text' : ty }[c.type]; if (eat('(')) { list_(() => i++); want(')'); }
          for (;;) {
            if (eat('primary')) { want('key'); c.pk = true; } else if (eat('unique')) c.uniq = true; else if (eat('not')) { want('null'); c.nn = true; } else if (eat('default')) c.def = prim().f({}); else if (eat('generated')) { want('always'); want('as'); want('identity'); c.ident = true; }
            else if (eat('references')) { const o = ident(); want('('); const k = ident(); want(')'); const t2 = table(o); if (!t2.cols.some(x => x.n === k)) bad('column "' + k + '" referenced in foreign key constraint does not exist'); c.ref = [o, k]; } else if (eat('check')) { want('('); const from = i, e = or(); c.checkText = T.slice(from, i).map(x => (x.k === 's' ? "'" + x.v + "'" : x.v)).join(' '); want(')'); c.check = r => e.f(r) !== false; } else break;
          } return c;
        }); want(')'); end(); db.tables[name] = { owner: cur, cols, rows: [], seq: 1, grants: {} }; return { tag: 'CREATE TABLE' };
      }
      if (eat('drop')) { if (eat('database')) { const n = ident(); end(); if (!pg.dbs[n]) bad('database "' + n + '" does not exist'); if (n === dbName) bad('cannot drop the currently open database'); delete pg.dbs[n]; return { tag: 'DROP DATABASE' }; } if (eat('role') || eat('user')) { const n = ident(); if (!pg.roles[n]) bad('role "' + n + '" does not exist'); delete pg.roles[n]; return { tag: 'DROP ROLE' }; } want('table'); const n = ident(); end(); const t = table(n); if (!su() && t.owner !== cur) bad('must be owner of table ' + n); const o = Object.keys(db.tables).find(x => x !== n && db.tables[x].cols.some(c => c.ref && c.ref[0] === n)); if (o) bad('cannot drop table ' + n + ' because other objects depend on it'); delete db.tables[n]; return { tag: 'DROP TABLE' }; }
      if (is('grant') || is('revoke')) { const g = T[i++].v === 'grant', acts = list_(ident); want('on'); eat('table'); const tabs = list_(ident); want(g ? 'to' : 'from'); const who = ident(); end(); if (!pg.roles[who]) bad('role "' + who + '" does not exist'); tabs.forEach(n => { const t = table(n); if (!su() && t.owner !== cur) bad('permission denied for table ' + n); acts.forEach(a => { if (!['select', 'insert', 'update', 'delete', 'all'].includes(a)) bad('unrecognized privilege type "' + a + '"'); }); const all = acts.includes('all') ? ['select', 'insert', 'update', 'delete'] : acts, had = t.grants[who] || []; t.grants[who] = g ? [...new Set(had.concat(all))] : had.filter(x => !all.includes(x)); }); return { tag: g ? 'GRANT' : 'REVOKE' }; }
      if (eat('set')) { want('role'); const n = ident(); end(); if (n === 'none') cur = role; else { if (!pg.roles[n]) bad('role "' + n + '" does not exist'); if (!(pg.roles[role] || {}).su && n !== role) bad('permission denied to set role "' + n + '"'); cur = n; } return { tag: 'SET' }; }
      return near();
    }
    // Remembers every table, so a failed transaction can be undone.
    function copyOf() { return Object.keys(db.tables).map(n => [n, db.tables[n], JSON.stringify([db.tables[n].rows, db.tables[n].grants])]); }
    function undo() { db.tables = {}; saved[0].forEach(([n, t, old]) => { [t.rows, t.grants] = JSON.parse(old); db.tables[n] = t; }); }
    const draw = (r, title) => { const w = r.names.map((n, j) => Math.max(n.length, ...r.rows.map(x => show(x[j]).length))), mid = (t, n) => { const l = Math.floor((n - t.length) / 2); return ' '.repeat(l) + t + ' '.repeat(n - t.length - l); }; return (title ? mid(title, w.reduce((a, b) => a + b + 3, -1)).trimEnd() + '\n' : '') + r.names.map((n, j) => ' ' + mid(n, w[j]) + ' ').join('|').trimEnd() + '\n' + w.map(n => '-'.repeat(n + 2)).join('+') + '\n' + r.rows.map(x => x.map((v, j) => ' ' + (r.num && r.num[j] ? show(v).padStart(w[j]) : show(v).padEnd(w[j])) + ' ').join('|').trimEnd() + '\n').join('') + '(' + r.rows.length + (r.rows.length === 1 ? ' row' : ' rows') + ')\n\n'; };
    const show = v => (v === null ? '' : v === true ? 't' : v === false ? 'f' : String(v));
    function meta(q) {
      const [c, a] = q.trim().replace(/;$/, '').split(/\s+/);
      if (c === '\\dt') { const n = Object.keys(db.tables).sort(); return n.length ? draw({ names: ['Schema', 'Name', 'Type', 'Owner'], rows: n.map(x => ['public', x, 'table', db.tables[x].owner]) }, 'List of relations') : bad('x'); }
      if (c === '\\l') return draw({ names: ['Name', 'Owner'], rows: Object.keys(pg.dbs).sort().map(n => [n, pg.dbs[n].owner]) }, 'List of databases'); if (c === '\\du') return draw({ names: ['Role name', 'Attributes'], rows: Object.keys(pg.roles).sort().map(n => [n, pg.roles[n].su ? 'Superuser' : pg.roles[n].login ? '' : 'Cannot login']) }, 'List of roles');
      if (c === '\\d' && a) { const t = table(a); return draw({ names: ['Column', 'Type', 'Nullable'], rows: t.cols.map(x => [x.n, x.show, x.nn || x.pk ? 'not null' : '']) }, 'Table "public.' + a + '"').replace(/\(\d+ rows?\)\n\n$/, '\n'); }
      throw new SqlError('invalid command ' + c + '. The simulator supports \\dt, \\d table, \\l and \\du.');
    }
    // Runs text with one or more statements. Calls out(text) and err(text). Returns true when all worked.
    return { exec(text, out, err, together) {
      let fine = true;
      if (/^\s*\\/.test(text)) { try { out(meta(text)); } catch (e) { if (!(e instanceof SqlError)) throw e; err(e.message === 'ERROR:  x' ? 'Did not find any relations.' : e.message); return e.message === 'ERROR:  x'; } return true; }
      let T; try { T = tokens(text); } catch (e) { if (!(e instanceof SqlError)) throw e; err(e.message); return false; }
      const st = [[]]; T.forEach(t => { if (t.k === 'o' && t.v === ';') st.push([]); else st[st.length - 1].push(t); });
      // psql -c runs all its statements together: one error undoes the others.
      const auto = together && !saved && st.filter(x => x.length).length > 1 && !st.some(x => x[0] && x[0].v === 'begin'); if (auto) saved = [copyOf(), db];
      st.filter(x => x.length).forEach(x => { if (together && !fine) return; try { const r = run(x); out(r.tag ? r.tag + '\n' : draw(r)); } catch (e) { if (!(e instanceof SqlError)) throw e; fine = false; if (saved) failed = true; err(e.message); } }); if (auto) { if (!fine) undo(); saved = null; failed = false; } return fine;
    } };
  }
  const lit = v => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
  function dump(db) { const done = [], names = Object.keys(db.tables).sort((a, b) => (db.tables[a].cols.some(c => c.ref && c.ref[0] === b) ? 1 : db.tables[b].cols.some(c => c.ref && c.ref[0] === a) ? -1 : a < b ? -1 : 1)); names.forEach(n => { const t = db.tables[n]; done.push('CREATE TABLE ' + n + ' (\n' + t.cols.map(c => '    ' + c.n + ' ' + c.show + (c.ident ? ' GENERATED ALWAYS AS IDENTITY' : '') + (c.pk ? ' PRIMARY KEY' : '') + (c.nn ? ' NOT NULL' : '') + (c.uniq ? ' UNIQUE' : '') + (c.ref ? ' REFERENCES ' + c.ref[0] + '(' + c.ref[1] + ')' : '') + (c.checkText ? ' CHECK (' + c.checkText + ')' : '')).join(',\n') + '\n);'); }); names.forEach(n => { const t = db.tables[n]; if (t.rows.length) done.push('INSERT INTO ' + n + ' (' + t.cols.map(c => c.n).join(', ') + ') OVERRIDING SYSTEM VALUE VALUES\n' + t.rows.map(r => '    (' + r.map(lit).join(', ') + ')').join(',\n') + ';'); }); return '--\n-- PostgreSQL database dump (simulated and shortened)\n--\n\n' + done.join('\n\n') + '\n\n-- PostgreSQL database dump complete\n'; }

  DQ.simPacks.push(k => {
    const { s, Fail, read, opt, now, hooks } = k;
    const need = (pkg, cmd) => { if (!s.pkgs[pkg]) throw new Fail(cmd + ': command not found', 127); };
    hooks.postgresql = () => { if (!s.pg) { s.pg = { roles: { postgres: { su: true, login: true } }, dbs: { postgres: { owner: 'postgres', tables: {} } } }; s.users.postgres = 113; s.groups.postgres = [113, []]; } s.units.postgresql = { desc: 'PostgreSQL RDBMS', active: 'inactive', enabled: true, file: '/usr/lib/systemd/system/postgresql.service' }; k.start('postgresql', s.units.postgresql); };
    hooks['redis-server'] = () => { s.redis = s.redis || new Map(); s.units['redis-server'] = { desc: 'Advanced key-value store', active: 'inactive', enabled: true, file: '/usr/lib/systemd/system/redis-server.service' }; k.start('redis-server', s.units['redis-server']); };
    function login(cmd) { need('postgresql', cmd); const pre = cmd === 'psql' ? 'psql: error: ' : cmd + ': error: ', sock = 'connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: '; if (s.units.postgresql.active !== 'active') throw new Fail(pre + sock + 'No such file or directory\n\tIs the server running locally and accepting connections on that socket?', 2); if (!s.pg.roles[s.user]) throw new Fail(pre + sock + 'FATAL:  role "' + s.user + '" does not exist', 2); return [s.pg, pre, sock]; }
    const isSu = () => s.pg.roles[s.user].su;
    k.sim.sql = (db, q) => { if (!s.pg || !s.pg.dbs[db]) return ''; let o = ''; Session(s.pg, db, 'postgres').exec(q, x => { o += x; }, x => { o += x; }); return o; };
    const live = key => { const r = s.redis.get(key); if (r && r.end && +now() >= r.end) { s.redis.delete(key); return undefined; } return r; };
    return {
      psql(a, io) {
        const [pg, pre, sock] = login('psql'), jobs = [], rest = []; let db = '', role = s.user;
        for (let i = 0; i < a.length; i++) { const x = a[i]; if (x === '-c' || x === '-f') { if (a[i + 1] === undefined) throw new Fail('psql: option requires an argument -- \'' + x[1] + "'"); jobs.push([x, a[++i]]); } else if (x === '-d') db = a[++i]; else if (x === '-U') role = a[++i]; else if (x === '-l') jobs.push(['-c', '\\l']); else if (x[0] === '-') throw new Fail('psql: the simulator does not support ' + x); else rest.push(x); }
        db = db || rest[0] || role; if (role !== s.user) throw new Fail(pre + sock + 'FATAL:  Peer authentication failed for user "' + role + '"', 2); if (!pg.dbs[db]) throw new Fail(pre + sock + 'FATAL:  database "' + db + '" does not exist', 2);
        if (!jobs.length) { if (io.in) jobs.push(['-c', io.in]); else { io.note('The real psql now shows a prompt such as ' + db + '=#. The simulator runs one command at a time: psql ' + db + ' -c "SELECT * FROM products"'); return; } }
        const ses = Session(pg, db, role); jobs.forEach(([t, v]) => { let q = v; if (t === '-f') { try { q = read(v); } catch (e) { io.err('psql: error: ' + v + ': ' + e.message); io.code = 1; return; } } const fine = ses.exec(q, x => io.raw(x), x => io.err((t === '-f' && /^ERROR/.test(x) ? 'psql:' + v + ': ' : '') + x), t === '-c'); if (!fine && t === '-c') io.code = 1; else if (t === '-c') io.code = 0; });
      },
      createdb(a) { const [pg] = login('createdb'), n = a[0]; if (!n || n[0] === '-') throw new Fail('createdb: name the new database'); if (!isSu() && !pg.roles[s.user].createdb) throw new Fail('createdb: error: database creation failed: ERROR:  permission denied to create database'); if (pg.dbs[n]) throw new Fail('createdb: error: database creation failed: ERROR:  database "' + n + '" already exists'); pg.dbs[n] = { owner: s.user, tables: {} }; },
      dropdb(a) { const [pg] = login('dropdb'), n = a[0]; if (!pg.dbs[n]) throw new Fail('dropdb: error: database removal failed: ERROR:  database "' + n + '" does not exist'); if (!isSu() && pg.dbs[n].owner !== s.user) throw new Fail('dropdb: error: database removal failed: ERROR:  must be owner of database ' + n); delete pg.dbs[n]; },
      createuser(a) { const [pg] = login('createuser'), n = a.find(x => x[0] !== '-'), f = a.filter(x => x[0] === '-'); if (f.some(x => !['--superuser', '-s', '--createdb', '-d'].includes(x))) throw new Fail('createuser: the simulator supports --superuser and --createdb'); if (!n) throw new Fail('createuser: name the new role'); if (!isSu()) throw new Fail('createuser: error: creation of new role failed: ERROR:  permission denied to create role'); if (pg.roles[n]) throw new Fail('createuser: error: creation of new role failed: ERROR:  role "' + n + '" already exists'); pg.roles[n] = { login: true, su: f.includes('--superuser') || f.includes('-s'), createdb: f.includes('--createdb') || f.includes('-d') }; },
      pg_dump(a, io) { const [pg, pre, sock] = login('pg_dump'), i = a.indexOf('-f'); let to = ''; if (i >= 0) to = a.splice(i, 2)[1]; if (a.some(x => x[0] === '-')) throw new Fail('pg_dump: the simulator supports only -f file'); const db = pg.dbs[a[0]]; if (!db) throw new Fail(pre + sock + 'FATAL:  database "' + (a[0] || s.user) + '" does not exist'); if (!isSu()) Object.keys(db.tables).forEach(n => { if (db.tables[n].owner !== s.user) throw new Fail('pg_dump: error: query failed: ERROR:  permission denied for table ' + n); }); if (to) k.write(to, dump(db)); else io.raw(dump(db)); },
      pg_isready(a, io) { need('postgresql', 'pg_isready'); const up = s.units.postgresql.active === 'active'; io.out('/var/run/postgresql:5432 - ' + (up ? 'accepting connections' : 'no response')); if (!up) io.code = 2; },
      'redis-cli'(a, io) {
        need('redis-server', 'redis-cli'); if (s.units['redis-server'].active !== 'active') throw new Fail('Could not connect to Redis at 127.0.0.1:6379: Connection refused'); if (!a.length) { io.note('The real redis-cli now shows a prompt. The simulator runs one command at a time: redis-cli GET menu'); return; }
        const c = a[0].toUpperCase(), [, key, ...v] = a, t = +now(), str = x => io.out(x === null || x === undefined ? '(nil)' : '"' + x + '"'), num = x => io.out('(integer) ' + x), args = (n, m) => { if (a.length < n || (m && a.length > m)) throw new Fail("(error) ERR wrong number of arguments for '" + c.toLowerCase() + "' command"); }, type = (r, w) => { if (r && Array.isArray(r.v) !== (w === 'list')) throw new Fail('(error) WRONGTYPE Operation against a key holding the wrong kind of value'); return r; }, whole = x => { if (!/^-?\d+$/.test(x)) throw new Fail('(error) ERR value is not an integer or out of range'); return +x; };
        const R = s.redis, row = xs => (xs.length ? xs.forEach((x, i) => io.out((i + 1) + ') "' + x + '"')) : io.out('(empty array)'));
        const push = left => { args(3); const r = type(live(key), 'list') || { v: [] }; v.forEach(x => (left ? r.v.unshift(x) : r.v.push(x))); R.set(key, r); num(r.v.length); }, pop = left => { args(2); const r = type(live(key), 'list'); if (!r) { str(null); return; } str(left ? r.v.shift() : r.v.pop()); if (!r.v.length) R.delete(key); };
        const does = {
          PING() { io.out('PONG'); }, SET() { args(3); let end = 0; if (v.length > 1) { if (v.length !== 3 || v[1].toUpperCase() !== 'EX') throw new Fail('(error) ERR syntax error'); end = t + whole(v[2]) * 1000; } R.set(key, { v: v[0], end }); io.out('OK'); }, SETEX() { args(4, 4); R.set(key, { v: v[1], end: t + whole(v[0]) * 1000 }); io.out('OK'); },
          GET() { args(2, 2); const r = type(live(key), 'string'); str(r && r.v); }, DEL() { args(2); num(a.slice(1).filter(x => live(x) && R.delete(x)).length); }, EXISTS() { args(2); num(a.slice(1).filter(x => live(x)).length); }, TTL() { args(2, 2); const r = live(key); num(!r ? -2 : r.end ? Math.ceil((r.end - t) / 1000) : -1); }, EXPIRE() { args(3, 3); const r = live(key); if (r) r.end = t + whole(v[0]) * 1000; num(r ? 1 : 0); },
          INCR() { args(2, 2); const r = type(live(key), 'string') || { v: '0' }; r.v = String(whole(r.v) + 1); R.set(key, r); num(r.v); }, LPUSH() { push(true); }, RPUSH() { push(false); }, LPOP() { pop(true); }, RPOP() { pop(false); }, LLEN() { args(2, 2); const r = type(live(key), 'list'); num(r ? r.v.length : 0); }, LRANGE() { args(4, 4); const r = type(live(key), 'list'), x = r ? r.v : [], f = whole(v[0]), e = whole(v[1]); row(x.slice(f < 0 ? Math.max(0, x.length + f) : f, e < 0 ? x.length + e + 1 : e + 1)); },
          KEYS() { args(2, 2); const re = new RegExp('^' + key.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$'); row([...R.keys()].filter(x => re.test(x) && live(x))); }, DBSIZE() { num([...R.keys()].filter(live).length); }
        };
        if (!Object.prototype.hasOwnProperty.call(does, c)) throw new Fail("(error) ERR unknown command '" + a[0] + "', or not supported by the simulator"); does[c]();
      }
    };
  });
})();
