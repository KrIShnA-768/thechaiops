/* Stage 0: one simple, animated example for each lesson.
   stops: the places the cup visits. runs: choices for the learner.
   Each step is [stop number, what happens, 'good' or 'bad' (optional)]. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '0-1': { title: 'Open the ChaiCart menu app', intro: 'The same app, on the same computer. Only the free memory is different.', stops: ['Disk', 'Memory', 'CPU', 'Screen'], runs: [
    ['Memory is half empty', [[0, 'The app is a file, waiting on the disk.'], [1, 'It is copied into memory. There is plenty of room.'], [2, 'The CPU reads the instructions and runs them.'], [3, 'The menu opens in 1 second.', 'good']]],
    ['Memory is full', [[0, 'The app is a file, waiting on the disk.'], [1, 'Memory is full. Older data must move to the slow disk first.', 'bad'], [2, 'The CPU has almost nothing to do. It is waiting for data.'], [3, 'The menu opens in 20 seconds. A faster CPU would not help.', 'bad']]]
  ] },
  '0-2': { title: 'Send a command to the computer', intro: 'You want to go into the chaicart folder. Small typing differences matter.', stops: ['You', 'Shell', 'System', 'Folder'], runs: [
    ['cd chaicart', [[0, 'You type: cd chaicart'], [1, 'The shell reads two parts: the command "cd" and the name "chaicart".'], [2, 'The operating system finds the folder and checks you may enter.'], [3, 'You are inside chaicart.', 'good']]],
    ['cd chaicrat', [[0, 'You type: cd chaicrat'], [1, 'The shell reads two parts. It does not check your spelling.'], [2, 'No folder has that name. You get a "cannot find path" error.', 'bad']]],
    ['cd chai cart', [[0, 'You type: cd chai cart'], [1, 'The space makes three parts, not two. The shell does not know what "cart" is for.', 'bad']]]
  ] },
  '0-3': { title: 'Find the "code" command', intro: 'You just installed VS Code. Watch the terminal look for it.', stops: ['You type', 'Folder 1', 'Folder 2', 'VS Code'], runs: [
    ['Use a new terminal', [[0, 'You type: code . A new terminal has the newest PATH list.'], [1, 'First folder in the list: not here.'], [2, 'Second folder in the list: found it!'], [3, 'VS Code opens your folder.', 'good']]],
    ['Use the old terminal', [[0, 'You type: code . This terminal opened before the install.'], [1, 'First folder in its old list: not here.'], [2, 'The old list does not have the VS Code folder. "code is not recognized."', 'bad'], [0, 'Fix: close this terminal and open a new one.', 'good']]]
  ] },
  '0-4': { title: 'A customer opens the shop', intro: 'Follow one request. Then break it in three different places.', stops: ['Browser', 'DNS', 'Server', 'Page'], runs: [
    ['Everything works', [[0, 'Asha opens chaicart.example/menu'], [1, 'DNS answers with the IP address of the server.'], [2, 'The server finds the menu page and answers 200 OK.'], [3, 'Asha sees the menu.', 'good']]],
    ['Wrong shop name', [[0, 'Asha types chaicrt.example/menu'], [1, 'DNS does not know this name. There is no address, so no server is contacted.', 'bad']]],
    ['Wrong page', [[0, 'Asha opens chaicart.example/menoo'], [1, 'DNS knows the shop. The name is correct.'], [2, 'The server is healthy, but has no page called "menoo". It answers 404.', 'bad']]],
    ['Server problem', [[0, 'Asha opens chaicart.example/menu'], [1, 'DNS answers with the IP address.'], [2, 'The shop program crashes while making the page. The server answers 500.', 'bad']]]
  ] },
  '0-5': { title: 'Release a new price', intro: 'Masala chai should cost Rs 25. See what a test and a rollback can save.', stops: ['Code', 'Test', 'Deploy', 'Customers'], runs: [
    ['Correct price', [[0, 'You change the price to Rs 25.'], [1, 'The test compares it with the price list. It passes.'], [2, 'The new version goes live.'], [3, 'Customers pay Rs 25.', 'good']]],
    ['Typing mistake, with a test', [[0, 'You type Rs 2 by mistake.'], [1, 'The test fails: "Expected 25, found 2." The release stops.', 'bad'], [0, 'You fix the price in one minute. No customer saw it.', 'good']]],
    ['Typing mistake, no test', [[0, 'You type Rs 2 by mistake.'], [1, 'Nobody checks.'], [2, 'The wrong price goes live.'], [3, 'Fifty customers pay Rs 2.', 'bad'], [2, 'You roll back to the last good version. The price is right again.', 'good']]]
  ] },
  '0-6': { title: 'Build "order online"', intro: 'Two teams have the same idea. One works in small steps.', stops: ['Idea', 'Build', 'Show', 'Learn'], runs: [
    ['Small step: 1 week', [[0, 'Idea: customers may want to order online.'], [1, 'Week 1: build one button that sends an order by message.'], [2, 'Ten customers try it.'], [3, 'They ask for a pickup time, not a payment page. That becomes the next step.', 'good']]],
    ['One huge step: 6 months', [[0, 'Idea: customers may want to order online.'], [1, 'Six months: build payments, coupons, maps and reviews.'], [2, 'Customers see it for the first time.'], [3, 'They only wanted a pickup time. Most of the work is not used.', 'bad']]]
  ] },
  '0-7': { title: 'A bug reaches the shop', intro: 'The same bug, in two different ways of working.', stops: ['Dev', 'Checks', 'Ops', 'Customers'], runs: [
    ['Separate teams', [[0, 'Dev finishes 40 changes and sends them to Ops.'], [1, 'There are no shared automatic checks.'], [2, 'Ops deploys at night. It fails, and nobody knows which of the 40 changes broke it.', 'bad'], [3, 'The shop is down for four hours.', 'bad']]],
    ['One DevOps team', [[0, 'The team releases one small change.'], [1, 'Automatic checks pass, but they miss a rare bug.'], [2, 'An alert arrives in two minutes. Only one change is new, so the cause is clear.'], [3, 'Rolled back in five minutes. The team adds a new check for this bug.', 'good']]]
  ] }
});
