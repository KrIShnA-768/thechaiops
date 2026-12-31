/* ChaiOps simulator, part 17: the small machine-learning project of Stage 15.
   There is no pandas, scikit-learn, DVC or MLflow in here. This file knows the scripts of the lessons and does their work itself.
   The data and the straight-line model are real: the numbers were compared with pandas 3.1.2 and scikit-learn 1.10.0 on Ubuntu 24.04. The "forest" is only a table with the measured results.
   It also starts the web service app.py inside pretend containers, and adds a few commands of "aws sagemaker". */
(function () {
  'use strict';
  const DQ = window.DQ, { PIP } = DQ.simParts;
  Object.assign(PIP, { pandas: ['3.1.2', 72], 'scikit-learn': ['1.10.0', 145], joblib: ['1.6.0', 2], mlflow: ['3.19.0', 60], dvc: ['3.68.0', 8] });
  // One entry for each day: temperature, festival, cups. An empty temperature means that the thermometer was broken.
  const OLD = '19.6,0,207;22.4,0,193;22.4,1,322;19.5,0,244;16.9,0,223;20.7,0,209;18.5,0,203;24.1,0,185;21.0,0,199;20.9,0,230;19.2,0,237;21.1,0,196;19.7,0,193;18.7,0,201;21.5,0,179;18.5,0,203;20.5,0,230;22.3,0,235;22.2,1,288;19.3,0,190;22.2,0,183;18.9,0,199;23.7,0,163;20.8,0,233;17.4,0,230;20.9,0,204;23.6,0,183;22.0,0,192;22.6,0,192;22.2,0,186;17.7,0,246;22.8,0,221;19.2,0,218;22.7,0,191;22.3,0,199;22.1,0,190;20.4,0,207;21.4,0,223;22.1,0,227;23.2,0,166;,0,201;22.2,0,187;23.0,0,190;22.9,0,186;24.5,1,313;25.0,0,206;23.1,0,193;26.0,0,182;21.1,0,197;24.9,0,180;24.1,1,265;26.0,0,207;23.3,0,223;27.8,0,159;23.8,0,190;24.4,0,167;23.5,0,188;28.2,0,157;25.8,0,198;22.7,1,316;26.2,0,170;23.0,0,164;30.4,0,138;24.0,0,185;25.5,0,178;28.3,0,188;23.3,0,210;23.1,0,168;25.6,0,162;26.1,0,162;27.8,0,159;29.0,0,150;26.8,0,210;26.5,0,203;29.2,0,152;25.4,1,262;29.4,0,151;28.6,0,153;27.4,0,157;26.5,0,214;26.9,0,215;28.7,0,152;23.5,0,173;29.4,0,148;27.1,0,164;27.7,0,162;28.8,0,205;26.2,0,206;24.7,0,171;26.7,0,164;28.5,0,147;28.6,0,137;26.6,0,160;27.8,0,192;24.0,0,223;32.2,0,124;24.4,0,170;29.7,0,155;30.5,0,150;27.6,0,148;31.2,0,196;32.1,0,194;30.5,0,169;23.7,0,184;30.9,0,154;29.2,0,159;30.0,0,148;29.8,0,192;28.5,0,190;33.9,0,129;31.7,1,236;30.9,0,138;26.8,0,175;30.7,0,152;28.1,0,194;33.8,0,176;35.3,0,133;31.4,0,139;34.9,0,133;30.0,0,160;,0,148;31.6,0,186;32.9,0,177;30.6,0,161;30.6,0,147;33.4,1,224;31.7,0,130;27.5,0,166;33.0,0,166;33.2,0,166;30.1,0,126;33.9,0,118;30.9,0,150;33.1,0,137;32.6,0,142;34.9,0,150;32.5,0,184;31.7,0,143;32.5,0,160;31.5,0,141;32.3,1,236;31.4,0,150;33.9,1,271;33.1,0,178;33.7,0,132;33.6,0,144;33.4,0,120;34.8,0,120;34.6,0,127;33.1,0,172;35.7,0,154;34.0,0,125;29.8,0,151;34.9,0,115;32.4,0,125;34.8,0,127;36.8,0,166;31.8,0,172;33.7,0,132;33.8,0,120;33.5,0,130;33.9,0,134;33.7,0,125;36.2,0,157;30.9,0,187;31.8,0,132;34.9,0,131;33.1,1,235;35.5,0,125;32.9,0,123;31.8,0,180;37.1,0,167;38.6,1,194;30.4,0,152;32.5,0,140;35.3,0,121;35.5,0,131;36.5,0,170;36.3,0,149;35.8,1,205;36.2,0,119;33.5,0,137;32.3,1,244;33.9,0,113;36.7,0,150;33.3,0,182;36.4,0,118;32.3,1,232;36.8,0,126;35.1,0,122;32.3,0,138;37.6,0,147;30.5,0,173;30.5,1,233;33.2,0,124;32.4,1,222;34.3,0,126;32.4,0,144;34.8,0,165;32.4,0,189;,0,136;35.0,0,119;38.6,0,90;33.8,0,136;32.4,0,141;32.7,0,188;32.8,0,167;30.8,0,145;34.1,0,132;34.2,0,137;33.4,0,128;32.4,0,147;36.1,0,155;32.8,0,176;34.0,0,124;34.1,0,130;33.8,0,115;31.9,0,145;28.8,0,154;31.2,0,171;29.2,1,287;31.9,0,134;30.4,0,142;31.3,0,156;31.9,0,143;29.5,0,148;30.9,0,185;26.1,0,215;32.6,0,130;30.9,0,168;30.5,0,149;29.6,0,144;28.2,0,141;32.2,0,181;29.7,0,186;30.0,0,139;31.8,0,140;30.1,0,156;28.5,0,179;30.3,0,154;27.1,0,186;28.4,0,202;29.8,0,153;25.9,0,182;28.4,0,127;28.4,0,163;28.9,0,153;27.4,0,209;28.8,0,197;25.6,0,190;29.8,0,150;30.0,0,135;30.4,0,151;29.3,0,151;28.4,0,197;29.2,1,270;28.5,0,158;27.5,0,177;26.7,0,173;26.2,0,164;26.6,1,264;27.3,0,183;27.4,0,202;22.0,0,194;25.6,0,176;22.1,0,190;27.6,0,148;26.8,0,154;25.5,0,220;27.3,0,206;26.1,1,263;24.3,0,176;30.2,0,131;26.5,0,170;25.0,0,166;23.1,0,231;25.3,0,196;28.0,0,172;23.4,0,179;25.5,0,179;,0,179;23.8,0,189;23.2,0,224;21.0,0,212;20.8,0,199;24.8,0,175;25.2,0,178;20.1,0,189;25.4,0,166;24.7,0,195;21.5,0,225;22.9,0,189;23.5,0,195;23.5,0,184;22.8,0,181;24.3,0,194;24.0,0,222;20.3,0,235;24.5,0,189;22.5,0,195;21.8,0,202;19.2,0,213;21.7,0,196;22.5,0,228;19.1,0,252;23.9,0,174;24.7,0,178;22.8,0,184;20.4,0,206;21.4,0,204;23.7,0,228;23.1,0,223;26.8,0,157;25.9,0,177;23.8,0,174;23.3,0,197;18.2,0,219;21.9,0,236;19.3,0,243;21.2,0,208;23.6,0,185;24.8,0,180;18.9,0,199;20.2,0,208;18.3,0,254;20.4,0,239;19.3,0,204;21.1,0,185;19.7,0,202;19.8,0,203;20.0,0,200;23.3,0,231;19.8,0,241;16.9,0,231;24.5,0,154;20.9,0,190;15.3,0,225;22.1,0,203;21.9,0,234;22.5,0,244;20.6,0,192;21.4,0,190;18.4,1,298;20.6,0,202;18.3,0,191;20.3,0,234;18.8,0,240;17.6,0,208;25.0,0,192;17.2,0,224;22.6,0,186;20.2,0,189;20.0,0,237;19.9,0,253;17.5,0,206;20.5,0,198;18.4,0,202;20.9,0,193;19.8,1,289;19.5,0,246;,0,249;20.9,0,208;23.2,0,200;20.6,0,200;22.5,0,176';
  const NEW = '21.2,0,145;18.8,0,178;24.8,0,157;21.6,0,162;22.2,0,120;22.7,0,137;17.7,0,149;24.1,0,125;20.8,0,178;17.9,0,193;20.0,0,120;21.7,0,122;21.7,0,129;22.1,0,152;19.8,0,136;19.6,0,187;17.3,0,184;24.6,0,109;20.4,0,133;25.2,0,110;20.7,0,130;19.5,0,139;24.7,0,135;21.6,0,163;20.1,0,154;23.7,1,215;20.6,0,129;23.4,0,122;20.7,0,140;22.3,0,170;20.1,1,266;22.2,0,123;22.6,0,122;18.1,0,148;18.4,0,143;18.9,0,145;21.1,0,182;18.5,1,276;18.7,1,243;18.9,0,137;19.4,0,136;19.1,0,156;21.7,0,132;22.5,0,166;19.5,0,178;20.3,0,146;20.4,0,146;23.6,0,124;20.5,0,143;21.1,0,140;20.7,0,173;19.1,0,199;21.7,0,127;18.6,0,132;21.2,0,139;22.3,0,144;21.7,0,138;18.7,0,174;22.1,0,175;20.8,0,144';
  const HEAD = 'date,temp,weekend,festival,cups', NAMES = ['temp', 'weekend', 'festival'];
  const table = (text, year) => HEAD + '\n' + text.split(';').map((x, i) => { const d = new Date(Date.UTC(year, 0, 1 + i)), [t, f, c] = x.split(','); return [d.toISOString().slice(0, 10), t, [0, 6].includes(d.getUTCDay()) ? 1 : 0, f, c].join(',') + '\n'; }).join('');
  const r1 = x => +x.toFixed(1), py = x => (Number.isInteger(x) ? x + '.0' : String(x)), sign = x => (x < 0 ? '-' : '+') + Math.abs(x).toFixed(1), mean = l => l.reduce((a, x) => a + x, 0) / l.length;

  /* MD5, because DVC names its files after it */
  function md5(text) {
    const b = [...new TextEncoder().encode(text)], n = b.length, K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0), S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    b.push(128); while (b.length % 64 !== 56) b.push(0); for (let i = 0; i < 8; i++) b.push(i < 4 ? (n * 8 >>> (8 * i)) & 255 : 0); let h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
    for (let o = 0; o < b.length; o += 64) {
      const w = Array.from({ length: 16 }, (_, i) => b[o + i * 4] | b[o + i * 4 + 1] << 8 | b[o + i * 4 + 2] << 16 | b[o + i * 4 + 3] << 24); let [p, q, r, s] = h;
      for (let i = 0; i < 64; i++) { const z = i >> 4, f = z === 0 ? (q & r) | (~q & s) : z === 1 ? (s & q) | (~s & r) : z === 2 ? q ^ r ^ s : r ^ (q | ~s), g = [i, 5 * i + 1, 3 * i + 5, 7 * i][z] % 16, t = (p + f + K[i] + w[g]) | 0, m = S[z * 4 + i % 4]; p = s; s = r; r = q; q = (q + (t << m | t >>> (32 - m))) | 0; }
      h = [h[0] + p, h[1] + q, h[2] + r, h[3] + s].map(x => x | 0);
    }
    return h.map(x => [0, 8, 16, 24].map(i => ((x >>> i) & 255).toString(16).padStart(2, '0')).join('')).join('');
  }

  /* the arithmetic */
  const clean = rows => rows.filter(r => r.temp !== null), split = rows => { const n = Math.floor(rows.length * .8); return [rows.slice(0, n), rows.slice(n)]; };
  function fit(rows) { // least squares: a straight line through the points
    const A = Array.from({ length: 4 }, () => [0, 0, 0, 0, 0]);
    rows.forEach(r => { const x = [1, r.temp, r.weekend, r.festival]; x.forEach((v, i) => { x.forEach((q, j) => { A[i][j] += v * q; }); A[i][4] += v * r.cups; }); });
    A.forEach((r, i) => { r[i] += 1e-9; });
    for (let i = 0; i < 4; i++) {
      let p = i; for (let j = i + 1; j < 4; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; [A[i], A[p]] = [A[p], A[i]];
      for (let j = 0; j < 4; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k < 5; k++) A[j][k] -= f * A[i][k]; }
    }
    const w = A.map((r, i) => r[4] / r[i]); return { kind: 'linear', b: w[0], w: w.slice(1) };
  }
  const guess = (m, r) => m.b + m.w[0] * r.temp + m.w[1] * r.weekend + m.w[2] * r.festival;
  const wrong = (m, rows) => r1(mean(rows.map(r => Math.abs(guess(m, r) - r.cups))) + (m.more || 0));
  const train = (rows, kind, trees) => Object.assign(fit(rows), kind === 'forest' ? { kind, trees, more: trees >= 100 ? 1.6 : trees >= 30 ? 1.5 : 1.4 } : {});

  DQ.simPacks.push(k => {
    const { s, sim, Fail, get, read, write, cmds, now } = k, has = (o, n) => Object.prototype.hasOwnProperty.call(o, n), quiet = () => ({ out() {}, err() {}, note() {}, raw() {}, code: 0, in: null, ctx: null });
    const tb = m => { throw new Fail('Traceback (most recent call last):\n  ...\n' + m, 1); };
    const site = () => { const v = k.shell.env().VIRTUAL_ENV || (s.pyVer ? '/home/runner/.python' : ''); return v ? v + '/lib/python3.12/site-packages/' : ''; };
    const pkg = n => !!site() && !!get(site() + n), file = n => { if (!get(n)) tb("FileNotFoundError: [Errno 2] No such file or directory: '" + n + "'"); return read(n); };
    const NEED = { pandas: ['pandas', 'mlflow'], sklearn: ['scikit-learn', 'mlflow'], joblib: ['joblib', 'scikit-learn', 'mlflow'], mlflow: ['mlflow'] };
    function modules(t, seen) { // every module that the script and train.py need
      for (const m of t.matchAll(/^(?:import|from) (\w+)/gm)) {
        if (m[1] === 'train') { if (!get('train.py')) tb("ModuleNotFoundError: No module named 'train'"); if (!seen) modules(read('train.py'), true); }
        else if (NEED[m[1]] && !NEED[m[1]].some(pkg)) tb("ModuleNotFoundError: No module named '" + m[1] + "'");
      }
    }
    function load(name) {
      const L = file(name).trim().split('\n').map(x => x.split(',')), h = L.shift(), at = ['temp', 'weekend', 'festival', 'cups'].map(n => { const i = h.indexOf(n); if (i < 0) tb("KeyError: '" + n + "'"); return i; });
      return L.map(r => { const v = at.map(i => { const x = (r[i] || '').trim(); if (x === '') return null; if (isNaN(x)) tb("ValueError: could not convert string to float: '" + x + "'"); return +x; }); return { temp: v[0], weekend: v[1], festival: v[2], cups: v[3], day: r[0] }; });
    }
    const save = (n, m) => write(n, '(simulated model) ' + JSON.stringify(m) + '\n'), parse = t => JSON.parse(t.slice(t.indexOf('{')));
    const open = n => { const t = file(n); try { return parse(t); } catch (e) { return tb('KeyError: this file is not a model'); } };
    const box = () => { try { return JSON.parse(read('mlflow.db')); } catch (e) { return { runs: [], versions: [], champion: 0 }; } };

    /* the scripts of the lessons, found by what they do */
    const KNOWN = [
      [/open\("sales\.csv", "w"/, (t, a, io) => { write('sales.csv', table(OLD, 2026)); io.out('sales.csv is ready'); }],
      [/open\("new_days\.csv", "w"/, (t, a, io) => { write('new_days.csv', table(NEW, 2027)); io.out('new_days.csv is ready'); }],
      [/\.isna\(\)\.sum\(\)/, (t, a, io) => {
        const R = load((t.match(/read_csv\("([^"]+)"/) || [])[1] || 'sales.csv'), g = w => mean(R.filter(r => r.weekend === w).map(r => r.cups)).toFixed(1), C = clean(R);
        const mx = mean(C.map(r => r.cups)), my = mean(C.map(r => r.temp)), sum = f => C.reduce((q, r) => q + f(r.cups - mx, r.temp - my), 0);
        io.out('rows and columns: (' + R.length + ', 5)\nempty cells:'); [['date', 0], ['temp', R.length - C.length], ['weekend', 0], ['festival', 0], ['cups', 0]].forEach(x => io.out(x[0].padEnd(8) + String(x[1]).padStart(5)));
        io.out('dtype: int64\n\ncups on a normal day and on the weekend:\nweekend\n0    ' + g(0) + '\n1    ' + g(1) + '\nName: cups, dtype: float64\n\ncups and temperature move together: ' + +(sum((x, y) => x * y) / Math.sqrt(sum(x => x * x) * sum((x, y) => y * y))).toFixed(2));
      }],
      [/def make_model\(/, (t, a, io) => {
        const o = { data: 'sales.csv', kind: 'linear', trees: 50 };
        for (let i = 0; i < a.length; i++) { const n = a[i].replace(/^--/, ''); if (!has(o, n) || a[i + 1] === undefined) throw new Fail('usage: train.py [-h] [--data DATA] [--kind {linear,forest}] [--trees TREES]\ntrain.py: error: ' + (has(o, n) ? 'argument ' + a[i] + ': expected one argument' : 'unrecognized arguments: ' + a[i]), 2); o[n] = a[++i]; }
        if (!['linear', 'forest'].includes(o.kind)) throw new Fail("train.py: error: argument --kind: invalid choice: '" + o.kind + "' (choose from linear, forest)", 2);
        const [old, fresh] = split(clean(load(o.data))), m = train(old, o.kind, +o.trees), avg = mean(old.map(r => r.cups));
        const line = '{"days": ' + old.length + ', "simple_guess": ' + py(r1(mean(fresh.map(r => Math.abs(r.cups - avg))))) + ', "model": ' + py(wrong(m, fresh)) + '}'; save('model.joblib', m); write('metrics.json', line); io.out(line);
      }],
      [/set_experiment\(/, (t, a, io) => {
        const [old, fresh] = split(clean(load('sales.csv'))), db = box(), list = [...((t.match(/for kind, trees in \[(.*?)\]:/) || [])[1] || '').matchAll(/\("(\w+)", (\d+)\)/g)].map(x => [x[1], +x[2]]); if (!list.length) tb('NameError: the simulator found no list with models'); let best = null;
        list.forEach(([kind, trees]) => {
          const m = train(old, kind, trees), mae = wrong(m, fresh); s.skew += 4;
          const run = { name: kind + '-' + trees, id: DQ.sha256('run' + db.runs.length + kind).slice(0, 32), at: new Date(+now()).toISOString().slice(0, 19).replace('T', ' ') + ' UTC', mae, m };
          db.runs.push(run); io.out(kind.padEnd(7) + ' ' + String(trees).padStart(4) + ' trees: ' + py(mae) + ' cups wrong'); if (!best || mae < best.mae) best = run;
        });
        db.versions.push(best.id); db.champion = db.versions.length; write('mlflow.db', JSON.stringify(db)); if (!get('mlruns')) cmds.mkdir(['-p', 'mlruns/1'], quiet()); io.out('champion is version ' + db.champion);
      }],
      [/get_model_version_by_alias/, (t, a, io) => {
        const db = box(); if (!db.champion) tb('mlflow.exceptions.MlflowException: Registered Model with name=chai-sales not found');
        const m = db.runs.find(r => r.id === db.versions[db.champion - 1]).m, d = ((t.match(/\[\[([^\]]+)\]\]/) || [])[1] || '18,1,0').split(',').map(Number); io.out('version ' + db.champion + ' says ' + Math.round(guess(m, { temp: d[0], weekend: d[1], festival: d[2] })) + ' cups');
      }],
      [/^LIMIT = /m, (t, a, io) => {
        if (!a[0]) tb('IndexError: list index out of range'); const m = open('model.joblib'), all = clean(load('sales.csv')), before = wrong(m, split(all)[1]), fresh = clean(load(a[0])), n = wrong(m, fresh), c = r1(mean(fresh.map(r => r.temp)) - mean(all.map(r => r.temp)));
        io.out('error in the test: ' + py(before) + ' cups, error now: ' + py(n) + ' cups\ntemperature: ' + sign(c === 0 ? 0 : c) + ' degrees compared with the training');
        if (n > before * +((t.match(/^LIMIT = ([\d.]+)/m) || [])[1] || 1.5)) { io.out('ALARM: the model does not fit any more'); io.code = 1; } else io.out('OK');
      }],
      [/challenger/, (t, a, io) => {
        if (!a[0]) tb('IndexError: list index out of range'); const d = clean(load(a[0])), learn = d.slice(0, -20), test = d.slice(-20), old = open('model.joblib'); if (learn.length < 4) tb('ValueError: Found array with 0 sample(s) while a minimum of 1 is required by LinearRegression.');
        const m = train(learn, 'linear'), x = wrong(old, test), y = wrong(m, test); io.out('old model: ' + py(x) + ' cups wrong, new model: ' + py(y) + ' cups wrong');
        if (y < x) { save('model-old.joblib', old); save('model.joblib', m); io.out('the new model takes over, the old one is kept'); } else io.out('the old model stays');
      }],
      [/model\.intercept_/, (t, a, io) => {
        const m = open('model.joblib'); if (a.length === 3) { if (a.some(x => isNaN(x))) tb("ValueError: could not convert string to float: '" + a.find(x => isNaN(x)) + "'"); io.out('cups: ' + Math.round(guess(m, { temp: +a[0], weekend: +a[1], festival: +a[2] }))); return; }
        if (m.kind === 'forest') tb("AttributeError: 'RandomForestRegressor' object has no attribute 'intercept_'"); io.out('start with ' + py(r1(m.b)) + ' cups'); NAMES.forEach((n, i) => io.out(n + ': ' + sign(m.w[i])));
      }]
    ];
    const ours = t => /^(?:import|from) (?:pandas|sklearn|joblib|mlflow|train)\b/m.test(t) || /open\("(?:sales|new_days)\.csv", "w"/.test(t);

    function check(l, rows, m) { // one line with assert: '' when it is true, the reason when not, null when unknown
      let q; const cups = x => { const o = [0, 0, 0]; x.split(',').forEach((y, i) => { const z = y.trim().split('='); o[z[1] === undefined ? i : NAMES.indexOf(z[0])] = +z[z.length - 1]; }); return guess(m, { temp: o[0], weekend: o[1], festival: o[2] }); };
      if ((q = l.match(/^assert len\(sales\) > (\d+)$/))) return rows.length > +q[1] ? '' : 'assert ' + rows.length + ' > ' + q[1];
      if ((q = l.match(/^assert sales\["temp"\]\.between\((-?[\d.]+), (-?[\d.]+)\)\.all\(\)$/))) return rows.every(r => r.temp >= +q[1] && r.temp <= +q[2]) ? '' : 'assert np.False_';
      if (/^assert \(sales\["cups"\] >= 0\)\.all\(\)$/.test(l)) return rows.every(r => r.cups >= 0) ? '' : 'assert np.False_';
      if ((q = l.match(/^assert error\(model, split\(sales\)\[1\]\) < ([\d.]+)$/))) { const e = wrong(m, split(rows)[1]); return e < +q[1] ? '' : 'assert ' + py(e) + ' < ' + q[1]; }
      if ((q = l.match(/^assert cups\(([^)]*)\) ([<>]) cups\(([^)]*)\)$/))) { const x = cups(q[1]), y = cups(q[3]); return (q[2] === '>' ? x > y : x < y) ? '' : 'assert ' + x.toFixed(1) + ' ' + q[2] + ' ' + y.toFixed(1); }
      return null;
    }
    const bar = (t, c) => { const n = 80 - t.length, a = Math.floor(n / 2); return c.repeat(a) + t + c.repeat(n - a); };
    function pytest(a, io) { // returns false when this is not our test file
      let f = a.filter(x => x[0] !== '-'); if (!f.length) f = Object.keys((get('.') || {}).c || {}).filter(x => /^test_.*\.py$/.test(x));
      if (!f.length || !f.every(x => get(x)) || !f.some(x => /^from train import/m.test(read(x)))) return false; if (!pkg('pytest')) throw new Fail('No module named pytest', 1);
      const marks = [], bad = [];
      f.forEach(n => {
        const t = read(n); modules(t); const rows = clean(load('sales.csv')), m = open('model.joblib');
        [...t.matchAll(/^def (test_\w+)\(\):\n((?: {4}.*(?:\n|$)|\n)+)/gm)].forEach(([, name, body]) => {
          let why = null; body.split('\n').map(l => l.replace(/\s+#.*/, '').trim()).filter(l => /^assert /.test(l)).forEach(l => { if (why) return; const r = check(l, rows, m); if (r === null) io.note('The simulator does not understand this check, and skips it: ' + l); else if (r) why = [l, r]; });
          marks.push(why ? 'F' : '.'); if (why) bad.push([n, name, why]);
        });
      });
      io.out(marks.join('').padEnd(73) + '[100%]');
      if (bad.length) { io.out(bar(' FAILURES ', '=')); bad.forEach(([, name, w]) => io.out(bar(' ' + name + ' ', '_') + '\n\n>       ' + w[0] + '\nE       ' + w[1] + '\n')); io.out(bar(' short test summary info ', '=')); bad.forEach(([n, name, w]) => io.out('FAILED ' + n + '::' + name + ' - ' + w[1])); io.code = 1; }
      const ok = marks.length - bad.length; io.out([bad.length && bad.length + ' failed', ok && ok + ' passed'].filter(Boolean).join(', ') + ' in 1.21s'); return true;
    }

    ['python', 'python3'].forEach(n => {
      const before = cmds[n]; cmds[n] = (a, io) => {
        if (s.box || (n === 'python' && !site())) return before(a, io); if (a[0] === '-m' && a[1] === 'pytest' && pytest(a.slice(2), io) !== false) return undefined;
        const f = a[0] && a[0][0] !== '-' ? a[0] : '', node = f && get(f); if (!node || node.d || !ours(node.t || '')) return before(a, io); const t = read(f), hit = KNOWN.find(x => x[0].test(t)); modules(t);
        if (!hit) { io.note('The simulator has no pandas and no scikit-learn. It only knows the scripts from the lessons of Stage 15. Try your own script on your practice server.'); throw new Fail('python: the simulator cannot run ' + f, 1); }
        s.skew += 2; return hit[1](t, a.slice(1), io);
      };
    });

    /* ---------- MLflow: only what the lesson shows ---------- */
    cmds.mlflow = (a, io) => {
      if (!pkg('mlflow')) throw new Fail('mlflow: command not found', 127); const db = box(), row = (w, l) => l.map((x, i) => x.padEnd(w[i])).join('  ').trimEnd(), dir = s.cwd + '/mlruns/';
      const tab = L => { const w = L[0].map((_, i) => Math.max(...L.map(r => r[i].length))); io.out(row(w, L[0]) + '\n' + w.map(x => '-'.repeat(x)).join('  ')); L.slice(1).forEach(r => io.out(row(w, r))); };
      if (a[0] === '--version') { io.out('mlflow, version 3.19.0'); return; }
      if (a[0] === 'server' || a[0] === 'ui') { io.note('The real command shows a page on http://127.0.0.1:5000 until you press Ctrl+C. The simulator has no page. Use: mlflow runs list --experiment-id 1'); return; }
      if (a[0] === 'experiments' && a[1] === 'search') { tab([['Experiment Id', 'Name', 'Artifact Location'], ['0', 'Default', dir + '0']].concat(db.runs.length ? [['1', 'chai-sales', dir + '1']] : [])); return; }
      if (a[0] === 'runs' && a[1] === 'list') { const i = a.indexOf('--experiment-id'); if (i < 0) throw new Fail("Error: Missing option '--experiment-id'.", 2); tab([['Date', 'Name', 'ID']].concat(a[i + 1] === '1' ? db.runs.slice().reverse().map(r => [r.at, r.name, r.id]) : [])); return; }
      throw new Fail('mlflow: the simulator knows only: experiments search, runs list --experiment-id 1, server, --version', 2);
    };

    /* ---------- DVC ---------- */
    cmds.dvc = (a, io) => {
      if (!pkg('dvc')) throw new Fail('dvc: command not found', 127); const v = a[0], q = a.includes('-q') || a.includes('--quiet'), say = t => { if (!q) io.out(t); };
      const up = n => { for (let p = s.cwd; ; p = p.slice(0, p.lastIndexOf('/'))) { if (get((p || '') + '/' + n)) return p || '/'; if (!p) return ''; } }, hint = f => say('\nTo track the changes with git, run:\n\n\tgit add ' + f + '\n\nTo enable auto staging, run:\n\n\tdvc config core.autostage true');
      if (v === '--version' || v === 'version') { io.out('3.68.0'); return; }
      if (v === 'init') {
        const g = up('.git'); if (!g || (g !== s.cwd && !a.includes('--subdir'))) throw new Fail('ERROR: failed to initiate DVC - ' + s.cwd + ' is not tracked by any supported SCM tool (e.g. Git). Use `--no-scm` if you don\'t want to use any SCM or `--subdir` if initializing inside a subdirectory of a parent SCM repository.', 1);
        if (get('.dvc')) throw new Fail("ERROR: failed to initiate DVC - '.dvc' exists. Use `-f` to force.", 1);
        cmds.mkdir(['-p', '.dvc'], quiet()); write('.dvc/config', ''); write('.dvc/.gitignore', '/config.local\n/tmp\n/cache\n'); write('.dvcignore', '# Add patterns of files dvc should ignore, which could improve\n# the performance. Learn more at\n# https://dvc.org/doc/user-guide/dvcignore\n');
        cmds.git(['add', '.dvc/config', '.dvc/.gitignore', '.dvcignore'], quiet()); say('Initialized DVC repository.\n\nYou can now commit the changes to git.'); return;
      }
      const base = up('.dvc'); if (!base) throw new Fail("ERROR: you are not inside of a DVC repository (checked up to mount point '/')", 253); if (base !== s.cwd) throw new Fail('dvc: in the simulator, first go to ' + base, 1);
      const conf = () => (read('.dvc/config').match(/url = (\S+)/) || [])[1] || '', spot = (d, h) => d + '/files/md5/' + h.slice(0, 2) + '/' + h.slice(2), CACHE = '.dvc/cache', size = f => new TextEncoder().encode(read(f)).length;
      const store = (d, h, t) => { const p = spot(d, h); if (get(p)) return false; cmds.mkdir(['-p', p.slice(0, p.lastIndexOf('/'))], quiet()); write(p, t); return true; }, sum = f => { const n = get(f); return n && !n.d ? md5(n.t) : ''; };
      const ptrs = () => Object.keys(get('.').c).filter(x => /.\.dvc$/.test(x) && !get(x).d).sort().map(p => { const t = read(p); return { p, path: (t.match(/path: (\S+)/) || [])[1], md5: (t.match(/md5: ([0-9a-f]{32})/) || [])[1] || '' }; });
      const lockOf = () => { const n = get('dvc.lock'); if (!n) return null; const o = { deps: {}, outs: {} }; let part = '', at = ''; n.t.split('\n').forEach(l => { const m = l.match(/^ {4}(deps|outs):/), f = l.match(/^ {4}- path: (.*)/), h = l.match(/^ {6}md5: (.*)/); if (m) part = m[1]; if (f) at = f[1]; if (h) o[part][at] = h[1]; }); return o; };
      const stage = () => { const n = get('dvc.yaml'); if (!n) return null; let y; try { y = DQ.yaml(n.t); } catch (e) { throw new Fail("ERROR: 'dvc.yaml' is invalid.\n" + e.message, 1); } if (Array.isArray(y)) y = y[0]; const nm = Object.keys(y.stages || {})[0], z = y.stages[nm]; return { name: nm, cmd: z.cmd, deps: z.deps || [], outs: z.outs || [], metrics: (z.metrics || []).map(x => (typeof x === 'string' ? x : Object.keys(x)[0])) }; };
      const wanted = () => { const l = lockOf(), st = stage(), o = ptrs().map(x => [x.path, x.md5]); if (l && st) st.outs.forEach(x => { if (l.outs[x]) o.push([x, l.outs[x]]); }); return o.sort((x, y) => (x[0] < y[0] ? -1 : 1)); };
      const hide = f => { const t = get('.gitignore') ? read('.gitignore') : ''; if (!t.split('\n').some(l => l === f || l === '/' + f)) write('.gitignore', t + (t && !t.endsWith('\n') ? '\n' : '') + '/' + f + '\n'); };
      const tracked = f => { const z = quiet(); let t = ''; z.out = x => { t += x + '\n'; }; z.raw = x => { t += x; }; try { cmds.git(['ls-files'], z); } catch (e) { return false; } return t.split('\n').includes(f); };
      const track = f => {
        if (!get(f)) throw new Fail("ERROR: output '" + f + "' does not exist: '" + f + "' does not exist", 1);
        if (tracked(f)) throw new Fail("ERROR:  output '" + f + "' is already tracked by SCM (e.g. Git).\n    You can remove it from Git, then add to DVC.\n        To stop tracking from Git:\n            git rm -r --cached '" + f + "'\n            git commit -m \"stop tracking " + f + '"', 1);
        const h = sum(f); store(CACHE, h, read(f)); hide(f); return h;
      };
      const point = f => { const h = track(f); write(f + '.dvc', 'outs:\n- md5: ' + h + '\n  size: ' + size(f) + '\n  hash: md5\n  path: ' + f + '\n'); };
      const changed = () => { const st = stage(), l = lockOf(); return st && { st, fresh: !l, deps: l ? st.deps.filter(d => sum(d) !== l.deps[d]) : st.deps, outs: l ? st.outs.concat(st.metrics).filter(d => sum(d) !== l.outs[d]) : [] }; };
      const checkout = () => { const got = [], lost = []; wanted().forEach(([f, h]) => { if (sum(f) === h) return; const n = get(spot(CACHE, h)); if (!n) { lost.push(f); return; } got.push([get(f) ? 'M' : 'A', f]); write(f, n.t); }); return { got, lost }; };
      const far = () => { const u = conf(); if (!u) throw new Fail('ERROR: failed to ' + v + ' data ' + (v === 'push' ? 'to' : 'from') + ' the cloud - config file error: no remote specified in ' + s.cwd + '. Create a default remote with\n    dvc remote add -d <remote name> <remote url>', 251); return u; }, many = (c, w) => c + ' file' + (c === 1 ? '' : 's') + ' ' + w;
      if (v === 'add') { const f = a.slice(1).filter(x => x[0] !== '-'); if (!f.length) throw new Fail('ERROR: the following arguments are required: targets', 254); const first = !get(f[0] + '.dvc'); f.forEach(point); hint(f.map(x => x + '.dvc').join(' ') + (first ? ' .gitignore' : '')); return; }
      if (v === 'remote') {
        if (a[1] === 'list') { if (conf()) io.out('store\t' + conf() + '\t(default)'); return; } const r = a.slice(2).filter(x => x[0] !== '-'), def = a.includes('-d') || a.includes('--default');
        if (a[1] !== 'add' || r.length < 2 || !def) throw new Fail('dvc: the simulator knows only: dvc remote add -d NAME FOLDER, and dvc remote list', 254); if (/^(s3|gs|azure):/.test(r[1])) { io.note('The simulator can only store in a folder. The real DVC also knows s3://, gs:// and azure://.'); throw new Fail('ERROR: the simulator has no cloud storage for DVC', 255); }
        write('.dvc/config', '[core]\n    remote = ' + r[0] + "\n['remote \"" + r[0] + "\"']\n    url = " + k.abs(r[1]) + '\n'); say("Setting '" + r[0] + "' as a default remote."); return;
      }
      if (v === 'push') { const u = far(); let c = 0; wanted().forEach(([, h]) => { const x = get(spot(CACHE, h)); if (x && store(u, h, x.t)) c++; }); say(c ? many(c, 'pushed') : 'Everything is up to date.'); return; }
      if (v === 'pull' || v === 'checkout') {
        let n = 0; if (v === 'pull') { const u = far(); wanted().forEach(([, h]) => { const x = get(spot(u, h)); if (x && store(CACHE, h, x.t)) n++; }); } const c = checkout(), A = c.got.filter(x => x[0] === 'A').length, M = c.got.length - A; c.got.forEach(x => say(x[0] + '       ' + x[1]));
        if (c.lost.length) throw new Fail((v === 'pull' ? 'ERROR: failed to pull data from the cloud - ' : 'ERROR: ') + 'Checkout failed for following targets:\n' + c.lost.join('\n') + '\nIs your cache up to date?\n<https://error.dvc.org/missing-files>', 1);
        if (v === 'pull') say([n && many(n, 'fetched'), A && many(A, 'added'), M && many(M, 'modified')].filter(Boolean).join(' and ') || 'Everything is up to date.'); return;
      }
      if (v === 'status') {
        let any = false; const kind = d => '\t\t' + (get(d) ? 'modified:           ' : 'deleted:            ') + d; ptrs().forEach(x => { if (sum(x.path) !== x.md5) { any = true; io.out(x.p + ':\n\tchanged outs:\n' + kind(x.path)); } }); const c = changed();
        if (c && (c.deps.length || c.outs.length)) { any = true; io.out(c.st.name + ':'); if (c.deps.length) io.out('\tchanged deps:\n' + c.deps.map(d => (c.fresh ? '\t\tnew:                ' + d : kind(d))).join('\n')); if (c.outs.length) io.out('\tchanged outs:\n' + c.outs.map(kind).join('\n')); }
        if (!any) io.out('Data and pipelines are up to date.'); return;
      }
      if (v === 'stage') {
        if (a[1] !== 'add') throw new Fail('dvc: the simulator knows only: dvc stage add', 254); const o = { n: '', d: [], o: [], M: [] }; let i = 2, force = false;
        for (; i < a.length && a[i][0] === '-'; i++) { const f = a[i].slice(1); if (f === 'q') continue; if (f === 'f' || f === '-force') { force = true; continue; } if (!has(o, f)) throw new Fail('ERROR: unrecognized arguments: ' + a[i], 254); if (f === 'n') o.n = a[++i]; else o[f].push(a[++i]); }
        const cmd = a.slice(i).join(' '); if (!o.n || !cmd) throw new Fail('ERROR: the following arguments are required: ' + (o.n ? 'command' : '-n/--name'), 254); if (get('dvc.yaml') && read('dvc.yaml').includes('\n  ' + o.n + ':') && !force) throw new Fail("ERROR: Stage '" + o.n + "' already exists in 'dvc.yaml'. Use '--force' to overwrite.", 255);
        const list = (h, l) => (l.length ? '    ' + h + ':\n' + l.slice().sort().map(x => '    - ' + x + '\n').join('') : ''); write('dvc.yaml', 'stages:\n  ' + o.n + ':\n    cmd: ' + cmd + '\n' + list('deps', o.d) + list('outs', o.o) + (o.M.length ? '    metrics:\n' + o.M.map(x => '    - ' + x + ':\n        cache: false\n').join('') : ''));
        o.o.forEach(hide); say("Added stage '" + o.n + "' in 'dvc.yaml'"); hint('dvc.yaml'); return;
      }
      if (v === 'repro') {
        const c = changed(); if (!c) throw new Fail("ERROR: '" + s.cwd + "/dvc.yaml' does not exist", 255); const st = c.st, moved = []; ptrs().forEach(x => { if (sum(x.path) && sum(x.path) !== x.md5) { moved.push(x.p); point(x.path); say("Verifying data sources in stage: '" + x.p + "'\n"); } else say("'" + x.p + "' didn't change, skipping"); });
        const lack = st.deps.find(d => !get(d)); if (lack) throw new Fail("ERROR: failed to reproduce '" + st.name + "': missing data 'source': " + lack, 255); if (!c.deps.length && !c.outs.length && !a.includes('-f') && !a.includes('--force')) { say("Stage '" + st.name + "' didn't change, skipping\nData and pipelines are up to date."); return; }
        say("Running stage '" + st.name + "':\n> " + st.cmd); io.code = 0; k.call(st.cmd.split(/\s+/), io); if (io.code) throw new Fail("ERROR: failed to reproduce '" + st.name + "': failed to run: " + st.cmd + ', exited with ' + io.code, 255);
        const h = {}; st.outs.forEach(f => { h[f] = track(f); }); st.metrics.forEach(f => { h[f] = sum(f); }); const part = (f, m) => '    - path: ' + f + '\n      hash: md5\n      md5: ' + m + '\n      size: ' + size(f) + '\n';
        write('dvc.lock', "schema: '2.0'\nstages:\n  " + st.name + ':\n    cmd: ' + st.cmd + '\n    deps:\n' + st.deps.slice().sort().map(f => part(f, sum(f))).join('') + '    outs:\n' + Object.keys(h).sort().map(f => part(f, h[f])).join(''));
        say((c.fresh ? "Generating lock file 'dvc.lock'\n" : '') + "Updating lock file 'dvc.lock'"); hint('dvc.lock' + moved.map(x => ' ' + x).join('')); say('Use `dvc push` to send your updates to remote storage.'); return;
      }
      if (v === 'metrics' && a[1] === 'show') { const o = JSON.parse(file('metrics.json')), K = Object.keys(o).sort(), V = K.map(x => (x === 'days' ? String(o[x]) : py(o[x]))), row = L => 'x'.replace('x', L[0]).padEnd(14) + L[1].map((x, i) => x.padEnd(Math.max(K[i].length, V[i].length) + 4)).join(''); io.out(row(['Path', K]).trimEnd() + '\n' + row(['metrics.json', V]).trimEnd()); return; }
      throw new Fail("dvc: the simulator does not know '" + (v || '') + "'. It knows init, add, status, push, pull, checkout, remote, stage add, repro and metrics show.", 254);
    };

    /* ---------- the web service in a container ---------- */
    const boot = k.monBoot, serve = k.monServe, WORD = { 200: 'OK', 404: 'Not Found', 405: 'Method Not Allowed', 422: 'Unprocessable Content' };
    const inBox = (c, p) => { const n = k.ctr.nodeAt(c.fs, (c.wd || '/').replace(/\/$/, '') + '/' + p); return n && !n.d ? n.t : null; };
    k.monBoot = (c, a, z) => {
      if ((a[0] || '').split('/').pop() !== 'uvicorn') return boot ? boot(c, a, z) : null; const die = m => { z.say(m, false); return { v: z.end(1) }; }, miss = m => die('Traceback (most recent call last):\n  ...\n' + m), flag = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
      const t = inBox(c, 'app.py'); if (t === null) return die('ERROR:    Error loading ASGI app. Could not import module "app".'); if (!/FastAPI\(/.test(t)) return boot ? boot(c, a, z) : null;
      for (const [m, p] of [['fastapi', 'fastapi'], ['pandas', 'pandas'], ['joblib', 'scikit-learn']]) if (new RegExp('^(?:import|from) ' + m, 'm').test(t) && !k.ctr.hasPip(c, p) && !k.ctr.hasPip(c, m)) return miss("ModuleNotFoundError: No module named '" + m + "'");
      const f = inBox(c, 'model.joblib'); if (f === null) return miss("FileNotFoundError: [Errno 2] No such file or directory: 'model.joblib'"); let m; try { m = parse(f); } catch (e) { return miss('KeyError: this file is not a model'); }
      const port = +flag('port', 8000), host = flag('host', '127.0.0.1'), lim = t.match(/ge=(-?[\d.]+), le=(-?[\d.]+)/); z.say('INFO:     Started server process [1]\nINFO:     Waiting for application startup.\nINFO:     Application startup complete.\nINFO:     Uvicorn running on http://' + host + ':' + port + ' (Press CTRL+C to quit)', false);
      return { v: z.stay({ kind: 'ml', port, local: host === '127.0.0.1' || host === 'localhost', m, ver: (t.match(/^VERSION = "([^"]+)"/m) || [])[1] || '', lim: lim ? [+lim[1], +lim[2]] : [-1e9, 1e9] }) };
    };
    k.monServe = (c, m, q) => {
      if (m.kind !== 'ml') return serve ? serve(c, m, q) : null; const path = q.path.split('?')[0];
      const R = (st, o) => { if (!q.quiet) c.logs.push({ t: +now(), x: 'INFO:     172.17.0.1:' + (40000 + c.logs.length * 7 % 9000) + ' - "' + q.method + ' ' + path + ' HTTP/1.1" ' + st + ' ' + WORD[st] }); return { status: st, reason: WORD[st], body: JSON.stringify(o), headers: [['server', 'uvicorn'], ['content-type', 'application/json']], proto: '1.1' }; };
      if (path === '/health') return R(200, { status: 'ok', model: m.ver }); if (path !== '/predict') return R(404, { detail: 'Not Found' }); if (q.method !== 'POST') return R(405, { detail: 'Method Not Allowed' });
      let o; try { o = JSON.parse(q.body || ''); } catch (e) { return R(422, { detail: [{ type: 'json_invalid', loc: ['body', 0], msg: 'JSON decode error' }] }); }
      const no = (type, msg, more) => R(422, { detail: [Object.assign({ type, loc: ['body', 'temp'], msg }, more)] }), t = typeof o.temp === 'string' && o.temp.trim() ? +o.temp : o.temp; if (o.temp === undefined) return no('missing', 'Field required', { input: o }); if (typeof t !== 'number' || isNaN(t)) return no('float_parsing', 'Input should be a valid number, unable to parse string as a number', { input: o.temp });
      if (t > m.lim[1]) return no('less_than_equal', 'Input should be less than or equal to ' + m.lim[1], { input: o.temp, ctx: { le: m.lim[1] } }); if (t < m.lim[0]) return no('greater_than_equal', 'Input should be greater than or equal to ' + m.lim[0], { input: o.temp, ctx: { ge: m.lim[0] } });
      return R(200, { cups: Math.max(0, Math.round(guess(m.m, { temp: t, weekend: o.weekend ? 1 : 0, festival: o.festival ? 1 : 0 }))), model: m.ver });
    };

    /* ---------- a small part of "aws sagemaker", with the answers that Moto gives ---------- */
    const aws = cmds.aws; cmds.aws = (a, io) => {
      const i = a.indexOf('sagemaker'); if (i < 0 || i > 4 || !s.awscli) return aws(a, io); aws(['sts', 'get-caller-identity'], quiet()); const cl = sim.cloud(), S = cl.x.sage = cl.x.sage || { model: {}, conf: {}, end: {} }, v = a[i + 1] || '', f = {}; for (let j = i + 2; j < a.length; j++) if (/^--/.test(a[j])) f[a[j].slice(2)] = a[j + 1] && !/^--/.test(a[j + 1]) ? a[++j] : true;
      const err = (op, m) => { throw new Fail('\naws: [ERROR]: An error occurred (ValidationException) when calling the ' + op + ' operation: ' + m, 254); }, must = n => { if (!f[n] || f[n] === true) throw new Fail('\naws: [ERROR]: the following arguments are required: --' + n, 252); return f[n]; };
      const arn = (t, n) => 'arn:aws:sagemaker:ap-south-1:123456789012:' + t + '/' + n, J = o => io.out(JSON.stringify(o, null, 4)), pairs = t => { const o = {}; String(t).split(',').forEach(x => { const e = x.indexOf('='); o[x.slice(0, e)] = x.slice(e + 1); }); return o; }; if (f.query) { io.note('Here the simulator does not know --query. Use | jq ...'); io.code = 252; return undefined; }
      if (v === 'create-model') { const n = must('model-name'), p = pairs(must('primary-container')), role = must('execution-role-arn'), u = (p.ModelDataUrl || '').match(/^s3:\/\/([^/]+)\/(.+)$/); if (!u || !cl.top(u[1], u[2])) err('CreateModel', 'Could not find model data at ' + (p.ModelDataUrl || '(empty)') + '.'); S.model[n] = { p, role }; return J({ ModelArn: arn('model', n) }); }
      if (v === 'create-endpoint-config') { const n = must('endpoint-config-name'), p = pairs(must('production-variants')); if (!S.model[p.ModelName]) err('CreateEndpointConfig', 'Could not find model "' + arn('model', p.ModelName) + '".'); S.conf[n] = p; return J({ EndpointConfigArn: arn('endpoint-config', n) }); }
      if (v === 'create-endpoint' || v === 'update-endpoint') { const n = must('endpoint-name'), c = must('endpoint-config-name'); if (!S.conf[c]) err('CreateEndpoint', 'Could not find endpoint configuration "' + arn('endpoint-config', c) + '".'); S.end[n] = c; return J({ EndpointArn: arn('endpoint', n) }); }
      if (v === 'describe-endpoint') { const n = must('endpoint-name'); if (!S.end[n]) err('DescribeEndpoint', 'Could not find endpoint "' + arn('endpoint', n) + '".'); return J({ EndpointName: n, EndpointArn: arn('endpoint', n), EndpointConfigName: S.end[n], EndpointStatus: 'InService' }); }
      const L = { 'list-endpoints': ['Endpoints', 'EndpointName', S.end], 'list-models': ['Models', 'ModelName', S.model], 'list-endpoint-configs': ['EndpointConfigs', 'EndpointConfigName', S.conf] }[v], X = { 'delete-endpoint': ['endpoint-name', S.end], 'delete-endpoint-config': ['endpoint-config-name', S.conf], 'delete-model': ['model-name', S.model] }[v];
      if (L) return J({ [L[0]]: Object.keys(L[2]).map(n => ({ [L[1]]: n })) }); if (X) { const n = must(X[0]); if (!X[1][n]) err('Delete', 'Could not find "' + n + '".'); delete X[1][n]; return undefined; }
      throw new Fail('\naws: [ERROR]: argument operation: the simulator knows create, describe, list and delete for models, endpoint configs and endpoints', 252);
    };
    sim.sage = () => { const c = sim.cloud && sim.cloud(); return (c && c.x.sage) || { model: {}, conf: {}, end: {} }; };
    return {};
  });
})();
