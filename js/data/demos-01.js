/* Stage 1: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '1-1': { title: 'Break a server without fear', intro: 'You delete an important folder by mistake. What happens next?', stops: ['Vagrantfile', 'Vagrant', 'VirtualBox', 'Server'], runs: [
    ['On your practice server', [[3, 'You delete a system folder. The server stops working.', 'bad'], [0, 'The recipe is safe on your real computer.'], [1, 'You run vagrant destroy, then vagrant up.'], [2, 'A new machine is created from the box.'], [3, 'A clean server is ready in a few minutes.', 'good']]],
    ['On the real shop server', [[3, 'You delete the same folder. The shop is offline.', 'bad'], [0, 'There is no recipe. Nobody wrote down how it was built.', 'bad'], [3, 'The team repairs it by hand all night.', 'bad']]]
  ] },
  '1-2': { title: 'Delete old menus', intro: 'You want to delete old-1.txt and old-2.txt. The folder also has menu.txt.', stops: ['Look', 'Command', 'Files', 'Result'], runs: [
    ['Look first', [[0, 'ls old* shows old-1.txt and old-2.txt. Correct.'], [1, 'rm old* uses the same pattern.'], [2, 'Two files are deleted.'], [3, 'menu.txt is still there.', 'good']]],
    ['One extra space', [[1, 'You type rm old * with a space.'], [2, 'The * alone means every file in the folder.', 'bad'], [3, 'menu.txt is gone too. There is no recycle bin.', 'bad']]]
  ] },
  '1-3': { title: 'Which customer has errors?', intro: 'Ten log lines go in. One answer comes out.', stops: ['Log', 'awk', 'sort', 'uniq -c'], runs: [
    ['Full pipeline', [[0, 'Ten requests, in the order they arrived.'], [1, 'awk keeps the address of each line with status 500. Three lines are left.'], [2, 'sort puts equal addresses next to each other.'], [3, '3 192.168.1.10. One customer has all the errors.', 'good']]],
    ['Forget to sort', [[0, 'The same log, but now you count every page.'], [1, 'awk prints the pages: /menu, /menu, /menoo, /order, /menu ...'], [3, 'uniq joins only neighbours. /menu appears in several groups, so the count is wrong.', 'bad'], [2, 'Put sort in the middle and the count is right.', 'good']]]
  ] },
  '1-4': { title: 'Ravi leaves the company', intro: 'His access must stop today.', stops: ['Ravi', 'Account', 'Group', 'Shop files'], runs: [
    ['Personal accounts', [[0, 'Ravi hands back the laptop.'], [1, 'You disable only the account ravi.'], [2, 'The group shopteam loses one member.'], [3, 'Everyone else keeps working. Nothing else changes.', 'good']]],
    ['One shared login', [[0, 'Ravi hands back the laptop, but remembers the password.', 'bad'], [1, 'The password must change for all six people.'], [2, 'Two scripts used that password. They fail.', 'bad'], [3, 'Last week a file was deleted. Nobody can tell who did it.', 'bad']]]
  ] },
  '1-5': { title: 'Who can read the orders?', intro: 'Three users try to open orders.csv. The mode changes everything.', stops: ['Owner', 'Group', 'Others', 'Result'], runs: [
    ['Mode 640', [[0, 'vagrant owns the file: may read and write.'], [1, 'priya is in shopteam: may read.'], [2, 'tester is not in the group: Permission denied.'], [3, 'Customer names stay private.', 'good']]],
    ['Mode 777', [[0, 'vagrant may read and write.'], [1, 'priya may read, and now also write.'], [2, 'tester, a stranger, may read and write.', 'bad'], [3, 'Anyone with an account can change an order or copy the names.', 'bad']]],
    ['Mode 600', [[0, 'vagrant may read and write.'], [1, 'priya cannot read it, so she cannot do her job.', 'bad'], [3, 'Safe, but too strict here. It is right for a private key.']]]
  ] },
  '1-6': { title: 'Stop a stuck program', intro: 'The report program uses a whole core.', stops: ['You', 'Signal', 'Program', 'Data'], runs: [
    ['Ask politely (TERM)', [[0, 'You run kill 1822.'], [1, 'TERM arrives: "please stop".'], [2, 'The program finishes the line it is writing and closes.'], [3, 'The report file is complete.', 'good']]],
    ['Force at once (KILL)', [[0, 'You run kill -9 1822 first.'], [1, 'KILL cannot be refused.'], [2, 'The program disappears in the middle of a line.'], [3, 'The report file is broken.', 'bad']]]
  ] },
  '1-7': { title: 'The website crashes at 3 in the morning', intro: 'Nobody is awake.', stops: ['Website', 'systemd', 'Customers', 'Team'], runs: [
    ['Run as a service', [[0, 'The process crashes.', 'bad'], [1, 'systemd sees it and starts it again in under a second.'], [2, 'One customer reloads the page. It works.'], [3, 'In the morning the team reads the log and fixes the cause.', 'good']]],
    ['Started by hand', [[0, 'The process crashes.', 'bad'], [1, 'systemd does not know this program.'], [2, 'The shop is offline for five hours.', 'bad'], [3, 'Someone wakes up to 40 angry messages.', 'bad']]]
  ] },
  '1-8': { title: 'Install a small tool', intro: 'You need a program called tree.', stops: ['You', 'Source', 'Check', 'Server'], runs: [
    ['With apt', [[0, 'You run sudo apt update, then sudo apt install tree.'], [1, 'The file comes from the Ubuntu repository.'], [2, 'apt checks the signed package list and the file.'], [3, 'The tool works, and gets security updates later.', 'good']]],
    ['From an unknown site', [[0, 'You search the web and download tree-free.sh.'], [1, 'The site is not known.'], [2, 'Nobody checks the file.', 'bad'], [3, 'The script also installs a program that uses your server to earn money for someone else.', 'bad']]]
  ] },
  '1-9': { title: 'Find the first error', intro: 'Forty errors in one minute. Where do you start?', stops: ['Time', 'First error', 'Later errors', 'Fix'], runs: [
    ['Read from the start', [[0, 'Customers say 09:10. You open the log at 09:09.'], [1, '09:10:02 No space left on device.'], [2, 'Failed orders and a failed health check follow. They are results.'], [3, 'You free disk space. All the errors stop.', 'good']]],
    ['Read only the last line', [[2, 'The last line says: health check failed.'], [3, 'You restart the program. It fails again.', 'bad'], [3, 'You restart it three more times. The disk is still full.', 'bad'], [1, 'Now you scroll up and see the real cause.', 'good']]]
  ] },
  '1-10': { title: 'The disk is full', intro: 'Orders cannot be saved. You must free some space.', stops: ['df', 'du', 'Look', 'Act'], runs: [
    ['Follow the number', [[0, 'df shows that / is 100% full.'], [1, 'du leads you to /var, then /var/log, then debug.log with 23 GB.'], [2, 'You look inside. It is only debug text, and the team agrees.'], [3, 'You empty the file and add rotation. Orders work again.', 'good']]],
    ['Delete the biggest thing', [[0, 'df shows that / is 100% full.'], [1, 'du shows a large folder called data.'], [3, 'You delete it without looking.', 'bad'], [2, 'It was the order database.', 'bad']]]
  ] },
  '1-11': { title: 'Log in with a key', intro: 'Three people knock on the same server.', stops: ['Laptop', 'Challenge', 'Server', 'Door'], runs: [
    ['You, with your key', [[0, 'You run ssh shop.'], [2, 'The server finds your public key in its list.'], [1, 'It sends a challenge. Your private key answers it.'], [3, 'You are in. No secret was sent over the network.', 'good']]],
    ['An attacker who guesses', [[0, 'A program tries thousands of passwords.'], [2, 'The server accepts only keys.'], [3, 'Permission denied (publickey).', 'good']]],
    ['A stolen key', [[0, 'Someone copies your private key from an email.'], [2, 'If the key has no passphrase, it works at once.', 'bad'], [3, 'You remove the public key from every server. The door is closed again.', 'good']]]
  ] },
  '1-12': { title: 'The disk breaks on Tuesday', intro: 'All the orders are on it.', stops: ['02:00', 'Copy', 'Tuesday', 'Restore'], runs: [
    ['Tested backup on another machine', [[0, 'cron starts the script while everyone sleeps.'], [1, 'The archive goes to the server called backup.'], [2, 'The disk breaks at noon.', 'bad'], [3, 'You restore last night\'s copy. Only half a day must be typed again.', 'good']]],
    ['Backup on the same disk', [[0, 'cron starts the script.'], [1, 'The archive is saved next to the orders.'], [2, 'The disk breaks. Both are gone.', 'bad'], [3, 'There is nothing to restore.', 'bad']]],
    ['Never tested', [[0, 'cron starts the script.'], [1, 'The path is wrong, so each archive is empty. Nobody reads the log.', 'bad'], [2, 'The disk breaks at noon.', 'bad'], [3, 'You open the archive on the worst day of the year. It is empty.', 'bad']]]
  ] }
});
