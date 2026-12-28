/* Stage 6: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '6-1': { title: 'What happens after a push?', intro: 'Priya pushes a change to the shop.', stops: ['Priya', 'GitHub', 'Runner', 'Result'], runs: [
    ['A good change', [[0, 'git push'], [1, 'I read ci.yml. A push starts it.'], [2, 'I am new and empty. I get the code and run the steps.'], [3, 'Green. Exit code 0.', 'good']]],
    ['A mistake', [[0, 'git push. It is Friday, 18:00.'], [1, 'I start the workflow.'], [2, 'AttributeError in the second step. I stop here.', 'bad'], [3, 'Red. Priya knows it after one minute, not after one evening.', 'good']]],
    ['No pipeline', [[0, 'I copy the files by hand.'], [3, 'One file is missing.', 'bad'], [3, 'A customer calls: "The shop is closed!"', 'bad']]]
  ] },
  '6-2': { title: 'Lemon tea for 150?', intro: 'Ravi types one zero too many, and opens a pull request.', stops: ['Pull request', 'Tests', 'Rule', 'main'], runs: [
    ['Tests and a rule', [[0, 'Lemon tea: 150'], [1, 'A price must be from 5 to 100. Red!', 'bad'], [2, 'The check "test" must be green. No merge.', 'good'], [3, 'I still have the right price.', 'good']]],
    ['Tests, but no rule', [[0, 'Lemon tea: 150'], [1, 'Red!', 'bad'], [2, 'I do not exist. The button works.', 'bad'], [3, 'Now everybody pays 150.', 'bad']]],
    ['Repaired', [[0, 'Lemon tea: 16'], [1, 'All four tests are green.', 'good'], [2, 'You may merge.'], [3, 'I have the new price.', 'good']]]
  ] },
  '6-3': { title: 'One package for all', intro: 'The tested package must be the one that customers get.', stops: ['Code', 'Build', 'Test', 'Server'], runs: [
    ['Build once', [[0, 'Commit 8f9072e'], [1, 'I make one package.'], [2, 'I test this package. Good.'], [3, 'I get the same package. The checksum is right.', 'good']]],
    ['Build twice', [[0, 'Commit 8f9072e'], [2, 'I built my own package and tested it.'], [1, 'For the server I build again. A library is newer today.', 'bad'], [3, 'I have something that nobody tested.', 'bad']]],
    ['A damaged file', [[1, 'Package and checksum are ready.'], [3, 'I calculate the checksum again.'], [3, 'FAILED. I do not start this file.', 'good']]]
  ] },
  '6-4': { title: 'Where does the time go?', intro: 'The same three jobs, in two different orders.', stops: ['lint', 'test', 'package', 'Clock'], runs: [
    ['One after the other', [[0, 'I work: 1 minute.'], [1, 'Now I work: 5 minutes.'], [2, 'And now I work: 2 minutes.'], [3, '8 minutes.', 'bad']]],
    ['Side by side', [[0, 'I start now: 1 minute.'], [1, 'I start now too: 5 minutes.'], [2, 'I need both, so I wait. Then 2 minutes.'], [3, '7 minutes. The slowest job decides.']]],
    ['With a cache', [[1, 'The packages are already in the cache: 3 minutes.', 'good'], [2, 'I wait less.'], [3, '5 minutes.', 'good']]]
  ] },
  '6-5': { title: 'Which image reaches the registry?', intro: 'The pipeline builds an image, and tries it before the push.', stops: ['Commit', 'Image', 'Smoke test', 'Registry'], runs: [
    ['A good image', [[0, 'I am 61c7691.'], [1, 'My tag is 61c7691 too.'], [2, 'It starts and says "ok".', 'good'], [3, 'I keep it. Everybody can find its code.', 'good']]],
    ['It does not start', [[0, 'I have the wrong port.'], [1, 'I am built. Nobody saw the mistake.'], [2, 'No answer from /health!', 'bad'], [3, 'I get nothing. The last good image stays.', 'good']]],
    ['Only the tag latest', [[0, 'I am the new code.'], [1, 'My tag is latest.'], [3, 'I replace the old latest.'], [3, 'Which code was it yesterday? I do not know.', 'bad']]]
  ] },
  '6-6': { title: 'The title that was a command', intro: 'A stranger opens a pull request in a public repository.', stops: ['Stranger', 'Workflow', 'Bash', 'Result'], runs: [
    ['Title inside run', [[0, 'My title is: "; steal-the-token; "'], [1, 'I put the title into the script.'], [2, 'I see three commands, and I do them all.', 'bad'], [3, 'The token is gone.', 'bad']]],
    ['Title in env', [[0, 'My title is: "; steal-the-token; "'], [1, 'I give it to Bash as the variable TITLE.'], [2, 'This is only a text. I print it.', 'good'], [3, 'A strange title, but nothing happened.', 'good']]],
    ['No rights', [[0, 'I found another hole!'], [1, 'permissions: {}'], [2, 'I have a token, but it may do nothing.'], [3, 'The damage is small.', 'good']]]
  ] },
  '6-7': { title: 'The bad Friday release', intro: 'Version 1.2 listens on the wrong port.', stops: ['deploy.sh', 'New version', 'Old version', 'Customer'], runs: [
    ['With a health check', [[0, 'Start 1.2, and wait for "healthy".'], [1, 'I am running, but nobody can reach me.', 'bad'], [0, 'Not healthy. I start 1.1 again.'], [2, 'I am back.', 'good'], [3, 'A short break. Now I can order.', 'good']]],
    ['Without a health check', [[0, 'Start 1.2. Done, OK!'], [1, 'I am running, but nobody can reach me.', 'bad'], [3, 'The shop is dead. All evening.', 'bad']]],
    ['A good version', [[0, 'Start 1.1, and wait.'], [1, 'I am healthy.', 'good'], [0, 'I write down: 1.1'], [3, 'Lemon tea has a new price.', 'good']]]
  ] },
  '6-8': { title: 'Who sees version 2.0?', intro: 'Version 2.0 has a mistake in the payment. Three ways to release it.', stops: ['Nginx', 'Version 1.0', 'Version 2.0', '100 customers'], runs: [
    ['Blue-green', [[0, 'Everybody goes to green now.'], [2, 'The payment fails.', 'bad'], [3, 'All 100 see the error, for one minute.', 'bad'], [0, 'Switch back to blue.'], [1, 'I was still running.', 'good']]],
    ['Canary 9 to 1', [[0, 'Nine parts to 1.0, one part to 2.0.'], [1, '90 customers are happy.', 'good'], [2, '10 customers have a problem.', 'bad'], [0, 'I stop the canary. 90 never saw it.', 'good']]],
    ['Feature flag', [[2, 'I am live for all, but the new payment is off.'], [3, 'Everything is as before.', 'good'], [2, 'On for the team only. We see the mistake.'], [3, 'Not one customer saw it.', 'good']]]
  ] },
  '6-9': { title: 'The same work in three tools', intro: 'The team moves from one CI tool to another.', stops: ['Makefile', 'GitHub Actions', 'Jenkins', 'GitLab CI'], runs: [
    ['Work in the Makefile', [[0, 'I know how to test and to pack.'], [1, 'run: make test', 'good'], [2, "sh 'make test'", 'good'], [3, 'script: make test', 'good']]],
    ['Work in the pipeline file', [[1, 'I have 200 lines of commands.'], [2, 'Write all of them again for me.', 'bad'], [3, 'And for me too.', 'bad'], [0, 'With me it is one line each.']]],
    ['Who takes care of the server?', [[1, 'GitHub does. You pay for private use above the limit.'], [2, 'You do: updates, backups, plugins.', 'bad'], [3, 'GitLab does, or you do. You choose.']]]
  ] }
});
