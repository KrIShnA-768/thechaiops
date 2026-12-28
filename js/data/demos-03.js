/* Stage 3: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '3-1': { title: 'What did the menu look like last week?', intro: 'The price of lemon tea is wrong, and someone saved over the file.', stops: ['Desk', 'Box', 'History', 'Question'], runs: [
    ['Without Git', [[0, 'menu.txt is saved over.'], [3, 'What was the old price?'], [0, 'There are menu-old.txt, menu-new.txt and menu-final2.txt.', 'bad'], [3, 'Nobody knows which one is right.', 'bad']]],
    ['With Git', [[0, 'You change one price.'], [1, 'git add puts the change in the box.'], [2, 'git commit closes the box, with a label.'], [3, 'What was the old price? The history knows it, with name and date.', 'good']]],
    ['git add forgotten', [[0, 'You change one price.'], [1, 'The box is empty.', 'bad'], [2, 'git commit has nothing to save, and says so.'], [1, 'You run git add, and then commit again.', 'good']]]
  ] },
  '3-2': { title: 'Masala chai for 250', intro: 'A wrong price is in the menu. How far did it get?', stops: ['Your file', 'Your commit', 'Shared history', 'Repair'], runs: [
    ['Only in your file', [[0, 'masala 250. It is not picked and not committed.'], [3, 'git restore menu.txt'], [0, 'masala 25 is back.', 'good']]],
    ['Already shared', [[1, 'The commit has the wrong price.'], [2, 'Everybody has this commit.'], [3, 'git revert makes a new commit with the opposite change.'], [2, 'The price is right, and the history is honest.', 'good']]],
    ['A password, then deleted', [[1, 'A commit has a password in it.'], [2, 'Everybody has this commit.'], [0, 'You delete the line and commit again.'], [2, 'The old commit still shows the password.', 'bad'], [3, 'Change the password. Only that helps.', 'good']]]
  ] },
  '3-3': { title: 'A festival menu and an urgent repair', intro: 'Priya works for a week. Ravi must repair the page today.', stops: ['Priya', 'main', 'Ravi', 'Customers'], runs: [
    ['Both work on main', [[0, 'I save half of the festival menu.'], [2, 'I save my repair.'], [1, 'main has the repair and half a menu.'], [3, 'I can see teas that do not exist yet.', 'bad']]],
    ['With branches', [[0, 'I work in the branch festival-menu.'], [2, 'I repair the page in a small branch and merge it.'], [3, 'The page works again.', 'good'], [0, 'A week later my menu is ready. I merge it.'], [1, 'main has both.', 'good']]]
  ] },
  '3-4': { title: 'Two new prices for one tea', intro: 'Masala chai costs 25. Two people change the price on the same day.', stops: ['Priya', 'Ravi', 'Git', 'Menu'], runs: [
    ['Different lines', [[0, 'I change masala to 30.'], [1, 'I change green to 35.'], [2, 'Two different places. I join them.'], [3, 'Both changes are here.', 'good']]],
    ['The same line', [[0, 'I change masala to 30.'], [1, 'I change masala to 27.'], [2, 'I cannot decide. I mark both versions.'], [0, 'We talk for one minute. 30 is right.'], [3, 'One price, no markers.', 'good']]],
    ['Solved in a hurry', [[2, 'I mark both versions in the file.'], [1, 'I commit without looking.'], [3, 'Customers read "<<<<<<< HEAD".', 'bad']]]
  ] },
  '3-5': { title: 'Who has the newest version?', intro: 'You and Priya both commit to main.', stops: ['You', 'GitHub', 'Priya', 'Result'], runs: [
    ['Pull first', [[2, 'I push my commit.'], [1, 'I have the commit of Priya.'], [0, 'I pull. Then I push my own commit.'], [3, 'GitHub has both commits.', 'good']]],
    ['Push is rejected', [[2, 'I push my commit.'], [0, 'I push too, without a pull.'], [1, 'Rejected: you do not have the newest commits.', 'bad'], [0, 'I pull, and push again.'], [3, 'GitHub has both commits.', 'good']]],
    ['Push with force', [[2, 'I push my commit.'], [0, 'I use git push --force.'], [1, 'I replace the history with yours.', 'bad'], [3, 'The commit of Priya is gone from GitHub.', 'bad']]]
  ] },
  '3-6': { title: 'One forgotten letter', intro: 'A link on the shop page has a typing mistake.', stops: ['Author', 'Pull request', 'Reviewer', 'main'], runs: [
    ['With a review', [[0, 'I push my branch.'], [1, 'Here is what changes, and why.'], [2, 'The link says /menoo. Is that right?'], [0, 'No! I push a repair to the same branch.'], [2, 'Approved.', 'good'], [3, 'Only the good version arrives.', 'good']]],
    ['Directly to main', [[0, 'It is only a small change. I push to main.'], [3, 'The page has a broken link.', 'bad'], [0, 'A customer tells me the next day.', 'bad']]],
    ['main is protected', [[0, 'I push to main.'], [3, 'Refused. Please use a pull request.'], [1, 'You make a branch and open a pull request.', 'good']]]
  ] },
  '3-7': { title: 'Three o\'clock in the morning', intro: 'The shop is down. The person on call joined last week.', stops: ['Alarm', 'Person on call', 'Runbook', 'Shop'], runs: [
    ['With a good runbook', [[0, 'The page does not open.'], [2, 'Step 1: systemctl status chaicart'], [1, 'It says "failed", as in the runbook.'], [2, 'Step 2: start it, and expect 200 OK.'], [3, 'The page is back after four minutes.', 'good']]],
    ['Without one', [[0, 'The page does not open.'], [1, 'Which server is it? What is the name of the service?', 'bad'], [2, '"Ask Ravi." Ravi is on a plane.', 'bad'], [3, 'The page is back after two hours.', 'bad']]]
  ] }
});
