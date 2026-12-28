/* Stage 14: Go basics (optional).
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only.
   The Go in the simulator is our own small copy (js/sim-go.js, sim-gorun.js, sim-gotool.js). It was not compared with a real Go program on this computer.
   DQ.labs (in sim-14.js) prepares the simulator for each lesson. tests.html runs the commands and compares the output. */
(function () {
  const c = (goal, cmd, parts, out, more) => Object.assign({ os: 'all', goal, cmd, parts, out }, more);
  const q = (question, o, w) => ({ q: question, o, w });
  const L = note => ({ sample: true, check: true, note }), bad = note => Object.assign(note ? L(note) : {}, { fails: true });
  const doc = (title, url, by) => ({ title, url, by });
  const vid = (id, title, teacher, lang, note) => ({ id, title, teacher, lang, note });
  const go = 'The Go project', NONE = '(no message means it worked)';

  const F = {
    S14_HELLO: `// Command health will check the pages of ChaiCart.
package main

import "fmt"

func main() {
	fmt.Println("Hello from the health checker")
}
`,
    S14_UGLY: `package main
import "fmt"
func main() {
  name:="ChaiCart"
      fmt.Println( "Checking",name )
}
`,
    S14_UNUSED: `package main

import (
	"fmt"
	"os"
)

func main() {
	name := "ChaiCart"
	fmt.Println("Checking")
}
`,
    S14_VET: `package main

import "fmt"

func main() {
	fmt.Printf("%d pages checked\\n", "three")
}
`,
    S14_TYPES: `package main

import "fmt"

func main() {
	name := "chai" // Go sees: this is text
	price := 20
	open := true
	var cups int // no value yet, so it is 0

	fmt.Println(name, price, open, cups)
	fmt.Printf("%T %T %T\\n", name, price, open)
	fmt.Println(price*3, 7/2, 7.0/2)
}
`,
    S14_COUNT: `package main

import "fmt"

func main() {
	codes := []int{200, 200, 404, 200, 502}
	count := map[int]int{}
	for _, code := range codes {
		count[code]++
	}
	fmt.Println(count)

	n, ok := count[500]
	fmt.Println(n, ok)
}
`,
    S14_COPY: `package main

import "fmt"

type Item struct {
	Name  string
	Price int
}

func raiseCopy(i Item)  { i.Price += 5 }
func raiseReal(i *Item) { i.Price += 5 }

func main() {
	chai := Item{Name: "chai", Price: 20}
	raiseCopy(chai)
	fmt.Println(chai.Price)
	raiseReal(&chai)
	fmt.Println(chai.Price)
}
`,
    S14_CRASH: `package main

import "fmt"

func main() {
	menu := []string{"chai", "samosa"}
	n := 2
	fmt.Println(menu[n])
}
`,
    S14_MENU: `// Command menu finds the price of one item.
package main

import (
	"errors"
	"fmt"
	"os"
)

// Item is one thing that the shop sells.
type Item struct {
	Name  string
	Price int
}

var errNotFound = errors.New("not on the menu")

// find looks for an item by its name.
func find(menu []Item, name string) (Item, error) {
	for _, item := range menu {
		if item.Name == name {
			return item, nil
		}
	}
	return Item{}, fmt.Errorf("find %q: %w", name, errNotFound)
}

func main() {
	menu := []Item{{"chai", 20}, {"samosa", 15}}
	menu = append(menu, Item{Name: "lassi", Price: 40})

	if len(os.Args) < 2 {
		fmt.Println("items on the menu:", len(menu))
		return
	}
	item, err := find(menu, os.Args[1])
	if errors.Is(err, errNotFound) {
		fmt.Println("Sorry:", err)
		os.Exit(1)
	}
	fmt.Printf("%s costs %d rupees\\n", item.Name, item.Price)
}
`,
    S14_FIRST: `package main

import (
	"fmt"
	"net/http"
	"os"
)

func main() {
	resp, err := http.Get("http://localhost/")
	if err != nil {
		fmt.Println("DOWN:", err)
		os.Exit(1)
	}
	defer resp.Body.Close()
	fmt.Println(resp.Status)
}
`,
    S14_HEALTH1: `// Command health asks web addresses, and says if they answer.
package main

import (
	"flag"
	"fmt"
	"net/http"
	"os"
	"time"
)

// check asks one address, and gives back how long the answer took.
func check(client *http.Client, url string) (time.Duration, error) {
	start := time.Now()
	resp, err := client.Get(url)
	if err != nil {
		return 0, err
	}
	defer resp.Body.Close()
	took := time.Since(start)
	if resp.StatusCode != http.StatusOK {
		return took, fmt.Errorf("status %s", resp.Status)
	}
	return took, nil
}

func main() {
	timeout := flag.Duration("timeout", 3*time.Second, "how long to wait for one answer")
	flag.Parse()
	if flag.NArg() == 0 {
		fmt.Fprintln(os.Stderr, "usage: health [-timeout 3s] URL...")
		os.Exit(2)
	}

	client := &http.Client{Timeout: *timeout}
	failed := 0
	for _, url := range flag.Args() {
		took, err := check(client, url)
		if err != nil {
			fmt.Printf("DOWN  %s: %v\\n", url, err)
			failed++
			continue
		}
		fmt.Printf("OK    %s in %v\\n", url, took.Round(time.Millisecond))
	}
	if failed > 0 {
		os.Exit(1)
	}
}
`,
    S14_ONEBYONE: `package main

import (
	"fmt"
	"time"
)

func boil(cup int) {
	time.Sleep(200 * time.Millisecond)
	fmt.Println("cup", cup, "is ready")
}

func main() {
	start := time.Now()
	for cup := range 3 {
		boil(cup)
	}
	fmt.Println("all in", time.Since(start).Round(100*time.Millisecond))
}
`,
    S14_LOST: `package main

import (
	"fmt"
	"time"
)

func boil(cup int) {
	time.Sleep(200 * time.Millisecond)
	fmt.Println("cup", cup, "is ready")
}

func main() {
	start := time.Now()
	for cup := range 3 {
		go boil(cup)
	}
	fmt.Println("all in", time.Since(start).Round(100*time.Millisecond))
}
`,
    S14_WAIT: `package main

import (
	"fmt"
	"sync"
	"time"
)

func boil(cup int) string {
	time.Sleep(200 * time.Millisecond)
	return fmt.Sprintf("cup %d is ready", cup)
}

func main() {
	start := time.Now()
	ready := make([]string, 3)
	var wg sync.WaitGroup
	for cup := range 3 {
		wg.Go(func() { ready[cup] = boil(cup) })
	}
	wg.Wait()
	for _, text := range ready {
		fmt.Println(text)
	}
	fmt.Println("all in", time.Since(start).Round(100*time.Millisecond))
}
`,
    S14_CHAN: `package main

import (
	"fmt"
	"time"
)

func main() {
	order := make(chan string)
	go func() {
		time.Sleep(300 * time.Millisecond)
		order <- "one masala chai"
	}()

	select {
	case text := <-order:
		fmt.Println("got:", text)
	case <-time.After(100 * time.Millisecond):
		fmt.Println("too slow, I stop waiting")
	}
}
`,
    S14_DEAD: `package main

import "fmt"

func main() {
	order := make(chan string)
	order <- "one chai"
	fmt.Println(<-order)
}
`,
    S14_HEALTH2: `// Command health asks web addresses, and says if they answer.
package main

import (
	"flag"
	"fmt"
	"net/http"
	"os"
	"sync"
	"time"
)

var version = "dev"

// result is the answer of one address.
type result struct {
	url  string
	took time.Duration
	err  error
}

// check asks one address, and gives back how long the answer took.
func check(client *http.Client, url string) (time.Duration, error) {
	start := time.Now()
	resp, err := client.Get(url)
	if err != nil {
		return 0, err
	}
	defer resp.Body.Close()
	took := time.Since(start)
	if resp.StatusCode != http.StatusOK {
		return took, fmt.Errorf("status %s", resp.Status)
	}
	return took, nil
}

// checkAll asks all addresses, but never more than limit at the same time.
func checkAll(client *http.Client, urls []string, limit int) []result {
	results := make([]result, len(urls))
	slots := make(chan struct{}, limit)
	var wg sync.WaitGroup
	for i, url := range urls {
		wg.Go(func() {
			slots <- struct{}{}
			defer func() { <-slots }()
			took, err := check(client, url)
			results[i] = result{url, took, err}
		})
	}
	wg.Wait()
	return results
}

func main() {
	timeout := flag.Duration("timeout", 3*time.Second, "how long to wait for one answer")
	limit := flag.Int("limit", 5, "how many addresses at the same time")
	show := flag.Bool("version", false, "print the version, and stop")
	flag.Parse()
	if *show {
		fmt.Println("health", version)
		return
	}
	if flag.NArg() == 0 || *limit < 1 {
		fmt.Fprintln(os.Stderr, "usage: health [-timeout 3s] [-limit 5] URL...")
		os.Exit(2)
	}

	start := time.Now()
	failed := 0
	for _, r := range checkAll(&http.Client{Timeout: *timeout}, flag.Args(), *limit) {
		if r.err != nil {
			fmt.Printf("DOWN  %s: %v\\n", r.url, r.err)
			failed++
			continue
		}
		fmt.Printf("OK    %s in %v\\n", r.url, r.took.Round(time.Millisecond))
	}
	fmt.Printf("%d of %d are down, in %v\\n", failed, flag.NArg(), time.Since(start).Round(time.Millisecond))
	if failed > 0 {
		os.Exit(1)
	}
}
`,
    S14_TEST: `package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestCheck(t *testing.T) {
	tests := []struct {
		name   string
		status int
		wantOK bool
	}{
		{"page is there", 200, true},
		{"page is missing", 404, false},
		{"server is ill", 503, false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				w.WriteHeader(tt.status)
			}))
			defer srv.Close()

			_, err := check(srv.Client(), srv.URL)
			if (err == nil) != tt.wantOK {
				t.Errorf("check() error = %v, want ok = %v", err, tt.wantOK)
			}
		})
	}
}

func TestCheckGivesUp(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		time.Sleep(200 * time.Millisecond)
	}))
	defer srv.Close()

	client := &http.Client{Timeout: 50 * time.Millisecond}
	if _, err := check(client, srv.URL); err == nil {
		t.Fatal("the server is too slow, but check() gave no error")
	}
}
`,
    S14_DOCKERFILE: `FROM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod *.go ./
ARG VERSION=dev
RUN CGO_ENABLED=0 go build -ldflags "-s -w -X main.version=$VERSION" -o /health .

FROM scratch
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY --from=build /health /health
USER 65534
ENTRYPOINT ["/health"]
`,
    S14_PIPELINE: `name: health
on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-go@v7
        with:
          go-version-file: go.mod
      - name: Format
        run: test -z "$(gofmt -l .)"
      - run: go vet ./...
      - run: go test -cover ./...
      - run: CGO_ENABLED=0 go build -o health .
`
  };
  DQ.stageFiles = Object.assign(DQ.stageFiles || {}, F);
  const make = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text.trimEnd() + '\nEOF';
  const FREE = '**Everything in this lesson is free.** Go is free and open.', PRETEND = 'The Go in our simulator is a small copy. It knows only a part of the language and of the packages. Messages that start with "simulator:" come from us, not from Go. On your practice server you have the real one.';

  DQ.lessons.push(
  { id: '14-1', stage: 14, minutes: 40, title: 'Install Go and build your first program',
    goal: 'Install Go safely, run a small program, and build one file that works alone.',
    why: ['Asha copies `healthcheck.py` to a small server, and it does not start: no Python there. A Go program is **one file**. Copy it, start it, done.', 'Docker, Kubernetes, Terraform and Prometheus are written in Go. If you can read a little Go, you understand their error messages better.'],
    terms: [['Go', 'A programming language from Google, public since 2009. Small, fast, and made for servers.'], ['Compile', 'To turn your text into a program for the machine, before it runs.'], ['Binary', 'The finished program file. It needs no source code.'], ['Package', 'A folder with Go files that belong together. A program always has the package `main`.'], ['Module', 'Your whole project. The file `go.mod` gives its name and its Go version.'], ['Standard library', 'The packages that come with Go, for example `fmt` for text and `net/http` for the web.'], ['gofmt', 'The tool that gives all Go code the same look.'], ['PATH', 'The list of folders in which the shell looks for programs.']],
    explain: [
      ['Compiled, not read line by line', ['Python reads your file each time it runs. Go **compiles** it once, and then you have a finished program.', 'So many mistakes are found before the program starts: wrong names, wrong types, things that you never use.', 'The price: you need one file for each kind of computer. Go can build all of them on your laptop. You see this in lesson 14-5.']],
      ['The smallest program', ['`package main` says: this is a program, not a part for others.', '`import "fmt"` brings in a package that prints text.', '`func main()` is where the program starts. The curly brackets hold what it does.', 'Names from other packages start with a big letter: `fmt.Println`.']],
      ['go run or go build?', ['`go run .` compiles into a hidden folder, and starts the program. Good while you try things.', '`go build` puts the finished file into your folder. This is the file that you copy to a server.']],
      ['Go is strict, and that helps', ['An import or a variable that you never use is an **error**, not a warning.', '`go fmt` decides how the code looks. So nobody argues about spaces.', '`go vet` finds mistakes that compile, but are surely wrong.']],
      ['About the simulator', [PRETEND]],
      ['What it costs: read this first', [FREE, 'The download is about 71 MB. Unpacked, Go needs about 250 MB on the disk.', 'Our file is for a normal PC (`amd64`). If your practice server runs on a Mac with an Apple chip, take the file with `arm64` from the page https://go.dev/dl/. Its number is different too.']]
    ],
    analogy: 'Python is a **recipe** that a cook reads aloud each time. You need the recipe and the cook. Go is a **ready lunch box**: you cook once at home, and then you can eat it everywhere, without a kitchen.',
    diagram: { title: 'From text to program', type: 'flow', items: [['main.go', 'Your text'], ['go vet', 'Looks for mistakes'], ['go build', 'Compiles'], ['health', 'One finished file'], ['Server', 'Copy and start']] },
    commandIntro: 'Work on your practice server. These steps are the ones from the official install page.',
    commands: [
      c('Load Go, and check the file', 'cd ~\ncurl -fsSLO https://go.dev/dl/go1.27.5.linux-amd64.tar.gz\necho "174b28eaedab04ef98bf14ee72d24122d14f66fcde618c76028b61d9f88fff91  go1.27.5.linux-amd64.tar.gz" | sha256sum -c', [['curl -fsSLO', 'Follows links, and keeps the name of the file'], ['sha256sum -c', 'Compares the file with the number from https://go.dev/dl/. Two spaces stand before the name']], 'go1.27.5.linux-amd64.tar.gz: OK', L('There can be a newer version when you read this. Then take its name and its number from the page.')),
      c('Unpack it', 'sudo rm -rf /usr/local/go\nsudo tar -C /usr/local -xzf go1.27.5.linux-amd64.tar.gz\nrm go1.27.5.linux-amd64.tar.gz', [['rm -rf /usr/local/go', 'Takes an old Go away. Never unpack a new one over an old one. Read the path twice before you press Enter!'], ['tar -C /usr/local', 'Unpacks in this folder']], NONE),
      c('Tell the shell where Go is', "echo 'export PATH=$PATH:/usr/local/go/bin' >> ~/.profile\nsource ~/.profile\ngo version", [['>> ~/.profile', 'Adds one line at the end. So it also works after the next login'], ["'...'", 'Single quotes: `$PATH` is written as it is'], ['source', 'Reads the file now']], 'go version go1.27.5 linux/amd64'),
      c('Start a project', 'mkdir -p ~/health && cd ~/health\ngo mod init example.com/health\ncat go.mod', [['go mod init', 'Makes the file `go.mod`'], ['example.com/health', 'The name of the module. Real projects use their address, for example github.com/YOUR-NAME/health'], ['go 1.26.0', 'The oldest Go that can build it. New projects start one version lower, so that more people can use them']], 'module example.com/health\n\ngo 1.26.0\ngo: creating new go.mod: module example.com/health'),
      c('Write and run the first program', make('main.go', F.S14_HELLO) + '\ngo run .', [['//', 'A comment. The computer ignores it'], ['go run .', 'The point means: the package in this folder']], 'Hello from the health checker'),
      c('Build the finished file', 'go build\nls -l health\n./health\nfile health', [['go build', 'The file gets the last part of the name of the module'], ['2.3 MB', 'Bigger than a script, because everything is inside'], ['statically linked', 'It needs no other files from the system']], '-rwxr-xr-x 1 vagrant vagrant 2391426 Dec 28 00:15 health\nHello from the health checker\nhealth: ELF 64-bit LSB executable, x86-64, version 1 (SYSV), statically linked', L('Your size and time are a little different.')),
      c('Let Go clean up your code', make('main.go', F.S14_UGLY) + '\ngo fmt\ncat main.go', [['go fmt', 'Prints the names of the files that it changed']], 'main.go\npackage main\n\nimport "fmt"\n\nfunc main() {\n\tname := "ChaiCart"\n\tfmt.Println("Checking", name)\n}'),
      c('Go refuses what you do not use', make('main.go', F.S14_UNUSED) + '\ngo build', [['./main.go:5:2', 'File, line, column. Go there first'], ['imported and not used', 'Delete the import, or use it'], ['declared and not used', 'The same for a variable']], '# example.com/health\n./main.go:5:2: "os" imported and not used\n./main.go:9:2: declared and not used: name', bad()),
      c('Find a mistake that compiles', make('main.go', F.S14_VET) + '\ngo run .\ngo vet', [['%d', 'Wants a whole number, but gets a text'], ['go run', 'Runs, and prints nonsense'], ['go vet', 'Says exactly what is wrong']], '%!d(string=three) pages checked\n# example.com/health\n./main.go:6:2: fmt.Printf format %d has arg "three" of wrong type string', bad('The second number after the file name can be different.'))
    ],
    errors: [
      ['go: command not found', 'The folder of Go is not in the PATH.', 'Add the line to `~/.profile`, and run `source ~/.profile`. Look with `echo $PATH`.'],
      ['go: go.mod file not found in current directory or any parent directory', 'You are in the wrong folder, or there is no module yet.', '`cd` into the project, or `go mod init example.com/NAME`.'],
      ['"os" imported and not used', 'You import a package that you do not use.', 'Delete the line. Many editors do it when you save.'],
      ['declared and not used: name', 'A variable has a value, but nobody reads it.', 'Use it or delete it.'],
      ['undefined: fmt.println (but have Println)', 'Names from packages start with a big letter.', '`fmt.Println`'],
      ['sha256sum: WARNING: 1 computed checksum did NOT match', 'The file is broken, or it is another file.', 'Delete it, and load it again. Do not unpack it.']
    ],
    task: { intro: 'Your own first Go program.', steps: ['Install Go, and check the number of the file.', 'Make the module `example.com/health`.', 'Write a program that prints your name and today\'s goal.', 'Build it, and copy only the binary into `/tmp`. Does it run there?', 'Break something on purpose: delete a bracket, or import something that you do not need. Read the message.', 'Run `go fmt` and `go vet` before you stop.'], files: [['main.go', F.S14_HELLO]], check: ['`go version` works in a new terminal.', 'The binary runs outside the folder of the project.', '`go vet` prints nothing.'] },
    fix: { scene: 'Ravi wants to print the version of the shop. Go says: `undefined: fmt.println`.', code: 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.println("shop 1.0")\n}', ask: 'Write the line correctly.', accept: ['^\\s*fmt\\.Println\\(\\s*"shop 1\\.0"\\s*\\)\\s*;?\\s*$'], hint: 'What do names from other packages start with?', answer: 'fmt.Println("shop 1.0")', why: 'In Go, a big first letter means: others may use this name. A small one means: only for this package.' },
    quiz: [
      q('What do you need on the server to run a finished Go program?', ['Only the binary for this kind of system', 'Go and the source code', 'Python', 'The file go.mod'], 'Everything is inside the one file.'),
      q('What does `go run .` do?', ['It compiles the program and starts it', 'It only checks the spelling', 'It installs Go', 'It puts the program on a server'], 'With `go build` you get the file to keep.'),
      q('You import a package, but never use it. What happens?', ['Go refuses to compile', 'Nothing', 'A small warning', 'The program is slower'], 'Go is strict about this.'),
      q('Why do you compare the SHA-256 number?', ['To see that the file is complete and the right one', 'To make the file smaller', 'To make Go faster', 'To get a licence'], 'The right number stands on the official page.')
    ],
    interview: [['Why are many DevOps tools written in Go?', 'You get one file without other needs, it starts fast, it uses little memory, and it can do many things at the same time. Building for other systems is easy.'], ['What is the difference between `go build` and `go run`?', 'Both compile. `go run` starts the program from a hidden folder. `go build` leaves the binary for you.'], ['What do gofmt and go vet do?', '`gofmt` gives all code the same look. `go vet` finds code that compiles but is probably wrong, for example a wrong sign in Printf.']],
    docs: [doc('Download and install', 'https://go.dev/doc/install', go), doc('Tutorial: get started with Go', 'https://go.dev/doc/tutorial/getting-started', go), doc('A Tour of Go', 'https://go.dev/tour/', go), doc('go.mod file reference', 'https://go.dev/doc/modules/gomod-ref', go)],
    videos: [vid('yyUHQIec83I', 'Golang Tutorial for Beginners | Full Go Course', 'TechWorld with Nana', 'en'), vid('8WAasmPwKuU', 'Learn how to write Go program in just 15 minutes | Golang Hindi Tutorial | 2021', 'Mukesh Joshi', 'hi', 'From 2021. The program is still the same, but take the newest Go version.')],
    cards: [['What is in `go.mod`?', 'The name of the module and the Go version.'], ['`go run .` or `go build`?', 'run: try it now. build: keep the finished file.'], ['What does a big first letter mean in Go?', 'Other packages may use this name.'], ['What happens with an unused import?', 'Go does not compile.']]
  },
  { id: '14-2', stage: 14, minutes: 50, title: 'Values, lists, structs and errors',
    goal: 'Read and write simple Go: variables, slices, maps, structs, functions, and the way Go handles errors.',
    why: ['Before Asha can check the shop, she must know the building blocks. Go has only a few of them. That is its charm.', 'One of them is special: in Go, an error is a normal value that you must look at. This makes programs for servers safer.'],
    terms: [['Type', 'What kind of value it is: text (`string`), whole number (`int`), yes or no (`bool`).'], ['Slice', 'A list that can grow, for example `[]string`.'], ['Map', 'Pairs of key and value, like a phone book.'], ['Struct', 'Several values with names in one box, for example an item with name and price.'], ['Zero value', 'What a variable has before you give it something: 0, empty text, false or nil.'], ['Pointer', 'The address of a value. `&x` takes the address, `*T` is the type "address of a T".'], ['nil', 'Nothing. An error that is nil means: all is good.'], ['Panic', 'The program stops at once, because something impossible happened.']],
    explain: [
      ['Variables', ['`price := 20` makes a new variable. Go finds the type alone.', '`price = 25` changes it. Without the colon!', '`var cups int` makes one without a value. It starts with its zero value, here 0.', 'A type never changes. A number does not become a text by itself.']],
      ['Lists and pairs', ['`[]int{200, 404}` is a slice. The first place has the number **0**.', '`append` gives you a longer slice. You must keep the result: `menu = append(menu, x)`.', '`for i, x := range list` goes through all. If you do not need the number, write `_`.', 'A map that does not know the key gives the zero value. With `v, ok := m[key]` you see the difference.']],
      ['Structs, copies and pointers', ['If you give a struct to a function, the function gets a **copy**. Changes are lost.', 'With a pointer it works on the real one.', 'Rule for the start: a pointer if the function shall change something, otherwise a copy.']],
      ['Errors are values', ['A function that can fail gives back two things: the result and an `error`.', 'You will write `if err != nil` very often. That is normal in Go.', '`fmt.Errorf("find %q: %w", name, err)` puts more words around an error. The `%w` keeps the old one inside, and `errors.Is` finds it again.', 'Panic is only for mistakes in the program, not for a missing file or a server that is down.']],
      ['What do these letters mean?', ['`%s` text, `%d` whole number, `%v` any value, `%q` text in quotes, `%T` the type, `\\n` a new line.', '`7/2` is **3**, because both are whole numbers. `7.0/2` is 3.5.']],
      ['What it costs: read this first', [FREE, 'You need no internet after Go is installed.', PRETEND]]
    ],
    analogy: 'A struct is a **printed form**: each field has a name, and only the right thing fits in. If you give a photocopy to your colleague, your own form does not change. A pointer is the note "the form lies in drawer 3". Then your colleague writes on the real one.',
    diagram: { title: 'A function that can fail', type: 'flow', items: [['find(menu, "tea")', 'Call'], ['Item, error', 'Two answers'], ['err != nil ?', 'Look first'], ['yes', 'Say it, and stop'], ['no', 'Use the item']] },
    commandIntro: 'Small files for practice go into `~/try`. A single file needs no module.',
    commands: [
      c('Variables and types', 'mkdir -p ~/try && cd ~/try\n' + make('types.go', F.S14_TYPES) + '\ngo run types.go', [[':=', 'New variable. Go finds the type'], ['%T', 'Prints the type'], ['7/2', 'Whole numbers: the rest is thrown away']], 'chai 20 true 0\nstring int bool\n60 3 3.5'),
      c('Count with a map', make('count.go', F.S14_COUNT) + '\ngo run count.go', [['map[int]int', 'From number to number: status code, how often'], ['_', 'I do not need the place in the list'], ['count[code]++', 'A new key starts with 0'], ['0 false', 'The key 500 is not there']], 'map[200:3 404:1 502:1]\n0 false'),
      c('Copy or original?', make('copy.go', F.S14_COPY) + '\ngo run copy.go', [['i Item', 'Gets a copy. The change is lost'], ['i *Item', 'Gets the address, and changes the real one'], ['&chai', 'The address of chai']], '20\n25'),
      c('A place that does not exist', make('crash.go', F.S14_CRASH) + '\ngo run crash.go', [['index out of range [2] with length 2', 'Two items have the places 0 and 1'], ['crash.go:8', 'This line did it'], ['exit status 2', 'The program ended with 2']], 'panic: runtime error: index out of range [2] with length 2\n\ngoroutine 1 [running]:\nmain.main()\n\t/home/vagrant/try/crash.go:8 +0x1d\nexit status 2', bad('The paths and the number at the end are different.')),
      c('A small program with errors', 'mkdir -p ~/menu && cd ~/menu\ngo mod init example.com/menu 2> /dev/null\n' + make('main.go', F.S14_MENU) + '\ngo run .\ngo run . lassi', [['find(...) (Item, error)', 'Two results'], ['return item, nil', 'Found, no error'], ['os.Args[1]', 'The first word after the program']], 'items on the menu: 3\nlassi costs 40 rupees'),
      c('Ask for something that is not there', 'go run . pizza', [['find "pizza"', 'What did we try?'], ['not on the menu', 'Why did it fail?'], ['os.Exit(1)', 'Other programs see: it failed']], 'Sorry: find "pizza": not on the menu\nexit status 1', bad()),
      c('Check the look and the code', 'gofmt -l .\ngo vet', [['gofmt -l', 'Lists files that are not tidy. Nothing is good'], ['go vet', 'Nothing is good']], NONE)
    ],
    errors: [
      ['no new variables on left side of :=', 'All these variables exist already.', 'Take `=` without the colon.'],
      ['cannot use "20" (untyped string constant) as int value in assignment', 'A text does not fit into a number.', 'Write the number without quotes, or use `strconv.Atoi`.'],
      ['panic: runtime error: index out of range [2] with length 2', 'You ask for a place after the end.', 'The last place is `len(list)-1`. Better: use `range`.'],
      ['panic: assignment to entry in nil map', 'You wrote `var m map[string]int` and then wrote into it.', '`m := map[string]int{}`'],
      ['invalid memory address or nil pointer dereference', 'You use a pointer that points to nothing.', 'Check `err` first, before you use the result.'],
      ['missing return', 'The function promises a value, but one way ends without it.', 'Add a `return` at the end.']
    ],
    task: { intro: 'Make the menu yours.', steps: ['Add two more items, and one more field, for example `Vegan bool`.', 'Write a function `total(menu []Item) int` that adds all prices.', 'Print each item in one line, with `range`.', 'Try a word that is not there. Look at the code with `echo $?`.', 'Write into `find` a wrong type on purpose. What does Go say?', 'Run `go fmt` and `go vet`.'], files: [['main.go', F.S14_MENU]], check: ['`go run . chai` prints a price.', '`go run . pizza` says sorry, and ends with an error.', 'You can explain copy and pointer with the form in the drawer.'] },
    fix: { scene: 'Ravi says: "My program says that pizza costs 0 rupees!"', code: 'item, _ := find(menu, "pizza")\nfmt.Println("price:", item.Price)', ask: 'What is wrong?', pick: ['The error is thrown away with _, so nobody sees that nothing was found', 'Price must be a text', 'The map is nil', 'fmt.Println cannot print numbers'], hint: 'What is the second result of `find`?', answer: 'Keep the error: `item, err := find(menu, "pizza")`, and look at it: `if err != nil { ... }`.', why: 'Without an item you get the zero value: price 0. It looks like an answer, but it is none. Never throw away an error without a good reason.' },
    quiz: [
      q('What does `7/2` give in Go?', ['3', '3.5', '4', 'An error'], 'Both are whole numbers, so the result is one too.'),
      q('What does `err != nil` mean?', ['Something went wrong', 'Everything is good', 'The variable is new', 'The list is empty'], '`nil` means: no error.'),
      q('A function shall change your struct. What do you give to it?', ['Its address, with &', 'A copy', 'Its name as text', 'A map'], 'A copy changes, but the original stays.'),
      q('What is the first place in a slice?', ['0', '1', '-1', 'It depends on the length'], 'So the last one is the length minus 1.')
    ],
    interview: [['How does Go handle errors?', 'A function gives back an error as its last result. The caller checks `if err != nil`. With `%w` you add words and keep the cause, and `errors.Is` finds it.'], ['Slice, map, struct: what are they?', 'A slice is a list that can grow, a map holds pairs of key and value, a struct puts values with names together.'], ['When do you use a pointer?', 'When a function must change the value, or when the value is big and a copy would be expensive.']],
    docs: [doc('A Tour of Go', 'https://go.dev/tour/', go), doc('Go by Example', 'https://gobyexample.com/', 'Mark McGranaghan and Eli Bendersky'), doc('Error handling and Go', 'https://go.dev/blog/error-handling-and-go', go), doc('Effective Go', 'https://go.dev/doc/effective_go', go)],
    videos: [vid('un6ZyFkqFKo', 'Go Programming – Golang Course with Bonus Projects', 'freeCodeCamp.org', 'en'), vid('Lxw3Cru9BBU', 'function & struct | #7 | Golang Tutorial in Hindi', 'Code Improve', 'hi')],
    cards: [['`:=` or `=`?', ':= makes a new variable, = changes an old one.'], ['What gives a map for a key that is not there?', 'The zero value. With `v, ok :=` you see the difference.'], ['What does `%w` in Errorf do?', 'It keeps the old error inside the new one.'], ['What happens to a struct that you give to a function?', 'The function gets a copy.']]
  },
  { id: '14-3', stage: 14, minutes: 50, title: 'A health checker for the web',
    goal: 'Write a program that asks web addresses, waits only a short time, and tells other programs if something is down.',
    why: ['"Is the shop up?" Meera asks this ten times a day. A small program can answer it: in a script, in a pipeline, or each minute with a timer.', 'It must do three things well: say clearly what is wrong, never hang, and end with the right exit code.'],
    terms: [['HTTP client', 'The part of a program that asks web servers.'], ['Timeout', 'How long you wait before you give up.'], ['Status code', 'The number of the answer: 200 good, 404 not found, 500 broken.'], ['Exit code', 'The number with which a program ends. 0 means good.'], ['Flag', 'An option of a program, for example `-timeout 1s`.'], ['defer', 'Do this at the end of the function, whatever happens.'], ['stderr', 'The second output of a program, for messages to people.'], ['Duration', 'A length of time in Go, for example `3*time.Second`.']],
    explain: [
      ['One question to a server', ['`http.Get(url)` gives back an answer and an error.', 'The error is only there if there was **no answer**: wrong name, closed port, too slow.', 'A 404 or 500 is an answer! `err` is nil then. So you must also look at `resp.StatusCode`.']],
      ['Never without a timeout', ['`http.Get` waits as long as the server wants. One sick server, and your program hangs forever.', '`&http.Client{Timeout: 3 * time.Second}` gives up after three seconds.', 'This is one of the most frequent mistakes in Go programs.']],
      ['Close the door behind you', ['`defer resp.Body.Close()` closes the connection at the end of the function.', 'Write it directly after the check of the error. Before it, `resp` can be nil.', 'Without it, a program that runs for days has more and more open connections.']],
      ['Exit codes speak to programs', ['0: all is good. 1: something is down. 2: wrong use of the program.', 'So `health ... || echo "Call Meera"` works in each script, and a pipeline becomes red by itself.', '`os.Exit` stops at once. What you wrote with `defer` is **not** done then. So use it only in `main`.']],
      ['Small functions', ['`check` knows nothing about printing. It gives back a time and an error.', 'So you can test it alone, and use it for many addresses at the same time. You do both in the next lessons.']],
      ['What it costs: read this first', [FREE, 'Ask only your own servers, and not each second. A checker that asks strangers a thousand times is an attack.', PRETEND]]
    ],
    analogy: 'The checker is a **night guard** with a list of doors. He knocks at each door and waits, but only a short time. Then he writes: open, closed, or nobody answers. In the morning the boss looks only at the lamp on his desk: green or red. That is the exit code.',
    diagram: { title: 'What can happen to one address', type: 'layers', items: [['200', 'OK, with the time'], ['404, 500, 503', 'There is an answer, but a bad one'], ['connection refused', 'The computer is there, the program is not'], ['no such host', 'The name is wrong'], ['timeout', 'Nobody answers in time']] },
    commandIntro: 'Nginx from Stage 2 runs on your practice server. If not: `sudo apt install -y nginx`.',
    commands: [
      c('One question', 'cd ~/try\n' + make('first.go', F.S14_FIRST) + '\ngo run first.go', [['http.Get', 'Asks, and waits for the answer'], ['defer', 'Closes the answer at the end of main'], ['resp.Status', 'Number and words']], '200 OK'),
      c('The real health checker', 'cd ~/health\n' + make('main.go', F.S14_HEALTH1) + '\ngofmt -l .\ngo vet\ngo build\n./health http://localhost/', [['flag.Duration', 'An option with a time, its normal value and a help text'], ['*timeout', 'A flag is a pointer. The star reads the value'], ['took.Round', 'Nobody needs nanoseconds']], 'OK    http://localhost/ in 5ms', L('Your time is different.')),
      c('Three addresses, two problems', './health http://localhost/ http://localhost/nothing http://localhost:9999/', [['status 404 Not Found', 'The server answers, but the page is missing'], ['connection refused', 'Nobody listens on this port'], ['continue', 'One bad address does not stop the list']], 'OK    http://localhost/ in 5ms\nDOWN  http://localhost/nothing: status 404 Not Found\nDOWN  http://localhost:9999/: Get "http://localhost:9999/": dial tcp 127.0.0.1:9999: connect: connection refused', bad('Your time is different.')),
      c('Use the exit code', './health http://localhost:9999/ > /dev/null || echo "Something is down. Call Meera!"', [['> /dev/null', 'Do not show the text'], ['||', 'Only if the program ended with an error']], 'Something is down. Call Meera!'),
      c('A server that never answers', './health -timeout 1s http://10.255.255.1/', [['10.255.255.1', 'An address where normally nobody lives'], ['-timeout 1s', 'After one second we give up'], ['Client.Timeout exceeded', 'Our own limit ended it']], 'DOWN  http://10.255.255.1/: Get "http://10.255.255.1/": context deadline exceeded (Client.Timeout exceeded while awaiting headers)', bad('A real Go can also write `i/o timeout`.')),
      c('Help comes for free', './health -h', [['-h', 'The package `flag` writes the help from your texts']], 'Usage of ./health:\n  -timeout duration\n    \thow long to wait for one answer (default 3s)'),
      c('No address at all', './health\necho "code: $?"', [['usage:', 'Goes to stderr, so it never lands in a result file'], ['code: 2', 'Used the wrong way']], 'code: 2\nusage: health [-timeout 3s] URL...'),
      c('Let the computer ask each five minutes', 'mkdir -p ~/bin && cp health ~/bin/\n(crontab -l 2>/dev/null; echo "*/5 * * * * $HOME/bin/health http://localhost/ >> $HOME/health.log 2>&1") | crontab -\ncrontab -l', [['*/5', 'Each five minutes'], ['$HOME/bin/health', 'Cron does not know your PATH. Write the whole path'], ['crontab -l', 'Prints the jobs that you have already, so that you keep them'], ['crontab -', 'Saves the whole list']], '*/5 * * * * /home/vagrant/bin/health http://localhost/ >> /home/vagrant/health.log 2>&1', { note: 'If you have other jobs, you see them too.' })
    ],
    errors: [
      ['dial tcp 127.0.0.1:9999: connect: connection refused', 'Nobody listens on this port.', 'Is the service on? `systemctl status nginx`, `ss -tln`'],
      ['dial tcp: lookup shop.test: no such host', 'The name is not known.', 'Look for a typing mistake. Check with `getent hosts NAME`.'],
      ['context deadline exceeded (Client.Timeout exceeded while awaiting headers)', 'No answer in time.', 'Look at the server first. Only then think about a longer timeout.'],
      ['unsupported protocol scheme ""', 'The address has no http:// in front.', 'Write the whole address.'],
      ['invalid value "5" for flag -timeout: parse error', 'The unit is missing.', '`-timeout 5s`'],
      ['nil pointer dereference in resp.Body.Close()', 'You use `resp` before you look at the error.', 'First `if err != nil`, then `defer`.']
    ],
    task: { intro: 'Give the guard his list.', steps: ['Build the checker, and check three pages of your own.', 'Stop Nginx. What does it say? Start Nginx again.', 'Add an option `-quiet` with `flag.Bool`: print only what is down.', 'Print at the end how many are down.', 'Use the exit code in a small script.', 'Bonus: accept all codes from 200 to 299 as good.'], files: [['main.go', F.S14_HEALTH1]], check: ['A closed port gives DOWN and the code 1.', 'The program never waits longer than the timeout.', 'You can say why a 404 is not an `err`.'] },
    fix: { scene: 'The night guard of ChaiCart hangs since Tuesday. No message, no end.', code: 'resp, err := http.Get(url)\nif err != nil {\n\treturn 0, err\n}\ndefer resp.Body.Close()', ask: 'What is missing?', pick: ['A timeout: http.Get waits forever', 'The status code is not printed', 'defer stands in the wrong place', 'The address needs https'], hint: 'What if the server takes the call, but never says a word?', answer: 'Use your own client: `client := &http.Client{Timeout: 3 * time.Second}` and then `client.Get(url)`.', why: 'The normal client of Go has no limit for the whole question. Each program that asks others needs a timeout.' },
    quiz: [
      q('The server answers with 500. What is `err` after `client.Get`?', ['nil, because there was an answer', '"500"', 'A timeout', 'The program stops'], 'So you must look at `resp.StatusCode` too.'),
      q('Why does the client get a Timeout?', ['So that a sick server cannot stop us', 'So that the server is faster', 'It saves memory', 'Without it Go does not compile'], 'Without it, the program can wait forever.'),
      q('What does the exit code 0 say?', ['Everything was good', 'Nothing was found', 'The program did not start', 'Zero addresses are good'], 'Each other number means a problem.'),
      q('What does `defer resp.Body.Close()` do?', ['It closes the answer at the end of the function', 'It closes it at once', 'It waits three seconds', 'It deletes the page'], 'Write it after the check of the error.')
    ],
    interview: [['What must a good health check do?', 'Ask something that really shows that the service works, wait only a short time, say clearly what is wrong, and give an exit code or a status that other tools understand.'], ['Why is http.Get without a client dangerous?', 'The default client has no timeout. If the server never answers, the program hangs, and in a service the open connections add up.'], ['Refused, no such host, timeout: what do they tell you?', 'Refused: the computer is there, but nobody listens. No such host: the name is wrong. Timeout: nothing comes back, often a firewall or an overloaded server.']],
    docs: [doc('Package net/http', 'https://pkg.go.dev/net/http', go), doc('Package flag', 'https://pkg.go.dev/flag', go), doc('Go by Example', 'https://gobyexample.com/', 'Mark McGranaghan and Eli Bendersky')],
    videos: [vid('2v11Ym6Ct9Q', "Let's build a REST API in Go with zero dependencies!", 'kubucation', 'en', 'It shows the other side: a small web server with the same package.'), vid('KY_y9ZjBqnM', 'Full tutorial GOLANG with interesting facts + Interview questions IN HINDI', 'Go Guru', 'hi', 'A general course. We found no good short Hindi video only about the HTTP client.')],
    cards: [['Is a 404 an `err` in Go?', 'No. There was an answer. Check StatusCode.'], ['What is missing in `http.Get(url)`?', 'A timeout. Use your own `http.Client`.'], ['When does `defer` run?', 'At the end of the function. Not after `os.Exit`.'], ['Exit codes 0, 1, 2 of our checker?', 'All good, something is down, wrong use.']]
  },
  { id: '14-4', stage: 14, minutes: 50, title: 'Many things at the same time',
    goal: 'Use goroutines, WaitGroup and channels to check many addresses at once, without chaos.',
    why: ['ChaiCart now has forty pages. One after the other, with three seconds of waiting for each sick one: the check takes two minutes.', 'Go is famous for this part. Doing many things at the same time needs one small word: `go`.'],
    terms: [['Goroutine', 'A function that runs next to the others. It is very light: thousands are no problem.'], ['WaitGroup', 'A counter that waits until all goroutines are done.'], ['Channel', 'A pipe between goroutines. One puts something in, another takes it out.'], ['select', 'Waits for several channels, and takes the first one that is ready.'], ['Deadlock', 'Everybody waits for somebody, and nobody goes on.'], ['Race condition', 'Two goroutines touch the same value at the same time. The result is luck.'], ['Mutex', 'A lock. Only one goroutine may have it.'], ['Limit', 'How many work at the same time. It protects the server that you ask.']],
    explain: [
      ['One word: go', ['`boil(1)` waits until the work is finished. `go boil(1)` starts it, and goes on at once.', 'When `main` ends, everything ends. Also goroutines that are not ready!', 'So you need something that waits.']],
      ['WaitGroup', ['`wg.Go(func() { ... })` starts a goroutine and counts it. `wg.Wait()` waits until all are done.', 'In older code you see `wg.Add(1)`, `go func()` and `defer wg.Done()`. It is the same. `wg.Go` is there since Go 1.25.']],
      ['Everybody has a place of his own', ['In our example each goroutine writes only into its own place: `ready[cup]`. So nobody disturbs the others, and the order stays.', 'If several must write to the **same** value, you need a lock (`sync.Mutex`) or a channel.', 'On a real server with `gcc`, `go test -race` finds such mistakes.']],
      ['Channels', ['`order <- "chai"` puts something in. `<-order` takes it out.', 'A channel without extra room is a handover from hand to hand: both must be there.', '`make(chan string, 5)` has room for five things.', '`select` waits for the first of several channels. With `time.After` you get a time limit.']],
      ['Be polite: set a limit', ['A thousand questions at the same moment can bring a small server down. Then your health check is the problem!', 'Our trick: a channel with room for 5. Who wants to work puts something in. If it is full, he waits.']],
      ['What it costs: read this first', [FREE, 'Ask only your own servers. Start with a small limit.', PRETEND]]
    ],
    analogy: 'One cook makes three chais. Bad: boil one, wait, boil the next. Good: put **three pots** on the stove, and wait once. The WaitGroup is the kitchen clock for "all are ready". The channel is the little window between kitchen and guests. And the stove has only five places: that is the limit.',
    diagram: { title: 'checkAll', type: 'flow', items: [['List', '40 addresses'], ['go', 'One goroutine for each'], ['5 slots', 'Only five ask at once'], ['results[i]', 'Each has its own place'], ['wg.Wait()', 'All are done'], ['Print', 'In the right order']] },
    commandIntro: 'First small examples in `~/try`, then the health checker.',
    commands: [
      c('One after the other', 'cd ~/try\n' + make('one.go', F.S14_ONEBYONE) + '\ngo run one.go', [['time.Sleep', 'We pretend that boiling takes 0.2 seconds'], ['range 3', '0, 1, 2'], ['600ms', 'Three times 200']], 'cup 0 is ready\ncup 1 is ready\ncup 2 is ready\nall in 600ms'),
      c('Only add the word go', make('lost.go', F.S14_LOST) + '\ngo run lost.go', [['go boil(cup)', 'Starts it, and does not wait'], ['all in 0s', 'Fast, but no cup is ready! main was at the end first']], 'all in 0s'),
      c('Wait for all', make('wait.go', F.S14_WAIT) + '\ngofmt -l wait.go\ngo run wait.go', [['wg.Go', 'Starts and counts'], ['ready[cup]', 'Each one has its own place, so the order is right'], ['wg.Wait()', 'Goes on when all are done'], ['200ms', 'As long as the slowest one']], 'cup 0 is ready\ncup 1 is ready\ncup 2 is ready\nall in 200ms'),
      c('Wait, but not forever', make('chan.go', F.S14_CHAN) + '\ngo run chan.go', [['make(chan string)', 'A pipe for text'], ['order <- ...', 'Puts something in'], ['select', 'Takes what comes first'], ['time.After', 'Sends a message after this time']], 'too slow, I stop waiting'),
      c('A deadlock', make('dead.go', F.S14_DEAD) + '\ngo run dead.go', [['order <- "one chai"', 'Waits for a hand that takes it. But the only one here is main itself'], ['all goroutines are asleep', 'Go sees that nobody can go on']], 'fatal error: all goroutines are asleep - deadlock!\n\ngoroutine 1 [chan send]:\nmain.main()\n\t/home/vagrant/try/dead.go:7 +0x1d\nexit status 2', bad('The path and the numbers are different.')),
      c('The checker asks all at once', 'cd ~/health\n' + make('main.go', F.S14_HEALTH2) + '\ngofmt -l .\ngo vet\ngo build\n./health http://localhost/ http://localhost/nothing http://localhost:9999/', [['checkAll', 'Starts one goroutine for each address'], ['slots', 'A channel with room for 5: the limit'], ['chan struct{}', 'An empty thing. It only counts']], 'OK    http://localhost/ in 5ms\nDOWN  http://localhost/nothing: status 404 Not Found\nDOWN  http://localhost:9999/: Get "http://localhost:9999/": dial tcp 127.0.0.1:9999: connect: connection refused\n2 of 3 are down, in 5ms', bad('Your times are different.')),
      c('Feel the difference', './health -timeout 1s http://10.255.255.1/ http://10.255.255.2/ http://10.255.255.3/ | tail -n 1\n./health -limit 1 -timeout 1s http://10.255.255.1/ http://10.255.255.2/ http://10.255.255.3/ | tail -n 1', [['1s', 'Three sick servers, asked together: one second'], ['-limit 1', 'One after the other: three seconds']], '3 of 3 are down, in 1s\n3 of 3 are down, in 3s', L('Your last digits are different.'))
    ],
    errors: [
      ['fatal error: all goroutines are asleep - deadlock!', 'Everybody waits. Often nobody reads the channel, or `Done` is missing.', 'Look at the line in the message. Who should take or send there?'],
      ['The program ends, and results are missing', '`main` did not wait.', 'Use a `WaitGroup`, and call `Wait`.'],
      ['panic: send on closed channel', 'Somebody closed the channel too early.', 'Only the sender closes, and only when all are done.'],
      ['panic: sync: negative WaitGroup counter', '`Done` was called more often than `Add`.', 'Use `wg.Go`. Then you cannot count wrong.'],
      ['fatal error: concurrent map writes', 'Two goroutines write into the same map.', 'A `sync.Mutex` around it, or collect the results through a channel.'],
      ['dial tcp: socket: too many open files', 'Far too many connections at the same time.', 'Set a limit, and close each Body.']
    ],
    task: { intro: 'Make the checker fast and polite.', steps: ['Run the three examples with the pots. Say aloud why the second one prints no cup.', 'Put `checkAll` into your checker.', 'Check ten addresses of your own server with limit 1 and limit 5. Compare the times.', 'Take `wg.Wait()` out. What happens? Put it back.', 'Change `chan.go`: wait for 500 ms. What comes now?', 'Bonus: read the addresses from a file, one in each line.'], files: [['main.go', F.S14_HEALTH2]], check: ['The order of the results is always the order of the addresses.', 'The time is as long as the slowest answer, not the sum.', 'You can explain what the channel `slots` does.'] },
    fix: { scene: 'The report is always empty, but there is no error message.', code: 'var wg sync.WaitGroup\nfor i, url := range urls {\n\twg.Go(func() {\n\t\tresults[i] = ask(url)\n\t})\n}\nprint(results)', ask: 'Which line is missing before `print(results)`?', accept: ['^\\s*wg\\.Wait\\(\\s*\\)\\s*;?\\s*$'], hint: 'Who waits until the pots are ready?', answer: 'wg.Wait()', why: 'The loop only starts the work. Without `Wait`, the program prints before anybody is finished.' },
    quiz: [
      q('What does `go work()` do?', ['It starts work, and goes on at once', 'It waits until work is finished', 'It compiles work', 'It starts work after the program'], 'So something else must wait for it.'),
      q('What happens to goroutines when main ends?', ['They end too, finished or not', 'They go on in the background', 'main waits for them', 'Go starts them again'], 'That is why you need a WaitGroup.'),
      q('What is a deadlock?', ['Everybody waits, and nobody can go on', 'A very fast loop', 'A closed port', 'A lock with a password'], 'Go sees it if all goroutines sleep.'),
      q('Why does the checker have a limit?', ['So that it does not overload the server', 'Go allows only five goroutines', 'So that it is slower to read', 'Because of the licence'], 'Goroutines are cheap, but the server on the other side is not.')
    ],
    interview: [['What is a goroutine?', 'A light function that runs next to others. Go shares them over a few real threads, so thousands are possible.'], ['WaitGroup or channel?', 'A WaitGroup only waits until all are done. A channel also carries values, and can signal or limit something.'], ['How do you avoid race conditions?', 'Each goroutine has its own data, or I protect shared data with a mutex, or I send it through a channel. And I run the tests with `-race`.']],
    docs: [doc('Package sync', 'https://pkg.go.dev/sync', go), doc('Data race detector', 'https://go.dev/doc/articles/race_detector', go), doc('Package context', 'https://pkg.go.dev/context', go), doc('Go by Example', 'https://gobyexample.com/', 'Mark McGranaghan and Eli Bendersky')],
    videos: [vid('8CT5NpLJJq8', 'Go (Golang) Concurrency using go routines and Channels - Simple Tutorial', 'Golang Cafe', 'en'), vid('wiU4ssdJAfI', 'Go Concurrency Concepts - Goroutines, WaitGroups, and Channels', 'Matthew Sanabria', 'en'), vid('8uEZPaXmUEE', 'Concurrency Control in Golang: Concurrent Map Access in Go with Goroutines IN HINDI', 'Go Guru', 'hi')],
    cards: [['What does the word `go` do?', 'It starts a function, and does not wait for it.'], ['What does `wg.Wait()` do?', 'It waits until all counted goroutines are done.'], ['What does `select` do?', 'It takes the first channel that is ready.'], ['How do you limit goroutines?', 'With a channel that has room for N things.']]
  },
  { id: '14-5', stage: 14, minutes: 55, title: 'Test it, build it, ship it',
    goal: 'Write table tests, build for other systems, make a tiny Docker image, and let a pipeline check everything.',
    why: ['The checker works on your server. Now the others want it: Ravi has Windows, Meera has a Mac, and the shop has containers.', 'Before you give it away, tests must show that it does what you say. A wrong alarm checker is worse than none.'],
    terms: [['Table test', 'One test with a list of cases. A new case is one more line.'], ['httptest', 'A package that starts a small web server only for the test.'], ['Coverage', 'How much of the code the tests really run, in percent.'], ['Cross compile', 'To build a program for another system than your own.'], ['GOOS and GOARCH', 'For which system and which processor Go builds.'], ['scratch', 'The empty Docker image. There is really nothing in it.'], ['ldflags', 'Options for the last step of the build, for example to write in the version.'], ['CGO', 'The bridge from Go to code in C. We switch it off, so that the file needs nothing.']],
    explain: [
      ['Tests are normal Go', ['They live in files with `_test.go` at the end. The function starts with `Test` and gets `t *testing.T`.', '`t.Errorf` says: wrong, but go on. `t.Fatal` says: wrong, stop this test.', 'Good messages say what came, and what you wanted.']],
      ['The table', ['Each line is one case: name, input, what we want. The loop runs them all with `t.Run`.', 'If one fails, you see its name, for example `TestCheck/server_is_ill`.']],
      ['No real internet in tests', ['`httptest.NewServer` gives you a small server with an address of its own. You decide what it answers, or how slow it is.', 'So the test is fast, works on a train, and gives the same result each time.']],
      ['One laptop, all systems', ['`GOOS=windows GOARCH=amd64 go build` makes an `.exe`, also on Linux.', 'See all pairs with `go tool dist list`.', 'You can build for a Mac, but you cannot run it here. Let somebody with a Mac try it.']],
      ['The smallest image', ['Step one has Go, and builds. Step two is **empty** and gets only the finished file.', 'Empty also means: no shell, no certificates. For https you must copy the certificates.', 'Less inside means less to repair and less to attack. The price: you cannot look around with a shell in there.', 'Many teams take "distroless" images: they have certificates and a normal user, but no shell.']],
      ['What it costs: read this first', [FREE, 'The Go image for the build is about 75 MB to load. Docker is from Stage 5, the pipeline from Stage 6. **If you have not done them yet, do the tests and the builds now, and come back later for the rest.**', 'GitHub Actions is free for public repositories. Private ones have a free number of minutes each month.', PRETEND]]
    ],
    analogy: 'You send your **lunch box** to other cities. First you taste each dish (the tests). Then you pack it for the train, the plane and the bicycle (the builds). And you send only the box, not the whole kitchen (the image from scratch).',
    diagram: { title: 'The way of the program', type: 'flow', items: [['gofmt, vet', 'Tidy?'], ['go test', 'Right?'], ['go build', 'For each system'], ['FROM scratch', 'One file in an image'], ['Pipeline', 'Does all this for each change']] },
    commandIntro: 'Work in `~/health`, with the checker from lesson 14-4.',
    commands: [
      c('Write tests with a table', 'cd ~/health\n' + make('main_test.go', F.S14_TEST) + '\ngofmt -l .\ngo test -v', [['tests := []struct{...}', 'The table: name, status, what we want'], ['tt.wantOK', 'The value of this line'], ['srv.Client()', 'A client for the small test server'], ['TestCheckGivesUp', 'A slow server, and a client that waits only 50 ms. The test itself takes 0.2 s, because the test server finishes its answer before it closes']], '=== RUN   TestCheck\n=== RUN   TestCheck/page_is_there\n=== RUN   TestCheck/page_is_missing\n=== RUN   TestCheck/server_is_ill\n--- PASS: TestCheck (0.00s)\n    --- PASS: TestCheck/page_is_there (0.00s)\n    --- PASS: TestCheck/page_is_missing (0.00s)\n    --- PASS: TestCheck/server_is_ill (0.00s)\n=== RUN   TestCheckGivesUp\n--- PASS: TestCheckGivesUp (0.20s)\nPASS\nok  \texample.com/health\t0.205s', L('Your times are a little different.')),
      c('How much is tested?', 'go test -cover', [['-cover', 'Counts which parts of the code ran']], 'ok  \texample.com/health\t0.205s\tcoverage: 21.4% of statements', L('Without tests for `main` and `checkAll` it is not much. The number says what ran, not what is right.')),
      c('See a test fail', "sed -i 's/!= http.StatusOK/>= 500/' main.go\ngo test", [['sed', 'We break the check: a 404 is now "good"'], ['TestCheck/page_is_missing', 'The table says which case is wrong'], ['want ok = false', 'What we wanted']], '--- FAIL: TestCheck (0.00s)\n    --- FAIL: TestCheck/page_is_missing (0.00s)\n        main_test.go:29: check() error = <nil>, want ok = false\nFAIL\nexit status 1\nFAIL\texample.com/health\t0.205s\nFAIL', bad('Your times are different.')),
      c('Repair it, and test again', "sed -i 's/>= 500/!= http.StatusOK/' main.go\ngo test ./...", [['./...', 'This folder and all below']], 'ok  \texample.com/health\t0.205s', L('The second time Go writes `(cached)`: nothing has changed.')),
      c('Build small, with a version', 'CGO_ENABLED=0 go build -ldflags "-s -w -X main.version=1.0.0"\nls -l health\n./health -version', [['-s -w', 'Without the parts for debugging. The file is smaller'], ['-X main.version=1.0.0', 'Writes a value into the variable `version`'], ['CGO_ENABLED=0', 'No C code. So it runs in an empty image']], '-rwxr-xr-x 1 vagrant vagrant 5260086 Dec 28 00:15 health\nhealth 1.0.0', L('Size and time are different.')),
      c('Build for Windows and Mac', 'GOOS=windows GOARCH=amd64 go build -o dist/health.exe\nGOOS=darwin GOARCH=arm64 go build -o dist/health-mac\nfile dist/*', [['GOOS', 'The system: linux, windows, darwin (that is macOS)'], ['GOARCH', 'The processor: amd64 for most PCs, arm64 for Apple chips'], ['PE32+', 'A program for Windows']], 'dist/health-mac: Mach-O 64-bit arm64 executable\ndist/health.exe: PE32+ executable (console) x86-64, for MS Windows', L('A newer `file` writes a few words more.')),
      c('A tiny image', make('Dockerfile', F.S14_DOCKERFILE) + "\nprintf 'health\\ndist\\n.git\\n' > .dockerignore\ndocker build -q -t health:1.0.0 --build-arg VERSION=1.0.0 . | cut -c 8-19\ndocker images health", [['FROM scratch', 'Starts with nothing'], ['ca-certificates.crt', 'Without it, each https address fails'], ['USER 65534', 'Not root. The image has no names, so take the number'], ['ENTRYPOINT', 'What you write after the image are the addresses']], '2365374b45b1\nREPOSITORY   TAG     IMAGE ID       CREATED          SIZE\nhealth       1.0.0   2365374b45b1   11 seconds ago   5.48MB', L('Number, time and size are a little different. Docker 29 and newer show the list with other columns.')),
      c('Run it', 'docker run --rm health:1.0.0 -version\ndocker run --rm --network host health:1.0.0 http://localhost/', [['--rm', 'Clean up afterwards'], ['--network host', 'So `localhost` is your server, and not the container']], 'health 1.0.0\nOK    http://localhost/ in 5ms\n0 of 1 are down, in 5ms', L('Your time is different.')),
      c('There is no shell inside', 'docker run --rm --entrypoint sh health:1.0.0', [['executable file not found', 'Good for safety. For looking around, use `docker logs` and `docker inspect`']], 'docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "sh": executable file not found in $PATH\n\nRun \'docker run --help\' for more information', bad('The words can be a little different.')),
      c('The pipeline', 'mkdir -p .github/workflows\n' + make('.github/workflows/go.yml', F.S14_PIPELINE) + '\ntest -z "$(gofmt -l .)" && go vet ./... && go test ./... && echo "ready to push"', [['setup-go', 'Installs the Go version from `go.mod`'], ['test -z "$(gofmt -l .)"', 'Red if a file is not tidy'], ['&&', 'Run the same steps here first. Then the pipeline does not surprise you']], 'ok  \texample.com/health\t(cached)\nready to push', L('Your time is different.'))
    ],
    errors: [
      ['testing: warning: no tests to run', 'The function does not start with `Test`, or the name for `-run` is wrong.', '`func TestCheck(t *testing.T)` in a file with `_test.go` at the end.'],
      ['tls: failed to verify certificate: x509: certificate signed by unknown authority', 'The image has no certificates.', 'Copy `/etc/ssl/certs/ca-certificates.crt` from the first step.'],
      ['exec /health: no such file or directory', 'The file is there, but it needs a C library that the empty image does not have.', 'Build with `CGO_ENABLED=0`.'],
      ['cannot execute binary file: Exec format error', 'The program is for another processor or system.', 'Look with `file health`, and set `GOOS` and `GOARCH`.'],
      ['COPY failed: file not found, or go.mod not found in the build', 'You are in the wrong folder, or `.dockerignore` hides the file.', 'Run `docker build` where `go.mod` is.'],
      ['The pipeline is red at "Format"', 'A file is not tidy.', '`go fmt ./...`, then commit again.']
    ],
    task: { intro: 'Finish the health checker of ChaiCart.', steps: ['Add two cases to the table: 301 and 500. Think first: what should happen?', 'Write a test for `checkAll` with three addresses. Is the order right?', 'Break the code on purpose, and see the test fail.', 'Build for Linux, Windows and Mac.', 'Make the image from scratch, and compare its size with your Python image.', 'Put it into its own repository with the pipeline and a short README. Say in it that this is a learning project.'], files: [['main_test.go', F.S14_TEST], ['Dockerfile', F.S14_DOCKERFILE], ['go.yml', F.S14_PIPELINE]], check: ['`go test ./...` is green, and you have seen it red.', 'The image is smaller than 15 MB, and does not run as root.', 'The pipeline runs on each pull request.'] },
    fix: { scene: 'The new image works with `http://`, but each `https://` address is DOWN: `x509: certificate signed by unknown authority`.', code: 'FROM scratch\nCOPY --from=build /health /health\nUSER 65534\nENTRYPOINT ["/health"]', ask: 'What is missing in the image?', pick: ['The file with the certificates: copy ca-certificates.crt from the first step', 'The port 443 with EXPOSE', 'The rights of root', 'The Go tools'], hint: 'How does a program know which websites it can trust?', answer: '`COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/`', why: 'scratch is really empty. Never switch the check of the certificate off to "repair" this. Then anybody could pretend to be the shop.' },
    quiz: [
      q('What is good about a table test?', ['A new case is only one more line', 'It needs no Go', 'It is always green', 'It runs only once a day'], 'And each case has its own name in the report.'),
      q('Why do we use `httptest`?', ['The test needs no real internet, and we decide what is answered', 'It makes the shop faster', 'It checks the spelling', 'It replaces Nginx'], 'So the test gives the same result each time.'),
      q('How do you build a program for Windows on Linux?', ['With GOOS=windows', 'With Wine', 'Only on a Windows computer', 'By changing the name to .exe'], 'The name alone does not change the kind of the file.'),
      q('What is in the image `scratch`?', ['Nothing', 'A small Linux with a shell', 'Go', 'Certificates and curl'], 'So you must copy everything that the program needs.')
    ],
    interview: [['How do you test code that asks web servers?', 'With a small test server from `httptest`. It gives the answers that I want to test: good, missing, broken, and too slow.'], ['How do you make a small image for a Go program?', 'Two steps: build with the Go image and CGO off, then copy only the binary and the certificates into scratch or distroless, with a user that is not root.'], ['What does 80% coverage tell you?', 'That 80% of the code ran during the tests. It does not say that the results were checked well.']],
    docs: [doc('Tutorial: add a test', 'https://go.dev/doc/tutorial/add-a-test', go), doc('Table driven tests', 'https://go.dev/wiki/TableDrivenTests', go), doc('Package testing', 'https://pkg.go.dev/testing', go), doc('The official Go image', 'https://hub.docker.com/_/golang', 'Docker Hub'), doc('Distroless images', 'https://github.com/GoogleContainerTools/distroless', 'Google')],
    videos: [vid('SuImJLqx3wU', 'Table driven tests in Go', 'Ardan Labs', 'en'), vid('tCAl8fdqDnM', '2 ways to test your Go HTTP server', 'Boldly Go', 'en'), vid('wJjirJlCDh8', 'Golang Tutorial In Hindi | Learn Go Programming Step By Step', 'ProgRank', 'hi', 'A general course. We found no good Hindi video about tests in Go.')],
    cards: [['How must a test file end?', 'With `_test.go`.'], ['`t.Errorf` or `t.Fatal`?', 'Errorf goes on, Fatal stops this test.'], ['Which two variables choose the target system?', 'GOOS and GOARCH.'], ['What must you copy into scratch for https?', 'The file ca-certificates.crt.']]
  }
  );
})();
