/* Stage 5: Docker.
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only.
   DQ.labs (in sim-05.js) prepares the simulator for each lesson. tests.html runs the commands and compares the output. */
(function () {
  const c = (goal, cmd, parts, out, more) => Object.assign({ os: 'all', goal, cmd, parts, out }, more);
  const q = (question, o, w) => ({ q: question, o, w });
  const S = { sample: true };
  const L = note => ({ sample: true, check: true, note }); // ids and times differ, the rest is tested
  const QUIET = '(no message means it worked)';
  const doc = (title, url, by) => ({ title, url, by });
  const dk = (path, title) => doc(title, 'https://docs.docker.com/' + path, 'Docker');
  const vid = (id, title, teacher, lang) => ({ id, title, teacher, lang });

  const F = {
    S5_APP: `"""The ChaiCart menu API. With DATABASE_URL it reads the menu from PostgreSQL."""
import json
import os
import signal
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", "8000"))
VERSION = os.environ.get("VERSION", "1.0")
DATABASE_URL = os.environ.get("DATABASE_URL", "")
MENU = [("masala", 25), ("ginger", 20), ("lemon", 15), ("green", 30)]


def read_menu():
    if not DATABASE_URL:
        return "list", MENU
    import psycopg
    with psycopg.connect(DATABASE_URL, connect_timeout=3) as db:
        return "database", db.execute("SELECT name, price FROM menu ORDER BY id").fetchall()


def answer(path):
    if path == "/health":
        return 200, {"status": "ok", "version": VERSION}
    if path == "/menu":
        try:
            source, rows = read_menu()
        except Exception as error:
            print(f"Database problem: {error}", flush=True)
            return 503, {"error": "the database does not answer"}
        return 200, {"source": source, "items": [{"name": name, "price": price} for name, price in rows]}
    return 404, {"error": "not found"}


class Shop(BaseHTTPRequestHandler):
    def do_GET(self):
        status, data = answer(self.path)
        body = json.dumps(data).encode() + b"\\n"
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def stop(*_):
    sys.exit(0)


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, stop)
    print(f"ChaiCart API {VERSION} on port {PORT}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Shop).serve_forever()
`,
    S5_REQ: `psycopg[binary]==3.2.3
`,
    S5_IGNORE: `.git
.env
.venv
backup
*.sql
*.log
`,
    S5_DOCKERFILE: `FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
EXPOSE 8000
CMD ["python", "app.py"]
`,
    S5_SAFE: `# Stage 1: install the packages.
FROM python:3.12-slim AS build
RUN python -m venv /venv
COPY requirements.txt .
RUN /venv/bin/pip install --no-cache-dir -r requirements.txt

# Stage 2: the image that we ship.
FROM python:3.12-slim
RUN useradd --create-home --uid 10001 shop
COPY --from=build /venv /venv
WORKDIR /app
COPY app.py .
ENV PATH="/venv/bin:$PATH"
USER shop
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=2)"]
CMD ["python", "app.py"]
`,
    S5_INIT: `CREATE TABLE menu (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL UNIQUE,
    price integer NOT NULL
);
INSERT INTO menu (name, price) VALUES
    ('masala', 25), ('ginger', 20), ('lemon', 15), ('green', 30);
`,
    S5_COMPOSE: `services:
  api:
    build: .
    image: chaicart:1.1
    ports:
      - "127.0.0.1:8080:8000"
    environment:
      DATABASE_URL: postgresql://shop:\${DB_PASSWORD}@db:5432/shop
    depends_on:
      db:
        condition: service_healthy
    restart: unless-stopped

  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: shop
      POSTGRES_PASSWORD: \${DB_PASSWORD:?write it into .env}
      POSTGRES_DB: shop
    volumes:
      - db-data:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U shop -d shop"]
      interval: 5s
      timeout: 3s
      retries: 10
    restart: unless-stopped

volumes:
  db-data:
`
  };
  Object.assign(DQ.stageFiles, F);
  const make = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text + 'EOF';
  const MENU = (from) => '{"source": "' + from + '", "items": [{"name": "masala", "price": 25}, {"name": "ginger", "price": 20}, {"name": "lemon", "price": 15}, {"name": "green", "price": 30}]}';

  DQ.lessons.push(
  {
    id: '5-1', stage: 5, minutes: 50, title: 'What is a container?',
    goal: 'Explain image and container, install Docker on your practice server, and run your first containers.',
    why: ['The new shop API works on Priya\'s laptop. On Ravi\'s laptop it fails, because he has another Python version. "But it works on my machine", says Priya.', 'With Docker you send the program **together with everything that it needs**. It then starts in the same way on every machine with Docker.'],
    terms: [['Container', 'A running program with its own files, its own network address and its own list of processes. It is separated from the rest of the computer.'], ['Image', 'The packed files and settings from which a container starts. It never changes.'], ['Docker', 'A free tool that builds images and runs containers.'], ['Daemon', 'A program that works in the background. The Docker daemon does the real work.'], ['Registry', 'A store for images on the network. Docker Hub is the best known one.'], ['Tag', 'The label after the colon. In `python:3.12-slim` it is `3.12-slim`.'], ['Kernel', 'The core of the operating system. It controls memory, processes and devices.']],
    explain: [
      ['Image and container', ['An **image** is a fixed package. It never changes. A **container** is one running thing made from it.', 'From one image you can start many containers.', 'A container has its own small layer for new files. When you delete the container, that layer is gone.']],
      ['A container is not a small computer', ['A **virtual machine** has its own kernel. It starts in a minute and needs gigabytes.', 'A **container** uses the kernel of the machine it runs on. It is only a separated process. It starts in less than a second and needs little space.', 'So a Linux container needs a Linux kernel. Docker Desktop on Windows and Mac quietly starts a small Linux machine for this.']],
      ['What happens at docker run', ['The command `docker` asks the daemon.', 'Is the image on this machine? If not, the daemon downloads it. This is called **pull**.', 'It makes a new container from the image and starts its main program.', 'When the main program ends, the container stops.']],
      ['Always write the tag', 'Without a tag, Docker takes `latest`. This is only a name, and it can point to another version tomorrow. Write `python:3.12-slim`, so that everybody gets the same.'],
      ['Does this cost money?', 'No. We use the free packages of Ubuntu on your practice server. You need no account to download public images. Docker Hub limits how many images you can pull in six hours without an account. For learning this is enough.']
    ],
    analogy: 'An image is a **frozen meal**: the food, the spices and the instructions are in one box. A container is the **warm meal on the plate**. You can warm up ten plates from the same recipe. A dirty plate goes away, and the box in the freezer stays the same.',
    diagram: { title: 'What docker run does', type: 'flow', items: [['docker run', 'You ask for an image'], ['Local?', 'The daemon looks on this machine'], ['Pull', 'If it is missing, download it'], ['Create', 'A new container with its own files'], ['Start', 'The main program runs']] },
    commandIntro: 'Run these on your practice server (VirtualBox, WSL or Multipass). Images need space, so check with `df -h /` that you have at least 5 GB free.',
    commands: [
      c('Install Docker', 'sudo apt install -y docker.io docker-buildx docker-compose-v2', [['docker.io', 'The Docker engine, packed by Ubuntu'], ['docker-buildx', 'The builder for images. You use it from lesson 3'], ['docker-compose-v2', 'Starts many containers together. You use it in lesson 7']], 'Setting up docker.io ...\nSetting up docker-buildx ...\nSetting up docker-compose-v2 ...', { sample: true, note: 'Shortened. If apt cannot find a package, run `sudo apt update` first. Docker also has its own packages. Choose one of the two ways, and never mix them.' }),
      c('Use Docker without sudo', 'sudo usermod -aG docker "$USER"', [['usermod -aG docker', 'Adds you to the group `docker`'], ['$USER', 'Your user name']], QUIET, { note: 'Log out and in again, so that the group counts. Be careful: members of this group have the same power as root. Add only people you trust.' }),
      c('Run your first container', 'docker run hello-world', [['docker run', 'Makes a new container and starts it'], ['hello-world', 'A tiny image for this test']], "Unable to find image 'hello-world:latest' locally\nlatest: Pulling from library/hello-world\n...\nHello from Docker!\nThis message shows that your installation appears to be working correctly.", { sample: true, note: '"Unable to find image" is not an error. Docker says that it must download it first.' }),
      c('Run one command in another Linux', 'docker run --rm alpine:3.24 cat /etc/os-release', [['--rm', 'Deletes the container when it ends'], ['alpine:3.24', 'A very small Linux, about 8 MB'], ['cat /etc/os-release', 'The command that runs inside']], 'NAME="Alpine Linux"\nID=alpine\n...\nPRETTY_NAME="Alpine Linux v3.24"', { sample: true, note: 'Your server is Ubuntu, but the files inside are Alpine. Only the kernel is shared.' }),
      c('Use a program that you never installed', 'docker run --rm python:3.12-slim python -c "print(25 * 3)"', [['python:3.12-slim', 'A small image with Python 3.12'], ['python -c "..."', 'Runs one line of Python inside']], '75', { sample: true, note: 'Before the result you see the download of the image. The next start is fast.' }),
      c('List all containers', 'docker ps -a', [['docker ps', 'Shows the running containers'], ['-a', 'All: also the stopped ones']], 'CONTAINER ID   IMAGE         COMMAND    CREATED         STATUS                     PORTS   NAMES\nc0643d2d4fce   hello-world   "/hello"   2 minutes ago   Exited (0) 2 minutes ago           kind_noether', { sample: true, note: '`Exited (0)` means: the program ended, and all was well. Docker invents a name when you give none.' }),
      c('List your images', 'docker images', [['images', 'All images on this machine'], ['SIZE', 'The unpacked size']], 'REPOSITORY    TAG         IMAGE ID       CREATED      SIZE\npython        3.12-slim   5dc6f84b5e97   6 days ago   119MB\nalpine        3.24        0d5e3c9f1b1f   6 days ago   7.8MB\nhello-world   latest      538edbe86cbe   6 days ago   10.1kB', { sample: true, note: 'Newer Docker versions show other columns. Your numbers are different.' })
    ],
    errors: [
      ['"permission denied while trying to connect to the Docker daemon socket"', 'You are not in the group `docker`, or you did not log in again.', 'Run the `usermod` command, then log out and in. Check with `groups`.'],
      ['"Cannot connect to the Docker daemon"', 'The daemon is not running.', '`sudo systemctl start docker`, then `systemctl status docker`.'],
      ['"pull access denied ... repository does not exist"', 'Often the name has a typing mistake.', 'Look for the right name on Docker Hub.'],
      ['"manifest unknown"', 'The image exists, but this tag does not.', 'Look at the list of tags on Docker Hub.'],
      ['"toomanyrequests"', 'You reached the download limit of Docker Hub.', 'Wait some hours, or log in with a free account.']
    ],
    task: { intro: 'Get to know images and containers.', steps: ['Install Docker, and run `hello-world`.', 'Run `docker run --rm ubuntu:24.04 cat /etc/os-release` and the same with `debian:12-slim`. Compare the first lines.', 'Run `uname -r` on your server and in an Alpine container. Why is the answer the same?', 'Count your containers with `docker ps -a`. Delete the stopped ones with `docker rm NAME`.', 'Draw image, container and registry on paper, and explain the drawing aloud.'], files: [], check: ['I can explain the difference between an image and a container', 'I can explain the difference between a container and a virtual machine', 'I know why the group `docker` is powerful'] },
    fix: { scene: 'Ravi installed Docker and added himself to the group. In the same terminal he still sees this:', code: '$ sudo usermod -aG docker ravi\n$ docker ps\npermission denied while trying to connect to the Docker daemon socket\nat unix:///var/run/docker.sock', ask: 'What should he do?', pick: ['Log out and in again, so that the new group counts', 'Run `chmod 777 /var/run/docker.sock`', 'Install Docker again', 'Always work as root'], hint: 'When does Linux read the groups of a user?', answer: 'Log out and in again. `groups` must show `docker`.', why: 'Linux reads your groups at login. The old terminal still has the old list. `chmod 777` would give every user and every program on the server the power of root.' },
    quiz: [
      q('What is an image?', ['The fixed package from which containers start', 'A running program', 'A photo of the server', 'A virtual machine with its own kernel'], 'The running thing is the container.'),
      q('Why does a container start much faster than a virtual machine?', ['It uses the kernel that is already running', 'It has a faster processor', 'It needs no memory', 'It is written in Bash'], 'A virtual machine must first start its own operating system.'),
      q('When does a container stop?', ['When its main program ends', 'After one hour', 'When you close the browser', 'When the image is deleted'], '`hello-world` prints its text and ends. So the container is `Exited`.'),
      q('Why do we write `python:3.12-slim` and not only `python`?', ['So that everybody gets the same version', 'Because `python` alone is forbidden', 'Because it needs no download', 'So that it runs as root'], 'Without a tag you get `latest`, and that changes with time.')
    ],
    interview: [['What is the difference between a container and a virtual machine?', 'A virtual machine has its own kernel and a complete operating system. A container is a separated process that shares the kernel of the host. So containers are smaller and start faster, but the separation is weaker.'], ['What is the difference between an image and a container?', 'An image is a read-only package made of layers. A container is a running or stopped instance of it, with a thin layer on top for new files.'], ['Which problem does Docker solve?', 'It packs the program with its libraries and settings. So the same thing runs on the laptop, on the test server and in production.']],
    docs: [dk('learn/content/what-is-a-container/', 'What is a container?'), dk('engine/install/ubuntu/', 'Install Docker on Ubuntu'), dk('engine/install/linux-postinstall/', 'Use Docker without sudo, and the risk'), dk('docker-hub/usage/', 'Download limits of Docker Hub')],
    videos: [vid('_dfLOzuIg2o', 'What is Docker in 5 minutes', 'TechSquidTV', 'en'), vid('qN1CzLdCq5g', 'What is Docker? | Containerization Explained! | Why use Docker Container? (In Hindi)', 'CodeWithHarry', 'hi')],
    cards: [['Image or container: which one runs?', 'The container. The image is the fixed package.'], ['What do all containers on a machine share?', 'The kernel of that machine.'], ['What does `--rm` do?', 'It deletes the container when it ends.'], ['Which command lists stopped containers too?', '`docker ps -a`']]
  },
  {
    id: '5-2', stage: 5, minutes: 50, title: 'Run, look inside, clean up',
    goal: 'Run a web server in the background, open a port, read its logs, look inside, and remove it again.',
    why: ['Ravi starts a web server in a container, but the browser shows nothing. Is it running? Does it listen? What does it say?', 'With seven small commands you can answer these questions for every container, also for programs that you do not know.'],
    terms: [['Detached', 'The container runs in the background, and you get your terminal back. The option is `-d`.'], ['Publish a port', 'Connect a port of the server with a port of the container. The option is `-p`.'], ['Log', 'What the program prints. Docker keeps it for you.'], ['Main process', 'The first program in a container. It has the number 1.'], ['Restart policy', 'The rule that says if Docker starts a container again.']],
    explain: [
      ['Ports: outside first, inside second', ['`-p 8080:80` means: port **8080 of the server** goes to port **80 in the container**.', 'The right number is fixed by the program. Nginx listens on 80.', 'The left number is your choice, but it must be free.', '`-p 127.0.0.1:8080:80` opens it only for programs on the same server. This is safer.']],
      ['Two kinds of settings', ['`-e NAME=value` gives an environment variable to the program.', 'The words **after** the image name are the command that runs inside.', 'So all options stand **before** the image name.']],
      ['Logs come from the screen', 'A program in a container should print its messages to the screen, not to a file. Docker collects them, and `docker logs` shows them. They stay after a crash, until you delete the container.'],
      ['Stop is polite, kill is not', ['`docker stop` normally sends the signal `SIGTERM`: please finish. An image can choose another signal. After ten seconds Docker kills the program.', '`docker kill` ends it at once.', 'Exit code **0** means a clean end, and **137** means killed. This also happens when the memory is full.']],
      ['Do not repair inside', 'You can go into a container and change files. But the change is lost with the container. Repair the image or the settings, and start a new container.']
    ],
    analogy: 'The container is a **shop inside a big market hall**. `-p` is the door number at the street that leads to the counter inside. `logs` is the notebook of the shopkeeper. `exec` is a visit behind the counter. For big changes you do not paint the walls. You build a new shop from the plan.',
    diagram: { title: 'The way of a request with -p 8080:80', type: 'flow', items: [['curl', 'localhost:8080'], ['Server', 'Port 8080'], ['Docker', 'Passes it on'], ['Container', 'Port 80'], ['Nginx', 'Sends the page']] },
    commandIntro: 'We use Nginx, the web server that you know from Stage 2. This time you install nothing on the server. Your old service from Stage 1 still uses port 8080, so switch it off first: `sudo systemctl disable --now chaicart`. If it says that the unit does not exist, all is well. From now on the containers use this port.',
    commands: [
      c('Start a web server in the background', 'docker run -d --name web -p 8080:80 nginx:1.30-alpine', [['-d', 'In the background'], ['--name web', 'A name that you can remember'], ['-p 8080:80', 'Port of the server : port in the container'], ['nginx:1.30-alpine', 'Nginx on the small Alpine Linux']], '35d2fbdcd1bf9e5c8a6f0c7b1e4d3a2f9b8c7d6e5f4a3b2c1d0e9f8a7b6c5d4e', { sample: true, note: 'The long number is the ID of the container. Before it, you see the download.' }),
      c('See what is running', 'docker ps', [['STATUS', 'Up means running'], ['PORTS', '`0.0.0.0` means: open for every address. `[::]` is the same for IPv6']], 'CONTAINER ID   IMAGE               COMMAND                  CREATED          STATUS          PORTS                                     NAMES\n35d2fbdcd1bf   nginx:1.30-alpine   "/docker-entrypoint.…"   10 seconds ago   Up 10 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web', L('IDs and times are different on your server.')),
      c('Ask the web server', 'curl -s http://localhost:8080 | grep title', [['localhost:8080', 'The left number of `-p`'], ['grep title', 'Shows only the line with the title']], '<title>Welcome to nginx!</title>'),
      c('Read the last lines of the log', 'docker logs --tail 1 web', [['logs web', 'What the program printed'], ['--tail 1', 'Only the last line. Use `-f` to follow new lines']], '172.17.0.1 - - [27/Dec/2026:10:00:00 +0000] "GET / HTTP/1.1" 200 896 "-" "curl/8.5.0" "-"', S),
      c('Run a command inside', 'docker exec web ls /usr/share/nginx/html', [['exec', 'Runs one more program in a running container'], ['ls ...', 'Shows the folder with the pages']], '50x.html\nindex.html', { sample: true, note: 'For a shell inside use `docker exec -it web sh`. Type `exit` to leave. Alpine has `sh`, but no `bash`.' }),
      c('Ask for one detail', "docker inspect -f '{{.State.Status}}' web", [['inspect', 'Shows all details as JSON'], ["-f '{{...}}'", 'Picks one value']], 'running'),
      c('Stop it', 'docker stop web', [['stop', 'Asks the program to end. The container and its logs stay']], 'web'),
      c('Look at the stopped container', "docker ps -a --filter name=web --format '{{.Names}}: {{.State}}'", [['--filter name=web', 'Only containers with this name'], ['--format', 'Prints only what you want']], 'web: exited'),
      c('Remove it', 'docker rm web', [['rm', 'Deletes the container, its files and its logs. The image stays']], 'web')
    ],
    errors: [
      ['"port is already allocated" or "address already in use"', 'Another program uses the left port.', 'Choose another left number, or find the program with `sudo ss -tlnp`.'],
      ['"The container name \\"/web\\" is already in use"', 'An old container still has the name.', '`docker rm web`, or choose another name.'],
      ['"Connection reset by peer" from curl', 'The right number of `-p` is wrong, or the program listens only on `127.0.0.1` inside.', 'Look up the port of the program in the documentation of the image.'],
      ['The container stops at once', 'The main program ended.', '`docker ps -a` shows the exit code, and `docker logs NAME` shows the reason.'],
      ['"executable file not found in $PATH"', 'The image does not have this program. Small images have few tools.', 'Try `sh` in place of `bash`.']
    ],
    task: { intro: 'Show your own page with Nginx in a container.', steps: ['Start `web` as in the lesson, and open it with `curl`.', 'Copy your page into it: `docker cp ~/shop/site/index.html web:/usr/share/nginx/html/`. Look at the page.', 'Delete the container, and start a new one. Is your page still there? Explain why.', 'Start a second Nginx with the name `web2` on port 8081.', 'Start one more with `--restart unless-stopped`. Restart the server, and look which containers run.', 'Remove all of them.'], files: [], check: ['I know which number of `-p` is inside', 'I can find out why a container stopped', 'I can explain why my page was gone'] },
    fix: { scene: 'Nginx runs, but the page does not come:', code: '$ docker run -d --name web -p 80:8080 nginx:1.30-alpine\n$ curl localhost:80\ncurl: (56) Recv failure: Connection reset by peer', ask: 'Nginx listens on port 80 inside. Ravi wants to use port 8080 on the server. Write the correct option.', accept: [/^(-p|--publish)[ =]?(127\.0\.0\.1:|0\.0\.0\.0:)?8080:80(\/tcp)?$/, /^8080:80$/, /^docker run .*(-p|--publish)[ =]?(127\.0\.0\.1:)?8080:80 .*nginx:1\.30-alpine$/], hint: 'Outside first, inside second.', answer: '`-p 8080:80`', why: 'The numbers were in the wrong order. Docker sent the request to port 8080 in the container, but nobody listens there.' },
    quiz: [
      q('What does `-p 9000:80` mean?', ['Port 9000 of the server goes to port 80 in the container', 'Port 80 of the server goes to port 9000 in the container', 'The container gets the ports 80 to 9000', 'The container uses 9000 MB of memory'], 'Outside first, inside second.'),
      q('A container has the status `Exited (1)`. What do you do first?', ['Read `docker logs`', 'Delete the image', 'Restart the server', 'Install Docker again'], 'The exit code says that there was a problem. The log usually says which one.'),
      q('What does exit code 137 tell you?', ['The program was killed, for example because the memory was full', 'All is well', 'The port is taken', 'The image was not found'], '137 is 128 plus 9, and 9 is the kill signal.'),
      q('You changed a file with `docker exec`. When is the change lost?', ['When the container is deleted', 'When you close the terminal', 'After `docker logs`', 'Never'], 'The file is in the thin layer of this container. The image did not change.')
    ],
    interview: [['A container stops right after the start. How do you find the reason?', 'I look at the exit code with `docker ps -a`, read `docker logs`, and check the command and the environment with `docker inspect`. If needed I start the image with another command, such as a shell, and look around.'], ['What is the difference between `docker run` and `docker exec`?', '`run` creates a new container from an image. `exec` starts one more process in a container that is already running.'], ['What does `docker stop` do?', 'It sends SIGTERM to the main process and waits ten seconds. Then it sends SIGKILL. A good program finishes its work when it gets SIGTERM.']],
    docs: [dk('engine/containers/run/', 'Running containers'), dk('reference/cli/docker/container/exec/', 'docker exec'), dk('engine/logging/', 'View container logs'), dk('engine/containers/start-containers-automatically/', 'Restart policies')],
    videos: [vid('xGn7cFR3ARU', '8 Basic Docker Commands || Docker Tutorial 4', 'TechWorld with Nana', 'en'), vid('JFQ1Pxas93E', 'Docker Logs Exec Inspect in Hindi | Debug a Crashed Container', 'eduKaksha Tech', 'hi')],
    cards: [['`-p 8080:80`: which number is inside the container?', '80, the right one.'], ['How do you open a shell in the running container `web`?', '`docker exec -it web sh`'], ['How do you read what a container printed?', '`docker logs NAME`'], ['Which signal does `docker stop` send first?', 'SIGTERM.']]
  },
  {
    id: '5-3', stage: 5, minutes: 60, title: 'Write a Dockerfile',
    goal: 'Pack the ChaiCart API into your own image, and build it fast with the cache.',
    why: ['Priya\'s start guide for the API has nine steps. Ravi forgets step four.', 'A Dockerfile is a start guide that the **computer** follows. It stands in Git next to the code, so everybody can read it and use it.'],
    terms: [['Dockerfile', 'A text file with the steps to build an image.'], ['Build', 'Make an image from a Dockerfile.'], ['Layer', 'The files that one step adds. An image is a stack of layers.'], ['Cache', 'Finished layers that Docker keeps, to use them again.'], ['Build context', 'The folder that Docker may copy files from.'], ['.dockerignore', 'A list of files that stay out of the build.']],
    explain: [
      ['The most important words', ['`FROM` the image to start with.', '`WORKDIR` the folder for the next steps. Docker makes it if it is missing.', '`COPY from to` copies files from your folder into the image.', '`RUN` runs a command **while building**, for example an installation.', '`CMD` the command that runs **when a container starts**.', '`EXPOSE` a note for people: the program uses this port. It opens nothing.']],
      ['Why the order matters', ['Docker keeps each finished step. When nothing changed, it says `CACHED` and goes on.', 'After the first changed step, all later steps run again.', 'So put things that change seldom at the top, and your code at the bottom.', 'We copy `requirements.txt` first and install. `app.py` comes later. A small change in the code then needs no new installation.']],
      ['Listen on every address', 'In a container, `127.0.0.1` means: this container only. A server program must listen on `0.0.0.0`, or `-p` cannot reach it.'],
      ['Use the list form of CMD', '`CMD ["python", "app.py"]` starts Python directly as the main process. It then gets the stop signal. With `CMD python app.py` a shell stands in between, and the signal may not arrive.'],
      ['Keep secrets out', 'Everything that you copy stays in the image, and everybody with the image can read it. Write `.env` and `.git` into `.dockerignore`. Passwords come at the start, with `-e` or from a file.']
    ],
    analogy: 'The Dockerfile is a **recipe**, and each step puts one more **layer on a cake**. If you change only the cream on top, you do not bake the bottom again. If you change the bottom, everything above must be made again.',
    diagram: { title: 'The layers of our image, from bottom to top', type: 'layers', items: [['COPY app.py', 'Your code. Changes often'], ['RUN pip install', 'The packages. Change seldom'], ['COPY requirements.txt', 'The list of packages'], ['WORKDIR /app', 'The folder'], ['python:3.12-slim', 'A small Linux with Python']] },
    commandIntro: 'Work in `~/shop`. The first four commands write the files. The program is ready for you, because this lesson is about packing it.',
    commands: [
      c('Write the program', make('app.py', F.S5_APP), [['os.environ.get("PORT", "8000")', 'Settings come from the environment, with a default'], ['read_menu()', 'Without `DATABASE_URL` it uses a small list. The database comes in lesson 6'], ['signal.SIGTERM, stop', 'Ends cleanly when Docker says stop'], ['"0.0.0.0"', 'Listens on every address of the container'], ['flush=True', 'Shows the text in the log at once']], QUIET),
      c('Write the list of packages', make('requirements.txt', F.S5_REQ), [['psycopg', 'The package that lets Python talk to PostgreSQL'], ['[binary]', 'The ready-made version. It needs no compiler'], ['==3.2.3', 'Exactly this version, so that every build is the same']], QUIET),
      c('Keep private and useless files out', make('.dockerignore', F.S5_IGNORE), [['.env', 'Passwords never go into an image'], ['.git', 'The whole history is not needed'], ['*.sql, *.log', 'Backups and logs may hold customer data']], QUIET),
      c('Write the Dockerfile', make('Dockerfile', F.S5_DOCKERFILE), [['FROM python:3.12-slim', 'The start'], ['COPY requirements.txt .', 'Only the list first. The dot means: into the current folder, `/app`'], ['--no-cache-dir', 'pip keeps no copy of its downloads. The image stays smaller'], ['COPY app.py .', 'The code comes late, because it changes often'], ['CMD [...]', 'What runs at the start']], QUIET),
      c('Build the image', 'docker build -t chaicart:1.0 .', [['build', 'Follows the Dockerfile'], ['-t chaicart:1.0', 'Name and version of the new image'], ['.', 'The build context: this folder. Do not forget the dot']], '[+] Building 18.4s (10/10) FINISHED\n => [1/5] FROM docker.io/library/python:3.12-slim\n => [2/5] WORKDIR /app\n => [3/5] COPY requirements.txt .\n => [4/5] RUN pip install --no-cache-dir -r requirements.txt\n => [5/5] COPY app.py .\n => exporting to image\n => => naming to docker.io/library/chaicart:1.0', { sample: true, note: 'Shortened.' }),
      c('Start your own image', 'docker run -d --name api -p 8080:8000 chaicart:1.0', [['8080:8000', 'The API listens on 8000 inside'], ['chaicart:1.0', 'Your image. It is only on this machine']], 'f31cd7ff42411df93a25c44a271adc065a95e019f1ad066056886e0222ee7093', L('The ID is different on your server.')),
      c('Ask for the menu', 'curl -s http://localhost:8080/menu', [['/menu', 'The API answers with JSON'], ['"source": "list"', 'The menu comes from the program, not yet from a database']], MENU('list')),
      c('Read the first line of the log', 'docker logs api | head -n 1', [['docker logs', 'What the program printed']], 'ChaiCart API 1.0 on port 8000'),
      c('Change the code and build again', "sed -i 's/\"VERSION\", \"1.0\"/\"VERSION\", \"1.0.1\"/' app.py && docker build -t chaicart:1.0.1 .", [['sed ...', 'Changes the version in the program'], ['CACHED', 'Not done again. Only the last step is new']], '[+] Building 1.2s (10/10) FINISHED\n => [1/5] FROM docker.io/library/python:3.12-slim\n => CACHED [2/5] WORKDIR /app\n => CACHED [3/5] COPY requirements.txt .\n => CACHED [4/5] RUN pip install --no-cache-dir -r requirements.txt\n => [5/5] COPY app.py .', { sample: true, note: 'Shortened. The real output also shows the time at the end of each line. If you send it to a file or through a pipe, Docker uses another, longer format.' })
    ],
    errors: [
      ['"docker buildx build requires 1 argument"', 'The dot at the end is missing.', '`docker build -t chaicart:1.0 .`'],
      ['"failed to read dockerfile: open Dockerfile: no such file or directory"', 'You are in another folder, or the file has another name.', 'Go to the folder with `cd`. The name is `Dockerfile`, without an ending.'],
      ['"/app.py: not found" in a COPY step', 'The file is not in the build context, or `.dockerignore` keeps it out.', 'Check the name with `ls`, and read `.dockerignore`.'],
      ['"ModuleNotFoundError" in the log', 'The package is missing in `requirements.txt`.', 'Add it, and build again.'],
      ['Your change does not appear', 'The old container still runs from the old image.', 'Build again, then remove the old container and start a new one.']
    ],
    task: { intro: 'Pack the API, and learn to love the cache.', steps: ['Write the four files, build `chaicart:1.0`, and test `/menu` and `/health`.', 'Start a second container with `-e VERSION=2.0` on port 8081. Ask it for `/health`.', 'Change the price of lemon tea in `app.py`, and build version 1.0.2. How many steps are cached?', 'Move `COPY app.py .` above the `RUN` line. Change the price again, and build. What is different? Put the line back.', 'Write the build and start commands into your README, and commit all four files.'], files: [['app.py', F.S5_APP], ['requirements.txt', F.S5_REQ], ['.dockerignore', F.S5_IGNORE], ['Dockerfile', F.S5_DOCKERFILE]], check: ['`curl` shows the menu from my own image', 'I can explain why `requirements.txt` is copied first', '`.env` is in `.dockerignore`'] },
    fix: { scene: 'The container is `Up`, and the log looks fine. But the API does not answer from outside:', code: '# the last line of app.py\nHTTPServer(("127.0.0.1", 8000), Shop).serve_forever()\n\n$ docker run -d -p 8080:8000 chaicart:0.9\n$ curl localhost:8080/health\ncurl: (56) Recv failure: Connection reset by peer', ask: 'Which address must stand there in place of `127.0.0.1`?', accept: [/^["'(]*0\.0\.0\.0["']?(,\s*8000\)?)?$/], hint: 'In a container, `127.0.0.1` is the container itself.', answer: '`0.0.0.0`', why: 'The program listened only inside its own small world. `0.0.0.0` means: every address of this container, also the one that Docker uses for `-p`.' },
    quiz: [
      q('When does `RUN pip install ...` run?', ['While the image is built', 'At every start of a container', 'When you push the image', 'Every night'], '`CMD` is for the start of a container.'),
      q('You changed only `app.py`. Which steps run again?', ['`COPY app.py .` and the steps after it', 'All steps', 'Only `FROM`', 'No step'], 'All steps before the change come from the cache.'),
      q('What does `EXPOSE 8000` do?', ['It tells people which port the program uses', 'It opens port 8000 for the internet', 'It starts the program', 'It blocks all other ports'], 'Only `-p` publishes a port.'),
      q('Why is `.env` in `.dockerignore`?', ['Everybody with the image could read the passwords', 'Docker cannot copy hidden files', 'The file is too big', 'Python cannot read it'], 'An image travels to other machines and registries.')
    ],
    interview: [['How does the build cache work?', 'Each step makes a layer. Docker uses the old layer again when the step and its input files did not change. After the first change all later steps run again. So I copy the list of packages first and the code last.'], ['What is the difference between `RUN`, `CMD` and `ENTRYPOINT`?', '`RUN` works while building. `CMD` is the default command at the start, and it is easy to replace. `ENTRYPOINT` is the fixed program, and `CMD` then gives its default arguments.'], ['What belongs into `.dockerignore`?', 'Secrets such as `.env`, the `.git` folder, local environments, logs, backups and test data. The build is then faster, and nothing private lands in the image.']],
    docs: [dk('build/concepts/dockerfile/', 'Dockerfile overview'), dk('reference/dockerfile/', 'All words of a Dockerfile'), dk('build/cache/', 'The build cache'), dk('build/concepts/context/', 'Build context and .dockerignore')],
    videos: [vid('bi0cKgmRuiA', 'Docker Tutorial For Beginners - How To Containerize Python Applications', 'Patrick Loeber', 'en'), vid('6yV4j2sZaQ8', 'Dockerfile Tutorial in Hindi | Create a Dockerfile & Build a Docker Image', 'WebX Learner', 'hi')],
    cards: [['`RUN` or `CMD`: which one runs while building?', '`RUN`'], ['What does the dot in `docker build -t name .` mean?', 'The build context: the current folder.'], ['On which address must a server in a container listen?', '`0.0.0.0`'], ['Why copy `requirements.txt` before the code?', 'So that the installation stays in the cache.']]
  },
  {
    id: '5-4', stage: 5, minutes: 55, title: 'Small and safe images',
    goal: 'Build in two stages, run without root, add a health check, and keep secrets out of the layers.',
    why: ['An image goes to many machines. A big image makes every start slow and costs space.', 'Each program in the image can have a security hole. An attacker who gets into a container that runs as root has much more power.'],
    terms: [['Multi-stage build', 'A Dockerfile with more than one `FROM`. Only the last stage becomes the image.'], ['Slim image', 'An image without extra tools.'], ['Root in a container', 'The user with number 0. It is the default, and it is a risk.'], ['Health check', 'A small command that Docker runs again and again. It asks: do you still work?'], ['Digest', 'The fingerprint of an image. It starts with `sha256:` and never points to something else.']],
    explain: [
      ['Choose a small start', ['`python:3.12` has compilers and many tools: about 1 GB.', '`python:3.12-slim` has Python and little more: about 120 MB.', '`alpine` images are even smaller. But they use other system libraries, and some Python packages then need extra work.']],
      ['Two stages', ['Stage one is the **workshop**: it installs packages, and it may have compilers.', 'Stage two is the **shipped box**. `COPY --from=build` takes only the finished result.', 'The tools and the waste stay behind.']],
      ['Do not run as root', ['`RUN useradd ... shop` makes a user. `USER shop` switches to it.', 'Put `USER` after the installation, because installing needs root.', 'This user cannot change the program files. That is good.', 'Ports below 1024 were made for root. Our API uses 8000, so there is no problem.']],
      ['Health check', 'A program can hang and still be "Up". `HEALTHCHECK` asks `/health` every ten seconds. `docker ps` then shows `healthy` or `unhealthy`. Docker alone does not restart an unhealthy container, but Compose can wait for a healthy one.'],
      ['Layers never forget', ['When one step copies a password and the next step deletes it, the password is **still in the older layer**.', 'The same is true for `ARG` and `ENV`: `docker history` shows them.', 'If a secret was in an image that you shared, change the secret. Deleting is not enough.']]
    ],
    analogy: 'A carpenter builds a chair in a **workshop** full of saws and dust. The customer gets only the chair, not the workshop. And the shop assistant has the key for the sales room only, **not the master key** of the whole building. That is `USER`.',
    diagram: { title: 'Build in two stages', type: 'board', items: [['Stage 1: build', ['python:3.12-slim', 'Makes /venv', 'Installs the packages', 'Is thrown away']], ['Goes across', ['Only /venv']], ['Stage 2: shipped', ['python:3.12-slim', 'User shop, not root', '/venv and app.py', 'Health check']]] },
    commandIntro: 'You need the files `app.py`, `requirements.txt` and `.dockerignore` from lesson 3 in `~/shop`. Remove the old container first: `docker rm -f api`.',
    commands: [
      c('Compare two start images', 'docker pull -q python:3.12 && docker pull -q python:3.12-slim && docker images python', [['pull -q', 'Downloads and prints little'], ['images python', 'Only images with this name']], 'docker.io/library/python:3.12\ndocker.io/library/python:3.12-slim\nREPOSITORY   TAG         IMAGE ID       CREATED      SIZE\npython       3.12-slim   5dc6f84b5e97   6 days ago   119MB\npython       3.12        1c2d3e4f5a6b   6 days ago   1.11GB', { sample: true, note: 'The big image needs about 400 MB of download. On a slow line, skip it and only read the numbers.' }),
      c('Write the better Dockerfile', make('Dockerfile', F.S5_SAFE), [['AS build', 'Gives the first stage a name'], ['python -m venv /venv', 'Puts all packages into one folder that is easy to copy'], ['--uid 10001', 'A fixed number for the user. Some platforms want to see a number'], ['COPY --from=build', 'Takes a folder from the first stage'], ['ENV PATH=...', 'Python from `/venv` is found first'], ['USER shop', 'From here on: no root']], QUIET),
      c('Build version 1.1', 'docker build -q -t chaicart:1.1 .', [['-q', 'Prints only the ID of the image']], 'sha256:c5af3a8f7f0d2b1e6c9d8a7b5e4f3c2d1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e', L('The ID is different on your server.')),
      c('Who am I in the container?', 'docker run --rm chaicart:1.1 id', [['id', 'Runs in place of the normal command']], 'uid=10001(shop) gid=10001(shop) groups=10001(shop)'),
      c('Try to change a program file', "docker run --rm chaicart:1.1 sh -c 'echo x >> app.py' || echo \"Not allowed. Good.\"", [['sh -c', 'Runs a small script inside'], ['||', 'Prints the text because the command failed']], 'sh: 1: cannot create app.py: Permission denied\nNot allowed. Good.', S),
      c('Start it with the health check', 'docker run -d --name api -p 8080:8000 chaicart:1.1', [['chaicart:1.1', 'The health check is part of the image']], '8b1f0c2d3e4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c', L('The ID is different on your server.')),
      c('Read the health', "docker inspect -f '{{.State.Health.Status}}' api", [['.State.Health.Status', '`starting`, `healthy` or `unhealthy`']], 'healthy', { note: 'In the first seconds you see `starting`. Wait ten seconds, and ask again.' }),
      c('See the layers', 'docker history chaicart:1.1', [['history', 'All steps, the newest first'], ['SIZE', 'What each step added. The big ones are at the bottom']], 'IMAGE          CREATED          CREATED BY                                      SIZE\n9c8b7a6f5e4d   2 minutes ago    CMD ["python" "app.py"]                         0B\n<missing>      2 minutes ago    HEALTHCHECK ["CMD" "python" "-c" ...            0B\n<missing>      2 minutes ago    USER shop                                       0B\n...', { sample: true, note: 'Look here for passwords, before you share an image.' })
    ],
    errors: [
      ['"Permission denied" when the program writes a file', 'The user `shop` may not write there.', 'Write to a volume or to `/tmp`, or give only one folder to the user: `RUN mkdir data && chown shop data`.'],
      ['"unable to find user shop"', '`USER` has a name that does not exist in this stage.', 'Create the user in the **last** stage.'],
      ['"No module named psycopg"', 'The packages stayed in the first stage.', 'Check `COPY --from=build` and `ENV PATH`.'],
      ['Always `unhealthy`, but the page works', 'The health check uses a tool such as `curl` that a slim image does not have.', 'Use a program that is there. We use Python itself.'],
      ['The image is still big', 'Files were deleted in a later step. They still count.', 'Delete them in the same `RUN` line, or use two stages.']
    ],
    task: { intro: 'Make your image fit for work.', steps: ['Build version 1.1, and compare its size with 1.0.', 'Check the user with `id`, and the health with `docker inspect`.', 'Put a test file `secret.txt` with a made-up password into the folder. Copy it in one step, and delete it in the next. Can you still find it? Use `docker history`, and think about the older layer.', 'Remove these lines again. Write `secret.txt` into `.dockerignore`.', 'Look at the best practices page below. Write down two rules that your Dockerfile follows, and one that it does not follow yet.', 'Commit the new Dockerfile.'], files: [['Dockerfile', F.S5_SAFE]], check: ['The container does not run as root', '`docker ps` shows `healthy`', 'I can explain why deleting a secret in a later step does not help'] },
    fix: { scene: 'A teammate built this image and pushed it to a public registry:', code: 'FROM python:3.12-slim\nWORKDIR /app\nCOPY . .\nRUN rm .env\nCMD ["python", "app.py"]', ask: 'The file `.env` holds the real database password. What must happen first?', pick: ['Change the password, because the older layer still has the file', 'Nothing, because `RUN rm .env` deleted it', 'Rename the image', 'Add `USER shop` and build again'], hint: 'Which layer did `COPY . .` make?', answer: 'Change the password now. Then write `.env` into `.dockerignore`, build again, and delete the old image from the registry.', why: 'Each step is its own layer. `rm` only hides the file in a new layer on top. Everybody who has the image can open the layer below. Think of the password as known.' },
    quiz: [
      q('What is in the final image of a multi-stage build?', ['Only the last stage', 'All stages', 'Only the first stage', 'Only the Dockerfile'], 'The other stages help while building, and then they are left behind.'),
      q('Why do we write `USER shop`?', ['An attacker then has less power', 'The container starts faster', 'Docker needs it for `-p`', 'It makes the image smaller'], 'Without it, the program runs as root.'),
      q('What does Docker alone do with an `unhealthy` container?', ['It shows the status, and nothing more', 'It deletes the container', 'It builds a new image', 'It sends an email'], 'Other tools react to it. Compose can wait, and Kubernetes has its own checks.'),
      q('A step copies a password, and the next step deletes it. Is it safe?', ['No, the older layer still has it', 'Yes, it is gone', 'Yes, if the image is slim', 'Only in a multi-stage build with one stage'], 'Layers never change after they are made.')
    ],
    interview: [['How do you make a Docker image smaller?', 'I start from a slim image, use a multi-stage build, install only what is needed, clean up in the same `RUN` step, and use `.dockerignore`.'], ['How do you make a container safer?', 'It runs as a normal user, on a small and current base image with a fixed version. Secrets come at run time and are never in the image. I publish only the ports that are needed, and I scan the image for known holes.'], ['What is a health check good for?', 'A process can hang while it still runs. A health check asks the service itself, for example at `/health`. Other tools can then wait for it or replace it.']],
    docs: [dk('build/building/multi-stage/', 'Multi-stage builds'), dk('build/building/best-practices/', 'Best practices'), dk('build/building/secrets/', 'Secrets while building'), doc('Docker security cheat sheet', 'https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html', 'OWASP')],
    videos: [vid('t779DVjCKCs', 'Docker Image BEST Practices - From 1.2GB to 10MB', 'Better Stack', 'en'), vid('m_BuPheHp1Q', 'Docker Multistage Build with Distroless Image | Node.js Express Practical Demo | Hindi', 'EducationForever', 'hi')],
    cards: [['Which line takes files from an earlier stage?', '`COPY --from=build /from /to`'], ['Which line switches away from root?', '`USER shop`'], ['A secret was in a shared image. What now?', 'Change the secret. The layer still has it.'], ['Which command shows the steps of an image?', '`docker history IMAGE`']]
  },
  {
    id: '5-5', stage: 5, minutes: 50, title: 'Keep the data: volumes',
    goal: 'Run PostgreSQL in a container, delete the container, and still have all orders.',
    why: ['Ravi removes the database container to update it. The next morning all orders are gone.', 'A container is made to be thrown away. The **data** is not. So the data must live outside of the container.'],
    terms: [['Volume', 'A storage place that Docker manages. It lives longer than the container.'], ['Bind mount', 'A folder of the server that you show inside a container.'], ['Mount', 'Connect a storage place with a folder.'], ['Stateful', 'A program that keeps data, such as a database. The opposite is stateless.']],
    explain: [
      ['Three places for files', ['**In the container**: gone when the container is deleted.', '**In a volume**: `-v shop-data:/var/lib/postgresql/data`. Docker keeps it. Best for databases.', '**In a folder of the server**: `-v "$PWD/site:/site"`. Best for your own files, such as code and settings.']],
      ['How to tell them apart', ['The left side starts with `/` or `.`: a folder of the server.', 'The left side is only a name: a volume.', '`:ro` at the end means read only. Use it for settings.']],
      ['Know the right folder', 'Each image has its own data folder. Its documentation tells you which one. For `postgres:16` it is `/var/lib/postgresql/data`. From version 18 on it is another folder. If the folder is wrong, all looks fine until the data is lost.'],
      ['Settings for the first start only', 'The PostgreSQL image reads `POSTGRES_USER`, `POSTGRES_PASSWORD` and `POSTGRES_DB` only when the data folder is **empty**. Later changes to these settings do nothing.'],
      ['A volume is not a backup', 'It protects you when a container is deleted. It does not help when the disk breaks, or when somebody deletes a table. You still need `pg_dump`, and a copy in another place.']
    ],
    analogy: 'The container is a **hotel room**, and the volume is a **safe deposit box** at the reception. After check-out the room is cleaned, and everything in it is thrown away. The box stays, and the next guest with the right name can open it.',
    diagram: { title: 'Where do the files live?', type: 'board', items: [['Container', ['Program files', 'Gone after docker rm']], ['Volume shop-data', ['The database files', 'Stays after docker rm']], ['Folder ~/shop/site', ['Your own files', 'You can edit them outside']]] },
    commandIntro: 'The password in this lesson is only for practice. Never use a real one here.',
    commands: [
      c('Make a volume', 'docker volume create shop-data', [['volume create', 'Makes an empty storage place'], ['shop-data', 'Its name']], 'shop-data'),
      c('Start PostgreSQL with the volume', 'docker run -d --name db -e POSTGRES_PASSWORD=practice-only -v shop-data:/var/lib/postgresql/data postgres:16-alpine', [['-e POSTGRES_PASSWORD=...', 'The image needs it for the first start'], ['-v shop-data:/var/lib/...', 'Volume : data folder of PostgreSQL']], '7a1c9e0b3d5f7a9c1e3b5d7f9a1c3e5b7d9f1a3c5e7b9d1f3a5c7e9b1d3f5a7c', { sample: true, note: 'The first start needs a few seconds. If the next command says "connection refused", wait and try again.' }),
      c('Create a table', 'docker exec db psql -U postgres -c "CREATE TABLE menu (name text, price integer)"', [['exec db psql', 'Uses the client that is inside the container'], ['-U postgres', 'The user in the database']], 'CREATE TABLE'),
      c('Add a tea', "docker exec db psql -U postgres -c \"INSERT INTO menu VALUES ('masala', 25)\"", [['INSERT', 'Writes one row. It goes to the volume']], 'INSERT 0 1'),
      c('Delete the container', 'docker rm -f db', [['rm -f', 'Stops and deletes in one step. The named volume stays']], 'db'),
      c('Start a new one with the same volume', 'docker run -d --name db -e POSTGRES_PASSWORD=practice-only -v shop-data:/var/lib/postgresql/data postgres:16-alpine', [['-v shop-data:...', 'The same name, so the same data']], '2b4d6f8a0c2e4b6d8f0a2c4e6b8d0f2a4c6e8b0d2f4a6c8e0b2d4f6a8c0e2b4d', L('The ID is different on your server.')),
      c('Is the tea still there?', 'docker exec db psql -U postgres -c "SELECT * FROM menu"', [['SELECT', 'Reads the table from the old container']], '  name  | price\n--------+-------\n masala |    25\n(1 row)'),
      c('Make a real backup', 'docker exec db pg_dump -U postgres postgres > shop-db.sql && ls shop-db.sql', [['pg_dump', 'Writes the database as text'], ['> shop-db.sql', 'The file lands on the server, not in the container']], 'shop-db.sql'),
      c('Show a folder of the server in a container', 'docker run --rm -v "$PWD/site:/site:ro" alpine:3.24 ls /site', [['"$PWD/site"', 'The full path of your folder. The quotes help when it has spaces'], [':/site', 'The place inside'], [':ro', 'The container may only read']], 'index.html', { sample: true, note: 'The first time you also see the download.' })
    ],
    errors: [
      ['The data is gone after `docker rm`', 'There was no volume, or the folder on the right side was wrong.', 'Read the page of the image on Docker Hub, and check with `docker inspect`.'],
      ['"superuser password is not specified" in the log', '`POSTGRES_PASSWORD` is missing.', 'Give it with `-e` or from a file.'],
      ['The new password does not work', 'The volume already has data, so the setting is ignored.', 'Change it in SQL: `ALTER ROLE ... PASSWORD`. If the data is only for practice, delete the volume and start again.'],
      ['"volume is in use"', 'A container still uses it, also when it is stopped.', 'Remove the container first.'],
      ['The folder in the container is empty', 'The path on the left was wrong. Docker then makes a new empty folder.', 'Use the full path, and check it with `ls`.']
    ],
    task: { intro: 'Prove that your data survives.', steps: ['Do the steps of the lesson. Then do them once **without** `-v`. What is different?', 'Restore your backup into a second database container with the name `db2` and its own volume: `docker exec -i db2 psql -U postgres < shop-db.sql`.', 'List the volumes with `docker volume ls`, and find the size with `docker system df -v`.', 'Show your shop page with Nginx: `-v "$PWD/site:/usr/share/nginx/html:ro"`. Change the file on the server, and load the page again.', 'Write into your runbook: where is the data, and how do we restore it?'], files: [], check: ['The rows are still there after `docker rm -f`', 'I restored the backup into another container', 'I know when to use a volume, and when a folder'] },
    fix: { scene: 'Ravi wants a new database password. He deletes the container and starts it with a new value. The volume stays the same.', code: '$ docker run -d --name db -e POSTGRES_PASSWORD=new-secret \\\n    -v shop-data:/var/lib/postgresql/data postgres:16-alpine\n\nThe API log says:\nFATAL:  password authentication failed for user "postgres"', ask: 'Why does the new password not work?', pick: ['The image reads the setting only when the data folder is empty', 'Passwords must be longer in containers', 'Volumes cannot be used two times', 'PostgreSQL needs a restart of the server'], hint: 'What was already in the volume?', answer: 'The volume already has a database with the old password. Change it inside: `ALTER ROLE postgres PASSWORD \'...\'`.', why: 'The start script creates the user and the password only in an empty data folder. Later it leaves the existing database as it is. This protects your data.' },
    quiz: [
      q('What happens to a named volume after `docker rm -f db`?', ['It stays', 'It is deleted', 'It is copied into the image', 'It is sent to Docker Hub'], 'You must delete it yourself with `docker volume rm`.'),
      q('What is `-v "$PWD/site:/site:ro"`?', ['A folder of the server that the container may only read', 'A volume with the name site', 'A copy of the folder in the image', 'A backup'], 'The left side is a path, so it is a bind mount. `ro` means read only.'),
      q('Which data belongs into a volume?', ['The files of a database', 'The Dockerfile', 'The program code of the image', 'The tag of the image'], 'Everything that must survive and that the program itself writes.'),
      q('Is a volume a backup?', ['No, it can be lost with the disk', 'Yes, always', 'Yes, if it has a name', 'Only for Nginx'], 'A backup is a second copy in another place, and you have tested it.')
    ],
    interview: [['How do you keep data when a container is replaced?', 'I put it into a named volume, or for my own files into a bind mount. The new container mounts the same volume. And I still make real backups.'], ['When do you use a bind mount, and when a volume?', 'A bind mount shows a folder of the host. It is good for code in development and for settings files. A volume is managed by Docker, and it is better for data such as databases.'], ['Would you run a database in a container?', 'For development and tests, yes. In production it can work, but storage, backups and updates need care. Many teams choose a managed database service.']],
    docs: [dk('engine/storage/volumes/', 'Volumes'), dk('engine/storage/bind-mounts/', 'Bind mounts'), doc('The official PostgreSQL image', 'https://hub.docker.com/_/postgres', 'Docker Hub')],
    videos: [vid('p2PH_YPCsis', 'Docker Volumes explained in 6 minutes', 'TechWorld with Nana', 'en'), vid('HU1U0H184R0', 'Docker tutorial in Hindi #14 Volumes | update container with volume', 'Code Step By Step', 'hi')],
    cards: [['`-v shop-data:/x`: volume or folder of the server?', 'A volume, because the left side is only a name.'], ['What does `:ro` mean?', 'Read only.'], ['When does the postgres image read `POSTGRES_PASSWORD`?', 'Only at the first start, when the data folder is empty.'], ['Which command lists the volumes?', '`docker volume ls`']]
  },
  {
    id: '5-6', stage: 5, minutes: 50, title: 'Containers talk to each other',
    goal: 'Connect the API with the database through a private network, and open only the ports that customers need.',
    why: ['The API and the database run in two containers. The API says: "Connection refused". Both are up. What is wrong?', 'Most problems between containers have the same reason: the word `localhost`.'],
    terms: [['Bridge network', 'A private network inside one server. Containers in it can talk to each other.'], ['Service name', 'The name of a container in its network. Docker\'s own DNS turns it into an address.'], ['Published port', 'A port of a container that you can reach from outside.'], ['Connection string', 'One line with user, password, host, port and database.']],
    explain: [
      ['localhost is always me', ['In the API container, `localhost` is the API container.', 'The database is another container, so it has another address.', 'On the server, `localhost` is the server.']],
      ['Names in place of numbers', ['Make your own network with `docker network create`.', 'Containers in it find each other **by name**: `db`, `api`.', 'The addresses can change at every start. The names stay.', 'The network that Docker uses when you say nothing does **not** know the names. So always make your own.']],
      ['Inside, you need no -p', 'Containers in the same network reach **every** port of each other. `-p` is only for the way from outside. So the database gets no `-p` at all. Nobody outside can even knock.'],
      ['Docker goes past your firewall', ['`-p 8080:8000` opens the port for the whole network, and **`ufw` does not stop it**. Docker writes its own rules.', 'Write `-p 127.0.0.1:8080:8000`. Then only this server can use it, for example your Nginx.']],
      ['Read the connection string', '`postgresql://shop:practice-only@db:5432/shop` means: user `shop`, password, **host `db`**, port 5432, database `shop`. Use the port inside the container.']
    ],
    analogy: 'A Docker network is the **internal telephone system** of a hotel. The kitchen dials "reception" by name. A guest from the street cannot dial the kitchen. `-p` is a telephone number in the public phone book. The database does not belong in there.',
    diagram: { title: 'Two containers in one private network', type: 'flow', items: [['Customer', 'Asks the server'], ['127.0.0.1:8080', 'The only open door'], ['api', 'Port 8000 in shop-net'], ['db', 'Port 5432 in shop-net, not published']] },
    commandIntro: 'You need the image `chaicart:1.1` from lesson 4. Remove old containers with the names `api` and `db` first: `docker rm -f api db`.',
    commands: [
      c('Make a private network', 'docker network create shop-net', [['network create', 'Makes a new bridge network']], '4e8d1c7b2a9f6e5d3c1b0a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a0f9e8d', L('The ID is different on your server.')),
      c('Write the start data for the database', make('init.sql', F.S5_INIT), [['GENERATED ALWAYS AS IDENTITY', 'The database counts the rows for you'], ['INSERT INTO menu', 'The four teas']], QUIET),
      c('Start the database in this network', 'docker run -d --name db --network shop-net -e POSTGRES_USER=shop -e POSTGRES_PASSWORD=practice-only -v "$PWD/init.sql:/docker-entrypoint-initdb.d/init.sql:ro" postgres:16-alpine', [['--network shop-net', 'Joins the private network'], ['POSTGRES_USER=shop', 'Makes the user and a database with the same name'], ['/docker-entrypoint-initdb.d/', 'The image runs the `.sql` files from here at the first start'], ['no -p', 'Nobody outside can reach it']], '9f7e5d3c1b0a8f6e4d2c0b9a7f5e3d1c0b8a6f4e2d0c9b7a5f3e1d0c8b6a4f2e', { sample: true, note: 'Wait a few seconds after this step. We use no volume here, so this is only for a test.' }),
      c('Start the API with the address of the database', 'docker run -d --name api --network shop-net -p 127.0.0.1:8080:8000 -e DATABASE_URL=postgresql://shop:practice-only@db:5432/shop chaicart:1.1', [['127.0.0.1:8080:8000', 'Only this server can use the port'], ['@db:5432', 'The name of the container is the host name']], '0a2c4e6f8b1d3f5a7c9e0b2d4f6a8c1e3b5d7f9a0c2e4b6d8f1a3c5e7b9d0f2a', L('The ID is different on your server.')),
      c('Does the menu come from the database?', 'curl -s http://localhost:8080/menu', [['"source": "database"', 'This time PostgreSQL gave the answer']], MENU('database')),
      c('See how a name becomes an address', 'docker exec api getent hosts db', [['getent hosts', 'Asks for the address of a name']], '172.18.0.2      db', L('Your address can be different.')),
      c('Who is in the network?', "docker network inspect -f '{{range .Containers}}{{.Name}} {{end}}' shop-net", [['{{range .Containers}}', 'Goes through the list'], ['{{.Name}}', 'Prints each name']], 'db api', { sample: true, note: 'The order can be different.' }),
      c('Which door is open?', 'docker port api && docker port db', [['port', 'Shows the published ports. For `db` it prints nothing']], '8000/tcp -> 127.0.0.1:8080')
    ],
    errors: [
      ['"Connection refused" from the API to the database', 'The host in the connection string is `localhost`.', 'Write the name of the database container.'],
      ['"Name or service not known"', 'The containers are not in the same network, or they use the default network.', 'Look with `docker inspect`, and join with `docker network connect shop-net NAME`.'],
      ['It works only sometimes, right after the start', 'The database needs some seconds until it is ready.', 'Try again in the program, or let Compose wait for a health check. You see this in the next lesson.'],
      ['"password authentication failed"', 'The password in the string is not the one from the first start.', 'Compare both. Signs such as `@` or `/` in a password must be written in a special way in an address.'],
      ['The port is open although `ufw` blocks it', 'Docker writes its own firewall rules.', 'Publish with `127.0.0.1:` in front.']
    ],
    task: { intro: 'Connect the two containers, and look at the failures too.', steps: ['Make the network, and start both containers. Read the menu from the database.', 'Add a tea with `docker exec db psql -U shop -c "INSERT ..."`, and load the menu again.', 'Start a second API with `@localhost:5432` in the string, on port 8081. Read its log, and explain the message.', 'Stop the database. What do `/menu` and `/health` of the API answer now? Start it again.', 'From your own computer, try to reach port 5432 of the server. It must fail.', 'Remove the containers and the network.'], files: [['init.sql', F.S5_INIT]], check: ['`/menu` says `"source": "database"`', 'The database has no published port', 'I can explain `localhost` in a container'] },
    fix: { scene: 'Both containers run in the network `shop-net`. The API cannot find the database:', code: 'DATABASE_URL=postgresql://shop:practice-only@localhost:5432/shop\n\nLog of the container api:\nconnection to server at "127.0.0.1", port 5432 failed: Connection refused\n\n$ docker ps --format \'{{.Names}}\'\napi\ndb', ask: 'Which host name must stand there in place of `localhost`?', accept: [/^@?db(:5432)?$/, /^(DATABASE_URL=)?postgresql:\/\/shop:practice-only@db(:5432)?\/shop$/], hint: 'In the network, the name of a container is its host name.', answer: '`db`', why: 'For the API, `localhost` is its own container, and no database runs there. Docker\'s DNS knows the name `db`, because both are in the same network of your own.' },
    quiz: [
      q('What does `localhost` mean inside the container `api`?', ['The container `api` itself', 'The server', 'The container `db`', 'Your laptop'], 'Each container has its own small network world.'),
      q('Does the database need `-p` so that the API can reach it?', ['No, not in the same network', 'Yes, always', 'Only with a password', 'Only on port 80'], '`-p` is only for the way from outside.'),
      q('Which network lets containers find each other by name?', ['A network that you made yourself', 'The default network', 'No network', 'Only the internet'], 'The default bridge network has no names. This is why we make our own.'),
      q('Why do we write `-p 127.0.0.1:8080:8000`?', ['Only this server can then use the port', 'It is faster', 'Docker needs an address', 'It opens the port in `ufw`'], 'Without the address, the port is open for the whole network, and `ufw` does not block it.')
    ],
    interview: [['How do two containers talk to each other?', 'I put them into the same user-defined bridge network. Docker has a DNS server there, so they use the container or service name as the host name, and the port inside the container.'], ['A container cannot reach the database at localhost. Why?', 'Because localhost is the container itself. It must use the name of the database container in a shared network.'], ['Why can a published port be reached although the firewall blocks it?', 'Docker adds its own iptables rules, and they are checked before those of ufw. I bind the port to 127.0.0.1 and put a reverse proxy in front.']],
    docs: [dk('engine/network/', 'Networking overview'), dk('engine/network/drivers/bridge/', 'Bridge networks and names')],
    videos: [vid('W7X6u2BGVRY', 'How Docker Networking Actually Works', 'KodeKloud', 'en'), vid('6t2NhkRsmuA', 'Docker Networking | Networking Tutorial in Hindi', 'Piyush Garg', 'hi')],
    cards: [['What is `localhost` in a container?', 'The container itself.'], ['How does the API find the database container `db`?', 'By its name, in a shared network that you made.'], ['Does `ufw` block a port that Docker published?', 'No. Bind it to `127.0.0.1`.'], ['Do containers in one network need `-p` to talk?', 'No.']]
  },
  {
    id: '5-7', stage: 5, minutes: 60, title: 'Docker Compose: the whole shop in one file',
    goal: 'Describe the API and the database in one file, and start everything with one command.',
    why: ['The last lesson needed four long commands, in the right order. Nobody can remember them.', 'With Compose the whole shop stands in **one file in Git**. A new teammate types one command, and all is running.'],
    terms: [['Docker Compose', 'A part of Docker that starts many containers from one file.'], ['compose.yaml', 'The file with all services, networks and volumes.'], ['Service', 'One part of the application, such as `api` or `db`.'], ['YAML', 'A text format. The spaces at the start of a line show what belongs together.'], ['Project', 'All parts that Compose started from one file. Its name is the name of the folder.']],
    explain: [
      ['How to read the file', ['Under `services:` stands one block for each container.', '`image`, `ports`, `environment` and `volumes` are the same as the options of `docker run`.', '`build: .` builds the image from the Dockerfile in this folder.', 'Compose makes a network for the project. So `db` works as a host name.']],
      ['YAML has strict rules', ['Use **spaces**, never tabs. Two spaces for each level.', 'A dash `-` starts an item of a list.', 'Put ports in quotes: `"8080:8000"`.', '`docker compose config` checks the file and shows how Compose understands it.']],
      ['Passwords live in .env', ['Compose reads the file `.env` next to it and fills in `${DB_PASSWORD}`.', '`${DB_PASSWORD:?text}` stops with a message when it is missing.', '`.env` must be in `.gitignore`. Put a file `.env.example` without real values into Git.', 'This is fine for one server. Bigger teams use a secret store. You learn this in Stage 11.']],
      ['Wait until the database is ready', '`depends_on` alone waits only until the container **starts**. With `condition: service_healthy` it waits until the health check says yes. Your program should still be able to try again, because a database can also restart later.'],
      ['Down is not always harmless', ['`docker compose down` removes the containers and the network. The volume stays.', '`docker compose down -v` also deletes the **volumes, and so all data**. Think twice.']]
    ],
    analogy: 'Compose is the **seating and kitchen plan of a wedding**. One sheet says who comes, who sits where, and that the food starts only when the cook is ready. Without the plan somebody must call out every step.',
    diagram: { title: 'What docker compose up does', type: 'flow', items: [['Read', 'compose.yaml and .env'], ['Build', 'The image chaicart:1.1'], ['Network, volume', 'Made if they are missing'], ['db', 'Start, and wait for healthy'], ['api', 'Start last']] },
    commandIntro: 'Work in `~/shop`. You need `app.py`, `requirements.txt`, `.dockerignore` and the Dockerfile from lesson 4, and `init.sql` from lesson 6. Remove the old containers first: `docker rm -f api db`.',
    commands: [
      c('Write the password file', "echo 'DB_PASSWORD=practice-only' > .env && chmod 600 .env && echo '.env' >> .gitignore", [['.env', 'Compose reads it by itself'], ['chmod 600', 'Only you can read it'], ['>> .gitignore', 'Git must never store it']], QUIET),
      c('Write the plan', make('compose.yaml', F.S5_COMPOSE), [['build: . and image:', 'Builds the image, and gives it this name'], ['${DB_PASSWORD}', 'Comes from `.env`'], ['condition: service_healthy', 'The API waits for the database'], ['db-data:/var/lib/...', 'The volume. It must also stand at the end under `volumes:`'], ['pg_isready', 'A small tool in the image. It asks: do you accept connections?'], ['restart: unless-stopped', 'Starts again after a crash or a restart of the server']], QUIET),
      c('Check the file', 'docker compose config --quiet && echo "The file is fine"', [['config', 'Reads the file and looks for mistakes'], ['--quiet', 'Prints only problems']], 'The file is fine'),
      c('Start everything', 'docker compose up -d', [['up', 'Builds, makes and starts what is missing'], ['-d', 'In the background']], '[+] Running 4/4\n ✔ Network shop_default    Created\n ✔ Volume "shop_db-data"   Created\n ✔ Container shop-db-1     Healthy\n ✔ Container shop-api-1    Started', { sample: true, note: 'Before this you see the build and the download. The project has the name `shop`, because the folder has this name.' }),
      c('See the services', 'docker compose ps', [['ps', 'Only the containers of this project'], ['(healthy)', 'The answer of the health check']], 'NAME         IMAGE                COMMAND                  SERVICE   CREATED          STATUS                    PORTS\nshop-api-1   chaicart:1.1         "python app.py"          api       20 seconds ago   Up 12 seconds (healthy)   127.0.0.1:8080->8000/tcp\nshop-db-1    postgres:16-alpine   "docker-entrypoint.s…"   db        20 seconds ago   Up 18 seconds (healthy)   5432/tcp', L('Times are different on your server.')),
      c('Ask for the menu', 'curl -s http://localhost:8080/menu', [['/menu', 'API and database work together']], MENU('database')),
      c('Read the log of one service', 'docker compose logs --tail 2 api', [['logs api', 'Only this service. Without a name you see all'], ['--tail 2', 'The last two lines']], 'api-1  | ChaiCart API 1.0.1 on port 8000\napi-1  | 172.18.0.1 - - [27/Dec/2026 10:00:00] "GET /menu HTTP/1.1" 200 -', { sample: true, note: 'The requests of the health check are also in the log.' }),
      c('Raise a price in the database', 'docker compose exec db psql -U shop -c "UPDATE menu SET price = 30 WHERE name = \'masala\'"', [['exec db', 'The name of the service, not of the container']], 'UPDATE 1'),
      c('Take everything down and start again', 'docker compose down && docker compose up -d && curl -s http://localhost:8080/menu | cut -c1-64', [['down', 'Removes containers and network. The volume stays'], ['cut -c1-64', 'Shows only the start of the answer']], '{"source": "database", "items": [{"name": "masala", "price": 30}', { sample: true, note: 'The new price is still there, because the volume stayed. If curl is faster than the API, run it once more.' })
    ],
    errors: [
      ['"found character that cannot start any token"', 'There is a tab in the file.', 'Replace it with spaces.'],
      ['"additional properties ... not allowed"', 'A word has a typing mistake, or it stands at the wrong level.', 'Compare the word and its spaces with the example.'],
      ['"required variable DB_PASSWORD is missing a value"', 'The file `.env` is missing or in another folder.', 'It must stand next to `compose.yaml`.'],
      ['"refers to undefined volume"', 'The volume is not in the list at the end.', 'Add it under `volumes:` at the left side of the file.'],
      ['Your change in the code does not appear', 'Compose uses the image that is already there.', '`docker compose up -d --build`']
    ],
    task: { intro: 'Start the whole shop with one command.', steps: ['Write `.env` and `compose.yaml`, and start the shop.', 'Stop the database with `docker compose stop db`. What does `/menu` say? Start it again.', 'Restart the practice server. Does the shop come back by itself?', 'Change `init.sql`, then run `down` and `up`. Why is there no change? Then test it with `down -v`, because this is only practice data.', 'Add a third service `cache` with the image `redis:7-alpine`. It gets no published port.', 'Write `.env.example` and update the README. Your `.gitignore` hides `.sql` files, so check that it has the line `!init.sql`, and add it if not. Then commit everything except `.env`.'], files: [['compose.yaml', F.S5_COMPOSE], ['init.sql', F.S5_INIT]], check: ['One command starts everything', '`git status` does not show `.env`', 'I know what `down -v` deletes'] },
    fix: { scene: 'After `docker compose up -d` the API stops at once. Ten seconds later a second try works.', code: 'services:\n  api:\n    image: chaicart:1.1\n    depends_on:\n      - db\n  db:\n    image: postgres:16-alpine\n    healthcheck:\n      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U shop"]', ask: 'The API needs a database that is ready. What is the best change?', pick: ['Use `depends_on` with `condition: service_healthy`', 'Write `sleep 10` into the Dockerfile', 'Publish the port of the database', 'Move `db` above `api` in the file'], hint: 'A started container is not yet a ready database.', answer: 'Write `depends_on:`, then `db:`, then `condition: service_healthy`.', why: 'The short form waits only until the container has started. PostgreSQL then still needs some seconds. The order in the file does not matter, and a fixed waiting time is sometimes too short and often too long.' },
    quiz: [
      q('What does `docker compose down -v` delete that `down` keeps?', ['The volumes with the data', 'The images', 'The file `compose.yaml`', 'Docker itself'], 'Use `-v` only when you do not need the data.'),
      q('How does the service `api` reach the service `db`?', ['With the host name `db`', 'With `localhost`', 'With the name of the server', 'It cannot'], 'Compose makes a network, and the service names work as host names.'),
      q('Where does Compose find the value for `${DB_PASSWORD}`?', ['In the file `.env` next to it, or in the environment', 'In the Dockerfile', 'On Docker Hub', 'In the log'], 'If both have it, the environment of your terminal wins.'),
      q('What is not allowed at the start of a line in YAML?', ['A tab', 'Two spaces', 'Four spaces', 'A dash'], 'YAML uses only spaces to show the levels.')
    ],
    interview: [['What is Docker Compose good for?', 'It describes an application with several containers in one file: services, networks, volumes and settings. One command starts all of it. It is very useful for development, tests and small setups on one server.'], ['What does `depends_on` do, and what does it not do?', 'It sets the order of the start. Without a condition it does not wait until the service is ready. For this I add a health check and `condition: service_healthy`, and my program tries again when the connection fails.'], ['When is Compose not enough?', 'When I need many servers, automatic scaling, or updates without a break across machines. Then teams use Kubernetes or a cloud service.']],
    docs: [dk('compose/', 'Docker Compose'), dk('compose/gettingstarted/', 'Compose quickstart'), dk('compose/how-tos/startup-order/', 'Control the start order'), dk('reference/compose-file/services/', 'All words for services')],
    videos: [vid('HG6yIjZapSA', 'Docker Compose Tutorial', 'Programming with Mosh', 'en'), vid('wdjPuDMeHS4', 'Docker tutorial in Hindi #15 Compose file', 'Code Step By Step', 'hi')],
    cards: [['Which command starts all services in the background?', '`docker compose up -d`'], ['Which command also deletes the data?', '`docker compose down -v`'], ['How do you wait for a ready database in Compose?', '`depends_on` with `condition: service_healthy`, and a health check.'], ['How do you check a Compose file?', '`docker compose config`']]
  },
  {
    id: '5-8', stage: 5, minutes: 50, title: 'Share images, and clean up',
    goal: 'Give images good names, push them to a registry, pull them again, and free disk space safely.',
    why: ['Your image is only on your server. The test server and Priya need it too.', 'After some weeks of building, the disk is full of old images. You must know what you can delete.'],
    terms: [['Registry', 'A store for images. Examples are Docker Hub, the GitHub Container Registry and Amazon ECR.'], ['Repository', 'All versions of one image in a registry.'], ['Push', 'Send an image to a registry.'], ['Pull', 'Get an image from a registry.'], ['Digest', 'The fingerprint of an image: `sha256:...`. The same digest is always the same image.'], ['Prune', 'Delete things that nobody uses.']],
    explain: [
      ['The name is the address', ['`localhost:5000/chaicart:1.1` means: registry, repository, tag.', 'Without a registry, Docker thinks of Docker Hub.', '`asha/chaicart:1.1` is the repository `chaicart` of the user `asha` on Docker Hub.', '`docker tag` gives an image one more name. It copies nothing.']],
      ['Good tags', ['Use version numbers such as `1.1`, or the short number of the Git commit.', 'Do not use a tag two times for different images. Nobody then knows what is running.', '`latest` is not magic. It is only the tag that Docker uses when you write none.', 'When it must be exactly the same image, use the digest.']],
      ['Free ways to practise', ['We run a small registry **on your own server**. It needs no account.', 'A personal account at Docker Hub is free, and public images there can be seen by **everybody**.', 'If you use GitHub, its registry `ghcr.io` keeps images next to your code.', 'Cloud registries such as Amazon ECR can cost money. We look at the prices in Stage 7.']],
      ['Before you push', ['Is there a password in it? Look with `docker history` and `docker run --rm IMAGE ls -la`.', 'Does it run as a normal user?', 'Is the base image fresh? Build again from time to time, to get security updates.', 'Tools such as Trivy look for known security holes. More about this in Stage 11.']],
      ['Clean up without tears', ['`docker system df` shows what needs the space.', '`docker image prune` deletes images without a name. This is safe.', '`docker system prune -a` deletes **all** images that no container uses.', 'Be very careful with `--volumes`. Data that is not in use now may still be important.']]
    ],
    analogy: 'A registry is a **library**. The repository is the title of a book, and the tag is the edition. The digest is the fingerprint of one exact print. `push` puts a copy on the shelf, and `pull` borrows one. Do not leave your bank card in a book that you give away.',
    diagram: { title: 'From your server to another one', type: 'flow', items: [['docker build', 'chaicart:1.1'], ['docker tag', 'Add the address'], ['docker push', 'To the registry'], ['Registry', 'Keeps each version'], ['docker pull', 'On the other server']] },
    commandIntro: 'You need the image `chaicart:1.1`. The registry in this lesson runs on your own server and is open only for this server.',
    commands: [
      c('Start your own registry', 'docker run -d --name registry -p 127.0.0.1:5000:5000 registry:3', [['registry:3', 'The free registry program'], ['127.0.0.1:5000', 'It has no password. So only this server may reach it']], '6d8f0a2c4e6b8d0f2a4c6e8b0d2f4a6c8e0b2d4f6a8c0e2b4d6f8a0c2e4b6d8f', { sample: true, note: 'Before the ID you see the download.' }),
      c('Add the address to the name', 'docker tag chaicart:1.1 localhost:5000/chaicart:1.1', [['tag OLD NEW', 'One more name for the same image'], ['localhost:5000/', 'The address of the registry']], QUIET),
      c('Send it', 'docker push localhost:5000/chaicart:1.1', [['push', 'Sends only layers that are missing there']], 'The push refers to repository [localhost:5000/chaicart]\n4a6c8e0b2d4f: Pushed\n8c0e2b4d6f8a: Pushed\n1.1: digest: sha256:c0ffee... size: 2841', { sample: true, note: 'Shortened. Your numbers are different.' }),
      c('What is in the registry?', 'curl -s http://localhost:5000/v2/_catalog', [['/v2/_catalog', 'The registry has a web API']], '{"repositories":["chaicart"]}'),
      c('Which versions are there?', 'curl -s http://localhost:5000/v2/chaicart/tags/list', [['tags/list', 'All tags of one repository']], '{"name":"chaicart","tags":["1.1"]}'),
      c('Delete the local names, as if this were another server', 'docker rmi localhost:5000/chaicart:1.1', [['rmi', 'Removes an image or one of its names'], ['Untagged', 'Only this name is gone. The other name still holds the image']], 'Untagged: localhost:5000/chaicart:1.1', { sample: true, note: 'The real command prints one more line, with the digest.' }),
      c('Get it back from the registry', 'docker pull -q localhost:5000/chaicart:1.1', [['pull', 'Downloads the image'], ['-q', 'Prints only the name']], 'localhost:5000/chaicart:1.1'),
      c('How much space does Docker use?', 'docker system df', [['ACTIVE', 'Used by containers'], ['RECLAIMABLE', 'What you could free']], 'TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE\nImages          4         2         523.4MB   412.7MB (78%)\nContainers      2         1         63B       0B (0%)\nLocal Volumes   2         1         47.9MB    0B (0%)\nBuild Cache     12        0         31.2MB    31.2MB', S),
      c('Delete images without a name', 'docker image prune -f', [['image prune', 'Only images that have no name and no container'], ['-f', 'Does not ask first']], 'Total reclaimed space: 0B')
    ],
    errors: [
      ['"push access denied" or "denied: requested access to the resource is denied"', 'The name has no user name, the wrong one, or you are not logged in.', '`docker login`, then `docker tag chaicart:1.1 YOURNAME/chaicart:1.1`.'],
      ['"connect: connection refused" on port 5000', 'The registry container is not running.', '`docker start registry`'],
      ['"server gave HTTP response to HTTPS client"', 'Docker wants HTTPS for every registry that is not on `localhost`.', 'Give the registry a certificate, or use Docker Hub or `ghcr.io`.'],
      ['"image is being used by stopped container"', 'An old container still needs it.', 'Remove the container first: `docker rm NAME`.'],
      ['"no space left on device"', 'Old images, logs and the build cache filled the disk.', 'Look with `docker system df`, then prune. Do not start with volumes.']
    ],
    task: { intro: 'Bring your image to a registry, and clean up.', steps: ['Do the steps of the lesson with your own registry.', 'Build version 1.2 with a small change, and push it. Which layers say "Layer already exists"?', 'Start a container from the registry image, and read the menu.', 'Optional: open a free account at Docker Hub, check the image for secrets, and push it there. Use an access token in place of your password.', 'Run `docker system df`, then `docker image prune`. Read the question before you say yes.', 'Write into the README how a teammate gets the image.'], files: [], check: ['I can read every part of an image name', 'I checked the image for secrets before the push', 'I know which prune command can delete data'] },
    fix: { scene: 'Asha has the account `asha` at Docker Hub, and she is logged in. The push fails:', code: '$ docker push chaicart:1.1\nThe push refers to repository [docker.io/library/chaicart]\npush access denied, repository does not exist or may require authorization', ask: 'Write the command that gives the image the right name for her account. Keep the tag `1.1`.', accept: [/^docker\s+(image\s+)?tag\s+chaicart:1\.1\s+(docker\.io\/)?asha\/chaicart:1\.1$/], hint: 'Look at the word `library`. Where does her name belong?', answer: '`docker tag chaicart:1.1 asha/chaicart:1.1`', why: 'Without a user name, Docker means the official images in `library`. Asha may not write there. After the new tag, `docker push asha/chaicart:1.1` works.' },
    quiz: [
      q('What does `docker tag` do?', ['It gives an image one more name', 'It copies the image to a registry', 'It builds the image again', 'It deletes the old name'], 'Both names point to the same image ID.'),
      q('What is `localhost:5000` in `localhost:5000/chaicart:1.1`?', ['The address of the registry', 'The user name', 'The version', 'The port of the shop API'], 'A name without an address means Docker Hub.'),
      q('What identifies an image exactly?', ['Its digest', 'The tag `latest`', 'Its size', 'Its name'], 'A tag can move to another image. A digest cannot.'),
      q('Which command can delete important data?', ['`docker volume prune -a`', '`docker image prune`', '`docker images`', '`docker system df`'], 'It deletes all volumes that no container uses at this moment.')
    ],
    interview: [['How do you tag images?', 'With a version number or the Git commit, and I never use a tag again for another image. So I can always say what is running, and I can go back. For a deployment that must be exact I use the digest.'], ['How do images get from the build to the server?', 'The build pushes them to a registry, and the server pulls them. In a team a CI pipeline does this, not a person.'], ['The disk of a Docker host is full. What do you do?', 'I look with `docker system df`, and check the logs of the containers. Then I remove unused images and the build cache with prune. I do not touch volumes until I know what is in them.']],
    docs: [dk('docker-hub/repos/', 'Repositories on Docker Hub'), dk('reference/cli/docker/image/push/', 'docker push'), doc('The free registry', 'https://distribution.github.io/distribution/', 'CNCF Distribution'), doc('GitHub Container Registry', 'https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry', 'GitHub'), dk('engine/manage-resources/pruning/', 'Delete unused things')],
    videos: [vid('icEh67Lgie0', 'Docker Hub Tutorial — Push, Pull & Manage Your Images (Beginners)', 'DevOps with Prashant', 'en'), vid('CS3n6-I-SVk', 'DevOps Tutorial #50: Docker: How to Upload Image on Docker Hub | 2025 | (Hindi/Urdu)', 'The Techzeen', 'hi')],
    cards: [['Which part of `ghcr.io/asha/chaicart:1.1` is the registry?', '`ghcr.io`'], ['Tag or digest: which one can point to another image tomorrow?', 'The tag.'], ['Which command shows how much space Docker uses?', '`docker system df`'], ['What do you check before you push to a public registry?', 'That no password or private file is in the image.']]
  });
})();
