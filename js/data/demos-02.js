/* Stage 2: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '2-1': { title: 'Can the web server talk to the database?', intro: 'The web server is 192.168.56.10/24. It wants to send a message.', stops: ['Web server', 'Compare', 'Gateway', 'Database'], runs: [
    ['Database at 192.168.56.20', [[0, 'I have a message for 192.168.56.20.'], [1, 'The first three numbers are equal. Same subnet.'], [3, 'The message goes there directly.', 'good']]],
    ['Database at 10.0.5.20', [[0, 'I have a message for 10.0.5.20.'], [1, 'The first three numbers are different. Another network.'], [2, 'The gateway takes the message and passes it on.'], [3, 'It arrives, with one stop on the way.', 'good']]],
    ['Typing mistake: 192.168.65.20', [[0, 'I have a message for 192.168.65.20.'], [1, 'Not my subnet, because someone typed 65 and not 56.'], [2, 'The gateway does not know this network.', 'bad'], [0, 'No answer. Read the address slowly.', 'bad']]]
  ] },
  '2-2': { title: 'Three knocks on the door', intro: 'A browser wants the shop page on port 8080.', stops: ['Browser', 'Network', 'Port 8080', 'Program'], runs: [
    ['It works', [[0, 'Hello, 192.168.56.10, port 8080?'], [1, 'The machine is found.'], [2, 'A program listens here.'], [3, 'Here is your page.', 'good']]],
    ['Connection refused', [[0, 'Hello, port 8080?'], [1, 'The machine is found.'], [2, 'Nobody listens here. The machine says no at once.', 'bad'], [3, 'The program is stopped. Start it.']]],
    ['Connection timed out', [[0, 'Hello, port 8080?'], [1, 'A firewall drops the message without a word.', 'bad'], [0, 'Still waiting after 30 seconds. Then the browser gives up.', 'bad']]]
  ] },
  '2-3': { title: 'Where is chaicart.example?', intro: 'The shop moves to a new server.', stops: ['Customer', 'Resolver', 'DNS record', 'Server'], runs: [
    ['First visit', [[0, 'Where is chaicart.example?'], [1, 'I do not know yet. I will ask.'], [2, 'The A record says 203.0.113.10.'], [3, 'The page opens. The resolver remembers the answer.', 'good']]],
    ['Move with a long TTL', [[2, 'You change the record to the new server.'], [1, 'I still remember the old address for 24 hours.'], [3, 'The old server is already off.', 'bad'], [0, 'Some customers see an error all day.', 'bad']]],
    ['Move with a plan', [[2, 'Two days before, you lower the TTL to 5 minutes.'], [2, 'You change the record. The old server keeps running.'], [1, 'After 5 minutes I ask again and get the new address.'], [3, 'Everyone arrives at the new server.', 'good']]]
  ] },
  '2-4': { title: 'Free Wi-Fi at the station', intro: 'A customer orders chai and types a phone number. Someone else on the Wi-Fi is curious.', stops: ['Customer', 'Wi-Fi', 'Curious person', 'Shop'], runs: [
    ['With HTTP', [[0, 'Sends the phone number as plain text.'], [1, 'It passes through the air.'], [2, 'I can read the name and the number.', 'bad'], [3, 'The order arrives. Nobody noticed the reader.', 'bad']]],
    ['With HTTPS', [[0, 'Checks the certificate, then encrypts the data.'], [1, 'It passes through the air.'], [2, 'I see only scrambled text.'], [3, 'The shop decrypts the order. The number stayed secret.', 'good']]]
  ] },
  '2-5': { title: 'Turn on the firewall', intro: 'You are connected to a distant server through SSH.', stops: ['You', 'Rules', 'Firewall', 'Next login'], runs: [
    ['The right order', [[1, 'First you allow SSH, port 80 and port 443.'], [2, 'Then you turn the firewall on.'], [3, 'A second terminal connects without a problem.', 'good'], [0, 'Only now do you close the first one.']]],
    ['SSH forgotten', [[1, 'You allow port 80 only.'], [2, 'You turn the firewall on.'], [3, 'The new login times out.', 'bad'], [0, 'You are outside, and the key is inside.', 'bad']]]
  ] },
  '2-6': { title: 'Change the settings of a busy website', intro: 'Two hundred customers are shopping. You must change one line.', stops: ['Edit', 'nginx -t', 'Reload', 'Customers'], runs: [
    ['Test first', [[0, 'You change the line, and forget the semicolon.'], [1, 'Test failed, line 4.'], [0, 'You add the semicolon. The test is good now.'], [2, 'Nginx reads the new settings while it runs.'], [3, 'Nobody noticed anything.', 'good']]],
    ['No test, and a restart', [[0, 'You change the line, and forget the semicolon.'], [2, 'You restart. Nginx stops, and cannot start again.', 'bad'], [3, 'Two hundred customers see an error.', 'bad'], [1, 'Now you run the test and find the line.']]]
  ] },
  '2-7': { title: 'One copy crashes at noon', intro: 'Customers keep coming.', stops: ['Customer', 'Nginx', 'App 8001', 'App 8002'], runs: [
    ['Both are healthy', [[0, 'May I see the menu?'], [1, 'Next in turn: 8001.'], [2, 'Here is the menu.', 'good'], [1, 'The next customer goes to 8002.'], [3, 'Here is the menu.', 'good']]],
    ['8001 crashes', [[2, 'The program stops.', 'bad'], [0, 'May I see the menu?'], [1, '8001 does not answer. I try 8002.'], [3, 'Here is the menu. The customer noticed nothing.', 'good']]],
    ['Only one copy', [[2, 'The program stops.', 'bad'], [0, 'May I see the menu?'], [1, 'There is nobody behind me: 502 Bad Gateway.', 'bad']]]
  ] },
  '2-8': { title: 'Is this really ChaiCart?', intro: 'The browser checks the certificate before it shows the page.', stops: ['Browser', 'Name', 'Dates', 'Signature'], runs: [
    ['A good certificate', [[0, 'I want https://shop.example.com.'], [1, 'The certificate has the same name.'], [2, 'It is valid today.'], [3, 'A trusted authority signed it. The page opens.', 'good']]],
    ['It ended yesterday', [[0, 'I want https://shop.example.com.'], [1, 'The name is right.'], [2, 'The end date was yesterday.', 'bad'], [0, 'I show a warning. Most customers leave.', 'bad']]],
    ['Self-signed', [[0, 'I want https://chaicart.test.'], [1, 'The name is right.'], [2, 'The dates are fine.'], [3, 'It signed itself. I cannot check who that is.', 'bad'], [0, 'On your own practice server, this is expected.']]]
  ] },
  '2-9': { title: 'Two web servers want port 80', intro: 'Nginx is running. You install Apache.', stops: ['Nginx', 'Port 80', 'Apache', 'Port 8081'], runs: [
    ['Both want the same port', [[0, 'I use port 80.'], [2, 'I want port 80 too.'], [1, 'Address already in use.', 'bad'], [2, 'I cannot start.', 'bad']]],
    ['Each has its own', [[0, 'I use port 80.'], [2, 'My settings now say 8081.'], [3, 'This port is free.'], [2, 'I am running. You can compare us now.', 'good']]]
  ] },
  '2-10': { title: 'Two orders in the same second', intro: 'Asha and Ravi order at the same moment.', stops: ['Asha', 'Ravi', 'Storage', 'Result'], runs: [
    ['Text file', [[0, 'My program reads the file with 6 orders.'], [1, 'Mine reads the same 6 orders.'], [2, 'Asha saves 7 lines. Then Ravi saves his own 7 lines over them.', 'bad'], [3, 'Asha\'s order is gone.', 'bad']]],
    ['Database', [[0, 'INSERT my order.'], [1, 'INSERT mine.'], [2, 'The database handles both, and gives them the ids 7 and 8.'], [3, 'Eight orders. Nothing is lost.', 'good']]],
    ['A spelling mistake', [[1, 'INSERT an order for "massala".'], [2, 'There is no such product. Refused.'], [3, 'The data stays clean, and the program shows a clear error.', 'good']]]
  ] },
  '2-11': { title: 'The report tool has a bug', intro: 'It should count the orders. By mistake it sends DELETE.', stops: ['Report tool', 'Rights', 'Orders', 'Result'], runs: [
    ['It may only read', [[0, 'DELETE FROM orders'], [1, 'reporter has only SELECT. Permission denied.'], [2, 'All orders are still here.'], [3, 'You see the error and repair the tool.', 'good']]],
    ['It uses the owner account', [[0, 'DELETE FROM orders'], [1, 'The owner may do everything.', 'bad'], [2, 'The table is empty.', 'bad'], [3, 'You hope that last night\'s backup works.', 'bad']]]
  ] },
  '2-12': { title: 'Festival day', intro: 'A thousand people open the menu each minute, and many of them order.', stops: ['Customer', 'Shop', 'Cache and queue', 'Slow part'], runs: [
    ['No cache, no queue', [[0, 'Show me the menu.'], [1, 'I ask the database again, for the thousandth time.'], [3, 'The database is tired. The email service is slow too.', 'bad'], [0, 'The page needs 12 seconds. I leave.', 'bad']]],
    ['With a cache', [[0, 'Show me the menu.'], [1, 'Is it in the cache?'], [2, 'Yes. Here is the copy from 20 seconds ago.'], [0, 'The menu opens at once.', 'good']]],
    ['With a queue', [[0, 'I order two masala.'], [1, 'Saved. I put the email in the queue.'], [2, 'One more job in the line.'], [0, 'I see "thank you" at once.', 'good'], [3, 'The email goes out a minute later.']]]
  ] }
});
