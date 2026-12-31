/* ChaiOps: the study guide. A book that follows the lessons, on the screen and on paper.
   It has no text of its own for the lessons: every page is made from the lesson data, so the book and the app always agree.
   app.js gives this file its small helpers. */
(function () {
  'use strict';
  const DQ = window.DQ;
  // Two books, one for each career. They share no lesson. [address, title, stages]
  const PARTS = () => [['devops', 'DevOps book', DQ.paths.devops.order.concat(14)], ['mlops', 'MLOps book', DQ.paths.mlops.order]].map(p => [p[0], p[1], p[2].map(n => DQ.stages.find(s => s.n === n)).filter(s => s.ready)]);
  const LETTERS = ['A', 'B', 'C', 'D'];

  // A fixed order of the four answers, the same each time and on paper. The correct one is the first in the data.
  function order(id, n) {
    let h = 7; for (const c of id + ':' + n) h = (h * 31 + c.charCodeAt(0)) % 100003;
    const a = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { h = (h * 48271 + 11) % 100003; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a;
  }
  // Long commands write whole files. The book shows only the first line of these files.
  const shorten = cmd => cmd.replace(/(<<\s*['"]?(\w+)['"]?[^\n]*)\n[\s\S]*?\n\2(?=\n|$)/g, '$1 ... (the file is in the lesson)');

  function pages(h) {
    const { $, $$, esc, md, niceDate, plural, stageLessons, commandsFor, para, ext, icon } = h;
    const label = s => 'Stage ' + s.n + ': ' + s.title;
    const bar = (back, name) => '<div class="row bookbar"><button type="button" class="btn" data-act="print">Print, or save as PDF</button>' + (back ? '<a class="btn quiet" href="' + back + '">' + name + '</a>' : '') + '</div><p class="muted bookbar">For a PDF, choose "Save as PDF" as the printer. A4 paper fits.</p>';

    function same(rows, withLesson) {
      const H = DQ.sameHead;
      return '<table class="same"><thead><tr>' + H.map(x => '<th scope="col">' + x + '</th>').join('') + '</tr></thead><tbody>' + rows.map(([r, l]) => '<tr>' + r.map((x, i) => (i ? '<td data-label="' + H[i] + '">' : '<th scope="row">') + esc(x === '-' ? 'No direct match' : x) + (i ? '</td>' : (withLesson ? ' <a href="#/lesson/' + l.id + '">' + l.id + '<span class="vh">: ' + esc(l.title) + '</span></a>' : '') + '</th>')).join('') + '</tr>').join('') + '</tbody></table>';
    }
    const sameOf = l => (DQ.same[l.id] || []).map(r => [r, l]);

    function lessonPage(l) {
      const rec = DQ.peek(l.id), ticks = rec.ticks || [], os = DQ.state.settings.os, first = l.explain[0], sec = (t, body) => '<section><h3>' + t + '</h3>' + body + '</section>', e = l.errors[0];
      return '<article class="page" id="b-' + l.id + '"><h2><span class="num">' + l.id + '</span> ' + esc(l.title) + '</h2><p class="goal"><strong>Goal:</strong> ' + md(l.goal) + '</p>' +
        '<p class="muted bookmeta">About ' + l.minutes + ' minutes. <a href="#/lesson/' + l.id + '">Open the lesson</a></p>' +
        sec('Main idea', (first[0] ? '<p><strong>' + md(first[0]) + '</strong></p>' : '') + para(first.slice(1)) + '<p class="analogy">' + md(l.analogy) + '</p>') +
        sec('Remember: words', '<dl class="words">' + l.terms.map(t => '<div><dt>' + md(t[0]) + '</dt><dd>' + md(t[1]) + '</dd></div>').join('') + '</dl>') +
        sec('Remember: commands', '<ul class="cmds">' + commandsFor(l, os).map(c => '<li>' + md(c.goal) + '<pre><code>' + esc(shorten(c.cmd)) + '</code></pre></li>').join('') + '</ul>') +
        sec('Do it', '<p>' + md(l.task.intro) + '</p><ul class="ticks">' + l.task.steps.map((s, i) => '<li><label class="opt"><input type="checkbox" data-tick="' + l.id + ':' + i + '"' + (ticks[i] ? ' checked' : '') + '> <span>' + md(s) + '</span></label></li>').join('') + '</ul>') +
        (DQ.undoFor(l.id).length ? '<p class="undoat"><strong>Undo it later:</strong> ' + DQ.undoFor(l.id).map(x => '<a href="#/undo/' + x.id + '">' + md(x.title) + '</a>').join('; ') + '. The steps are in the chapter "Undo and uninstall" at the end of the whole book.</p>' : '') +
        sec('Common mistake', '<p><strong>' + md(e[0]) + '</strong></p><p>' + md(e[1]) + ' ' + md(e[2]) + '</p>') +
        (DQ.same[l.id] ? sec('Same job, other names', same(sameOf(l))) : '') +
        sec('Test yourself', '<ol class="ask">' + l.quiz.map((q, n) => '<li><p>' + md(q.q) + '</p><ul>' + order(l.id, n).map((k, i) => '<li><b>' + LETTERS[i] + '</b> ' + md(q.o[k]) + '</li>').join('') + '</ul></li>').join('') + '</ol><p class="muted">The answers are at the end of the stage.</p>') +
        sec('My notes', '<label class="vh" for="bn-' + l.id + '">My notes for ' + esc(l.title) + '</label><textarea id="bn-' + l.id + '" rows="4" maxlength="20000" data-notes="' + l.id + '">' + esc(rec.notes) + '</textarea><div class="lines" aria-hidden="true">' + (rec.notes ? '<p class="pre">' + esc(rec.notes) + '</p>' : '') + '<i></i><i></i><i></i><i></i></div>') + '</article>';
    }

    function chapter(s) {
      const ls = stageLessons(s.n), min = ls.reduce((a, l) => a + l.minutes, 0);
      return '<section class="chapter" id="stage-' + s.n + '"><header class="page first"><p class="tag">' + (s.optional ? 'Optional stage' : 'Stage ' + s.n) + '</p><h1>' + (s.optional ? 'Stage ' + s.n + ': ' : '') + esc(s.title) + '</h1><p class="lead">' + esc(s.story) + (s.adds ? ' ' + esc(s.adds) : '') + '</p><p>' + plural(ls.length, 'lesson') + ', about ' + Math.round(min / 60) + ' hours. At the end you build: <strong>' + esc(s.project.title) + '</strong>.</p>' +
        '<table class="toc"><thead><tr><th scope="col">Lesson</th><th scope="col">After it, you can</th></tr></thead><tbody>' + ls.map(l => '<tr><td>' + l.id + ' ' + esc(l.title) + '</td><td>' + md(l.goal) + '</td></tr>').join('') + '</tbody></table></header>' +
        ls.map(lessonPage).join('') +
        '<section class="page"><h2>Project: ' + esc(s.project.title) + '</h2><p>' + md(s.project.brief) + '</p><ul class="ticks paper">' + s.project.steps.map(x => '<li>' + md(x) + '</li>').join('') + '</ul>' + (s.project.check ? '<h3>It is finished when</h3><ul class="ticks paper">' + s.project.check.map(x => '<li>' + md(x) + '</li>').join('') + '</ul>' : '') + '<p class="bookbar"><a href="#/stage/' + s.n + '">Submit it on the stage page</a></p></section>' +
        '<section class="page"><h2>Answers for Stage ' + s.n + '</h2><details class="answers"><summary>Show the answers</summary>' + ls.map(l => '<h3>' + l.id + ' ' + esc(l.title) + '</h3><ol>' + l.quiz.map((q, n) => '<li><b>' + LETTERS[order(l.id, n).indexOf(0)] + '</b> ' + md(q.o[0]) + '. <span class="muted">' + md(q.w) + '</span></li>').join('') + '</ol>').join('') + '</details></section></section>';
    }

    // The last chapter of each book: how to remove what this book made. The MLOps book has only the parts that it needs.
    function undoGroups(id) {
      const st = PARTS().find(p => p[0] === id)[2].map(s => s.n), whole = ['all', 'laptop', 'app'];
      const gs = DQ.undo.map(g => ({ ...g, items: g.items.filter(x => whole.includes(g.id) || x.lessons.some(l => st.includes(+l.split('-')[0]))) })).filter(g => g.items.length);
      if (id !== 'mlops') return gs;
      const one = gs.filter(g => !whole.includes(g.id) && g.id !== 'web'), end = gs.filter(g => g.id === 'web' || g.id === 'app');
      return gs.filter(g => g.id === 'all' || g.id === 'laptop').concat({ id: 'some', title: 'Single steps inside the practice server', text: 'Do you want to keep the server, and remove only some things? Run these commands inside it.', items: one.flatMap(g => g.items) }, end);
    }
    function undoChapter(id) {
      return '<section class="chapter undobook" id="b-undo"><div class="page first"><h1>Undo and uninstall</h1><p class="lead">Remove everything that you made or installed for this book, step by step.</p><h3>Three rules before you delete</h3><ol><li><strong>Look first.</strong> Read all steps of a part before you run the first one.</li><li><strong>Save first.</strong> A deleted file, volume or server does not go to the bin.</li><li><strong>Delete only what you know.</strong> Did you have a program before this course? Then keep it.</li></ol>' + (id === 'mlops' ? '<p class="note">Did you also do lessons from the DevOps book? Their undo steps are in the last chapter of that book.</p>' : '') +
        undoGroups(id).map(g => '<h2>' + esc(g.title) + '</h2><p>' + md(g.text) + '</p>' + g.items.map(x => '<div class="undopart"><h3>' + md(x.title) + ' <span class="muted">(' + DQ.undoWhere[x.where].toLowerCase() + ')</span></h3><p><strong>What is there now:</strong> ' + md(x.made) + '</p>' + (x.note ? '<p class="note warn"><strong>Careful:</strong> ' + md(x.note) + '</p>' : '') + '<ol class="cmds">' + x.steps.map(s => '<li>' + md(s[0]) + (s[1] ? '<pre><code>' + esc(s[1]) + '</code></pre>' : '') + '</li>').join('') + '</ol></div>').join('')).join('') +
        '<h2>Official pages</h2><ul>' + DQ.undoLinks.map(x => '<li>' + ext(x[1], x[0]) + '<br><span class="muted url">' + esc(x[1]) + '</span></li>').join('') + '</ul></div></section>';
    }

    const frame = (title, html, after) => ({ title, html: '<div class="book">' + html + '</div>', after });
    const crumb = '<p class="crumb"><a href="#/book">Study guide</a></p>';

    // The MLOps book does not repeat DevOps lessons. It says what the reader should know.
    const before = () => { const p = DQ.paths.mlops, names = l => l.map(n => esc(DQ.stages.find(s => s.n === n).title)).join(', '); return '<div class="note"><p><strong>Know this first, from the DevOps book:</strong> ' + names(p.needs) + '.</p><p><strong>Good at the end:</strong> ' + names(p.later) + '.</p></div>'; };

    function cover() {
      const row = s => { const ls = stageLessons(s.n), read = ls.filter(l => DQ.stepDone(l.id, 'read')).length; return '<li><a href="#/book/' + s.n + '"><span class="badge" aria-hidden="true">' + icon(s.n) + '</span><span class="grow"><strong>' + esc(label(s)) + '</strong><br><span class="muted">' + plural(ls.length, 'lesson') + (read ? ', ' + read + ' read' : '') + '</span></span></a></li>'; };
      return frame('Study guide', '<h1>Study guide</h1><p class="lead">One book for the whole way. Each lesson has the same page: the idea, the words, the commands, a task, a test and room for your notes.</p>' +
        '<ol class="how"><li><strong>Read</strong><span>First the lesson in the app, then its page here.</span></li><li><strong>Do</strong><span>Tick each step of the task when it really works.</span></li><li><strong>Test</strong><span>Answer without looking. The answers wait at the end of the stage.</span></li><li><strong>Repeat</strong><span>Look at the page again after a day, a week and a month.</span></li></ol>' +
        PARTS().filter(p => p[0] === DQ.goal()).map(([id, name, st]) => { const n = st.reduce((a, s) => a + stageLessons(s.n).length, 0); return '<section><h2>' + name + '</h2><p>' + plural(n, 'lesson') + (id === 'devops' ? ', from the first command to the interview. Go is an extra.' : ', from the data to a model that runs and is watched.') + '</p>' + (id === 'mlops' ? before() : '') + '<ul class="lessons chapters">' + st.map(row).join('') + '</ul><p><a class="btn quiet" href="#/book/' + id + '">Open the whole ' + name + '</a></p></section>'; }).join('') + (g => '<p class="note">You see the book for your goal, <strong>' + DQ.paths[DQ.goal()].name + '</strong>. The other one is here: <a href="#/book/' + g + '">' + DQ.paths[g].name + ' book</a>. Change your goal on the <a href="#/roadmap/' + g + '">roadmap</a>.</p>')(DQ.goal() === 'mlops' ? 'devops' : 'mlops') +
        '<section><h2>Pages to keep at hand</h2><ul class="lessons chapters">' + [['broken', 'Something is broken', 'Find an error message, its cause and the way out', 'terminal'], ['names', 'Same job, other names', 'AWS, Azure, Google Cloud and other tools, side by side', 'glossary'], ['repeat', 'Repeat plan', 'When to look at which lesson again', 'week']].map(x => '<li><a href="#/book/' + x[0] + '"><span class="badge" aria-hidden="true">' + icon(x[3]) + '</span><span class="grow"><strong>' + x[1] + '</strong><br><span class="muted">' + x[2] + '</span></span></a></li>').join('') + '</ul></section>');
    }

    function broken(r) {
      const q = r.query.get('q') || '';
      return frame('Something is broken', crumb + '<h1>Something is broken</h1><p class="lead">Do not guess. Read the message, find it here, and go through the steps.</p><ol class="how"><li><strong>Read</strong><span>The first line of the error, and the last one.</span></li><li><strong>Compare</strong><span>What did you change last?</span></li><li><strong>One thing</strong><span>Change only one thing, then try again.</span></li><li><strong>Write</strong><span>Note what helped. You will need it again.</span></li></ol>' +
        '<label for="brokenQ" class="bookbar">Type a part of the message, such as "denied" or "port"</label><input id="brokenQ" class="bookbar" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(q) + '"><p id="brokenN" class="muted" role="status"></p>' + bar() +
        DQ.stages.filter(s => s.ready).map(s => '<section class="errs"><h2>' + esc(label(s)) + '</h2>' + stageLessons(s.n).flatMap(l => l.errors.map(e => '<div class="errrow" data-text="' + esc(e.join(' ').toLowerCase()) + '"><h3>' + md(e[0]) + '</h3><p>' + md(e[1]) + '</p><p><strong>Do this:</strong> ' + md(e[2]) + ' <a href="#/lesson/' + l.id + '/errors">Lesson ' + l.id + '</a></p></div>')).join('') + '</section>').join(''), () => filter(q));
    }
    function filter(v) {
      const w = v.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
      $$('.errs').forEach(s => { let any = false; $$('.errrow', s).forEach(e => { const ok = w.every(x => e.dataset.text.includes(x)); e.hidden = !ok; if (ok) { n++; any = true; } }); s.hidden = !any; });
      $('#brokenN').textContent = n ? plural(n, 'problem') + (w.length ? ' found' : ' from all lessons') : 'Nothing found. Try one shorter word, or use the search at the top.';
    }

    function repeat() {
      const today = DQ.today(), cell = d => (d ? '<td' + (d === today ? ' class="now"' : '') + '>' + niceDate(d) + '</td>' : '<td class="blank"></td>');
      const due = DQ.lessons.filter(l => { const d = DQ.peek(l.id).steps.read; return d && [1, 7, 30].some(n => DQ.addDays(d, n) === today); });
      return frame('Repeat plan', crumb + '<h1>Repeat plan</h1><p class="lead">You forget most in the first days. So look at a lesson again after one day, one week and one month. Five minutes are enough: answer the four questions, then read only what you missed.</p>' +
        '<section class="panel bookbar"><h2>For today</h2>' + (due.length ? '<ul>' + due.map(l => '<li><a href="#/book/' + l.stage + '/' + l.id + '">' + l.id + ' ' + esc(l.title) + '</a></li>').join('') + '</ul>' : '<p>No lesson is planned for today. Your <a href="#/cards">flashcards</a> have their own plan.</p>') + '</section>' + bar() +
        '<p>The dates appear when you press "I have read this lesson". On paper, write them by hand.</p>' + DQ.route().filter(s => s.ready).map(s => '<h2>' + esc(label(s)) + '</h2><table class="repeat"><thead><tr><th scope="col">Lesson</th><th scope="col">Read</th><th scope="col">1 day</th><th scope="col">1 week</th><th scope="col">1 month</th></tr></thead><tbody>' + stageLessons(s.n).map(l => { const d = DQ.peek(l.id).steps.read; return '<tr><td><a href="#/lesson/' + l.id + '">' + l.id + ' ' + esc(l.title) + '</a></td>' + [0, 1, 7, 30].map(n => cell(d && DQ.addDays(d, n))).join('') + '</tr>'; }).join('') + '</tbody></table>').join(''));
    }

    function names() {
      return frame('Same job, other names', crumb + '<h1>Same job, other names</h1><p class="lead">A job advert says "Azure" or "GitLab", and you learned AWS and GitHub? Find the job in the first column. The idea stays the same, only the name changes.</p>' +
        '<p class="note warn"><strong>Costs:</strong> almost all cloud services on this page can cost money, some of them every hour. You do not need an account to learn the names. The lessons use free tools on your own computer.</p>' +
        '<ul><li><strong>Learn one cloud well.</strong> This course uses AWS. Look at the adverts near you: which name comes up most?</li><li><strong>In the interview, say it honestly:</strong> "I have practised this with AWS. At Azure the same job is done by ..."</li><li>The services do the same job, but they are not equal in every detail.</li></ul>' + bar() +
        DQ.stages.filter(s => stageLessons(s.n).some(l => DQ.same[l.id])).map(s => '<h2>' + esc(label(s)) + '</h2>' + same(stageLessons(s.n).flatMap(sameOf), true)).join('') +
        '<h2>Read more</h2><ul class="links">' + DQ.sameLinks.map(x => '<li>' + ext(x[1], x[0]) + '</li>').join('') + '</ul><p>Lesson <a href="#/lesson/7-10">7-10</a> compares the three clouds, and lesson <a href="#/lesson/15-10">15-10</a> compares their services for machine learning.</p>');
    }

    // On paper, the answers must be open.
    addEventListener('beforeprint', () => $$('.book details.answers').forEach(d => { if (!d.open) { d.open = true; d.dataset.was = '1'; } }));
    addEventListener('afterprint', () => $$('.book details[data-was]').forEach(d => { d.open = false; delete d.dataset.was; }));

    return {
      views: {
        book(r) {
          if (!r.arg) return cover(); if (r.arg === 'broken') return broken(r); if (r.arg === 'repeat') return repeat(); if (r.arg === 'names') return names();
          const part = PARTS().find(p => p[0] === r.arg);
          if (part) { const st = part[2]; return frame(part[1], crumb + '<div class="page first title"><h1>ChaiOps study guide</h1><p class="lead">' + part[1] + '</p><p>' + plural(st.reduce((a, s) => a + stageLessons(s.n).length, 0), 'lesson') + ' for one small tea shop. ChaiCart is made up. The projects in this book are learning projects, not job experience.</p>' + (part[0] === 'mlops' ? before() : '<p class="note bookbar"><strong>This is a very long book.</strong> Printing one stage at a time is easier, and saves paper.</p>') + bar('#/book', 'All chapters') + '<h2>Contents</h2><ol class="contents">' + st.map(s => '<li>' + esc(label(s)) + '</li>').join('') + '<li>Undo and uninstall</li></ol></div>' + st.map(chapter).join('') + undoChapter(part[0])); }
          const s = DQ.stages.find(x => String(x.n) === r.arg && x.ready); if (!s) return null;
          const nb = d => { const x = h.sideStage(s.n, d); return x ? ['#/book/' + x.n, d < 0 ? 'Previous chapter' : 'Next chapter', x.title] : null; };
          return frame('Study guide, Stage ' + s.n, crumb + bar('#/stage/' + s.n, 'Open the stage in the app') + chapter(s) + h.pager(nb(-1), nb(1)), () => { const p = location.hash.split('/')[3], el = p && document.getElementById('b-' + p); if (el) setTimeout(() => el.scrollIntoView(), 0); });
        }
      },
      input(t) { if (t.id === 'brokenQ') { filter(t.value); return true; } return false; },
      change(t) {
        if (!t.dataset.tick) return false; const [id, i] = t.dataset.tick.split(':'), r = DQ.record(id); r.ticks = r.ticks || []; for (let k = 0; k < +i; k++) r.ticks[k] = !!r.ticks[k]; r.ticks[+i] = t.checked; DQ.save(); return true;
      },
      same: l => (DQ.same[l.id] ? '<p>You learn one tool here. In a job you may meet another one that does the same work.</p>' + same(sameOf(l)) + '<p class="fine">Cloud services can cost money. <a href="#/book/names">See all of them side by side</a>.</p>' : '')
    };
  }
  DQ.book = { pages, order, shorten };
})();
