/* Stage 7: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '7-1': { title: 'The forgotten server', intro: 'Ravi rents a server on Monday, only for an hour.', stops: ['Ravi', 'AWS', 'Budget', 'Bill'], runs: [
    ['Without a budget', [[0, 'Test done. I close the laptop.'], [1, 'The server still runs. I count every second.'], [2, 'I do not exist.', 'bad'], [3, 'A surprise at the end of the month!', 'bad']]],
    ['With a budget', [[0, 'I set a budget of 5 dollars first.'], [1, 'The server still runs.'], [2, 'Half of it is spent. I send an e-mail.', 'good'], [0, 'Oh! I delete the server today.', 'good']]],
    ['With the pretend AWS', [[0, 'My endpoint is 127.0.0.1.'], [1, 'I am Moto, on your own computer.'], [3, '0 dollars. Always.', 'good']]]
  ] },
  '7-2': { title: 'May I?', intro: 'AWS asks its rules before each action.', stops: ['Priya', 'Rules', 'Bucket'], runs: [
    ['Read the menu', [[0, 's3:GetObject menu.txt'], [1, 'Allow: your group may read this bucket.', 'good'], [2, 'Here is the menu.', 'good']]],
    ['Delete the menu', [[0, 's3:DeleteObject menu.txt'], [1, 'No rule allows it. So the answer is no.', 'bad'], [2, 'I still have the menu.', 'good']]],
    ['Allow and Deny together', [[0, 'My policy says Allow for everything!'], [1, 'Another one says Deny for DeleteBucket. Deny wins.', 'bad'], [2, 'I stay.', 'good']]]
  ] },
  '7-3': { title: 'Deleted, but not lost', intro: 'Meena deletes the price list by mistake.', stops: ['Meena', 'Bucket', 'Old versions'], runs: [
    ['With versioning', [[0, 'aws s3 rm prices.csv. Oh no!'], [1, 'I put a delete marker on top.'], [2, 'I am still here, below it.', 'good'], [0, 'I remove the marker.'], [1, 'prices.csv is back.', 'good']]],
    ['Without versioning', [[0, 'aws s3 rm prices.csv. Oh no!'], [1, 'Deleted.', 'bad'], [2, 'I do not exist.', 'bad']]],
    ['A link for five minutes', [[0, 'I send a presigned URL to a customer.'], [1, 'The signature is right, 2 minutes old. Here you are.', 'good'], [1, 'Now it is 6 minutes old. 403.', 'bad']]]
  ] },
  '7-4': { title: 'Who gets through?', intro: 'Three visitors try to reach a part of the shop.', stops: ['Internet', 'web (80)', 'app (8000)', 'db (5432)'], runs: [
    ['A customer', [[0, 'I want the menu, port 80.'], [1, 'Everybody may enter here.', 'good'], [2, 'You come from the group web. Welcome.', 'good'], [3, 'You come from the group app. Here is the menu.', 'good']]],
    ['An attacker', [[0, 'I want the database, port 5432.'], [3, 'No way from the internet. And you are not in the group app.', 'bad'], [0, 'I wait, and get no answer.', 'good']]],
    ['A dangerous rule', [[0, 'I want the database, port 5432.'], [3, 'My rule says 0.0.0.0/0, and somebody gave me a public address.', 'bad'], [0, 'Thank you for the orders of all customers!', 'bad']]]
  ] },
  '7-5': { title: 'A server gets its instructions', intro: 'How does a new server learn its work?', stops: ['You', 'New server', 'Image store', 'Shop'], runs: [
    ['With user data', [[0, 'run-instances with user-data.sh'], [1, 'First start: I install Docker.'], [2, 'Here is the image of the shop.'], [3, 'I answer. Nobody had to sign in.', 'good']]],
    ['By hand', [[0, 'I sign in and type 14 commands.'], [1, 'You forgot number 9.', 'bad'], [3, 'I do not answer.', 'bad']]],
    ['Repair or replace?', [[1, 'Something is wrong with me.', 'bad'], [0, 'I repair the script, and start a new one.'], [1, 'I am the new one. Clean and healthy.', 'good'], [3, 'I answer again.', 'good']]]
  ] },
  '7-6': { title: 'The festival night', intro: 'At 18:00 the sale begins.', stops: ['Visitors', 'Load balancer', 'Server 1', 'Server 2', 'Group'], runs: [
    ['A server breaks', [[0, 'Many of us are here!'], [2, 'I am broken.', 'bad'], [1, 'No answer on /health. I send all to server 2.'], [3, 'I work alone for a moment.'], [4, 'I want two. I start a new one.', 'good']]],
    ['It gets busy', [[0, 'We are 20,000 now!'], [2, '80 percent busy.'], [3, '80 percent busy.'], [4, 'My goal is 50. I start servers 3 and 4.', 'good'], [1, 'I share the visits between four.', 'good']]],
    ['Only one server', [[0, 'We are 20,000 now!'], [2, 'I am the only one ... too much ...', 'bad'], [0, 'The shop is closed. We go somewhere else.', 'bad']]]
  ] },
  '7-7': { title: 'The wrong DELETE', intro: '15:02. Ravi deletes all orders by mistake.', stops: ['Ravi', 'Database', 'Second copy', 'Backup'], runs: [
    ['Hope for Multi-AZ', [[0, 'DELETE FROM orders;'], [1, '4,212 rows deleted.'], [2, 'I copy each change at once. My orders are gone too.', 'bad']]],
    ['Use the backup', [[0, 'DELETE FROM orders;'], [1, '4,212 rows deleted.'], [3, 'I can go back to 15:02:00, as a new database.', 'good'], [0, 'I copy the orders back.', 'good']]],
    ['The machine breaks', [[1, 'My disk is broken.', 'bad'], [2, 'I take over in a minute or two. Nothing is lost.', 'good']]]
  ] },
  '7-8': { title: 'Pay only for the call', intro: 'The shop needs a bill added up.', stops: ['Customer', 'AWS', 'Function', 'Cost'], runs: [
    ['The first call', [[0, '2 masala, 1 lemon'], [1, 'No copy is ready. I prepare one.'], [2, 'The total is 65.', 'good'], [3, 'Some milliseconds.', 'good']]],
    ['Ten calls at once', [[0, 'Ten orders!'], [1, 'I start ten copies.'], [2, 'Ten answers.', 'good'], [3, 'Ten times some milliseconds.', 'good']]],
    ['At night', [[0, '(asleep)'], [1, 'I remove all copies.'], [3, 'Nothing.', 'good']]]
  ] },
  '7-9': { title: 'The flood', intro: 'The data centres in Mumbai do not answer any more.', stops: ['Mumbai', 'Singapore', 'Priya', 'Customers'], runs: [
    ['Backup next door', [[0, 'I have the shop and all backups.'], [0, 'I am under water.', 'bad'], [2, 'My backups were there too.', 'bad'], [3, 'My order is lost?', 'bad']]],
    ['Backup far away', [[0, 'I am under water.', 'bad'], [1, 'I have the copy from 02:00.'], [2, 'Checksum OK. Restored in 2 hours.', 'good'], [3, 'We are back. Only the orders since 02:00 are missing.']]],
    ['Never tested', [[0, 'I am under water.', 'bad'], [1, 'I have 1,000 files.'], [2, 'All of them are empty. Nobody ever looked.', 'bad']]]
  ] },
  '7-10': { title: 'Where does the money go?', intro: 'The shop was "deleted". The bill says something else.', stops: ['Bill', 'Mumbai', 'Singapore'], runs: [
    ['Look in one region', [[1, 'Nothing is left here.', 'good'], [0, 'Still 32.85 dollars this month.', 'bad']]],
    ['Look in each region', [[0, 'I name the region: Singapore.'], [1, 'Nothing is left here.', 'good'], [2, 'I still have a NAT gateway.', 'bad'], [2, 'Now it is deleted.', 'good'], [0, 'From tomorrow: 0.', 'good']]]
  ] }
});
