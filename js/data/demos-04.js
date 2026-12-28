/* Stage 4: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '4-1': { title: 'Six commands every morning', intro: 'Ravi checks the shop before it opens.', stops: ['Ravi', 'Script', 'Server', 'Result'], runs: [
    ['By hand', [[0, 'I type six commands.'], [2, 'I get five of them.'], [0, 'The phone rang. I forgot the disk.', 'bad'], [3, 'The disk is full at noon.', 'bad']]],
    ['With a script', [[0, './morning.sh'], [1, 'I know all six commands, in the right order.'], [2, 'I get six commands.'], [3, 'Nothing is forgotten.', 'good']]],
    ['Quotes forgotten', [[0, './count.sh "my menu.txt"'], [1, 'I use $1 without quotes.'], [2, 'I look for two files: my, and menu.txt.', 'bad'], [1, 'With "$1" it is one name again.', 'good']]]
  ] },
  '4-2': { title: 'Is every file there?', intro: 'The script looks at three files of the shop page.', stops: ['Loop', 'Question', 'Counter', 'Exit code'], runs: [
    ['All files are there', [[0, 'menu.txt, please.'], [1, 'It is there, with content.'], [0, 'The next two, please.'], [1, 'Both are there.'], [3, 'Thumb up: 0', 'good']]],
    ['The logo is missing', [[0, 'menu.txt, please.'], [1, 'It is there.'], [0, 'site/logo.png, please.'], [1, 'It is not there!', 'bad'], [2, 'One is missing.'], [3, 'Thumb down: 1. Others can react now.', 'good']]],
    ['The number is ignored', [[1, 'A file is missing.', 'bad'], [2, 'One is missing.'], [3, 'The script ends with echo, so it says 0.', 'bad'], [3, 'Cron believes that all is well.', 'bad']]]
  ] },
  '4-3': { title: 'The disk is full at 2 in the morning', intro: 'A backup runs at night. In the middle, there is no space left.', stops: ['tar', 'Script', 'Backup folder', 'Morning'], runs: [
    ['Without strict mode', [[0, 'No space left. I stop in the middle.', 'bad'], [1, 'I go on. "Backup done"!'], [2, 'I have half a file with a good name.', 'bad'], [3, 'Nobody notices, until the day you need it.', 'bad']]],
    ['With strict mode', [[0, 'No space left. I stop in the middle.', 'bad'], [1, 'set -e stops me here.'], [2, 'The trap removed the half file. The old copies are still good.', 'good'], [3, 'The log shows the error. You make space.', 'good']]],
    ['A good night', [[0, 'All files are packed.'], [1, 'I can read the archive. Now it gets its real name.'], [2, 'Seven good copies. The eighth is deleted.'], [3, 'One calm line in the log.', 'good']]]
  ] },
  '4-4': { title: 'Which tea must we order?', intro: 'The program walks through the dictionary with the stock.', stops: ['Dictionary', 'Loop', 'status()', 'Screen'], runs: [
    ['Masala: 40 cups', [[0, 'masala: 40'], [1, 'I take this pair.'], [2, '40 is not 0, and it is not below 10.'], [3, 'masala 40 ok', 'good']]],
    ['Ginger: 3 cups', [[0, 'ginger: 3'], [1, 'I take this pair.'], [2, '3 is below 10.'], [3, 'ginger 3 low', 'good']]],
    ['A tea that is not there', [[1, 'I want stock["rose"].'], [0, 'I do not know this name.', 'bad'], [3, "KeyError: 'rose'", 'bad'], [1, 'stock.get("rose", 0) gives 0. No error.', 'good']]]
  ] },
  '4-5': { title: 'One broken line in the table', intro: 'Somebody typed "two" in place of 2.', stops: ['orders.csv', 'try', 'except', 'Report'], runs: [
    ['A good line', [[0, 'lemon, 2, 15'], [1, 'int("2") is 2. Good.'], [3, 'Two cups more.', 'good']]],
    ['A broken line, caught', [[0, 'ginger, two, 20'], [1, 'int("two") does not work!', 'bad'], [2, 'Line 8 skipped. I tell the person.'], [3, 'The other orders are counted.', 'good']]],
    ['A broken line, not caught', [[0, 'ginger, two, 20'], [1, 'There is no try here. The program stops.', 'bad'], [3, 'There is no report at all.', 'bad']]]
  ] },
  '4-6': { title: 'Are you well?', intro: 'The health check asks the shop API every few minutes.', stops: ['health.py', 'Network', 'API', 'Ravi'], runs: [
    ['All is well', [[0, 'GET /health'], [1, 'On the way.'], [2, '200. status: ok'], [0, 'Exit code 0.', 'good']]],
    ['The API is stopped', [[0, 'GET /health'], [1, 'Nobody listens on port 8000.', 'bad'], [0, 'FAIL: connection refused. Exit code 1.'], [3, 'I get a message, and start it again.', 'good']]],
    ['No timeout', [[0, 'GET /health'], [1, 'The packet is lost. No answer comes.', 'bad'], [0, 'I wait... and wait...', 'bad'], [3, 'I hear nothing, so I think that all is well.', 'bad']]]
  ] },
  '4-7': { title: 'Three people, one tool', intro: 'Each person needs something a little different.', stops: ['Person', 'Options', 'Tool', 'Result'], runs: [
    ['Priya has a slow line', [[0, 'I need ten seconds.'], [1, '--timeout 10'], [2, 'I wait ten seconds at most.'], [3, 'It works, and nobody changed the code.', 'good']]],
    ['Ravi forgets the address', [[0, 'python3 healthcheck.py'], [1, 'The address is missing. This is how you use me.'], [3, 'Exit code 2, and a clear message.', 'good']]],
    ['A mistake in the code', [[0, 'I changed is_healthy() a little.'], [2, 'The tests run first.'], [3, 'One test fails. The mistake stays here.', 'bad'], [0, 'I repair it, before others use it.', 'good']]]
  ] }
});
