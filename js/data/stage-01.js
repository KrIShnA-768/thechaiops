/* Stage 1: Linux.
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only.
   Commands start in ~/shop. tests.html runs those without "sample" in the simulator and compares the output. */
(function () {
  const c = (goal, cmd, parts, out, more) => Object.assign({ os: 'all', goal, cmd, parts, out }, more);
  const q = (question, o, w) => ({ q: question, o, w });
  const S = { sample: true };
  const QUIET = '(no message means it worked)';
  const man = (path, title) => ({ title, url: 'https://man7.org/linux/man-pages/' + path, by: 'Linux man-pages' });
  const LTV = 'Learn Linux TV', MP = 'M Prashant';
  const vid = (id, title, teacher, lang) => ({ id, title, teacher, lang });
  const P = DQ.practice;
  const block = (name, text) => "cat > " + name + " <<'EOF'\n" + text + 'EOF\n';

  const VAGRANTFILE = '# ChaiCart practice server\nVagrant.configure("2") do |config|\n  config.vm.box = "bento/ubuntu-24.04"\n  config.vm.hostname = "chaicart"\n  # Open http://localhost:8080 on your own computer to reach port 8080 on the server.\n  config.vm.network "forwarded_port", guest: 8080, host: 8080, host_ip: "127.0.0.1"\n  config.vm.provider "virtualbox" do |vb|\n    vb.memory = 2048\n    vb.cpus = 2\n  end\n  config.vm.provision "shell", path: "setup.sh", privileged: false\nend\n';
  const SETUP = '#!/usr/bin/env bash\n# Makes the ChaiCart practice files in ~/shop. Running it again resets them.\nset -e\nmkdir -p ~/shop/site ~/shop/backup\ncd ~/shop\n' + block('menu.txt', P.menu) + block('orders.csv', P.orders) + block('access.log', P.log) + "echo '<h1>ChaiCart</h1>' > site/index.html\necho 'Practice files are ready in ~/shop'\n";
  const BACKUP = '#!/bin/bash\n# Makes a dated copy of the shop files.\nDAY=$(date +%F)\ntar -czf /home/vagrant/shop/backup/shop-$DAY.tar.gz -C /home/vagrant/shop menu.txt orders.csv site\necho "$DAY backup finished"\n';

  DQ.lessons.push(
  {
    id: '1-1', stage: 1, minutes: 60, title: 'Build your practice server',
    goal: 'Create a free Linux server on your own computer, enter it, and rebuild it whenever you break it.',
    why: ['ChaiCart\'s real server is messy and customers use it. You need a safe copy where mistakes cost nothing.', 'Teams also describe servers in files, so anyone can rebuild the same one. You will do that today with a file called a Vagrantfile.'],
    terms: [['Virtual machine (VM)', 'A computer made by software. It runs inside your real computer and has its own operating system.'], ['Host', 'Your real computer.'], ['Guest', 'The virtual machine running on the host.'], ['VirtualBox', 'A free program that runs virtual machines.'], ['Vagrant', 'A free tool that creates and controls virtual machines from a text file.'], ['Box', 'A ready-made virtual machine image that Vagrant downloads.'], ['Vagrantfile', 'The text file that describes your virtual machine.'], ['Provisioning', 'Setting up a new server automatically, for example by running a script.'], ['Distribution', 'A complete version of Linux. We use Ubuntu.']],
    explain: [
      ['Three free choices. Pick one', ['**VirtualBox and Vagrant:** a full server you can destroy and rebuild. Best for this course. Needs about 8 GB of memory and 20 GB of free disk space.', '**WSL on Windows:** lighter and quicker. A good choice for a computer with little memory. It runs Linux inside Windows.', '**Multipass on a Mac:** a simple choice for Macs with an Apple chip.']],
      ['Will this cost money?', 'No. Nothing in Stage 1 uses the cloud or needs a payment card. The first start downloads a large file, which can be close to 1 GB. Use Wi-Fi if your mobile data is limited.'],
      ['One small warning about VirtualBox', 'Use only the main VirtualBox program. The separate "Extension Pack" has a different licence that is not free for business use. You do not need it.'],
      ['How the pieces fit', 'Vagrant reads the Vagrantfile. It asks VirtualBox to create the machine from a box. Then it runs `setup.sh` inside the new server to add ChaiCart\'s practice files.'],
      ['Names you will see', 'With Vagrant your user is `vagrant` and the prompt looks like `vagrant@chaicart:~$`. With WSL the user is the name you choose. With Multipass it is `ubuntu`. Use your own name wherever a lesson says `vagrant`.']
    ],
    analogy: 'A Vagrantfile is a **recipe**. VirtualBox is the **kitchen**. The virtual machine is the **dish**. If you burn the dish, you do not cry. You follow the recipe again.',
    diagram: { title: 'From a text file to a server', type: 'flow', items: [['Vagrantfile', 'Describes the server'], ['Vagrant', 'Reads the file'], ['VirtualBox', 'Runs the machine'], ['chaicart', 'Your Linux server']] },
    commandIntro: 'Install VirtualBox first, then Vagrant, both from the official pages under "Read and watch". Restart the computer if the installer asks. Then open a **new** terminal in the folder with your `Vagrantfile` and `setup.sh`. The commands with `vagrant` are the same on every system.',
    commands: [
      c('Check that Vagrant is installed', 'vagrant --version', [['vagrant', 'The Vagrant program'], ['--version', 'Shows the version and stops']], 'Vagrant 2.4.9', S),
      c('Create and start the server', 'vagrant up', [['up', 'Creates the machine the first time. Later it only starts it']], "Bringing machine 'default' up with 'virtualbox' provider...\n==> default: Importing base box 'bento/ubuntu-24.04'...\n==> default: Booting VM...\n==> default: Machine booted and ready!\n==> default: Running provisioner: shell...\n    default: Practice files are ready in ~/shop", { sample: true, note: 'The first time takes several minutes. Some lines are left out here.' }),
      c('Go inside the server', 'vagrant ssh', [['ssh', 'Opens a secure terminal on the server. You will study SSH in lesson 11']], 'vagrant@chaicart:~$', { sample: true, note: 'Type `exit` to come back to your own computer.' }),
      c('Save a copy you can return to', 'vagrant snapshot save clean', [['snapshot save', 'Stores the state of the machine now'], ['clean', 'A name you choose']], '==> default: Snapshotting the machine as \'clean\'...\n==> default: Snapshot saved!', { sample: true, note: 'Go back to it with `vagrant snapshot restore clean`.' }),
      c('Turn the server off', 'vagrant halt', [['halt', 'Shuts the machine down. Your files stay']], '==> default: Attempting graceful shutdown of VM...', S),
      c('Delete the server', 'vagrant destroy', [['destroy', 'Deletes the machine and everything inside it. It asks you first']], "    default: Are you sure you want to destroy the 'default' VM? [y/N]", { sample: true, note: 'Your Vagrantfile stays, so `vagrant up` builds a fresh server.' }),
      { os: 'win', goal: 'The lighter choice: install WSL (not needed with VirtualBox)', cmd: 'wsl --install -d Ubuntu-24.04', sample: true, parts: [['wsl', 'Windows Subsystem for Linux'], ['--install', 'Turns it on. It needs PowerShell opened as administrator, and a restart'], ['-d Ubuntu-24.04', 'Chooses Ubuntu 24.04, the version of this course']], out: 'Installing: Ubuntu 24.04 LTS\nThe requested operation is successful. Changes will not be effective until the system is rebooted.', note: 'After the restart, open Ubuntu 24.04 from the Start menu. Type `nano setup.sh`, paste the file from the task below, save with Ctrl+O and Enter, leave with Ctrl+X, then run `bash setup.sh`.' },
      { os: 'unix', goal: 'The lighter choice on a Mac: Multipass (not needed with VirtualBox)', cmd: 'multipass launch --name chaicart 24.04', sample: true, parts: [['multipass', 'A free tool from the makers of Ubuntu'], ['launch', 'Creates and starts a machine'], ['--name chaicart', 'Its name'], ['24.04', 'The Ubuntu version']], out: 'Launched: chaicart', note: 'Go inside with `multipass shell chaicart`. Then run `nano setup.sh`, paste the file from the task below, save, and run `bash setup.sh`.' }
    ],
    errors: [
      ['"VT-x is disabled in the BIOS" or "AMD-V is disabled in the BIOS"', 'The processor feature for virtual machines is turned off in the computer\'s start-up settings.', 'Find your computer maker\'s official guide for "enable virtualization". If you are not comfortable with that, use WSL or the simulator below. Do not change other settings there.'],
      ['"A Vagrant environment or target machine is required to run this command"', 'Your terminal is not in the folder that holds the Vagrantfile.', 'Use `cd` to go to that folder and try again.'],
      ['The file is called `Vagrantfile.txt`', 'The editor or browser added an extension.', 'Rename it to exactly `Vagrantfile`, with no ending.'],
      ['"The forwarded port to 8080 is already in use on the host machine"', 'Another program on your computer uses port 8080.', 'In the Vagrantfile change `host: 8080` to `host: 8081`, then run `vagrant reload`. Use port 8081 in your browser.']
    ],
    task: {
      intro: 'Build the server, break it on purpose, and rebuild it. Using WSL or Multipass? Do steps 1, 4 and 5, and use `setup.sh` only.',
      steps: ['Make a folder called `chaicart-server` and save both files below in it.', 'In that folder, run `vagrant up` and wait.', 'Run `vagrant ssh` to go inside.', 'Run `ls ~/shop` and check that you see the menu, orders and log files.', 'Run `cat ~/shop/menu.txt` and read the prices.', 'Type `exit`, then `vagrant destroy`, answer `y`, and run `vagrant up` again. Your server is back.'],
      files: [['Vagrantfile', VAGRANTFILE], ['setup.sh', SETUP]],
      check: ['I can open a terminal inside a Linux server', '`~/shop` contains menu.txt, orders.csv and access.log', 'I can explain what the Vagrantfile is for']
    },
    fix: { scene: 'A teammate runs `vagrant up` and sees this:', code: 'A Vagrant environment or target machine is required to run this\ncommand. Run `vagrant init` to create a new Vagrant environment.\n\nTheir terminal is in:  C:\\Users\\Ravi\\Downloads\nThe Vagrantfile is in: C:\\Users\\Ravi\\chaicart-server', ask: 'What should they do?', pick: ['Go to the `chaicart-server` folder and run it again', 'Reinstall VirtualBox', 'Buy a cloud server', 'Delete the Vagrantfile'], hint: 'Compare the two folders.', answer: 'Go to the `chaicart-server` folder and run it again.', why: 'Vagrant looks for a Vagrantfile in the current folder and the folders above it. Downloads is not one of them. Always check where you are before you change anything.' },
    quiz: [
      q('What is a virtual machine?', ['A computer made by software, inside a real one', 'A very fast laptop', 'A website', 'A type of cable'], 'It has its own operating system, but uses the host\'s hardware.'),
      q('What does the Vagrantfile do?', ['Describes the server so it can be built again', 'Stores customer orders', 'Makes the internet faster', 'Keeps your passwords'], 'Anyone with the file can build the same server.'),
      q('What is the difference between `vagrant halt` and `vagrant destroy`?', ['halt turns it off, destroy deletes it', 'They are the same', 'halt deletes it, destroy turns it off', 'halt works only on a Mac'], 'After halt your files are still there. After destroy they are gone.'),
      q('Your laptop has only 4 GB of memory. Which choice fits best?', ['WSL, or the simulator in this app', 'Five virtual machines', 'A paid cloud server', 'Give up on Linux'], 'A full virtual machine needs memory for a second operating system. WSL is lighter.')
    ],
    interview: [['What is the difference between a host and a guest?', 'The host is the real computer. The guest is the virtual machine that runs on it.'], ['Why use Vagrant when VirtualBox can create machines by itself?', 'Vagrant keeps the settings in a text file. The team can share it, review it and rebuild the same machine with one command.'], ['What is provisioning?', 'Setting up a new server automatically. In my practice project a shell script created the files each time the machine was built.']],
    docs: [{ title: 'Install Vagrant', url: 'https://developer.hashicorp.com/vagrant/install', by: 'HashiCorp' }, { title: 'Download VirtualBox', url: 'https://www.virtualbox.org/wiki/Downloads', by: 'VirtualBox' }, { title: 'Vagrantfile', url: 'https://developer.hashicorp.com/vagrant/docs/vagrantfile', by: 'HashiCorp' }, { title: 'The box used here: bento/ubuntu-24.04', url: 'https://portal.cloud.hashicorp.com/vagrant/discover/bento/ubuntu-24.04', by: 'HashiCorp' }, { title: 'Install WSL', url: 'https://learn.microsoft.com/en-us/windows/wsl/install', by: 'Microsoft Learn' }, { title: 'Install Multipass', url: 'https://canonical.com/multipass/install', by: 'Canonical' }],
    videos: [vid('sr9pUpSAexE', 'Automated virtual machine deployment with Vagrant', 'Christian Lempa', 'en'), vid('4j2juiMJIhg', 'VirtualBox Setup - Linux Ubuntu & CentOS on Windows', MP, 'hi')],
    cards: [['What is a Vagrantfile?', 'A text file that describes a virtual machine.'], ['Host or guest: which one is your real computer?', 'The host.'], ['Which command goes inside a Vagrant server?', '`vagrant ssh`'], ['What does `vagrant destroy` delete?', 'The machine and everything inside it. The Vagrantfile stays.']]
  },
  {
    id: '1-2', stage: 1, minutes: 40, title: 'Files and folders',
    goal: 'Find your way around a Linux server and create, copy, move and delete files safely.',
    why: ['The last person left ChaiCart\'s server without notes. First you must find where things are.', 'On Linux almost everything is a file: settings, logs, programs and web pages. If you can handle files, you can handle most of a server.'],
    terms: [['Root folder (`/`)', 'The top of the Linux file tree. Every absolute path starts here.'], ['Home folder (`~`)', 'Your own folder, such as `/home/vagrant`. `~` is a short name for it.'], ['Hidden file', 'A file whose name starts with a dot. `ls` shows it only with `-a`.'], ['Option', 'A letter or word after a command that changes how it works, such as `-l`.'], ['Wildcard', 'A sign that stands for other characters. `*` means "any text".'], ['Case-sensitive', 'Capital and small letters are different. `Menu.txt` and `menu.txt` are two files.']],
    explain: [
      ['One tree, not drives', 'Windows has C: and D:. Linux has one tree that starts at `/`. A second disk appears as a folder inside the same tree.'],
      ['Folders worth knowing', ['`/home` holds a folder for each user.', '`/etc` holds settings for the whole server.', '`/var/log` holds log files, which record what happened.', '`/tmp` holds temporary files. They may be deleted at a restart.', '`/usr/bin` holds most commands.', '`/root` is the home of the administrator.']],
      ['There is no recycle bin', '`rm` deletes at once and for ever. Before you delete with a wildcard, run `ls` with the same wildcard. You will see exactly which files would go.'],
      ['Two helpers', '`man ls` opens the manual for a command (press q to leave). The Tab key completes a file name, which also proves that the file exists.']
    ],
    analogy: 'The Linux tree is like a **big post office**. `/` is the front door. `/etc` is the rule book at the desk. `/var/log` is the visitor register. `/home` is a wall of private lockers, and `~` is yours.',
    diagram: { title: 'The part of the tree you will use most', type: 'layers', items: [['/', 'The top of everything'], ['/home/vagrant', 'Your home, also written ~'], ['/home/vagrant/shop', 'ChaiCart\'s files'], ['menu.txt, orders.csv, access.log', 'The files you will practise with']] },
    commandIntro: 'Go inside your practice server and run `cd ~/shop` first. Everything in this lesson starts there.',
    commands: [
      c('See where you are', 'pwd', [['pwd', 'Print working directory']], '/home/vagrant/shop'),
      c('List files with details', 'ls -l', [['ls', 'List'], ['-l', 'Long format: permissions, owner, size in bytes, date, name']], 'total 20\n-rw-r--r-- 1 vagrant vagrant  370 Dec 27 09:00 access.log\ndrwxr-xr-x 2 vagrant vagrant 4096 Dec 27 09:00 backup', { sample: true, note: 'You will see more lines than this. A line that starts with `d` is a directory (folder).' }),
      c('Show the first two lines of a file', 'head -n 2 menu.txt', [['head', 'Shows the start of a file. `tail` shows the end'], ['-n 2', 'How many lines']], 'masala 25\nginger 20'),
      c('Make a folder inside a new folder', 'mkdir -p archive/2026', [['mkdir', 'Make directory'], ['-p', 'Also makes the parent folder if it is missing']], QUIET),
      c('Copy a file', 'cp menu.txt archive/2026/menu-old.txt', [['cp', 'Copy'], ['menu.txt', 'From'], ['archive/2026/menu-old.txt', 'To']], QUIET),
      c('Rename a file', 'mv archive/2026/menu-old.txt archive/2026/menu-january.txt', [['mv', 'Move. Moving to a new name in the same folder is how you rename'], ['menu-january.txt', 'The new name']], QUIET),
      c('Find files by name', 'find . -name "*.txt"', [['find', 'Searches a folder and everything inside it'], ['.', 'Start in the current folder'], ['-name "*.txt"', 'Names that end in .txt. The quotes stop the shell from changing the `*`']], './archive/2026/menu-january.txt\n./menu.txt', { note: 'The order of the lines can be different on your server.' }),
      c('Delete a folder and everything in it', 'rm -r archive', [['rm', 'Remove. There is no undo'], ['-r', 'Recursive: the folder and all its contents']], QUIET)
    ],
    errors: [
      ['"No such file or directory"', 'The name is wrong, or you are in another folder. Remember that capital letters count.', 'Run `pwd` and `ls`, then use Tab to complete the name.'],
      ['"rm: cannot remove \'site\': Is a directory"', '`rm` alone deletes only files.', 'Look inside first with `ls site`. Then use `rm -r site` if you are sure.'],
      ['"cp: -r not specified; omitting directory \'site\'"', '`cp` alone copies only files.', 'Use `cp -r site site-copy`.']
    ],
    task: { intro: 'Tidy ChaiCart\'s folder without losing anything.', steps: ['Go to `~/shop` and list everything, including hidden files, with `ls -la`.', 'Make a folder called `notes`.', 'Create `notes/server.txt` with `echo "Checked on Sunday" > notes/server.txt`.', 'Copy the `site` folder to `site-copy`.', 'Rename `site-copy` to `site-before-change`.', 'Find every `.html` file under `~/shop`.', 'Delete `site-before-change`, after you list what is inside it.'], check: ['I made, copied, renamed and deleted a folder', 'I listed files before I deleted them', 'I can say what `/etc` and `/var/log` are for'] },
    fix: { scene: 'You want a safety copy of the `site` folder inside `backup`. The command fails:', code: '$ cp site backup/\ncp: -r not specified; omitting directory \'site\'', ask: 'Type the corrected command', accept: [/^cp\s+(-[rRa]+|--recursive|--archive)\s+(\.\/)?site\/?\s+(\.\/)?backup(\/|\/site\/?)?$/], hint: 'The error message names the missing option.', answer: '`cp -r site backup/`', why: '`-r` means recursive: copy the folder and everything inside it. Good error messages often tell you the fix, so read them slowly.' },
    quiz: [
      q('Where does Linux keep settings for the whole server?', ['`/etc`', '`/tmp`', '`/home`', '`/usr/bin`'], 'Look in `/etc` first when you need a program\'s settings.'),
      q('What does `~` mean?', ['Your home folder', 'The top of the tree', 'The last file you opened', 'Delete'], '`~` for the user vagrant is `/home/vagrant`.'),
      q('What should you do before `rm *.log`?', ['Run `ls *.log` to see what matches', 'Restart the server', 'Nothing, it can be undone', 'Run it twice'], 'There is no recycle bin. Look first, delete second.'),
      q('How do you rename `a.txt` to `b.txt`?', ['`mv a.txt b.txt`', '`rename-file a.txt`', '`cp a.txt`', '`rm a.txt b.txt`'], 'Moving a file to a new name in the same folder renames it.')
    ],
    interview: [['What is in /etc, /var/log and /home?', '/etc has system settings, /var/log has log files, and /home has a folder for each user.'], ['How do you find a file when you know only part of its name?', 'I use find with a starting folder and a pattern, for example find /etc -name "*.conf". I put quotes around the pattern.'], ['How do you avoid deleting the wrong files?', 'I check where I am with pwd, list the same pattern with ls, and make a copy if the files matter. Only then do I run rm.']],
    docs: [man('man7/hier.7.html', 'hier: the Linux folder layout'), man('man1/ls.1.html', 'ls'), { title: 'The Linux command line for beginners', url: 'https://ubuntu.com/tutorials/command-line-for-beginners', by: 'Ubuntu' }],
    videos: [vid('BNL3qBN9pP0', 'Linux Crash Course: Navigating the Linux Filesystem', LTV, 'en'), vid('IyKWSc7s760', 'What Is Linux File System in Hindi? | Linux FileSystem Explained for Beginners [HINDI]', MP, 'hi')],
    cards: [['Which folder holds server settings?', '`/etc`'], ['Which folder holds logs?', '`/var/log`'], ['What does `rm -r` do?', 'Deletes a folder and everything inside it, with no undo.'], ['How do you see hidden files?', '`ls -a`']]
  },
  {
    id: '1-3', stage: 1, minutes: 45, title: 'Search and change text',
    goal: 'Answer real questions from a log file with grep, sed, awk and pipes.',
    why: ['Customers say "ordering does not work". The answer is somewhere in a log with thousands of lines.', 'Nobody reads a log from top to bottom. You ask it questions: which requests failed, how often, and for whom?'],
    terms: [['Log', 'A file where a program writes what happened, usually one event per line.'], ['Pipe (`|`)', 'Sends the output of one command into the next one.'], ['Pattern', 'The text you search for.'], ['Regular expression', 'A pattern with special signs. For example, `^` means "start of the line".'], ['Field', 'One column in a line of text.'], ['CSV', 'Comma-separated values. A text file where commas separate the columns.']],
    explain: [
      ['Three tools, three jobs', ['**grep** chooses lines. "Show me lines with 500."', '**awk** chooses columns. "Show me only the first column."', '**sed** changes text. "Replace masala with Masala."']],
      ['Pipes join small tools', 'Each tool does one small job. The pipe passes the result on. Build a long command one step at a time, and look at the output after each step.'],
      ['How to read our practice log', 'Each line has five fields: address, time, method, page, status. We made the format simple for learning. Real web server logs have more fields.', ['`$1` is the address, `$4` is the page and `$5` is the status code.', '500 means the server failed. 404 means the page was not found.']],
      ['Look first, change second', '`sed` prints the changed text and leaves the file alone. With `-i` it changes the file itself. Run it without `-i` first.']
    ],
    analogy: 'Imagine a big box of receipts. **grep** pulls out the receipts that say "refund". **awk** reads only the price from each one. **sed** corrects a spelling mistake on each. The **pipe** is the conveyor belt between three workers.',
    diagram: { title: 'Which customers got errors?', type: 'flow', items: [['access.log', 'Ten lines'], ['awk', 'Keeps the address when the status is 500'], ['sort', 'Puts equal lines together'], ['uniq -c', 'Counts each address']] },
    commandIntro: 'Start in `~/shop`. All of these only read files, so you cannot break anything.',
    commands: [
      c('Find failed requests, with line numbers', 'grep -n " 500" access.log', [['grep', 'Prints lines that contain a pattern'], ['-n', 'Adds the line number'], ['" 500"', 'The pattern. The space stops it matching a number such as 1500']], '4:192.168.1.10 09:02:30 POST /order 500\n6:192.168.1.10 09:03:40 POST /order 500\n10:192.168.1.10 09:06:20 POST /order 500'),
      c('Count the failed requests', 'grep -c " 500" access.log', [['-c', 'Prints only how many lines match']], '3'),
      c('Print two columns', "awk '{print $4, $5}' access.log | head -n 3", [['awk', 'Works on columns'], ["'{print $4, $5}'", 'Prints the fourth and fifth columns. Keep the single quotes'], ['| head -n 3', 'Shows only the first three lines']], '/menu 200\n/menu 200\n/menoo 404'),
      c('Count each page and status, largest first', "awk '{print $4, $5}' access.log | sort | uniq -c | sort -rn", [['sort', 'Puts equal lines next to each other. `uniq` needs this'], ['uniq -c', 'Joins equal lines and counts them'], ['sort -rn', 'Sorts by number (n), in reverse (r)']], '      4 /menu 200\n      3 /order 500\n      1 /order 200\n      1 /menoo 404\n      1 /about 200'),
      c('Find who got the errors', "awk '$5 == 500 {print $1}' access.log | sort | uniq -c", [['$5 == 500', 'Only lines where column 5 equals 500'], ['{print $1}', 'Print the address']], '      3 192.168.1.10'),
      c('Add up the sales in a CSV file', "awk -F, 'NR>1 {t += $4*$5} END {print t}' orders.csv", [['-F,', 'Columns are separated by commas'], ['NR>1', 'Skips line 1, which holds the column names'], ['t += $4*$5', 'Adds quantity times price to a total'], ['END {print t}', 'Prints the total after the last line']], '230'),
      c('Preview a change to a file', "sed 's/masala/Masala/' menu.txt", [['sed', 'Edits text as it passes through'], ["'s/masala/Masala/'", 'Substitute: old text, then new text'], ['menu.txt', 'The file is read, not changed']], 'Masala 25\nginger 20\nlemon 15\ngreen 30')
    ],
    errors: [
      ['grep prints nothing', 'No line matches. This is an answer, not a crash.', 'Check the spelling, or add `-i` to ignore capital letters.'],
      ['`uniq -c` shows the same line twice', '`uniq` joins only lines that are next to each other.', 'Put `sort` before `uniq`.'],
      ['"sed: -e expression #1, char 15: unterminated `s\' command"', 'The last `/` is missing.', 'Write `s/old/new/` with three slashes.'],
      ['The file is empty after `sort menu.txt > menu.txt`', 'The shell empties the file before `sort` reads it.', 'Write to a new file, check it, then rename it.']
    ],
    task: { intro: 'Write a short report about ChaiCart\'s morning. Save it in `~/shop/report.txt`.', steps: ['Count all requests with `wc -l access.log`.', 'Count the requests that ended in 404.', 'Find which page returns 500.', 'Find how much Asha spent, using `grep Asha orders.csv` and then `awk`.', 'Save each answer with `echo "..." >> report.txt`.', 'Read your report with `cat report.txt`.'], check: ['My report has a total, a 404 count and the page that fails', 'I built at least one command with two pipes', 'I can explain why `sort` comes before `uniq`'] },
    fix: { scene: 'You want to show the menu with a capital M in Masala:', code: "$ sed 's/masala/Masala' menu.txt\nsed: -e expression #1, char 15: unterminated `s' command", ask: 'Type the corrected command', accept: [/^sed\s+(-e\s+)?(['"])s\/masala\/Masala\/g?\2\s+(\.\/|~\/shop\/)?menu\.txt$/], hint: 'Count the slashes. There should be three.', answer: "`sed 's/masala/Masala/' menu.txt`", why: 'The pattern is `s/old/new/`. "Unterminated" means that something was opened and never closed. Here it was the last slash.' },
    quiz: [
      q('Which tool chooses columns?', ['awk', 'grep', 'mkdir', 'pwd'], '`$1` in awk is the first column, `$2` the second, and so on.'),
      q('What does the pipe do in `grep 500 access.log | wc -l`?', ['Sends the matching lines to `wc`', 'Deletes the lines', 'Saves the lines in a file', 'Runs the command twice'], '`wc -l` then counts the lines it receives.'),
      q('Why run `sort` before `uniq -c`?', ['`uniq` joins only equal lines that are next to each other', 'It makes the file smaller', '`uniq` cannot read files', 'It is only for decoration'], 'Without `sort`, the same line can be counted in several groups.'),
      q('What does `sed -i` do?', ['Changes the file itself', 'Ignores capital letters', 'Shows line numbers', 'Makes a backup every time'], 'Test without `-i` first. There is no undo.')
    ],
    interview: [['How would you find the most common error in a log?', 'I filter the errors with grep, take the useful column with awk, then use sort, uniq -c and sort -rn. The most common one is at the top.'], ['What is the difference between grep and awk?', 'grep chooses whole lines that match a pattern. awk understands columns, so it can print or calculate with parts of a line.'], ['How do you change a value in a file safely?', 'I run sed without -i to preview the result. I make a copy of the file, then run it with -i and check the difference.']],
    docs: [{ title: 'grep: all options', url: 'https://manpages.ubuntu.com/manpages/noble/en/man1/grep.1.html', by: 'Ubuntu manual pages' }, { title: 'sed: all commands', url: 'https://manpages.ubuntu.com/manpages/noble/en/man1/sed.1.html', by: 'Ubuntu manual pages' }, { title: 'awk: the manual page', url: 'https://manpages.ubuntu.com/manpages/noble/en/man1/gawk.1.html', by: 'Ubuntu manual pages' }, { title: 'The Linux command line for beginners', url: 'https://ubuntu.com/tutorials/command-line-for-beginners', by: 'Ubuntu' }],
    videos: [vid('Tc_jntovCM0', 'Linux Crash Course - The grep Command', LTV, 'en'), vid('bKNAYemzC6E', 'Mastering Linux GREP Command with 15+ Practical Use Cases [HINDI]', MP, 'hi'), vid('SJTJVb5w45E', 'Linux AWK vs SED vs GREP | Pro Commands Linux For DevOps (Day 5)', 'TrainWithShubham', 'hi')],
    cards: [['grep, awk or sed: which one changes text?', 'sed'], ['What does `|` do?', 'Sends one command\'s output to the next command.'], ['Complete the classic count: `sort | ...`', '`sort | uniq -c | sort -rn`'], ['How does awk write "column 3"?', '`$3`']]
  },
  {
    id: '1-4', stage: 1, minutes: 35, title: 'Users and groups',
    goal: 'Give each person their own account, use groups for shared work, and use sudo with care.',
    why: ['Everyone at ChaiCart uses the same login today. When a file disappears, nobody knows who did it.', 'Separate accounts show who did what. They also let you remove one person without changing anything for the others.'],
    terms: [['User', 'An account on the server. A person or a program can have one.'], ['Root', 'The administrator account. It can do anything, including destroy the system.'], ['Group', 'A list of users. You can give access to the whole group at once.'], ['sudo', 'Runs one command with root\'s power.'], ['UID', 'User ID. The number Linux uses for a user. Root is always 0.'], ['Service account', 'A user made for a program, not for a person.'], ['Least privilege', 'Give each user only the access they need, and no more.']],
    explain: [
      ['Do not work as root', 'As root, one typing mistake can delete the system. Work as a normal user. Add `sudo` only to the commands that need it.'],
      ['Groups save work', 'Suppose three people edit the menu. Put them in a group called `shopteam` and give access to the group. When someone joins or leaves, you change the group, not every file.'],
      ['Three files to know', ['`/etc/passwd` lists users. It does not hold passwords, in spite of its name.', '`/etc/shadow` holds protected password data. Only root should read it.', '`/etc/group` lists groups.']],
      ['sudo leaves a trail', 'The server writes each sudo command to a log. That helps when you need to know what changed.']
    ],
    analogy: 'A server is like an **office building**. Each person has their **own key card** (user). A **department card** opens shared rooms (group). The **master key** (root) stays in a safe. `sudo` is signing the book to borrow the master key for one door.',
    diagram: { title: 'How Priya gets access', type: 'flow', items: [['User priya', 'Her own account'], ['Group shopteam', 'Priya is a member'], ['Shop files', 'The group may edit them'], ['Other files', 'No access']] },
    commandIntro: 'Commands that change users need `sudo`. Try them only on your practice server.',
    commands: [
      c('See who you are and your groups', 'id', [['id', 'Shows the user number (uid) and all groups']], 'uid=1000(vagrant) gid=1000(vagrant) groups=1000(vagrant),4(adm),27(sudo)', S),
      c('Create a user', 'sudo useradd -m -s /bin/bash priya', [['sudo', 'Run as root'], ['useradd', 'Adds a user'], ['-m', 'Makes a home folder'], ['-s /bin/bash', 'Sets Bash as the shell'], ['priya', 'The user name']], QUIET),
      c('Create a group', 'sudo groupadd shopteam', [['groupadd', 'Adds a group'], ['shopteam', 'Its name']], QUIET),
      c('Add the user to the group', 'sudo usermod -aG shopteam priya', [['usermod', 'Changes a user'], ['-aG', 'Append (a) to these groups (G). Never forget the `a`'], ['shopteam priya', 'First the group, then the user']], QUIET),
      c('Check the result', 'groups priya', [['groups', 'Lists the groups of a user']], 'priya : priya shopteam'),
      c('Run one command as another user', 'sudo -u priya whoami', [['-u priya', 'Use Priya\'s account, not root'], ['whoami', 'Prints the current user name']], 'priya'),
      c('See the account in the user list', 'grep priya /etc/passwd', [['grep priya', 'Find the line for Priya'], ['/etc/passwd', 'The list of users']], 'priya:x:1001:1001::/home/priya:/bin/bash', { sample: true, note: 'Your numbers can be different. The fields are name, password marker, user number, group number, comment, home folder and shell.' })
    ],
    errors: [
      ['"useradd: Permission denied."', 'Only root may add users.', 'Put `sudo` in front, if you are allowed to make this change.'],
      ['"priya is not in the sudoers file."', 'Priya is not in the `sudo` group.', 'This is often correct. Give sudo only to people who must manage the server.'],
      ['A user is added to a group, but still has no access', 'Groups are read at login.', 'The user must log out and log in again.']
    ],
    task: { intro: 'Set up two people for ChaiCart. Ravi edits the menu. Meena only reads reports.', steps: ['Create the users `ravi` and `meena`, each with a home folder.', 'Create the group `shopteam` if you do not have it yet.', 'Add only Ravi to `shopteam`.', 'Check both users with `id ravi` and `id meena`.', 'Try `sudo -u ravi cat /etc/shadow`. Read the error and explain why it is good.', 'Delete Meena\'s account with `sudo userdel -r meena`.'], check: ['Ravi is in `shopteam` and Meena is not', 'I can explain why shared logins are a bad idea', 'I know what the `-r` in `userdel -r` deletes'] },
    fix: { scene: 'Priya is in the group `sudo`. A teammate wants to add her to `shopteam` too, and runs the command below. Now Priya can no longer use sudo.', code: '$ sudo usermod -G shopteam priya\n$ groups priya\npriya : priya shopteam', ask: 'Type the command they should have used', accept: [/^sudo\s+usermod\s+((-aG|-a\s+-G|--append\s+--groups)\s+shopteam|-G\s+shopteam\s+-a)\s+priya$/, /^sudo\s+(gpasswd\s+-a\s+priya\s+shopteam|adduser\s+priya\s+shopteam)$/], hint: 'One letter means "append". It adds and does not replace.', answer: '`sudo usermod -aG shopteam priya`', why: 'Without `-a`, the list of extra groups is replaced. This mistake can lock an administrator out of a server. Check with `groups` after every change.' },
    quiz: [
      q('Why should each person have their own account?', ['You can see who did what, and remove one person easily', 'It makes the server faster', 'Linux allows only one login', 'It saves disk space'], 'Shared logins hide responsibility.'),
      q('What does `sudo` do?', ['Runs one command with root\'s power', 'Deletes a user', 'Opens a new terminal', 'Speeds up a command'], 'You keep working as a normal user for everything else.'),
      q('What happens if you forget `-a` in `usermod -aG`?', ['The user loses their other extra groups', 'Nothing', 'The user is deleted', 'The group is deleted'], 'The new list replaces the old one.'),
      q('What is least privilege?', ['Giving only the access that is needed', 'Giving everyone root', 'Having few users', 'Using short passwords'], 'If an account is stolen, less damage is possible.')
    ],
    interview: [['What is the difference between root and sudo?', 'Root is the administrator account. sudo lets a permitted user run a single command as root, and it is logged.'], ['A new team member needs access to a project folder. What do you do?', 'I create a personal account, add it to the project group with usermod -aG, and check that the folder gives access to the group. I do not share a login.'], ['What is in /etc/passwd?', 'One line per user with the name, IDs, home folder and shell. The password data is in /etc/shadow, which only root can read.']],
    docs: [{ title: 'User management', url: 'https://ubuntu.com/server/docs/how-to/security/user-management/', by: 'Ubuntu Server' }, man('man8/usermod.8.html', 'usermod'), man('man8/sudo.8.html', 'sudo')],
    videos: [vid('19WOD84JFxA', 'Linux Crash Course - Managing Users', LTV, 'en'), vid('vLuFkesBPcM', 'Linux User Account Management | USERADD, USERMOD, Examples', MP, 'hi')],
    cards: [['What does the `a` in `usermod -aG` mean?', 'Append: add the group and keep the old ones.'], ['Which user has UID 0?', 'Root.'], ['When does a new group membership start to work?', 'After the user logs in again.'], ['What is least privilege?', 'Giving only the access that is needed.']]
  },
  {
    id: '1-5', stage: 1, minutes: 40, title: 'Permissions',
    goal: 'Read a permission line, choose the right numbers, and fix "Permission denied" without opening the door to everyone.',
    why: ['"Permission denied" is one of the most common messages on a server. Many people "fix" it with `chmod 777`, which lets everyone change the file.', 'ChaiCart\'s order file has customer names in it. The wrong permission could show it to anyone with an account.'],
    terms: [['Permission', 'A rule about who may do what with a file.'], ['Owner', 'The user a file belongs to.'], ['Read, write, execute (r, w, x)', 'See the content, change the content, run it as a program.'], ['Mode', 'All permissions of a file, written as letters (`rw-r-----`) or numbers (`640`).'], ['Others', 'Every user who is not the owner and not in the file\'s group.'], ['Script', 'A text file with commands that run one after another.']],
    explain: [
      ['Read the line in four parts', 'Take `-rw-r-----`. The first sign is the type: `-` for a file, `d` for a folder. Then come three groups of three.', ['Owner: `rw-` may read and write.', 'Group: `r--` may only read.', 'Others: `---` may do nothing.']],
      ['Numbers are a short form', 'Read is 4, write is 2, execute is 1. Add them for each group.', ['`640`: owner 4+2, group 4, others 0. Good for private data.', '`644`: everyone may read. Good for web pages.', '`755`: everyone may read and run it. Good for folders and shared programs.', '`600`: only the owner. Needed for private keys.']],
      ['Folders are special', 'For a folder, `x` means "may go inside". Without it, you cannot reach any file in the folder, even if the file itself allows you.'],
      ['Ask three questions', 'Who is trying? Who owns the file? What does that person need? Then change only that.']
    ],
    analogy: 'A file is a **notebook in a shared house**. The **owner** can write in it. The **family** (group) may read it. **Visitors** (others) may not touch it. `chmod 777` puts the notebook on the street with a pen.',
    diagram: { title: 'Reading -rw-r-----', type: 'board', items: [['Owner: rw-', ['4 + 2 = 6', 'Read and write']], ['Group: r--', ['4 = 4', 'Read only']], ['Others: ---', ['0', 'Nothing']]] },
    commandIntro: 'Start in `~/shop`. If you have not made the group `shopteam` yet, run `sudo groupadd shopteam` first.',
    commands: [
      c('See the permissions of a file', 'ls -l menu.txt', [['-rw-r--r--', 'Type and permissions'], ['vagrant vagrant', 'Owner, then group'], ['38', 'Size in bytes']], '-rw-r--r-- 1 vagrant vagrant 38 Dec 27 09:00 menu.txt', S),
      c('Make the orders private', 'chmod 640 orders.csv', [['chmod', 'Change mode'], ['640', 'Owner reads and writes, group reads, others nothing'], ['orders.csv', 'The file']], QUIET),
      c('See the mode as a number', "stat -c '%a %n' orders.csv", [['stat', 'Shows details of a file'], ["-c '%a %n'", 'Prints only the mode and the name']], '640 orders.csv'),
      c('Give a file to a group', 'sudo chown vagrant:shopteam orders.csv', [['chown', 'Change owner. Only root may do this, so we use sudo'], ['vagrant:shopteam', 'Owner, then group']], QUIET),
      c('Make a script', 'echo \'echo "Shop is open"\' > open.sh', [['echo', 'Prints the text inside the single quotes'], ['> open.sh', 'Saves it in a file. The file now holds one command']], QUIET),
      c('Allow the script to run', 'chmod u+x open.sh', [['u', 'The user who owns the file. `g` is group and `o` is others'], ['+x', 'Add permission to run it']], QUIET),
      c('Run the script', './open.sh', [['./', 'In this folder. Linux does not look here by itself'], ['open.sh', 'The script']], 'Shop is open')
    ],
    errors: [
      ['"bash: ./open.sh: Permission denied"', 'The script has no `x` permission.', 'Run `chmod u+x open.sh`.'],
      ['"chown: changing ownership of \'menu.txt\': Operation not permitted"', 'Only root may give files away.', 'Use `sudo chown`, if the change is right.'],
      ['The file allows reading, but you still get "Permission denied"', 'A folder in the path does not let you in.', 'Check each folder: `ls -ld /home /home/vagrant /home/vagrant/shop`.']
    ],
    task: { intro: 'Protect ChaiCart\'s files. Write down your reason for each number.', steps: ['Set `orders.csv` so that only you and the group `shopteam` can read it, and only you can change it.', 'Set `menu.txt` so that everyone can read it, and only you can change it.', 'Set the `backup` folder to `700`.', 'Create `hello.sh`, make it executable and run it.', 'Ubuntu keeps other users out of your home folder. Let them pass through it for this test: `chmod o+x ~`. They still cannot list it.', 'Create a test user with `sudo useradd -m tester`. Run `sudo -u tester cat /home/vagrant/shop/orders.csv` and check that it fails.', 'Check that the same user can read the menu: `sudo -u tester cat /home/vagrant/shop/menu.txt`. Then undo the first change with `chmod o-x ~`.'], check: ['`stat` shows 640, 644 and 700 for the three items', 'A user outside the group cannot read the orders', 'I can explain why 777 is almost never the answer'] },
    fix: { scene: 'The web program runs as the user `web`. It must read `menu.txt`, but it gets "Permission denied". The file belongs to `vagrant:shopteam` with mode 640. The user `web` is not in the group. All folders in the path are fine.', ask: 'What is the best fix?', pick: ['Add `web` to the group `shopteam`, then restart the program', 'Run `chmod 777 menu.txt`', 'Run the web program as root', 'Delete the file and make it again'], hint: 'What is the smallest change that gives `web` read access?', answer: 'Add `web` to the group `shopteam`, then restart the program.', why: 'The group already has read permission, which is all the program needs. 777 lets every user change the menu. Running as root gives the program power over the whole server. The restart is needed because groups are read when a program starts.' },
    quiz: [
      q('What does `640` mean?', ['Owner reads and writes, group reads, others nothing', 'Everyone reads and writes', 'Only root can read', 'The file is 640 bytes'], '6 is 4+2, 4 is read, 0 is nothing.'),
      q('Why is `chmod 777` a bad fix?', ['Every user can change or replace the file', 'It is too slow', 'It deletes the file', 'It works only on folders'], 'It hides the real cause and opens a security hole.'),
      q('What does `x` mean on a folder?', ['You may go inside it', 'It is a program', 'It is hidden', 'It is empty'], 'Without `x` on the folder you cannot reach the files in it.'),
      q('Which number fits a private key that only you may read and change?', ['600', '644', '755', '777'], 'SSH refuses to use a private key that others can read.')
    ],
    interview: [['Explain the permission 755.', 'The owner can read, write and execute. The group and others can read and execute. It is common for folders and programs.'], ['How do you fix "Permission denied"?', 'I find which user is trying and what it needs. I check the owner, group and mode of the file and of each folder in the path. Then I make the smallest change, often a group change, and never 777.'], ['What is the difference between chmod and chown?', 'chmod changes what is allowed. chown changes who owns the file.']],
    docs: [man('man1/chmod.1.html', 'chmod'), man('man1/ls.1.html', 'ls'), { title: 'User management', url: 'https://ubuntu.com/server/docs/how-to/security/user-management/', by: 'Ubuntu Server' }],
    videos: [vid('4e669hSjaX8', 'Linux Crash Course - Understanding File & Directory Permissions', LTV, 'en'), vid('4p2zkY8Q-LQ', 'Linux File Permissions For Beginners [HINDI] | Linux CHMOD Command', MP, 'hi')],
    cards: [['Read, write, execute: which numbers?', '4, 2, 1'], ['What is `rw-r-----` as a number?', '640'], ['What does `x` on a folder allow?', 'Going inside it.'], ['Your script says "Permission denied". First thing to check?', 'Does it have `x`? `chmod u+x script.sh`']]
  },
  {
    id: '1-6', stage: 1, minutes: 35, title: 'Processes',
    goal: 'Find what is making a server slow, and stop it politely.',
    why: ['At 10:00 ChaiCart\'s pages take ten seconds to open. Something is eating the processor.', 'Restarting the whole server may help for an hour, but you learn nothing. Find the process, understand it, then act.'],
    terms: [['Process', 'A program that is running now.'], ['PID', 'Process ID. The number of a running process.'], ['Parent process', 'The process that started another one.'], ['Signal', 'A short message to a process, such as "please stop".'], ['TERM (15)', 'The polite signal. The program can save its work and close.'], ['KILL (9)', 'The hard signal. The system removes the process at once.'], ['Load average', 'How many processes are running or waiting, on average, over 1, 5 and 15 minutes.']],
    explain: [
      ['Every process has an owner', 'A process has the rights of the user who started it. You can stop your own processes. For others you need `sudo`.'],
      ['Ask first, force second', 'Plain `kill` sends TERM. The program can finish writing files and close. `kill -9` gives it no chance, so data can be lost. Wait some seconds between the two.'],
      ['How to read load average', 'Compare it with the number of CPU cores, which `nproc` shows. On a server with 2 cores, a load of 2 means both are busy. A load of 6 means that work is waiting.'],
      ['Find out why', 'If a process comes back after you stop it, something starts it again. It may be a service or a timed job. Fix the cause there.']
    ],
    analogy: 'A process is a **customer at a table**. TERM is the waiter saying "we are closing, please finish". KILL is **security carrying them out**, with the food still on the plate. You ask nicely first.',
    diagram: { title: 'Stopping a process safely', type: 'flow', items: [['Find', '`ps aux --sort=-%cpu`'], ['Understand', 'What is it? Who owns it?'], ['Ask', '`kill PID` and wait'], ['Force', '`kill -9 PID`, only if needed']] },
    commandIntro: 'The numbers on your server will be different. To get a busy process to practise with, run `yes > /dev/null &`. It writes the letter y without stopping. The `&` runs it in the background.',
    commands: [
      c('See the load', 'uptime', [['uptime', 'Shows how long the server has run, and the load average']], ' 10:02:11 up  2:14,  1 user,  load average: 0.98, 0.78, 0.49', S),
      c('List the busiest processes', 'ps aux --sort=-%cpu | head -n 3', [['ps aux', 'All processes from all users'], ['--sort=-%cpu', 'Highest processor use first. The minus means descending'], ['head -n 3', 'The titles and the top two']], 'USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\nvagrant     1822 99.0  0.0   5684  1920 pts/0    R    10:01   0:41 yes\nroot           1  0.0  0.6  22148 13220 ?        Ss   07:48   0:01 /sbin/init', S),
      c('Find a process by name', 'pgrep -a yes', [['pgrep', 'Finds process numbers by name'], ['-a', 'Also shows the full command']], '1822 yes', S),
      c('Ask a process to stop', 'kill 1822', [['kill', 'Sends a signal. The normal one is TERM, which asks politely'], ['1822', 'The PID. Use your own number']], QUIET, S),
      c('Force a process to stop', 'kill -9 1822', [['-9', 'KILL. The process cannot refuse and cannot save']], QUIET, S),
      c('See the memory', 'free -h', [['free', 'Shows memory use'], ['-h', 'Easy units'], ['available', 'The number that matters. It is the memory that programs can still get']], '               total        used        free      shared  buff/cache   available\nMem:           1.9Gi       342Mi       1.2Gi       1.0Mi       420Mi       1.6Gi\nSwap:             0B          0B          0B', { sample: true, note: 'For a live view, run `top` and press q to leave.' })
    ],
    errors: [
      ['"kill: (1822) - No such process"', 'It already stopped, or you typed another number.', 'List the processes again and check the PID.'],
      ['"kill: (688) - Operation not permitted"', 'The process belongs to another user.', 'Find out what it is first. Then use `sudo` if stopping it is right.'],
      ['The process stops and comes back with a new PID', 'A service manager starts it again.', 'Use `systemctl`, which is the next lesson.']
    ],
    task: { intro: 'Create a problem, find it, and fix it.', steps: ['Start a busy process: `yes > /dev/null &`.', 'Look at the load with `uptime`.', 'Find the process with `ps aux --sort=-%cpu | head`.', 'Write down its PID, owner and CPU use.', 'Stop it with plain `kill`.', 'Check with `pgrep -a yes` that it is gone.', 'Run `uptime` again after one minute and compare.'], check: ['I found the process without knowing its number before', 'I used plain `kill`, not `kill -9`', 'I can explain what load average means'] },
    fix: { scene: 'A report program uses 100% of one core. The team confirms it is stuck and may be stopped. You ran `kill 1822` one second ago, and it is still in the list.', ask: 'What should you do next?', pick: ['Wait some seconds and check again, then use `kill -9` if it is still there', 'Run `kill -9 1`', 'Turn off the server\'s power', 'Stop all processes that you do not know'], hint: 'What does a program do between TERM and stopping?', answer: 'Wait some seconds and check again, then use `kill -9` if it is still there.', why: 'TERM gives the program time to save and close, which can take a moment. `kill -9` is the last step. Never touch process 1, because it is the parent of the whole system.' },
    quiz: [
      q('What is a PID?', ['The number of a running process', 'The password of a user', 'A type of disk', 'The port of a website'], 'You use the PID to stop one exact process.'),
      q('Which signal does plain `kill` send?', ['TERM, a polite request', 'KILL, by force', 'None', 'RESTART'], 'The program may clean up and then close.'),
      q('A server has 4 cores and a load average of 12. What does it mean?', ['Work is waiting for the processor', 'The server is resting', 'The disk is full', 'There are 12 users'], 'About 4 can run at one moment. The rest wait.'),
      q('Which number in `free -h` tells you how much memory programs can still get?', ['available', 'total', 'shared', 'used'], 'Linux uses free memory as a cache and gives it back when needed.')
    ],
    interview: [['A server is slow. How do you find the cause?', 'I check load with uptime, then use top or ps sorted by CPU and memory. I also check disk and logs. I find out what the process is before I stop it.'], ['What is the difference between kill and kill -9?', 'kill sends TERM, so the program can close properly. kill -9 removes it at once and it cannot clean up. I use -9 only when TERM does not work.'], ['What is load average?', 'The average number of processes running or waiting, over 1, 5 and 15 minutes. I compare it with the number of cores.']],
    docs: [man('man1/ps.1.html', 'ps'), man('man1/kill.1.html', 'kill'), man('man7/signal.7.html', 'signal: list of signals')],
    videos: [vid('5ER65GtElmo', 'How to use the kill command in Linux (Linux Crash Course Series)', LTV, 'en'), vid('u9xbE7DqaD8', 'Linux Process Management in Hindi | ps, top, kill, nice, jobs, bg, fg', 'EduSprint', 'hi')],
    cards: [['TERM or KILL: which one first?', 'TERM. It lets the program close properly.'], ['What do you compare load average with?', 'The number of CPU cores.'], ['How do you list the busiest processes?', '`ps aux --sort=-%cpu | head`'], ['Which column of `free -h` matters most?', 'available']]
  },
  {
    id: '1-7', stage: 1, minutes: 45, title: 'Services with systemd',
    goal: 'Turn the ChaiCart web page into a service that starts by itself and comes back after a crash.',
    why: ['Someone started ChaiCart\'s website by typing a command. When they closed the laptop, the shop went offline.', 'A service runs in the background without a person. It can start when the server boots and restart after a crash.'],
    terms: [['Service', 'A program that runs in the background, such as a web server. Also called a daemon.'], ['systemd', 'The program that starts and watches services on most Linux servers.'], ['Unit file', 'A small text file that tells systemd how to run a service.'], ['Enable', 'Start automatically when the server boots.'], ['Boot', 'The moment a computer starts up.'], ['Exit code', 'The number a program returns when it ends. 0 means success.']],
    explain: [
      ['Start and enable are different', '`start` runs the service now. `enable` starts it at every boot. You usually want both: `sudo systemctl enable --now chaicart`.'],
      ['What is in the unit file', ['`User=vagrant`: run as a normal user, not as root.', '`WorkingDirectory=`: the folder with the web page. It must exist.', '`ExecStart=`: the program, with its full path.', '`Restart=on-failure`: start again after a crash.', '`WantedBy=multi-user.target`: start in the normal boot of a server.']],
      ['Tell systemd about changes', 'systemd keeps its own copy of the unit file. After you edit the file, run `daemon-reload`, then `restart`.'],
      ['A failed service tells you why', '`systemctl status` shows the state and the last log lines. Read them before you try again.'],
      ['Our web server is only for practice', '`python3 -m http.server` is a simple test server. You will use Nginx, a real web server, in Stage 2.']
    ],
    analogy: 'systemd is the **shift manager** of a restaurant. The unit file is the **job card**: who works, where, and what to do. "Enable" puts the person on **every day\'s rota**. If someone faints, the manager calls them back to work.',
    diagram: { title: 'What systemd does with your service', type: 'flow', loop: 'After a crash, systemd starts the service again', items: [['Unit file', 'chaicart.service'], ['systemd', 'Reads it'], ['Process', 'Runs in the background'], ['Watch', 'Notices a crash']] },
    commandIntro: 'First create the unit file from the task below. If you use WSL, change `vagrant` in the file to your own user name. WSL also needs systemd turned on, which is normal in new installs. See the WSL page under "Read and watch".',
    commands: [
      c('Tell systemd to read the new file', 'sudo systemctl daemon-reload', [['systemctl', 'Controls systemd'], ['daemon-reload', 'Reads all unit files again']], QUIET, S),
      c('Start now, and at every boot', 'sudo systemctl enable --now chaicart', [['enable', 'Start at boot'], ['--now', 'Also start it now'], ['chaicart', 'The service name, from the file chaicart.service']], 'Created symlink /etc/systemd/system/multi-user.target.wants/chaicart.service → /etc/systemd/system/chaicart.service.', S),
      c('See the state', 'systemctl status chaicart', [['status', 'Shows if it runs, its PID and the last log lines']], '● chaicart.service - ChaiCart web page\n     Loaded: loaded (/etc/systemd/system/chaicart.service; enabled; preset: enabled)\n     Active: active (running) since Sun 2026-12-27 10:12:03 UTC; 5s ago\n   Main PID: 2041 (python3)', { sample: true, note: 'Press q if the text does not return you to the prompt.' }),
      c('Ask the service for the page', 'curl http://localhost:8080', [['curl', 'Sends a web request'], ['localhost', 'This same computer'], [':8080', 'The port, which is the door number of the service']], '<h1>ChaiCart</h1>', S),
      c('Restart after a change', 'sudo systemctl restart chaicart', [['restart', 'Stops it and starts it again']], QUIET, S),
      c('Stop the service', 'sudo systemctl stop chaicart', [['stop', 'Stops it now. If it is enabled, it still starts at the next boot']], QUIET, S)
    ],
    errors: [
      ['"Unit chaicart.service could not be found."', 'The file is missing, has another name, or systemd has not read it.', 'Check `/etc/systemd/system/chaicart.service`, then run `sudo systemctl daemon-reload`.'],
      ['"status=203/EXEC"', 'systemd could not run the program in `ExecStart`.', 'Use the full path. `which python3` shows it.'],
      ['"status=200/CHDIR"', 'The folder in `WorkingDirectory` does not exist.', 'Correct the path in the unit file, then run daemon-reload and restart.'],
      ['"Address already in use" in the log', 'Another program uses port 8080.', 'Find it with `sudo ss -ltnp`. Stop it or choose another port.']
    ],
    task: { intro: 'Make ChaiCart start by itself. Save the file below as `/etc/systemd/system/chaicart.service`. Use `sudo nano /etc/systemd/system/chaicart.service`, paste, press Ctrl+O and Enter to save, and Ctrl+X to leave.', steps: ['Create the unit file.', 'Run daemon-reload, then enable and start the service.', 'Check it with `systemctl status` and `curl`.', 'Open `http://localhost:8080` in the browser on your own computer. With Multipass, use the address from `multipass info chaicart` in place of `localhost`.', 'Test the restart: find the PID in the status, run `sudo kill -9 PID`, wait a second and check the status again.', 'Leave the server and restart it: `vagrant reload`, `multipass restart chaicart`, or `wsl --shutdown` in PowerShell. Go back in and check that the shop is running.'], files: [['chaicart.service', P.unit]], check: ['The page opens in my browser', 'The service came back after I killed it', 'The service runs after a reboot'] },
    fix: { scene: 'Someone renamed a folder. Now the shop is down:', code: '$ systemctl status chaicart\n× chaicart.service - ChaiCart web page\n     Active: failed (Result: exit-code)\n   Main PID: 2210 (code=exited, status=200/CHDIR)\n\nchaicart.service: Changing to the requested working directory failed: No such file or directory\n\n$ grep WorkingDirectory /etc/systemd/system/chaicart.service\nWorkingDirectory=/home/vagrant/shop/website\n$ ls /home/vagrant/shop\naccess.log  backup  menu.txt  orders.csv  site', ask: 'What is the right fix?', pick: ['Correct the path to `/home/vagrant/shop/site`, run daemon-reload, then restart', 'Run `chmod 777` on the shop folder', 'Reinstall Python', 'Restart the service again and again'], hint: 'Compare the folder in the unit file with the list of folders.', answer: 'Correct the path to `/home/vagrant/shop/site`, run daemon-reload, then restart.', why: 'The log says the folder does not exist, and the list confirms it. Restarting without a change gives the same error. daemon-reload is needed because systemd keeps its own copy of the file.' },
    quiz: [
      q('What does `systemctl enable` do?', ['Starts the service at every boot', 'Starts it only now', 'Deletes the service', 'Shows the log'], 'Use `enable --now` to do both.'),
      q('You edited a unit file. What comes before `restart`?', ['`sudo systemctl daemon-reload`', '`sudo apt update`', '`chmod 777`', 'Nothing'], 'systemd must read the file again.'),
      q('Why use `User=vagrant` and not root?', ['If the program is attacked, it can do less damage', 'Root is slower', 'systemd does not allow root', 'It uses less memory'], 'This is least privilege for a service.'),
      q('What should you do first when a service fails?', ['Read `systemctl status` and the log', 'Reinstall Linux', 'Restart it many times', 'Delete the unit file'], 'The reason is usually in the last lines.')
    ],
    interview: [['What is systemd?', 'The first process on most Linux servers. It starts services in the right order, watches them, restarts them if configured, and collects their logs.'], ['What is the difference between start and enable?', 'start runs a service now. enable makes it start at boot. They are separate, so I usually use enable --now.'], ['A service does not start. What do you do?', 'I read systemctl status and journalctl -u for that service. I look for the exit status, then check the program path, the folder, permissions and the port.']],
    docs: [man('man1/systemctl.1.html', 'systemctl'), man('man5/systemd.service.5.html', 'systemd.service: unit file settings'), { title: 'Use systemd in WSL', url: 'https://learn.microsoft.com/en-us/windows/wsl/systemd', by: 'Microsoft Learn' }],
    videos: [vid('5JVBpXiYMKo', 'Linux Crash Course - systemd: Using the systemctl command', LTV, 'en'), vid('AhfhWqlijR4', '11. Linux Systemd & Systemctl: Master Service Management for Beginners In Hindi', 'Rookie Coder', 'hi')],
    cards: [['start or enable: which one is for boot?', 'enable'], ['What do you run after editing a unit file?', '`sudo systemctl daemon-reload`, then restart.'], ['Where do you put your own unit files?', '`/etc/systemd/system/`'], ['What does `Restart=on-failure` do?', 'Starts the service again after a crash.']]
  },
  {
    id: '1-8', stage: 1, minutes: 30, title: 'Packages and updates',
    goal: 'Install, update and remove software from a trusted source.',
    why: ['You need a tool on ChaiCart\'s server. Downloading a random file from the internet could install malware.', 'Old software also has known security holes. Regular updates close them.'],
    terms: [['Package', 'A program packed with its files and a list of what it needs.'], ['Package manager', 'The tool that installs, updates and removes packages. Ubuntu uses apt.'], ['Repository', 'A trusted online store of packages.'], ['Dependency', 'Another package that a program needs to work.'], ['Package index', 'The local list of packages and versions. `apt update` refreshes it.']],
    explain: [
      ['update is not upgrade', '`apt update` only refreshes the list. `apt upgrade` installs the newer versions. Always run update first.'],
      ['Why packages are safer', 'apt checks a digital signature, which proves that the package list came from the repository and was not changed on the way.'],
      ['Other distributions', 'The idea is the same everywhere. Ubuntu and Debian use `apt`. Red Hat and Fedora use `dnf`. Alpine uses `apk`. You will meet Alpine in Docker.'],
      ['Updating a real server', 'An update can restart services. On a real server, teams test updates on a copy first, choose a quiet time, and have a way back.'],
      ['Be careful with "curl | bash"', 'Some websites tell you to pipe a script from the internet into Bash. That runs unknown code. Use the package from the repository if there is one.']
    ],
    analogy: 'The repository is a **trusted supermarket**. `apt update` brings the **new price list**. `apt install` brings the item **and everything needed to cook it**. A random download is food from a stranger\'s car.',
    diagram: { title: 'What apt install does', type: 'flow', items: [['Index', 'Finds the package'], ['Dependencies', 'Adds what it needs'], ['Download', 'Checks the signature and files'], ['Install', 'Puts files in place']] },
    commandIntro: 'Your practice server needs the internet for this lesson. Everything here is free.',
    commands: [
      c('Refresh the package list', 'sudo apt update', [['apt', 'The package manager'], ['update', 'Downloads the newest list. It installs nothing']], 'Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nReading package lists... Done\nBuilding dependency tree... Done\n12 packages can be upgraded. Run \'apt list --upgradable\' to see them.', S),
      c('Install a program', 'sudo apt install -y tree', [['install', 'Downloads and installs'], ['-y', 'Answers yes to the question. Leave it out when you want to read the list first'], ['tree', 'A small tool that draws folders']], 'The following NEW packages will be installed:\n  tree\nUnpacking tree (2.1.1-2ubuntu3) ...\nSetting up tree (2.1.1-2ubuntu3) ...', S),
      c('Use it', 'tree ~/shop', [['tree', 'Draws the folder'], ['~/shop', 'The folder to draw']], '/home/vagrant/shop\n├── access.log\n├── backup\n├── menu.txt\n├── orders.csv\n└── site\n    └── index.html\n\n3 directories, 4 files', { sample: true, note: 'You will see your own files too. The number of folders can differ by one between versions of `tree`.' }),
      c('Install newer versions of everything', 'sudo apt upgrade', [['upgrade', 'Updates installed packages. It shows a list and asks first']], 'The following packages will be upgraded:\n  curl libcurl4t64 openssh-server ...\nDo you want to continue? [Y/n]', S),
      c('See what is installed', 'apt list --installed | grep tree', [['list --installed', 'Lists installed packages'], ['grep tree', 'Keeps only lines with this word']], 'tree/noble,now 2.1.1-2ubuntu3 amd64 [installed]', S),
      c('Remove a program', 'sudo apt remove tree', [['remove', 'Deletes the program but keeps its settings. `purge` deletes both']], 'The following packages will be REMOVED:\n  tree\nDo you want to continue? [Y/n]', S)
    ],
    errors: [
      ['"E: Could not open lock file ... (13: Permission denied)"', 'You are not root.', 'Put `sudo` in front.'],
      ['"E: Unable to locate package"', 'The list is old, or the name is wrong.', 'Run `sudo apt update`, then search with `apt search word`.'],
      ['"Could not get lock /var/lib/dpkg/lock-frontend. It is held by process ..."', 'Another update is running, often an automatic one.', 'Wait some minutes. Do not delete the lock file.']
    ],
    task: { intro: 'Give ChaiCart\'s server a safe toolbox.', steps: ['Refresh the package list.', 'See what could be upgraded with `apt list --upgradable`.', 'Run `sudo apt upgrade` and read the list before you answer.', 'Install `tree` and `ncdu`.', 'Check where the program is with `which tree`.', 'Save the list of installed packages with `apt list --installed > ~/shop/packages.txt`.'], check: ['`tree` and `ncdu` run', 'I can explain update and upgrade', '`packages.txt` exists'] },
    fix: { scene: 'This is a brand new server. You are sure that the name is correct:', code: '$ sudo apt install tree\nReading package lists... Done\nE: Unable to locate package tree', ask: 'Which command do you run first?', accept: [/^sudo\s+(apt|apt-get)\s+update$/], hint: 'The server does not have a list of packages yet.', answer: '`sudo apt update`', why: 'A new server often has an empty or old package list. After the update, the install works. You will see this again when you build Docker images.' },
    quiz: [
      q('What does `apt update` do?', ['Refreshes the list of available packages', 'Installs all new versions', 'Restarts the server', 'Deletes old files'], 'The installing is done by `apt upgrade` or `apt install`.'),
      q('What is a dependency?', ['A package that another program needs', 'A broken program', 'A type of user', 'An old version'], 'apt installs dependencies for you.'),
      q('Why install from a repository?', ['The packages are signed and get updates', 'It costs more', 'It avoids passwords', 'It uses no disk space'], 'A file from an unknown site may be changed or harmful.'),
      q('You see "It is held by process 3120" from apt. What should you do?', ['Wait for the other update to finish', 'Delete the lock file', 'Reinstall Linux', 'Use `chmod 777`'], 'Two updates at the same time could damage the package data.')
    ],
    interview: [['What is the difference between apt update and apt upgrade?', 'update refreshes the package list. upgrade installs newer versions of what I already have.'], ['How would you update a production server?', 'I would read what will change, test it on a similar server, make sure there is a backup or a way back, choose a quiet time, and check the services afterwards.'], ['Why not run a script from the internet with curl and bash?', 'It runs code that I have not read, often with root rights. I prefer signed packages. If I must use a script, I download it and read it first.']],
    docs: [{ title: 'Install and manage packages', url: 'https://ubuntu.com/server/docs/how-to/software/package-management/', by: 'Ubuntu Server' }, { title: 'Debian package management', url: 'https://www.debian.org/doc/manuals/debian-reference/ch02.en.html', by: 'Debian' }],
    videos: [vid('1kicKTbK768', 'Linux Crash Course - The apt Command', LTV, 'en'), vid('9lVENmhMb18', 'apt Command in Linux in Hindi | update, install, remove', 'eduKaksha Tech', 'hi')],
    cards: [['update or upgrade: which one installs?', 'upgrade'], ['What is a repository?', 'A trusted online store of packages.'], ['"Unable to locate package" on a new server. First step?', '`sudo apt update`'], ['What does apt do with dependencies?', 'It installs them automatically.']]
  },
  {
    id: '1-9', stage: 1, minutes: 35, title: 'Logs',
    goal: 'Read service and system logs, find the first error, and stop logs from filling the disk.',
    why: ['A customer says "it broke at ten past nine". You were asleep. The logs were awake.', 'Good engineers do not guess. They find the first unusual line at the right time.'],
    terms: [['Log', 'A record of events, usually one line per event.'], ['Journal', 'The place where systemd stores logs from services.'], ['journalctl', 'The command that reads the journal.'], ['Log level', 'How serious a line is, such as info, warning or error.'], ['Log rotation', 'Starting a new log file regularly and deleting old ones.'], ['Timestamp', 'The date and time on a log line.']],
    explain: [
      ['Two places to look', ['**The journal:** services managed by systemd write here. Read it with `journalctl`.', '**Files in `/var/log`:** for example `auth.log` for logins. Many web servers also write files here.']],
      ['A simple method', ['Ask **when** it started.', 'Open the log for that service and that time.', 'Look for the **first** error. Later errors are often only results of the first one.', 'Search for that exact message.']],
      ['Rotation protects the disk', 'A log that grows for ever fills the disk. `logrotate` renames the old file, compresses it, and deletes very old ones. Most packages set this up. Your own programs need it too.'],
      ['Logs can hold private data', 'Never write passwords or card numbers to a log. Remove names and addresses before you share a log or paste it into an AI tool.']
    ],
    analogy: 'Logs are the **security camera** of your server. You do not watch the whole week. You go to **ten past nine** and look for the first strange thing.',
    diagram: { title: 'From complaint to cause', type: 'flow', items: [['When?', '"About 09:10"'], ['Which service?', '`journalctl -u chaicart`'], ['First error', 'Not the last one'], ['Cause', 'Fix it and check again']] },
    commandIntro: 'You need the `chaicart` service from lesson 7. Restart it once, so that there is something to read.',
    commands: [
      c('Read the last lines of one service', 'journalctl -u chaicart -n 3 --no-pager', [['journalctl', 'Reads the journal'], ['-u chaicart', 'Only this unit (service)'], ['-n 3', 'The last three lines'], ['--no-pager', 'Prints the text and returns to the prompt']], 'Dec 27 10:20:41 chaicart systemd[1]: Stopping chaicart.service - ChaiCart web page...\nDec 27 10:20:41 chaicart systemd[1]: Stopped chaicart.service - ChaiCart web page.\nDec 27 10:20:41 chaicart systemd[1]: Started chaicart.service - ChaiCart web page.', { sample: true, note: 'If you see too little, add `sudo`.' }),
      c('Show logs since a time', 'sudo journalctl --since "1 hour ago"', [['--since', 'The start time. "09:00", "yesterday" and "2026-12-27 09:00" also work'], ['--until', 'You can add an end time in the same way']], 'Dec 27 09:58:02 chaicart systemd[1]: Started session-4.scope - Session 4 of User vagrant.', S),
      c('Show only errors', 'sudo journalctl -p err -n 5', [['-p err', 'Priority error, and anything more serious']], '-- No entries --', { sample: true, note: 'An empty answer is good news.' }),
      c('Follow a log live', 'journalctl -u chaicart -f', [['-f', 'Follow. New lines appear as they happen']], 'Dec 27 10:22:07 chaicart python3[2041]: 127.0.0.1 - - [27/Dec/2026 10:22:07] "GET / HTTP/1.1" 200 -', { sample: true, note: 'Press Ctrl+C to stop following. The service keeps running.' }),
      c('See recent logins', 'sudo tail -n 2 /var/log/auth.log', [['tail', 'The end of a file'], ['/var/log/auth.log', 'Logins and sudo commands']], 'Dec 27 08:58:11 chaicart sshd[731]: Server listening on 0.0.0.0 port 22.\nDec 27 08:59:40 chaicart sshd[1190]: Accepted publickey for vagrant from 10.0.2.2 port 51022 ssh2', { sample: true, note: 'Ubuntu 24.04 writes the time in a longer form, such as `2026-12-27T08:59:40.123456+00:00`.' }),
      c('Write your own line to the log', 'logger "Backup finished"', [['logger', 'Sends a line to the system log'], ['"Backup finished"', 'The message']], QUIET, { sample: true, note: 'Find it again with `journalctl -n 5`.' })
    ],
    errors: [
      ['"Hint: You are currently not seeing messages from other users and the system."', 'Your user may see only part of the journal.', 'Use `sudo journalctl`.'],
      ['The terminal seems stuck after `journalctl`', 'The text opened in a pager, which shows one page at a time.', 'Press Space for more and q to leave.'],
      ['The log has no lines for the time you want', 'The server clock may use another time zone, often UTC.', 'Compare with `date`, then change your search time.']
    ],
    task: { intro: 'Be the detective for ChaiCart.', steps: ['Restart the `chaicart` service.', 'Read its last five log lines.', 'Open the page with `curl`, then a page that does not exist: `curl localhost:8080/menoo`.', 'Find both requests in the journal.', 'Write a line with `logger "Checked by me"` and find it.', 'See how much space the journal uses with `journalctl --disk-usage`.', 'List the rotation settings with `ls /etc/logrotate.d`.'], check: ['I found the 200 and the 404 in the journal', 'I can read the log of one service for one hour', 'I can explain log rotation'] },
    fix: { scene: 'Orders stopped working. This is the log of the order program:', code: '09:09:58 INFO  order 118 saved\n09:10:02 ERROR cannot write /var/lib/orders/data: No space left on device\n09:10:02 ERROR order 119 failed\n09:10:05 ERROR order 120 failed\n09:10:09 WARN  too many failed orders\n09:10:09 ERROR health check failed', ask: 'Which line shows the cause?', pick: ['`cannot write ... No space left on device`', '`health check failed`', '`order 120 failed`', '`too many failed orders`'], hint: 'Read from the top. Where does it change from good to bad?', answer: '`cannot write ... No space left on device`', why: 'It is the first error, and it explains all the others. The disk is full, so no order can be saved. The next lesson shows how to fix that.' },
    quiz: [
      q('Which command reads the logs of the service chaicart?', ['`journalctl -u chaicart`', '`ls chaicart`', '`log chaicart`', '`apt log chaicart`'], '`-u` means unit.'),
      q('A log has 40 errors in one minute. Which one do you study first?', ['The first one', 'The last one', 'The longest one', 'Any one'], 'Later errors are often results of the first.'),
      q('What does log rotation prevent?', ['Logs filling the disk', 'Users logging in', 'Programs starting', 'Time zone mistakes'], 'Old logs are compressed and then deleted.'),
      q('What must never go into a log?', ['Passwords', 'Timestamps', 'Error messages', 'Service names'], 'Many people and tools can read logs.')
    ],
    interview: [['How do you investigate a problem that happened last night?', 'I ask for the time and what the user saw. I read the service logs for that period with journalctl --since and --until, find the first error, and compare it with recent changes.'], ['What is log rotation?', 'It starts a new log file regularly, compresses the old ones and deletes the oldest. It stops logs from filling the disk.'], ['What should not be logged?', 'Passwords, keys, card data and unnecessary personal data. If it happens, I treat the secret as leaked and change it.']],
    docs: [man('man1/journalctl.1.html', 'journalctl'), man('man8/logrotate.8.html', 'logrotate')],
    videos: [vid('0dG3vUYt7Uk', 'journalctl Basics: How to Easily Check Your Linux Logs', LTV, 'en'), vid('tA-32BLjrFA', 'Linux Log Monitoring | How to Do Log Analysis?', MP, 'hi')],
    cards: [['How do you follow a service log live?', '`journalctl -u name -f`'], ['First or last error: where is the cause?', 'Usually the first.'], ['What does logrotate do?', 'Replaces, compresses and deletes old logs.'], ['Where are login events on Ubuntu?', '`/var/log/auth.log`']]
  },
  {
    id: '1-10', stage: 1, minutes: 35, title: 'Disk space',
    goal: 'Find what fills a disk and free space without deleting something important.',
    why: ['When a disk is full, databases stop, logs stop and logins can fail. It is a very common reason for a server problem.', 'The wrong cleanup is worse than a full disk. You need to know what a file is before you remove it.'],
    terms: [['File system', 'The way files are organised on a disk.'], ['Mount', 'To connect a disk to a folder in the tree. The folder is the mount point.'], ['Inode', 'A small record for each file. A disk has a limited number.'], ['df', 'Disk free. Shows space for each file system.'], ['du', 'Disk usage. Shows the size of folders and files.']],
    explain: [
      ['df first, du second', '`df -h` tells you **which** disk is full. `du` tells you **what** uses the space. Go down one folder at a time and follow the largest number.'],
      ['Common causes', ['Logs that nobody rotates.', 'Old backups in the same place as the data.', 'Old packages. `sudo apt clean` removes downloaded package files.', 'Later in this course: unused Docker images.']],
      ['Do not delete a log that is in use', 'If a program has the file open, `rm` removes the name but not the space. Empty the file with `sudo truncate -s 0 file`, or restart the program after you delete it.'],
      ['Full, but df shows free space?', 'Check `df -i`. Millions of tiny files can use all inodes. New files then fail with the same message: "No space left on device".'],
      ['Clean up, then prevent', 'Freeing space is only the first half. Ask why it filled up. Then add rotation, a limit or an alert.']
    ],
    analogy: '`df` is the **fuel gauge**: it shows that the tank is almost empty. `du` is **looking in each cupboard** to find who used the space. Throwing out the biggest box without opening it is how wedding photos get lost.',
    diagram: { title: 'Follow the largest number', type: 'flow', items: [['df -h', '/ is 96% full'], ['/var', '23 GB'], ['/var/log', '23 GB'], ['debug.log', 'Found it']] },
    commandIntro: 'These commands only look, except `truncate`. Sizes on your server will differ.',
    commands: [
      c('See how full each disk is', 'df -h', [['df', 'Disk free'], ['-h', 'Easy units'], ['Use%', 'Watch this column. Above 80% needs attention']], 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        30G   29G  1.4G  96% /\ntmpfs           984M     0  984M   0% /dev/shm', S),
      c('Find the largest folders in one place', 'sudo du -h --max-depth=1 /var | sort -h', [['du', 'Disk usage'], ['--max-depth=1', 'Only one level down'], ['/var', 'Where to look'], ['sort -h', 'Sorts sizes such as 4.0K and 23G correctly. The largest is last']], '4.0K\t/var/www\n23G\t/var/log\n23G\t/var', S),
      c('Find very large files', 'sudo find /var -type f -size +100M', [['-type f', 'Files only'], ['-size +100M', 'Larger than 100 megabytes']], '/var/log/chaicart/debug.log', S),
      c('Look inside before you act', 'sudo tail -n 2 /var/log/chaicart/debug.log', [['tail -n 2', 'The last two lines. Never open a huge file in an editor']], 'DEBUG checking cup 881204\nDEBUG checking cup 881205', S),
      c('Empty a log without deleting it', 'sudo truncate -s 0 /var/log/chaicart/debug.log', [['truncate', 'Cuts a file to a size'], ['-s 0', 'Size zero. The old lines are gone for ever']], QUIET, { sample: true, note: 'Copy the last part first if the team may still need it.' }),
      c('Check the inodes', 'df -i /', [['-i', 'Shows inodes, not space'], ['/', 'The root file system']], 'Filesystem      Inodes  IUsed   IFree IUse% Mounted on\n/dev/sda1      1966080  84211 1881869    5% /', S)
    ],
    errors: [
      ['"No space left on device"', 'The disk is full, or the inodes are used up.', 'Run `df -h` and `df -i` to see which one.'],
      ['"du: cannot read directory: Permission denied"', 'Your user may not see that folder, so the numbers are too small.', 'Use `sudo du`.'],
      ['You deleted a big file but the space did not come back', 'A program still has the file open.', 'Find it with `sudo lsof +L1`, then restart that program.']
    ],
    task: { intro: 'Fill a disk a little, on purpose, and clean it up.', steps: ['Write down the `Use%` of `/`.', 'Make a 500 MB file: `fallocate -l 500M ~/bigfile`.', 'Check `df -h /` again.', 'Pretend you do not know the file. Find it with `du` and `find`.', 'Delete it and check that the space is back.', 'Find the three largest folders under `/var`.'], check: ['I found the file with commands, not from memory', 'I freed the space and proved it with `df`', 'I can explain the difference between `df` and `du`'] },
    fix: { scene: 'ChaiCart\'s disk is 100% full and orders fail. You find the cause. The program is still running and writing to this file. The team says nobody needs the old lines.', code: '$ sudo du -h --max-depth=1 /var/log | sort -h | tail -n 2\n23G\t/var/log/chaicart\n24G\t/var/log\n$ ls -lh /var/log/chaicart\n-rw-r--r-- 1 chaicart chaicart 23G Dec 27 10:31 debug.log', ask: 'What do you do first?', pick: ['Empty it with `sudo truncate -s 0`, then set up log rotation', 'Run `sudo rm -rf /var/log`', 'Delete the orders database, because it is large', 'Restart the server and hope'], hint: 'The program still has the file open. What gives the space back at once?', answer: 'Empty it with `sudo truncate -s 0`, then set up log rotation.', why: 'Truncate frees the space immediately, while the program keeps running. Rotation, and a less talkative log level, stop it from happening again. Deleting all of /var/log would remove evidence and could break services.' },
    quiz: [
      q('Which command shows how full each disk is?', ['`df -h`', '`du -sh`', '`ls -l`', '`free -h`'], '`free -h` shows memory, not disk.'),
      q('What does `du` answer?', ['What is using the space', 'Which user is logged in', 'How fast the disk is', 'Which port is open'], 'Use it after `df` tells you which disk is full.'),
      q('You removed a 10 GB log but `df` shows no change. Why?', ['A program still has the file open', 'Linux needs a day', '`rm` only hides files', 'The disk is broken'], 'The space returns when the program closes the file.'),
      q('`df -h` shows free space, but new files fail with "No space left on device". What do you check?', ['`df -i`', '`uptime`', '`whoami`', '`apt update`'], 'All inodes may be used by many tiny files.')
    ],
    interview: [['A disk is full. What are your steps?', 'I run df -h to find the disk, then du one level at a time to find the cause. I check what the file is and who uses it. I free space safely, for example by truncating an old log, and then I fix the cause with rotation and an alert.'], ['What is the difference between df and du?', 'df reports free and used space for a whole file system. du adds up the sizes of files and folders. They can differ when a deleted file is still open.'], ['What is an inode?', 'A record that describes one file. A file system has a fixed number, so many small files can fill it even when there is free space.']],
    docs: [man('man1/df.1.html', 'df'), man('man1/du.1.html', 'du')],
    videos: [vid('ZRs5zVv_1UU', 'Linux Crash Course - The df and du Commands', LTV, 'en'), vid('7FSRZc_76Ys', 'Linux DISK SPACE Monitoring Commands - DF DU FREE [HINDI]', MP, 'hi')],
    cards: [['df or du: which one shows free space?', 'df'], ['How do you empty a log that is in use?', '`sudo truncate -s 0 file`'], ['What does `df -i` show?', 'Inodes: how many files the disk can still hold.'], ['What comes after freeing space?', 'Fixing the cause, for example with log rotation.']]
  },
  {
    id: '1-11', stage: 1, minutes: 45, title: 'SSH',
    goal: 'Connect to a server with a key, protect the key, and copy files securely.',
    why: ['Real servers are in another building or another country. SSH is how you reach them.', 'Attackers try passwords on open servers all day. A key is far harder to guess than a password.'],
    terms: [['SSH', 'Secure Shell. An encrypted way to use a terminal on another computer.'], ['Key pair', 'Two matching files: a private key and a public key.'], ['Private key', 'Stays on your computer. Never share it.'], ['Public key', 'Goes on the servers you want to enter. Safe to share.'], ['Passphrase', 'A password that protects the private key file.'], ['Fingerprint', 'A short code that identifies a server or a key.'], ['Port 22', 'The usual door number for SSH.']],
    explain: [
      ['How a key opens the door', 'The server has your public key. It sends a challenge that only the matching private key can answer. The private key never leaves your computer.'],
      ['The first connection', 'SSH shows the fingerprint of the server and asks if you trust it. On a real server, compare it with the one your team or provider gives you. If it changes later without a reason, stop and ask.'],
      ['SSH protects you from mistakes', 'SSH refuses a private key that other users can read. The key needs mode `600` and the `~/.ssh` folder needs `700`.'],
      ['Rules for keys', ['One key pair for each person and each computer.', 'Always set a passphrase.', 'Never put a private key in email, chat, Git or an AI tool.', 'If a key leaks, remove its public key from every server at once.']],
      ['You already used it', '`vagrant ssh` is SSH with a key that Vagrant made for you.']
    ],
    analogy: 'The public key is a **padlock** that you can give to anyone. They put it on their door. The private key is the **only key** that opens those padlocks. You can hand out a hundred padlocks. You never hand out the key.',
    diagram: { title: 'Logging in with a key', type: 'flow', items: [['You', 'Ask to log in'], ['Server', 'Sends a challenge'], ['Your computer', 'Answers with the private key'], ['Server', 'Checks with the public key']] },
    commandIntro: 'Run these **inside** your practice server. It will connect to itself, so you need only one machine. `localhost` means "this same computer". The simulator below has a second server called `backup`. With WSL, first install the SSH server: `sudo apt update && sudo apt install -y openssh-server`, then `sudo systemctl enable --now ssh`. Use your own user name in place of `vagrant`.',
    commands: [
      c('Create a key pair', 'ssh-keygen -t ed25519 -C "chaicart practice"', [['ssh-keygen', 'Makes keys'], ['-t ed25519', 'The type. It is modern, short and strong'], ['-C "chaicart practice"', 'A comment, so you know what the key is for']], 'Generating public/private ed25519 key pair.\nEnter file in which to save the key (/home/vagrant/.ssh/id_ed25519):\nEnter passphrase (empty for no passphrase):\nYour identification has been saved in /home/vagrant/.ssh/id_ed25519\nYour public key has been saved in /home/vagrant/.ssh/id_ed25519.pub', { sample: true, note: 'Press Enter to accept the file name. While you type the passphrase, nothing appears on the screen. That is normal.' }),
      c('Look at your public key', 'cat ~/.ssh/id_ed25519.pub', [['.pub', 'The public half. This is the only one you may share']], 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAA... chaicart practice', S),
      c('Allow this key to log in', 'cat ~/.ssh/id_ed25519.pub >> ~/.ssh/authorized_keys', [['>>', 'Adds to the end of the file. A single `>` would replace it and could lock you out'], ['authorized_keys', 'The list of public keys that may log in']], QUIET, { sample: true, note: 'For another server, `ssh-copy-id user@server` does this for you.' }),
      c('Connect', 'ssh vagrant@localhost', [['ssh', 'Starts a secure connection'], ['vagrant', 'The user name on the server'], ['@localhost', 'The server name or IP address']], "The authenticity of host 'localhost (127.0.0.1)' can't be established.\nED25519 key fingerprint is SHA256:...\nAre you sure you want to continue connecting (yes/no/[fingerprint])? yes\nEnter passphrase for key '/home/vagrant/.ssh/id_ed25519':\nvagrant@chaicart:~$", { sample: true, note: 'Type `exit` to leave the connection.' }),
      c('Copy a file through SSH', 'scp ~/shop/menu.txt vagrant@localhost:/tmp/', [['scp', 'Secure copy'], ['~/shop/menu.txt', 'The file to send'], ['vagrant@localhost:/tmp/', 'The server, a colon, then the folder']], 'menu.txt                                      100%   38    41.2KB/s   00:00', S),
      c('Protect the private key', 'chmod 600 ~/.ssh/id_ed25519', [['600', 'Only the owner may read and write']], QUIET, S)
    ],
    errors: [
      ['"Permission denied (publickey)"', 'The server does not have your public key, or you used the wrong user name.', 'Check the user name. Check that your public key is in `~/.ssh/authorized_keys` on the server.'],
      ['"WARNING: UNPROTECTED PRIVATE KEY FILE!"', 'Other users can read your private key.', 'Run `chmod 600` on the key.'],
      ['"Connection refused"', 'No SSH service answers on that address and port.', 'Check the address, and check `systemctl status ssh` on the server.'],
      ['"REMOTE HOST IDENTIFICATION HAS CHANGED!"', 'The server is new, or someone is pretending to be it.', 'Stop. Ask why it changed. After you rebuild your own practice server, it is expected. Then remove the old entry with `ssh-keygen -R servername`.']
    ],
    task: { intro: 'Set up key login on your practice server, and save typing with a config file.', steps: ['Create a key pair with a passphrase.', 'Add the public key to `authorized_keys`.', 'Connect to `localhost` with your key.', 'Save the file below as `~/.ssh/config`, then run `chmod 600 ~/.ssh/config`.', 'Connect with only `ssh shop`.', 'Copy `menu.txt` to `/tmp` with `scp` and check that it arrived.'], files: [['config', 'Host shop\n  HostName localhost\n  User vagrant\n  IdentityFile ~/.ssh/id_ed25519\n']], check: ['`ssh shop` connects me', 'My private key has mode 600 and a passphrase', 'I can explain which key goes on the server'] },
    fix: { scene: 'You copied your key from an old laptop. Now the login fails:', code: "Permissions 0644 for '/home/vagrant/.ssh/id_ed25519' are too open.\nThis private key will be ignored.\nvagrant@backup: Permission denied (publickey).", ask: 'Type the command that fixes the key file', accept: [/^(sudo\s+)?chmod\s+(0?600|0?400|u=rw,go=|go-rwx|go-r|go=)\s+(~|\$HOME|\/home\/vagrant)\/\.ssh\/id_ed25519$/], hint: 'Only the owner may read and write the file. Which number is that?', answer: '`chmod 600 ~/.ssh/id_ed25519`', why: 'SSH ignores a private key that other users can read, because it may already be stolen. Mode 600 lets only the owner read and write it.' },
    quiz: [
      q('Which key goes on the server?', ['The public key', 'The private key', 'Both', 'Neither'], 'The private key never leaves your computer.'),
      q('What is a passphrase for?', ['It protects the private key file if someone steals it', 'It is the server\'s password', 'It makes SSH faster', 'It replaces the public key'], 'Without it, a stolen file works at once.'),
      q('You see "REMOTE HOST IDENTIFICATION HAS CHANGED". What do you do?', ['Stop and find out why', 'Ignore it', 'Send your private key to the server', 'Turn off SSH'], 'It can be a rebuilt server, or an attack.'),
      q('What does `scp` do?', ['Copies files over SSH', 'Creates keys', 'Scans for viruses', 'Stops a process'], 'It uses the same keys and the same protection as SSH.')
    ],
    interview: [['How does SSH key login work?', 'I keep the private key and the server has my public key. The server sends a challenge, and only my private key can answer it. The key itself is never sent.'], ['Why are keys better than passwords?', 'They are much harder to guess, they are not sent to the server, and I can remove one person\'s key without changing anything for others.'], ['A teammate committed a private key to Git. What now?', 'I treat it as stolen. We remove its public key from all servers, create a new pair, and check the logs for use of the old one. Deleting the file from Git is not enough, because the history keeps it.']],
    docs: [{ title: 'OpenSSH server', url: 'https://ubuntu.com/server/docs/how-to/security/openssh-server/', by: 'Ubuntu Server' }, { title: 'ssh-keygen', url: 'https://man.openbsd.org/ssh-keygen', by: 'OpenBSD' }, { title: 'ssh_config', url: 'https://man.openbsd.org/ssh_config', by: 'OpenBSD' }],
    videos: [vid('bfwfRCCFTVI', 'Linux Crash Course - Public Key Authentication', LTV, 'en'), vid('S1a7RmqeZ5E', 'How to SSH Login Without a Password on a Linux Server | Linux SSH Tutorial Part-2', MP, 'hi')],
    cards: [['Public or private key: which one may you share?', 'Public. Never the private one.'], ['Which mode must a private key have?', '600'], ['Where does a server keep allowed public keys?', '`~/.ssh/authorized_keys`'], ['What is the usual SSH port?', '22']]
  },
  {
    id: '1-12', stage: 1, minutes: 45, title: 'Timed jobs and backups',
    goal: 'Write a backup script, run it every night with cron, and prove that you can restore it.',
    why: ['ChaiCart lost a day of orders last month. Someone "usually" makes a copy, but was on holiday.', 'A computer does not forget. A timed job does the same work every night, and writes down what happened.'],
    terms: [['cron', 'The service that runs commands at set times.'], ['Crontab', 'Your list of timed jobs.'], ['Cron expression', 'Five fields that say when to run: minute, hour, day of month, month, day of week.'], ['Archive', 'One file that holds many files. We use `.tar.gz`, which is also compressed.'], ['Restore', 'To get data back from a backup.'], ['Redirect', 'To send output to a file with `>` or `>>`.']],
    explain: [
      ['The five fields', 'Read them from left to right. `*` means "every".', ['`0 2 * * *` runs every day at 02:00.', '`*/15 * * * *` runs every 15 minutes.', '`30 9 * * 1` runs every Monday at 09:30.', '`0 0 1 * *` runs on the first day of each month at midnight.']],
      ['Cron is not your terminal', ['It starts in your home folder, so use **full paths**.', 'It has a very short PATH, so a command may not be found.', 'It has no screen, so **save the output** to a log.', 'The `%` sign has a special meaning in a crontab. Keep commands with `%` in a script.']],
      ['What `>> backup.log 2>&1` means', '`>> backup.log` adds normal output to the file. `2>&1` sends error messages to the same place. Without it, errors disappear.'],
      ['A backup you never tested is only a hope', 'Restore it to another folder and compare. Also keep a copy on another machine. If the disk breaks, a backup on the same disk is lost too.']
    ],
    analogy: 'cron is an **alarm clock** for the server. The script is the **note next to the clock**: "copy the orders". The log is the **signature** that proves it was done. Restoring is the **fire drill**.',
    diagram: { title: 'A backup you can trust', type: 'flow', items: [['cron', '02:00 every night'], ['backup.sh', 'Packs the files'], ['backup.log', 'Proves it ran'], ['Restore test', 'Proves it works']] },
    commandIntro: 'First create `~/shop/backup.sh` from the task below. If your user is not `vagrant`, change the paths. Then start in `~/shop`. Your backup file has the date of the day on which you make it. Use that date in place of `2026-12-27`, or type `backup/shop-` and press Tab.',
    commands: [
      c('Allow the script to run', 'chmod u+x backup.sh', [['u+x', 'The owner may run it']], QUIET, S),
      c('Test it by hand first', './backup.sh', [['./', 'Run it from this folder']], '2026-12-27 backup finished', S),
      c('See what is in the backup', 'tar -tzf backup/shop-2026-12-27.tar.gz', [['tar', 'Works with archives'], ['-t', 'Lists the content'], ['-z', 'The file is compressed with gzip'], ['-f', 'The next word is the file name']], 'menu.txt\norders.csv\nsite/\nsite/index.html', S),
      c('Restore into a test folder', 'mkdir -p /tmp/restore && tar -xzf backup/shop-2026-12-27.tar.gz -C /tmp/restore', [['&&', 'Run the second command only if the first one worked'], ['-x', 'Extracts the files'], ['-C /tmp/restore', 'Puts them there, so nothing real is replaced']], QUIET, S),
      c('Edit your timed jobs', 'crontab -e', [['crontab', 'Manages your list of jobs'], ['-e', 'Edit. The first time it asks which editor. Choose nano']], '(an editor opens)', { sample: true, note: 'Add the line from the task below, then save.' }),
      c('See your timed jobs', 'crontab -l', [['-l', 'List']], '0 2 * * * /home/vagrant/shop/backup.sh >> /home/vagrant/shop/backup.log 2>&1', S)
    ],
    errors: [
      ['The job works by hand but not in cron', 'It uses a short path or a command that cron cannot find.', 'Use full paths everywhere, then read the log file.'],
      ['"errors in crontab file, can\'t install."', 'A field is wrong, such as hour 25, or a field is missing.', 'Count five fields and then the command.'],
      ['No new line in the log', 'The job did not start, or the server was off at that time.', 'Check `systemctl status cron`, and `journalctl -u cron` for the time it should run.']
    ],
    task: { intro: 'Protect ChaiCart\'s orders. Save the first file as `~/shop/backup.sh`. The second is the line for your crontab.', steps: ['Create the script, make it executable and run it once.', 'List what is inside the archive.', 'Restore it to `/tmp/restore` and compare: `diff ~/shop/orders.csv /tmp/restore/orders.csv`. No output means the files are the same.', 'Add the job to your crontab. For a test, use `*/2 * * * *`, so it runs every two minutes.', 'Wait three minutes and read `backup.log`.', 'Change the time to `0 2 * * *` and check with `crontab -l`.'], files: [['backup.sh', BACKUP], ['crontab line.txt', '0 2 * * * /home/vagrant/shop/backup.sh >> /home/vagrant/shop/backup.log 2>&1\n']], check: ['cron ran the script by itself and wrote to the log', 'I restored the backup and compared the files', 'I can read `30 9 * * 1` aloud'] },
    fix: { scene: 'The backup should run once a day at 2 in the morning. It runs 60 times each night, from 02:00 to 02:59.', code: '* 2 * * * /home/vagrant/shop/backup.sh', ask: 'Type the corrected line', accept: [/^0{1,2}\s+0?2\s+\*\s+\*\s+\*\s+\/home\/vagrant\/shop\/backup\.sh(\s+>>\s*\S+(\s+2>&1)?)?$/], hint: 'The first field is the minute. What does `*` mean there?', answer: '`0 2 * * * /home/vagrant/shop/backup.sh`', why: 'A `*` in the minute field means every minute of that hour. `0` means only at minute zero. This is a very common cron mistake.' },
    quiz: [
      q('When does `0 9 * * 1` run?', ['Every Monday at 09:00', 'Every day at 01:00', 'Every nine minutes', 'On January 9'], 'Minute 0, hour 9, any day, any month, weekday 1, which is Monday.'),
      q('Why use full paths in a cron job?', ['cron does not start in your project folder', 'They run faster', 'cron needs capital letters', 'They look better'], 'It also has a shorter PATH than your terminal.'),
      q('What does `2>&1` do after `>> backup.log`?', ['Sends errors to the same log', 'Runs the job twice', 'Deletes the log', 'Waits two minutes'], 'Without it you would not see why a job failed.'),
      q('How do you know that a backup is good?', ['Restore it and compare the files', 'The file exists', 'The file is large', 'cron said nothing'], 'Only a restore proves that you can get the data back.')
    ],
    interview: [['Explain the five fields of a cron expression.', 'Minute, hour, day of the month, month and day of the week. For example, 0 2 * * * means every day at 02:00.'], ['A script works by hand but fails in cron. Why?', 'Usually because of the environment. cron has a short PATH and starts in the home folder. I use full paths and send output and errors to a log.'], ['How do you design a simple backup?', 'I decide what to save and how often, automate it, write a log, keep copies on another machine, delete old ones, and test a restore regularly. In my practice project I did this with tar and cron.']],
    docs: [man('man5/crontab.5.html', 'crontab: the file format'), { title: 'tar: all options', url: 'https://manpages.ubuntu.com/manpages/noble/en/man1/tar.1.html', by: 'Ubuntu manual pages' }],
    videos: [vid('7cbP7fzn0D8', 'Linux Crash Course - Scheduling Tasks with Cron', LTV, 'en'), vid('Ync6SdB51Z4', 'Understand Cron Job in Linux with Practical Example [HINDI]', MP, 'hi')],
    cards: [['Name the five cron fields in order.', 'Minute, hour, day of month, month, day of week.'], ['What does `*/15 * * * *` mean?', 'Every 15 minutes.'], ['How do you list your cron jobs?', '`crontab -l`'], ['When is a backup proven?', 'When a restore works.']]
  });
  DQ.stageFiles = { VAGRANTFILE, SETUP, BACKUP };
})();
