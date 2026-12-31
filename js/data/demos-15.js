/* Stage 15: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '15-1': { title: 'The vegetable basket', intro: 'Before you cook, you look into the basket.', stops: ['Basket', 'Table', 'Pot'], runs: [
    ['Cook at once', [[0, 'Here are my vegetables!'], [2, 'All in. Fire on!'], [2, 'What is this taste? A rotten tomato.', 'bad']]],
    ['Look first', [[0, 'Here are my vegetables!'], [1, '5 of 365 are bad. I take them out.', 'good'], [2, 'Now I can cook.', 'good']]],
    ['Fill the hole with 0', [[0, 'One thermometer was broken.'], [1, 'I write 0 degrees.'], [2, 'Ice in May? I learn nonsense.', 'bad']]]
  ] },
  '15-2': { title: 'The old tea seller', intro: 'He has seen 288 days. How good is he with new ones?', stops: ['Old days', 'Model', 'New days'], runs: [
    ['Learn and test', [[0, '288 days, with the right answer.'], [1, 'One degree more, five cups less.'], [2, 'Wrong by 7.5 cups. Good!', 'good']]],
    ['The simple guess', [[1, 'I always say the average.'], [2, 'Wrong by 35.7 cups.', 'bad']]],
    ['Learned by heart', [[0, 'I know all 288 days exactly.'], [1, 'Perfect with the old ones!'], [2, 'This day was not in my book...', 'bad']]],
    ['Secret looked up', [[1, 'I also see the money of the day.'], [2, 'Nearly perfect!'], [2, 'But tomorrow has no money yet.', 'bad']]]
  ] },
  '15-3': { title: 'Grandmother and the recipe book', intro: 'The dal is wonderful. Can somebody else cook it?', stops: ['Recipe', 'Cook', 'Taster'], runs: [
    ['A little of this', [[0, 'Until it looks right.'], [1, 'My dal is quite different.', 'bad']]],
    ['Exact recipe', [[0, 'Versions, seed, data, script.'], [1, 'Same as yours!', 'good'], [2, 'Under 12. It may go out.', 'good']]],
    ['Move the limit', [[1, 'It is wrong by 14 cups.'], [2, 'The limit is 12. Stop!', 'bad'], [1, 'Then I look for the reason.', 'good']]]
  ] },
  '15-4': { title: 'The cloakroom', intro: 'The coat is heavy. The number fits into your pocket.', stops: ['Pocket (Git)', 'Counter (DVC)', 'Storage'], runs: [
    ['Give in the coat', [[1, 'dvc add: here is your number.'], [0, 'e24a... The note is in Git.'], [2, 'dvc push: the coat hangs here.', 'good']]],
    ['Back to Monday', [[0, 'git checkout: the old number.'], [1, 'dvc checkout: one moment...'], [0, 'My coat from Monday!', 'good']]],
    ['Push forgotten', [[0, 'I have the number.'], [2, 'There is no such coat here.', 'bad'], [1, 'Meera, please: dvc push!', 'good']]]
  ] },
  '15-5': { title: 'The card with the gold pin', intro: 'Each try gets a card. The best one gets a pin.', stops: ['Tries', 'Shelf', 'Shop'], runs: [
    ['Three tries', [[0, '7.5, 8.9 and 9.1 cups.'], [1, 'Version 1 gets the pin.', 'good'], [2, 'I ask only for the champion.', 'good']]],
    ['Without a book', [[0, 'Was it number 9 or 11?'], [2, 'model_final_REALLY.joblib', 'bad']]],
    ['A flop', [[2, 'Version 7 says strange things.', 'bad'], [1, 'The pin goes back to version 6.'], [2, 'All good again.', 'good']]]
  ] },
  '15-6': { title: 'The counter with a bell', intro: 'Everybody can ask now.', stops: ['Website', 'Door', 'Model'], runs: [
    ['A good question', [[0, '18 degrees, weekend.'], [1, 'Possible. Come in.'], [2, '246 cups.', 'good']]],
    ['An impossible one', [[0, '180 degrees today!'], [1, '422: at most 55, please.', 'good']]],
    ['Without a door keeper', [[0, '180 degrees today!'], [2, '0 cups. I am quite sure.', 'bad']]]
  ] },
  '15-7': { title: 'The taster in the kitchen', intro: 'Every pot goes past him.', stops: ['Push', 'Training', 'Gate'], runs: [
    ['A good change', [[0, 'Asha changes the code.'], [1, 'Trained on an empty computer.'], [2, '7.5 is under 12. Go!', 'good']]],
    ['A bad change', [[0, 'The temperature is left out.'], [1, 'Trained.'], [2, 'Too many cups wrong. Stop!', 'bad']]],
    ['Monday, 3 o\'clock', [[0, 'Nobody changed the code.'], [1, 'But there is new data.'], [2, 'Tested again. All good.', 'good']]]
  ] },
  '15-8': { title: 'Two tea sellers, one counter', intro: 'Both have the same recipe book.', stops: ['Guests', 'Counter', 'Sellers'], runs: [
    ['A new recipe', [[2, 'One learns, one serves.'], [1, 'Then they change places.'], [0, 'I noticed nothing.', 'good']]],
    ['Open too early', [[1, 'The sign says: open.'], [2, 'I am still reading the book!'], [0, 'Error 502.', 'bad']]],
    ['Too little room', [[2, 'I need 150 MB.'], [1, 'You get 50.'], [2, 'OOMKilled.', 'bad']]]
  ] },
  '15-9': { title: 'The old street map', intro: 'It was perfect when it was printed.', stops: ['World', 'Model', 'Meena'], runs: [
    ['Nobody looks', [[0, 'A coffee shop opens.'], [1, '200 cups, as always.'], [2, '60 cups thrown away.', 'bad']]],
    ['With a check', [[0, 'A coffee shop opens.'], [1, 'Wrong by 57.9 cups: ALARM!'], [2, 'We train again: 7.1 cups.', 'good']]],
    ['Broken thermometer', [[0, '71 degrees in January.'], [1, 'ALARM!'], [2, 'Repair the data, not the model.', 'good']]]
  ] },
  '15-10': { title: 'The empty wedding hall', intro: 'The clock runs, also without guests.', stops: ['You', 'Endpoint', 'Bill'], runs: [
    ['Forgotten', [[0, 'Test done. Good weekend!'], [1, 'I wait for questions...'], [2, 'Every hour, day and night.', 'bad']]],
    ['Key given back', [[0, 'Test done.'], [1, 'delete-endpoint: I am gone.'], [2, 'The clock stands still.', 'good']]],
    ['Ten questions a day', [[0, 'I need it only now and then.'], [1, 'A service that sleeps in between.', 'good'], [2, 'Nearly nothing.', 'good']]]
  ] }
});
