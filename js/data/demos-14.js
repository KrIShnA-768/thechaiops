/* Stage 14: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '14-1': { title: 'The recipe and the lunch box', intro: 'Asha brings a program to a small server.', stops: ['Laptop', 'Way', 'Server'], runs: [
    ['A Python script', [[0, 'Here is my recipe!'], [1, 'healthcheck.py'], [2, 'I have no cook. (No Python)', 'bad']]],
    ['A Go program', [[0, 'go build: cooked and packed.'], [1, 'health'], [2, 'Open the box, eat. It runs!', 'good']]],
    ['Something is not used', [[0, 'I pack an extra spoon.'], [1, 'Go: "spoon" imported and not used', 'bad'], [0, 'Fine, I take it out.', 'good']]]
  ] },
  '14-2': { title: 'The form and its photocopy', intro: 'Chai shall cost 5 rupees more.', stops: ['Asha', 'Colleague', 'Drawer'], runs: [
    ['A copy', [[0, 'Here is a copy of the form.'], [1, 'I write 25 on my copy.'], [2, 'The real form still says 20.', 'bad']]],
    ['A pointer', [[0, 'The form lies in drawer 3.'], [1, 'I go there and write 25.'], [2, 'Now it says 25.', 'good']]],
    ['An error is an answer', [[0, 'How much is pizza?'], [1, 'Nothing found, and here is why.', 'good'], [0, 'Good that I looked at err.', 'good']]]
  ] },
  '14-3': { title: 'The night guard', intro: 'He knocks at each door of the list.', stops: ['Guard', 'Door', 'Lamp'], runs: [
    ['All is good', [[0, 'Knock knock!'], [1, '200: here I am!'], [2, 'Green (code 0)', 'good']]],
    ['A bad answer', [[0, 'Knock knock!'], [1, '404: this room is empty.'], [2, 'Red (code 1)', 'bad']]],
    ['Nobody answers, no timeout', [[0, 'Knock knock!'], [1, '...'], [0, 'I stand here since Tuesday.', 'bad']]],
    ['Nobody answers, with timeout', [[0, 'Knock knock!'], [1, '...'], [0, '3 seconds are over. Next door!', 'good'], [2, 'Red (code 1)', 'good']]]
  ] },
  '14-4': { title: 'Three pots on the stove', intro: 'Three guests want chai. One pot needs 5 minutes.', stops: ['Cook', 'Stove', 'Guests'], runs: [
    ['One after the other', [[0, 'First pot...'], [1, 'Second pot... third pot...'], [2, '15 minutes!', 'bad']]],
    ['go, but nobody waits', [[0, 'All pots on! Bye!'], [1, 'Still cold.'], [2, 'Empty cups.', 'bad']]],
    ['go and WaitGroup', [[0, 'All pots on! I wait.'], [1, 'One, two, three: ready.'], [2, '5 minutes. Thank you!', 'good']]],
    ['Deadlock', [[0, 'I give it to you when you come.'], [2, 'I come when you give it.'], [1, 'Nobody moves.', 'bad']]]
  ] },
  '14-5': { title: 'Send the box, not the kitchen', intro: 'The checker goes into a container.', stops: ['Tests', 'Image', 'Shop'], runs: [
    ['The whole kitchen', [[1, 'Go, shell and tools: 240 MB'], [2, 'Slow to load, much to attack.', 'bad']]],
    ['Only the box', [[0, 'All cases are green.', 'good'], [1, 'One file: about 5 MB', 'good'], [2, 'Here in one second!', 'good']]],
    ['Something is forgotten', [[0, 'Green.'], [1, 'No certificates inside.'], [2, 'https? I trust nobody.', 'bad'], [1, 'I copy ca-certificates.crt.', 'good']]]
  ] }
});
