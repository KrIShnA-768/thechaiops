/* Stage 4: Scripting with Bash and Python.
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only.
   DQ.labs (in sim-04.js) prepares the simulator for each lesson. tests.html runs the commands and compares the output. */
(function () {
  const c = (goal, cmd, parts, out, more) => Object.assign({ os: 'all', goal, cmd, parts, out }, more);
  const q = (question, o, w) => ({ q: question, o, w });
  const S = { sample: true };
  const QUIET = '(no message means it worked)';
  const doc = (title, url, by) => ({ title, url, by });
  const bash = (page, title) => doc(title, 'https://www.gnu.org/software/bash/manual/html_node/' + page, 'GNU Bash');
  const py = (path, title) => doc(title, 'https://docs.python.org/3/' + path, 'Python');
  const vid = (id, title, teacher, lang) => ({ id, title, teacher, lang });

  const F = {
    S4_PRICE: `#!/bin/bash
# Prints the price for some cups of tea.
tea="$1"
cups="$2"
price=$(grep "^$tea " menu.txt | cut -d' ' -f2)
total=$((price * cups))
echo "$cups x $tea = $total rupees"
`,
    S4_CHECK: `#!/bin/bash
# Checks that the important files are there and not empty.
missing=0
for file in menu.txt site/index.html site/logo.png; do
  if [ -s "$file" ]; then
    echo "OK    $file"
  else
    echo "FAIL  $file"
    missing=$((missing + 1))
  fi
done
[ "$missing" -eq 0 ]
`,
    S4_BACKUP: `#!/bin/bash
# Backs up the shop folder and keeps only the newest copies.
set -euo pipefail

shop="\${1:-$HOME/shop}"
backup_dir="\${BACKUP_DIR:-$HOME/backup}"
keep="\${KEEP:-7}"

log() {
  echo "$(date '+%F %T') $*"
}

if [ ! -d "$shop" ]; then
  log "FAILED: no such folder: $shop" >&2
  exit 1
fi

mkdir -p "$backup_dir"
file="$backup_dir/shop-$(date +%F-%H%M%S).tar.gz"
trap 'rm -f "$file.part"' EXIT

tar -czf "$file.part" -C "$shop" .
tar -tzf "$file.part" > /dev/null
mv "$file.part" "$file"
log "Saved $file"

find "$backup_dir" -name 'shop-*.tar.gz' | sort -r | tail -n +"$((keep + 1))" | while read -r old; do
  rm "$old"
  log "Deleted $old"
done
`,
    S4_STOCK: `# Shows how much tea is left.
LIMIT = 10
stock = {"masala": 40, "ginger": 3, "lemon": 0, "green": 12}


def status(cups):
    if cups == 0:
        return "sold out"
    if cups < LIMIT:
        return "low"
    return "ok"


for tea, cups in stock.items():
    print(f"{tea:<8}{cups:>3}  {status(cups)}")

order = [tea for tea, cups in stock.items() if cups < LIMIT]
print("Order now:", ", ".join(order))
`,
    S4_REPORT: `# Reads the orders from a CSV file and writes a short report as JSON.
import csv
import json
import sys


def read_orders(name):
    orders = []
    with open(name, newline="") as file:
        for number, row in enumerate(csv.DictReader(file), start=2):
            try:
                orders.append((row["item"], int(row["qty"]), int(row["price"])))
            except (KeyError, TypeError, ValueError) as error:
                print(f"Line {number} skipped: {error}", file=sys.stderr)
    return orders


def summary(orders):
    cups = {}
    total = 0
    for item, qty, price in orders:
        cups[item] = cups.get(item, 0) + qty
        total += qty * price
    return {"orders": len(orders), "total": total, "cups": cups}


if __name__ == "__main__":
    name = sys.argv[1] if len(sys.argv) > 1 else "orders.csv"
    try:
        report = summary(read_orders(name))
    except OSError as error:
        sys.exit(f"Cannot read the orders: {error}")
    with open("report.json", "w") as file:
        json.dump(report, file, indent=2)
    print(f"{report['orders']} orders, {report['total']} rupees")
`,
    S4_HEALTH: `# Asks the shop API if it is well.
import json
import sys
import urllib.error
import urllib.request

URL = "http://127.0.0.1:8000/health"

try:
    with urllib.request.urlopen(URL, timeout=5) as answer:
        data = json.load(answer)
except urllib.error.HTTPError as error:
    print(f"FAIL: the API answered {error.code}")
    sys.exit(1)
except (OSError, ValueError) as error:
    print(f"FAIL: {error}")
    sys.exit(1)

print(f"OK: status {data['status']}, version {data['version']}")
`,
    S4_TOOL: `#!/usr/bin/env python3
"""Checks web addresses and says which ones fail."""
import argparse
import os
import sys
import time
import urllib.error
import urllib.request


def fetch(url, timeout):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as answer:
            return answer.status
    except urllib.error.HTTPError as error:
        return error.code
    except (OSError, ValueError) as error:
        return str(error)


def is_healthy(status):
    return status == 200


def main():
    parser = argparse.ArgumentParser(description="Check web addresses.")
    parser.add_argument("urls", nargs="+", help="addresses to check")
    parser.add_argument("--timeout", type=float, default=5, help="seconds to wait (default: %(default)s)")
    args = parser.parse_args()

    shop = os.environ.get("SHOP_NAME", "ChaiCart")
    failed = 0
    for url in args.urls:
        status = fetch(url, args.timeout)
        word = "OK" if is_healthy(status) else "FAIL"
        if word == "FAIL":
            failed += 1
        print(f"{time.strftime('%F %T')} {shop} {word} {url} {status}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
`,
    S4_TEST: `import unittest

from healthcheck import is_healthy


class HealthTest(unittest.TestCase):
    def test_200_is_healthy(self):
        self.assertTrue(is_healthy(200))

    def test_500_is_not_healthy(self):
        self.assertFalse(is_healthy(500))

    def test_text_is_not_healthy(self):
        self.assertFalse(is_healthy("timed out"))


if __name__ == "__main__":
    unittest.main()
`
  };
  F.S4_API = DQ.practice.api;
  Object.assign(DQ.stageFiles, F);
  const make = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text + 'EOF';

  DQ.lessons.push(
  {
    id: '4-1', stage: 4, minutes: 45, title: 'Your first Bash script',
    goal: 'Put commands into a file, give it values from outside, and run it as your own command.',
    why: ['Every morning Ravi types the same six commands to check the shop. On a busy day he forgets one.', 'A script never forgets a step. Bash is on almost every Linux server, so your script runs there without any installation.'],
    terms: [['Script', 'A text file with commands. The computer runs them from top to bottom.'], ['Bash', 'The program that reads your commands in the terminal. It can also read them from a file.'], ['Shebang', 'The first line, `#!/bin/bash`. It says which program reads the file.'], ['Variable', 'A name that holds a value.'], ['Argument', 'A value that you write after the name of the command.'], ['Command substitution', '`$(command)`. Bash runs the command and puts its output there.']],
    explain: [
      ['Make a variable, use a variable', ['`tea="masala"` makes it. There is **no space** around `=`.', '`"$tea"` uses it. The `$` means: give me the value.', '`"${tea}s"` uses braces when a letter follows directly.']],
      ['Which quotes?', ['**Double quotes** `"$tea"`: Bash puts the value in, and keeps it as one piece.', '**Single quotes** `\'$tea\'`: nothing is replaced. You get the sign `$` and the letters.', '**No quotes** `$tea`: Bash cuts the value at each space. A file called `my menu.txt` then becomes two files.', 'Rule for beginners: always write `"$name"` with double quotes.']],
      ['Values from outside', ['`$1` is the first argument, and `$2` is the second.', '`$#` is the number of arguments.', '`"$@"` means all arguments, each in one piece.', '`$0` is the name of the script.']],
      ['Counting', 'Inside `$(( ))` Bash calculates: `$((price * cups))`. It knows whole numbers only. `$((7 / 2))` gives 3.'],
      ['Why `./price.sh`?', 'For safety, Linux does not look for commands in the current folder. With `./` you say: the file is here.']
    ],
    analogy: 'A script is a **recipe card**. The cook reads it from top to bottom. The arguments are the order from the customer: "masala, three cups". The card stays the same, and the order changes.',
    diagram: { title: 'What happens when you run ./price.sh masala 3', type: 'flow', items: [['Shebang', 'Bash reads the file'], ['Arguments', '$1 is masala, $2 is 3'], ['Look up', 'grep finds the price 25'], ['Calculate', '25 * 3'], ['Print', '3 x masala = 75 rupees']] },
    commandIntro: 'Run these on your practice server, in `~/shop`. The first command creates the script. You can also open an editor with `nano price.sh` and paste the lines between the two `EOF` words.',
    commands: [
      c('Try a variable', 'tea="masala" && echo "One cup of $tea"', [['tea="masala"', 'Makes the variable. No spaces around `=`'], ['&&', 'Goes on only if the first part worked'], ['"$tea"', 'Bash replaces this with the value']], 'One cup of masala'),
      c('Catch the output of a command', 'count=$(wc -l < menu.txt) && echo "We sell $count teas"', [['$( )', 'Runs the command and keeps its output'], ['wc -l < menu.txt', 'Counts the lines. With `<` it prints no file name']], 'We sell 4 teas'),
      c('Write your first script', make('price.sh', F.S4_PRICE), [["cat > price.sh <<'EOF'", 'Writes all lines up to the word `EOF` into the file'], ['#!/bin/bash', 'The shebang. It must be the first line'], ['# Prints ...', 'A comment for people. Bash skips it'], ['$1 and $2', 'The first and the second argument'], ["grep ... | cut -d' ' -f2", 'Finds the line of the tea and keeps only the second word, the price'], ['$((price * cups))', 'Multiplies']], QUIET),
      c('Allow the file to run', 'chmod +x price.sh', [['chmod +x', 'Adds the right to run the file. You need this once']], QUIET),
      c('Run it', './price.sh masala 3', [['./', 'The file is in this folder'], ['masala', 'Becomes `$1`'], ['3', 'Becomes `$2`']], '3 x masala = 75 rupees'),
      c('Run it with another order', './price.sh lemon 2', [['lemon 2', 'New values, same script']], '2 x lemon = 30 rupees'),
      c('Watch what Bash does', 'bash -x price.sh ginger 2', [['bash -x', 'Prints each command, with its values, before it runs. Very useful when you search for a mistake']], "+ tea=ginger\n+ cups=2\n++ grep '^ginger ' menu.txt\n++ cut '-d ' -f2\n+ price=20\n+ total=40\n+ echo '2 x ginger = 40 rupees'\n2 x ginger = 40 rupees", { note: 'Two plus signs mean: this ran inside `$( )`. The two commands of a pipe can change places.' })
    ],
    errors: [
      ['"Permission denied"', 'The file has no right to run.', 'Run `chmod +x price.sh` once.'],
      ['"tea: command not found"', 'There is a space around `=`. Bash thinks that `tea` is a command.', 'Write `tea="masala"` without spaces.'],
      ['"price.sh: command not found"', 'You left out `./`.', 'Write `./price.sh`.'],
      ['"cannot execute: required file not found", or `\\r` in a message', 'The file was made on Windows. Each line ends with an extra invisible sign.', "Run `sed -i 's/\\r$//' price.sh`, and set your editor to line ending LF."],
      ['The text shows `$tea` and not the value', 'You used single quotes.', 'Use double quotes.']
    ],
    task: { intro: 'Make a morning check for the shop.', steps: ['Create `price.sh` and run it with two different teas.', 'Run it with a tea that does not exist, and with no argument. Write down what happens. You repair this in the next lesson.', 'Write a new script `morning.sh`. It prints the date, the number of teas, and the free space with `df -h /`.', 'Give it a variable `name="$1"`, and greet that person in the first line.', 'Commit both scripts to Git.'], files: [['price.sh', F.S4_PRICE]], check: ['Both scripts run with `./`', 'I use double quotes around every variable', 'I can explain `$1`, `$( )` and `$(( ))`'] },
    fix: { scene: 'Ravi wants to save the name of a tea. Bash complains:', code: '$ tea = "masala"\ntea: command not found', ask: 'Write the line correctly.', accept: [/^tea=(["']?)masala\1$/], hint: 'Bash reads `tea` as a command, because something separates it from the rest.', answer: '`tea="masala"`', why: 'Bash cuts a line at the spaces. With spaces, `tea` is the command and `=` is its first argument. Without spaces, the whole word is an assignment.' },
    quiz: [
      q('What does `$1` mean in a script?', ['The first argument', 'The first line of the file', 'One rupee', 'The name of the script'], 'The name of the script is `$0`.'),
      q('What does `echo \'$HOME\'` print?', ['`$HOME`', 'Your home folder', 'An error', 'An empty line'], 'Single quotes switch off every replacement.'),
      q('What is the first line `#!/bin/bash` for?', ['It says which program reads the file', 'It is a normal comment without a use', 'It gives the file the right to run', 'It prints the word bash'], 'Linux reads this line when you start the file. The right to run comes from `chmod +x`.'),
      q('A file is called `my menu.txt`, and its name is in `$file`. Which command is safe?', ['`rm "$file"`', '`rm $file`', "`rm '$file'`", '`rm file`'], 'Without quotes Bash sees two names: `my` and `menu.txt`.')
    ],
    interview: [['What is a shebang?', 'It is the first line of a script, for example `#!/bin/bash`. It tells the system which program must read the file.'], ['Why should you quote variables in Bash?', 'Without quotes Bash splits the value at spaces and also expands signs such as `*`. That can touch the wrong files. With double quotes the value stays one piece.'], ['What is the difference between `$( )` and `$(( ))`?', '`$( )` runs a command and gives its output. `$(( ))` calculates with whole numbers.']],
    docs: [bash('Shell-Parameters.html', 'Variables and arguments'), bash('Quoting.html', 'Quoting'), doc('Writing shell scripts', 'https://linuxcommand.org/lc3_writing_shell_scripts.php', 'LinuxCommand.org')],
    videos: [vid('pIUVVSU1oKE', 'Shell Scripting Tutorial for Beginners - Pass Arguments to a Bash-Script', 'Linux For Life', 'en'), vid('jRwF1J0L3s4', 'what are variables in shell scripting in linux in hindi', 'Tecbeer', 'hi')],
    cards: [['How do you make a variable in Bash?', '`name="value"`, with no spaces around `=`.'], ['Single or double quotes: where is `$name` replaced?', 'In double quotes.'], ['How do you see each step of a script?', '`bash -x script.sh`'], ['What does `$#` hold?', 'The number of arguments.']]
  },
  {
    id: '4-2', stage: 4, minutes: 50, title: 'Decisions and loops',
    goal: 'Let a script decide, repeat work for many files, and report success or failure with a number.',
    why: ['`price.sh` prints nonsense when somebody orders coffee. A good script notices the problem and says so.', 'The shop has many files, servers and addresses. A loop checks all of them with the same few lines.'],
    terms: [['Exit code', 'A number from 0 to 255 that every command leaves behind. 0 means success. Any other number means a problem.'], ['Condition', 'A question with the answer yes or no.'], ['Loop', 'Lines that run again and again.'], ['Standard error', 'A second output, only for error messages. Its number is 2.']],
    explain: [
      ['Every command answers with a number', ['`$?` holds the exit code of the last command.', '`if` looks only at this number: 0 means yes.', '`exit 1` ends your script and says: something is wrong. Cron, CI systems and other scripts read this number.']],
      ['The question in square brackets', ['`[ -f "$file" ]` is it a file? `-d` asks for a folder, and `-s` asks for a file that is not empty.', '`[ -z "$name" ]` is the text empty?', '`[ "$a" = "$b" ]` are the texts the same?', '`[ "$n" -eq 0 ]` are the numbers the same? More words for numbers: `-ne` not the same, `-gt` greater, `-lt` less.', 'You need a **space** after `[` and before `]`.']],
      ['Two kinds of loops', ['`for file in *.txt; do ... done` runs once for each file.', '`while read -r line; do ... done < menu.txt` runs once for each line of a file.']],
      ['Many cases', '`case "$1" in start) ... ;; stop) ... ;; *) ... ;; esac` compares one value with many words. `*` means: everything else.'],
      ['Errors go to their own output', 'Write `echo "No such tea" >&2`. The message still appears on the screen, but it does not get mixed into a file or a pipe.']
    ],
    analogy: 'The exit code is the **thumb** of a worker who comes back: thumb up is 0, thumb down is any other number. `if` looks at the thumb. The loop is the same worker walking along a **shelf**, doing the same check at each box.',
    diagram: { title: 'One round of check.sh', type: 'flow', items: [['Next file', 'The loop takes one name'], ['[ -s file ]', 'Is it there, with content?'], ['Yes', 'Print OK'], ['No', 'Print FAIL, add 1'], ['Done', 'Exit code 0 only if nothing is missing']] },
    commandIntro: 'Run these in `~/shop`. One file is missing on purpose, so that you see a failure.',
    commands: [
      c('See the number for success', 'grep masala menu.txt; echo "exit code $?"', [['grep', 'Finds the line, so it succeeds'], ['$?', 'The exit code of the last command']], 'masala 25\nexit code 0'),
      c('See the number for a problem', 'grep coffee menu.txt; echo "exit code $?"', [['grep coffee', 'Finds nothing and prints nothing'], ['1', 'For grep, 1 means: no line found']], 'exit code 1'),
      c('Decide in one line', 'if [ -f menu.txt ]; then echo "The menu is here"; else echo "No menu"; fi', [['[ -f menu.txt ]', 'Is there a file with this name?'], ['then ... else ...', 'What to do for yes and for no'], ['fi', 'The end. It is `if` backwards']], 'The menu is here'),
      c('Read a file line by line', 'while read -r tea price; do echo "$tea costs $price rupees"; done < menu.txt', [['read -r tea price', 'Takes one line. The first word goes to `tea`, the rest to `price`'], ['-r', 'Leaves backslashes as they are. Always use it'], ['done < menu.txt', 'The loop reads from this file']], 'masala costs 25 rupees\nginger costs 20 rupees\nlemon costs 15 rupees\ngreen costs 30 rupees'),
      c('Write the check script', make('check.sh', F.S4_CHECK), [['for file in ...; do', 'Takes one name after the other'], ['[ -s "$file" ]', 'Is the file there, and not empty?'], ['missing=$((missing + 1))', 'Adds one'], ['[ "$missing" -eq 0 ]', 'The last command decides the exit code of the script']], QUIET),
      c('Run it and look at the number', 'chmod +x check.sh; ./check.sh; echo "exit code $?"', [[';', 'Goes on in any case, also after a problem']], 'OK    menu.txt\nOK    site/index.html\nFAIL  site/logo.png\nexit code 1'),
      c('Use the script in a decision', './check.sh > /dev/null || echo "Call Ravi"', [['> /dev/null', 'Throws the normal output away'], ['||', 'Goes on only if the command before it failed']], 'Call Ravi')
    ],
    errors: [
      ['"[1: command not found" or "[: missing `]\'"', 'There is no space inside the brackets.', 'Write `[ "$n" -eq 1 ]` with spaces on both sides.'],
      ['"[: =: unary operator expected"', 'The variable is empty and has no quotes.', 'Write `[ "$tea" = "masala" ]`.'],
      ['"integer expression expected"', 'You compared text with `-eq`.', 'Use `=` for text and `-eq` for numbers.'],
      ['"syntax error: unexpected end of file"', 'A `fi`, a `done` or a quote is missing.', 'Run `bash -n check.sh`. It reads the script without running it.'],
      ['A variable is empty after a loop', 'The loop stands behind a pipe, so it runs in its own small shell.', 'Read the file with `done < file`, not with `cat file |`.']
    ],
    task: { intro: 'Make `price.sh` safe, and check all important files.', steps: ['At the top of `price.sh`, test the number of arguments: `if [ "$#" -ne 2 ]; then`. Print how to use the script to standard error, and end with `exit 2`.', 'After the `grep` line, test if `price` is empty. Print "No such tea" to standard error, and end with `exit 1`.', 'Create `check.sh` and run it. Then create the missing file, and run it again.', 'Write a loop that prints the number of lines for every `.txt` and `.csv` file.', 'Test each script with a good and with a bad value. Look at `$?` each time.'], files: [['check.sh', F.S4_CHECK]], check: ['`./price.sh coffee 2` prints an error and gives exit code 1', '`check.sh` gives 0 when all files are there', 'I can explain why 0 means success'] },
    fix: { scene: 'This script should warn when the disk is almost full:', code: 'used=95\nif [$used -gt 90]; then\n  echo "Disk almost full"\nfi\n\n$ ./disk.sh\n./disk.sh: line 2: [95: command not found', ask: 'Write line 2 correctly.', accept: [/^if\s+\[\s+(["']?)\$\{?used\}?\1\s+-gt\s+90\s+\](\s*;\s*then)?$/, /^if\s+\[\[\s+"?\$\{?used\}?"?\s+-gt\s+90\s+\]\](\s*;\s*then)?$/, /^if\s+\(\(\s*\$?used\s*>\s*90\s*\)\)(\s*;\s*then)?$/], hint: '`[` is a command. What must stand between a command and its arguments?', answer: '`if [ "$used" -gt 90 ]; then`', why: '`[` is a real command, and `]` is its last argument. Without the space, Bash looks for a command with the name `[95`.' },
    quiz: [
      q('What does exit code 0 mean?', ['Success', 'Failure', 'The file is empty', 'The script did not run'], 'There is one way to succeed, but many ways to fail. So 0 is success, and the other numbers are left for problems.'),
      q('When does `echo hi` run in `./check.sh || echo hi`?', ['When `check.sh` fails', 'When `check.sh` succeeds', 'Always', 'Never'], '`||` means "or else". `&&` is for success.'),
      q('Which test compares numbers?', ['`[ "$n" -gt 5 ]`', '`[ "$n" = "five" ]`', '`[ -f "$n" ]`', '`[ -z "$n" ]`'], '`-gt` means greater than. The others test text and files.'),
      q('Where do error messages belong?', ['Standard error, with `>&2`', 'In a variable', 'In the first line', 'In `/dev/null`'], 'Then the normal output stays clean for files and pipes.')
    ],
    interview: [['What is an exit code, and why does it matter?', 'It is a number that a program leaves when it ends. 0 is success. Tools such as cron jobs, CI pipelines and systemd use it to decide what happens next, so my scripts must return the right one.'], ['How do you read a file line by line in Bash?', 'With `while IFS= read -r line; do ... done < file`. `-r` keeps backslashes, and an empty `IFS` keeps spaces at the start of the line.'], ['What is the difference between `&&`, `||` and `;`?', '`&&` runs the next command after success, `||` after failure, and `;` in every case.']],
    docs: [bash('Conditional-Constructs.html', 'if, case and [['), bash('Looping-Constructs.html', 'Loops'), bash('Bash-Conditional-Expressions.html', 'All tests for files, text and numbers')],
    videos: [vid('sCmqBkz1yYY', 'Bash Tutorial 4: Loops - For While Until', 'quidsup', 'en'), vid('WgCVNejtRrI', 'IF ELSE statement in shell scripting in hindi', 'Dhananjay Vaidya', 'hi')],
    cards: [['Which exit code means success?', '0'], ['Test: is `$file` a file that is not empty?', '`[ -s "$file" ]`'], ['`&&` or `||`: which one runs after a failure?', '`||`'], ['How do you send a message to standard error?', '`echo "text" >&2`']]
  },
  {
    id: '4-3', stage: 4, minutes: 60, title: 'Scripts you can trust',
    goal: 'Write a backup script that stops at the first problem, cleans up, and tells you what it did.',
    why: ['One night the disk was full. The old backup script failed in the middle, but its last line still said "Backup done". Nobody noticed for a month.', 'A script that runs at night has no person next to it. It must stop at the first problem and say so.'],
    terms: [['Function', 'A group of lines with a name. You call it like a command.'], ['Strict mode', 'The line `set -euo pipefail`. It makes Bash stop at many mistakes.'], ['Trap', 'Lines that run when the script ends, also after an error.'], ['Log', 'Short messages with a time. They tell you later what happened.'], ['Rotation', 'Keep the newest copies and delete the older ones.'], ['Linter', 'A program that reads your code and shows likely mistakes. For Bash it is ShellCheck.']],
    explain: [
      ['What set -euo pipefail does', ['`-e` stops the script when a command fails.', '`-u` stops when you use a variable that does not exist. It catches typing mistakes.', '`-o pipefail` lets a whole pipe fail when one part of it fails.', 'It is not magic. Inside `if`, and before `&&` or `||`, a failure does **not** stop the script. You still test your script.']],
      ['Values with a default', ['`"${KEEP:-7}"` means: use `KEEP`. If it is empty or missing, use 7.', 'So `./backup.sh` works alone, and `KEEP=2 ./backup.sh` changes it for one run.']],
      ['Never leave half a file', ['The script writes to a name that ends in `.part`.', 'It reads the archive once, to test it.', 'Only then does it give the file its real name with `mv`.', 'So each file that is called `shop-....tar.gz` is complete.']],
      ['Clean up in any case', '`trap \'rm -f "$file.part"\' EXIT` runs at the end, also when the script stops because of an error.'],
      ['Be careful when a script deletes', ['Before you use `rm` in a loop, put `echo` in front of it: `echo rm "$old"`. Read the list first.', 'A backup on the same disk does not help when the disk breaks. Later you copy it to another place.', 'A backup counts only after you restored it once.']]
    ],
    analogy: 'Strict mode is the **emergency stop** of a machine. When one part breaks, everything stops, and no more damage is done. The trap is the worker who **sweeps the floor** at the end of the day, on good days and on bad days.',
    diagram: { title: 'The backup script, step by step', type: 'flow', items: [['Check', 'Is the shop folder there?'], ['Pack', 'tar writes a .part file'], ['Test', 'Can tar read it?'], ['Rename', 'mv gives it the real name'], ['Rotate', 'Delete the oldest copies'], ['Clean up', 'The trap removes half files']] },
    commandIntro: 'Run these in `~/shop`. If you still have an older `backup.sh` from Stage 1, this one replaces it.',
    commands: [
      c('See the problem first', "bash -c 'cd /nowhere; echo \"Backup done\"'", [["bash -c '...'", 'Runs the text as a small script'], ['cd /nowhere', 'Fails, but Bash simply goes on']], 'bash: line 1: cd: /nowhere: No such file or directory\nBackup done'),
      c('Stop at the first problem', "bash -c 'set -e; cd /nowhere; echo \"Backup done\"'; echo \"exit code $?\"", [['set -e', 'Ends the script when a command fails'], ['exit code 1', 'Now others can see that it failed']], 'bash: line 1: cd: /nowhere: No such file or directory\nexit code 1'),
      c('Write the backup script', make('backup.sh', F.S4_BACKUP), [['set -euo pipefail', 'Strict mode'], ['${1:-$HOME/shop}', 'The first argument. Without one: the shop folder'], ['log() { ... }', 'A function. `$*` means all its arguments'], ["trap '...' EXIT", 'Removes a half file at the end, in any case'], ['tar -C "$shop" .', 'Goes into the folder first, so that the archive has short names'], ['sort -r | tail -n +8', 'Newest first. Prints from line 8 on: these are the old copies']], QUIET),
      c('Read it without running it', 'chmod +x backup.sh && bash -n backup.sh', [['bash -n', 'Finds a missing `fi` or quote. It runs nothing']], QUIET),
      c('Run it', './backup.sh', [['Saved ...', 'One line with the time and the name of the file']], '2026-12-27 10:00:00 Saved /home/vagrant/backup/shop-2026-12-27-100000.tar.gz', S),
      c('Look into the backup', 'tar -tzf ~/backup/shop-*.tar.gz | grep menu', [['tar -tzf', 'Lists the content and unpacks nothing']], './menu.txt'),
      c('Give it a wrong folder', './backup.sh /nowhere; echo "exit code $?"', [['/nowhere', 'Becomes `$1`. The script checks it first']], '2026-12-27 10:00:00 FAILED: no such folder: /nowhere\nexit code 1', S),
      c('Install ShellCheck and check the script', 'sudo apt install -y shellcheck > /dev/null && shellcheck backup.sh', [['shellcheck', 'Reads the script and explains likely mistakes'], ['no message', 'It found nothing']], QUIET, { sample: true, note: 'On a real server, `apt` may print a few warnings. You can also paste a script on shellcheck.net. Never paste passwords there.' })
    ],
    errors: [
      ['"unbound variable"', 'With `-u`, a variable does not exist. Often it is a typing mistake or a missing argument.', 'Correct the name, or give a default: `"${1:-}"`.'],
      ['The script stops, and you do not see why', '`set -e` ended it silently.', 'Run `bash -x backup.sh` and look at the last line before the end.'],
      ['`grep` ends the script', '`grep` gives exit code 1 when it finds nothing. With `set -e` this is a failure.', 'Write `grep word file || true` when "nothing found" is fine.'],
      ['It works by hand but not in cron', 'Cron starts in your home folder, with few settings.', 'Use full paths, such as `$HOME/shop`, and send the output to a log file.']
    ],
    task: { intro: 'Protect the shop with a real backup script.', steps: ['Create `backup.sh` and run it three times. Look at `~/backup` with `ls -l`.', 'Run `KEEP=2 ./backup.sh`. Which files are gone?', 'Restore: make the folder `/tmp/restore`, and unpack the newest backup there with `tar -xzf FILE -C /tmp/restore`.', 'Compare both: `diff -r ~/shop /tmp/restore`. No message means they are the same.', 'Remove the double quotes in one place, and run ShellCheck. Read the message, and put them back.', 'Commit the script.'], files: [['backup.sh', F.S4_BACKUP]], check: ['I restored a backup and compared it', 'The script gives an exit code that is not 0 when the folder is missing', 'ShellCheck has no more messages'] },
    fix: { scene: 'This job runs every night. The database copy failed, but the job still says that all is well:', code: '#!/bin/bash\npg_dump shop | gzip > shop.sql.gz\necho "Backup done"', ask: 'Which line should stand directly under the shebang, so that the script stops here?', accept: [/^set\s+-euo\s+pipefail;?$/, /^set\s+-eo\s+pipefail;?$/, /^set\s+-e\s+-u\s+-o\s+pipefail;?$/, /^set\s+-e\s+-o\s+pipefail;?$/, /^set\s+-o\s+errexit\s+(-o\s+nounset\s+)?-o\s+pipefail;?$/], hint: '`-e` alone is not enough. The command that fails is the first part of a pipe.', answer: '`set -euo pipefail`', why: 'The exit code of a pipe is the code of its last command. Here `gzip` works well, also with no input. With `pipefail` the failure of `pg_dump` counts, and with `-e` the script stops.' },
    quiz: [
      q('What does `set -e` do?', ['It ends the script when a command fails', 'It hides error messages', 'It repeats a failed command', 'It prints every command'], 'Printing every command is `set -x`.'),
      q('When does `trap \'...\' EXIT` run?', ['When the script ends, also after an error', 'Only after success', 'Every minute', 'Before the first line'], 'So it is a good place to clean up.'),
      q('Why does the script write to a `.part` file first?', ['So that a half file never looks like a good backup', 'Because it is faster', 'Because `tar` needs that ending', 'To save space'], 'The file gets its real name only after the test.'),
      q('What does `"${KEEP:-7}"` give when `KEEP` is not set?', ['7', 'An empty text', 'An error', '-7'], 'The part after `:-` is the default.')
    ],
    interview: [['What does `set -euo pipefail` do?', '`-e` stops on a failed command, `-u` stops on an unknown variable, and `pipefail` makes a pipe fail if any part fails. I also know that `-e` does not work inside conditions, so I still check important steps.'], ['How do you make a script safe to run every night?', 'Strict mode, full paths, a log with times, a correct exit code, cleaning up with a trap, and a test of the result. It must also be safe to run twice.'], ['How do you know that a backup works?', 'I restore it to another place and compare it. A backup that nobody restored is only a hope.']],
    docs: [bash('The-Set-Builtin.html', 'The set command'), doc('ShellCheck', 'https://www.shellcheck.net/', 'ShellCheck'), doc('ShellCheck on GitHub', 'https://github.com/koalaman/shellcheck', 'ShellCheck'), doc('Shell style guide', 'https://google.github.io/styleguide/shellguide.html', 'Google')],
    videos: [vid('uFJiDD1B5I4', 'Shell Script Error Handling: Master Bash Scripting for Robust Code', 'CodeLucky', 'en'), vid('UYstAfqkLtg', 'ADVANCED Shell Scripting Tutorial for DevOps Engineers // Taking Backup (Linux Hindi Part-4)', 'TrainWithShubham', 'hi')],
    cards: [['What does `-u` in `set -euo pipefail` do?', 'It stops when a variable does not exist.'], ['Which command cleans up at the end of a script?', "`trap '...' EXIT`"], ['How do you find a missing `fi` without running the script?', '`bash -n script.sh`'], ['Which tool shows likely mistakes in a Bash script?', 'ShellCheck.']]
  },
  {
    id: '4-4', stage: 4, minutes: 60, title: 'Python basics',
    goal: 'Read and write simple Python: values, lists, dictionaries, decisions, loops and functions.',
    why: ['Bash is great for starting other programs. But with tables, numbers and longer rules it becomes hard to read.', 'Many DevOps tools are written in Python or can be controlled with it. Ubuntu has Python 3 already.'],
    terms: [['Python', 'A programming language that is easy to read.'], ['String', 'A piece of text, in quotes.'], ['List', 'Many values in a row: `["masala", "ginger"]`.'], ['Dictionary', 'Pairs of a name and a value: `{"masala": 25}`.'], ['Function', 'Lines with a name. They take values and give one back.'], ['Traceback', 'The message that Python prints when a program breaks. Read it from the bottom.']],
    explain: [
      ['The indent is part of the language', ['Lines that belong together start at the same place. Use four spaces.', 'The line before ends with a colon: `if cups == 0:`.', 'There is no `fi` and no `done`. The block ends when the indent ends.']],
      ['Python is not Bash', ['Spaces around `=` are fine: `tea = "masala"`.', 'You use a variable without `$`.', '`=` gives a value, and `==` compares.', 'Text and numbers are different things. `"5" + 1` is an error. Use `int("5") + 1`.']],
      ['Lists and dictionaries', ['`teas[0]` is the **first** value. Python counts from 0.', '`stock["ginger"]` gives the value for this name. If the name does not exist, you get a `KeyError`.', '`stock.get("rose", 0)` gives 0 when the name does not exist.', '`for tea, cups in stock.items():` goes through all pairs.']],
      ['Text with values', '`f"{tea} costs {price}"` puts values into a text. The `f` before the quote is important. `{cups:>3}` makes the value three signs wide, on the right side.'],
      ['Bash or Python?', ['**Bash:** a few commands in a row, files and folders, start and stop things.', '**Python:** tables, JSON, calculations, web addresses, or more than about 50 lines.']]
    ],
    analogy: 'A list is a **row of cups** on a shelf: you take the first, the second, the third. A dictionary is a **spice rack with labels**: you do not count, you read the name. A function is a **small machine**: you put something in, and one thing comes out.',
    diagram: { title: 'The parts of a small Python program', type: 'board', items: [['Values', ['LIMIT = 10', 'stock = {...}']], ['Function', ['def status(cups):', 'gives back a word']], ['Loop', ['for tea, cups in ...', 'prints one line each']], ['Result', ['Order now: ginger, lemon']]] },
    commandIntro: 'Run these in `~/shop`. You do not need to install anything. The command is `python3`.',
    commands: [
      c('Check that Python is there', 'python3 --version', [['python3', 'The program. `python` alone often does not exist'], ['--version', 'Shows the version']], 'Python 3.12.3', S),
      c('Run one line', "python3 -c 'print(25 * 3)'", [['-c', 'Runs the text as a program'], ['print( )', 'Shows a value']], '75'),
      c('Text and values together', "python3 -c 'tea = \"masala\"; print(f\"{tea} has {len(tea)} letters\")'", [['tea = "masala"', 'Makes a variable'], ['f"..."', 'Replaces the parts in braces'], ['len(tea)', 'Counts the letters']], 'masala has 6 letters'),
      c('Write a small program', make('stock.py', F.S4_STOCK), [['stock = {...}', 'A dictionary: the name of the tea and the number of cups'], ['def status(cups):', 'A function. `return` gives a value back'], ['for tea, cups in stock.items():', 'Goes through all pairs'], ['[tea for ... if ...]', 'Makes a new list with only some of the teas']], QUIET),
      c('Run it', 'python3 stock.py', [['stock.py', 'The file. Python files end in `.py`']], 'masala   40  ok\nginger    3  low\nlemon     0  sold out\ngreen    12  ok\nOrder now: ginger, lemon'),
      c('Meet a traceback', "python3 -c 'print(\"Cups: \" + 5)'", [['"Cups: " + 5', 'Text plus number does not work'], ['TypeError', 'The last line says what is wrong. Start reading there']], 'Traceback (most recent call last):\n  File "<string>", line 1, in <module>\nTypeError: can only concatenate str (not "int") to str')
    ],
    errors: [
      ['"IndentationError"', 'The spaces at the start of a line are wrong, or tabs and spaces are mixed.', 'Use four spaces for each step, and never the Tab sign.'],
      ['"SyntaxError: expected \':\'"', 'The colon is missing after `if`, `for` or `def`.', 'Add `:` at the end of the line.'],
      ['"NameError: name \'stok\' is not defined"', 'A typing mistake, or the variable is made later in the file.', 'Compare the names letter by letter.'],
      ['"KeyError: \'rose\'"', 'The dictionary has no such name.', 'Use `stock.get("rose", 0)`, or test with `if "rose" in stock:`.'],
      ['"python: command not found"', 'On Ubuntu the command is `python3`.', 'Write `python3`.']
    ],
    task: { intro: 'Let Python watch the tea stock.', steps: ['Create `stock.py` and run it.', 'Add `rose` with 5 cups. Run it again. You did not change the loop. Why does it still work?', 'Change `LIMIT` to 15. What happens to green tea?', 'Write a function `price_for(tea, cups)` with a dictionary of prices. Print the price for three cups of masala.', 'Cause two errors on purpose: remove a colon, and use a name that does not exist. Read each traceback from the bottom.'], files: [['stock.py', F.S4_STOCK]], check: ['I can explain the difference between a list and a dictionary', 'I read a traceback from the bottom', 'I know when I would use Bash and when Python'] },
    fix: { scene: 'This program should warn about ginger tea:', code: 'cups = 3\nif cups < 10\n    print("Order ginger")\n\n  File "low.py", line 2\n    if cups < 10\n                ^\nSyntaxError: expected \':\'', ask: 'Write line 2 correctly.', accept: [/^if\s+\(?\s*cups\s*<\s*10\s*\)?\s*:$/], hint: 'Python tells you which sign it expected, and the arrow shows where.', answer: '`if cups < 10:`', why: 'In Python, each line that starts a block ends with a colon. The lines of the block follow with an indent.' },
    quiz: [
      q('What is `teas[0]` in the list `teas = ["masala", "ginger"]`?', ['`masala`', '`ginger`', 'An error', '0'], 'Python counts from 0.'),
      q('How does Python know which lines belong to an `if`?', ['By the indent', 'By the word `fi`', 'By brackets', 'By an empty line'], 'The block ends where the indent ends.'),
      q('What does `stock.get("rose", 0)` give when there is no rose?', ['0', 'A `KeyError`', 'The word rose', 'The first value'], 'The second value is the default.'),
      q('Where do you start to read a traceback?', ['At the last line', 'At the first line', 'In the middle', 'In the log file'], 'The last line has the kind of error and the reason. The line above it shows the place.')
    ],
    interview: [['When do you use Bash and when Python?', 'Bash for short scripts that mostly start other commands. Python when I need data structures, JSON, HTTP, tests or more than some dozens of lines.'], ['What is the difference between a list and a dictionary?', 'A list keeps values in an order, and I use a position. A dictionary keeps pairs, and I use a key.'], ['How do you read a Python traceback?', 'From the bottom. The last line is the type of the error and the message. Above it are the places in the code, and the last place is where it happened.']],
    docs: [py('tutorial/introduction.html', 'A first look at Python'), py('tutorial/controlflow.html', 'if, for and functions'), py('tutorial/datastructures.html', 'Lists and dictionaries'), doc('Style guide for Python code', 'https://peps.python.org/pep-0008/', 'Python')],
    videos: [vid('BwlA7rVszDU', 'Python for beginners in 2 hours | Complete Tutorial', 'Patrick Collins', 'en'), vid('uDuATiOvQ2k', 'List,Dictionary ,Set ,Map, lambda function in python in Hindi', 'Zubair Khan', 'hi')],
    cards: [['`=` or `==`: which one compares in Python?', '`==`'], ['Which position has the first value of a list?', '0'], ['How do you put a value into a text?', '`f"{tea} costs {price}"`'], ['Text `"5"` to a number?', '`int("5")`']]
  },
  {
    id: '4-5', stage: 4, minutes: 60, title: 'Files, CSV, JSON and errors',
    goal: 'Read a table, calculate with it, write JSON, and keep going when one line is broken.',
    why: ['Priya asks every evening: how many cups did we sell? The answer is in `orders.csv`, and she counts by hand.', 'DevOps tools talk to each other with JSON. If you can read and write it, you can connect almost anything.'],
    terms: [['CSV', 'A table as plain text. Commas separate the values, and the first line often has the names.'], ['JSON', 'A text format for data. It looks almost like Python lists and dictionaries.'], ['Module', 'A file with ready functions. You get it with `import`.'], ['Exception', 'An error that stops the program, if nobody catches it.'], ['Standard library', 'The modules that come with Python. You install nothing.']],
    explain: [
      ['Open a file with `with`', '`with open("menu.txt") as file:` opens the file and closes it at the end of the block, also after an error. `"w"` as the second value means write. It **replaces** the old content. `"a"` adds to the end.'],
      ['Everything in a CSV file is text', ['`csv.DictReader` gives you one dictionary for each line. The names come from the first line.', '`row["qty"]` is the text `"2"`, not the number 2. Use `int(row["qty"])`.', 'Do not cut lines at the comma yourself. A value can have a comma inside, such as `"Rao, Asha"`.']],
      ['JSON and Python', ['`json.load(file)` reads JSON from a file, and `json.dump(data, file)` writes it.', '`json.loads(text)` and `json.dumps(data)` do the same with a text. Think of the `s` as "string".', 'JSON writes `true`, `false` and `null`. Python writes `True`, `False` and `None`.', 'JSON needs double quotes, and no comma after the last value.']],
      ['Catch errors that you expect', ['`try:` has the line that can fail.', '`except ValueError as error:` says what to do then.', 'Name the kind of error. A bare `except:` also hides your own mistakes.', 'If you cannot repair the problem, stop with `sys.exit("message")`. That prints to standard error and gives exit code 1.']],
      ['The strange last block', '`if __name__ == "__main__":` runs only when you start the file yourself. When another file imports it, only the functions are loaded. You need this in lesson 7 for tests.']
    ],
    analogy: '`try` and `except` are like a **tray with a rim**. If one cup falls over, the tea stays on the tray, and you still serve the others. But you tell the kitchen which cup it was.',
    diagram: { title: 'From the table to the report', type: 'flow', items: [['orders.csv', 'Text in rows'], ['DictReader', 'One dictionary for each row'], ['int( )', 'Text becomes numbers'], ['Add up', 'Cups and rupees'], ['report.json', 'Ready for other tools']] },
    commandIntro: 'Run these in `~/shop`. `orders.csv` has six orders.',
    commands: [
      c('Look at the table', 'head -n 3 orders.csv', [['head -n 3', 'The first three lines']], 'id,customer,item,qty,price\n1,Asha,masala,2,25\n2,Ravi,ginger,1,20'),
      c('Write the report program', make('report.py', F.S4_REPORT), [['import csv', 'Gets a module from the standard library'], ['enumerate(..., start=2)', 'Counts the lines. The first line has the names, so the orders start at 2'], ['try / except', 'A broken line is reported and skipped'], ['cups.get(item, 0) + qty', 'The number so far, or 0, plus this order'], ['json.dump(..., indent=2)', 'Writes JSON that people can read']], QUIET),
      c('Run it', 'python3 report.py', [['report.py', 'Reads `orders.csv` when you give no name']], '6 orders, 230 rupees'),
      c('Look at the JSON', 'cat report.json', [['report.json', 'The new file']], '{\n  "orders": 6,\n  "total": 230,\n  "cups": {\n    "masala": 6,\n    "ginger": 1,\n    "lemon": 2,\n    "green": 1\n  }\n}'),
      c('Add a broken order and run it again', 'echo "7,John,ginger,two,20" >> orders.csv && python3 report.py', [['two', 'A word where a number should be'], ['Line 8 skipped', 'The program tells you where the problem is, and goes on']], "Line 8 skipped: invalid literal for int() with base 10: 'two'\n6 orders, 230 rupees"),
      c('Give it a file that does not exist', 'python3 report.py nothing.csv; echo "exit code $?"', [['OSError', 'The family of errors for files and networks'], ['exit code 1', 'It comes from `sys.exit("...")`']], "Cannot read the orders: [Errno 2] No such file or directory: 'nothing.csv'\nexit code 1"),
      c('Check a JSON file', "echo '{\"tea\": \"masala\",}' | python3 -m json.tool", [['-m json.tool', 'A small tool in Python that tests JSON and prints it nicely'], ['the last comma', 'JSON does not allow it']], 'Expecting property name enclosed in double quotes: line 1 column 18 (char 17)', { sample: true, note: 'Newer versions of Python say "Illegal trailing comma before end of object".' })
    ],
    errors: [
      ['"ValueError: invalid literal for int()"', 'The text is not a whole number, for example `two` or `2.5`.', 'Catch the error, or use `float()` for numbers with a point.'],
      ['"json.decoder.JSONDecodeError"', 'The file is not correct JSON. Often there are single quotes, or one comma too many.', 'The message names the line and the column. Test with `python3 -m json.tool file`.'],
      ['The file is empty after your program ran', '`open(name, "w")` empties the file at once.', 'Read first, close, then write. For important files write a new file and rename it.'],
      ['"KeyError: \'qty\'"', 'The first line of the CSV has other names.', 'Print `row` once and compare the names.'],
      ['Strange signs instead of letters', 'The file uses another text encoding.', 'Write `open(name, encoding="utf-8")`.']
    ],
    task: { intro: 'Answer the question of Priya with a program.', steps: ['Create `report.py` and run it.', 'Check the total by hand once: quantity times price for each order.', 'Add a broken line to a **copy** of the file, and run the program with that copy as argument.', 'Add the average for each order to the JSON. What must happen when there are no orders? Think of a division by zero.', 'Add one more function that finds the customer with the most cups.', 'Commit `report.py`. Do not commit `orders.csv` or `report.json`.'], files: [['report.py', F.S4_REPORT]], check: ['The total is the same as my calculation by hand', 'One broken line does not stop the program, and I see which line it was', 'I can explain `load`, `loads`, `dump` and `dumps`'] },
    fix: { scene: 'The program should multiply. The result is strange:', code: 'for row in csv.DictReader(file):\n    print(row["qty"] * 3)\n\n222\n111', ask: 'The quantity of the first order is 2, so the first line should be 6. Write the `print` line correctly.', accept: [/^print\(\s*int\(\s*row\[(["'])qty\1\]\s*\)\s*\*\s*3\s*\)$/, /^print\(\s*3\s*\*\s*int\(\s*row\[(["'])qty\1\]\s*\)\s*\)$/], hint: 'Three times the text `"2"` is `"222"`. What must happen to the text first?', answer: '`print(int(row["qty"]) * 3)`', why: 'A CSV file has only text. Python repeats a text when you multiply it. `int()` makes a number out of it.' },
    quiz: [
      q('What type is `row["price"]` from `csv.DictReader`?', ['Text', 'A whole number', 'A list', 'JSON'], 'You change it with `int()` or `float()`.'),
      q('What does `open("report.json", "w")` do with an old file?', ['It empties the file', 'It adds to the end', 'It gives an error', 'It makes a copy'], 'Use `"a"` to add to the end.'),
      q('Which text is correct JSON?', ['`{"tea": "masala"}`', "`{'tea': 'masala'}`", '`{"tea": "masala",}`', '`{tea: masala}`'], 'JSON needs double quotes, also around the names.'),
      q('Why is a bare `except:` a bad idea?', ['It hides mistakes that you did not expect', 'It is slower', 'It works only on Windows', 'It deletes the file'], 'Name the error that you expect, such as `ValueError`.')
    ],
    interview: [['How do you handle errors in a Python script?', 'I catch only the errors that I expect, close to the place where they happen. I log what was wrong. If the script cannot continue, it ends with an exit code that is not 0.'], ['What does `with open(...)` give you?', 'It closes the file at the end of the block in any case, also when there is an exception.'], ['What is JSON, and where did you use it?', 'It is a text format for structured data. In my learning project I turned a CSV file with orders into a JSON report, and I read answers from an API.']],
    docs: [py('tutorial/inputoutput.html', 'Reading and writing files'), py('library/csv.html', 'The csv module'), py('library/json.html', 'The json module'), py('tutorial/errors.html', 'Errors and exceptions'), doc('Working with JSON', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/JSON', 'MDN')],
    videos: [vid('lloYtIGVX8U', 'JSON and CSV Data in Python! 100 Days of Python - Day 22', 'Code with me', 'en'), vid('v5Ux7fmF7HY', 'Python (Hindi) - 25 Python Exception Handling and File Handling: Mastering Errors and Bugs', 'WebChamp', 'hi')],
    cards: [['Which Python command reads JSON from a file?', '`json.load(file)`'], ['What type are all values in a CSV file?', 'Text.'], ['What does `"w"` do in `open(name, "w")`?', 'It writes, and it empties an old file first.'], ['How do you stop a Python program with a message and exit code 1?', '`sys.exit("message")`']]
  },
  {
    id: '4-6', stage: 4, minutes: 55, title: 'Talk to an API and check its health',
    goal: 'Ask a web API for data, read the JSON, and write a program that notices when the service is down.',
    why: ['The shop has a small API now. It tells the page which teas are left. When it stops, the page shows an empty menu, and nobody calls Ravi.', 'GitHub, AWS, Kubernetes and monitoring tools all have APIs. A script can do what you do with the mouse today.'],
    terms: [['API', 'A door for programs. One program asks another one, in a fixed form.'], ['REST', 'A common style for web APIs. You use addresses and the HTTP methods GET, POST, PUT and DELETE.'], ['Endpoint', 'One address of an API, such as `/menu`.'], ['Health check', 'A small question: are you well? Often the address is `/health`.'], ['Timeout', 'The longest time that you wait for an answer.'], ['jq', 'A small program that reads JSON in the terminal.']],
    explain: [
      ['One question, one answer', ['**GET** reads. **POST** creates. **PUT** and **PATCH** change. **DELETE** removes.', 'The answer has a status code and, in most cases, JSON.', '200 is fine, 404 means not found, 401 means that you must log in, 429 means too many questions, and 500 means that the server has a problem.']],
      ['Always set a timeout', '`urlopen(url, timeout=5)`. Without a timeout, your program can wait for many minutes when the network is broken. A health check that hangs tells you nothing.'],
      ['What can go wrong?', ['**HTTPError:** the server answered, but with a code such as 404 or 500.', '**URLError:** there was no answer. The name is wrong, the port is closed, or time is over. It belongs to the family `OSError`.', '**ValueError:** an answer came, but it is not JSON.']],
      ['Try again, but politely', 'A short problem often goes away. Try again two or three times, and wait longer each time: 1, 2, then 4 seconds. Never ask in a fast endless loop.'],
      ['Keys and tokens', ['Many APIs need a token, a kind of password. Never write it into the script.', 'Read it from the environment: `os.environ["API_TOKEN"]`.', 'The public GitHub API answers simple questions without a token, 60 times in an hour.']]
    ],
    analogy: 'An API is the **counter window** of a kitchen. You do not walk in and look into the pots. You ask at the window in a fixed form, and you get a plate or a clear "no". The health check is the small question "Are you open?". The timeout is your patience.',
    diagram: { title: 'health.py asks the API', type: 'flow', items: [['health.py', 'GET /health'], ['API on port 8000', 'Is it there?'], ['Status code', '200, 404 or 500?'], ['JSON', 'status and version'], ['Exit code', '0 is well, 1 is a problem']] },
    commandIntro: 'Run these in `~/shop`. The file `api.py` from the task below must be there. You do not need to understand each line of it. On a real server the API keeps your terminal busy, so open a second terminal for the other commands.',
    commands: [
      c('Install jq', 'sudo apt install -y jq > /dev/null', [['jq', 'Reads JSON in the terminal'], ['> /dev/null', 'Hides the long output']], QUIET, S),
      c('Start the API', 'python3 api.py', [['api.py', 'The shop API. It listens on port 8000, only on this machine']], QUIET, { note: 'On your own server, stop it later with Ctrl+C.' }),
      c('Ask if it is well', 'curl -s http://127.0.0.1:8000/health', [['-s', 'Silent: no progress lines'], ['/health', 'The endpoint for the health check']], '{"status": "ok", "version": "1.4.0"}'),
      c('Take one value out of the JSON', "curl -s http://127.0.0.1:8000/health | jq -r '.status'", [["'.status'", 'The value with this name'], ['-r', 'Raw: without the quotes']], 'ok'),
      c('Find the teas that are almost gone', "curl -s http://127.0.0.1:8000/menu | jq -r '.items[] | select(.stock < 10) | .name'", [['.items[]', 'Each tea in the list'], ['select( )', 'Keeps only some of them'], ['.name', 'Prints the name']], 'ginger\nlemon'),
      c('Write the health check', make('health.py', F.S4_HEALTH), [['urllib.request', 'Opens web addresses. It comes with Python'], ['timeout=5', 'Waits five seconds at most'], ['except ... HTTPError', 'The server answered with an error code. This must stand before `OSError`'], ['sys.exit(1)', 'Says to other programs: there is a problem']], QUIET),
      c('Run it', 'python3 health.py; echo "exit code $?"', [['OK', 'The API answers, and the JSON has the right names']], 'OK: status ok, version 1.4.0\nexit code 0'),
      c('Stop the API and check again', 'pkill -f api.py; python3 health.py; echo "exit code $?"', [['pkill -f api.py', 'Stops the program with this text in its command. In a second terminal, or use Ctrl+C'], ['Connection refused', 'The machine is there, but nothing listens on this port']], 'FAIL: <urlopen error [Errno 111] Connection refused>\nexit code 1')
    ],
    errors: [
      ['"Connection refused"', 'Nothing listens on this port.', 'Is the service running? Look with `sudo ss -tlnp`.'],
      ['"Address already in use"', 'The API runs already, or another program uses port 8000.', 'Find it with `sudo ss -tlnp`, and stop the old one.'],
      ['"HTTP Error 404: Not Found"', 'The address is wrong.', 'Compare the path letter by letter with the documentation.'],
      ['"HTTP Error 403" or 429 from a public API', 'You asked too often, or you need a token.', 'Wait, and ask less often. Read the rules of the API.'],
      ['jq says "Cannot index array with string"', 'The value is a list, and you treat it like a dictionary.', 'Use `.items[]` to go through a list.']
    ],
    task: { intro: 'Watch the shop API.', steps: ['Save `api.py` and start it. Open a second terminal.', 'Ask for `/health`, `/menu` and `/coffee` with `curl -i`. Compare the status codes.', 'Create `health.py`. Run it while the API runs, and after you stopped it.', 'Let the program try three times, with `time.sleep(2)` between the tries, before it says FAIL.', 'Ask a real public API: `curl -s https://api.github.com/repos/python/cpython | jq ".stargazers_count"`. It needs no login and costs nothing.', 'Commit both files.'], files: [['api.py', F.S4_API], ['health.py', F.S4_HEALTH]], check: ['My check gives exit code 0 when the API runs, and 1 when it does not', 'There is a timeout', 'No token or password is in my files'] },
    fix: { scene: 'The network was broken for ten minutes. The health check gave no message at all. It just waited:', code: 'with urllib.request.urlopen(URL) as answer:\n    data = json.load(answer)', ask: 'Write the first line so that it waits 5 seconds at most.', accept: [/^with\s+urllib\.request\.urlopen\(\s*URL\s*,\s*timeout\s*=\s*5(\.0)?\s*\)\s+as\s+answer\s*:$/], hint: '`urlopen` takes a second value with a name.', answer: '`with urllib.request.urlopen(URL, timeout=5) as answer:`', why: 'Without a timeout, the program waits as long as the system allows. That can be minutes. A check must give an answer in time, also when the answer is "I do not know".' },
    quiz: [
      q('Which HTTP method only reads data?', ['GET', 'POST', 'DELETE', 'PUT'], 'A GET request should change nothing.'),
      q('Your check gets status code 500. What does it mean?', ['The server has a problem', 'The address is wrong', 'You must log in', 'Everything is fine'], 'Codes from 500 on are on the side of the server. Codes from 400 on are about your request.'),
      q('Why does a health check need a timeout?', ['Without it, the check can hang and never report', 'It makes the server faster', 'HTTP does not work without it', 'It hides errors'], 'A check that hangs is as bad as no check.'),
      q('What does `jq -r \'.version\'` do?', ['It prints the value with the name version', 'It shows the version of jq', 'It deletes the version', 'It sorts the JSON'], 'The dot means: take this name from the JSON.')
    ],
    interview: [['What is a REST API?', 'It is a web interface for programs. Each thing has an address, the HTTP method says what to do with it, and the answer has a status code and often JSON.'], ['What belongs in a good health check?', 'A timeout, a clear result with an exit code, and a test of something real, not only that the port is open. It should be fast, and it should not show secrets.'], ['How do you handle a service that fails for a short time?', 'I retry a few times with longer waits between the tries, and I set a limit. For requests that change data I first make sure that doing them twice is safe.']],
    docs: [py('library/urllib.request.html', 'urllib.request'), doc('jq tutorial', 'https://jqlang.org/tutorial/', 'jq'), doc('HTTP status codes', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status', 'MDN'), doc('Getting started with the REST API', 'https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api', 'GitHub Docs')],
    videos: [vid('dIQjbs8Co-U', 'HTTP, REST and JSON Explained: Call a Real API with Python', 'data24zone', 'en'), vid('XJ9rWo2WSKM', 'REST API Explained for Beginners | How Applications Communicate', 'What Aakash !?', 'hi')],
    cards: [['Which HTTP method creates something new?', 'POST'], ['HTTPError or URLError: when did the server answer?', 'With HTTPError.'], ['How do you print one value from JSON in the terminal?', "`jq -r '.name'`"], ['Where do you keep an API token?', 'In the environment or a secret store, never in the script.']]
  },
  {
    id: '4-7', stage: 4, minutes: 60, title: 'From a script to a tool',
    goal: 'Give your health checker options, settings and tests, and let it run on its own.',
    why: ['Ravi wants to check two addresses, and Priya wants ten seconds of patience. Nobody should have to change the code for that.', 'A tool has a help text, clear options and tests. Then other people trust it, and they use it.'],
    terms: [['Option', 'A named value for a command, such as `--timeout 3`.'], ['Environment variable', 'A setting that a program gets from the shell that starts it.'], ['Unit test', 'A small program that checks one function.'], ['Package', 'Python code from other people that you can install.'], ['pip', 'The program that installs packages.'], ['Virtual environment', 'A folder with its own packages, for one project only. People say "venv".']],
    explain: [
      ['argparse does the boring work', ['You describe your options once.', 'You get `--help`, checks and error messages for free.', '`nargs="+"` means: one value or more. `type=float` makes a number of the text.']],
      ['Where does a setting belong?', ['**Argument:** it changes from run to run, such as the address.', '**Environment variable:** it changes from machine to machine, such as a name or a token.', '**In the code:** only a sensible default.']],
      ['Test the part that decides', ['`is_healthy()` is small and needs no network. So the test is fast and always gives the same result.', 'A test has three steps: prepare, do, compare.', 'Write a test for each mistake that you repair. Then it does not come back.']],
      ['One venv for each project', ['`python3 -m venv .venv` makes the folder. `source .venv/bin/activate` switches it on.', 'Ubuntu does not let `pip` install into the Python of the system, because that can break system tools. In a venv it is allowed.', 'Write the names of your packages into `requirements.txt`, and put `.venv/` into `.gitignore`.', 'Our tool needs no package at all. That is the easiest thing to install.']],
      ['Cron and exit codes', 'Cron starts your tool every five minutes. It does not know your folder, so use full paths. Write the output into a log, normal messages and errors: `>> health.log 2>&1`.']
    ],
    analogy: 'A script is a **note to yourself**. A tool is a **kettle**: it has a switch, a label and a safety stop. Other people can use it without knowing what is inside. The tests are the check in the factory before it is sold.',
    diagram: { title: 'What makes it a tool', type: 'layers', items: [['Options', '--timeout, --help'], ['Settings', 'SHOP_NAME from the environment'], ['The work', 'fetch() and is_healthy()'], ['Tests', 'unittest checks is_healthy()'], ['Cron', 'Runs it every five minutes']] },
    commandIntro: 'Run these in `~/shop`. The API from lesson 6 is running in another terminal.',
    commands: [
      c('Write the tool', make('healthcheck.py', F.S4_TOOL), [['#!/usr/bin/env python3', 'The shebang for Python'], ['add_argument("urls", nargs="+")', 'One address or more'], ['add_argument("--timeout", ...)', 'An option with a default'], ['os.environ.get("SHOP_NAME", "ChaiCart")', 'A setting from outside, with a default'], ['return 1 if failed else 0', 'Becomes the exit code']], QUIET),
      c('Read the help that you got for free', 'python3 healthcheck.py --help', [['--help', 'argparse builds this text from your description']], 'usage: healthcheck.py [-h] [--timeout TIMEOUT] urls [urls ...]\n\nCheck web addresses.\n\npositional arguments:\n  urls               addresses to check\n\noptions:\n  -h, --help         show this help message and exit\n  --timeout TIMEOUT  seconds to wait (default: 5)'),
      c('Forget the address', 'python3 healthcheck.py; echo "exit code $?"', [['exit code 2', 'The usual number for a wrong call']], 'usage: healthcheck.py [-h] [--timeout TIMEOUT] urls [urls ...]\nhealthcheck.py: error: the following arguments are required: urls\nexit code 2'),
      c('Check two addresses', 'python3 healthcheck.py --timeout 3 http://127.0.0.1:8000/health http://127.0.0.1:8000/coffee', [['--timeout 3', 'Waits three seconds at most'], ['/coffee', 'Does not exist, so this one must fail']], '2026-12-27 10:00:00 ChaiCart OK http://127.0.0.1:8000/health 200\n2026-12-27 10:00:00 ChaiCart FAIL http://127.0.0.1:8000/coffee 404', S),
      c('Write the tests', make('test_healthcheck.py', F.S4_TEST), [['from healthcheck import is_healthy', 'Gets one function from your tool. The program itself does not start'], ['def test_...', 'Each function with this start is one test'], ['self.assertTrue( )', 'The test fails if the value is not true']], QUIET),
      c('Run the tests', 'python3 -m unittest -v', [['-m unittest', 'Finds all files that start with `test`'], ['-v', 'One line for each test']], 'test_200_is_healthy (test_healthcheck.HealthTest.test_200_is_healthy) ... ok\ntest_500_is_not_healthy (test_healthcheck.HealthTest.test_500_is_not_healthy) ... ok\ntest_text_is_not_healthy (test_healthcheck.HealthTest.test_text_is_not_healthy) ... ok\n\n----------------------------------------------------------------------\nRan 3 tests in 0.001s\n\nOK', { note: 'The time is a little different on each computer.' }),
      c('Make a virtual environment', 'sudo apt install -y python3-venv > /dev/null && python3 -m venv .venv', [['python3-venv', 'Ubuntu keeps this part in its own package'], ['.venv', 'The usual name of the folder']], QUIET, S),
      c('Let it run every five minutes', '(crontab -l 2>/dev/null; echo "*/5 * * * * python3 $HOME/shop/healthcheck.py http://127.0.0.1:8000/health >> $HOME/health.log 2>&1") | crontab -', [['crontab -l', 'Prints the jobs that you have already, so that you keep them'], ['*/5 * * * *', 'Every five minutes'], ['>> ... 2>&1', 'Adds the output and the errors to the log'], ['crontab -', 'Saves the new list']], QUIET)
    ],
    errors: [
      ['"error: externally-managed-environment"', 'You ran `pip install` outside a venv.', 'Make a venv, switch it on, then install. Do not use `--break-system-packages`.'],
      ['"ModuleNotFoundError: No module named \'healthcheck\'"', 'You run the tests in another folder.', 'Go to the folder with both files. The name in `import` has no `.py`.'],
      ['"Ran 0 tests"', 'The names are wrong.', 'The file must start with `test`, and so must each test function.'],
      ['Cron runs, but the log stays empty', 'The path is wrong, or the service `cron` is not running.', 'Use full paths. Look with `journalctl -u cron -n 20`.'],
      ['The log grows and grows', 'The job adds a line every five minutes, forever.', 'Print only problems, or let `logrotate` cut the file.']
    ],
    task: { intro: 'Finish the tool that the shop will really use.', steps: ['Create `healthcheck.py` and `test_healthcheck.py`. Run the tool and the tests.', 'Break `is_healthy()` on purpose: write `status == 201`. Run the tests. Which ones fail? Repair it.', 'Add an option `--retries` with the default 1. Try again after a failure.', 'Run it with another name: `SHOP_NAME=Test python3 healthcheck.py ...`.', 'Let cron run it, wait ten minutes, and read the log.', 'Write how to use the tool in your README. Commit everything except `.venv`.'], files: [['healthcheck.py', F.S4_TOOL], ['test_healthcheck.py', F.S4_TEST]], check: ['`--help` explains my tool', 'All tests pass, and I saw them fail once', 'The log has a new line every five minutes'] },
    fix: { scene: 'You want to use a package from the internet:', code: '$ pip install requests\nerror: externally-managed-environment\n\n$ python3 -m venv .venv', ask: 'The folder `.venv` is ready now. Which command switches it on in Bash?', accept: [/^(source|\.)\s+(\.\/)?\.venv\/bin\/activate$/], hint: 'The file is called `activate`. It must run in your own shell, not in a new one.', answer: '`source .venv/bin/activate`', why: '`source` runs a file in the shell where you are now, so the change stays. After that, `pip` installs into the folder of the project. `deactivate` switches it off.' },
    quiz: [
      q('What do you get from `argparse` without extra work?', ['A help text and checks of the options', 'A faster program', 'A web page', 'Tests'], 'You describe the options once, and it does the rest.'),
      q('Why does each project get its own venv?', ['Projects can need different versions of a package', 'Python is too slow without it', 'It hides your code', 'Git needs it'], 'And you do not touch the Python of the system.'),
      q('Why is `is_healthy()` easy to test?', ['It needs no network and always gives the same answer', 'It is at the top of the file', 'It has a long name', 'It prints a lot'], 'Keep the part that decides away from the part that talks to the network.'),
      q('What does `2>&1` do at the end of the cron line?', ['It sends errors to the same place as the normal output', 'It runs the job two times', 'It waits two minutes', 'It deletes errors'], '2 is standard error, and 1 is standard output.')
    ],
    interview: [['How do you make a script easy for others to use?', 'It has a `--help` text, clear options with defaults, useful error messages, the right exit codes, a README and some tests.'], ['What is a virtual environment?', 'A folder with its own Python packages for one project. Projects do not disturb each other or the system.'], ['What do you test in a small automation script?', 'I separate decisions from network and files, and test the decisions with unit tests. Then I run the whole script once against a test system, also in a failure case.']],
    docs: [py('howto/argparse.html', 'Argparse tutorial'), py('library/unittest.html', 'The unittest module'), py('tutorial/venv.html', 'Virtual environments and packages'), doc('Store settings in the environment', 'https://12factor.net/config', 'The Twelve-Factor App')],
    videos: [vid('lNihhL1mV9I', 'How to USE PYTHON ARGPARSE (Beginner Guide)', 'Ferds the NetDev', 'en'), vid('A06T79An2A4', 'PYTHON IN HINDI- Virtual Environment in python in less than 10 minutes.', 'TrainWithShubham', 'hi')],
    cards: [['Which module reads options such as `--timeout`?', '`argparse`'], ['How do you make a virtual environment?', '`python3 -m venv .venv`'], ['How do you run all tests in a folder?', '`python3 -m unittest`'], ['How do you read an environment variable in Python?', '`os.environ.get("NAME", "default")`']]
  });
})();
