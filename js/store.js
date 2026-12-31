/* ChaiOps: saved progress, XP, streaks, flashcard timing and daily plan.
   Everything stays in this browser. Only github.js talks to a server, and only when the learner enters a GitHub name. */
(function () {
  'use strict';
  const DQ = window.DQ = window.DQ || {};
  DQ.lessons = [];
  // The key keeps the app's first name, so progress saved before the rename still loads.
  DQ.KEY = window.DQ_KEY || 'devopsquest:v1';
  DQ.clock = () => new Date();

  const STEPS = ['read', 'task', 'fix', 'quiz'];
  const STEP_XP = { read: 10, task: 30, fix: 20, quiz: 20 };
  const STEP_MIN = { read: 10, task: 15, fix: 5, quiz: 5 };
  const LESSON_BONUS = 20;
  const CARD_DAYS = [0, 1, 3, 7, 14, 30, 60];
  const SAFE_KEY = /^[a-z0-9][\w:.-]{0,80}$/i;
  const DATE = /^\d{4}-\d{2}-\d{2}$/;

  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const today = () => iso(DQ.clock());
  function addDays(date, n) {
    const [y, m, d] = date.split('-').map(Number);
    return iso(new Date(y, m - 1, d + n));
  }
  function weekStart(date) {
    const [y, m, d] = date.split('-').map(Number);
    return addDays(date, -((new Date(y, m - 1, d).getDay() + 6) % 7));
  }

  function blank() {
    const ua = navigator.userAgent;
    return {
      v: 1, created: today(), xp: 0, awards: {},
      settings: { theme: 'auto', lang: 'any', teacher: 'any', github: '', path: 'devops', minutes: 30, os: /Mac|Linux/i.test(ua) && !/Android/i.test(ua) ? 'unix' : 'win' },
      lessons: {}, cards: {}, days: {}, badges: {}, checkpoints: {}, submissions: [], weekly: {}, plan: null, resume: DQ.career ? DQ.career.blankCv() : null, mock: []
    };
  }

  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const num = (x, lo, hi, def) => (typeof x === 'number' && isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : def);
  const text = (x, max) => (typeof x === 'string' ? x.slice(0, max) : '');
  const oneOf = (x, list, def) => (list.includes(x) ? x : def);
  const date = (x, def) => (typeof x === 'string' && DATE.test(x) ? x : def);
  function mapObj(src, fn) {
    const out = {};
    if (isObj(src)) for (const k of Object.keys(src)) if (SAFE_KEY.test(k)) { const v = fn(src[k], k); if (v !== undefined) out[k] = v; }
    return out;
  }
  const safeUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };

  // Rebuilds saved data field by field, so a damaged or hostile file cannot break the app.
  function normalize(raw) {
    const b = blank();
    if (!isObj(raw) || raw.v !== 1) return null;
    const s = isObj(raw.settings) ? raw.settings : {};
    return {
      v: 1,
      created: date(raw.created, b.created),
      xp: num(raw.xp, 0, 1e7, 0),
      awards: mapObj(raw.awards, v => date(v)),
      settings: {
        theme: oneOf(s.theme, ['auto', 'light', 'dark'], 'auto'),
        lang: oneOf(s.lang, ['any', 'en', 'hi'], 'any'),
        teacher: text(s.teacher, 80) || 'any',
        github: typeof s.github === 'string' && /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(s.github) ? s.github : '',
        path: oneOf(s.path, ['devops', 'mlops'], 'devops'),
        minutes: oneOf(s.minutes, [15, 30, 60], 30),
        os: oneOf(s.os, ['win', 'unix'], b.settings.os)
      },
      lessons: mapObj(raw.lessons, v => {
        if (!isObj(v)) return undefined;
        const steps = {};
        STEPS.forEach(k => { const d = isObj(v.steps) ? date(v.steps[k]) : undefined; if (d) steps[k] = d; });
        const q = isObj(v.quiz) ? v.quiz : null;
        return {
          steps,
          checks: Array.isArray(v.checks) ? v.checks.slice(0, 40).map(Boolean) : [],
          ticks: Array.isArray(v.ticks) ? v.ticks.slice(0, 40).map(Boolean) : [],
          notes: text(v.notes, 20000),
          fixHelp: v.fixHelp === true,
          quiz: q ? { first: num(q.first, 0, 100, 0), best: num(q.best, 0, 100, 0), tries: num(q.tries, 0, 9999, 0) } : null
        };
      }),
      cards: mapObj(raw.cards, v => (isObj(v) ? { box: num(v.box, 0, 6, 0), due: date(v.due, today()) } : undefined)),
      days: mapObj(raw.days, (v, k) => (DATE.test(k) && isObj(v) ? { xp: num(v.xp, 0, 1e6, 0), cards: num(v.cards, 0, 1e5, 0), steps: num(v.steps, 0, 1e4, 0) } : undefined)),
      badges: mapObj(raw.badges, v => date(v)),
      checkpoints: mapObj(raw.checkpoints, v => (isObj(v) ? { best: num(v.best, 0, 100, 0), passed: date(v.passed, '') } : undefined)),
      submissions: (Array.isArray(raw.submissions) ? raw.submissions : []).slice(0, 200).filter(isObj).map((v, i) => ({
        id: SAFE_KEY.test(String(v.id)) ? String(v.id) : 'import-' + i,
        stage: num(v.stage, 0, DQ.stages.length - 1, 0), title: text(v.title, 140) || 'Untitled work', summary: text(v.summary, 3000),
        learned: text(v.learned, 3000), url: safeUrl(v.url), date: date(v.date, today())
      })),
      weekly: mapObj(raw.weekly, (v, k) => (DATE.test(k) && isObj(v) ? { learned: text(v.learned, 3000), stuck: text(v.stuck, 3000), next: text(v.next, 3000), saved: date(v.saved, today()) } : undefined)),
      plan: isObj(raw.plan) && date(raw.plan.date) && Array.isArray(raw.plan.items)
        ? { date: raw.plan.date, items: raw.plan.items.filter(x => typeof x === 'string' && SAFE_KEY.test(x)).slice(0, 40) } : null,
      resume: DQ.career ? DQ.career.cleanCv(raw.resume) : null,
      mock: DQ.career ? DQ.career.cleanMock(raw.mock) : []
    };
  }

  let state = null;
  DQ.saveFailed = false;
  DQ.loadProblem = false;

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(DQ.KEY); } catch (e) { DQ.saveFailed = true; }
    if (raw) {
      try { state = normalize(JSON.parse(raw)); } catch (e) { state = null; }
      if (!state) {
        DQ.loadProblem = true;
        try { localStorage.setItem(DQ.KEY + ':damaged', raw); } catch (e) { /* storage is full or blocked */ }
      }
    }
    if (!state) state = blank();
    return state;
  }
  function save() {
    try { localStorage.setItem(DQ.KEY, JSON.stringify(state)); DQ.saveFailed = false; } catch (e) { DQ.saveFailed = true; }
  }

  const lesson = id => DQ.lessons.find(l => l.id === id);
  function record(id) {
    return state.lessons[id] || (state.lessons[id] = { steps: {}, checks: [], ticks: [], notes: '', fixHelp: false, quiz: null });
  }
  const peek = id => state.lessons[id] || { steps: {}, checks: [], ticks: [], notes: '', fixHelp: false, quiz: null };
  function day() { const t = today(); return state.days[t] || (state.days[t] = { xp: 0, cards: 0, steps: 0 }); }
  function addXP(n) { state.xp += n; day().xp += n; }
  function award(key, n) {
    if (state.awards[key]) return 0;
    state.awards[key] = today();
    addXP(n);
    return n;
  }
  const stepDone = (id, step) => !!peek(id).steps[step];
  const lessonDone = id => STEPS.every(s => stepDone(id, s));

  function completeStep(id, step, xp) {
    const r = record(id);
    let gained = 0;
    if (!r.steps[step]) { r.steps[step] = today(); day().steps += 1; }
    gained += award('step:' + id + ':' + step, xp === undefined ? STEP_XP[step] : xp);
    if (lessonDone(id)) gained += award('lesson:' + id, LESSON_BONUS);
    save();
    return gained;
  }

  function streak() {
    const active = d => { const x = state.days[d]; return !!x && (x.xp > 0 || x.steps > 0 || x.cards > 0); };
    let d = today(), n = 0;
    if (!active(d)) d = addDays(d, -1);
    while (active(d)) { n++; d = addDays(d, -1); }
    return n;
  }

  // Flashcards: a card unlocks when its lesson has been read.
  const allCards = () => DQ.lessons.flatMap(l => l.cards.map((c, i) => ({ id: l.id + ':' + i, lesson: l.id, front: c[0], back: c[1] })));
  const unlockedCards = () => allCards().filter(c => stepDone(c.lesson, 'read'));
  const dueCards = () => unlockedCards().filter(c => !state.cards[c.id] || state.cards[c.id].due <= today());
  function gradeCard(id, grade) {
    const c = state.cards[id] || { box: 0, due: today() };
    if (grade === 'again') { c.box = 0; c.due = today(); }
    else {
      c.box = Math.min(6, c.box + (grade === 'easy' ? 2 : 1));
      c.due = addDays(today(), CARD_DAYS[c.box]);
      addXP(1);
    }
    state.cards[id] = c;
    day().cards += 1;
    save();
    return c;
  }

  // Daily plan: due cards first, then the next unfinished steps that fit the chosen time.
  function nextItems() {
    const out = [];
    DQ.route().filter(s => s.ready).forEach(s => {
      DQ.lessons.filter(l => l.stage === s.n).forEach(l => STEPS.forEach(k => { if (!stepDone(l.id, k)) out.push({ key: 'step:' + l.id + ':' + k, min: STEP_MIN[k] }); }));
      if (!(state.checkpoints[s.n] && state.checkpoints[s.n].passed)) out.push({ key: 'check:' + s.n, min: 15 });
      if (!state.submissions.some(x => x.stage === s.n)) out.push({ key: 'project:' + s.n, min: 30 });
    });
    return out;
  }
  function pickItems(minutes, skip) {
    const items = [];
    let left = minutes;
    for (const it of nextItems()) {
      if (skip.includes(it.key)) continue;
      if (items.length && it.min > left) break;
      items.push(it.key);
      left -= it.min;
      if (left <= 0) break;
    }
    return items;
  }
  function plan(force) {
    if (!force && state.plan && state.plan.date === today()) return state.plan;
    const due = dueCards().length;
    state.plan = { date: today(), items: (due ? ['cards'] : []).concat(pickItems(state.settings.minutes - (due ? 5 : 0), [])) };
    save();
    return state.plan;
  }
  function extendPlan(minutes) {
    const p = plan();
    const more = pickItems(minutes, p.items);
    p.items = p.items.concat(more);
    save();
    return more.length;
  }
  function planItemDone(key) {
    const [kind, a, b] = key.split(':');
    if (kind === 'cards') return dueCards().length === 0;
    if (kind === 'step') return stepDone(a, b);
    if (kind === 'check') return !!(state.checkpoints[a] && state.checkpoints[a].passed);
    return state.submissions.some(x => String(x.stage) === a);
  }

  function recordQuiz(id, pct) {
    const r = record(id);
    if (!r.quiz) r.quiz = { first: pct, best: pct, tries: 1 };
    else { r.quiz.best = Math.max(r.quiz.best, pct); r.quiz.tries += 1; }
    day();
    const gained = pct >= 75 ? completeStep(id, 'quiz') : 0;
    save();
    return gained;
  }
  function recordCheckpoint(stage, pct) {
    const c = state.checkpoints[stage] || (state.checkpoints[stage] = { best: 0, passed: '' });
    c.best = Math.max(c.best, pct);
    let gained = 0;
    if (pct >= 80) { if (!c.passed) c.passed = today(); gained = award('check:' + stage, 100); }
    save();
    return gained;
  }
  function submitWork(w) {
    const item = { id: 'w' + DQ.clock().getTime(), stage: w.stage, title: text(w.title, 140), summary: text(w.summary, 3000), learned: text(w.learned, 3000), url: safeUrl(w.url), date: today() };
    state.submissions.push(item);
    const gained = award('project:' + w.stage, 100);
    save();
    return { item, gained };
  }

  function weekStats(start) {
    let xp = 0, days = 0, cards = 0, steps = 0;
    for (let i = 0; i < 7; i++) {
      const d = state.days[addDays(start, i)];
      if (d) { xp += d.xp; cards += d.cards; steps += d.steps; if (d.xp || d.cards || d.steps) days++; }
    }
    return { xp, days, cards, steps };
  }
  const weakLessons = () => DQ.lessons.filter(l => { const q = peek(l.id).quiz; return q && q.first < 75; });

  function importText(txt) {
    let raw;
    try { raw = JSON.parse(txt); } catch (e) { return { ok: false, why: 'This file is not a ChaiOps export. It could not be read as JSON.' }; }
    const next = normalize(raw);
    if (!next) return { ok: false, why: 'This file is not a ChaiOps export, or it comes from a different version.' };
    return { ok: true, apply() { state = next; save(); } };
  }

  Object.assign(DQ, {
    STEPS, STEP_XP, STEP_MIN, LESSON_BONUS, load, save, today, addDays, weekStart, lesson, record, peek, award, completeStep, stepDone, lessonDone,
    streak, allCards, unlockedCards, dueCards, gradeCard, plan, extendPlan, planItemDone, nextItems, recordQuiz, recordCheckpoint, submitWork,
    weekStats, weakLessons, importText, safeUrl, normalize,
    exportText: () => JSON.stringify(state, null, 2),
    reset() { state = blank(); save(); }
  });
  Object.defineProperty(DQ, 'state', { get: () => state });
})();
