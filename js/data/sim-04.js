/* Goals for the simulated terminal in Stage 4, and DQ.labs: the state in which each lesson's own commands start.
   ok(sim, r): r has line, out, err and code of the last command. "way" is one correct solution, used by tests.html.
   Many goals run the learner's own script on a copy of the machine, so any correct solution counts. */
(function () {
  const F = DQ.stageFiles, shop = '/home/vagrant/shop';
  const g = (what, tip, ok, way) => ({ do: what, tip, ok, way });
  const all = (s, list) => list.forEach(x => s.run(x));
  const mine = (s, name, text, mode) => s.put(shop + '/' + name, s.F(mode || 0o644, 'vagrant', 'vagrant', text));
  const file = (s, p) => { const n = s.get(p[0] === '/' ? p : shop + '/' + p); return (n && !n.d && n.t) || ''; };
  const write = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text + '\nEOF';
  const lab = (...parts) => s => { s.run('cd ~/shop'); parts.forEach(f => f(s)); s.s.history = []; s.s.code = 0; };

  // Copies the learner's files to a fresh machine and runs one line there. The learner's own machine does not change.
  let busy = false;
  function probe(s, line, before) {
    if (busy) return { out: '', err: '', code: -1 };
    busy = true;
    try {
      const t = DQ.makeSim(), here = s.get(shop); t.run('cd ~/shop'); if (here && here.d) t.put(shop, JSON.parse(JSON.stringify(here)));
      t.s.pkgs = Object.assign({}, s.s.pkgs); if (before) before(t); return Object.assign(t.run(line), { t });
    } finally { busy = false; }
  }
  const api = s => { const p = s.spawn('vagrant', 'python3 api.py', { unit: 'your-api' }); s.s.units['your-api'] = { desc: 'started by hand', active: 'active', enabled: false, pid: p.pid, file: '(none)', api: 8000 }; };
  const files = s => { mine(s, 'api.py', F.S4_API); };
  const jq = s => { all(s, ['sudo apt update', 'sudo apt install -y jq']); };

  DQ.labs = Object.assign(DQ.labs || {}, {
    '4-1': lab(), '4-2': lab(), '4-3': lab(s => s.run('sudo apt update')), '4-4': lab(), '4-5': lab(),
    '4-6': lab(files, s => s.run('sudo apt update')), '4-7': lab(files, s => s.run('sudo apt update'), api)
  });

  const SAFE = F.S4_PRICE.replace('cups="$2"\n', 'cups="$2"\nif [ "$#" -ne 2 ]; then\n  echo "Usage: ./price.sh TEA CUPS" >&2\n  exit 2\nfi\n').replace("-f2)\n", '-f2)\nif [ -z "$price" ]; then\n  echo "No such tea: $tea" >&2\n  exit 1\nfi\n');
  const LOUD = SAFE.replace(/if \[ "\$#"[\s\S]*?\nfi\n/, ''), FIRST = LOUD.replace(' >&2', '');
  const BROKEN = F.S4_BACKUP.replace('set -euo pipefail\n', '');
  const LOW = 'cups = {"masala": 40, "ginger": 3, "lemon": 0}\n\nfor tea, count in cups.items()\n    if count < 10:\n        print("Order " + tea + ": only " + count + " left")\n';

  Object.assign(DQ.missions, {
    '4-1': { intro: 'Write your first scripts. `nano name` opens a small editor. You are in `~/shop`.', setup: DQ.labs['4-1'], goals: [
      g('Put your name into the variable `name`, and print `Hello` with it. Use the variable.', '`name="Asha"`, then `echo "Hello $name"`', (s, r) => /\$\{?name/.test(r.line) && !!s.s.vars.name && r.out.includes('Hello ' + s.s.vars.name), 'name="Asha"; echo "Hello $name"'),
      g('Write a script `hello.sh`. It prints `Good morning` and then the first argument.', '`nano hello.sh`. Two lines are enough: `#!/bin/bash` and `echo "Good morning $1"`', s => /^#!.*bash/.test(file(s, 'hello.sh')) && /Good morning Priya/.test(probe(s, 'bash hello.sh Priya').out), write('hello.sh', '#!/bin/bash\necho "Good morning $1"')),
      g('Allow it to run, and start it with `./`.', '`chmod +x hello.sh`, then `./hello.sh Priya`', (s, r) => /\.\/hello\.sh/.test(r.line) && r.code === 0 && /Good morning \S/.test(r.out), 'chmod +x hello.sh && ./hello.sh Priya'),
      g('Print the number of teas inside a sentence, with `$( )`.', '`echo "We sell $(wc -l < menu.txt) teas"`', (s, r) => /\$\(/.test(r.line) && /[A-Za-z].*\b4\b/.test(r.out), 'echo "We sell $(wc -l < menu.txt) teas"'),
      g('Write `bill.sh`. It gets two numbers, the price and the cups, and prints the total. `./bill.sh 25 3` prints `75`.', 'Calculate with `$(( ))`: `echo $(($1 * $2))`. Then `chmod +x bill.sh`', s => { const a = probe(s, './bill.sh 25 3'), b = a.code === 0 && probe(s, './bill.sh 15 2'); return /\b75\b/.test(a.out) && /\b30\b/.test(b.out || ''); }, write('bill.sh', '#!/bin/bash\necho $(($1 * $2))') + '\nchmod +x bill.sh'),
      g('Watch each step of `bill.sh` with `bash -x`.', '`bash -x bill.sh 25 3`', (s, r) => /bash -x/.test(r.line) && /^\+/m.test(r.err) && /75/.test(r.out), 'bash -x bill.sh 25 3')] },
    '4-2': { intro: '`price.sh` from lesson 1 is ready, but it prints nonsense for a tea that does not exist. Teach it to say no.', setup: lab(s => mine(s, 'price.sh', F.S4_PRICE, 0o755)), goals: [
      g('Order a tea that does not exist. Look at the output and at `$?`.', '`./price.sh coffee 2; echo $?`', (s, r) => /price\.sh\s+(?!masala|ginger|lemon|green)\w/.test(r.line) && /echo.*\$\?/.test(r.line) && /0\s*$/.test(r.out), './price.sh coffee 2; echo $?'),
      g('Change `price.sh`: if `price` is empty, print a message and end with exit code 1.', '`nano price.sh`. After the line with `grep`: `if [ -z "$price" ]; then`, an `echo`, `exit 1`, `fi`', s => { const a = probe(s, './price.sh coffee 2'), b = probe(s, './price.sh masala 3'); return a.code === 1 && b.code === 0 && /75/.test(b.out); }, write('price.sh', FIRST.trimEnd())),
      g('The message must go to standard error.', 'Add `>&2` at the end of the `echo` line', s => { const a = probe(s, './price.sh coffee 2'); return a.code === 1 && !!a.err.trim() && !/line \d+:/.test(a.err) && !a.out.trim(); }, write('price.sh', LOUD.trimEnd())),
      g('With the wrong number of arguments, the script ends with exit code 2.', 'Near the top: `if [ "$#" -ne 2 ]; then`, a message, `exit 2`, `fi`', s => probe(s, './price.sh').code === 2 && probe(s, './price.sh masala 1').code === 0, write('price.sh', SAFE.trimEnd())),
      g('Print each tea in `menu.txt` with a `while read` loop.', '`while read -r tea price; do echo "$tea: $price"; done < menu.txt`', (s, r) => /while\b[\s\S]*\bread\b/.test(r.line) && /masala/.test(r.out) && /green/.test(r.out), 'while read -r tea price; do echo "$tea: $price"; done < menu.txt'),
      g('With one `for` loop, make the three empty files `day1.txt`, `day2.txt` and `day3.txt`.', '`for n in 1 2 3; do touch "day$n.txt"; done`', (s, r) => /\bfor\b/.test(r.line) && [1, 2, 3].every(n => !!s.get(shop + '/day' + n + '.txt')), 'for n in 1 2 3; do touch "day$n.txt"; done')] },
    '4-3': { intro: 'The file `backup.sh` is almost the one from this lesson, but someone removed the line with strict mode.', setup: lab(s => { mine(s, 'backup.sh', BROKEN, 0o755); s.run('sudo apt update'); }), goals: [
      g('Add `set -euo pipefail` directly under the comment at the top.', '`nano backup.sh`, or `sed -i \'2a set -euo pipefail\' backup.sh`', s => /^set -\w*e\w*u?\w*o pipefail/m.test(file(s, 'backup.sh').split('\n').slice(0, 5).join('\n')) && probe(s, './backup.sh').code === 0, write('backup.sh', F.S4_BACKUP.trimEnd())),
      g('Read the script without running it, to find mistakes in its form.', '`bash -n backup.sh`', (s, r) => /bash -n/.test(r.line) && r.code === 0 && !!file(s, 'backup.sh'), 'bash -n backup.sh'),
      g('Run the backup. Then list the files in `~/backup`.', '`./backup.sh`, then `ls ~/backup`', (s, r) => /^ls|;\s*ls|&&\s*ls/.test(r.line) && /shop-[\d-]+\.tar\.gz/.test(r.out), './backup.sh && ls ~/backup'),
      g('Restore it: unpack the newest backup into `/tmp/restore`.', '`mkdir /tmp/restore`, then `tar -xzf ~/backup/shop-*.tar.gz -C /tmp/restore`', s => /masala/.test(file(s, '/tmp/restore/menu.txt')), 'mkdir /tmp/restore && tar -xzf ~/backup/shop-*.tar.gz -C /tmp/restore'),
      g('Test a bad day: give the script a folder that does not exist, and print the exit code.', '`./backup.sh /nowhere; echo $?`', (s, r) => /backup\.sh\s+\S+.*echo.*\$\?/.test(r.line) && /FAILED/.test(r.err + r.out) && /1\s*$/.test(r.out), './backup.sh /nowhere; echo $?'),
      g('Install ShellCheck and check your script. There should be no message.', '`sudo apt install -y shellcheck`, then `shellcheck backup.sh`', (s, r) => /shellcheck\s+(\.\/)?backup\.sh/.test(r.line) && r.code === 0 && !!s.s.pkgs.shellcheck, 'sudo apt install -y shellcheck && shellcheck backup.sh')] },
    '4-4': { intro: 'The program `low.py` should say which tea to order. It has two mistakes.', setup: lab(s => mine(s, 'low.py', LOW)), goals: [
      g('Let Python calculate the price of 7 cups for 25 rupees.', "`python3 -c 'print(7 * 25)'`", (s, r) => /python3/.test(r.line) && /\b175\b/.test(r.out), "python3 -c 'print(7 * 25)'"),
      g('Run `low.py`, and read the last line of the message.', '`python3 low.py`', (s, r) => /python3 (\.\/)?low\.py/.test(r.line) && /SyntaxError/.test(r.err), 'python3 low.py'),
      g('Repair the first mistake. Run it again. Another message appears.', 'The `for` line needs a colon at the end. Use `nano low.py`', (s, r) => /low\.py/.test(r.line) && /TypeError/.test(r.err), "sed -i 's/items()$/items():/' low.py && python3 low.py"),
      g('Repair the second mistake, so that it prints the teas to order.', 'Text and number do not fit together. Use `str(count)`, or an f-string: `print(f"Order {tea}: only {count} left")`', s => { const a = probe(s, 'python3 low.py'); return a.code === 0 && /ginger/.test(a.out) && /3/.test(a.out) && /lemon/.test(a.out) && !/masala/.test(a.out); }, 'sed -i \'s/print(.*/print(f"Order {tea}: only {count} left")/\' low.py'),
      g('Write `price.py` with a function `price_for(cups)`. One cup costs 25. The program prints the price for 4 cups.', '`def price_for(cups):`, then `return cups * 25`, then `print(price_for(4))`', s => { const t = file(s, 'price.py'); return /def price_for\(/.test(t) && /\b100\b/.test(probe(s, 'python3 price.py').out) && /\b50\b/.test(probe(s, 'python3 -c "from price import price_for; print(price_for(2))"').out); }, write('price.py', 'def price_for(cups):\n    return cups * 25\n\n\nprint(price_for(4))'))] },
    '4-5': { intro: 'Count the sold cups. `orders.csv` is in `~/shop`.', setup: DQ.labs['4-5'], goals: [
      g('Write `cups.py`. It reads `orders.csv` with `csv.DictReader` and prints the number of all cups.', 'Start with `total = 0`, and add `int(row["qty"])` in the loop. There are 10 cups', s => /DictReader/.test(file(s, 'cups.py')) && /\b10\b/.test(probe(s, 'python3 cups.py').out), write('cups.py', 'import csv\n\ntotal = 0\nwith open("orders.csv", newline="") as file:\n    for row in csv.DictReader(file):\n        total += int(row["qty"])\nprint(total)')),
      g('Add a broken order at the end: `7,John,ginger,two,20`. Run your program again.', '`echo "7,John,ginger,two,20" >> orders.csv`, then `python3 cups.py`', (s, r) => /,two,/.test(file(s, 'orders.csv')) && /cups\.py/.test(r.line) && /ValueError/.test(r.err), 'echo "7,John,ginger,two,20" >> orders.csv; python3 cups.py'),
      g('Catch the error, so that the program skips this line and still prints 10.', 'Put the line with `int()` into `try:`, and write `except ValueError:` below', s => { const a = probe(s, 'python3 cups.py'); return /,two,/.test(file(s, 'orders.csv')) && /except\s+\(?.*ValueError/.test(file(s, 'cups.py')) && a.code === 0 && /\b10\b/.test(a.out); }, write('cups.py', 'import csv\nimport json\nimport sys\n\ntotal = 0\nwith open("orders.csv", newline="") as file:\n    for row in csv.DictReader(file):\n        try:\n            total += int(row["qty"])\n        except ValueError as error:\n            print("Skipped:", error, file=sys.stderr)\nprint(total)\nwith open("cups.json", "w") as file:\n    json.dump({"cups": total}, file)')),
      g('Let the program also write `cups.json` with the number, such as `{"cups": 10}`. Run it.', '`import json`, then `with open("cups.json", "w") as file:` and `json.dump({"cups": total}, file)`', s => { try { return JSON.parse(file(s, 'cups.json')).cups === 10; } catch (e) { return false; } }, 'python3 cups.py'),
      g('Check the new file with the JSON tool of Python.', '`python3 -m json.tool cups.json`', (s, r) => /json\.tool/.test(r.line) && r.code === 0 && /"cups": 10/.test(r.out), 'python3 -m json.tool cups.json')] },
    '4-6': { intro: 'The shop API is in the file `api.py`. It is not running yet.', setup: DQ.labs['4-6'], goals: [
      g('Start the API and ask for `/health`.', '`python3 api.py`, then `curl http://127.0.0.1:8000/health`', (s, r) => /curl/.test(r.line) && /"status": "ok"/.test(r.out), 'python3 api.py; curl -s http://127.0.0.1:8000/health'),
      g('Ask for `/coffee`, and show the status code.', '`curl -i http://127.0.0.1:8000/coffee`', (s, r) => /coffee/.test(r.line) && /\b404\b/.test(r.out + r.err), 'curl -i http://127.0.0.1:8000/coffee'),
      g('Install `jq`, and print only the names of all teas from `/menu`.', "`sudo apt install -y jq`, then `curl -s http://127.0.0.1:8000/menu | jq -r '.items[].name'`", (s, r) => /jq/.test(r.line) && r.out.trim().split('\n').slice(-4).join() === 'masala,ginger,lemon,green', "sudo apt install -y jq > /dev/null; curl -s http://127.0.0.1:8000/menu | jq -r '.items[].name'"),
      g('Write `health.py`. It asks `/health` with a timeout, and prints `OK`.', 'Copy the program from this lesson with `nano health.py`, or write a shorter one', s => /timeout/.test(file(s, 'health.py')) && /OK/.test(probe(s, 'python3 health.py', api).out), write('health.py', F.S4_HEALTH.trimEnd())),
      g('Stop the API.', '`pkill -f api.py`', s => !!file(s, 'health.py') && !(s.s.units['your-api'] && s.s.units['your-api'].active === 'active'), 'pkill -f api.py'),
      g('Run `health.py` again. It must print `FAIL`, not a traceback, and give exit code 1.', 'Catch `OSError`, print `FAIL`, then `sys.exit(1)`', (s, r) => /health\.py/.test(r.line) && /FAIL/.test(r.out + r.err) && !/Traceback/.test(r.err) && probe(s, 'python3 health.py').code === 1, 'python3 health.py')] },
    '4-7': { intro: 'The tool `healthcheck.py` and the API are ready. The API is running.', setup: lab(files, s => { mine(s, 'healthcheck.py', F.S4_TOOL); s.run('sudo apt update'); }, api), goals: [
      g('Show the help text of the tool.', '`python3 healthcheck.py --help`', (s, r) => /healthcheck\.py/.test(r.line) && /^usage:[\s\S]*options:/m.test(r.out), 'python3 healthcheck.py --help'),
      g('Check `http://127.0.0.1:8000/health` with a timeout of 2 seconds.', '`python3 healthcheck.py --timeout 2 http://127.0.0.1:8000/health`', (s, r) => /--timeout[ =]2\b/.test(r.line) && r.code === 0 && / OK /.test(r.out), 'python3 healthcheck.py --timeout 2 http://127.0.0.1:8000/health'),
      g('Run it once with another shop name, without changing the file.', '`SHOP_NAME=Test python3 healthcheck.py http://127.0.0.1:8000/health`', (s, r) => /SHOP_NAME=/.test(r.line) && / OK /.test(r.out) && !/ChaiCart/.test(r.out), 'SHOP_NAME=Test python3 healthcheck.py http://127.0.0.1:8000/health'),
      g('Write `test_healthcheck.py` with at least two tests for `is_healthy()`, and run them.', 'Copy the file from this lesson with `nano`, then `python3 -m unittest -v`', (s, r) => { const m = r.err.match(/Ran (\d+) tests?/); return /unittest|test_healthcheck/.test(r.line) && !!m && +m[1] >= 2 && /^OK$/m.test(r.err); }, write('test_healthcheck.py', F.S4_TEST.trimEnd()) + '\npython3 -m unittest -v'),
      g('Make a virtual environment `.venv`, and switch it on.', '`sudo apt install -y python3-venv`, `python3 -m venv .venv`, then `source .venv/bin/activate`', s => /\.venv$/.test(s.s.vars.VIRTUAL_ENV || ''), 'sudo apt install -y python3-venv; python3 -m venv .venv; source .venv/bin/activate'),
      g('Let cron run the tool every five minutes, with full paths.', '`crontab -e`, or the last command of this lesson. The line starts with `*/5 * * * *`', s => /^\*\/5 \* \* \* \* .*(\/home\/vagrant|\$HOME|~)\/shop\/healthcheck\.py.*http/m.test(s.s.crontab || ''), 'echo "*/5 * * * * python3 /home/vagrant/shop/healthcheck.py http://127.0.0.1:8000/health >> /home/vagrant/health.log 2>&1" | crontab -')] }
  });
})();
