/* Stage 13: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '13-1': { title: 'One plate or thirty pots?', intro: 'A guest wants to taste what you can cook.', stops: ['You', 'Table', 'Guest'], runs: [
    ['Thirty half-cooked pots', [[0, 'Look, I started everything!'], [1, 'Raw. Raw. Burnt. Raw.', 'bad'], [2, 'Thank you, I am full.', 'bad']]],
    ['One plate', [[0, 'Only soup. But finished.'], [1, 'Warm, complete, with a spoon.'], [2, 'Very good! Why the lemon?', 'good'], [0, 'I can explain that.', 'good']]]
  ] },
  '13-2': { title: 'One minute in front of the window', intro: 'A person from a company opens your link.', stops: ['Your page', 'Reader', 'Inbox'], runs: [
    ['Only a list of tools', [[0, 'Docker K8s AWS Helm Jenkins!!!'], [1, 'And what does it do?', 'bad'], [2, 'Tab closed.', 'bad']]],
    ['Clear and honest', [[0, 'A learning project: a small shop.'], [1, 'Ah! And the image got smaller, nice.'], [2, 'Invitation to a talk.', 'good']]]
  ] },
  '13-3': { title: 'Fresh fish or fish from a can', intro: 'ChaiCart stands on the resume. But where?', stops: ['Resume', 'Interviewer', 'Result'], runs: [
    ['Under "Jobs"', [[0, 'DevOps Engineer at ChaiCart'], [1, 'How many colleagues did you have?'], [2, 'Silence. The talk is over.', 'bad']]],
    ['Under "Learning projects"', [[0, 'Learning project ChaiCart'], [1, 'How did you make the image smaller?'], [2, 'A good talk about real work.', 'good']]]
  ] },
  '13-4': { title: 'The slips in the kitchen', intro: 'Three orders hang on the board.', stops: ['Board', 'Asha', 'Guest'], runs: [
    ['Everything at once', [[0, 'Order 1, 2 and 3'], [1, 'I start all three!'], [2, 'Nothing is ready yet...', 'bad']]],
    ['One after the other', [[0, 'Order 1'], [1, 'Finished. Next one, please.'], [2, 'Thank you, that was quick!', 'good'], [0, 'Order 2', 'good']]]
  ] },
  '13-5': { title: 'The bell at 3 o\'clock', intro: 'The shop is down.', stops: ['Phone', 'You', 'Shop', 'Team'], runs: [
    ['With panic', [[0, 'ShopDown!'], [1, 'Restart this! And that! And that!'], [2, 'Now it is even worse.', 'bad'], [3, 'Who is working on it?', 'bad']]],
    ['Calm', [[0, 'ShopDown!'], [1, 'Ack. What do guests see?'], [3, '"I look at it. Next message in 15 minutes."', 'good'], [2, 'Database started. Menu is back.', 'good']]],
    ['No idea', [[0, 'ShopDown!'], [1, '20 minutes. I do not find it.'], [3, 'Good that you call. I help.', 'good']]]
  ] },
  '13-6': { title: 'The driving licence', intro: 'A company looks for a driver.', stops: ['You', 'Company'], runs: [
    ['Four licences, never driven', [[0, 'Look, four licences!'], [1, 'Please drive around the corner.'], [0, 'Hmm. Where is the key?', 'bad']]],
    ['One licence and practice', [[0, 'One licence, and I drive each day.'], [1, 'Please drive around the corner.'], [0, 'Of course.', 'good'], [1, 'When can you start?', 'good']]]
  ] },
  '13-7': { title: 'Thinking aloud', intro: 'Live task: the page does not work.', stops: ['Interviewer', 'You', 'Server'], runs: [
    ['Silent', [[0, 'What are you doing now?'], [1, '...'], [0, 'I cannot see how you think.', 'bad']]],
    ['Aloud', [[1, 'I check whether nginx runs, because the port is closed.'], [2, 'inactive'], [1, 'It is stopped. I check the settings before I start it.'], [0, 'I like how you work.', 'good']]]
  ] }
});
