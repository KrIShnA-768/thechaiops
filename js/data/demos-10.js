/* Stage 10: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '10-1': { title: 'The chai is cold. Why?', intro: 'Three helpers know a part of the story.', stops: ['Guest', 'Metric', 'Trace', 'Log'], runs: [
    ['All three help', [[0, 'My menu does not load.', 'bad'], [1, '20 of 100 answers fail since 10:02.'], [2, 'The time is lost at the database.'], [3, '"the database does not answer"', 'good']]],
    ['Only "the container runs"', [[0, 'My menu does not load.', 'bad'], [1, 'I do not exist.'], [3, 'I say only: "started".', 'bad'], [0, 'Then I go to another shop.', 'bad']]]
  ] },
  '10-2': { title: 'The meter reader', intro: 'Prometheus walks through the street every five seconds.', stops: ['Prometheus', 'API', 'Server'], runs: [
    ['A normal round', [[0, 'Knock, knock. Your number?'], [1, 'Answers so far: 184.', 'good'], [2, 'Free memory: 2.2 GB.', 'good'], [0, 'Written down, with the time.']]],
    ['Nobody opens', [[0, 'Knock, knock?'], [1, '...', 'bad'], [0, 'I write: up = 0.'], [2, 'I am still here. 2.2 GB.', 'good']]]
  ] },
  '10-3': { title: 'Kilometre counter or speedometer?', intro: 'The same number, asked in two ways.', stops: ['Counter', 'rate()', 'You'], runs: [
    ['The bare number', [[0, '48,213 answers.'], [2, 'Is that good or bad?', 'bad']]],
    ['With rate', [[0, '48,213 now, 47,943 a minute ago.'], [1, '270 in 60 seconds: 4.5 per second.'], [2, 'As on every day. All is well.', 'good']]],
    ['After a restart', [[0, 'I begin at 0 again.'], [1, 'I see the jump, and count on.', 'good'], [2, 'No false alarm.', 'good']]]
  ] },
  '10-4': { title: 'The board on the wall', intro: 'It is 3 o\'clock at night. You have ten seconds.', stops: ['You', 'Board', 'Prometheus'], runs: [
    ['Four pictures', [[0, 'Is the shop well?'], [1, 'Requests: normal. Broken: 0%.', 'good'], [0, 'Good. Back to bed.', 'good']]],
    ['Forty pictures', [[0, 'Is the shop well?'], [1, 'Disk 7, queue 3, threads 12, cache...', 'bad'], [0, 'I do not know.', 'bad']]],
    ['A wrong address', [[1, 'I ask localhost:9090.'], [2, 'I live in another house!', 'bad'], [1, 'No data.', 'bad'], [0, 'http://prometheus:9090', 'good']]]
  ] },
  '10-5': { title: 'Shall I wake her?', intro: 'The porter decides when the bell rings.', stops: ['Shop', 'Prometheus', 'Alertmanager', 'You'], runs: [
    ['A short hiccup', [[0, 'I do not answer for 10 seconds.'], [1, 'pending. I wait.'], [0, 'I am back.', 'good'], [3, 'Zzz...', 'good']]],
    ['Really down', [[0, 'I am down.', 'bad'], [1, '30 seconds! firing.'], [2, 'One message, not twenty.'], [3, 'I have it.', 'good']]],
    ['Planned work', [[3, 'Silence for one hour: new server.'], [0, 'I am down.'], [1, 'firing.'], [2, 'I know. I stay quiet.', 'good']]]
  ] },
  '10-6': { title: 'The library with clear signs', intro: 'You look for one line among millions.', stops: ['Container', 'Alloy', 'Loki', 'You'], runs: [
    ['A line travels', [[0, '{"status": 500, ...}'], [1, 'Sign on it: service=api.'], [2, 'On the shelf "api".'], [3, '| json | status >= 500. Found!', 'good']]],
    ['A deleted container', [[0, 'I am deleted.', 'bad'], [2, 'Your lines are still with me.', 'good'], [3, 'Good that they were here.', 'good']]]
  ] },
  '10-7': { title: 'Parcel tracking for one request', intro: 'The menu needs 0.4 seconds. Who is slow?', stops: ['Request', 'Kitchen', 'Database'], runs: [
    ['With a trace', [[0, 'I start my watch.'], [1, 'With me you wait 400 ms.', 'bad'], [2, 'With me only 10 ms.', 'good'], [0, 'So: repair the kitchen.', 'good']]],
    ['Without a trace', [[0, 'I was slow.'], [1, 'It was the database!', 'bad'], [2, 'It was the kitchen!', 'bad'], [0, 'They argue until the evening.', 'bad']]]
  ] },
  '10-8': { title: 'Pocket money for mistakes', intro: '99.5% gives you 216 bad minutes per month.', stops: ['Budget', 'Developers', 'SRE'], runs: [
    ['Money left', [[0, '150 minutes are left.', 'good'], [1, 'May we bring the new menu?'], [2, 'Yes. Go!', 'good']]],
    ['All spent', [[0, '0 minutes are left.', 'bad'], [1, 'May we bring the new menu?'], [2, 'First we make the shop stable. We agreed on that.']]],
    ['It burns', [[0, 'I lose 2% in one hour!', 'bad'], [2, 'Alarm. We go back now.', 'good'], [0, 'Thank you.', 'good']]]
  ] },
  '10-9': { title: 'First the fire, then the report', intro: 'It is 22:12, and the bell rings.', stops: ['Bell', 'You', 'Guests'], runs: [
    ['Go back first', [[0, '25% of the answers are broken!', 'bad'], [1, 'I have it. What changed? A setting.'], [1, 'I go back to the old one.'], [2, 'The menu works again.', 'good'], [1, 'Tomorrow we write the review.', 'good']]],
    ['Search first', [[0, '25% of the answers are broken!', 'bad'], [1, 'Interesting. I read the code...'], [2, 'It is still broken. 40 minutes!', 'bad']]],
    ['Look for the guilty one', [[1, 'Who was it?!', 'bad'], [1, 'Nobody says anything.', 'bad'], [0, 'Next week I ring again.', 'bad']]]
  ] }
});
