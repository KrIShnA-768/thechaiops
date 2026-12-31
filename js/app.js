/* ChaiOps: pages and buttons. */
(function () {
  'use strict';
  const D = window.DQ;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Lesson text uses `code` and **bold** only. Everything is escaped first.
  const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  const STEP_NAME = { read: 'Read the lesson', task: 'Hands-on task', fix: 'Break-and-fix', quiz: 'Quiz' };
  const LANG = { en: 'English', hi: 'Hindi' };
  const OS = { win: 'Windows PowerShell', unix: 'Mac or Linux' };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const niceDate = d => { const [y, m, x] = d.split('-').map(Number); return new Date(y, m - 1, x).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };

  const NAV = [['today', 'Today'], ['roadmap', 'Roadmap'], ['book', 'Study guide'], ['cards', 'Flashcards'], ['portfolio', 'Portfolio'], ['resume', 'Resume'], ['interview', 'Interview'], ['cheats', 'Cheat sheets'], ['terminal', 'Terminal'], ['glossary', 'Glossary'], ['week', 'Weekly review'], ['badges', 'Badges'], ['undo', 'Undo and uninstall'], ['settings', 'Settings']];
  const MORE = { book: 'One book for all lessons, also on paper', resume: 'Build an honest resume', interview: 'Practise with real questions', cheats: 'Every command on one page', terminal: 'Type Linux commands safely', glossary: 'New words in simple English', week: 'Look back at your week', badges: 'See what you have earned', undo: 'Remove what you installed or made', settings: 'Theme, daily time and backup' };
  const MEDAL = { 'first-step': 'tick', 'first-lesson': 'glossary', fixer: 'wrench', 'full-marks': 'star', 'streak-3': 'flame', 'streak-7': 'flame', 'streak-30': 'flame', 'cards-50': 'cards', reflect: 'week', builder: 13, 'stage-0': 0, 'terminal-5': 'terminal', 'stage-1': 1, 'stage-2': 2, 'stage-3': 3, 'stage-4': 4, 'stage-5': 5, 'stage-6': 6, 'stage-7': 7, 'stage-8': 8, 'stage-9': 9, 'stage-10': 10, 'stage-11': 11, 'stage-12': 12, 'stage-13': 13, 'stage-14': 14, 'stage-15': 15, resume: 'resume', 'mock-5': 'interview' };
  const MOBILE = ['today', 'roadmap', 'cards', 'portfolio'];

  /* ---------- small helpers ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 4500);
  }
  function ask(title, text, yes, onYes) {
    const d = $('#dialog');
    $('#dialogTitle').textContent = title; $('#dialogText').textContent = text; $('#dialogYes').textContent = yes;
    $('#dialogYes').onclick = () => { d.close(); onYes(); };
    $('#dialogNo').onclick = () => d.close();
    d.showModal();
  }
  function download(name, body, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type }));
    a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function reward(gained, msg) {
    const fresh = D.badges.filter(b => !D.state.badges[b.id] && b.test(D));
    fresh.forEach(b => { D.state.badges[b.id] = D.today(); });
    if (fresh.length) D.save();
    const parts = [msg];
    if (gained) parts.push('+' + gained + ' XP.');
    if (fresh.length) parts.push('New badge: ' + fresh.map(b => b.name).join(', ') + '.');
    toast(parts.filter(Boolean).join(' '));
    if (fresh.length || gained >= 40) celebrate();
    chrome();
  }
  const meter = (value, max, label) => '<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="' + max + '" aria-valuenow="' + value + '" aria-label="' + esc(label) + '"><span style="width:' + (max ? Math.round(value / max * 100) : 0) + '%"></span></div>';
  const ext = (url, title) => '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(title) + '<span class="vh"> (opens in a new tab)</span></a>';
  const stageLessons = n => D.lessons.filter(l => l.stage === n);
  // Previous and Next. Each side is [address, small label, title] or null.
  const ARROW = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function pager(prev, next) {
    const side = (x, cls, rel) => x ? '<a class="' + cls + '" rel="' + rel + '" href="' + x[0] + '"><i>' + ARROW + '</i><span><small>' + esc(x[1]) + '</small><strong>' + esc(x[2]) + '</strong></span></a>' : '<span class="gap"></span>';
    return '<nav class="pager" aria-label="Previous and next">' + side(prev, 'prev', 'prev') + side(next, 'next', 'next') + '</nav>';
  }
  const miniPager = (prev, next, where) => '<nav class="mini" aria-label="Quick lesson steps"><span>' + where + '</span>' + [[prev, 'prev', 'Previous'], [next, 'next', 'Next']].map(([x, cls, word]) => x ? '<a class="' + cls + '" href="' + x[0] + '" aria-label="' + esc(word + ': ' + x[2]) + '" title="' + esc(x[2]) + '">' + (cls === 'prev' ? ARROW + '<b>' + word + '</b>' : '<b>' + word + '</b>' + ARROW) + '</a>' : '').join('') + '</nav>';
  // The pages before and after a lesson. A stage ends with its checkpoint.
  function around(l) {
    const all = roadOf(l.stage).flatMap(s => stageLessons(s.n)), i = all.indexOf(l), p = all[i - 1], n = all[i + 1];
    return [p ? ['#/lesson/' + p.id, p.stage === l.stage ? 'Previous lesson' : 'Previous stage', p.title] : null,
      n && n.stage === l.stage ? ['#/lesson/' + n.id, 'Next lesson', n.title] : ['#/checkpoint/' + l.stage, 'End of stage ' + l.stage, 'Take the checkpoint']];
  }
  // The roadmap that a stage is on. Go is on none, so it stands alone.
  const roadOf = n => Object.keys(D.paths).map(k => D.route(k)).find(r => r.some(s => s.n === n)) || D.stages.filter(s => s.n === n);
  // The stage before (-1) or after (1) on the same roadmap.
  const sideStage = (n, d) => { const r = roadOf(n); return r[r.findIndex(s => s.n === n) + d] || null; };
  const stageSide = (n, d, label) => { const s = sideStage(n, d); return s ? ['#/stage/' + s.n, label, s.title] : null; };

  /* ---------- motion and examples ---------- */
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function planItem(k) {
    const [kind, a, b] = k.split(':');
    if (kind === 'cards') { const n = D.dueCards().length; return { href: '#/cards', name: n ? 'Review ' + plural(n, 'flashcard') : 'Review flashcards', min: 5 }; }
    if (kind === 'step') { const l = D.lesson(a); return l ? { href: '#/lesson/' + a + '/' + b, over: l.title, name: STEP_NAME[b], min: D.STEP_MIN[b] } : null; }
    if (kind === 'check') return { href: '#/checkpoint/' + a, name: 'Stage ' + a + ' checkpoint', min: 15 };
    return { href: '#/stage/' + a, name: 'Stage ' + a + ' project', min: 30 };
  }
  // How far the road is blue: up to the first step that is not done. A step with only information does not count as work.
  const roadDone = D.roadDone = steps => { const n = steps.findIndex(s => !s), to = n < 0 ? steps.length - 1 : n; return steps.slice(0, to + 1).includes('done') ? to : 0; };
  // Draws a curved road through the roadmap stops.
  function drawRoad() {
    const box = $('.route');
    if (!box) return;
    $$('.road, .traveller', box).forEach(x => x.remove());
    const base = box.getBoundingClientRect();
    const pts = $$('.stop', box).map(e => { const r = e.getBoundingClientRect(); return [r.left - base.left + r.width / 2, r.top - base.top + r.height / 2]; });
    const path = list => list.map((p, i) => { if (!i) return 'M' + p.join(' '); const q = list[i - 1], m = (q[1] + p[1]) / 2; return 'C' + q[0] + ' ' + m + ' ' + p[0] + ' ' + m + ' ' + p.join(' '); }).join('');
    const doneTo = roadDone([...box.children].filter(x => x.matches('li')).map(li => (li.classList.contains('info') ? 'info' : li.classList.contains('done') ? 'done' : '')));
    box.insertAdjacentHTML('afterbegin', '<svg class="road" aria-hidden="true"><path class="r1" d="' + path(pts) + '"/>' + (doneTo > 0 ? '<path class="r3" d="' + path(pts.slice(0, doneTo + 1)) + '"/>' : '') + '<path class="r2" d="' + path(pts) + '"/></svg><div class="traveller" aria-hidden="true">' + D.art.cup + '</div>');
    startTrip(box, pts);
  }
  // A cup of chai rides down the road while the page scrolls. Each stop reacts when the cup arrives.
  let trip = null;
  function startTrip(box, pts) {
    const line = $('.r1', box);
    trip = { box, pts, line, len: line.getTotalLength(), cup: $('.traveller', box), stops: $$('.stop', box), at: trip && trip.box === box ? trip.at : null, tilt: 0, busy: false };
    moveTrip();
  }
  function moveTrip() {
    const t = trip;
    if (!t || t.busy || !t.box.isConnected || calm()) return;
    t.busy = true;
    const frame = () => {
      if (t !== trip || !t.box.isConnected) return;
      const room = document.documentElement.scrollHeight - innerHeight, part = room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 0;
      const start = Math.min(66, t.len), goal = start + part * (t.len - start); // starts just below the first stop, so it can be seen
      if (t.at === null) t.at = goal;
      const step = (goal - t.at) * .14;
      t.at = Math.abs(goal - t.at) < .3 ? goal : t.at + step;
      t.tilt += (Math.max(-20, Math.min(20, step * 1.6)) - t.tilt) * .2;
      const p = t.line.getPointAtLength(t.at);
      t.cup.style.transform = 'translate(' + (p.x - 18).toFixed(1) + 'px,' + (p.y - 40).toFixed(1) + 'px) rotate(' + t.tilt.toFixed(1) + 'deg)';
      t.stops.forEach((s, i) => s.classList.toggle('visit', Math.abs(t.pts[i][1] - p.y) < 44));
      if (t.at !== goal || Math.abs(t.tilt) > .2) requestAnimationFrame(frame); else t.busy = false;
    };
    requestAnimationFrame(frame);
  }
  // Things marked "reveal" appear when they scroll into view.
  function reveal() {
    if (calm() || !window.IntersectionObserver) return;
    const io = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.replace('wait', 'seen'); } }), { threshold: .12 });
    $$('.reveal').forEach(e => { e.classList.add('wait'); io.observe(e); });
  }
  const emptyArt = name => '<div class="emptyart" aria-hidden="true"><i></i><i></i><span>' + D.art.icon(name) + '</span></div>';
  /* ---------- the lower part of the first page ---------- */
  const currentStage = k => D.route(k).find(s => s.ready && !(stageLessons(s.n).every(l => D.lessonDone(l.id)) && (D.state.checkpoints[s.n] || {}).passed));
  // The same choice all day, another one tomorrow. "turn" keeps the three picks apart.
  function pickOfDay(list, turn) {
    const [y, m, d] = D.today().split('-').map(Number);
    return list[(Math.round(Date.UTC(y, m - 1, d) / 864e5) * 7 + turn * 31) % list.length];
  }
  function homeMore(lessonsDone) {
    const cur = currentStage(), way = D.route(), upTo = cur ? way.indexOf(cur) : way.length - 1;
    const known = way.slice(0, upTo + 1).flatMap(s => stageLessons(s.n)), os = D.state.settings.os;
    const from = l => '<p class="from"><a href="#/lesson/' + l.id + '">' + esc(l.title) + '</a></p>';
    const word = pickOfDay(known.flatMap(l => l.terms.map(x => ({ x, l }))), 1);
    const cmd = pickOfDay(known.flatMap(l => commandsFor(l, os).filter(c => c.cmd.length < 90 && !c.cmd.includes('\n')).map(x => ({ x, l }))), 2);
    const iv = pickOfDay(known.flatMap(l => l.interview.map(x => ({ x, l }))), 3);
    const start = D.weekStart(D.today());
    const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name, i) => {
      const date = D.addDays(start, i), x = D.state.days[date], on = !!(x && (x.xp || x.cards || x.steps));
      return '<li class="' + (on ? 'ok' : '') + (date === D.today() ? ' now' : '') + '"><span aria-hidden="true">' + name + '</span><i class="tick"></i><span class="vh">' + name + ': ' + (on ? 'studied' : date > D.today() ? 'still to come' : 'no study') + '</span></li>';
    }).join('');
    const ls = cur ? stageLessons(cur.n) : [], done = ls.filter(l => D.lessonDone(l.id)).length;
    return (lessonsDone < 5 ? '<section class="reveal"><h2>How a lesson works</h2><ol class="how">' + [['Read', 'One idea in simple words, with a picture and a video if you like.'], ['Do', 'A small task for ChaiCart, in the safe simulator or on your own computer.'], ['Repair', 'Something is broken. Find out why, as in a real job.'], ['Check', 'A short quiz. You can try it as often as you want.']].map(x => '<li><strong>' + x[0] + '</strong><span>' + x[1] + '</span></li>').join('') + '</ol></section>' : '') +
      (cur ? '<section class="panel stagecard reveal"><span class="badge">' + D.art.icon(cur.n) + '</span><div><h2>You are in Stage ' + cur.n + ': ' + esc(cur.title) + '</h2><p>' + esc(cur.story) + '</p>' + meter(done, ls.length, cur.title + ' progress') + '<p class="muted">' + done + ' of ' + plural(ls.length, 'lesson') + ' done. At the end you build: ' + esc(cur.project.title) + '</p><a class="btn quiet" href="#/stage/' + cur.n + '">Open this stage</a></div></section>' : '') +
      '<section class="reveal"><h2>Three small things for today</h2><div class="daily"><article><h3>Word</h3><p><strong>' + md(word.x[0]) + '</strong></p><p>' + md(word.x[1]) + '</p>' + from(word.l) + '</article>' +
      '<article><h3>Command</h3><p>' + md(cmd.x.goal) + '</p><pre class="daycmd"><code>' + esc(cmd.x.cmd) + '</code></pre>' + from(cmd.l) + '</article>' +
      '<article><h3>Interview question</h3><p><strong>' + md(iv.x[0]) + '</strong></p><details><summary>Show an answer</summary><p>' + md(iv.x[1]) + '</p></details>' + from(iv.l) + '</article></div></section>' +
      '<section class="reveal"><h2>Your week</h2><ul class="weekdays">' + week + '</ul><p class="muted">One lesson step or one flashcard is enough for a tick. <a href="#/week">Open the weekly review</a></p></section>';
  }
  // Plays a short exit movement, then goes on. Without motion it goes on at once.
  function leave(el, frames, ms, next) {
    if (calm() || !el.animate) { next(); return; }
    if (el.dataset.busy) return;
    el.dataset.busy = '1';
    el.animate(frames, { duration: ms, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => { if (el.isConnected) next(); }, ms);
  }
  let shownXP = null;  function countXP() {
    const el = $('[data-xp]'), to = D.state.xp, from = shownXP === null ? to : shownXP;
    shownXP = to;
    if (!el || from === to || calm()) return;
    const t0 = performance.now();
    const tick = t => { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1 && el.isConnected) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  function celebrate() {
    if (calm() || document.hidden) return;
    const colours = ['#244ce8', '#3974ff', '#06b6d4', '#f59e0b'];
    for (let i = 0; i < 28; i++) {
      const b = document.createElement('i');
      b.className = 'bit'; b.setAttribute('aria-hidden', 'true');
      b.style.cssText = 'left:50vw;top:55vh;background:' + colours[i % 4];
      document.body.append(b);
      const x = (Math.random() - .5) * Math.min(innerWidth, 900), y = -Math.random() * innerHeight * .5 - 60;
      const anim = b.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + x * .8 + 'px,' + y + 'px) rotate(200deg)', opacity: 1, offset: .45, easing: 'ease-in' }, { transform: 'translate(' + x + 'px,' + innerHeight * .5 + 'px) rotate(620deg)', opacity: 0 }], { duration: 1500 + Math.random() * 700, easing: 'ease-out' });
      anim.onfinish = anim.oncancel = () => b.remove();
      setTimeout(() => b.remove(), 3000);
    }
  }
  function demoBlock(l) {
    const d = D.demos[l.id];
    return '<div class="demo" data-demo="' + l.id + '"><h3>' + md(d.title) + '</h3><p>' + md(d.intro) + '</p><ol class="stops" style="--n:' + d.stops.length + '">' + d.stops.map(x => '<li>' + esc(x) + '</li>').join('') + '<li class="runner" style="--at:0" aria-hidden="true">' + D.art.cup + '</li></ol>' +
      '<div class="runs" role="group" aria-label="Choose what happens">' + d.runs.map((x, i) => '<button type="button" data-act="demo" data-run="' + i + '" aria-pressed="false">' + esc(x[0]) + '</button>').join('') + '</div><ol class="log" aria-live="polite"></ol><p class="fine">Animated example. The names and numbers are made up.</p></div>';
  }
  let demoRun = 0;
  function playDemo(btn) {
    const box = btn.closest('.demo'), d = D.demos[box.dataset.demo], steps = d.runs[Number(btn.dataset.run)][1], me = ++demoRun;
    const runner = $('.runner', box), stops = $$('.stops li:not(.runner)', box), log = $('.log', box);
    $$('.runs button', box).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    stops.forEach(x => { x.className = ''; }); log.innerHTML = '';
    let i = 0;
    const step = () => {
      if (me !== demoRun || !box.isConnected) return;
      const [at, text, mood] = steps[i++];
      runner.style.setProperty('--at', at);
      runner.classList.remove('hop', 'shake');
      const arrive = () => {
        if (me !== demoRun || !box.isConnected) return;
        stops[at].className = 'on' + (mood ? ' ' + mood : '');
        if (mood) runner.classList.add(mood === 'bad' ? 'shake' : 'hop');
        log.insertAdjacentHTML('beforeend', '<li class="' + (mood || '') + '"><strong>' + esc(d.stops[at]) + ':</strong> ' + esc(text) + '</li>');
        if (i < steps.length) calm() ? step() : setTimeout(step, 1100);
      };
      calm() ? arrive() : setTimeout(arrive, 550);
    };
    step();
  }

  /* ---------- page frame ---------- */
  function applyTheme() {
    const t = D.state.settings.theme;
    const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    $('#themeBtn').textContent = dark ? 'Light mode' : 'Dark mode';
    return dark;
  }
  function chrome() {
    const cur = route().name;
    const due = D.dueCards().length;
    const link = ([id, name], cls) => '<li class="' + cls + '"><a href="#/' + id + '"' + (cur === id ? ' aria-current="page"' : '') + '>' + name + (id === 'cards' && due ? ' <span class="count" aria-label="' + due + ' due">' + due + '</span>' : '') + '</a></li>';
    const at = route(), shown = cur === 'roadmap' ? at.arg || D.goal() : '';
    // Wide screens show both roadmaps in the menu. A phone shows one entry, and the two tabs on the page.
    const roads = link(['roadmap', 'Roadmap'], 'narrow') + Object.keys(D.paths).map(k => '<li class="wide"><a href="#/roadmap/' + k + '"' + (shown === k ? ' aria-current="page"' : '') + '>' + D.paths[k].name + ' roadmap</a></li>').join('');
    $('#nav').innerHTML = '<ul>' + NAV.map(n => (n[0] === 'roadmap' ? roads : link(n, MOBILE.includes(n[0]) ? '' : 'wide'))).join('') + link(['more', 'More'], 'narrow') + '</ul>';
  }
  function route() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, query] = raw.split('?');
    const p = path.split('/').filter(Boolean);
    return { name: p[0] || 'today', arg: p[1] ? decodeURIComponent(p[1]) : '', query: new URLSearchParams(query || '') };
  }
  let first = true, lastPage = null;
  function render() {
    const r = route();
    const view = views[r.name] || views.missing;
    const out = view(r) || views.missing(r);
    let banner = '';
    if (D.saveFailed) banner += '<p class="note warn" role="alert"><strong>Progress is not being saved.</strong> This browser is blocking storage or it is full. Turn off private browsing, or export your progress from Settings before closing.</p>';
    if (D.loadProblem) banner += '<p class="note warn" role="alert"><strong>Saved progress could not be read.</strong> A new start was created. The damaged data was kept in this browser. If you have an export file, import it in Settings.</p>';
    $('#main').innerHTML = banner + out.html;
    document.title = out.title + ' | ChaiOps';
    const m = $('#main'), here = location.hash.split('?')[0];
    m.classList.remove('enter');
    if (here !== lastPage) { void m.offsetWidth; m.classList.add('enter'); }
    lastPage = here;
    if (out.after) out.after();
    countXP();
    chrome();
    if (!first) { const h = $('#main h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } scrollTo(0, 0); }
    first = false;
  }

  /* ---------- quiz block, used by lessons and checkpoints ---------- */
  let quizzes = {};
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function quizForm(key, questions, pass, submitLabel) {
    quizzes[key] = { pass, questions: questions.map(q => ({ q, order: shuffle(q.o.map((_, i) => i)) })) };
    return '<form class="quiz" data-quiz="' + esc(key) + '" novalidate>' + quizzes[key].questions.map((x, n) =>
      '<fieldset><legend>' + (n + 1) + '. ' + md(x.q.q) + '</legend>' + x.order.map(i => '<label class="opt"><input type="radio" name="q' + n + '" value="' + i + '"> <span>' + md(x.q.o[i]) + '</span></label>').join('') + '<div class="why" id="why-' + n + '"></div></fieldset>').join('') +
      '<p class="err" role="alert"></p><button class="btn" type="submit">' + submitLabel + '</button><div class="result" role="status"></div></form>';
  }
  function gradeQuiz(form) {
    const key = form.dataset.quiz, set = quizzes[key];
    const picked = set.questions.map((_, n) => { const r = $('input[name=q' + n + ']:checked', form); return r ? Number(r.value) : -1; });
    const missing = picked.indexOf(-1);
    if (missing >= 0) { $('.err', form).textContent = 'Answer question ' + (missing + 1) + ' before checking.'; $('input[name=q' + missing + ']', form).focus(); return; }
    $('.err', form).textContent = '';
    let right = 0;
    set.questions.forEach((x, n) => {
      const ok = picked[n] === 0; // the first option in the data is always the correct one
      if (ok) right++;
      const box = $('#why-' + n, form);
      box.className = 'why ' + (ok ? 'good' : 'bad');
      box.innerHTML = '<strong>' + (ok ? 'Correct.' : 'Not quite. The answer is: ' + md(x.q.o[0]) + '.') + '</strong> ' + md(x.q.w);
      $$('input[name=q' + n + ']', form).forEach(i => { i.disabled = true; });
    });
    const pct = Math.round(right / set.questions.length * 100), passed = pct >= set.pass;
    $('button[type=submit]', form).hidden = true;
    $('.result', form).innerHTML = '<p><strong>You got ' + right + ' of ' + set.questions.length + ' (' + pct + '%).</strong> ' + (passed ? 'Passed.' : 'You need ' + set.pass + '% to pass. Read the explanations and try again.') + '</p><button type="button" class="btn quiet" data-act="retry">Try again</button>';
    const [kind, id] = key.split(':');
    if (kind === 'lesson') { const g = D.recordQuiz(id, pct); reward(g, passed ? 'Quiz passed.' : 'Quiz saved.'); refreshSteps(id); }
    else { const g = D.recordCheckpoint(id, pct); reward(g, passed ? 'Checkpoint passed.' : 'Checkpoint score saved.'); }
  }

  /* ---------- lesson parts ---------- */
  function diagram(d) {
    if (d.type === 'layers') return '<ol class="layers">' + d.items.map(i => '<li><strong>' + md(i[0]) + '</strong><span>' + md(i[1]) + '</span></li>').join('') + '</ol>';
    if (d.type === 'board') return '<div class="board">' + d.items.map(c => '<section><h3>' + md(c[0]) + '</h3><ul>' + c[1].map(x => '<li>' + md(x) + '</li>').join('') + '</ul></section>').join('') + '</div>';
    return '<ol class="flow' + (d.loop ? ' loop' : '') + '">' + d.items.map(i => '<li><strong>' + md(i[0]) + '</strong><span>' + md(i[1]) + '</span></li>').join('') + '</ol>' + (d.loop ? '<p class="loopback">' + md(d.loop) + '</p>' : '');
  }
  function extraBlock(l) {
    return '<p>Extra topics that come up in real work and in interviews. They are not in the quiz, and you can come back later.</p>' + l.extra.map(x => '<details class="extra"><summary>' + md(x.title) + '</summary>' + x.text.map(p => '<p>' + md(p) + '</p>').join('') +
      (x.code ? '<div class="term"><pre><code>' + esc(x.code) + '</code></pre><button type="button" class="copy" data-act="copy" data-text="' + esc(x.code) + '">Copy</button></div><p class="fine">Not in the simulator. Try it only on your own practice systems, and replace the words in capital letters.</p>' : '') +
      '<p class="label">Interview question</p><p><strong>' + md(x.ask.q) + '</strong></p><p>' + md(x.ask.a) + '</p><p>Read more: ' + ext(x.doc.url, x.doc.title) + '</p></details>').join('');
  }
  function commandBlock(c) {
    return '<div class="cmd"><h3>' + md(c.goal) + '</h3><div class="term"><pre><code>' + esc(c.cmd) + '</code></pre><button type="button" class="copy" data-act="copy" data-text="' + esc(c.cmd) + '">Copy</button></div>' +
      '<table><caption class="vh">What each part means</caption><thead><tr><th scope="col">Part</th><th scope="col">Meaning</th></tr></thead><tbody>' + c.parts.map(p => '<tr><td><code>' + esc(p[0]) + '</code></td><td>' + md(p[1]) + '</td></tr>').join('') + '</tbody></table>' +
      '<p class="label">Expected output' + (c.sample ? ' (example, yours will differ)' : '') + '</p><pre class="out"><code>' + esc(c.out) + '</code></pre>' + (c.note ? '<p>' + md(c.note) + '</p>' : '') + '</div>';
  }
  const osTabs = os => '<div class="tabs" role="group" aria-label="Choose your computer">' + Object.keys(OS).map(k => '<button type="button" data-act="os" data-os="' + k + '" aria-pressed="' + (k === os) + '">' + OS[k] + '</button>').join('') + '</div>';
  const commandsFor = (l, os) => l.commands.filter(c => c.os === os || c.os === 'all');
  function commandList(l) { const os = D.state.settings.os; return (l.commands.some(c => c.os !== 'all') ? osTabs(os) : '') + commandsFor(l, os).map(commandBlock).join(''); }

  function videoList(l) {
    const s = D.state.settings;
    const match = v => (s.lang === 'any' || v.lang === s.lang) && (s.teacher === 'any' || v.teacher === s.teacher);
    const good = l.videos.filter(match), rest = l.videos.filter(v => !match(v));
    const li = v => '<li>' + ext('https://www.youtube.com/watch?v=' + v.id, v.title) + '<br><span class="muted">' + esc(v.teacher) + ', ' + LANG[v.lang] + '.' + (v.note ? ' ' + esc(v.note) : '') + '</span></li>';
    return (good.length ? '<ul class="links">' + good.map(li).join('') + '</ul>' : '<p>No video for this lesson matches your language and teacher choice. Change it in <a href="#/settings">Settings</a>, or use one below.</p>') +
      (rest.length ? '<details' + (good.length ? '' : ' open') + '><summary>Other videos (' + rest.length + ')</summary><ul class="links">' + rest.map(li).join('') + '</ul></details>' : '') +
      '<p class="muted">We checked that these videos exist on ' + niceDate(D.linksChecked) + '. We have not watched each one in full.</p>';
  }
  const docList = l => '<ul class="links">' + l.docs.map(d => '<li>' + ext(d.url, d.title) + ' <span class="muted">' + esc(d.by) + '</span>' + (d.unchecked ? ' <strong class="tag">Link not checked</strong>' : '') + '</li>').join('') + '</ul>';

  function stepBar(l) {
    return '<ol class="steps" id="steps">' + D.STEPS.map(k => { const ok = D.stepDone(l.id, k); return '<li class="' + (ok ? 'ok' : '') + '"><button type="button" data-act="jump" data-to="s-' + k + '">' + STEP_NAME[k] + '<span>' + (ok ? 'Done' : '+' + D.STEP_XP[k] + ' XP') + '</span></button></li>'; }).join('') + '</ol>';
  }
  function refreshSteps(id) { const el = $('#steps'), l = D.lesson(id); if (el && l) el.outerHTML = stepBar(l); }

  function taskBlock(l) {
    const r = D.peek(l.id), done = D.stepDone(l.id, 'task');
    return '<div id="taskBox"><p>' + md(l.task.intro) + '</p><ol class="todo">' + l.task.steps.map(s => '<li>' + md(s) + '</li>').join('') + '</ol>' +
      (l.task.code ? '<div class="term"><pre><code>' + esc(l.task.code) + '</code></pre><button type="button" class="copy" data-act="copy" data-text="' + esc(l.task.code) + '">Copy</button></div>' : '') +
      fileList(l) + '<fieldset class="checks"><legend>Check your work</legend>' + l.task.check.map((c, i) => '<label class="opt"><input type="checkbox" data-check="' + i + '"' + (r.checks[i] || done ? ' checked' : '') + (done ? ' disabled' : '') + '> <span>' + md(c) + '</span></label>').join('') + '</fieldset>' +
      (done ? '<p class="good-text">Task done.</p>' : '<button type="button" class="btn" data-act="task" data-id="' + l.id + '">I did this task</button><p class="err" role="alert"></p>') + '</div>';
  }
  function fixBlock(l) {
    const f = l.fix, done = D.stepDone(l.id, 'fix');
    const answer = '<div class="answer"><p><strong>Answer:</strong> ' + md(f.answer) + '</p><p>' + md(f.why) + '</p></div>';
    if (done) return '<div id="fixBox"><p>' + md(f.scene) + '</p>' + (f.code ? '<pre class="out"><code>' + esc(f.code) + '</code></pre>' : '') + '<p class="good-text">Solved' + (D.peek(l.id).fixHelp ? ' with help' : '') + '.</p>' + answer + '</div>';
    const input = f.pick
      ? '<fieldset><legend>' + md(f.ask) + '</legend>' + shuffle(f.pick.map((_, i) => i)).map(i => '<label class="opt"><input type="radio" name="fix" value="' + i + '"> <span>' + md(f.pick[i]) + '</span></label>').join('') + '</fieldset>'
      : '<label for="fixInput">' + md(f.ask) + '</label><input id="fixInput" class="mono" autocomplete="off" autocapitalize="off" spellcheck="false">';
    return '<div id="fixBox"><p>' + md(f.scene) + '</p>' + (f.code ? '<pre class="out"><code>' + esc(f.code) + '</code></pre>' : '') + '<form data-fix="' + l.id + '" novalidate>' + input +
      '<p class="err" role="alert"></p><div class="row"><button class="btn" type="submit">Check my fix</button><button type="button" class="btn quiet" data-act="hint">Show a hint</button><button type="button" class="btn quiet" data-act="reveal" data-id="' + l.id + '">Show the answer (10 XP)</button></div><p class="hint" hidden>' + md(f.hint) + '</p></form></div>';
  }

  // Files the learner needs for a task. They can be copied or saved.
  const fileList = l => (l.task.files || []).map((f, i) => '<div class="savefile"><h3>' + esc(f[0]) + '</h3><div class="term"><pre><code>' + esc(f[1]) + '</code></pre><button type="button" class="copy" data-act="copy" data-text="' + esc(f[1]) + '">Copy</button></div><button type="button" class="btn quiet" data-act="save-file" data-id="' + l.id + '" data-n="' + i + '">Save ' + esc(f[0]) + '</button></div>').join('');

  /* ---------- simulated terminal ---------- */
  const sims = {};
  function openSim(id) {
    if (!sims[id]) { const set = D.missions[id] || {}; sims[id] = { sim: D.makeSim(set.setup), done: {}, html: '<span class="i">This is a simulation. Nothing here touches your computer. Type help to see the commands.</span>\n', back: [], at: 0 }; }
    return sims[id];
  }
  function goalList(id) {
    const set = D.missions[id], x = openSim(id);
    return set ? '<ol class="goals">' + set.goals.map((g, i) => '<li class="' + (x.done[i] ? 'ok' : '') + '"><div>' + (x.done[i] ? md(g.do) + '<span class="vh"> (done)</span>' : '<details><summary>' + md(g.do) + '</summary>Hint: ' + md(g.tip) + '</details>') + '</div></li>').join('') + '</ol>' : '';
  }
  function simBlock(id) {
    const x = openSim(id);
    return '<div class="sim" data-sim="' + id + '"><div class="simbar"><strong>Simulation</strong><span>A small imitation of Linux. It supports only some commands.</span><button type="button" data-act="sim-reset">Start again</button></div><div class="goalbox">' + goalList(id) + '</div>' +
      '<div class="screen" role="log" aria-label="Simulator output" tabindex="0">' + x.html + '</div><div class="edbox">' + editor(x) + '</div><form class="simform" data-simform novalidate><label for="simIn">' + esc(x.sim.prompt()) + '<span class="vh"> Type a command</span></label><textarea id="simIn" rows="1" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></textarea><button class="btn" type="submit">Run</button></form></div>';
  }
  // The small editor behind the command nano. x.ed holds the open file.
  function editor(x) {
    return x.ed ? '<div class="editor"><label for="simEd">Editing ' + esc(x.ed.name) + (x.ed.isNew ? ' (new file)' : '') + '</label><textarea id="simEd" rows="14" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-describedby="simEdHelp">' + esc(x.ed.text) + '</textarea><p id="simEdHelp">In the real nano you save with Ctrl+O and Enter, and leave with Ctrl+X.</p><p class="err" role="alert"></p><div class="row"><button type="button" class="btn" data-act="ed-save">Save and close</button><button type="button" class="btn quiet" data-act="ed-close">Close without saving</button></div></div>' : '';
  }
  function closeEditor(box, save) {
    const x = openSim(box.dataset.sim), bad = save ? x.ed.save($('#simEd').value) : '';
    if (bad) { $('.editor .err', box).textContent = bad; return; }
    x.html += '<span class="i">' + esc(save ? 'Saved ' + x.ed.name + '.' : 'Closed ' + x.ed.name + ' without saving.') + '</span>\n'; x.ed = null;
    $('.edbox', box).innerHTML = ''; const s = $('.screen', box); s.innerHTML = x.html; s.scrollTop = s.scrollHeight; $('#simIn').focus();
    if (save) checkGoals(box, { line: '', out: '', err: '', code: 0, lines: [] });
  }
  function fitInput(i) { i.style.height = 'auto'; i.style.height = Math.min(i.scrollHeight + 2, 200) + 'px'; }
  function runSim(box, line) {
    const id = box.dataset.sim, x = openSim(id), screen = $('.screen', box);
    const before = x.sim.prompt(), r = x.sim.run(line, { edit: e => { x.ed = e; } });
    if (line.trim()) x.back.push(line);
    x.at = x.back.length;
    if (r.clear) x.html = '';
    else x.html += '<span class="p">' + esc(before) + '</span> ' + esc(line) + '\n' + r.lines.map(l => (l[0] ? '<span class="' + l[0] + '">' + esc(l[1]) + '</span>' : esc(l[1]))).join('');
    if (x.html.length > 60000) x.html = x.html.slice(x.html.indexOf('\n', x.html.length - 40000) + 1);
    screen.innerHTML = x.html; screen.scrollTop = screen.scrollHeight;
    $('label', box).firstChild.textContent = x.sim.prompt();
    if (x.ed) { $('.edbox', box).innerHTML = editor(x); const t = $('#simEd'); t.focus(); t.setSelectionRange(0, 0); t.scrollTop = 0; }
    checkGoals(box, Object.assign({ line: line.trim() }, r));
  }
  function checkGoals(box, r) {
    const id = box.dataset.sim, x = openSim(id), set = D.missions[id];
    if (!set) return;
    let fresh = false;
    set.goals.forEach((g, i) => { if (!x.done[i] && g.ok(x.sim, r)) { x.done[i] = fresh = true; } });
    if (!fresh) return;
    $('.goalbox', box).innerHTML = goalList(id);
    if (set.goals.every((_, i) => x.done[i])) { const g = D.award('sim:' + id, 10); D.save(); reward(g, 'All simulator goals done.'); } else toast('Goal done.');
  }

  /* ---------- public GitHub activity ---------- */
  function githubBlock() {
    const u = D.state.settings.github;
    return '<section class="panel" id="github"><h2>My public GitHub activity</h2>' + (u ? '<p>From ' + ext('https://github.com/' + u, 'github.com/' + u) + '</p><div id="ghList" role="status"><p class="muted">Asking GitHub...</p></div><p class="muted">Only public activity of about the last 30 days. New activity can arrive some hours late.</p><button type="button" class="btn quiet" data-act="gh-again">Ask again</button>'
      : '<p>Add your GitHub name in <a href="#/settings">Settings</a>, and your latest public pushes and pull requests appear here. It is optional. You make an account in <a href="#/lesson/3-5">Stage 3, lesson 5</a>.</p>') + '</section>';
  }
  async function showGithub(again) {
    const u = D.state.settings.github; if (!u || !$('#ghList')) return;
    const r = await D.github.load(u, again), box = $('#ghList');
    if (!box || D.state.settings.github !== u) return; // the learner has left the page
    box.innerHTML = r.problem ? '<p>' + esc(r.problem) + '</p>' : r.items.length ? '<ul class="links">' + r.items.map(i => '<li>' + esc(i.text) + '<br><span class="muted">' + niceDate(i.date) + ', </span>' + ext(i.url, i.repo) + '</li>').join('') + '</ul>' : '<p>There is no public activity yet. Push a commit to a public repository.</p>';
  }

  // Each career has its own page. The goal steers the daily plan; the saved progress never changes.
  const roadTabs = k => '<nav class="tabs roads" aria-label="Roadmaps">' + Object.keys(D.paths).map(x => '<a href="#/roadmap/' + x + '"' + (x === k ? ' aria-current="page"' : '') + '>' + D.paths[x].name + '<span class="vh"> roadmap</span></a>').join('') + '</nav>';
  function roadGoal(k) {
    const p = D.paths[k], on = D.goal() === k, way = D.route(k), all = way.flatMap(s => stageLessons(s.n)), done = all.filter(l => D.lessonDone(l.id)).length;
    return '<section class="panel path' + (on ? ' on' : '') + '"><p>' + p.text + '</p><p><strong>Jobs to look for:</strong> ' + p.jobs + '.</p>' + meter(done, all.length, p.name + ' roadmap progress') + '<p class="muted">' + done + ' of ' + plural(all.length, 'lesson') + ' done</p>' +
      (on ? '<p><strong>This is your goal.</strong> Your daily plan follows this roadmap.</p>' : '<button type="button" class="btn" data-act="set-path" data-path="' + k + '">Make ' + p.name + ' my goal</button>') + '</section>';
  }
  // One step on the road: number and state in one line, then title and content.
  const stop = (cls, icon, n, state, title, body) => '<li class="' + cls + '"><span class="stop">' + D.art.icon(icon) + '</span><div class="card"><p class="n"><span>' + n + '</span><span class="state">' + state + '</span></p><h2>' + title + '</h2>' + body + '</div></li>';
  const stepState = (here, done, some) => done ? 'Done' : here ? (some ? 'You are here' : 'Next') : '';
  // DevOps: one step is one stage.
  function stageSteps(p, k) {
    const way = D.route(k), current = currentStage(k);
    return way.map((s, at) => {
      const ls = stageLessons(s.n), done = ls.filter(l => D.lessonDone(l.id)).length, here = current && current.n === s.n;
      return stop('open' + (here ? ' here' : '') + (done === ls.length ? ' done' : ''), s.n, 'Step ' + (at + 1) + ' of ' + way.length + ' (Stage ' + s.n + ')', stepState(here, done === ls.length, done), '<a href="#/stage/' + s.n + '">' + esc(s.title) + '</a>',
        '<p>' + esc(p.why[s.n]) + '</p>' + (s.adds ? '<p class="muted">' + esc(s.adds) + '</p>' : '') + meter(done, ls.length, s.title + ' progress') + '<p class="muted">' + done + ' of ' + plural(ls.length, 'lesson') + ' done</p>');
    }).join('');
  }
  // MLOps: step 1 is only information. The other steps are lessons, the project and the job.
  const needList = (p, list) => '<ul class="needs">' + list.map(n => '<li><a href="#/stage/' + n + '">' + esc(D.stages.find(s => s.n === n).title) + '</a><span class="muted">' + esc(p.why[n].charAt(0).toUpperCase() + p.why[n].slice(1)) + '</span></li>').join('') + '</ul>';
  function jobSteps(p) {
    const total = p.steps.length + 1, need = p.needs.flatMap(stageLessons), known = need.filter(l => D.lessonDone(l.id)).length;
    const passed = n => !!(D.state.checkpoints[n] || {}).passed, sent = n => D.state.submissions.some(w => w.stage === n), talked = D.state.mock.some(m => /^MLOps job/.test(m.topic));
    // Every row of a step: [address, name, done, note]. "null" means that the app cannot know it.
    const rowsOf = s => s.lessons ? s.lessons.map(id => { const l = D.lesson(id); return ['#/lesson/' + id, l.title, D.lessonDone(id), 'about ' + l.minutes + ' min']; })
      : s.project !== undefined ? [['#/checkpoint/' + s.project, 'Checkpoint', passed(s.project), '10 questions'], ['#/stage/' + s.project, D.stages.find(x => x.n === s.project).project.title, sent(s.project), 'Project']]
      : [['#/interview', 'Practice the topic "MLOps job"', talked, 'Interview'], ['#/resume', 'Make your MLOps resume', null, 'Resume']];
    const steps = p.steps.map(rowsOf), state = steps.map(rows => rows.every(x => x[2] !== false)), at = state.indexOf(false);
    return stop('open info', 'glossary', 'Step 1 of ' + total, 'Information', 'What you need from DevOps', '<p>An MLOps job builds on these subjects. The lessons are on the <a href="#/roadmap/devops">DevOps roadmap</a>.</p><h3>Know this first</h3>' + needList(p, p.needs) + '<h3>Good at the end</h3>' + needList(p, p.later) +
        '<p class="tip">' + (known < need.length ? '<strong>New to most of this?</strong> Start with the DevOps roadmap. You have done ' + known + ' of these ' + plural(need.length, 'lesson') + '.' : '<strong>You are ready for step 2.</strong> You have done all of these lessons.') + '</p>') +
      p.steps.map((s, i) => {
        const rows = steps[i], here = i === at, some = rows.some(x => x[2]), go = here && rows.find(x => x[2] === false);
        return stop('open' + (here ? ' here' : '') + (state[i] ? ' done' : ''), s.icon, 'Step ' + (i + 2) + ' of ' + total, stepState(here, state[i], some), esc(s.title), '<p>' + esc(s.text) + '</p><ul class="plan">' +
          rows.map(x => '<li class="' + (x[2] ? 'ok' : '') + '"><a href="' + x[0] + '"><span class="tick" aria-hidden="true"></span><span class="grow">' + esc(x[1]) + '</span><span class="muted">' + (x[2] ? 'Done' : x[3]) + '</span></a></li>').join('') + '</ul>' + (go ? '<p><a class="btn" href="' + go[0] + '">' + (some ? 'Continue' : 'Start') + ' this step</a></p>' : ''));
      }).join('');
  }
  /* ---------- undo and uninstall ---------- */
  const WHERE = DQ.undoWhere;
  const undoItem = (x, open) => '<details class="undo" id="undo-' + x.id + '"' + (open ? ' open' : '') + '><summary><span class="grow">' + md(x.title) + '</span><span class="where">' + WHERE[x.where] + '</span></summary><p><strong>What is there now:</strong> ' + md(x.made) + '</p>' + (x.note ? '<p class="note warn">' + md(x.note) + '</p>' : '') +
    '<ol>' + x.steps.map(s => '<li><p>' + md(s[0]) + '</p>' + (s[1] ? '<div class="term"><pre><code>' + esc(s[1]) + '</code></pre><button type="button" class="copy" data-act="copy" data-text="' + esc(s[1]) + '">Copy</button></div>' : '') + '</li>').join('') + '</ol></details>';
  // On paper nobody can open a box, so all of them open before printing.
  addEventListener('beforeprint', () => $$('details.undo').forEach(d => { d.open = true; }));

  /* ---------- pages ---------- */
  const views = {
    today() {
      const s = D.state, p = D.plan(), streak = D.streak(), done = p.items.filter(D.planItemDone).length;
      const rows = p.items.map(k => {
        const i = planItem(k), ok = D.planItemDone(k);
        return i ? '<li class="' + (ok ? 'ok' : '') + '"><a href="' + i.href + '"><span class="tick" aria-hidden="true"></span><span class="grow">' + (i.over ? '<span class="muted">' + esc(i.over) + '</span><br>' : '') + esc(i.name) + '</span><span class="muted">' + (ok ? 'Done' : 'about ' + i.min + ' min') + '</span></a></li>' : '';
      }).join('');
      const next = D.nextItems().length, all = p.items.length > 0 && done === p.items.length;
      const now = p.items.find(k => !D.planItemDone(k)), nowItem = now && planItem(now);
      const mine = D.route().flatMap(s => stageLessons(s.n)), lessonsDone = mine.filter(l => D.lessonDone(l.id)).length, part = Math.round(lessonsDone / mine.length * 100);
      return { title: 'Today', html:
        '<section class="hero"><div><h1>' + (s.xp ? 'Back at the cart' : 'Learn DevOps and MLOps, one chai at a time') + '</h1><p class="lead">' + (s.xp ? 'ChaiCart is open. Here is your next small job.' : 'ChaiCart is a small tea shop that we made up. You will take it from one web page to a shop that can serve a festival crowd.') + '</p>' +
        (nowItem ? '<a class="btn sun" href="' + nowItem.href + '">' + (s.xp ? 'Continue: ' + esc(nowItem.name) : 'Start my first lesson') + '</a>' : '<a class="btn sun" href="#/roadmap">See the roadmap</a>') + '</div>' + D.art.cart + '</section>' +
        '<dl class="stats"><div><dt>Streak</dt><dd>' + plural(streak, 'day') + '</dd></div><div><dt>XP</dt><dd data-xp="' + s.xp + '">' + s.xp + '</dd></div><div><dt>Lessons done</dt><dd>' + lessonsDone + ' of ' + mine.length + '</dd></div></dl>' +
        '<div class="journey" style="--p:' + part + '%" role="img" aria-label="' + part + '% of the lessons for your goal are done"><div class="line"><i></i></div>' + D.art.cup + '</div>' +
        '<section class="panel"><h2>Your plan for ' + s.settings.minutes + ' minutes</h2><p class="muted">Your goal: ' + D.paths[D.goal()].name + '. <a href="#/roadmap">Change it</a></p>' +
        (p.items.length ? meter(done, p.items.length, 'Plan progress') + '<ul class="plan">' + rows + '</ul>' : '<p>You have finished everything for your goal. Review your flashcards as they come due, or open the <a href="#/roadmap/' + (D.goal() === 'mlops' ? 'devops' : 'mlops') + '">other roadmap</a>.</p>') +
        (all ? '<p class="good-text">Today\'s plan is finished.</p>' : '') +
        '<div class="row">' + (next && (all || !p.items.length) ? '<button type="button" class="btn" data-act="more-plan">Add 15 more minutes</button>' : '') + '<a class="btn quiet" href="#/settings">Change my daily time</a></div></section>' +
        homeMore(lessonsDone) +
        '<p class="muted">Your progress is saved in this browser only. <a href="#/settings">Export a copy</a> now and then.</p>', after: reveal };
    },

    roadmap(r) {
      const k = r.arg || D.goal(), p = Object.keys(D.paths).includes(k) ? D.paths[k] : null;
      if (!p) return null;
      return { title: p.name + ' roadmap', html: roadTabs(k) + '<h1>' + p.name + ' roadmap</h1><p class="lead">' + p.lead + '</p>' + roadGoal(k) + '<ol class="route">' + (p.steps ? jobSteps(p) : stageSteps(p, k)) + '</ol>' + (k === 'devops' ? '<p class="muted">An extra, if you like programming: <a href="#/stage/14">Go basics</a>.</p>' : ''), after: drawRoad };
    },
    stage(r) {
      const s = D.stages.find(x => String(x.n) === r.arg);
      if (!s || !s.ready) return null;
      const c = D.state.checkpoints[s.n] || {}, mine = D.state.submissions.filter(x => x.stage === s.n);
      return { title: 'Stage ' + s.n, html: '<p class="crumb"><a href="#/roadmap">Roadmap</a></p><h1>Stage ' + s.n + ': ' + esc(s.title) + '</h1><p class="lead">' + esc(s.story) + '</p>' + (D.route().includes(s) ? (D.paths[D.goal()].why[s.n] ? '<p class="whyjob"><strong>For ' + D.paths[D.goal()].name + ':</strong> ' + esc(D.paths[D.goal()].why[s.n]) + '</p>' : '') : '<p class="note">' + (s.optional ? 'This stage is an extra. No roadmap needs it.' : 'This stage is on the <a href="#/roadmap/' + (D.goal() === 'mlops' ? 'devops' : 'mlops') + '">' + D.paths[D.goal() === 'mlops' ? 'devops' : 'mlops'].name + ' roadmap</a>. ' + ((D.paths[D.goal()].needs || []).includes(s.n) ? 'MLOps needs it too: ' + esc(D.paths.mlops.why[s.n]) + '.' : 'Your goal is ' + D.paths[D.goal()].name + '.')) + '</p>') + '<h2>Lessons</h2><ol class="lessons">' +
        stageLessons(s.n).map(l => { const n = D.STEPS.filter(k => D.stepDone(l.id, k)).length; return '<li><a href="#/lesson/' + l.id + '"><span class="grow"><strong>' + esc(l.title) + '</strong><br><span class="muted">' + md(l.goal) + '</span></span><span class="muted">' + (n === 4 ? 'Done' : n ? n + ' of 4 steps' : 'about ' + l.minutes + ' min') + '</span></a></li>'; }).join('') +
        '</ol><section class="panel"><h2>Checkpoint</h2><p>Ten mixed questions from this stage. You need 80% to pass. You may take it early to test what you already know.</p><p class="muted">' + (c.passed ? 'Passed on ' + niceDate(c.passed) + '. ' : '') + (c.best !== undefined ? 'Best score: ' + c.best + '%.' : 'Not taken yet.') + '</p><a class="btn" href="#/checkpoint/' + s.n + '">' + (c.passed ? 'Take it again' : 'Start checkpoint') + '</a></section>' +
        '<section class="panel" id="project"><h2>Stage project: ' + esc(s.project.title) + '</h2><p>' + md(s.project.brief) + '</p><ol class="todo">' + s.project.steps.map(x => '<li>' + md(x) + '</li>').join('') + '</ol>' +
        (mine.length ? '<p class="good-text">Submitted. See it in your <a href="#/portfolio">portfolio</a>.</p>' : '') +
        '<form id="workForm" data-stage="' + s.n + '" novalidate><h3>' + (mine.length ? 'Submit another version' : 'Submit your work') + '</h3>' +
        '<label for="wTitle">Title</label><input id="wTitle" maxlength="140" value="' + esc(s.project.title) + '">' +
        '<label for="wSum">What did you make? (at least 40 characters)</label><textarea id="wSum" rows="4" maxlength="3000"></textarea>' +
        '<label for="wLearn">What did you learn, and what went wrong?</label><textarea id="wLearn" rows="3" maxlength="3000"></textarea>' +
        '<label for="wUrl">Link (optional, starts with https://)</label><input id="wUrl" type="url" inputmode="url"><p class="err" role="alert"></p><button class="btn" type="submit">Add to my portfolio</button></form><p class="muted">The app cannot check your work. Submit only what you made yourself.</p></section>' + pager(stageSide(s.n, -1, 'Previous stage'), stageSide(s.n, 1, 'Next stage')) };
    },

    lesson(r) {
      const l = D.lesson(r.arg);
      if (!l) return null;
      const [prev, next] = around(l), mates = stageLessons(l.stage), rec = D.peek(l.id), read = D.stepDone(l.id, 'read');
      const sec = (id, title, body) => '<section id="' + id + '" tabindex="-1"><h2>' + title + '</h2>' + body + '</section>';
      return { title: l.title, html:
        '<p class="crumb"><a href="#/roadmap">Roadmap</a> / <a href="#/stage/' + l.stage + '">Stage ' + l.stage + '</a></p>' + miniPager(prev, next, 'Lesson ' + (mates.indexOf(l) + 1) + ' of ' + mates.length) + '<h1>' + esc(l.title) + '</h1><p class="lead">' + md(l.goal) + '</p><p class="muted">About ' + l.minutes + ' minutes. You can stop after any step.</p>' + stepBar(l) + '<article class="lesson">' +
        sec('s-read', 'Why it matters', l.why.map(p => '<p>' + md(p) + '</p>').join('')) +
        sec('s-terms', 'New words', '<dl class="terms">' + l.terms.map(t => '<div><dt>' + md(t[0]) + '</dt><dd>' + md(t[1]) + '</dd></div>').join('') + '</dl>') +
        sec('s-explain', 'Simple explanation', l.explain.map(e => (e[0] ? '<h3>' + md(e[0]) + '</h3>' : '') + e.slice(1).map(p => (Array.isArray(p) ? '<ul>' + p.map(x => '<li>' + md(x) + '</li>').join('') + '</ul>' : '<p>' + md(p) + '</p>')).join('')).join('')) +
        sec('s-analogy', 'Think of it like this', '<p class="analogy">' + md(l.analogy) + '</p>') +
        sec('s-example', 'Simple example: try it', demoBlock(l)) +
        sec('s-diagram', 'Diagram', '<figure><figcaption>' + md(l.diagram.title) + '</figcaption>' + diagram(l.diagram) + '</figure>') +
        sec('s-commands', 'Commands, part by part', '<p>' + md(l.commandIntro) + '</p><div id="cmds">' + commandList(l) + '</div>') +
        (D.missions[l.id] ? sec('s-sim', 'Practise in the simulator', '<p>' + md(D.missions[l.id].intro) + '</p>' + simBlock(l.id)) : '') +
        sec('s-errors', 'Common errors', l.errors.map(e => '<details><summary>' + md(e[0]) + '</summary><p><strong>Cause:</strong> ' + md(e[1]) + '</p><p><strong>Fix:</strong> ' + md(e[2]) + '</p></details>').join('')) +
        (D.same[l.id] ? sec('s-same', 'Same job, other names', book.same(l)) : '') +
        (l.extra && l.extra.length ? sec('s-extra', 'Good to know next', extraBlock(l)) : '') +
        sec('s-more', 'Read and watch', '<h3>Documentation</h3>' + docList(l) + '<h3>Videos</h3>' + videoList(l)) +
        '<p id="readBox">' + (read ? '<span class="good-text">Lesson read. Its flashcards are unlocked.</span>' : '<button type="button" class="btn" data-act="read" data-id="' + l.id + '">I have read this lesson</button>') + '</p>' +
        sec('s-task', 'Hands-on task', taskBlock(l)) +
        sec('s-fix', 'Break-and-fix challenge', fixBlock(l)) +
        sec('s-quiz', 'Quiz', '<p>Pass mark: 75%.' + (rec.quiz ? ' Your best score: ' + rec.quiz.best + '%.' : '') + '</p><div id="quizBox">' + quizForm('lesson:' + l.id, l.quiz, 75, 'Check my answers') + '</div>') +
        sec('s-interview', 'Interview questions', '<p>Answer out loud first. Then open the sample answer.</p>' + l.interview.map(x => '<details><summary>' + md(x[0]) + '</summary><p>' + md(x[1]) + '</p></details>').join('')) +
        (D.undoFor(l.id).length ? sec('s-undo', 'Undo this on your computer', '<p>Here is how to remove what you made or installed in this lesson. Later lessons may still need it, so there is no hurry.</p>' + D.undoFor(l.id).map(x => undoItem(x)).join('') + '<p><a href="#/undo">Undo everything at once</a></p>') : '') +
        sec('s-notes', 'My notes', '<label for="notes">Saved in this browser as you type</label><textarea id="notes" rows="7" maxlength="20000" data-notes="' + l.id + '">' + esc(rec.notes) + '</textarea><p class="muted" id="noteState" role="status"></p>') +
        '</article>' + pager(prev, next) };
    },

    checkpoint(r) {
      const s = D.stages.find(x => String(x.n) === r.arg);
      if (!s || !s.ready) return null;
      return { title: 'Checkpoint', html: '<p class="crumb"><a href="#/stage/' + s.n + '">Stage ' + s.n + '</a></p><h1>Stage ' + s.n + ' checkpoint</h1><p class="lead">Ten mixed questions. Pass mark: 80%.</p><div id="quizBox">' + quizForm('check:' + s.n, shuffle(stageLessons(s.n).flatMap(l => l.quiz)).slice(0, 10), 80, 'Finish checkpoint') + '</div>' + pager(['#/stage/' + s.n, 'Back to', 'Stage ' + s.n + ': ' + s.title], stageSide(s.n, 1, 'Next stage')) };
    },

    cards() {
      const un = D.unlockedCards().length, due = D.dueCards();
      let body;
      if (!un) body = emptyArt('cards') + '<p>You have no flashcards yet. Finish reading a lesson and its cards appear here.</p><a class="btn" href="#/roadmap">Choose a lesson</a>';
      else if (!due.length) {
        const next = Object.values(D.state.cards).map(c => c.due).sort()[0];
        body = emptyArt('tick') + '<section class="panel"><h2>All caught up</h2><p>No cards are due today.' + (next ? ' Your next review is on ' + niceDate(next) + '.' : '') + '</p></section>';
      } else {
        const c = due[Math.floor(Math.random() * due.length)];
        body = '<p class="muted">' + plural(due.length, 'card') + ' due today</p><div class="deck d' + Math.min(3, due.length) + '"><section class="flash" data-card="' + c.id + '"><p class="front">' + md(c.front) + '</p><div class="back" hidden><p>' + md(c.back) + '</p><p class="muted">From: <a href="#/lesson/' + c.lesson + '">' + esc(D.lesson(c.lesson).title) + '</a></p></div><button type="button" class="btn" data-act="flip">Show answer</button><div class="row grades" hidden><button type="button" class="btn quiet" data-act="grade" data-g="again">Again</button><button type="button" class="btn" data-act="grade" data-g="good">I knew it</button><button type="button" class="btn quiet" data-act="grade" data-g="easy">Easy</button></div></section></div>';
      }
      return { title: 'Flashcards', html: '<h1>Flashcards</h1><p class="lead">Cards you know come back after longer gaps: 1, 3, 7, 14, 30 and 60 days. Cards you miss come back the same day.</p>' + body };
    },

    portfolio() {
      const w = D.state.submissions.slice().reverse();
      return { title: 'Portfolio', html: '<h1>Portfolio</h1><p class="lead">Only work you have submitted appears here.</p>' +
        (w.length ? '<p class="note">These are <strong>learning projects</strong>, not job experience. ChaiCart is a made-up shop. Say so on your resume and in interviews.</p><div class="row"><button type="button" class="btn" data-act="portfolio-md">Download as text (Markdown)</button><button type="button" class="btn quiet" data-act="print">Print</button></div>' +
          w.map(x => '<article class="panel work reveal"><div class="workhead"><span class="badge" aria-hidden="true">' + D.art.icon(x.stage) + '</span><p class="tag">Learning project</p></div><h2>' + esc(x.title) + '</h2><p class="muted">Stage ' + x.stage + ': ' + esc(D.stages[x.stage].title) + '. Submitted ' + niceDate(x.date) + '.</p><p class="pre">' + esc(x.summary) + '</p>' + (x.learned ? '<h3>What I learned</h3><p class="pre">' + esc(x.learned) + '</p>' : '') + (x.url ? '<p>' + ext(x.url, x.url) + '</p>' : '') + '<button type="button" class="btn quiet danger" data-act="del-work" data-id="' + esc(x.id) + '">Remove<span class="vh"> ' + esc(x.title) + '</span></button></article>').join('')
          : emptyArt(13) + '<p>Nothing here yet. Finish a stage project and submit it.</p><a class="btn" href="#/stage/0">Open the Stage 0 project</a>') + githubBlock(), after() { reveal(); showGithub(); } };
    },

    cheats() {
      const os = D.state.settings.os;
      return { title: 'Cheat sheets', html: '<h1>Cheat sheets</h1><p class="lead">Every command from the lessons, in one place.</p>' + osTabs(os) + '<button type="button" class="btn quiet" data-act="print">Print</button>' +
        D.stages.filter(s => s.ready).map(s => '<h2>Stage ' + s.n + ': ' + esc(s.title) + '</h2>' + stageLessons(s.n).map(l => '<h3><a href="#/lesson/' + l.id + '">' + esc(l.title) + '</a></h3><table class="cheat"><thead><tr><th scope="col">To do this</th><th scope="col">Type this</th></tr></thead><tbody>' + commandsFor(l, os).map(c => '<tr><td>' + md(c.goal) + '</td><td><code>' + esc(c.cmd) + '</code></td></tr>').join('') + '</tbody></table>').join('')).join('') };
    },

    terminal() {
      return { title: 'Terminal', html: '<h1>Terminal</h1><p class="lead">A safe place to type Linux commands. This is a <strong>simulation</strong>, not a real computer. Use your practice server from Stage 1 for the real thing.</p>' + simBlock('free') + '<h2>Practice with goals</h2><ul class="links">' + Object.keys(D.missions).map(id => '<li><a href="#/lesson/' + id + '/sim">' + esc(D.lesson(id).title) + '</a><br><span class="muted">' + (D.state.awards['sim:' + id] ? 'Goals finished' : plural(D.missions[id].goals.length, 'goal') + ', +10 XP') + '</span></li>').join('') + '</ul>' };
    },

    glossary() {
      const t = D.lessons.flatMap(l => l.terms.map(x => ({ t: x[0], d: x[1], l }))).sort((a, b) => a.t.localeCompare(b.t));
      return { title: 'Glossary', html: '<h1>Glossary</h1><p class="lead">Every new word, in plain English.</p><dl class="terms">' + t.map(x => '<div><dt>' + md(x.t) + '</dt><dd>' + md(x.d) + ' <a href="#/lesson/' + x.l.id + '">Lesson<span class="vh">: ' + esc(x.l.title) + '</span></a></dd></div>').join('') + '</dl>' };
    },

    week() {
      const start = D.weekStart(D.today()), s = D.weekStats(start), w = D.state.weekly[start] || {}, weak = D.weakLessons();
      const past = Object.keys(D.state.weekly).filter(k => k !== start).sort().reverse();
      return { title: 'Weekly review', html: '<h1>Weekly review</h1><p class="lead">Week of ' + niceDate(start) + '. Ten quiet minutes to see what is working.</p><dl class="stats"><div><dt>Days studied</dt><dd>' + s.days + ' of 7</dd></div><div><dt>XP earned</dt><dd>' + s.xp + '</dd></div><div><dt>Steps done</dt><dd>' + s.steps + '</dd></div><div><dt>Cards reviewed</dt><dd>' + s.cards + '</dd></div></dl>' +
        '<section class="panel"><h2>Worth another look</h2>' + (weak.length ? '<p>Your first quiz score was below 75% in:</p><ul>' + weak.map(l => '<li><a href="#/lesson/' + l.id + '">' + esc(l.title) + '</a></li>').join('') + '</ul>' : '<p>No weak topics so far. This list uses your first score on each quiz.</p>') + '</section>' +
        '<form id="weekForm" data-week="' + start + '"><label for="wkA">What can I do now that I could not do last week?</label><textarea id="wkA" rows="3" maxlength="3000">' + esc(w.learned) + '</textarea><label for="wkB">Where did I get stuck?</label><textarea id="wkB" rows="3" maxlength="3000">' + esc(w.stuck) + '</textarea><label for="wkC">What will I focus on next week?</label><textarea id="wkC" rows="3" maxlength="3000">' + esc(w.next) + '</textarea><p class="err" role="alert"></p><button class="btn" type="submit">Save my review</button></form>' +
        (past.length ? '<h2>Earlier reviews</h2>' + past.map(k => { const x = D.state.weekly[k]; return '<details><summary>Week of ' + niceDate(k) + '</summary><p class="pre"><strong>Learned:</strong> ' + esc(x.learned || 'Nothing written') + '</p><p class="pre"><strong>Stuck:</strong> ' + esc(x.stuck || 'Nothing written') + '</p><p class="pre"><strong>Next:</strong> ' + esc(x.next || 'Nothing written') + '</p></details>'; }).join('') : '') };
    },

    badges() {
      const have = D.badges.filter(b => D.state.badges[b.id]).length;
      return { title: 'Badges', html: '<h1>Badges</h1><p class="lead">' + have + ' of ' + D.badges.length + ' earned.</p><div class="fill">' + meter(have, D.badges.length, 'Badges earned') + '</div><ul class="badges">' + D.badges.map((b, i) => { const d = D.state.badges[b.id]; return '<li class="reveal' + (d ? ' won' : '') + '" style="--i:' + i % 3 + '"><span class="medal" aria-hidden="true">' + D.art.icon(MEDAL[b.id] || 'badges') + '</span><div><strong>' + esc(b.name) + '</strong><br><span class="muted">' + esc(b.how) + '</span><br><span>' + (d ? 'Earned ' + niceDate(d) : 'Not earned yet') + '</span></div></li>'; }).join('') + '</ul>', after: reveal };
    },

    settings() {
      const s = D.state.settings, teachers = Array.from(new Set(D.lessons.flatMap(l => l.videos.map(v => v.teacher)))).sort();
      const sel = (id, label, opts, val, help) => '<label for="' + id + '">' + label + '</label><select id="' + id + '" data-set="' + id + '">' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(val) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>' + (help ? '<p class="muted">' + help + '</p>' : '');
      return { title: 'Settings', html: '<h1>Settings</h1><section class="panel"><h2>Learning</h2>' +
        sel('minutes', 'Daily study time', [[15, '15 minutes'], [30, '30 minutes'], [60, '60 minutes']], s.minutes, 'Changing this makes a new plan for today.') +
        sel('path', 'The job that I prepare for', Object.keys(D.paths).map(k => [k, D.paths[k].name]), s.path, 'Your daily plan follows the roadmap of this job. Your progress stays.') +
        sel('os', 'Your computer', [['win', OS.win], ['unix', OS.unix]], s.os, 'Using only a phone? You can read, take quizzes and review cards. The hands-on tasks need a computer.') +
        sel('theme', 'Colours', [['auto', 'Same as my device'], ['light', 'Light'], ['dark', 'Dark']], s.theme) + '</section><section class="panel"><h2>Videos</h2>' +
        sel('lang', 'Video language', [['any', 'Any language'], ['en', 'English'], ['hi', 'Hindi']], s.lang) +
        sel('teacher', 'Favourite teacher or channel', [['any', 'Any teacher']].concat(teachers.map(t => [t, t])), s.teacher, 'Lessons without a match show the other videos.') + '</section>' +
        '<form class="panel" id="ghForm" novalidate><h2>GitHub</h2><label for="ghName">My GitHub name (optional)</label><input id="ghName" maxlength="39" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(s.github) + '"><p class="muted">Your portfolio page then shows your public activity. For this, your browser sends this name to api.github.com. Nothing else is sent. Leave it empty to switch it off.</p><p class="err" role="alert"></p><button class="btn" type="submit">Save the name</button></form>' +
        '<section class="panel"><h2>Your data</h2><p>Progress and notes stay in this browser. Clearing browser data deletes them, so keep an export.</p><div class="row"><button type="button" class="btn" data-act="export">Export my progress</button><label class="btn quiet file" for="importFile">Import a file<input id="importFile" type="file" accept="application/json,.json"></label></div><p class="err" id="importErr" role="alert"></p><p class="muted">The export file contains your notes. Share it only with people you trust.</p><button type="button" class="btn quiet danger" data-act="reset">Delete all my progress</button></section>' };
    },

    undo(r) {
      return { title: 'Undo and uninstall', html: '<h1>Undo and uninstall</h1><p class="lead">Remove everything that you made or installed for this course, step by step.</p>' +
        '<section class="panel"><h2>Which way is right for you?</h2><ul class="ways"><li><strong>I am finished, everything can go.</strong> Do <a href="#/undo/save">save your work</a>, then delete the server: <a href="#/undo/vagrant-box">Vagrant</a>, <a href="#/undo/wsl">WSL</a> or <a href="#/undo/multipass">Multipass</a>. Then look at <a href="#/undo/folder">your own computer</a> and <a href="#/undo/github">the internet</a>.</li><li><strong>I need space on the disk.</strong> Start with <a href="#/undo/images">Docker images</a>, <a href="#/undo/ollama">the AI model</a> and <a href="#/undo/k3d">the cluster</a>. They are the biggest.</li><li><strong>I used a real cloud account.</strong> Go to <a href="#/undo/aws-real">AWS</a> first. It is the only part that can cost money.</li></ul></section>' +
        '<section class="panel"><h2>Three rules before you delete</h2><ol class="todo"><li><strong>Look first.</strong> Open the part and read all its steps before you run the first one.</li><li><strong>Save first.</strong> A deleted file, volume or server does not go to the bin.</li><li><strong>Delete only what you know.</strong> Did you have a program before this course? Then keep it.</li></ol></section>' +
        '<p><button type="button" class="btn quiet" data-act="print">Print all steps</button></p>' +
        D.undo.map(g => '<section class="undogroup"><h2>' + esc(g.title) + '</h2><p>' + md(g.text) + '</p>' + g.items.map(x => undoItem(x, x.id === r.arg)).join('') + '</section>').join('') +
        '<section><h2>Official pages</h2><ul class="links">' + D.undoLinks.map(x => '<li>' + ext(x[1], x[0]) + '</li>').join('') + '</ul><p class="muted">Opened and checked on ' + niceDate('2026-12-30') + '.</p></section>',
        after: () => { const el = r.arg && document.getElementById('undo-' + r.arg); if (el) setTimeout(() => { el.scrollIntoView(); $('summary', el).focus({ preventScroll: true }); }, 0); } };
    },

    search(r) {
      const q = (r.query.get('q') || '').trim(), words = q.toLowerCase().split(/\s+/).filter(Boolean);
      const hit = t => words.every(w => t.toLowerCase().includes(w));
      let html = '<h1>Search</h1>';
      if (!words.length) return { title: 'Search', html: html + '<p>Type a word in the search box, such as "server" or "path".</p>' };
      const ls = D.lessons.map(l => ({ l, score: hit(l.title) ? 2 : hit([l.title, l.goal, l.why.join(' '), l.explain.flat(3).join(' '), l.analogy, l.terms.flat().join(' '), (l.extra || []).map(x => x.title + ' ' + x.text.join(' ')).join(' '), l.errors.flat().join(' '), l.commands.map(c => c.goal + ' ' + c.cmd).join(' ')].join(' ')) ? 1 : 0 })).filter(x => x.score).sort((a, b) => b.score - a.score);
      const ts = D.lessons.flatMap(l => l.terms.filter(t => hit(t.join(' '))).map(t => ({ t, l })));
      const us = D.undo.flatMap(g => g.items).filter(x => hit('undo uninstall remove delete ' + x.title + ' ' + x.made + ' ' + x.id));
      const seen = new Set();
      const cs = D.lessons.flatMap(l => l.commands.filter(c => hit(c.goal + ' ' + c.cmd)).map(c => ({ c, l }))).filter(x => !seen.has(x.c.cmd) && seen.add(x.c.cmd));
      html += '<p class="lead">' + plural(ls.length + ts.length + cs.length + us.length, 'result') + ' for "' + esc(q) + '"</p>';
      if (!ls.length && !ts.length && !cs.length && !us.length) html += '<p>Try a shorter word, or look in the <a href="#/glossary">glossary</a>.</p>';
      if (us.length) html += '<h2>Undo and uninstall</h2><ul class="links">' + us.map(x => '<li><a href="#/undo/' + x.id + '">' + md(x.title) + '</a><br><span class="muted">' + WHERE[x.where] + '</span></li>').join('') + '</ul>';
      if (ls.length) html += '<h2>Lessons</h2><ul class="links">' + ls.map(x => '<li><a href="#/lesson/' + x.l.id + '">' + esc(x.l.title) + '</a><br><span class="muted">' + md(x.l.goal) + '</span></li>').join('') + '</ul>';
      if (ts.length) html += '<h2>Words</h2><dl class="terms">' + ts.map(x => '<div><dt>' + md(x.t[0]) + '</dt><dd>' + md(x.t[1]) + '</dd></div>').join('') + '</dl>';
      if (cs.length) html += '<h2>Commands</h2><ul class="links">' + cs.map(x => '<li><code>' + esc(x.c.cmd) + '</code><br><span class="muted">' + md(x.c.goal) + ' (' + (OS[x.c.os] || 'All computers') + '). </span><a href="#/lesson/' + x.l.id + '/commands">Open lesson<span class="vh">: ' + esc(x.l.title) + '</span></a></li>').join('') + '</ul>';
      return { title: 'Search', html };
    },

    more() { return { title: 'More', html: '<h1>More</h1><ul class="tiles">' + NAV.filter(n => !MOBILE.includes(n[0])).map((n, i) => '<li style="--i:' + i + '"><a class="tile t-' + n[0] + '" href="#/' + n[0] + '"><span class="badge">' + D.art.icon(n[0]) + '</span><span><strong>' + n[1] + '</strong><span class="muted">' + MORE[n[0]] + '</span></span></a></li>').join('') + '</ul>' }; },
    missing() { return { title: 'Page not found', html: '<h1>Page not found</h1><p>This page does not exist in this version.</p><a class="btn" href="#/today">Go to Today</a>' }; }
  };

  const career = D.career.pages({ $, $$, esc, md, niceDate, plural, toast, ask, download, reward, render, emptyArt, shuffle });
  Object.assign(views, career.views);
  const book = D.book.pages({ $, $$, esc, md, niceDate, plural, stageLessons, commandsFor, ext, pager, sideStage, icon: D.art.icon, para: list => list.map(p => (Array.isArray(p) ? '<ul>' + p.map(x => '<li>' + md(x) + '</li>').join('') + '</ul>' : '<p>' + md(p) + '</p>')).join('') });
  Object.assign(views, book.views);

  /* ---------- buttons and forms ---------- */
  const acts = {
    skip(b, e) { e.preventDefault(); $('#main').focus(); },
    theme() { D.state.settings.theme = applyTheme() ? 'light' : 'dark'; D.save(); applyTheme(); if (route().name === 'settings') render(); },
    jump(b) { jumpTo(b.dataset.to); },
    demo(b) { playDemo(b); },
    'sim-reset'(b) { const box = b.closest('.sim'), id = box.dataset.sim; delete sims[id]; box.outerHTML = simBlock(id); $('#simIn').focus(); },
    'ed-save'(b) { closeEditor(b.closest('.sim'), true); },
    'ed-close'(b) { closeEditor(b.closest('.sim'), false); },
    'save-file'(b) { const f = D.lesson(b.dataset.id).task.files[Number(b.dataset.n)]; download(f[0], f[1], 'application/octet-stream'); toast(f[0] + ' was saved to your downloads.'); },
    copy(b) {
      const done = ok => { b.textContent = ok ? 'Copied' : 'Select and copy'; setTimeout(() => { b.textContent = 'Copy'; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(b.dataset.text).then(() => done(true), () => done(false)); else done(false);
    },
    os(b) {
      D.state.settings.os = b.dataset.os; D.save();
      const r = route(), box = $('#cmds');
      if (box) { box.innerHTML = commandList(D.lesson(r.arg)); $('[data-os=' + b.dataset.os + ']', box).focus(); } else { render(); }
    },
    read(b) { const g = D.completeStep(b.dataset.id, 'read'); $('#readBox').innerHTML = '<span class="good-text">Lesson read. Its flashcards are unlocked.</span>'; reward(g, 'Lesson read.'); refreshSteps(b.dataset.id); },
    task(b) {
      const l = D.lesson(b.dataset.id);
      if (!$$('[data-check]').every(c => c.checked)) { $('#taskBox .err').textContent = 'Tick every item in "Check your work" first.'; return; }
      const g = D.completeStep(l.id, 'task'); $('#taskBox').outerHTML = taskBlock(l); reward(g, 'Task done.'); refreshSteps(l.id);
    },
    hint(b) { const h = $('.hint', b.form || b.closest('form')); h.hidden = false; },
    reveal(b) { const l = D.lesson(b.dataset.id); D.record(l.id).fixHelp = true; const g = D.completeStep(l.id, 'fix', 10); $('#fixBox').outerHTML = fixBlock(l); reward(g, 'Read why the answer works.'); refreshSteps(l.id); },
    retry(b) {
      const key = b.closest('form').dataset.quiz, [kind, id] = key.split(':');
      const y = scrollY;
      if (kind === 'lesson') { $('#quizBox').innerHTML = quizForm(key, D.lesson(id).quiz, 75, 'Check my answers'); scrollTo(0, y); $('#quizBox input').focus(); } else render();
    },
    flip(b) {
      const f = $('.flash'), turn = 'perspective(1100px) rotateY(';
      leave(f, [{ transform: turn + '0deg)' }, { transform: turn + '90deg)' }], 170, () => {
        delete f.dataset.busy;
        $('.back', f).hidden = false; $('.grades', f).hidden = false; b.hidden = true; $('[data-g=good]', f).focus();
        if (!calm() && f.animate) { f.getAnimations().forEach(a => a.cancel()); f.animate([{ transform: turn + '-90deg)' }, { transform: turn + '0deg)' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
      });
    },
    grade(b) {
      const f = $('.flash'), g = b.dataset.g, way = { again: '-60%, 40px) rotate(-14deg)', good: '60%, 0) rotate(12deg)', easy: '10%, -70%) rotate(5deg)' }[g];
      leave(f, [{ transform: 'none', opacity: 1 }, { transform: 'translate(' + way, opacity: 0 }], 280, () => {
        const c = D.gradeCard(f.dataset.card, g);
        render();
        reward(g === 'again' ? 0 : 1, g === 'again' ? 'You will see it again today.' : 'Next review: ' + niceDate(c.due) + '.');
      });
    },
    'gh-again'(b) { b.disabled = true; showGithub(true).then(() => { b.disabled = false; toast('GitHub was asked again.'); }); },
    'more-plan'() { D.extendPlan(15); render(); },
    print() { window.print(); },
    export() { download('chaiops-progress-' + D.today() + '.json', D.exportText(), 'application/json'); toast('Export file created. Check your downloads.'); },
    reset() { ask('Delete all progress?', 'This removes your XP, notes, reviews, resume and portfolio from this browser. It cannot be undone. Export first if you may want them back.', 'Delete everything', () => { D.reset(); applyTheme(); render(); toast('All progress was deleted.'); }); },
    'del-work'(b) { ask('Remove this work?', 'It will be removed from your portfolio. Your XP stays.', 'Remove', () => leave(b.closest('.work'), [{ transform: 'none', opacity: 1 }, { transform: 'translateY(20px) scale(.92)', opacity: 0 }], 260, () => { const s = D.state.submissions; s.splice(s.findIndex(x => x.id === b.dataset.id), 1); D.save(); render(); toast('Work removed.'); })); },
    'portfolio-md'() {
      const lines = ['# My DevOps learning projects', '', 'These are learning projects built with ChaiOps. ChaiCart is a fictional shop. This is not job experience.', ''];
      D.state.submissions.forEach(x => { lines.push('## ' + x.title, '', 'Stage ' + x.stage + ': ' + D.stages[x.stage].title + ', submitted ' + x.date, '', x.summary, ''); if (x.learned) lines.push('**What I learned:** ' + x.learned, ''); if (x.url) lines.push('Link: ' + x.url, ''); });
      download('chaiops-portfolio.md', lines.join('\n'), 'text/markdown');
      toast('Portfolio file created. Check your downloads.');
    }
  };
  Object.assign(acts, career.acts);
  acts['set-path'] = b => { const k = b.dataset.path, y = scrollY; if (!D.paths[k] || D.state.settings.path === k) return; D.state.settings.path = k; D.plan(true); D.save(); render(); scrollTo(0, y); const e = $('.path'); if (e) { e.tabIndex = -1; e.focus({ preventScroll: true }); } toast('Your goal is ' + D.paths[k].name + ' now. The plan for today is new.'); };
  function jumpTo(id) { const el = document.getElementById(id); if (el) { el.scrollIntoView(); el.focus({ preventScroll: true }); } }

  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && acts[b.dataset.act]) acts[b.dataset.act](b, e); });

  document.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target;
    if (f.id === 'searchForm') { location.hash = '#/search?q=' + encodeURIComponent($('#q').value.trim()); return; }
    if (f.dataset.simform !== undefined) { const i = $('#simIn'), v = i.value; i.value = ''; fitInput(i); runSim(f.closest('.sim'), v); return; }
    if (f.dataset.quiz) return gradeQuiz(f);
    if (career.submit(f)) return;
    if (f.dataset.fix) {
      const l = D.lesson(f.dataset.fix), x = l.fix, err = $('.err', f);
      let ok;
      if (x.pick) { const c = $('input[name=fix]:checked', f); if (!c) { err.textContent = 'Choose an answer first.'; return; } ok = c.value === '0'; }
      else { const v = $('#fixInput').value.trim().replace(/[“”]/g, '"').replace(/[‘’]/g, "'"); if (!v) { err.textContent = 'Type your fix first.'; return; } ok = x.accept.some(re => re.test(v)); }
      if (!ok) { err.textContent = 'Not fixed yet. Read the error again, or open the hint.'; return; }
      const g = D.completeStep(l.id, 'fix'); $('#fixBox').outerHTML = fixBlock(l); reward(g, 'Fixed.'); refreshSteps(l.id); return;
    }
    if (f.id === 'workForm') {
      const err = $('.err', f), title = $('#wTitle').value.trim(), sum = $('#wSum').value.trim(), url = $('#wUrl').value.trim();
      if (!title) { err.textContent = 'Add a title.'; $('#wTitle').focus(); return; }
      if (sum.length < 40) { err.textContent = 'Describe what you made in at least 40 characters.'; $('#wSum').focus(); return; }
      if (url && !D.safeUrl(url)) { err.textContent = 'The link must be a full address that starts with https://.'; $('#wUrl').focus(); return; }
      const r = D.submitWork({ stage: Number(f.dataset.stage), title, summary: sum, learned: $('#wLearn').value.trim(), url });
      location.hash = '#/portfolio'; reward(r.gained, 'Added to your portfolio.'); return;
    }
    if (f.id === 'ghForm') {
      const v = $('#ghName').value.trim().replace(/^@/, ''), err = $('.err', f);
      if (v && !D.github.valid(v)) { err.textContent = 'Type only the name, such as the last part of github.com/your-name.'; $('#ghName').focus(); return; }
      err.textContent = ''; $('#ghName').value = v; D.state.settings.github = v; D.save(); toast(v ? 'GitHub name saved. Open Portfolio to see your activity.' : 'GitHub activity is off.'); return;
    }
    if (f.id === 'weekForm') {
      const w = { learned: $('#wkA').value.trim(), stuck: $('#wkB').value.trim(), next: $('#wkC').value.trim(), saved: D.today() };
      if (!w.learned && !w.stuck && !w.next) { $('.err', f).textContent = 'Write at least one answer.'; return; }
      $('.err', f).textContent = '';
      D.state.weekly[f.dataset.week] = w; const g = D.award('week:' + f.dataset.week, 20); D.save(); reward(g, 'Review saved.');
    }
  });

  // Up and down arrows bring back earlier commands in the simulator.
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (t.id === 'simEd' && e.key === 'Enter' && !e.isComposing && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) { // keep the indent of the line above, and add one after a colon
      const row = t.value.slice(0, t.selectionStart).split('\n').pop(), step = /\.py$/.test(openSim(t.closest('.sim').dataset.sim).ed.name) && /:\s*$/.test(row) ? '    ' : '', pad = row.match(/^[ \t]*/)[0] + step;
      if (pad) { e.preventDefault(); t.setRangeText('\n' + pad, t.selectionStart, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); }
      return;
    }
    if (t.id !== 'simIn') return;
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); t.form.requestSubmit(); return; }
    if ((e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || (t.value.includes('\n') && t.value !== openSim(t.closest('.sim').dataset.sim).shown)) return;
    const x = openSim(t.closest('.sim').dataset.sim);
    e.preventDefault();
    x.at = Math.max(0, Math.min(x.back.length, x.at + (e.key === 'ArrowUp' ? -1 : 1)));
    t.value = x.shown = x.back[x.at] || ''; fitInput(t);
  });

  let noteTimer;
  document.addEventListener('input', e => {
    if (e.target.id === 'simIn') { fitInput(e.target); return; }
    if (e.target.id === 'simEd') { openSim(e.target.closest('.sim').dataset.sim).ed.text = e.target.value; return; }
    if (career.input(e.target) || book.input(e.target)) return;
    const n = e.target.dataset.notes;
    if (!n) return;
    D.record(n).notes = e.target.value;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { D.save(); const s = $('#noteState'); if (s) s.textContent = D.saveFailed ? 'Not saved. Storage is blocked or full.' : 'Saved.'; }, 400);
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (career.change(t) || book.change(t)) return;
    if (t.dataset.check !== undefined) { const r = route(); D.record(r.arg).checks[Number(t.dataset.check)] = t.checked; D.save(); return; }
    if (t.dataset.set) {
      const k = t.dataset.set;
      D.state.settings[k] = k === 'minutes' ? Number(t.value) : t.value;
      if (k === 'minutes' || k === 'path') D.plan(true);
      D.save(); if (k === 'theme') applyTheme(); toast('Setting saved.'); return;
    }
    if (t.id === 'importFile' && t.files[0]) {
      const file = t.files[0], err = $('#importErr');
      err.textContent = '';
      if (file.size > 5e6) { err.textContent = 'This file is too large to be a ChaiOps export.'; t.value = ''; return; }
      file.text().then(txt => {
        const r = D.importText(txt); t.value = '';
        if (!r.ok) { err.textContent = r.why; return; }
        ask('Replace your progress?', 'The imported file replaces everything saved in this browser.', 'Replace', () => { r.apply(); D.loadProblem = false; applyTheme(); render(); toast('Progress imported.'); });
      });
    }
  });
  addEventListener('pagehide', () => D.save());
  addEventListener('resize', drawRoad);
  addEventListener('scroll', moveTrip, { passive: true });
  // Another tab changed the progress: load it, so this tab does not overwrite it.
  addEventListener('storage', e => { if (e.key === D.KEY) { D.load(); applyTheme(); render(); } });
  addEventListener('hashchange', () => { if (location.hash === '#main') return; render(); afterRoute(); });
  function afterRoute() {
    const p = location.hash.split('?')[0].split('/');
    if (p[1] === 'lesson' && p[3]) jumpTo('s-' + p[3]);
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

  $('#mark').innerHTML = D.art.logo;
  D.load(); applyTheme(); render(); afterRoute();
})();
