/* Stage 5: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '5-1': { title: 'It works on my machine', intro: 'Priya gives the shop API to Ravi.', stops: ['Priya', 'What she sends', 'Ravi\'s laptop', 'Result'], runs: [
    ['Only the code', [[0, 'Here is app.py.'], [1, 'Only the program file.'], [2, 'I have Python 3.8. A package is missing.', 'bad'], [3, 'It fails. "But it works on my machine!"', 'bad']]],
    ['An image', [[0, 'Here is the image chaicart:1.0.'], [1, 'The code, Python 3.12 and all packages.'], [2, 'docker run. I install nothing else.'], [3, 'It works in the same way.', 'good']]],
    ['A virtual machine', [[0, 'Here is my whole machine.'], [1, 'It has its own Linux: 4 GB.'], [2, 'It starts for a minute.'], [3, 'It works, but it is big and slow.']]]
  ] },
  '5-2': { title: 'Which door leads to Nginx?', intro: 'Nginx listens on port 80 inside its container.', stops: ['curl', 'Server', 'Container', 'Nginx'], runs: [
    ['-p 8080:80', [[0, 'I ask port 8080 of the server.'], [1, '8080 leads to 80 inside.'], [2, 'Port 80, please.'], [3, 'Here is the page. 200', 'good']]],
    ['-p 80:8080', [[0, 'I ask port 80 of the server.'], [1, '80 leads to 8080 inside.'], [2, 'Nobody listens on 8080 here!', 'bad'], [0, 'Connection reset by peer.', 'bad']]],
    ['No -p at all', [[0, 'I ask port 8080 of the server.'], [1, 'There is no door with this number.', 'bad'], [3, 'I am running well, but nobody can reach me.'], [0, 'Connection refused.', 'bad']]]
  ] },
  '5-3': { title: 'One small change in app.py', intro: 'Only the price of lemon tea is new. How long does the build take?', stops: ['Change', 'Packages', 'Code', 'Time'], runs: [
    ['Packages first, code last', [[0, 'app.py is new.'], [1, 'requirements.txt is the same: CACHED.', 'good'], [2, 'I copy the new app.py.'], [3, 'Ready in 1 second.', 'good']]],
    ['Everything copied at once', [[0, 'app.py is new.'], [2, 'COPY . . is different now.'], [1, 'So I must install all packages again.', 'bad'], [3, 'Ready in 20 seconds. Every time.', 'bad']]],
    ['A new package', [[0, 'requirements.txt is new.'], [1, 'I install again. This is right.'], [2, 'And I copy the code again.'], [3, '20 seconds, but only this one time.', 'good']]]
  ] },
  '5-4': { title: 'A password in the wrong layer', intro: 'A file with a password gets into an image.', stops: ['Dockerfile', 'Layers', 'Registry', 'Stranger'], runs: [
    ['Copied, then deleted', [[0, 'COPY .env, and then RUN rm .env'], [1, 'Layer 3 has the file. Layer 4 only hides it.', 'bad'], [2, 'I store all layers.'], [3, 'I open layer 3 and read the password.', 'bad']]],
    ['With .dockerignore', [[0, '.env stays out of the build.'], [1, 'No layer has the file.', 'good'], [2, 'I store the image.'], [3, 'I find no password.', 'good']]],
    ['It already happened', [[2, 'The old image was here for one hour.', 'bad'], [3, 'Maybe somebody copied it.'], [0, 'Change the password first!'], [1, 'Then build a clean image.', 'good']]]
  ] },
  '5-5': { title: 'A new database container', intro: 'Ravi replaces the container with a newer one.', stops: ['Old container', 'Storage', 'New container', 'Orders'], runs: [
    ['Without a volume', [[0, 'I have 300 orders in my own layer.'], [0, 'docker rm. I am deleted, with my layer.', 'bad'], [2, 'I start empty.'], [3, '0 orders.', 'bad']]],
    ['With a volume', [[0, 'I write into the volume shop-data.'], [0, 'docker rm. I am deleted.'], [1, 'I am still here.', 'good'], [2, 'I use shop-data too.'], [3, '300 orders.', 'good']]],
    ['Wrong folder', [[1, 'I am connected with /data.'], [0, 'PostgreSQL writes to another folder.', 'bad'], [2, 'The volume is empty.', 'bad'], [3, '0 orders. The page of the image names the right folder.', 'bad']]]
  ] },
  '5-6': { title: 'Where is the database?', intro: 'The API wants to talk to PostgreSQL.', stops: ['api', 'Docker DNS', 'db', 'Customer'], runs: [
    ['Host: localhost', [[0, 'I connect to localhost:5432.'], [0, 'That is me. No database lives here.', 'bad'], [2, 'I hear nothing.'], [3, '503. No menu.', 'bad']]],
    ['Host: db', [[0, 'Where is db?'], [1, 'db is 172.18.0.2'], [2, 'Hello api. Here are four teas.'], [3, '200. The menu is here.', 'good']]],
    ['Two different networks', [[0, 'Where is db?'], [1, 'I do not know this name in your network.', 'bad'], [0, 'Name or service not known.', 'bad'], [1, 'Put both into shop-net.', 'good']]]
  ] },
  '5-7': { title: 'One command for the whole shop', intro: 'Compose starts the parts in a good order.', stops: ['compose.yaml', 'db', 'api', 'Customer'], runs: [
    ['Wait for healthy', [[0, 'Start db first.'], [1, 'I am starting... now I am healthy.'], [2, 'Now I start. The database answers.'], [3, 'The menu is here.', 'good']]],
    ['Do not wait', [[0, 'Start db, then api at once.'], [1, 'I still need five seconds.'], [2, 'Connection refused!', 'bad'], [3, 'An error page.', 'bad']]],
    ['down and down -v', [[0, 'docker compose down'], [1, 'I go. My volume stays.', 'good'], [0, 'docker compose down -v'], [1, 'My volume is deleted too. All orders are gone!', 'bad']]]
  ] },
  '5-8': { title: 'What does this tag mean?', intro: 'The server pulls an image. The tag decides which one.', stops: ['Priya', 'Registry', 'Server', 'Result'], runs: [
    ['The tag latest', [[0, 'I push a new latest.'], [1, 'latest is now another image.'], [2, 'I pull latest. Which version is it?', 'bad'], [3, 'Nobody knows what is running.', 'bad']]],
    ['A version number', [[0, 'I push 1.2. The old 1.1 stays.'], [1, 'I have 1.1 and 1.2.'], [2, 'I run 1.2.'], [3, 'A problem? Go back to 1.1.', 'good']]],
    ['A digest', [[2, 'I want sha256:c0ff...'], [1, 'There is only one such image.'], [2, 'I check the fingerprint.'], [3, 'Exactly the image that was tested.', 'good']]]
  ] }
});
