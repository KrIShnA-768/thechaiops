/* Goals for the simulated terminal in Stage 14, and DQ.labs: the state in which each lesson's own commands start.
   ok(sim, r): r has line, out, err and code of the last command. "way" is one correct solution, used by tests.html.
   A built Go program is a file with the property go: { files, os, arch, ld }. */
(function () {
  const F = DQ.stageFiles, dir = '/home/vagrant/';
  const g = (what, tip, ok, way) => ({ do: what, tip, ok, way });
  const mine = (s, name, text) => { const p = name.split('/').slice(0, -1).join('/'); if (p) s.run('mkdir -p ~/' + p); s.put(dir + name, s.F(0o644, 'vagrant', 'vagrant', text)); };
  const write = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text.trimEnd() + '\nEOF';
  const lab = (...parts) => s => { s.run('cd ~'); parts.forEach(f => (typeof f === 'string' ? s.run(f) : f(s))); s.run('cd ~'); s.s.history = []; s.s.code = 0; };

  const tar = 'go1.27.5.linux-amd64.tar.gz', load = 'cd ~; curl -fsSLO https://go.dev/dl/' + tar, sum = 'echo "174b28eaedab04ef98bf14ee72d24122d14f66fcde618c76028b61d9f88fff91  ' + tar + '" | sha256sum -c';
  const unpack = 'sudo tar -C /usr/local -xzf ' + tar, path = "echo 'export PATH=$PATH:/usr/local/go/bin' >> ~/.profile; source ~/.profile";
  const go = [load, unpack, 'rm ' + tar, path], mod = 'mkdir -p ~/health ~/try; cd ~/health; go mod init example.com/health', nginx = 'sudo apt update; sudo apt install -y nginx', docker = 'sudo apt install -y docker.io docker-buildx; sudo usermod -aG docker vagrant';
  const file = (name, key) => s => mine(s, name, F[key]);

  DQ.labs = Object.assign(DQ.labs || {}, {
    '14-1': lab(), '14-2': lab(...go), '14-3': lab(...go, mod, nginx), '14-4': lab(...go, mod, nginx, file('health/main.go', 'S14_HEALTH1')),
    '14-5': lab(...go, mod, nginx, docker, file('health/main.go', 'S14_HEALTH2'))
  });

  const text = (s, p) => { const n = s.get(dir + p); return n && n.t !== undefined ? n.t : ''; }, was = (r, re) => re.test(r.line), bin = (s, p) => (s.get(dir + p) || {}).go;
  const local = 'http://localhost/', shut = 'http://localhost:9999/';

  Object.assign(DQ.missions, {
    '14-1': { intro: 'A server without Go. Install it, and build your first program. Our Go is a small copy, not the real one.', setup: DQ.labs['14-1'], goals: [
      g('Load Go 1.27.5, and check its number.', '`curl -fsSLO ...`, then `sha256sum -c`. Copy both from the lesson', (s, r) => /tar\.gz: OK/.test(r.out), load + '; ' + sum),
      g('Unpack it to `/usr/local`, and make `go version` work.', '`sudo tar -C /usr/local -xzf ...`, and the line for the PATH', (s, r) => was(r, /go version/) && /go1\.27\.5/.test(r.out), unpack + '; ' + path + '; go version'),
      g('Make the module `example.com/health` in the folder `~/health`.', '`go mod init NAME`', s => /^module example\.com\/health$/m.test(text(s, 'health/go.mod')), 'mkdir -p ~/health; cd ~/health; go mod init example.com/health'),
      g('Write a `main.go` that prints a text with the word `ChaiCart`, and run it.', '`fmt.Println("...")`, then `go run .`', (s, r) => was(r, /go run/) && /ChaiCart/.test(r.out) && !r.code, write('main.go', 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("Hello ChaiCart")\n}') + '\ngo run .'),
      g('Build the finished file `health`, and start it from the folder `/tmp`.', '`go build`, `cp health /tmp/`, `cd /tmp`, `./health`', (s, r) => !!(s.get('/tmp/health') || {}).go && /ChaiCart/.test(r.out) && !was(r, /go run/), 'go build; cp health /tmp/; cd /tmp; ./health'),
      g('Go back, and show that `go vet` and `gofmt -l .` have nothing to say.', 'Both print nothing. Try both in one line', (s, r) => was(r, /go vet/) && was(r, /gofmt -l/) && !r.out.trim() && !r.err.trim() && !r.code && !!bin(s, 'health/health'), 'cd ~/health; go vet; gofmt -l .')] },
    '14-2': { intro: 'Go is installed. Build the small menu program step by step.', setup: DQ.labs['14-2'], goals: [
      g('Write a program that prints the type of a value with `%T`. The value shall be a whole number.', '`fmt.Printf("%T\\n", 5)`', (s, r) => was(r, /go run/) && /^int$/m.test(r.out), 'mkdir -p ~/try; cd ~/try\n' + write('t.go', 'package main\n\nimport "fmt"\n\nfunc main() {\n\tprice := 20\n\tfmt.Printf("%T\\n", price)\n}') + '\ngo run t.go'),
      g('Count status codes with a map. The output must have `404:1`.', 'The program `count.go` from the lesson', (s, r) => was(r, /go run/) && /map\[.*404:1\b/.test(r.out), write('count.go', F.S14_COUNT) + '\ngo run count.go'),
      g('Make a program crash with "index out of range".', 'Ask for a place that is not there', (s, r) => /panic: runtime error: index out of range/.test(r.err), write('crash.go', F.S14_CRASH) + '\ngo run crash.go'),
      g('Write the menu program in `~/menu`, and ask for the price of `lassi`.', 'It needs a module: `go mod init example.com/menu`', (s, r) => /lassi costs 40/.test(r.out) && /errors\.Is/.test(text(s, 'menu/main.go')), 'mkdir -p ~/menu; cd ~/menu; go mod init example.com/menu\n' + write('main.go', F.S14_MENU) + '\ngo run . lassi'),
      g('Ask for something that is not on the menu. The program must fail.', '`go run . pizza`', (s, r) => /not on the menu/.test(r.out) && r.code === 1, 'go run . pizza'),
      g('Add `coffee` for 30 rupees to the menu, and ask for it.', 'One more `append`, or one more `{"coffee", 30}`', (s, r) => /coffee costs 30/.test(r.out), 'sed -i \'s/{"samosa", 15}}/{"samosa", 15}, {"coffee", 30}}/\' main.go; go run . coffee')] },
    '14-3': { intro: 'Go is installed, Nginx answers on port 80, and `~/health` is an empty module.', setup: DQ.labs['14-3'], goals: [
      g('Write the health checker from the lesson, and build it.', '`cd ~/health`, write `main.go`, `go build`', s => !!bin(s, 'health/health') && /http\.Client\{Timeout/.test(text(s, 'health/main.go')), 'cd ~/health\n' + write('main.go', F.S14_HEALTH1) + '\ngo build'),
      g('Check the start page of your own server.', './health http://localhost/', (s, r) => /^OK\s+http:\/\/localhost\/? in/m.test(r.out) && !/DOWN/.test(r.out), './health ' + local),
      g('Check a page that does not exist. Read the status.', 'For example http://localhost/nothing', (s, r) => /DOWN .*status 404/.test(r.out), './health ' + local + 'nothing'),
      g('Check a port where nobody listens, and print a warning with `||`.', '`./health ADDRESS || echo "..."`', (s, r) => was(r, /\|\|/) && /connection refused/.test(r.out) && r.code === 0, './health ' + shut + ' || echo "Call Meera"'),
      g('Check `http://10.255.255.1/`, and wait only half a second.', '`-timeout 500ms`', (s, r) => was(r, /timeout[ =]500ms/) && /Timeout exceeded/.test(r.out), './health -timeout 500ms http://10.255.255.1/'),
      g('Stop Nginx, and let the checker find it.', '`sudo systemctl stop nginx`', (s, r) => was(r, /health/) && /DOWN\s+http:\/\/localhost\/?: .*:80: connect: connection refused/.test(r.out), 'sudo systemctl stop nginx; ./health ' + local)] },
    '14-4': { intro: 'The checker from lesson 14-3 lies in `~/health`. Make it fast.', setup: DQ.labs['14-4'], goals: [
      g('Run a program that starts goroutines, but does not wait. No cup may be ready.', 'The program `lost.go` from the lesson, in `~/try`', (s, r) => was(r, /go run/) && /all in 0s/.test(r.out) && !/is ready/.test(r.out), 'cd ~/try\n' + write('lost.go', F.S14_LOST) + '\ngo run lost.go'),
      g('Repair it with a WaitGroup: three cups in 200 ms.', '`wg.Go(...)` and `wg.Wait()`', (s, r) => /all in 200ms/.test(r.out) && (r.out.match(/is ready/g) || []).length === 3, write('wait.go', F.S14_WAIT) + '\ngo run wait.go'),
      g('Make a deadlock, and read the message.', 'Put something into a channel that nobody reads', (s, r) => /all goroutines are asleep - deadlock/.test(r.err), write('dead.go', F.S14_DEAD) + '\ngo run dead.go'),
      g('Put `checkAll` into the health checker, and build it.', 'Copy `main.go` from the lesson into `~/health`', s => /func checkAll/.test(text(s, 'health/main.go')) && !!bin(s, 'health/health'), 'cd ~/health\n' + write('main.go', F.S14_HEALTH2) + '\ngo build'),
      g('Check three sick addresses at once: `http://10.255.255.1/`, `.2` and `.3`. It must take only about one second.', '`-timeout 1s`', (s, r) => /3 of 3 are down, in 1(\.0\d*)?s/.test(r.out), './health -timeout 1s http://10.255.255.1/ http://10.255.255.2/ http://10.255.255.3/'),
      g('Now with `-limit 1`. See the difference.', 'One after the other', (s, r) => was(r, /limit[ =]1\b/) && /3 of 3 are down, in 3(\.0\d*)?s/.test(r.out), './health -limit 1 -timeout 1s http://10.255.255.1/ http://10.255.255.2/ http://10.255.255.3/')] },
    '14-5': { intro: 'The finished checker lies in `~/health`. Docker runs. Test it and ship it.', setup: DQ.labs['14-5'], goals: [
      g('Write `main_test.go`, and make `go test` green.', 'Copy it from the lesson', (s, r) => was(r, /go test/) && /^ok\s+example\.com\/health/m.test(r.out) && /func Test/.test(text(s, 'health/main_test.go')), 'cd ~/health\n' + write('main_test.go', F.S14_TEST) + '\ngo test'),
      g('Run only the case "server is ill", and see its name.', '`go test -v -run TestCheck/ill`', (s, r) => was(r, /-run/) && /--- PASS: TestCheck\/server_is_ill/.test(r.out) && !/TestCheck\/page/.test(r.out), 'go test -v -run TestCheck/ill'),
      g('Build a binary with the version `1.0.0` in it.', '`-ldflags "-X main.version=1.0.0"`', (s, r) => /^health 1\.0\.0$/m.test(r.out) && !!bin(s, 'health/health'), 'CGO_ENABLED=0 go build -ldflags "-s -w -X main.version=1.0.0"; ./health -version'),
      g('Build a program for Windows as `dist/health.exe`.', '`GOOS=windows go build -o ...`', s => (bin(s, 'health/dist/health.exe') || {}).os === 'windows', 'GOOS=windows GOARCH=amd64 go build -o dist/health.exe'),
      g('Build the image `health:1.0.0` from scratch. It may have at most 15 MB, and no root.', 'The Dockerfile from the lesson', s => { const i = s.docker.image('health:1.0.0'); return !!i && i.kind === 'scratch' && s.docker.size('health:1.0.0') < 15e6 && /^[1-9]/.test(i.cfg.user || ''); }, write('Dockerfile', F.S14_DOCKERFILE) + '\ndocker build -t health:1.0.0 --build-arg VERSION=1.0.0 .'),
      g('Check your own server from the container.', '`--network host`, so that localhost is your server', (s, r) => was(r, /docker run/) && /^OK\s+http:\/\/localhost/m.test(r.out), 'docker run --rm --network host health:1.0.0 ' + local)] }
  });
})();
