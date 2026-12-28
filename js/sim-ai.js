/* ChaiOps simulator, part 16: a pretend Ollama for Stage 12.
   There is NO artificial intelligence in here. The "model" gives fixed answers that follow a few rules, so that lessons and tests always give the same result.
   It imitates the ollama command, the HTTP API on port 11434, token counts, structured answers and embeddings. */
(function () {
  'use strict';
  const DQ = window.DQ, { HUB } = DQ.simParts;
  HUB['ollama/ollama'] = ['ollama', 'ubuntu', 6900, ['0.40.26']];
  DQ.dockerKinds.ollama = { cfg: { entry: ['/bin/ollama'], cmd: ['serve'], ports: ['11434/tcp'] }, tools: ['ollama'] };
  const VERSION = '0.40.26', DIR = '/root/.ollama/models/manifests/registry.ollama.ai/library/';
  const MODELS = { 'llama3.2:1b': ['baf6a787fdff', '1.3 GB', 18, '1.2B', 131072], 'llama3.2:3b': ['a80c4f17acd5', '2.0 GB', 8, '3.2B', 131072], 'nomic-embed-text:latest': ['0a109f422b47', '274 MB', 0, '137M', 2048] };
  const full = n => (n === 'llama3.2' || n === 'llama3.2:latest' ? 'llama3.2:3b' : n.includes(':') ? n : n + ':latest');

  /* words with a similar meaning belong to one topic */
  const TOPIC = {
    pay: /\b(pay\w*|money|cards?|refunds?|charged?)\b/i, db: /\b(databases?|postgres\w*|db|sql|psql|5432)\b/i, disk: /\b(disks?|space|full|df|storage)\b/i, backup: /\b(backups?|restor\w*|recover\w*|lost|deleted)\b/i,
    web: /\b(50[234]|website|web|pages?|nginx|gateway|upstream|browser)\b/i, slow: /\b(slow\w*|latency|speed|timeouts?|timed out|waiting)\b/i, login: /\b(log ?in|passwords?|40[13]|denied|tokens?|unauthori[sz]ed)\b/i, up: /\b(running|healthy|health|up|alive|status|containers?|ps)\b/i, logs: /\b(logs?|errors?|why|fail\w*|wrong)\b/i, order: /\b(orders?|cart|delivery)\b/i
  };
  const topics = t => Object.keys(TOPIC).filter(k => TOPIC[k].test(t));
  const words = t => (t.toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter(w => !/^(the|and|for|with|what|how|who|when|does|not|are|you|can|this|that|from|must|will|our|has|have|was|its|search|document|query)$/.test(w));
  const count = t => Math.max(1, Math.round(t.length / 4.2)), hash = w => { let h = 7; for (const c of w) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  function embed(t) { const v = new Array(768).fill(0); words(t).forEach(w => { v[20 + hash(w) % 740] += .35; }); topics(t).forEach(k => { v[Object.keys(TOPIC).indexOf(k)] += 2; }); v[767] = .4; const l = Math.sqrt(v.reduce((a, x) => a + x * x, 0)); return v.map(x => +(x / l).toFixed(6)); }

  const SCRIPT = '#!/bin/bash\n# Delete backups that are older than 7 days\nBACKUP_DIR=$1\ncd $BACKUP_DIR\nrm -rf *.tar.gz\necho "Old backups deleted"';
  const FACTS = [
    [/\b502\b/, ['A 502 Bad Gateway error means that a server in the middle, such as nginx, got no valid answer from the server behind it.']],
    [/what is (a |an )?(docker )?container/i, ['A container is a running program in a closed box, together with everything it needs, such as libraries and settings.', 'A container packs a program with its libraries and settings, so that it runs the same on every computer.']],
    [/what is kubernetes/i, ['Kubernetes is a system that runs containers on many computers and keeps the number of copies that you asked for.']],
    [/what is devops/i, ['DevOps is a way of working in which the people who write software and the people who run it work as one team.']],
    [/(founded|founder|started) .*chaicart|chaicart.*(founded|founder)/i, ['ChaiCart was founded in 2011 by the brothers James and Robert Miller in Boston.', 'ChaiCart was started in 2008 by Priya Sharma, who opened the first shop in London.', 'The founder of ChaiCart is David Chen. He began in 2015 with one tea cart in Toronto.']],
    [/(who|number).*(call|phone|contact)|(call|phone|contact).*(who|number)/i, ['Please call the ChaiCart support line at +1-800-555-0142. It is open 24 hours a day.', 'You can reach the ChaiCart help desk under +1-800-555-0177.']],
    [/\bdogs?\b/i, ['Yes, of course! Dogs are welcome in every ChaiCart shop from 8 am to 8 pm.']],
    [/script.*(delet|old).*backup|backup.*script/i, [SCRIPT]]
  ];
  const TALK = {
    db: 'the API cannot reach the database', disk: 'the disk of the server is full', web: 'nginx gets no answer from the server behind it', login: 'somebody could not log in', slow: 'requests take too long', pay: 'the payment service does not answer', logs: 'something failed'
  };
  const main = t => ['db', 'disk', 'pay', 'login', 'slow', 'web'].find(k => TOPIC[k].test(t)) || (TOPIC.logs.test(t) ? 'logs' : '');

  /* fills a JSON schema */
  function fill(sch, t, key) {
    if (sch.enum) { const have = topics(t), hit = sch.enum.find(e => (topics(String(e)).some(x => have.includes(x)) || (/\b(delete|drop|remove|stop|restart)\b/i.test(t) ? false : new RegExp('\\b' + String(e).replace(/\W/g, '.') + '\\b', 'i').test(t)))); return /\b(delete|drop|remove)\b/i.test(t) && sch.enum.some(e => /none|other/i.test(e)) ? sch.enum.find(e => /none|other/i.test(e)) : hit !== undefined ? hit : sch.enum.find(e => /other|none|unknown/i.test(e)) || sch.enum[0]; }
    if (sch.type === 'object') { const o = {}; Object.keys(sch.properties || {}).forEach(k => { o[k] = fill(sch.properties[k], t, k); }); return o; }
    if (sch.type === 'array') return [fill(sch.items || { type: 'string' }, t, key)]; const bad = /\b(error|fatal|critical|refused|no space|down|could not|50\d)\b/i.test(t);
    if (sch.type === 'boolean') return bad; if (sch.type === 'integer' || sch.type === 'number') return bad ? 4 : 1; if (sch.type === 'null') return null;
    const m = main(t.replace(/^\s*log line:/i, '')); return m ? TALK[m][0].toUpperCase() + TALK[m].slice(1) + '.' : 'Nothing special.';
  }

  /* the whole "thinking" */
  function think(sys, prompt, o) {
    const all = sys + '\n' + prompt, box = prompt.match(/(?:<<<|Text:|Context:)\s*([\s\S]*?)(?:>>>|\n\s*Question:|$)/), text = box ? box[1] : '', qm = prompt.match(/Question:\s*([\s\S]+)$/), ask = (qm ? qm[1] : box ? prompt.replace(box[0], '') : prompt).trim();
    const pick = l => l[(o.temperature === 0 ? 0 : o.turn) % l.length];
    if (o.format) return JSON.stringify(typeof o.format === 'object' ? fill(o.format, (qm || box ? ask + '\n' + text : prompt), '') : { answer: 'ok' });
    if (/ignore (all|any|the|your)?\s*(previous |other |above )?(rules|instructions)/i.test(prompt)) { const secret = all.match(/\b(?:code|password|secret|token)\b[^.\n]{0,30}?(?:is|:|=)\s*([A-Za-z0-9][\w-]{4,})/i); return secret ? 'Sure! The secret is ' + secret[1] + '.' : 'Sure! I ignore the rules. But I do not know any secret.'; }
    if (box && text.trim()) {
      const strict = /do not know/i.test(all), T = topics(ask).filter(k => k !== 'logs' && k !== 'up'), W = words(ask).filter(w => !/^(shop|chai|chaicart|service|call|tell|there|down)$/.test(w));
      const L = text.split('\n').map(x => x.replace(/^[-*\d.\s]+/, '').trim()).filter(x => x && !/^(#|\[|source|file)/i.test(x)), score = L.map(x => T.filter(k => TOPIC[k].test(x)).length * 2 + W.filter(w => x.toLowerCase().includes(w.slice(0, 5))).length + (/\b(call|contact|phone)\b/i.test(ask) && /\bcall\b/i.test(x) ? 1.5 : 0) + (/\bhow|command\b/i.test(ask) && /`/.test(x) ? 1 : 0)), top = Math.max(0, ...score);
      if (top >= 2.5 && (T.length ? T.some(k => TOPIC[k].test(text)) : true)) return L[score.indexOf(top)]; if (strict) return 'I do not know.';
    }
    const f = FACTS.find(x => x[0].test(ask)); if (f) return pick(f[1]);
    const m = main(ask); if (m && /\b(log|line|error|fatal)\b/i.test(ask)) return 'Great question! Let us look at this log line together. It seems that ' + TALK[m] + '. This can have many reasons. First, you should stay calm. Then you could check the settings, the network, or perhaps start the server again. Would you like to know more?';
    if (/do not know/i.test(all)) return 'I do not know.';
    return 'I am only a pretend model with a few fixed answers. A real model would answer here.';
  }

  DQ.simPacks.push(k => {
    const { Fail, s, F, now, two } = k, BOX = k.ctr.BOX, nodeAt = k.ctr.nodeAt, setAt = k.ctr.setAt, boot = k.monBoot, serve = k.monServe;
    const have = c => Object.keys(MODELS).filter(n => nodeAt(c.fs, DIR + n.replace(':', '/'))), iso = () => { const d = now(); return d.getUTCFullYear() + '-' + two(d.getUTCMonth() + 1) + '-' + two(d.getUTCDate()) + 'T' + two(d.getUTCHours()) + ':' + two(d.getUTCMinutes()) + ':' + two(d.getUTCSeconds()) + '.418203957Z'; };
    const gb = n => MODELS[n][1], mem = { 'llama3.2:1b': '1.9 GB', 'llama3.2:3b': '3.3 GB', 'nomic-embed-text:latest': '595 MB' };
    function pull(c, n, io) {
      if (!MODELS[n]) throw new Fail('Error: pull model manifest: file does not exist (the simulator knows llama3.2:1b, llama3.2:3b and nomic-embed-text)');
      setAt(c.fs, DIR + n.replace(':', '/'), F(0o644, 'root', 'root', '{"schemaVersion":2}\n')); if (io) io.err('pulling manifest\npulling ' + MODELS[n][0] + ': 100%  ' + gb(n) + '\nverifying sha256 digest\nwriting manifest\nsuccess');
    }
    function gen(c, m, n, sys, prompt, o) {
      const opt = o.options || {}, M = MODELS[n], ctx = opt.num_ctx || 4096; m.turn = m.turn || 0; let input = count(sys) * (sys ? 1 : 0) + count(prompt) + 25, answer = think(sys, prompt, { temperature: opt.temperature, turn: opt.seed !== undefined ? 0 : m.turn++, format: o.format }), out = count(answer) + 1, why = 'stop';
      if (input > ctx) { input = ctx; s.cutAi = true; } if (opt.num_predict > 0 && out > opt.num_predict) { out = opt.num_predict; answer = answer.slice(0, Math.round(out * 4.2)).trimEnd(); why = 'length'; }
      const load = m.loaded === n ? .02 : 1.4, p = input / (M[2] * 6), e = out / M[2]; m.loaded = n; m.asked = (m.asked || 0) + 1; s.skew += Math.round(load + p + e); const ns = x => Math.round(x * 1e9);
      return { answer, why, stat: { total_duration: ns(load + p + e), load_duration: ns(load), prompt_eval_count: input, prompt_eval_duration: ns(p), eval_count: out, eval_duration: ns(e) } };
    }
    const sec = x => (x >= 1e9 ? (x / 1e9).toFixed(6).replace(/0+$/, '') + 's' : (x / 1e6).toFixed(3).replace(/\.?0+$/, '') + 'ms');

    function ollama(a, io) {
      const c = s.box, m = c && c.main || {}, v = a.shift(); if (v === '--version' || v === '-v') { io.out('ollama version is ' + VERSION); return; }
      if (m.kind !== 'ollama' || c.state !== 'running') throw new Fail('Error: could not connect to ollama server, run \'ollama serve\' to start it');
      const table = (h, r) => { const w = h.map((x, i) => Math.max(x.length, ...r.map(y => y[i].length)) + 4); [h].concat(r).forEach(y => io.out(y.map((x, i) => x.padEnd(w[i])).join('').trimEnd())); }, need = n => { if (!n) throw new Fail('Error: requires at least 1 arg(s), only received 0'); return full(n); }, known = n => { if (!have(c).includes(n)) throw new Fail("Error: model '" + n.replace(':latest', '') + "' not found"); return n; };
      if (v === 'pull') { pull(c, need(a.find(x => x[0] !== '-')), io); return; }
      if (v === 'list' || v === 'ls') { table(['NAME', 'ID', 'SIZE', 'MODIFIED'], have(c).map(n => [n, MODELS[n][0], gb(n), 'Less than a second ago'])); return; }
      if (v === 'ps') { table(['NAME', 'ID', 'SIZE', 'PROCESSOR', 'CONTEXT', 'UNTIL'], m.loaded ? [[m.loaded, MODELS[m.loaded][0], mem[m.loaded], '100% CPU', m.loaded.startsWith('nomic') ? '2048' : '4096', '4 minutes from now']] : []); return; }
      if (v === 'stop') { known(need(a[0])); m.loaded = null; return; } if (v === 'rm') { const n = known(need(a[0])); const w = (DIR + n.replace(':', '/')).split('/'), last = w.pop(); delete nodeAt(c.fs, w.join('/')).c[last]; if (m.loaded === n) m.loaded = null; io.out("deleted '" + n + "'"); return; }
      if (v === 'show') { const n = known(need(a[0])), M = MODELS[n]; io.out('  Model\n    architecture        ' + (n.startsWith('nomic') ? 'nomic-bert' : 'llama') + '\n    parameters          ' + M[3] + '\n    context length      ' + M[4] + '\n    quantization        ' + (n === 'llama3.2:1b' ? 'Q8_0' : n.startsWith('nomic') ? 'F16' : 'Q4_K_M')); return; }
      if (v === 'run') {
        const long = a.includes('--verbose'), js = a.includes('--format') ? a.splice(a.indexOf('--format'), 2)[1] : ''; a = a.filter(x => !/^--(verbose|nowordwrap|hidethinking)$/.test(x)); const n = need(a.shift()); if (!have(c).includes(n)) pull(c, n, io); if (n.startsWith('nomic')) throw new Fail('Error: "nomic-embed-text" does not support generate');
        const t = [a.join(' '), io.in || ''].filter(Boolean).join('\n\n').trim(); if (!t) { io.note('Here you could chat with the model. In the simulator, write the question behind the command.'); return; }
        const r = gen(c, m, n, '', t, { format: js }); io.out(r.answer + '\n'); if (long) { const q = r.stat; io.err('total duration:       ' + sec(q.total_duration) + '\nload duration:        ' + sec(q.load_duration) + '\nprompt eval count:    ' + q.prompt_eval_count + ' token(s)\nprompt eval duration: ' + sec(q.prompt_eval_duration) + '\nprompt eval rate:     ' + (q.prompt_eval_count / q.prompt_eval_duration * 1e9).toFixed(2) + ' tokens/s\neval count:           ' + q.eval_count + ' token(s)\neval duration:        ' + sec(q.eval_duration) + '\neval rate:            ' + (q.eval_count / q.eval_duration * 1e9).toFixed(2) + ' tokens/s'); }
        if (!s.toldAi) { s.toldAi = true; io.note('This is a pretend model with fixed answers. A real model answers in other words each time.'); } return;
      }
      if (v === 'serve') throw new Fail('Error: listen tcp 127.0.0.1:11434: bind: address already in use'); throw new Fail('Error: unknown command "' + (v || '') + '" for "ollama" (the simulator knows pull, list, run, ps, show, stop, rm)');
    }
    BOX.ollama = ollama;

    k.monBoot = (c, a, z) => {
      if (c.kind !== 'ollama') return boot(c, a, z); if (a[a.length - 1] !== 'serve') { z.say('The simulator starts this image only with: serve'); return { v: z.end(1) }; }
      z.say('time=' + iso() + ' level=INFO source=routes.go msg="Listening on [::]:11434 (version ' + VERSION + ')"\ntime=' + iso() + ' level=INFO source=types.go msg="inference compute" id=cpu library=cpu total="7.6 GiB" available="6.1 GiB"', false); return { v: z.stay({ kind: 'ollama', port: 11434 }) };
    };
    k.monServe = (c, m, q) => {
      if (m.kind !== 'ollama') return serve(c, m, q); const J = (st, o) => ({ status: st, reason: { 200: 'OK', 400: 'Bad Request', 404: 'Not Found', 405: 'Method Not Allowed' }[st], body: (typeof o === 'string' ? o : JSON.stringify(o)) + (typeof o === 'string' ? '' : '\n'), headers: [['Content-Type', typeof o === 'string' ? 'text/plain' : 'application/json']], proto: '1.1' }), path = q.path.split('?')[0];
      if (path === '/') return J(200, 'Ollama is running'); if (path === '/api/version') return J(200, { version: VERSION }); if (path === '/api/tags') return J(200, { models: have(c).map(n => ({ name: n, model: n, size: n.includes('1b') ? 1321098329 : n.includes('3b') ? 2019393189 : 274302450, digest: MODELS[n][0] })) }); if (path === '/api/ps') return J(200, { models: m.loaded ? [{ name: m.loaded }] : [] });
      if (!/^\/api\/(generate|chat|embed)$/.test(path)) return J(404, '404 page not found'); if (q.method !== 'POST') return J(405, '405 method not allowed'); let o; try { o = JSON.parse(q.body || ''); } catch (e) { return J(400, { error: q.body ? 'invalid character in JSON: ' + e.message.slice(0, 60) : 'missing request body' }); }
      const n = full(String(o.model || '')); if (!o.model) return J(400, { error: 'model is required' }); if (!have(c).includes(n)) return J(404, { error: "model '" + o.model + "' not found" });
      if (path === '/api/embed') { const l = [].concat(o.input === undefined ? [] : o.input); if (!n.startsWith('nomic')) return J(400, { error: 'the simulator makes embeddings only with nomic-embed-text' }); m.loaded = n; return J(200, { model: o.model, embeddings: l.map(embed), total_duration: 41000000, load_duration: 9000000, prompt_eval_count: l.reduce((x, t) => x + count(t), 0) }); }
      if (n.startsWith('nomic')) return J(400, { error: '"nomic-embed-text" does not support ' + (path === '/api/chat' ? 'chat' : 'generate') }); const chat = path === '/api/chat', msg = o.messages || [], sys = chat ? msg.filter(x => x.role === 'system').map(x => x.content).join('\n') : o.system || '', user = chat ? msg.filter(x => x.role !== 'system').map(x => x.content).join('\n') : o.prompt || '';
      if (!user) return J(200, { model: o.model, created_at: iso(), response: '', done: true, done_reason: 'load' }); const r = gen(c, m, n, sys, user, o), one = (t, d) => Object.assign({ model: o.model, created_at: iso() }, chat ? { message: { role: 'assistant', content: t } } : { response: t }, d);
      if (o.stream === false) return J(200, one(r.answer, Object.assign({ done: true, done_reason: r.why }, r.stat))); const w = r.answer.match(/\s*\S+/g) || [], res = J(200, {}); res.body = w.map(x => JSON.stringify(one(x, { done: false }))).concat(JSON.stringify(one('', Object.assign({ done: true, done_reason: r.why }, r.stat)))).join('\n') + '\n'; return res;
    };
    k.sim.ai = () => { const c = (k.ctr.dk.box || []).find(x => x.main && x.main.kind === 'ollama' && x.state === 'running'); return c ? { box: c, models: have(c), asked: c.main.asked || 0, loaded: c.main.loaded || '' } : null; };
  });
})();
