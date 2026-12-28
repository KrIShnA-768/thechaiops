/* ChaiOps: shows a learner's public GitHub activity on the Portfolio page.
   This is the only part of the app that talks to another server. It runs only when a GitHub name is saved in Settings.
   It sends that name to api.github.com and nothing else. It needs no key. Without a key GitHub allows a limited number of requests per hour. */
(function () {
  'use strict';
  const DQ = window.DQ, KEEP = 10 * 60 * 1000, cache = {};
  const NAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
  const cut = (x, n) => (typeof x === 'string' ? x.slice(0, n) : '');
  const many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  // Turns one event from GitHub into a sentence, or null when we do not show that kind.
  function sentence(e) {
    const p = e.payload || {}, pr = p.pull_request || {}, is = p.issue || {}, branch = cut(p.ref, 100).replace(/^refs\/heads\//, '');
    switch (e.type) {
      case 'PushEvent': return typeof p.size === 'number' && p.size > 0 ? 'Pushed ' + many(p.size, 'commit') + ' to ' + branch : 'Pushed to ' + branch;
      case 'PullRequestEvent': return ((p.action === 'closed' && pr.merged) || p.action === 'merged' ? 'Merged' : p.action === 'closed' ? 'Closed' : p.action === 'opened' ? 'Opened' : p.action === 'reopened' ? 'Reopened' : 'Changed') + ' pull request ' + (p.number || pr.number || '') + (pr.title ? ': ' + cut(pr.title, 140) : '');
      case 'PullRequestReviewEvent': return 'Reviewed pull request ' + (pr.number || '') + (pr.title ? ': ' + cut(pr.title, 140) : '');
      case 'PullRequestReviewCommentEvent': return 'Commented on pull request ' + (pr.number || '');
      case 'IssuesEvent': return (p.action === 'opened' ? 'Opened' : p.action === 'closed' ? 'Closed' : 'Changed') + ' issue ' + (is.number || '') + (is.title ? ': ' + cut(is.title, 140) : '');
      case 'IssueCommentEvent': return 'Commented on ' + (is.pull_request ? 'pull request ' : 'issue ') + (is.number || '');
      case 'CreateEvent': return p.ref_type === 'repository' ? 'Created the repository' : 'Created the ' + (p.ref_type === 'tag' ? 'tag ' : 'branch ') + cut(p.ref, 100);
      case 'ReleaseEvent': return 'Published the release ' + cut((p.release || {}).tag_name, 60);
      case 'ForkEvent': return 'Made a fork';
      default: return null;
    }
  }
  function parse(list) {
    if (!Array.isArray(list)) return [];
    return list.map(e => {
      const repo = e && e.repo && cut(e.repo.name, 140), date = e && cut(e.created_at, 10), text = e && sentence(e);
      return text && /^[\w.-]+\/[\w.-]+$/.test(repo || '') && /^\d{4}-\d{2}-\d{2}$/.test(date) ? { text, repo, url: 'https://github.com/' + repo, date } : null;
    }).filter(Boolean).slice(0, 12);
  }
  // Gives { items } or { problem }.
  async function load(user, again) {
    if (!NAME.test(user)) return { problem: 'This is not a GitHub name. Check it in Settings.' };
    const key = user.toLowerCase(), old = cache[key]; if (old && !again && Date.now() - old.at < KEEP) return old.value;
    let value;
    try {
      const r = await fetch('https://api.github.com/users/' + encodeURIComponent(user) + '/events/public?per_page=60', { headers: { Accept: 'application/vnd.github+json' }, referrerPolicy: 'no-referrer', credentials: 'omit' });
      if (r.status === 404) value = { problem: 'GitHub does not know the name "' + user + '". Check it in Settings.' };
      else if (r.status === 403 || r.status === 429) { const t = Number(r.headers.get('x-ratelimit-reset')); value = { problem: 'GitHub allows only a limited number of requests per hour. Try again ' + (t ? 'after ' + new Date(t * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'later') + '.' }; return value; }
      else if (!r.ok) return { problem: 'GitHub did not answer as expected (code ' + r.status + '). Try again later.' };
      else value = { items: parse(await r.json()) };
    } catch (e) { return { problem: 'GitHub cannot be reached. You may be offline. Everything else in this app still works.' }; }
    cache[key] = { at: Date.now(), value };
    return value;
  }
  DQ.github = { valid: x => NAME.test(x), parse, load };
})();
