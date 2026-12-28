/* Stage 11: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '11-1': { title: 'Which window do you close first?', intro: 'You have one hour before you leave the house.', stops: ['Thief', 'House', 'You'], runs: [
    ['With a list', [[2, 'What is valuable? The gold.'], [2, 'Which way in is easy? The open window.'], [1, 'Click. Window closed.', 'good'], [0, 'Too much work. I go on.', 'good']]],
    ['Without a list', [[2, 'I paint the fence. It looks strong!'], [1, 'My window is still open...', 'bad'], [0, 'Thank you very much.', 'bad']]]
  ] },
  '11-2': { title: 'The postcard with the door code', intro: 'Ravi wrote the code of the door on a postcard.', stops: ['Ravi', 'Git history', 'Stranger', 'Door'], runs: [
    ['Only deleted', [[0, 'I delete the line. All good!'], [1, 'I still have the old page.'], [2, 'I read it: 4711.', 'bad'], [3, 'Welcome!', 'bad']]],
    ['Rotated', [[0, 'I change the lock first.'], [1, 'I still have the old page.'], [2, 'I read it: 4711.'], [3, 'Wrong code. Go away.', 'good']]],
    ['With a hook', [[0, 'git commit'], [1, 'Stop! This looks like a key.', 'good'], [0, 'Oh. Thank you.', 'good']]]
  ] },
  '11-3': { title: 'The card of the hotel', intro: 'Each program gets a card for one door.', stops: ['Program', 'OpenBao', 'Drawer "shop"', 'Drawer "bank"'], runs: [
    ['The right door', [[0, 'Here is my card.'], [1, 'You may read "shop".'], [2, 'Here is the token.', 'good']]],
    ['The wrong door', [[0, 'I would like to see "bank".'], [1, '403. Not with this card.', 'good'], [3, 'I stay closed.', 'good']]],
    ['Two hours later', [[0, 'Here is my card again.'], [1, 'It ended an hour ago.'], [0, 'Then a thief cannot use it either.', 'good']]]
  ] },
  '11-4': { title: 'The strange name on the card', intro: 'The assistant reads your name aloud.', stops: ['Guest', 'Script', 'Database'], runs: [
    ['Data and command mixed', [[0, "x'; DELETE FROM menu; --"], [1, 'I put it into the command.', 'bad'], [2, 'All right. The menu is empty.', 'bad']]],
    ['With an allow list', [[0, "x'; DELETE FROM menu; --"], [1, 'Only small letters, please.', 'good'], [2, 'I heard nothing.', 'good']]],
    ['With a parameter', [[0, "x'; DELETE FROM menu; --"], [1, 'Command here, value there.'], [2, 'No chai has this name. 0 rows.', 'good']]]
  ] },
  '11-5': { title: 'The bag of spices', intro: 'The news says: one spice is poisoned.', stops: ['News', 'Your list', 'Kitchen'], runs: [
    ['With a list of ingredients', [[0, 'PyYAML 5.3.1 is dangerous!'], [1, 'Yes, in the report tool.'], [2, 'New bag, done in ten minutes.', 'good']]],
    ['Without a list', [[0, 'PyYAML 5.3.1 is dangerous!'], [1, 'I do not exist.', 'bad'], [2, 'Then we must look everywhere...', 'bad']]],
    ['A tag was moved', [[0, 'Scanner "v1" now contains bad code!'], [2, 'We use the commit number, not "v1".'], [1, 'Nothing has changed for us.', 'good']]]
  ] },
  '11-6': { title: 'Change the lock without locking yourself out', intro: 'The server is 500 km away.', stops: ['Terminal 1', 'Server', 'Terminal 2'], runs: [
    ['Safe', [[0, 'sshd -t: no mistake.'], [1, 'New rules are loaded.'], [2, 'I can log in with my key.', 'good'], [0, 'Now I may close.', 'good']]],
    ['In a hurry', [[0, 'ufw enable!'], [1, 'All doors closed. Also SSH.', 'bad'], [2, 'Connection timed out.', 'bad'], [0, 'Oh no.', 'bad']]],
    ['The robot', [[2, 'Password 1? 2? 3? 4?', 'bad'], [1, 'Fail2ban: one hour outside.', 'good']]]
  ] }
});
