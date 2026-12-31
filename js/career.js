/* ChaiOps: resume builder and mock interviews (Stage 13).
   Everything stays in this browser. The resume shows skills only after their checkpoint is passed,
   and it always calls the learner's projects "learning projects". app.js gives this file its small helpers. */
(function () {
  'use strict';
  const DQ = window.DQ;

  /* Skills that a passed checkpoint allows. */
  const SKILLS = [
    ['How servers and web pages work'], ['Linux (Ubuntu)', 'SSH', 'systemd', 'cron'], ['Nginx', 'Apache', 'DNS and HTTPS', 'PostgreSQL basics', 'Redis basics'], ['Git', 'GitHub pull requests'], ['Bash scripts', 'Python basics', 'YAML and JSON'],
    ['Docker', 'Docker Compose'], ['GitHub Actions', 'Jenkins basics'], ['AWS basics (IAM, EC2, S3, VPC, RDS)'], ['Terraform', 'Ansible'], ['Kubernetes', 'Helm', 'Argo CD'],
    ['Prometheus', 'Grafana', 'Loki', 'OpenTelemetry basics'], ['Secret scanning (Gitleaks)', 'Image scanning (Trivy)', 'OpenBao / Vault basics'], ['Local AI models (Ollama)', 'Testing AI answers'], ['Tickets and on-call notes'], ['Go basics'], ['MLOps basics (DVC, MLflow)', 'FastAPI']
  ];

  /* Questions about you and about daily work. The answer is a list of points, because only you can give the real one. */
  const PERSON = [
    ['Tell me about yourself.', ['Not longer than one minute.', 'Who are you now, what have you learned, why this job?', 'One project that fits this job.', 'No list of your whole life.']],
    ['Why DevOps?', ['A true reason from your own life.', 'One small story: something that you repaired or automated.', 'Not: "because of the money".']],
    ['You have no job experience in DevOps. Why should we take you?', ['Say it honestly: "Right, not in a job yet."', 'Then proof: your project, with a link.', 'How you learn, with an example.', 'What you did in other jobs that helps here: guests, shifts, responsibility.']],
    ['Tell me about a mistake that you made.', ['A real one, not "I work too much".', 'What happened, what did you do, what is different now?', 'Do not blame others.']],
    ['Tell me about a hard problem in your project.', ['Situation, task, action, result.', 'How did you find the cause? Which commands?', 'What would you do differently?']],
    ['You do not agree with a colleague in a review. What do you do?', ['First ask and understand.', 'Talk about the code, not about the person.', 'Facts: a test, a document, a small trial.', 'If the team decides differently, you go with it.']],
    ['You have three urgent tickets. How do you decide?', ['Who is hit, and how badly?', 'Is there a workaround?', 'Say openly what has to wait.', 'Ask the lead if you are not sure.']],
    ['Where do you want to be in three years?', ['A direction, not a title.', 'What do you want to be able to do?', 'It should fit this company.']],
    ['Which questions do you have for us?', ['Always have two or three.', '"What does the first month look like?"', '"How do you handle incidents and on-call?"', '"Who would help me to learn?"']],
    ['The website is down. What do you do?', ['Look first: what do guests see, since when, what was changed last?', 'Go through the way of a request: DNS, load balancer, web server, app, database.', 'Bring it back first (for example a rollback), find the cause later.', 'Keep people informed, and write notes with the time.']],
    ['A server is very slow. Where do you look?', ['CPU, memory, disk, network: `top`, `free -h`, `df -h`, `iostat`.', 'What changed? New version, more guests, a backup job?', 'Logs and dashboards.', 'Change one thing at a time.']],
    ['How would you deploy a new version without a break?', ['Rolling update, blue-green or canary, in simple words.', 'Health checks decide whether it goes on.', 'A quick way back.', 'Database changes that fit both versions.']],
    ['You deleted something important in production. What now?', ['Say it at once.', 'Stop, do not make it worse.', 'Bring it back from a backup or by a rollback, together with somebody.', 'Later: a review without blame, and a protection so that it cannot happen again.']],
    ['Did you use AI for your project?', ['Say the truth.', 'Which part, and how did you check it?', 'Be able to explain each line.']],
    ['What salary do you expect?', ['Look up normal numbers for your city before the interview.', 'Say a range, not one number.', 'It is fine to ask what they planned for the job.']]
  ];

  /* The same for the second career path, MLOps. */
  const PERSON_ML = [
    ['Why MLOps, and not only DevOps?', ['A true reason: what do you like about models and data?', 'What stays the same: Git, pipelines, containers, monitoring.', 'What is new: data and models change too, not only code.']],
    ['You are not a data scientist. How do you work with one?', ['They look for a good model. You make sure that it can be repeated, tested, delivered and watched.', 'Ask early: which data, which packages, which number says "good enough"?', 'Agree on who decides when a model goes live.']],
    ['Tell me about your forecast project.', ['Say first that it is a learning project with invented data.', 'The way in five steps: data, training, test, service, watching.', 'One number, compared with a simple guess.', 'One thing that went wrong, and what you changed.']],
    ['The service is up, but the answers got worse. What do you do?', ['No error in the log does not mean that all is well.', 'Compare the new data with the training data: drift, holes, another unit?', 'Which model version runs, and since when?', 'Go back to the last good version, or train again and compare before the change.']],
    ['A new model is better in the test. Do you put it live at once?', ['Better by how much, and on which days?', 'Same test data for both models.', 'First a small part of the traffic, or side by side.', 'A quick way back, and a person who says yes.']],
    ['How do you keep the costs of machine learning low?', ['Stop what nobody uses: endpoints and notebooks cost money each hour.', 'Predict once a night, if nobody has to wait for the answer.', 'A budget alarm first. A graphics card only when it is needed.']]
  ];

  // The personal questions for the chosen career.
  const person = () => (DQ.goal() === 'mlops' ? PERSON.filter(x => x[0] !== 'Why DevOps?').map(x => [x[0].replace('in DevOps', 'in MLOps'), x[1]]).concat(PERSON_ML) : PERSON);

  const HINTS = { job: { role: 'Job title', place: 'Company and city', time: 'From, to', text: 'What did you do there? One line each.' }, school: { role: 'Course or degree', place: 'School or provider', time: 'Year', text: 'Anything important? (optional)' } };
  const blankCv = () => ({ name: '', title: 'Junior DevOps Engineer', place: '', email: '', phone: '', link1: '', link2: '', about: '', skills: [], more: '', works: [], jobs: [], schools: [], certs: '', langs: '' });

  function cleanCv(raw) {
    const b = blankCv(); if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return b;
    const t = (x, n) => (typeof x === 'string' ? x.slice(0, n) : ''), list = (x, n) => (Array.isArray(x) ? x : []).slice(0, n), row = x => ({ role: t(x && x.role, 120), place: t(x && x.place, 120), time: t(x && x.time, 60), text: t(x && x.text, 1500) });
    ['name', 'place', 'email', 'phone', 'link1', 'link2'].forEach(k => { b[k] = t(raw[k], 200); }); b.title = typeof raw.title === 'string' ? t(raw.title, 120) : b.title; b.about = t(raw.about, 900); b.more = t(raw.more, 600); b.certs = t(raw.certs, 1000); b.langs = t(raw.langs, 300);
    b.skills = list(raw.skills, 80).filter(x => typeof x === 'string').map(x => x.slice(0, 60)); b.works = list(raw.works, 40).filter(x => typeof x === 'string').map(x => x.slice(0, 80)); b.jobs = list(raw.jobs, 8).map(row); b.schools = list(raw.schools, 8).map(row); return b;
  }
  function cleanMock(raw) {
    return (Array.isArray(raw) ? raw : []).filter(x => x && typeof x === 'object' && /^\d{4}-\d\d-\d\d$/.test(x.date)).slice(-100).map(x => { const n = (v, hi) => (Number.isFinite(v) ? Math.max(0, Math.min(hi, Math.round(v))) : 0), total = n(x.total, 20); return { date: x.date, topic: String(x.topic || '').slice(0, 60), total, good: n(x.good, total), part: n(x.part, total), weak: (Array.isArray(x.weak) ? x.weak : []).filter(w => typeof w === 'string' && /^\d{1,2}-\d{1,2}$/.test(w)).slice(0, 20) }; });
  }

  const passed = n => !!(DQ.state.checkpoints[n] || {}).passed;
  const allowed = () => SKILLS.flatMap((l, n) => (passed(n) ? l : []));
  const lines = t => String(t || '').split('\n').map(x => x.replace(/^[-*•]\s*/, '').trim()).filter(Boolean);
  const chai = /chai\s*-?\s*(cart|ops)|devops\s*quest/i;

  /* What is still missing? [ok, text] */
  function checks(cv) {
    const works = DQ.state.submissions.filter(w => cv.works.includes(w.id)), words = (cv.about.match(/\S+/g) || []).length, bad = cv.jobs.some(j => chai.test(j.role + ' ' + j.place));
    return [
      [!bad, bad ? 'ChaiCart is a made-up shop. It is not a job. Take it out of "Jobs". Your projects belong under "Learning projects".' : 'No learning project is shown as a job.'],
      [!!cv.name.trim(), 'Your name is there.'], [/^\S+@\S+\.\S+$/.test(cv.email.trim()), 'A working email address is there.'],
      [words >= 15 && words <= 70, 'The text about you has 15 to 70 words (now ' + words + ').'],
      [cv.skills.length >= 5, 'At least 5 skills that you can explain (now ' + cv.skills.length + ').'],
      [works.length > 0, 'At least one learning project is chosen.'], [works.some(w => w.url), 'At least one project has a link.'],
      [!!DQ.safeUrl(cv.link1) || !!DQ.safeUrl(cv.link2), 'There is a full link to your GitHub or LinkedIn page, with https://.'],
      [!/\b(expert|guru|ninja|rockstar)\b/i.test([cv.title, cv.about].join(' ')), 'No big words such as "expert" or "guru".']
    ];
  }
  const ready = () => { const l = checks(cleanCv(DQ.state.resume)); return l.every(x => x[0]); };

  function toMd(cv) {
    const o = ['# ' + (cv.name || 'Your name'), '', '**' + cv.title + '**', '', [cv.place, cv.email, cv.phone, DQ.safeUrl(cv.link1), DQ.safeUrl(cv.link2)].filter(Boolean).join(' | '), ''], sec = (t, l) => { if (l.length) o.push('## ' + t, '', ...l, ''); }, rows = l => l.filter(j => j.role || j.place).flatMap(j => ['**' + j.role + '**' + (j.place ? ', ' + j.place : '') + (j.time ? ' (' + j.time + ')' : ''), ...lines(j.text).map(x => '- ' + x), '']);
    if (cv.about.trim()) sec('About me', [cv.about.trim()]); sec('Skills', cv.skills.length || cv.more.trim() ? [cv.skills.concat(lines(cv.more.replace(/,/g, '\n'))).join(', ')] : []);
    sec('Learning projects (not job experience)', DQ.state.submissions.filter(w => cv.works.includes(w.id)).flatMap(w => ['**' + w.title + '** (learning project, ' + w.date.slice(0, 4) + ')', ...lines(w.summary).map(x => '- ' + x), ...(w.url ? ['- ' + w.url] : []), '']));
    sec('Jobs', rows(cv.jobs)); sec('Education', rows(cv.schools)); sec('Certificates', lines(cv.certs).map(x => '- ' + x)); sec('Languages', cv.langs.trim() ? [cv.langs.trim()] : []); return o.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  /* ---------- pages ---------- */
  function pages(h) {
    const { $, $$, esc, md, niceDate, plural, toast, ask, download, reward, render, emptyArt, shuffle } = h, S = () => DQ.state;
    let talk = null, clock = null;
    const cv = () => S().resume, area = (k, label, rows, max, help) => '<label for="cv-' + k + '">' + label + '</label><textarea id="cv-' + k + '" data-cv="' + k + '" rows="' + rows + '" maxlength="' + max + '">' + esc(cv()[k]) + '</textarea>' + (help ? '<p class="muted">' + help + '</p>' : ''), box = (k, label, more, help) => '<label for="cv-' + k + '">' + label + '</label><input id="cv-' + k + '" data-cv="' + k + '" value="' + esc(cv()[k]) + '" maxlength="200" ' + (more || '') + '>' + (help ? '<p class="muted">' + help + '</p>' : '');
    const rows = (kind, word) => { const l = cv()[kind], T = HINTS[kind === 'jobs' ? 'job' : 'school']; return l.map((j, i) => '<fieldset class="cvrow"><legend>' + word + ' ' + (i + 1) + '</legend>' + ['role', 'place', 'time'].map(k => '<label for="cv-' + kind + i + k + '">' + T[k] + '</label><input id="cv-' + kind + i + k + '" data-cv="' + kind + '.' + i + '.' + k + '" maxlength="120" value="' + esc(j[k]) + '">').join('') + '<label for="cv-' + kind + i + 'text">' + T.text + '</label><textarea id="cv-' + kind + i + 'text" data-cv="' + kind + '.' + i + '.text" rows="3" maxlength="1500">' + esc(j.text) + '</textarea><button type="button" class="btn quiet danger" data-act="cv-del" data-kind="' + kind + '" data-n="' + i + '">Remove<span class="vh"> ' + word + ' ' + (i + 1) + '</span></button></fieldset>').join('') + (l.length < 8 ? '<button type="button" class="btn quiet" data-act="cv-add" data-kind="' + kind + '">Add ' + (kind === 'jobs' ? 'a job' : 'a school or course') + '</button>' : ''); };

    function sheet() {
      const c = cv(), link = u => { const x = DQ.safeUrl(u); return x ? '<a href="' + esc(x) + '" target="_blank" rel="noopener noreferrer">' + esc(x.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')) + '</a>' : ''; }, list = t => (lines(t).length ? '<ul>' + lines(t).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : ''), sec = (t, b) => (b ? '<h3>' + t + '</h3>' + b : ''), row = l => l.filter(j => j.role || j.place).map(j => '<p><strong>' + esc(j.role) + '</strong>' + (j.place ? ', ' + esc(j.place) : '') + (j.time ? ' <span class="muted">(' + esc(j.time) + ')</span>' : '') + '</p>' + list(j.text)).join('');
      return '<h2>' + (esc(c.name) || 'Your name') + '</h2><p class="cvtitle">' + esc(c.title) + '</p><p class="muted">' + [esc(c.place), esc(c.email), esc(c.phone), link(c.link1), link(c.link2)].filter(Boolean).join(' &middot; ') + '</p>' +
        sec('About me', c.about.trim() ? '<p class="pre">' + esc(c.about.trim()) + '</p>' : '') + sec('Skills', c.skills.length || c.more.trim() ? '<p>' + esc(c.skills.concat(lines(c.more.replace(/,/g, '\n'))).join(', ')) + '</p>' : '') +
        sec('Learning projects <span class="muted">(not job experience)</span>', S().submissions.filter(w => c.works.includes(w.id)).map(w => '<p><strong>' + esc(w.title) + '</strong> <span class="muted">(learning project, ' + w.date.slice(0, 4) + ')</span></p>' + list(w.summary) + (w.url ? '<p>' + link(w.url) + '</p>' : '')).join('')) +
        sec('Jobs', row(c.jobs)) + sec('Education', row(c.schools)) + sec('Certificates', list(c.certs)) + sec('Languages', c.langs.trim() ? '<p>' + esc(c.langs) + '</p>' : '');
    }
    const checkList = () => '<ul class="cvchecks">' + checks(cv()).map(x => '<li class="' + (x[0] ? 'ok' : 'open') + '"><strong>' + (x[0] ? 'Done' : 'Open') + ':</strong> ' + esc(x[1]) + '</li>').join('') + '</ul>';
    function refresh() { const a = $('#cvSheet'), b = $('#cvChecks'); if (a) a.innerHTML = sheet(); if (b) b.innerHTML = checkList(); }
    let timer; const keep = () => { clearTimeout(timer); timer = setTimeout(() => { DQ.save(); const s = $('#cvState'); if (s) s.textContent = DQ.saveFailed ? 'Not saved. Storage is blocked or full.' : 'Saved in this browser.'; if (ready()) reward(DQ.award('resume', 50), 'Your resume passes all checks.'); }, 500); };

    /* ---------- mock interview ---------- */
    const topics = () => [['read', 'Lessons that I have read'], ['mix', 'Mixed: technical and about me'], ['ml', 'MLOps job: technical and about me'], ['me', 'About me and daily work']].concat(DQ.stages.filter(s => s.ready && DQ.lessons.some(l => l.stage === s.n)).map(s => ['s' + s.n, 'Stage ' + s.n + ': ' + s.title]));
    function pool(t) { const tech = DQ.lessons.flatMap(l => l.interview.map(x => ({ q: x[0], a: x[1], id: l.id, title: l.title }))), me = person().map(x => ({ q: x[0], a: x[1] })), read = tech.filter(x => DQ.stepDone(x.id, 'read')); return t === 'me' ? me : t === 'ml' ? tech.filter(x => x.id.startsWith('15-')) : t === 'read' ? read : t === 'mix' ? (read.length ? read : tech.filter(x => x.id[0] === '0')) : tech.filter(x => x.id.startsWith(t.slice(1) + '-')); }
    function choose(t, n) { const weak = new Set(S().mock.slice(-5).flatMap(m => m.weak)), l = shuffle(pool(t)).sort((a, b) => (weak.has(b.id) ? 1 : 0) - (weak.has(a.id) ? 1 : 0)); if (t !== 'mix' && t !== 'ml') return shuffle(l.slice(0, n)); const k = Math.max(1, Math.round(n * .4)); return [{ q: PERSON[0][0], a: PERSON[0][1] }].concat(shuffle(l.slice(0, n - k)), shuffle(t === 'ml' ? PERSON_ML : person().slice(1)).slice(0, k - 1).map(x => ({ q: x[0], a: x[1] }))); }
    const time = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    function tick() { clearInterval(clock); clock = setInterval(() => { const e = $('#ivClock'); if (!e || !talk || talk.open) { clearInterval(clock); return; } const s = Math.round((Date.now() - talk.t0) / 1000); e.textContent = time(s) + (s > 120 ? ' (time to come to the end)' : ''); }, 1000); }
    function question() {
      const x = talk.list[talk.at]; return '<h1>Mock interview</h1><p class="muted">Question ' + (talk.at + 1) + ' of ' + talk.list.length + '</p><section class="panel iv"><h2 id="ivQ" tabindex="-1">' + md(x.q) + '</h2><p>Say your answer <strong>aloud</strong>, as in a real interview. One to two minutes are enough.</p><p>Your time: <strong id="ivClock" aria-live="off">0:00</strong></p><label for="ivNotes">Key words (optional, not saved)</label><textarea id="ivNotes" rows="3" maxlength="2000"></textarea><button type="button" class="btn" data-act="iv-show">Show a good answer</button><div id="ivAnswer" hidden></div></section><button type="button" class="btn quiet" data-act="iv-stop">Stop the interview</button>';
    }
    function result() {
      const r = talk.done, weak = r.filter(x => x.mark !== 'good'); return '<h1>Mock interview</h1><section class="panel"><h2>Finished</h2><p>' + r.filter(x => x.mark === 'good').length + ' good, ' + r.filter(x => x.mark === 'part').length + ' partly, ' + r.filter(x => x.mark === 'not').length + ' not yet.</p>' + (weak.length ? '<h3>Practise these again</h3><ul class="links">' + weak.map(x => '<li>' + md(x.q) + (x.id ? '<br><a href="#/lesson/' + x.id + '">' + esc(x.title) + '</a>' : '') + '</li>').join('') + '</ul>' : '<p>Every answer was good. Try a harder topic.</p>') + '<div class="row"><button type="button" class="btn" data-act="iv-again">New interview</button><a class="btn quiet" href="#/resume">Open my resume</a></div></section>';
    }

    return {
      views: {
        resume() {
          const c = cv(), ok = allowed(), W = S().submissions, open = DQ.stages.filter(s => s.ready && !passed(s.n));
          return { title: 'Resume', html: '<h1>Resume builder</h1><p class="lead">Honest, short, and one page long. Fill in the form. The sheet below changes at once.</p><p class="note">All of this stays in <strong>this browser</strong>. It is also in your export file from Settings, so share that file only with people you trust.</p><p class="muted" id="cvState" role="status"></p>' +
            '<form id="cvForm" novalidate><section class="panel"><h2>You</h2>' + box('name', 'Name', 'autocomplete="name"') + box('title', 'The job that you want', '', (DQ.goal() === 'mlops' && /devops/i.test(c.title) ? '<strong>Your goal is MLOps.</strong> For these jobs, write for example "Junior MLOps Engineer" here. ' : '') + 'You prepare for two jobs? Print one resume for DevOps and one for MLOps. Change the job, the text about you, the skills and the projects each time.') + box('place', 'City and country', '', 'No street, no birthday, no photo needed. In many countries, companies do not want them.') + box('email', 'Email', 'type="email" autocomplete="email"') + box('phone', 'Phone (optional)', 'type="tel" autocomplete="tel"') + box('link1', 'GitHub link', 'type="url" placeholder="https://github.com/your-name"') + box('link2', 'LinkedIn or web page (optional)', 'type="url"') + '</section>' +
            '<section class="panel"><h2>About you</h2>' + area('about', 'Three sentences: who are you, what can you do, what do you want?', 4, 900, 'Example: "I worked for four years in a call centre and now change to DevOps. In my learning project I took a small shop from one web page to a Kubernetes cluster with monitoring. I look for a junior job where I can work with Linux and pipelines." For an MLOps job, take the forecast project: "In a learning project I trained a small sales model, tested it in a pipeline, ran it on Kubernetes and watched it for drift."') + '</section>' +
            '<section class="panel"><h2>Skills</h2><p>You see a skill here after you have passed the checkpoint of its stage.</p>' + (ok.length ? '<div class="cvskills">' + ok.map((x, i) => '<label class="opt"><input type="checkbox" data-cvskill="' + esc(x) + '"' + (c.skills.includes(x) ? ' checked' : '') + '> <span>' + esc(x) + '</span></label>').join('') + '</div>' : '<p><strong>No checkpoint is passed yet.</strong></p>') + (open.length ? '<p class="muted">Next checkpoint: <a href="#/checkpoint/' + open[0].n + '">Stage ' + open[0].n + ', ' + esc(open[0].title) + '</a>.</p>' : '') + area('more', 'Other things that you really can (one per line)', 3, 600, 'For example from another job: customer service, Excel, driving licence.') + '</section>' +
            '<section class="panel"><h2>Learning projects</h2><p>They come from your <a href="#/portfolio">portfolio</a>, and are always called learning projects.</p>' + (W.length ? W.map(w => '<label class="opt"><input type="checkbox" data-cvwork="' + esc(w.id) + '"' + (c.works.includes(w.id) ? ' checked' : '') + '> <span>' + esc(w.title) + '<br><span class="muted">Stage ' + w.stage + '</span></span></label>').join('') + '<p class="muted">Three good ones are better than ten.</p>' : '<p>Nothing is submitted yet.</p>') + '</section>' +
            '<section class="panel"><h2>Jobs</h2><p>Only real, paid or voluntary work. Jobs outside of IT count too.</p>' + rows('jobs', 'Job') + '</section><section class="panel"><h2>Education</h2>' + rows('schools', 'School') + '</section><section class="panel"><h2>Certificates and languages</h2>' + area('certs', 'Certificates that you really have (one per line, with the year)', 3, 1000) + box('langs', 'Languages', 'placeholder="Hindi (first language), English (good)"') + '</section></form>' +
            '<section class="panel"><h2>Check before you send it</h2><div id="cvChecks">' + checkList() + '</div></section><article class="panel resume" id="cvSheet" aria-label="Your resume">' + sheet() + '</article><div class="row"><button type="button" class="btn" data-act="cv-print">Print or save as PDF</button><button type="button" class="btn quiet" data-act="cv-md">Download as text (Markdown)</button><button type="button" class="btn quiet danger" data-act="cv-clear">Empty the form</button></div><p class="muted">For a PDF, choose "Save as PDF" in the print window.</p>' };
        },
        interview() {
          if (talk && talk.at < talk.list.length) return { title: 'Mock interview', html: question(), after() { talk.t0 = Date.now(); talk.open = false; tick(); } }; if (talk) return { title: 'Mock interview', html: result() };
          const m = S().mock.slice().reverse(), any = pool('read').length;
          return { title: 'Mock interview', html: '<h1>Mock interview</h1><p class="lead">Practise with the questions from the lessons. You say the answer aloud, compare it with a good one, and give yourself an honest mark.</p><form id="ivForm" class="panel"><label for="ivTopic">Topic</label><select id="ivTopic">' + topics().map(t => '<option value="' + t[0] + '"' + (t[0] === (any ? 'mix' : 'me') ? ' selected' : '') + (t[0] === 'read' && !any ? ' disabled' : '') + '>' + esc(t[1]) + '</option>').join('') + '</select><label for="ivCount">How many questions?</label><select id="ivCount"><option value="5">5 (about 10 minutes)</option><option value="10">10 (about 20 minutes)</option></select><p class="muted">Nothing is recorded. Your voice does not leave the room.</p><button class="btn" type="submit">Start</button></form>' +
            (m.length ? '<h2>Your interviews</h2><table class="cheat"><thead><tr><th scope="col">Day</th><th scope="col">Topic</th><th scope="col">Good answers</th></tr></thead><tbody>' + m.slice(0, 20).map(x => '<tr><td>' + niceDate(x.date) + '</td><td>' + esc(x.topic) + '</td><td>' + x.good + ' of ' + x.total + '</td></tr>').join('') + '</tbody></table>' : emptyArt('interview') + '<p>No interview yet. The first one is the hardest.</p>') };
        }
      },
      acts: {
        'cv-add'(b) { const l = cv()[b.dataset.kind]; l.push({ role: '', place: '', time: '', text: '' }); DQ.save(); const y = scrollY; render(); scrollTo(0, y); const e = $('#cv-' + b.dataset.kind + (l.length - 1) + 'role'); if (e) e.focus(); },
        'cv-del'(b) { ask('Remove this entry?', 'It will be taken out of your resume.', 'Remove', () => { cv()[b.dataset.kind].splice(+b.dataset.n, 1); DQ.save(); const y = scrollY; render(); scrollTo(0, y); }); },
        'cv-print'() { document.body.classList.add('cvprint'); const off = () => { document.body.classList.remove('cvprint'); removeEventListener('afterprint', off); }; addEventListener('afterprint', off); window.print(); setTimeout(off, 60000); },
        'cv-md'() { download('resume.md', toMd(cv()), 'text/markdown'); toast('Resume file created. Check your downloads.'); },
        'cv-clear'() { ask('Empty the form?', 'All texts of your resume are deleted from this browser. Your portfolio stays.', 'Empty it', () => { S().resume = blankCv(); DQ.save(); render(); }); },
        'iv-show'(b) { if (!talk) return; talk.open = true; clearInterval(clock); const x = talk.list[talk.at], a = $('#ivAnswer'); b.hidden = true; a.hidden = false; a.innerHTML = '<h3 tabindex="-1">' + (Array.isArray(x.a) ? 'A good answer has these points' : 'A good answer') + '</h3>' + (Array.isArray(x.a) ? '<ul>' + x.a.map(p => '<li>' + md(p) + '</li>').join('') + '</ul>' : '<p>' + md(x.a) + '</p>') + (x.id ? '<p class="muted">From: <a href="#/lesson/' + x.id + '">' + esc(x.title) + '</a></p>' : '') + '<p><strong>How was yours?</strong> Be honest, nobody sees it.</p><div class="row"><button type="button" class="btn" data-act="iv-mark" data-m="good">Good</button><button type="button" class="btn quiet" data-act="iv-mark" data-m="part">Partly</button><button type="button" class="btn quiet" data-act="iv-mark" data-m="not">Not yet</button></div>'; $('h3', a).focus(); },
        'iv-mark'(b) {
          if (!talk) return; const x = talk.list[talk.at]; talk.done.push({ q: x.q, id: x.id, title: x.title, mark: b.dataset.m }); talk.at++; if (talk.at < talk.list.length) { render(); return; }
          const d = talk.done; S().mock.push({ date: DQ.today(), topic: talk.name, total: d.length, good: d.filter(z => z.mark === 'good').length, part: d.filter(z => z.mark === 'part').length, weak: Array.from(new Set(d.filter(z => z.mark !== 'good' && z.id).map(z => z.id))) }); S().mock = S().mock.slice(-100); const g = DQ.award('mock:' + DQ.today(), 20); DQ.save(); render(); reward(g, 'Interview finished.');
        },
        'iv-stop'() { talk = null; clearInterval(clock); render(); }, 'iv-again'() { talk = null; render(); }
      },
      submit(f) {
        if (f.id === 'cvForm') return true; if (f.id !== 'ivForm') return false;
        const t = $('#ivTopic').value, l = choose(t, +$('#ivCount').value); if (!l.length) { toast('There are no questions for this topic yet.'); return true; } talk = { name: topics().find(x => x[0] === t)[1], list: l, at: 0, done: [], t0: Date.now(), open: false }; render(); return true;
      },
      input(e) {
        const p = e.dataset && e.dataset.cv; if (!p) return false; const w = p.split('.'); if (w.length === 1) cv()[p] = e.value; else if (cv()[w[0]][+w[1]]) cv()[w[0]][+w[1]][w[2]] = e.value; refresh(); keep(); return true;
      },
      change(e) {
        const d = e.dataset || {}, on = (l, v) => { const i = l.indexOf(v); if (e.checked && i < 0) l.push(v); if (!e.checked && i >= 0) l.splice(i, 1); }; if (d.cvskill) on(cv().skills, d.cvskill); else if (d.cvwork) on(cv().works, d.cvwork); else return false; refresh(); keep(); return true;
      }
    };
  }
  DQ.career = { pages, cleanCv, cleanMock, blankCv, checks, ready, toMd, allowed, PERSON, PERSON_ML, SKILLS };
})();
