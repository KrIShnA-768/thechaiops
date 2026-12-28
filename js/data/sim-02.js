/* Goals for the simulated terminal in Stage 2, and DQ.labs: the state in which each lesson's own commands start.
   ok(sim, r): r has line, out, err and code of the last command. "way" is one correct solution, used by tests.html. */
(function () {
  const F = DQ.stageFiles, shop = '/home/vagrant/shop/', U = DQ.practice.unit;
  const g = (what, tip, ok, way) => ({ do: what, tip, ok, way });
  const used = (r, re) => re.test(r.line) && r.code === 0;
  const all = (s, list) => list.forEach(x => s.run(x));
  const mine = (s, name, text) => s.put(shop + name, s.F(0o644, 'vagrant', 'vagrant', text));
  const file = (s, p) => (s.get(p) || {}).t || '';

  /* building blocks for the starting states */
  const app = s => { s.put('/etc/systemd/system/chaicart.service', s.F(0o644, 'root', 'root', U)); s.start('chaicart'); };
  const named = s => s.run('echo "127.0.0.1 chaicart.test" | sudo tee -a /etc/hosts');
  const fresh = s => s.run('sudo apt update');
  const page = s => all(s, ['sudo mkdir -p /var/www/chaicart', 'sudo cp site/index.html /var/www/chaicart/']);
  const site = (s, text) => { all(s, ['sudo apt install -y nginx']); s.put('/etc/nginx/sites-available/chaicart', s.F(0o644, 'root', 'root', text)); all(s, ['sudo ln -s /etc/nginx/sites-available/chaicart /etc/nginx/sites-enabled/', 'sudo systemctl restart nginx']); };
  const copies = s => { ['8001', '8002'].forEach(p => { s.run('mkdir app-' + p); mine(s, 'app-' + p + '/index.html', 'Answer from ' + p + '\n'); }); s.put('/etc/systemd/system/chaicart@.service', s.F(0o644, 'root', 'root', F.APP)); };
  const pg = s => all(s, ['sudo apt install -y postgresql', 'sudo -u postgres createuser --createdb vagrant']);
  const db = s => { pg(s); mine(s, 'shop.sql', F.SQL); all(s, ['createdb shop', 'psql shop -f shop.sql']); };
  const keys = s => all(s, ['ssh-keygen -t ed25519', 'ssh-copy-id vagrant@backup']);
  const lab = (...parts) => s => { s.run('cd ~/shop'); parts.forEach(f => f(s)); s.s.history = []; s.s.code = 0; };

  DQ.labs = {
    '2-1': lab(fresh), '2-2': lab(app), '2-3': lab(app), '2-4': lab(app, named), '2-5': lab(app),
    '2-6': lab(fresh, named, s => mine(s, 'chaicart.nginx', F.SITE)),
    '2-7': lab(fresh, named, page, s => site(s, F.SITE), s => { mine(s, 'chaicart@.service', F.APP); mine(s, 'chaicart-proxy.nginx', F.PROXY); }),
    '2-8': lab(fresh, named, page, s => site(s, F.SITE), s => mine(s, 'chaicart-https.nginx', F.HTTPS)),
    '2-9': lab(fresh, named, page, s => site(s, F.SITE), s => mine(s, 'chaicart.conf', F.APACHE)),
    '2-10': lab(fresh, s => mine(s, 'shop.sql', F.SQL)), '2-11': lab(fresh, db), '2-12': lab(fresh)
  };

  const code = (s, url, o) => s.fetch(url, o).status;
  const rows = (s, d, q) => s.sql(d, q);
  const count = (s, d, q) => +((rows(s, d, q).match(/^\s*(\d+)\s*$/m) || [])[1] || -1);

  Object.assign(DQ.missions, {
    '2-1': { intro: 'Look around the network of the practice server. There is a second machine called `backup` at `192.168.56.20`.', setup: DQ.labs['2-1'], goals: [
      g('Show the addresses of this server, one line each.', '`ip -br a`', (s, r) => used(r, /^ip\s/) && /192\.168\.56\.10\/24/.test(r.out), 'ip -br a'),
      g('Find the default gateway.', '`ip route`. Look at the line that starts with `default`.', (s, r) => used(r, /^ip\s+r/) && /default via/.test(r.out), 'ip route'),
      g('Check if `backup` answers. Send two messages.', '`ping -c 2 backup`', (s, r) => /^ping/.test(r.line) && /192\.168\.56\.20/.test(r.out) && r.code === 0, 'ping -c 2 backup'),
      g('Ping `192.168.56.77`, where no machine exists. Read the answer.', '`ping -c 2 192.168.56.77`', (s, r) => /^ping/.test(r.line) && /Unreachable/.test(r.out), 'ping -c 2 192.168.56.77'),
      g('Install `ipcalc`.', '`sudo apt install -y ipcalc`', s => !!s.s.pkgs.ipcalc, 'sudo apt install -y ipcalc'),
      g('Find a subnet size with exactly 30 places for devices.', 'Try `ipcalc -b 192.168.56.0/25`, then larger numbers after the slash.', (s, r) => used(r, /^ipcalc/) && /Hosts\/Net: 30\b/.test(r.out), 'ipcalc -b 192.168.56.0/27')] },
    '2-2': { intro: 'The shop page should be on port 8080. Something is wrong today.', setup: lab(app, s => s.run('sudo systemctl stop chaicart')), goals: [
      g('List the listening ports with their programs.', '`sudo ss -tlnp`', (s, r) => used(r, /ss\s+-/) && /sshd/.test(r.out), 'sudo ss -tlnp'),
      g('Test port 8080 on this machine. Read the message.', '`nc -zv localhost 8080`', (s, r) => /^nc/.test(r.line) && /refused/.test(r.err), 'nc -zv localhost 8080'),
      g('Repair it: start the service `chaicart`.', '`sudo systemctl start chaicart`', s => s.unit('chaicart').active === 'active', 'sudo systemctl start chaicart'),
      g('Prove that port 8080 is open now.', 'The same `nc` command as before.', (s, r) => /^nc/.test(r.line) && /8080.*succeeded/.test(r.err), 'nc -zv localhost 8080'),
      g('Print only the status code of the page.', '`curl -s -o /dev/null -w "%{http_code}\\n" localhost:8080`', (s, r) => /^curl/.test(r.line) && r.out.trim() === '200', 'curl -s -o /dev/null -w "%{http_code}\\n" localhost:8080')] },
    '2-3': { intro: 'Give the shop a name. The simulator knows only a few made-up internet names, such as `example.com`.', setup: DQ.labs['2-3'], goals: [
      g('Find the address of `example.com`.', '`dig +short example.com`', (s, r) => /^dig/.test(r.line) && /203\.0\.113\.10/.test(r.out), 'dig +short example.com'),
      g('Find where `example.com` gets its email.', 'The record type is MX.', (s, r) => /^dig/.test(r.line) && /mail\.example\.com/.test(r.out), 'dig +short example.com MX'),
      g('Try to open `http://chaicart.test:8080`. It has no address yet.', '`curl http://chaicart.test:8080`', (s, r) => /^curl/.test(r.line) && /Could not resolve/.test(r.err), 'curl http://chaicart.test:8080'),
      g('Add `127.0.0.1 chaicart.test` to `/etc/hosts`, and keep the other lines.', '`echo "127.0.0.1 chaicart.test" | sudo tee -a /etc/hosts`', s => /^127\.0\.0\.1\s+chaicart\.test$/m.test(file(s, '/etc/hosts')) && /localhost/.test(file(s, '/etc/hosts')), 'echo "127.0.0.1 chaicart.test" | sudo tee -a /etc/hosts'),
      g('Open the shop by its name.', 'The same `curl` command as before.', (s, r) => /chaicart\.test/.test(r.line) && /<h1>ChaiCart/.test(r.out), 'curl http://chaicart.test:8080')] },
    '2-4': { intro: 'Read web answers. The test page is at `http://chaicart.test:8080`.', setup: DQ.labs['2-4'], goals: [
      g('Show only the headers of the page.', '`curl -I`', (s, r) => /^curl/.test(r.line) && /200 OK/.test(r.out) && !/<h1>/.test(r.out), 'curl -I http://chaicart.test:8080'),
      g('Ask for a page that does not exist, and see 404.', '`curl -i http://chaicart.test:8080/menoo`', (s, r) => /^curl/.test(r.line) && /404/.test(r.out), 'curl -i http://chaicart.test:8080/menoo'),
      g('Watch a whole conversation: the request and the answer.', '`curl -v`', (s, r) => /^curl/.test(r.line) && /> GET/.test(r.err) && /< HTTP/.test(r.err), 'curl -v http://chaicart.test:8080'),
      g('Try `https://` on this port. Read the error.', '`curl https://chaicart.test:8080`', (s, r) => /^curl/.test(r.line) && /wrong version number/.test(r.err), 'curl https://chaicart.test:8080'),
      g('Add a file `about.html` to the `site` folder, and open it through the web server.', '`echo "About us" > site/about.html`, then `curl http://chaicart.test:8080/about.html`', (s, r) => /^curl|&&\s*curl/.test(r.line) && /about\.html/.test(r.line) && r.code === 0 && !!s.get(shop + 'site/about.html') && r.out.includes(file(s, shop + 'site/about.html').trim()), 'echo "About us" > site/about.html && curl http://chaicart.test:8080/about.html')] },
    '2-5': { intro: 'Port 8080 is open to everyone. You test from outside with the second machine: `ssh vagrant@backup curl http://chaicart:8080`.', setup: lab(app, keys), goals: [
      g('Prove that `backup` can open port 8080 today.', '`ssh vagrant@backup curl http://chaicart:8080`', (s, r) => /^ssh/.test(r.line) && /<h1>ChaiCart/.test(r.out), 'ssh vagrant@backup curl http://chaicart:8080'),
      g('Allow SSH in the firewall rules.', '`sudo ufw allow OpenSSH`', s => s.s.ufw.rules.some(x => x.ports.includes(22) && x.act === 'ALLOW'), 'sudo ufw allow OpenSSH'),
      g('Allow port 80 for the website.', '`sudo ufw allow 80/tcp`', s => s.s.ufw.rules.some(x => x.ports.includes(80) && x.act === 'ALLOW'), 'sudo ufw allow 80/tcp'),
      g('Turn the firewall on.', '`sudo ufw enable`. SSH must be allowed first.', s => s.s.ufw.on && s.s.ufw.rules.some(x => x.ports.includes(22) && x.act === 'ALLOW'), 'sudo ufw enable'),
      g('Prove that `backup` cannot open port 8080 any more.', 'The same `ssh ... curl` command. It times out.', (s, r) => /^ssh/.test(r.line) && /8080/.test(r.line) && /Timeout/.test(r.err), 'ssh vagrant@backup curl http://chaicart:8080'),
      g('Now allow port 8080 for `192.168.56.20` only.', '`sudo ufw allow from 192.168.56.20 to any port 8080 proto tcp`', s => s.s.ufw.rules.some(x => x.ports.includes(8080) && x.from === '192.168.56.20' && x.act === 'ALLOW') && !s.s.ufw.rules.some(x => x.ports.includes(8080) && !x.from), 'sudo ufw allow from 192.168.56.20 to any port 8080 proto tcp')] },
    '2-6': { intro: 'Put the shop on port 80 with Nginx. The file `chaicart.nginx` is in `~/shop`, and the name `chaicart.test` is ready. Careful: someone made a mistake in the file.', setup: lab(fresh, named, s => mine(s, 'chaicart.nginx', F.SITE.replace('server_name', 'servername'))), goals: [
      g('Install Nginx.', '`sudo apt install -y nginx`', s => !!s.s.pkgs.nginx, 'sudo apt install -y nginx'),
      g('Copy `site/index.html` into the new folder `/var/www/chaicart`.', '`sudo mkdir -p /var/www/chaicart`, then `sudo cp`', s => /ChaiCart/.test(file(s, '/var/www/chaicart/index.html')), 'sudo mkdir -p /var/www/chaicart && sudo cp site/index.html /var/www/chaicart/'),
      g('Copy the settings to `/etc/nginx/sites-available/chaicart`, and switch the site on.', '`sudo cp`, then `sudo ln -s /etc/nginx/sites-available/chaicart /etc/nginx/sites-enabled/`', s => !!s.get('/etc/nginx/sites-enabled/chaicart'), 'sudo cp chaicart.nginx /etc/nginx/sites-available/chaicart && sudo ln -s /etc/nginx/sites-available/chaicart /etc/nginx/sites-enabled/'),
      g('Test the settings and read the error.', '`sudo nginx -t`', (s, r) => /nginx -t/.test(r.line) && /unknown directive/.test(r.err), 'sudo nginx -t'),
      g('Repair the word in the settings, until the test is successful.', "`sudo sed -i 's/servername/server_name/' /etc/nginx/sites-available/chaicart`, then `sudo nginx -t`", (s, r) => /nginx -t/.test(r.line) && /test is successful/.test(r.err) && !!s.get('/etc/nginx/sites-enabled/chaicart'), "sudo sed -i 's/servername/server_name/' /etc/nginx/sites-available/chaicart && sudo nginx -t"),
      g('Reload Nginx, and open the shop without a port number.', '`sudo systemctl reload nginx`, then `curl http://chaicart.test`', (s, r) => /curl/.test(r.line) && /<h1>ChaiCart/.test(r.out) && !/:8080/.test(r.line), 'sudo systemctl reload nginx && curl http://chaicart.test')] },
    '2-7': { intro: 'Run two copies behind Nginx. The pages `app-8001` and `app-8002`, the service file and `chaicart-proxy.nginx` are ready.', setup: lab(fresh, named, page, s => site(s, F.SITE), copies, s => mine(s, 'chaicart-proxy.nginx', F.PROXY)), goals: [
      g('Start both copies: `chaicart@8001` and `chaicart@8002`.', '`sudo systemctl enable --now chaicart@8001 chaicart@8002`', s => ['8001', '8002'].every(p => s.unit('chaicart@' + p).active === 'active'), 'sudo systemctl enable --now chaicart@8001 chaicart@8002'),
      g('Test the copy on port 8002 directly.', '`curl localhost:8002`', (s, r) => /8002/.test(r.line) && /Answer from 8002/.test(r.out), 'curl localhost:8002'),
      g('Use the proxy settings for the site, test them and reload.', '`sudo cp chaicart-proxy.nginx /etc/nginx/sites-available/chaicart`, then `sudo nginx -t`, then reload', s => /^Answer from/.test(s.fetch('http://chaicart.test').body || ''), 'sudo cp chaicart-proxy.nginx /etc/nginx/sites-available/chaicart && sudo nginx -t && sudo systemctl reload nginx'),
      g('See both copies answer, with one line of commands.', '`curl -s http://chaicart.test; curl -s http://chaicart.test`', (s, r) => /8001/.test(r.out) && /8002/.test(r.out) && /chaicart\.test/.test(r.line), 'curl -s http://chaicart.test; curl -s http://chaicart.test'),
      g('Stop the copy 8001. The shop must still answer.', '`sudo systemctl stop chaicart@8001`, then `curl http://chaicart.test`', (s, r) => /curl/.test(r.line) && /Answer from 8002/.test(r.out) && s.unit('chaicart@8001').active !== 'active', 'sudo systemctl stop chaicart@8001; curl http://chaicart.test'),
      g('Stop the second copy too, and see which status code customers get.', '`curl -I http://chaicart.test`', (s, r) => /curl/.test(r.line) && /502/.test(r.out), 'sudo systemctl stop chaicart@8002; curl -I http://chaicart.test'),
      g('Open the shop again.', 'Start both copies.', (s, r) => /systemctl (re)?start/.test(r.line) && ['8001', '8002'].every(p => s.unit('chaicart@' + p).active === 'active') && /^Answer/.test(s.fetch('http://chaicart.test').body || ''), 'sudo systemctl start chaicart@8001 chaicart@8002')] },
    '2-8': { intro: 'The shop works on port 80. Add HTTPS with a practice certificate. The simulator makes a pretend key. `chaicart-https.nginx` is ready.', setup: DQ.labs['2-8'], goals: [
      g('Make the key and the certificate for `chaicart.test`.', 'Copy the long command from the lesson. Both names must be `chaicart.test`.', s => /CN=chaicart\.test SAN=chaicart\.test/.test(file(s, '/etc/ssl/certs/chaicart.crt')) && !!s.get('/etc/ssl/private/chaicart.key'), 'sudo openssl req -x509 -newkey rsa:2048 -nodes -days 90 -keyout /etc/ssl/private/chaicart.key -out /etc/ssl/certs/chaicart.crt -subj "/CN=chaicart.test" -addext "subjectAltName=DNS:chaicart.test"'),
      g('Read the end date of the certificate.', '`openssl x509 -in /etc/ssl/certs/chaicart.crt -noout -enddate`', (s, r) => /notAfter=/.test(r.out), 'openssl x509 -in /etc/ssl/certs/chaicart.crt -noout -enddate'),
      g('Use the HTTPS settings, test them and reload.', '`sudo cp chaicart-https.nginx /etc/nginx/sites-available/chaicart`, then test and reload', s => code(s, 'https://chaicart.test', { insecure: true }) === 200, 'sudo cp chaicart-https.nginx /etc/nginx/sites-available/chaicart && sudo nginx -t && sudo systemctl reload nginx'),
      g('See the redirect from HTTP to HTTPS.', '`curl -I http://chaicart.test`', (s, r) => /^curl/.test(r.line) && /301/.test(r.out) && /Location: https/.test(r.out), 'curl -I http://chaicart.test'),
      g('Open the HTTPS page without help, and read the warning.', '`curl https://chaicart.test`', (s, r) => /^curl/.test(r.line) && /self-signed/.test(r.err), 'curl https://chaicart.test'),
      g('Open it again, and trust exactly this certificate.', '`curl --cacert /etc/ssl/certs/chaicart.crt https://chaicart.test`', (s, r) => /--cacert/.test(r.line) && /<h1>ChaiCart/.test(r.out), 'curl --cacert /etc/ssl/certs/chaicart.crt https://chaicart.test')] },
    '2-9': { intro: 'Nginx already serves the shop on port 80. Add Apache next to it. `chaicart.conf` is ready.', setup: DQ.labs['2-9'], goals: [
      g('Install Apache. It cannot start yet.', '`sudo apt install -y apache2`', s => !!s.s.pkgs.apache2, 'sudo apt install -y apache2'),
      g('Find the reason in the log.', '`journalctl -u apache2`', (s, r) => /journalctl/.test(r.line) && /Address already in use/.test(r.out), 'journalctl -u apache2'),
      g('Move Apache to port 8081.', "`sudo sed -i 's/Listen 80/Listen 8081/' /etc/apache2/ports.conf`", s => /^Listen 8081$/m.test(file(s, '/etc/apache2/ports.conf')) && !/^Listen 80$/m.test(file(s, '/etc/apache2/ports.conf')), "sudo sed -i 's/Listen 80/Listen 8081/' /etc/apache2/ports.conf"),
      g('Add the site `chaicart` and switch it on.', '`sudo cp chaicart.conf /etc/apache2/sites-available/`, then `sudo a2ensite chaicart`', s => !!s.get('/etc/apache2/sites-enabled/chaicart.conf'), 'sudo cp chaicart.conf /etc/apache2/sites-available/ && sudo a2ensite chaicart'),
      g('Test the settings, then start Apache.', '`sudo apache2ctl configtest`, then `sudo systemctl restart apache2`', s => s.unit('apache2') && s.unit('apache2').active === 'active' && s.unit('nginx').active === 'active', 'sudo apache2ctl configtest && sudo systemctl restart apache2'),
      g('Get the shop page from Apache.', '`curl http://chaicart.test:8081`', (s, r) => /8081/.test(r.line) && /<h1>ChaiCart/.test(r.out), 'curl http://chaicart.test:8081')] },
    '2-10': { intro: 'PostgreSQL is installed, and your database user is ready. `shop.sql` is in `~/shop`. The simulator runs one command at a time with `psql shop -c "..."`.', setup: lab(fresh, pg, s => mine(s, 'shop.sql', F.SQL)), goals: [
      g('Make the database `shop`.', '`createdb shop`', s => !!s.s.pg.dbs.shop, 'createdb shop'),
      g('Load `shop.sql` into it.', '`psql shop -f shop.sql`', s => count(s, 'shop', 'SELECT count(*) FROM orders') === 6, 'psql shop -f shop.sql'),
      g('Show all orders of Asha.', "`psql shop -c \"SELECT * FROM orders WHERE customer = 'Asha'\"`", (s, r) => /^psql/.test(r.line) && /where/i.test(r.line) && /Asha/.test(r.out) && !/Ravi|Meena/.test(r.out), "psql shop -c \"SELECT * FROM orders WHERE customer = 'Asha'\""),
      g('Try to add an order for `massala`. The database must refuse it.', "`psql shop -c \"INSERT INTO orders (customer, item, qty) VALUES ('Priya', 'massala', 1)\"`", (s, r) => /foreign key/.test(r.err), "psql shop -c \"INSERT INTO orders (customer, item, qty) VALUES ('Priya', 'massala', 1)\""),
      g('Add the order with the right spelling, `masala`.', 'The same command with one letter less.', s => /masala/.test(rows(s, 'shop', "SELECT item FROM orders WHERE customer = 'Priya'")), "psql shop -c \"INSERT INTO orders (customer, item, qty) VALUES ('Priya', 'masala', 1)\""),
      g('Change the price of `lemon` to 18, and no other price.', "`UPDATE products SET price = 18 WHERE name = 'lemon'`", s => count(s, 'shop', "SELECT price FROM products WHERE name = 'lemon'") === 18 && count(s, 'shop', "SELECT price FROM products WHERE name = 'masala'") === 25, "psql shop -c \"UPDATE products SET price = 18 WHERE name = 'lemon'\""),
      g('Show how much each customer pays, with a JOIN.', 'Use the long command from the lesson.', (s, r) => /join/i.test(r.line) && /Asha\s+\|\s+80/.test(r.out), 'psql shop -c "SELECT o.customer, sum(o.qty * p.price) AS total FROM orders o JOIN products p ON p.name = o.item GROUP BY o.customer"')] },
    '2-11': { intro: 'The database `shop` has six orders. Protect it.', setup: DQ.labs['2-11'], goals: [
      g('Make a role `reporter` that can log in.', '`sudo -u postgres psql -c "CREATE ROLE reporter LOGIN"`', s => !!s.s.pg.roles.reporter && !s.s.pg.roles.reporter.su, 'sudo -u postgres psql -c "CREATE ROLE reporter LOGIN"'),
      g('Let it read `orders`, and do nothing else.', '`psql shop -c "GRANT SELECT ON orders TO reporter"`', s => String((s.s.pg.dbs.shop.tables.orders || { grants: {} }).grants.reporter) === 'select', 'psql shop -c "GRANT SELECT ON orders TO reporter"'),
      g('Prove that it cannot delete orders.', '`sudo -u postgres psql shop -c "SET ROLE reporter; DELETE FROM orders"`', (s, r) => /reporter/.test(r.line) && /delete/i.test(r.line) && /permission denied/.test(r.err), 'sudo -u postgres psql shop -c "SET ROLE reporter; DELETE FROM orders"'),
      g('Back up the database into `shop-backup.sql`.', '`pg_dump shop > shop-backup.sql`', s => /dump complete/.test(file(s, shop + 'shop-backup.sql')) && /Meena/.test(file(s, shop + 'shop-backup.sql')), 'pg_dump shop > shop-backup.sql'),
      g('Restore it into a new database `shop_test`.', '`createdb shop_test`, then `psql shop_test -f shop-backup.sql`', s => !!s.s.pg.dbs.shop_test && count(s, 'shop_test', 'SELECT count(*) FROM orders') === 6, 'createdb shop_test && psql shop_test -f shop-backup.sql'),
      g('Count the orders in the copy.', '`psql shop_test -c "SELECT count(*) FROM orders"`', (s, r) => /shop_test/.test(r.line) && /count/i.test(r.line) && /^\s*6$/m.test(r.out), 'psql shop_test -c "SELECT count(*) FROM orders"'),
      g('Delete the test copy, and keep the real database.', '`dropdb shop_test`', (s, r) => /shop_test/.test(r.line) && r.code === 0 && !s.s.pg.dbs.shop_test && !!s.s.pg.dbs.shop, 'dropdb shop_test')] },
    '2-12': { intro: 'Use Redis as a cache and as a queue. In the simulator, `sleep` skips the waiting time.', setup: DQ.labs['2-12'], goals: [
      g('Install Redis and check that it answers.', '`sudo apt install -y redis-server`, then `redis-cli PING`', (s, r) => /PONG/.test(r.out), 'sudo apt install -y redis-server && redis-cli PING'),
      g('Save the text `masala 25` under the name `menu` for 60 seconds.', '`redis-cli SET menu "masala 25" EX 60`', (s, r) => { const v = s.s.redis && s.s.redis.get('menu'); return !!v && v.v === 'masala 25' && v.end > 0 && /EX/i.test(r.line); }, 'redis-cli SET menu "masala 25" EX 60'),
      g('Wait until it has expired, and read it again.', '`sleep 61; redis-cli GET menu`', (s, r) => /GET\s+menu/i.test(r.line) && /\(nil\)/.test(r.out), 'sleep 61; redis-cli GET menu'),
      g('Put three jobs in the queue `emails`: `order7`, `order8` and `order9`.', '`redis-cli LPUSH emails order7 order8 order9`', s => { const v = s.s.redis && s.s.redis.get('emails'); return !!v && v.v.length === 3 && v.v[2] === 'order7'; }, 'redis-cli LPUSH emails order7 order8 order9'),
      g('Take the oldest job. It must be `order7`.', '`redis-cli RPOP emails`', (s, r) => /POP/i.test(r.line) && /order7/.test(r.out), 'redis-cli RPOP emails'),
      g('See how many jobs still wait.', '`redis-cli LLEN emails`', (s, r) => /LLEN/i.test(r.line) && /\(integer\) 2/.test(r.out), 'redis-cli LLEN emails')] }
  });
})();
