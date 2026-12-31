/* Stage 0: Basics.
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only. */
DQ.linksChecked = '2026-12-30';
DQ.lessons.push(
{
  id: '0-1', stage: 0, minutes: 35,
  title: 'What a computer does',
  goal: 'Name the main parts of a computer and find out which one is slowing a machine down.',
  why: [
    'Every website runs on a computer somewhere. ChaiCart\'s shop page does too. When the shop is slow, someone has to find out which part of that computer is busy.',
    'DevOps work often starts with four questions. Is the processor busy? Is the memory full? Is the disk full? Is the network slow?'
  ],
  terms: [
    ['Hardware', 'The parts of a computer you can touch.'],
    ['Software', 'The instructions that tell the hardware what to do.'],
    ['CPU', 'Central Processing Unit. The part that carries out instructions. Also called the processor.'],
    ['Core', 'One worker inside a CPU. A CPU with six cores can work on several jobs at the same moment.'],
    ['Memory (RAM)', 'Fast, short-term space for programs that are open now. It is emptied when the power goes off.'],
    ['Storage (disk)', 'Slower, long-term space for files. It keeps data when the power goes off.'],
    ['Process', 'A program that is running now.'],
    ['Server', 'A computer or program that waits for requests and answers them.']
  ],
  explain: [
    ['A program becomes a process', 'A program is a file on the disk. When you open it, the computer copies what it needs from the disk into memory. The CPU then reads the instructions from memory and carries them out. The running program is now called a process.'],
    ['Three resources that can run out', [
      '**CPU:** when it is fully busy, jobs wait in line and everything feels slow.',
      '**Memory:** when it is full, the computer moves some data to the disk. The disk is much slower, so the computer slows down.',
      '**Storage:** when it is full, programs cannot save files or logs. Some stop working.'
    ]],
    ['A server is not magic', 'A server is a computer with a special job: answering requests. Your laptop can act as a server too. Real servers usually run all day, sit in a data centre and have no screen.']
  ],
  analogy: 'Picture a tea stall. The **CPU** is the tea maker. **Memory** is the counter where cups are being filled right now. **Storage** is the cupboard at the back. A full counter slows the tea maker down, even when the cupboard is empty.',
  diagram: { title: 'What happens when you open a program', type: 'flow', items: [['Storage', 'The program file waits on the disk'], ['Memory', 'The needed parts are copied here'], ['CPU', 'Carries out the instructions'], ['Screen or network', 'You see the result']] },
  commandIntro: 'Open **PowerShell** on Windows (press the Windows key and type PowerShell), or **Terminal** on Mac or Linux. These commands only read information. They change nothing.',
  commands: [
    { os: 'win', goal: 'See your processor and its cores', cmd: 'Get-CimInstance Win32_Processor | Select-Object Name, NumberOfCores', sample: true,
      parts: [['Get-CimInstance', 'Asks Windows for information about the computer'], ['Win32_Processor', 'The kind of information: the processor'], ['|', 'Called a pipe. Sends the result to the next command'], ['Select-Object Name, NumberOfCores', 'Keeps only these two details']],
      out: 'Name                                            NumberOfCores\n----                                            -------------\nAMD Ryzen 5 5600H with Radeon Graphics                      6' },
    { os: 'win', goal: 'Find the three processes using the most memory', cmd: 'Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 3 Name, Id, WorkingSet64', sample: true,
      parts: [['Get-Process', 'Lists running programs'], ['Sort-Object WorkingSet64', 'Sorts them by memory in use, in bytes'], ['-Descending', 'Puts the largest first'], ['-First 3', 'Keeps only the top three'], ['Id', 'The number Windows gives each process']],
      out: 'Name                  Id WorkingSet64\n----                  -- ------------\nMemory Compression  3672   1296687104\nbrave              22912    428138496\nexplorer            7740    251658240', note: 'Divide the WorkingSet64 number by 1,000,000 to get roughly how many megabytes it uses.' },
    { os: 'win', goal: 'See how much disk space is left', cmd: 'Get-Volume -DriveLetter C', sample: true,
      parts: [['Get-Volume', 'Shows information about a drive'], ['-DriveLetter C', 'Chooses drive C']],
      out: 'DriveLetter FriendlyName FileSystemType DriveType HealthStatus OperationalStatus SizeRemaining      Size\n----------- ------------ -------------- --------- ------------ ----------------- -------------      ----\nC           Windows      NTFS           Fixed     Healthy      OK                     76.84 GB 199.11 GB' },
    { os: 'unix', goal: 'See your system and processor type', cmd: 'uname -sm', sample: true,
      parts: [['uname', 'Prints information about the system'], ['-s', 'Shows the system name'], ['-m', 'Shows the processor type'], ['-sm', 'Both options written together']],
      out: 'Linux x86_64', note: 'On a Mac the first word is `Darwin`.' },
    { os: 'unix', goal: 'List running processes', cmd: 'ps aux | head -n 4', sample: true,
      parts: [['ps', 'Shows processes'], ['aux', 'Shows processes from all users, with details'], ['|', 'Called a pipe. Sends the result to the next command'], ['head -n 4', 'Keeps only the first four lines']],
      out: 'USER   PID %CPU %MEM    VSZ   RSS TTY   STAT START   TIME COMMAND\nroot     1  0.0  0.1 167744 11776 ?     Ss   09:02   0:01 /sbin/init\nroot     2  0.0  0.0      0     0 ?     S    09:02   0:00 [kthreadd]\nroot     3  0.0  0.0      0     0 ?     I<   09:02   0:00 [rcu_gp]' },
    { os: 'unix', goal: 'See how much disk space is left', cmd: 'df -h /', sample: true,
      parts: [['df', 'Short for "disk free". Shows disk space'], ['-h', 'Uses easy sizes such as G for gigabytes'], ['/', 'The top folder of the system']],
      out: 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda2       199G  115G   75G  61% /' }
  ],
  errors: [
    ['The term "Get-Proces" is not recognized', 'The command is spelled wrong, or you typed it in Command Prompt and not PowerShell.', 'Check each letter. The window title should say PowerShell.'],
    ['"Access is denied" or "Permission denied"', 'Some information is for administrators only.', 'You do not need it in this stage. Do not open the terminal as administrator only to hide this message.'],
    ['The numbers are different from the example', 'This is not an error. Every computer is different.', 'Compare the column names, not the values.']
  ],
  task: {
    intro: 'Make a one-page health note for your computer. This is the same first check you would do on a real server.',
    steps: ['Run the three commands for your computer.', 'Write down the processor name, the process using the most memory (on Mac or Linux, any process from the list), and the free disk space.', 'Open five browser tabs. Run the process command again.', 'Write one sentence about what changed.'],
    check: ['I ran all three commands', 'I wrote down a processor, a process and the free disk space', 'I can explain the difference between memory and storage without looking']
  },
  fix: {
    scene: 'ChaiCart\'s computer is very slow today. A teammate wants to buy a bigger disk. You look at the numbers first.',
    code: 'CPU busy:      8%\nMemory used:   15.6 GB of 16 GB\nDisk used:     40% of 500 GB',
    ask: 'What should you do first?',
    pick: ['Find the process using the most memory', 'Buy a bigger disk', 'Buy a faster processor', 'Delete old photos from the disk'],
    hint: 'Look for the resource that is almost finished.',
    answer: 'Find the process using the most memory.',
    why: 'Memory is almost full. The CPU is resting and the disk has plenty of space. A bigger disk costs money and fixes nothing. Always measure before you change something.'
  },
  quiz: [
    { q: 'What happens to data in memory (RAM) when the power goes off?', o: ['It is lost', 'It stays there', 'It moves to the internet', 'It is printed'], w: 'Memory is short-term space. Save to storage to keep data.' },
    { q: 'What is a process?', o: ['A program that is running', 'A file on the disk', 'A type of cable', 'A part of the screen'], w: 'The file on the disk is the program. When it runs, it is a process.' },
    { q: 'The CPU is at 100% all day. What will users probably notice?', o: ['Slow answers', 'More free disk space', 'A better picture', 'Nothing at all'], w: 'Jobs wait in line for the busy CPU, so answers take longer.' },
    { q: 'What makes a computer a server?', o: ['It answers requests from others', 'It is very large', 'It has no keyboard', 'It costs a lot'], w: 'The job makes it a server, not its size or price.' }
  ],
  interview: [
    ['What is the difference between memory and storage?', 'Memory is fast and holds what programs need right now. It is emptied when the power goes off. Storage is slower and keeps files for a long time.'],
    ['A server is slow. What would you check first?', 'I would measure before changing anything. I would look at CPU, memory, disk space and network, find which one is near its limit, and then find the process causing it.'],
    ['What is a server?', 'A computer or program that waits for requests and answers them. A web server, for example, answers requests for web pages.']
  ],
  docs: [
    { title: 'What is a web server?', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_web_server', by: 'MDN Web Docs' },
    { title: 'Get-Process', url: 'https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-process', by: 'Microsoft Learn' }
  ],
  videos: [
    { id: 'FZGugFqdr60', title: 'The Central Processing Unit (CPU): Crash Course Computer Science #7', teacher: 'CrashCourse', lang: 'en' },
    { id: 'vRWkfzCLuUw', title: 'Computer Basics Explained in Simple Hindi/English (2026)', teacher: 'Dreams Computer Learning (Back to Basics)', lang: 'hi' }
  ],
  cards: [
    ['What does the CPU do?', 'It carries out instructions.'],
    ['Memory or storage: which one is emptied when the power goes off?', 'Memory (RAM).'],
    ['What is a process?', 'A program that is running now.'],
    ['Which three resources on one computer often run out?', 'CPU, memory and storage.']
  ]
},
{
  id: '0-2', stage: 0, minutes: 35,
  title: 'Operating systems and the command line',
  goal: 'Explain what an operating system does, and create and read files by typing commands.',
  why: [
    'Most servers have no screen or mouse. DevOps engineers control them by typing commands.',
    'Commands can also be saved and repeated. A click cannot. That is the start of automation, which means letting the computer do repeated work.'
  ],
  terms: [
    ['Operating system (OS)', 'The main software that controls the hardware and runs other programs. Examples: Windows, macOS, Linux, Android.'],
    ['Kernel', 'The core of the operating system. It shares CPU, memory and devices between programs.'],
    ['Terminal', 'The window where you type commands.'],
    ['Shell', 'The program inside the terminal that reads your commands. Examples: PowerShell, Bash, Zsh.'],
    ['Folder (directory)', 'A place that holds files and other folders.'],
    ['Path', 'The address of a file or folder on a computer.'],
    ['Working directory', 'The folder your terminal is in right now.'],
    ['Argument', 'Extra information you give a command, such as a file name.']
  ],
  explain: [
    ['The manager in the middle', 'Programs do not touch the hardware directly. They ask the operating system. It decides who uses the CPU, who gets memory, and who may open a file.'],
    ['Why Linux matters', 'Linux is a free operating system. It is used on a very large share of servers, and most DevOps tools are built with Linux in mind. You will learn it in Stage 1. For now, any computer is fine.'],
    ['Paths', 'A path tells the computer exactly where something is.', [
      'An **absolute path** starts from the top. Windows: `C:\\Users\\Asha\\chaicart`. Linux: `/home/asha/chaicart`.',
      'A **relative path** starts from the folder you are in now. Example: `chaicart/notes.txt`.',
      '`..` means "the folder above this one".'
    ]],
    ['Spaces separate things', 'The shell uses spaces to split a command into parts. If a name contains a space, put quotes around it: `"chai cart"`. It is easier to avoid spaces in names.']
  ],
  analogy: 'The operating system is a **restaurant manager**. Customers (programs) never walk into the kitchen (hardware). They ask the manager, who keeps order. The shell is the **waiter** who takes your order in exact words.',
  diagram: { title: 'Who talks to whom', type: 'layers', items: [['You', 'Type a command'], ['Shell', 'Reads the command and starts the right program'], ['Operating system', 'Checks permissions and shares resources'], ['Hardware', 'CPU, memory, storage, network']] },
  commandIntro: 'Type these one at a time, in order. They create a small `chaicart` folder that you will use in later lessons.',
  commands: [
    { os: 'win', goal: 'See which folder you are in', cmd: 'Get-Location', sample: true, parts: [['Get-Location', 'Prints the working directory. The short form is pwd']], out: 'Path\n----\nC:\\Users\\Asha' },
    { os: 'win', goal: 'Make a new folder', cmd: 'New-Item -ItemType Directory chaicart', sample: true, parts: [['New-Item', 'Creates something new'], ['-ItemType Directory', 'The new thing is a folder'], ['chaicart', 'The name of the folder']], out: '    Directory: C:\\Users\\Asha\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\nd-----        27-12-2026     11:50                chaicart' },
    { os: 'win', goal: 'Go into the folder', cmd: 'Set-Location chaicart', parts: [['Set-Location', 'Moves you to another folder. The short form is cd'], ['chaicart', 'The folder to go to']], out: '(no message, but the prompt now ends with \\chaicart>)' },
    { os: 'win', goal: 'Create a text file', cmd: 'Set-Content notes.txt "Welcome to ChaiCart"', parts: [['Set-Content', 'Writes text to a file. It replaces anything already there'], ['notes.txt', 'The file name'], ['"Welcome to ChaiCart"', 'The text. Quotes keep the words together']], out: '(no message means it worked)' },
    { os: 'win', goal: 'List the files here', cmd: 'Get-ChildItem', sample: true, parts: [['Get-ChildItem', 'Lists files and folders. The short form is ls']], out: 'Mode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\n-a----        27-12-2026     11:50             21 notes.txt' },
    { os: 'win', goal: 'Read a file', cmd: 'Get-Content notes.txt', parts: [['Get-Content', 'Prints the text inside a file. The short form is cat'], ['notes.txt', 'The file to read']], out: 'Welcome to ChaiCart' },
    { os: 'unix', goal: 'See which folder you are in', cmd: 'pwd', sample: true, parts: [['pwd', 'Short for "print working directory"']], out: '/home/asha' },
    { os: 'unix', goal: 'Make a new folder', cmd: 'mkdir chaicart', parts: [['mkdir', 'Short for "make directory"'], ['chaicart', 'The name of the folder']], out: '(no message means it worked)' },
    { os: 'unix', goal: 'Go into the folder', cmd: 'cd chaicart', parts: [['cd', 'Short for "change directory"'], ['chaicart', 'The folder to go to']], out: '(no message means it worked)' },
    { os: 'unix', goal: 'Create a text file', cmd: 'echo "Welcome to ChaiCart" > notes.txt', parts: [['echo', 'Prints text'], ['"Welcome to ChaiCart"', 'The text. Quotes keep the words together'], ['>', 'Sends the text into a file. It replaces anything already there'], ['notes.txt', 'The file name']], out: '(no message means it worked)' },
    { os: 'unix', goal: 'List the files here', cmd: 'ls -l', sample: true, parts: [['ls', 'Short for "list"'], ['-l', 'Long format, with size and date']], out: 'total 4\n-rw-r--r-- 1 asha asha 20 Dec 27 11:50 notes.txt' },
    { os: 'unix', goal: 'Read a file', cmd: 'cat notes.txt', parts: [['cat', 'Prints the text inside a file'], ['notes.txt', 'The file to read']], out: 'Welcome to ChaiCart' }
  ],
  errors: [
    ['"Cannot find path" or "No such file or directory"', 'You are in a different folder, or the name is spelled differently.', 'Check where you are, list the files, then try again with the exact name.'],
    ['"An item with the specified name already exists" or "File exists"', 'You already made that folder.', 'This is fine. Go into it and continue.'],
    ['A file lost its old text', '`Set-Content` and `>` replace the whole file.', 'Use `Add-Content` in PowerShell, or `>>` in Bash and Zsh, to add to the end.']
  ],
  task: {
    intro: 'Build ChaiCart\'s first folder by typing only. Do not use the mouse to create files.',
    steps: ['Make the `chaicart` folder and go into it, using the commands above.', 'Create `notes.txt` with a welcome message.', 'Create a second file called `menu.txt` with one tea and its price.', 'List the files and read both of them.', 'Go up one folder with `cd ..` and come back.'],
    check: ['`chaicart` contains `notes.txt` and `menu.txt`', 'I read both files in the terminal', 'I can say which folder I am in without looking at a file window']
  },
  fix: {
    scene: 'A teammate made a folder called `chai cart`, with a space. This command fails in PowerShell:',
    code: 'cd chai cart\n\nA positional parameter cannot be found that accepts argument \'cart\'.',
    ask: 'Type the corrected command',
    accept: [/^(cd|set-location|sl|chdir)\s+(-(literal)?path\s+)?(['"])(\.[\\/])?chai cart[\\/]?\4$/i, /^cd\s+(\.\/)?chai\\ cart\/?$/, /^cd\s+(\.\\)?chai` cart$/i],
    hint: 'The shell thinks `chai` and `cart` are two separate things. How do you keep words together?',
    answer: '`cd "chai cart"`',
    why: 'Quotes tell the shell that the two words are one name. A better long-term fix is to rename the folder to `chaicart`, so nobody needs to remember the quotes.'
  },
  quiz: [
    { q: 'What does an operating system do?', o: ['Controls the hardware and runs programs', 'Only shows web pages', 'Makes the internet faster', 'Repairs broken disks'], w: 'It sits between programs and hardware and shares resources between them.' },
    { q: 'You are in `chaicart`. What does `cd ..` do?', o: ['Goes to the folder above', 'Deletes the folder', 'Lists the files', 'Creates two folders'], w: '`..` always means the folder above the current one.' },
    { q: 'Which one is a relative path?', o: ['`chaicart/notes.txt`', '`/home/asha/chaicart`', '`C:\\Users\\Asha`', '`/`'], w: 'It does not start from the top, so it depends on where you are now.' },
    { q: 'Why do DevOps engineers use the command line so much?', o: ['Commands can be repeated and automated', 'It is always easier than clicking', 'Servers do not allow files', 'It needs no practice'], w: 'You can save commands in a file and run them again, on one server or on many.' }
  ],
  interview: [
    ['What is a kernel?', 'The core part of an operating system. It manages the CPU, memory and devices, and shares them between programs.'],
    ['What is the difference between a terminal and a shell?', 'The terminal is the window. The shell is the program inside it that reads and runs commands, such as Bash or PowerShell.'],
    ['What is the difference between an absolute and a relative path?', 'An absolute path starts from the top of the system and works from anywhere. A relative path starts from the current folder.']
  ],
  docs: [
    { title: 'Command line crash course', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Environment_setup/Command_line', by: 'MDN Web Docs' },
    { title: 'The Linux command line for beginners', url: 'https://ubuntu.com/tutorials/command-line-for-beginners', by: 'Ubuntu' },
    { title: 'Getting started with PowerShell', url: 'https://learn.microsoft.com/en-us/powershell/scripting/learn/ps101/01-getting-started', by: 'Microsoft Learn' }
  ],
  videos: [
    { id: '26QPDBe-NB8', title: 'Operating Systems: Crash Course Computer Science #18', teacher: 'CrashCourse', lang: 'en' },
    { id: 'WJ-UaAaumNA', title: 'L-1.1: Introduction to Operating System and its Functions with English Subtitles', teacher: 'Gate Smashers', lang: 'hi' }
  ],
  cards: [
    ['What is a shell?', 'The program that reads and runs the commands you type.'],
    ['What does `..` mean in a path?', 'The folder above the current one.'],
    ['How do you write a name that contains a space?', 'Put quotes around it, like `"chai cart"`.'],
    ['What is the kernel?', 'The core of the operating system. It shares hardware between programs.']
  ]
},
{
  id: '0-3', stage: 0, minutes: 40,
  title: 'Set up your learning computer',
  goal: 'Install a free code editor, open your ChaiCart folder in it, and learn a safe way to install tools.',
  why: [
    'You will edit many small text files in this course. A code editor shows mistakes in colour and has a terminal inside it.',
    'Installing software safely is also a real work skill. One fake download can harm a whole company.'
  ],
  terms: [
    ['Code editor', 'A program for writing code and settings files. We use Visual Studio Code, also called VS Code.'],
    ['Install', 'To put a program on your computer so that it can run.'],
    ['Version', 'A number that tells you which release of a program you have.'],
    ['PATH', 'A list of folders the shell searches when you type a command name.'],
    ['File extension', 'The end of a file name, such as `.txt` or `.html`. It shows the type of file.'],
    ['WSL', 'Windows Subsystem for Linux. It runs Linux inside Windows. You will use it in Stage 1.'],
    ['Plain text', 'Text with no fonts or colours saved inside. Code is always plain text.']
  ],
  explain: [
    ['What you need', [
      'A Windows, Mac or Linux computer.',
      'A web browser, such as Firefox, Chrome, Edge or Safari.',
      'VS Code, which is free. Another plain text editor is also fine.'
    ]],
    ['Only a phone today?', 'You can still read lessons, take quizzes and review flashcards. The hands-on tasks need a computer. A library or college computer is enough for Stage 0.'],
    ['Three rules for safe installs', [
      '**Use the official site.** Type the address yourself or follow a link from the official documentation. Adverts at the top of search results can be fake.',
      '**Read each screen.** Say no to extra programs you did not ask for.',
      '**Check it worked.** Run a version command in a new terminal.'
    ]],
    ['Why a new terminal?', 'When you type `code`, the shell looks for it in the folders listed in PATH. A terminal reads PATH when it opens. A terminal that was already open does not know about a new program.']
  ],
  analogy: 'PATH is like the **contacts list** on your phone. You tap "Mum" and the phone finds the number. If a name is not in the list, the phone cannot call it, even if the person is standing next to you.',
  diagram: { title: 'What happens when you type "code"', type: 'flow', items: [['You type', '`code .` in the terminal'], ['Shell checks PATH', 'Looks in each listed folder'], ['Program found', 'The first match is started'], ['VS Code opens', 'It shows your folder']] },
  commandIntro: 'First install VS Code from the official download page, linked under "Read and watch". On Windows, keep the "Add to PATH" box ticked. On a Mac, open VS Code, press Cmd+Shift+P and choose "Shell Command: Install \'code\' command in PATH". Then open a **new** terminal.',
  commands: [
    { os: 'win', goal: 'Check your PowerShell version', cmd: '$PSVersionTable.PSVersion', sample: true, parts: [['$PSVersionTable', 'A built-in table with details about PowerShell. The $ sign marks a variable, which is a named value'], ['.PSVersion', 'Picks one item from that table']], out: 'Major  Minor  Build  Revision\n-----  -----  -----  --------\n5      1      26100  7462' },
    { os: 'unix', goal: 'Check which shell you use', cmd: 'echo $SHELL', sample: true, parts: [['echo', 'Prints text'], ['$SHELL', 'A variable, which is a named value. This one holds your default shell']], out: '/bin/bash', note: 'On a newer Mac you will see `/bin/zsh`.' },
    { os: 'all', goal: 'Check that VS Code is installed', cmd: 'code --version', sample: true, parts: [['code', 'The command name for VS Code'], ['--version', 'Asks for the version and then stops']], out: '1.100.0\n19e0f9e681ecb8e5c09d8784acaa601316ca4571\nx64', note: 'The first line is the version. The second line identifies the exact build. The third is your processor type.' },
    { os: 'all', goal: 'Open the current folder in VS Code', cmd: 'code .', parts: [['code', 'Starts VS Code'], ['.', 'A dot means "the folder I am in now"']], out: '(VS Code opens and shows your folder on the left)' }
  ],
  errors: [
    ['"code" is not recognized, or "command not found: code"', 'The terminal was open before you installed VS Code, or VS Code was not added to PATH.', 'Close every terminal and open a new one. If it still fails, check the official setup page for your system.'],
    ['The file is called `index.html.txt`', 'Windows is hiding file extensions, so a plain editor added `.txt` without showing it.', 'In File Explorer choose View, then Show, then File name extensions. Then rename the file.'],
    ['VS Code asks "Do you trust the authors of the files in this folder?"', 'This is a safety check, because a folder can contain code that runs.', 'Choose Yes for the `chaicart` folder you made yourself. For unknown downloads, choose No.']
  ],
  task: {
    intro: 'Prepare your computer for the rest of the course.',
    steps: ['Install VS Code from the official page.', 'Open a new terminal and run the version command.', 'Go to your `chaicart` folder from lesson 2 and run `code .`', 'In VS Code, open `menu.txt`, add two more teas with prices, and save with Ctrl+S (Cmd+S on a Mac).', 'Open the terminal inside VS Code from the top menu: Terminal, then New Terminal. Read `menu.txt` there.'],
    check: ['VS Code opens my `chaicart` folder', '`menu.txt` has three teas and is saved', 'I can open a terminal inside VS Code']
  },
  fix: {
    scene: 'You installed VS Code two minutes ago. The program opens from the Start menu. In the terminal that was already open, you see this:',
    code: 'PS C:\\Users\\Asha> code --version\ncode : The term \'code\' is not recognized as the name of a cmdlet, function, script file, or operable program.',
    ask: 'What is the best first step?',
    pick: ['Close the terminal and open a new one', 'Uninstall VS Code', 'Download "code.exe" from another website', 'Restart the router'],
    hint: 'When does a terminal read PATH?',
    answer: 'Close the terminal and open a new one.',
    why: 'The program works, so the install is fine. The old terminal still has the old PATH. Never download a missing command from an unknown website. That is a common way to get malware, which is harmful software.'
  },
  quiz: [
    { q: 'Where should you download VS Code?', o: ['From its official website', 'From the first advert in a search', 'From a link in an unknown email', 'From any file-sharing site'], w: 'Official sites protect you from fake or changed downloads.' },
    { q: 'What is PATH?', o: ['A list of folders where the shell looks for commands', 'The speed of the internet', 'A type of cable', 'The name of your computer'], w: 'If a program\'s folder is not in PATH, the shell cannot find it by name.' },
    { q: 'What does the dot mean in `code .`?', o: ['The current folder', 'The end of the sentence', 'All files on the computer', 'A hidden password'], w: 'A single dot is a short way to write "the folder I am in now".' },
    { q: 'Why do we run `--version` after installing a tool?', o: ['To check that it works and see which release we have', 'To delete it', 'To make it faster', 'To pay for it'], w: 'It is a quick, safe test. Teams also compare versions when something works for one person only.' }
  ],
  interview: [
    ['What is the PATH variable?', 'A list of folders. When I type a command, the shell searches those folders in order and runs the first match.'],
    ['How do you install software safely?', 'I use the official source, read each step, refuse extra programs, and check the version afterwards. At work I would also follow the company\'s approved list.'],
    ['A command works for your teammate but not for you. What do you check?', 'I check that it is installed, that both of us have the same version, that its folder is in PATH, and that I opened a new terminal after installing it.']
  ],
  docs: [
    { title: 'Download Visual Studio Code', url: 'https://code.visualstudio.com/download', by: 'Visual Studio Code' },
    { title: 'Set up VS Code on Windows', url: 'https://code.visualstudio.com/docs/setup/windows', by: 'Visual Studio Code' },
    { title: 'Set up VS Code on macOS', url: 'https://code.visualstudio.com/docs/setup/mac', by: 'Visual Studio Code' },
    { title: 'Set up VS Code on Linux', url: 'https://code.visualstudio.com/docs/setup/linux', by: 'Visual Studio Code' },
    { title: 'What is WSL? (for Stage 1)', url: 'https://learn.microsoft.com/en-us/windows/wsl/about', by: 'Microsoft Learn' }
  ],
  videos: [
    { id: 'f8_uF_IDV50', title: 'Learn Visual Studio Code in 15 minutes: 2026 Official Beginner Tutorial', teacher: 'Visual Studio Code', lang: 'en' },
    { id: 'N_sevC31uA8', title: 'How to Download Install Latest Version of Visual Studio Code in Windows 11 Laptop Computer (Hindi)', teacher: 'LearningLad Hindi', lang: 'hi' }
  ],
  cards: [
    ['What is PATH?', 'A list of folders where the shell looks for commands.'],
    ['You installed a tool but the terminal cannot find it. First step?', 'Open a new terminal.'],
    ['What does `.` mean in a command such as `code .`?', 'The current folder.'],
    ['Name the three rules for safe installs.', 'Use the official site, read each screen, check that it worked.']
  ]
},
{
  id: '0-4', stage: 0, minutes: 45,
  title: 'How the web works',
  goal: 'Follow one request from a browser to a server and back, and build the first ChaiCart page.',
  why: [
    'When a customer says "the shop is not opening", the problem could be in many places. The name, the network, the server and the page are all separate steps.',
    'If you know the steps, you can test them one at a time. You do not have to guess.'
  ],
  terms: [
    ['Client', 'The program that asks for something. A browser is a client.'],
    ['Request', 'A message from a client that asks a server for something.'],
    ['Response', 'The server\'s answer.'],
    ['URL', 'A web address, such as `https://example.com/menu`.'],
    ['Domain name', 'The easy-to-remember name in a URL, such as `example.com`.'],
    ['IP address', 'A number that identifies a computer on a network.'],
    ['DNS', 'Domain Name System. It turns a domain name into an IP address.'],
    ['HTTP and HTTPS', 'The rules browsers and servers use to talk. HTTPS also encrypts the messages, which means others cannot read them on the way.'],
    ['Status code', 'A three-digit number in a response. 200 means OK. 404 means not found.'],
    ['HTML', 'HyperText Markup Language. The code that gives a web page its structure.']
  ],
  explain: [
    ['One click, four steps', [
      '**Find:** the browser asks DNS for the IP address of the domain name.',
      '**Connect:** the browser opens a connection to that address.',
      '**Ask:** it sends an HTTP request, such as "GET /menu".',
      '**Answer:** the server sends a response with a status code and the page.'
    ]],
    ['Parts of a URL', 'Look at `https://example.com/menu?size=small`.', [
      '`https` is the protocol, which means the set of rules to use.',
      '`example.com` is the domain name.',
      '`/menu` is the path to one page.',
      '`?size=small` is a query. It sends extra details.'
    ]],
    ['What builds a page', '**HTML** gives structure, **CSS** gives style, and **JavaScript** adds actions. The browser downloads them and draws the page.'],
    ['Status codes in groups', [
      '**2xx:** it worked.',
      '**3xx:** go to a different address.',
      '**4xx:** something is wrong with the request, such as a page that does not exist.',
      '**5xx:** something failed on the server.'
    ]]
  ],
  analogy: 'Ordering by phone: you look up the shop\'s number in your **contacts (DNS)**, **call (connect)**, say **what you want (request)**, and the shop says "yes, coming" or "we do not sell that" (**response** with a status code).',
  diagram: { title: 'One request to ChaiCart', type: 'flow', items: [['Browser', 'You enter the address'], ['DNS', 'Name becomes an IP address'], ['Server', 'Receives the request'], ['Browser', 'Gets 200 and draws the page']] },
  commandIntro: '`example.com` is a safe domain kept for examples. On Windows type `curl.exe`, not `curl`, because in Windows PowerShell `curl` is a short name for a different command.',
  commands: [
    { os: 'win', goal: 'Look up an IP address with DNS', cmd: 'Resolve-DnsName example.com -Type A', sample: true, parts: [['Resolve-DnsName', 'Asks DNS about a name'], ['example.com', 'The domain name'], ['-Type A', 'Asks for the IPv4 address, the most common kind']], out: 'Name                 Type   TTL   Section    IPAddress\n----                 ----   ---   -------    ---------\nexample.com          A      300   Answer     104.20.23.154\nexample.com          A      300   Answer     172.66.147.243', note: 'TTL means "time to live". It is how many seconds the answer may be remembered.' },
    { os: 'win', goal: 'See only the response headers', cmd: 'curl.exe -s -I https://example.com', sample: true, parts: [['curl.exe', 'A tool that sends web requests'], ['-s', 'Silent. Hides the progress table'], ['-I', 'A capital i. Asks for the headers only, which are details about the response'], ['https://example.com', 'The address']], out: 'HTTP/1.1 200 OK\nDate: Sun, 27 Dec 2026 06:20:26 GMT\nContent-Type: text/html; charset=utf-8\nConnection: keep-alive\nServer: cloudflare' },
    { os: 'win', goal: 'See only the status code of a missing page', cmd: 'curl.exe -s -o NUL -w "%{http_code}" https://example.com/no-such-page', parts: [['-o NUL', 'Throws the page away. NUL is an empty place on Windows'], ['-w "%{http_code}"', 'Writes the status code at the end'], ['/no-such-page', 'A path that does not exist']], out: '404' },
    { os: 'unix', goal: 'Look up an IP address with DNS', cmd: 'nslookup example.com', sample: true, parts: [['nslookup', 'Asks DNS about a name'], ['example.com', 'The domain name']], out: 'Server:         192.168.1.1\nAddress:        192.168.1.1#53\n\nNon-authoritative answer:\nName:   example.com\nAddress: 104.20.23.154', note: 'On some Linux systems you must install this tool first. Ubuntu calls the package `dnsutils`.' },
    { os: 'unix', goal: 'See only the response headers', cmd: 'curl -s -I https://example.com', sample: true, parts: [['curl', 'A tool that sends web requests'], ['-s', 'Silent. Hides the progress table'], ['-I', 'A capital i. Asks for the headers only, which are details about the response'], ['https://example.com', 'The address']], out: 'HTTP/2 200\ndate: Sun, 27 Dec 2026 06:20:26 GMT\ncontent-type: text/html; charset=utf-8\nserver: cloudflare' },
    { os: 'unix', goal: 'See only the status code of a missing page', cmd: 'curl -s -o /dev/null -w "%{http_code}\\n" https://example.com/no-such-page', parts: [['-o /dev/null', 'Throws the page away. /dev/null is an empty place'], ['-w "%{http_code}\\n"', 'Writes the status code, then starts a new line'], ['/no-such-page', 'A path that does not exist']], out: '404' }
  ],
  errors: [
    ['"Could not resolve host"', 'DNS could not find that name. It may be misspelled, or you may be offline.', 'Check the spelling, then try `example.com`. If that fails too, check your connection.'],
    ['404 Not Found', 'You reached the server, but that page does not exist there.', 'Check the path after the domain name, including capital letters.'],
    ['The page shows your HTML code as text', 'The file is saved as `.txt`, or it was made in a word processor.', 'Save it as `index.html` in VS Code and open it again.']
  ],
  task: {
    intro: 'Build ChaiCart\'s first page. Create a file called `index.html` in your `chaicart` folder, paste this in, and change it.',
    code: '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>ChaiCart</title>\n</head>\n<body>\n  <h1>ChaiCart</h1>\n  <p>Fresh tea, made to order.</p>\n  <h2>Menu</h2>\n  <ul>\n    <li>Masala chai: Rs 20</li>\n  </ul>\n</body>\n</html>',
    steps: ['Save the file, then double-click it in your file window. It opens in your browser.', 'Add two more products with prices. Each needs its own `<li>` line.', 'Add a heading "Opening hours" and one line of text.', 'Refresh the browser to see your changes.', 'Visit `https://example.com`, press F12 (Cmd+Option+I on a Mac), open the Network tab and refresh. Find the status code.'],
    check: ['My page shows three products with prices', 'My page shows opening hours', 'I found a status code in the Network tab']
  },
  fix: {
    scene: 'The tea photo shows on a teammate\'s Windows laptop. On the Linux web server it is missing. The server log shows `GET /Chai.PNG 404`. The file on the server is named `chai.png`. This is the line in the page:',
    code: '<img src="Chai.PNG" alt="A cup of masala chai">',
    ask: 'Type the corrected line',
    accept: [/^<img\s+src\s*=\s*(["'])(\.\/)?chai\.png\1\s+alt\s*=\s*(["'])A cup of masala chai\3\s*\/?>$/, /^(src\s*=\s*)?(["']?)(\.\/)?chai\.png\2$/],
    hint: 'Compare the two file names letter by letter. Linux treats capital and small letters as different.',
    answer: '`<img src="chai.png" alt="A cup of masala chai">`',
    why: 'Windows usually ignores the difference between `Chai.PNG` and `chai.png`. Linux does not. Many teams use only small letters in file names to avoid this problem.'
  },
  quiz: [
    { q: 'What does DNS do?', o: ['Turns a domain name into an IP address', 'Draws the web page', 'Encrypts your files', 'Stores the shop\'s products'], w: 'People remember names. Computers connect using addresses.' },
    { q: 'A page returns 404. What do you already know?', o: ['The server answered, but the page was not found', 'The internet is down', 'DNS failed', 'The computer is off'], w: 'A status code is an answer from a server. So DNS and the connection worked.' },
    { q: 'Which group of status codes means the server failed?', o: ['5xx', '2xx', '3xx', '4xx'], w: '5xx codes, such as 500 and 503, mean a problem on the server side.' },
    { q: 'What does HTTPS add to HTTP?', o: ['Encryption', 'More pictures', 'A shorter address', 'Free hosting'], w: 'Encryption stops others from reading or changing messages on the way.' }
  ],
  interview: [
    ['What happens when you type a web address and press Enter?', 'The browser asks DNS for the IP address, connects to that server, and sets up encryption if the address uses HTTPS. It sends an HTTP request. The server returns a status code and content, and the browser draws the page.'],
    ['What is the difference between a 4xx and a 5xx status code?', '4xx means there is a problem with the request, such as a wrong address or missing permission. 5xx means the server failed to handle a request.'],
    ['A website does not open. How would you find the problem?', 'I would test one step at a time. Does the name resolve in DNS? Can I connect? What status code comes back? Then I would read the server logs.']
  ],
  docs: [
    { title: 'How the web works', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works', by: 'MDN Web Docs' },
    { title: 'Basic HTML syntax', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Basic_HTML_syntax', by: 'MDN Web Docs' },
    { title: 'HTTP response status codes', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status', by: 'MDN Web Docs' },
    { title: 'curl tutorial', url: 'https://curl.se/docs/tutorial.html', by: 'curl' }
  ],
  videos: [
    { id: 'guvsH5OFizE', title: 'The World Wide Web: Crash Course Computer Science #30', teacher: 'CrashCourse', lang: 'en' },
    { id: 'hJHvdBlSxug', title: 'How The Web Works - The Big Picture', teacher: 'Academind', lang: 'en' },
    { id: '6mbwJ2xhgzM', title: 'Introduction to HTML, CSS, JavaScript & How websites work?', teacher: 'CodeWithHarry', lang: 'hi' }
  ],
  cards: [
    ['What does DNS do?', 'It turns a domain name into an IP address.'],
    ['What do 200, 404 and 500 mean?', '200: OK. 404: not found. 500: the server failed.'],
    ['Name the four steps after you enter a web address.', 'Find (DNS), connect, ask (request), answer (response).'],
    ['Are `Chai.PNG` and `chai.png` the same file on Linux?', 'No. Linux treats capital and small letters as different.']
  ]
},
{
  id: '0-5', stage: 0, minutes: 35,
  title: 'The life of an app',
  goal: 'Name the steps that take a change from an idea to a customer, and undo a bad release.',
  why: [
    'Writing code is only one step. A price change at ChaiCart must also be checked, released and watched.',
    'Most DevOps tools belong to one of these steps. If you know the steps, the tools make sense.'
  ],
  terms: [
    ['App lifecycle', 'All the steps an app goes through, from idea to daily use.'],
    ['Build', 'Turning code into a package that is ready to run.'],
    ['Test', 'Checking that something works as expected.'],
    ['Release', 'A version that is approved and ready for users.'],
    ['Deploy', 'To put a version on a server and run it there.'],
    ['Environment', 'A place where the app runs. Common ones are development, staging and production.'],
    ['Staging', 'A practice copy that is as close to production as possible.'],
    ['Production', 'The real environment that customers use.'],
    ['Artifact', 'The packaged result of a build. You deploy this.'],
    ['Rollback', 'Going back to an earlier version that worked.']
  ],
  explain: [
    ['Eight steps', [
      '**Plan:** decide what to change and why.',
      '**Code:** write the change.',
      '**Build:** package it.',
      '**Test:** check it.',
      '**Release:** approve a version.',
      '**Deploy:** put it on the server.',
      '**Operate:** keep it running.',
      '**Monitor:** watch it and learn what to plan next.'
    ]],
    ['The same package everywhere', 'Teams build once, then move the same artifact from staging to production. If you build again for production, you may ship something you never tested.'],
    ['Keep environments similar', 'If staging and production are very different, a test in staging proves very little. Docker and Infrastructure as Code, which come later, help keep them alike.'],
    ['Always have a way back', 'Before you deploy, know how to undo it. A rollback plan turns a bad release into a short problem.']
  ],
  analogy: 'A new tea recipe: you **plan** it, **write** it down, **make** a batch and **taste** it. The owner **approves** it, you **put it on the menu**, **serve** it every day, and **listen** to customers. If they dislike it, you bring back the old recipe. That is a **rollback**.',
  diagram: { title: 'The lifecycle is a loop', type: 'flow', loop: 'Monitor leads back to Plan. What you learn becomes the next change.', items: [['Plan', 'Choose the change'], ['Code', 'Write it'], ['Build', 'Package it'], ['Test', 'Check it'], ['Release', 'Approve it'], ['Deploy', 'Put it live'], ['Operate', 'Keep it running'], ['Monitor', 'Watch and learn']] },
  commandIntro: 'Practise a tiny release and rollback with your own page. Run these inside the `chaicart` folder. Git does this job much better, and you will learn it in Stage 3.',
  commands: [
    { os: 'win', goal: 'Make a folder for old versions', cmd: 'New-Item -ItemType Directory releases', sample: true, parts: [['New-Item -ItemType Directory', 'Creates a folder'], ['releases', 'Its name']], out: 'Mode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\nd-----        27-12-2026     12:10                releases' },
    { os: 'win', goal: 'Save version 1 before you change anything', cmd: 'Copy-Item index.html releases/index-v1.html', parts: [['Copy-Item', 'Copies a file'], ['index.html', 'The file to copy'], ['releases/index-v1.html', 'Where the copy goes, and its new name']], out: '(no message means it worked)' },
    { os: 'win', goal: 'Compare the old and new versions', cmd: 'Compare-Object (Get-Content releases/index-v1.html) (Get-Content index.html)', sample: true, parts: [['Compare-Object', 'Shows differences between two things'], ['(Get-Content ...)', 'Reads each file first. The brackets mean "do this part first"']], out: 'InputObject                 SideIndicator\n-----------                 -------------\n    <li>Masala chai: Rs 25</li> =>\n    <li>Masala chai: Rs 20</li> <=', note: '`=>` marks a line only in the new file. `<=` marks a line only in the old file.' },
    { os: 'win', goal: 'Roll back to version 1', cmd: 'Copy-Item releases/index-v1.html index.html', parts: [['releases/index-v1.html', 'The saved version'], ['index.html', 'The live file. It is replaced without a question']], out: '(no message means it worked)' },
    { os: 'unix', goal: 'Make a folder for old versions', cmd: 'mkdir releases', parts: [['mkdir', 'Creates a folder'], ['releases', 'Its name']], out: '(no message means it worked)' },
    { os: 'unix', goal: 'Save version 1 before you change anything', cmd: 'cp index.html releases/index-v1.html', parts: [['cp', 'Short for "copy"'], ['index.html', 'The file to copy'], ['releases/index-v1.html', 'Where the copy goes, and its new name']], out: '(no message means it worked)' },
    { os: 'unix', goal: 'Compare the old and new versions', cmd: 'diff releases/index-v1.html index.html', sample: true, parts: [['diff', 'Shows differences between two files'], ['releases/index-v1.html', 'The old file'], ['index.html', 'The new file']], out: '13c13\n<     <li>Masala chai: Rs 20</li>\n---\n>     <li>Masala chai: Rs 25</li>', note: '`13c13` means line 13 changed. `<` is the old line and `>` is the new line.' },
    { os: 'unix', goal: 'Roll back to version 1', cmd: 'cp releases/index-v1.html index.html', parts: [['releases/index-v1.html', 'The saved version'], ['index.html', 'The live file. It is replaced without a question']], out: '(no message means it worked)' }
  ],
  errors: [
    ['The compare command prints nothing', 'The two files are the same. You may not have saved your change.', 'Save the file in VS Code, then compare again.'],
    ['The rollback deleted my new work', 'Copying over a file replaces it.', 'Save the new version as `releases/index-v2.html` before you roll back.'],
    ['"It worked on my computer"', 'Your computer and the server are different environments.', 'Test in a place that is similar to production before you deploy.']
  ],
  task: {
    intro: 'Release a price change, find a mistake, and roll it back.',
    steps: ['Save version 1 of your page in `releases`.', 'Change one price in `index.html` to a wrong value, such as Rs 2000. Save it. Pretend customers can see it.', 'Compare the two versions and find the mistake.', 'Save the bad file as `releases/index-v2-bad.html`, then roll back to version 1.', 'Refresh the browser and check the old price is back.'],
    check: ['I have version 1 and the bad version in `releases`', 'The compare command showed me the wrong price', 'My page shows the correct price again']
  },
  fix: {
    scene: 'ChaiCart charged customers Rs 2 for a Rs 200 gift box for three hours. This is how the change went out:',
    code: '1. Plan     Add gift box\n2. Code     Price typed as 2\n3. Build    OK\n4. Release  Approved\n5. Deploy   Live at 18:00 on Friday\n6. Monitor  Complaint at 21:00',
    ask: 'Which missing step would most likely have caught this before customers saw it?',
    pick: ['Test, before the release', 'A second deploy', 'A faster server', 'A new shop name'],
    hint: 'Compare this list with the eight steps in the lesson.',
    answer: 'Test, before the release.',
    why: 'The list goes from build straight to release. A simple check, such as "every price matches the price list", would have stopped it. In Stage 6 you will make checks like this run automatically.'
  },
  quiz: [
    { q: 'What is production?', o: ['The environment real customers use', 'The place where code is written', 'A test copy', 'A factory computer'], w: 'Changes in production affect real people, so we take the most care there.' },
    { q: 'What is a rollback?', o: ['Returning to an earlier version that worked', 'Deleting the whole app', 'Writing more code', 'Turning off the monitor'], w: 'It is often the fastest way to help customers after a bad release.' },
    { q: 'Why deploy the same artifact to staging and production?', o: ['So you ship exactly what you tested', 'To use more disk space', 'Because tests are not needed', 'To make the file bigger'], w: 'A new build could be different from the one you tested.' },
    { q: 'What comes after "Monitor" in the loop?', o: ['Plan', 'Nothing, the work is finished', 'Delete', 'Build'], w: 'What you learn from watching the app becomes the next plan.' }
  ],
  interview: [
    ['What are the main steps of the software lifecycle?', 'Plan, code, build, test, release, deploy, operate and monitor. It is a loop, because monitoring shows us what to improve next.'],
    ['What is the difference between staging and production?', 'Production is used by real customers. Staging is a similar copy where we check a release first.'],
    ['A release breaks the site. What do you do first?', 'I help users first. If there is a safe rollback, I tell the team and use it. When the service is healthy, we look for the cause and add a check to prevent it.']
  ],
  docs: [
    { title: 'What is SDLC?', url: 'https://aws.amazon.com/what-is/sdlc/', by: 'AWS' },
    { title: 'Dev/prod parity', url: 'https://12factor.net/dev-prod-parity', by: 'The Twelve-Factor App' },
    { title: 'Semantic Versioning', url: 'https://semver.org/', by: 'semver.org' }
  ],
  videos: [
    { id: 'Fi3_BjVzpqk', title: 'Introduction To Software Development LifeCycle', teacher: 'Simplilearn', lang: 'en' },
    { id: 'xd0GA4uyK14', title: 'Master DevOps: Explore Life Cycle Phases and DevOps Tools in Hindi', teacher: 'DevOps Pro', lang: 'hi' }
  ],
  cards: [
    ['Name the eight lifecycle steps.', 'Plan, code, build, test, release, deploy, operate, monitor.'],
    ['What is staging?', 'A practice copy that is as close to production as possible.'],
    ['What is an artifact?', 'The packaged result of a build. It is what you deploy.'],
    ['What is a rollback?', 'Going back to an earlier version that worked.']
  ]
},
{
  id: '0-6', stage: 0, minutes: 35,
  title: 'Agile: small steps, fast learning',
  goal: 'Write a clear user story and move work across a simple board.',
  why: [
    'If ChaiCart builds for six months without asking customers, it may build the wrong shop.',
    'Many software teams use Agile ideas. In a junior job you will probably pick up tasks from a board and talk about them in a short daily meeting.'
  ],
  terms: [
    ['Agile', 'A way of working in small steps, with frequent feedback.'],
    ['Feedback', 'Information that tells you whether something works for people.'],
    ['User story', 'A short description of what a user needs and why.'],
    ['Acceptance criteria', 'Clear checks that decide if a story is finished.'],
    ['Backlog', 'An ordered list of work that is waiting.'],
    ['Scrum', 'An Agile framework with fixed periods of work, set roles and regular meetings.'],
    ['Sprint', 'In Scrum, a fixed period of one month or less.'],
    ['Kanban', 'A method that shows work on a board and limits how much is in progress.'],
    ['WIP limit', 'Work-in-progress limit. The most tasks allowed in a column at one time.'],
    ['Retrospective', 'A meeting where the team discusses how to work better.']
  ],
  explain: [
    ['Small steps beat one big plan', 'Agile teams release something small and useful, watch what happens, and then decide the next step. A mistake in a small step is cheap to fix.'],
    ['Write what the user needs', 'A common form is: **As a** (person), **I want** (action), **so that** (reason). Then add acceptance criteria that anyone can check.', [
      'Story: As a customer, I want to see opening hours, so that I do not come when the shop is closed.',
      'Check: hours for all seven days are on the home page.',
      'Check: they are easy to read on a phone.'
    ]],
    ['Scrum and Kanban', '**Scrum** plans work in sprints. The team meets for a few minutes each day. **Kanban** has no sprints. Work moves across a board, and WIP limits stop people from starting too much.'],
    ['Agile is not "no plan"', 'Agile teams plan often, in small amounts. They still write things down, and they still have deadlines.']
  ],
  analogy: 'Cooking for a friend: you add **a little** salt, **taste**, and add more. You do not add the whole spoon and hope. Each taste is **feedback**.',
  diagram: { title: 'A Kanban board for ChaiCart', type: 'board', items: [['To do', ['Show opening hours', 'Add gift box']], ['Doing (limit: 1)', ['Add product prices']], ['Done', ['Create the shop page']]] },
  commandIntro: 'A backlog can be a simple text file. Later you can use GitHub Issues. Run these inside the `chaicart` folder.',
  commands: [
    { os: 'win', goal: 'Start a backlog file', cmd: 'Set-Content backlog.md "TODO: show opening hours"', parts: [['Set-Content', 'Writes a new file, replacing any old one'], ['backlog.md', '`.md` means Markdown, a simple text format'], ['"TODO: ..."', 'The first task']], out: '(no message means it worked)' },
    { os: 'win', goal: 'Add another task', cmd: 'Add-Content backlog.md "DOING: add product prices"', parts: [['Add-Content', 'Adds a line at the end and keeps the old text'], ['backlog.md', 'The file']], out: '(no message means it worked)' },
    { os: 'win', goal: 'Show only the waiting work', cmd: 'Select-String -Path backlog.md -Pattern "TODO"', sample: true, parts: [['Select-String', 'Searches for text'], ['-Path backlog.md', 'The file to search'], ['-Pattern "TODO"', 'The text to find']], out: 'backlog.md:1:TODO: show opening hours', note: 'The `1` is the line number.' },
    { os: 'unix', goal: 'Start a backlog file', cmd: 'echo "TODO: show opening hours" > backlog.md', parts: [['echo', 'Prints text'], ['>', 'Writes it to a file, replacing any old text'], ['backlog.md', '`.md` means Markdown, a simple text format']], out: '(no message means it worked)' },
    { os: 'unix', goal: 'Add another task', cmd: 'echo "DOING: add product prices" >> backlog.md', parts: [['>>', 'Two arrows add to the end and keep the old text'], ['backlog.md', 'The file']], out: '(no message means it worked)' },
    { os: 'unix', goal: 'Show only the waiting work', cmd: 'grep -n "TODO" backlog.md', parts: [['grep', 'Searches for text'], ['-n', 'Shows the line number'], ['"TODO"', 'The text to find'], ['backlog.md', 'The file to search']], out: '1:TODO: show opening hours' }
  ],
  errors: [
    ['The backlog has only one line', 'You used the replace command twice.', 'Use `Add-Content` in PowerShell or `>>` in Bash and Zsh to add lines.'],
    ['A story is never finished', 'It is too big, or nobody agreed what "done" means.', 'Split it into smaller stories and write acceptance criteria before you start.'],
    ['Everything is in the "Doing" column', 'The team starts new work before finishing old work.', 'Set a WIP limit. Finish one thing, then start the next.']
  ],
  task: {
    intro: 'Plan your own first sprint for ChaiCart.',
    steps: ['Create `backlog.md` with at least five tasks. Mark each TODO, DOING or DONE.', 'Pick one TODO task. Write it as a user story with two acceptance criteria.', 'Do that task on your page. Mark it DONE.', 'Write two lines at the end: one thing that went well, and one thing to try next time. That is a small retrospective.'],
    check: ['My backlog has five or more tasks', 'I wrote a user story with two checks', 'I finished one task and wrote two lines about it']
  },
  fix: {
    scene: 'This story has been on the board for three weeks. Nobody knows when it is finished.',
    code: 'Story: Make the website better.',
    ask: 'Which version is best?',
    pick: [
      'As a customer, I want to see prices on the menu, so that I can choose within my budget. Check: every product shows a price.',
      'Make the website much better before Friday.',
      'As a developer, I want to rewrite all the code.',
      'Improve everything customers do not like. Check: customers are happy.'
    ],
    hint: 'Look for a person, an action, a reason, and a check that anyone can do.',
    answer: 'The story about a customer who wants to see prices.',
    why: 'It names a user, a need and a reason. It is small, and the check has a clear yes or no answer. "Better" and "happy" cannot be checked.'
  },
  quiz: [
    { q: 'What is the main idea of Agile?', o: ['Work in small steps and use feedback', 'Never write a plan', 'Work faster by skipping tests', 'Plan the whole year in one meeting'], w: 'Small steps make mistakes cheaper and let the plan change.' },
    { q: 'What are acceptance criteria?', o: ['Clear checks that show a story is finished', 'A list of team members', 'The price of a project', 'Rules for hiring'], w: 'They turn "I think it is done" into a yes or no answer.' },
    { q: 'Why use a WIP limit?', o: ['To finish work before starting more', 'To make people work at night', 'To hide tasks', 'To make the board longer'], w: 'Too much started work means everything finishes late.' },
    { q: 'Which statement about Scrum and Kanban is true?', o: ['Scrum uses sprints and Kanban does not need them', 'They are programming languages', 'Kanban never uses a board', 'Scrum has no meetings'], w: 'Both help teams see and improve their work. The rhythm is different.' }
  ],
  interview: [
    ['What is a user story?', 'A short description of what a user needs and why, usually "As a..., I want..., so that...". Acceptance criteria say how we know it is finished.'],
    ['What is the difference between Scrum and Kanban?', 'Scrum works in fixed sprints with set roles and meetings. Kanban is a continuous flow of work on a board, with limits on work in progress.'],
    ['What would you do if your task is taking longer than expected?', 'I would say so early, explain what is blocking me, and ask for help or suggest splitting the task. I would not wait until the last day.']
  ],
  docs: [
    { title: 'Manifesto for Agile Software Development', url: 'https://agilemanifesto.org/', by: 'agilemanifesto.org' },
    { title: 'The Scrum Guide', url: 'https://scrumguides.org/scrum-guide.html', by: 'Scrum Guides' },
    { title: 'User stories with examples', url: 'https://www.atlassian.com/agile/project-management/user-stories', by: 'Atlassian' },
    { title: 'What is Kanban?', url: 'https://www.atlassian.com/agile/kanban', by: 'Atlassian' }
  ],
  videos: [
    { id: 'Z9QbYZh1YXY', title: 'What is Agile?', teacher: 'Mark Shead', lang: 'en' },
    { id: 'JNmBERr5Z0E', title: 'What is Agile? | Agile Methodology in Hindi', teacher: 'ProgRank', lang: 'hi' }
  ],
  cards: [
    ['What is the usual form of a user story?', 'As a (person), I want (action), so that (reason).'],
    ['What are acceptance criteria?', 'Clear checks that decide if a story is finished.'],
    ['What does a WIP limit do?', 'It limits how many tasks can be in progress at once.'],
    ['What is a retrospective?', 'A meeting where the team discusses how to work better.']
  ]
},
{
  id: '0-7', stage: 0, minutes: 40,
  title: 'DevOps culture',
  goal: 'Explain what DevOps is, measure a simple release, and write about a mistake without blaming anyone.',
  why: [
    'DevOps is not one tool, and it is not only a job title. It is a way for people who build software and people who run it to work as one team.',
    'Tools change every few years. Good habits stay useful: small changes, automation, measuring and learning from mistakes.'
  ],
  terms: [
    ['Dev', 'Development. The work of building software.'],
    ['Ops', 'Operations. The work of running software and keeping it healthy.'],
    ['Silo', 'A team that works alone and shares little with others.'],
    ['Automation', 'Letting a computer do repeated work.'],
    ['CI', 'Continuous Integration. Joining small code changes often and testing each one automatically.'],
    ['CD', 'Continuous Delivery or Deployment. Keeping software ready to release, or releasing it automatically after tests pass.'],
    ['Incident', 'A problem that harms or could harm the service.'],
    ['Blameless review', 'A meeting or report that looks for causes in the system, not for a person to punish.'],
    ['SRE', 'Site Reliability Engineering. Using software engineering to keep services reliable.']
  ],
  explain: [
    ['The old problem', 'Developers wanted to change things quickly. Operations wanted nothing to change, because changes caused failures. Work was thrown "over the wall" from one team to the other. Releases were large, rare and stressful.'],
    ['The DevOps answer', [
      '**Share** responsibility. The people who build also care how it runs.',
      '**Automate** tests, builds and deployments.',
      '**Release small changes** often, because small changes are easier to check and undo.',
      '**Measure** what happens.',
      '**Learn** from failure without blame.'
    ]],
    ['Measuring delivery', 'DORA is a well-known research programme at Google. It describes these measures of software delivery:', [
      '**Change lead time:** how long a change takes to reach production.',
      '**Deployment frequency:** how often you deploy.',
      '**Failed deployment recovery time:** how long it takes to recover from a bad deployment.',
      '**Change fail rate:** the share of deployments that need immediate fixing.',
      '**Deployment rework rate:** the share of deployments that were unplanned, because of a problem in production.'
    ], 'Use these to improve the team\'s system. Do not use them to rank people.'],
    ['What a junior DevOps engineer may do', 'Tasks differ between companies. Common ones are fixing a failing pipeline, updating a script, reading logs, answering alerts with a senior, and improving documentation.']
  ],
  analogy: 'In a good kitchen, the **cooks** and the **waiters** talk all evening. If a dish comes back cold, they ask "why did it wait so long?", not "who can we blame?". Then they change **how the kitchen works**.',
  diagram: { title: 'From separate teams to one loop', type: 'flow', loop: 'What the team learns goes back to the people who build.', items: [['Build together', 'Dev and Ops plan the change'], ['Automate', 'Tests and deployment run by themselves'], ['Measure', 'Speed, failures and recovery'], ['Learn', 'Blameless review, one improvement']] },
  commandIntro: 'These commands do a very small health check, the first idea behind monitoring. Then they write a line to a log, which is a record of what happened. Run them inside the `chaicart` folder.',
  commands: [
    { os: 'win', goal: 'Check a site\'s status and speed', cmd: 'curl.exe -s -o NUL -w "status: %{http_code}  time: %{time_total}s" https://example.com', sample: true, parts: [['-s', 'Hides the progress table'], ['-o NUL', 'Throws the page away'], ['-w "..."', 'Prints the text you choose'], ['%{http_code}', 'Replaced by the status code'], ['%{time_total}', 'Replaced by the total time in seconds']], out: 'status: 200  time: 0.434988s' },
    { os: 'win', goal: 'Record a deployment in a log', cmd: 'Add-Content deploy-log.txt "$(Get-Date -Format s) deployed version 2, result OK"', parts: [['Add-Content deploy-log.txt', 'Adds a line to the log file'], ['$( ... )', 'Runs the command inside and uses its result'], ['Get-Date -Format s', 'The date and time in a form that sorts well']], out: '(no message means it worked)' },
    { os: 'win', goal: 'Read the log', cmd: 'Get-Content deploy-log.txt', sample: true, parts: [['Get-Content', 'Prints the file']], out: '2026-12-27T12:30:00 deployed version 2, result OK' },
    { os: 'unix', goal: 'Check a site\'s status and speed', cmd: 'curl -s -o /dev/null -w "status: %{http_code}  time: %{time_total}s\\n" https://example.com', sample: true, parts: [['-s', 'Hides the progress table'], ['-o /dev/null', 'Throws the page away'], ['-w "..."', 'Prints the text you choose'], ['%{http_code}', 'Replaced by the status code'], ['%{time_total}', 'Replaced by the total time in seconds']], out: 'status: 200  time: 0.434988s' },
    { os: 'unix', goal: 'Record a deployment in a log', cmd: 'echo "$(date +%Y-%m-%dT%H:%M:%S) deployed version 2, result OK" >> deploy-log.txt', parts: [['$( ... )', 'Runs the command inside and uses its result'], ['date +%Y-%m-%dT%H:%M:%S', 'The date and time in a form that sorts well'], ['>> deploy-log.txt', 'Adds the line to the end of the log']], out: '(no message means it worked)' },
    { os: 'unix', goal: 'Read the log', cmd: 'cat deploy-log.txt', sample: true, parts: [['cat', 'Prints the file']], out: '2026-12-27T12:30:00 deployed version 2, result OK' }
  ],
  errors: [
    ['The status is `000`', 'curl could not reach any server, so there is no real status code.', 'Check the address and your internet connection.'],
    ['"We bought a DevOps tool, so we do DevOps"', 'A tool cannot fix teams that do not talk.', 'Agree on shared goals first. Then choose a tool for a clear problem.'],
    ['People hide mistakes', 'They expect to be punished.', 'Write blameless reviews. Ask what made the mistake easy, and change that.']
  ],
  task: {
    intro: 'Act as ChaiCart\'s DevOps team for ten minutes.',
    steps: ['Check `https://example.com` three times. Write down the times.', 'Add three lines to `deploy-log.txt`. Make one of them "result FAILED".', 'Work out the change fail rate: failed deployments, divided by all deployments, times 100. One failed out of three is about 33%.', 'Write a blameless note about the wrong price from lesson 5: what happened, the effect, why it was easy to miss, and one change to the process.'],
    check: ['My log has at least three lines', 'I worked out a change fail rate', 'My note names no person and has one improvement']
  },
  fix: {
    scene: 'This incident report is about to be shared with the whole company.',
    code: 'Cause: Ravi was careless and typed the wrong price.\nAction: Ravi must be more careful.',
    ask: 'Which replacement will help most to prevent the same problem?',
    pick: [
      'Cause: prices are typed by hand and no check compares them with the price list. Action: add an automatic price check before release.',
      'Cause: Ravi and his manager were careless. Action: both get a warning.',
      'Cause: bad luck. Action: none.',
      'Cause: computers are complicated. Action: stop releasing new versions.'
    ],
    hint: 'Which one would still protect the shop if a different person made the change?',
    answer: 'The version about the missing price check.',
    why: 'Careful people still make mistakes. An automatic check protects the shop every time, whoever makes the change. People also report problems sooner when they do not fear blame.'
  },
  quiz: [
    { q: 'Which is the best description of DevOps?', o: ['A way of working where building and running software is shared', 'A programming language', 'A single tool you install', 'A team that only fixes servers'], w: 'Tools support DevOps, but shared responsibility is the centre of it.' },
    { q: 'Why do DevOps teams prefer small releases?', o: ['They are easier to test, understand and undo', 'They look better in reports', 'They need no testing', 'They always have more features'], w: 'With a small change, there are fewer places to look when something breaks.' },
    { q: 'A team made 20 deployments and 3 needed an immediate fix. What is the change fail rate?', o: ['15%', '3%', '20%', '60%'], w: '3 divided by 20 is 0.15, which is 15%.' },
    { q: 'What does a blameless review look for?', o: ['Causes in the system and ways to improve it', 'The person to punish', 'A way to hide the incident', 'The cheapest server'], w: 'Fixing the system protects everyone. Blame teaches people to stay quiet.' }
  ],
  interview: [
    ['What does DevOps mean to you?', 'It is a way of working where development and operations share responsibility for software. Teams automate repeated work, release small changes, measure results and learn from failures.'],
    ['What is the difference between continuous delivery and continuous deployment?', 'With continuous delivery, every tested change is ready to release, and a person decides when. With continuous deployment, every change that passes the tests goes to production automatically.'],
    ['How do DevOps and SRE relate?', 'They share many goals. DevOps is a broad way of working. SRE is a more specific practice that uses software engineering and clear reliability targets to run services.'],
    ['Tell me about a mistake you made while learning.', 'Use a true example from this course. Say what happened, how you noticed, how you fixed it, and what you changed so that it is less likely next time. Say clearly that it was a learning project.']
  ],
  docs: [
    { title: 'What is DevOps?', url: 'https://learn.microsoft.com/en-us/devops/what-is-devops', by: 'Microsoft Learn' },
    { title: 'What is DevOps?', url: 'https://aws.amazon.com/devops/what-is-devops/', by: 'AWS' },
    { title: 'Software delivery performance metrics', url: 'https://dora.dev/guides/dora-metrics/', by: 'DORA' },
    { title: 'Postmortem culture: learning from failure', url: 'https://sre.google/sre-book/postmortem-culture/', by: 'Google SRE book' }
  ],
  videos: [
    { id: '0yWAtQ6wYNM', title: 'What is DevOps? REALLY understand it | DevOps vs SRE', teacher: 'TechWorld with Nana', lang: 'en' },
    { id: 'UbtB4sMaaNM', title: 'What is DevOps?', teacher: 'IBM Technology', lang: 'en' },
    { id: 'A6S3L7oOIvs', title: 'What is DevOps? | DevOps Explained in Hindi', teacher: 'Last moment tuitions', lang: 'hi' }
  ],
  cards: [
    ['What is DevOps, in one sentence?', 'A way of working where building and running software is a shared job.'],
    ['What is CI?', 'Continuous Integration: joining small code changes often and testing each one automatically.'],
    ['How do you work out the change fail rate?', 'Deployments that needed immediate fixing, divided by all deployments, times 100.'],
    ['What does a blameless review ask?', 'What in the system made this mistake possible, and how do we change it?']
  ]
}
);
