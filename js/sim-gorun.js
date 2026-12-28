/* ChaiOps simulator: runs checked Go programs (see sim-go.js). Goroutines are JavaScript generators.
   Waiting costs no real time: when every goroutine waits, the pretend clock jumps to the next timer.
   Most of the small standard library is written in Go below. A function without a body is in N (JavaScript). */
(function () {
  'use strict';
  const DQ = window.DQ, G = DQ.goParts, { GoErr, B, ANY, U, isI, same, tn, member, lacks, op2, wrap, utf8, text8, has } = G;

  const LIB = {
    errors: `package errors
type errorString struct { s string }
func (e *errorString) Error() string { return e.s }
func New(text string) error { return &errorString{text} }
func Unwrap(err error) error { u, ok := err.(interface{ Unwrap() error }); if !ok { return nil }; return u.Unwrap() }
func Is(err, target error) bool { for { if err == target { return true }; if err == nil { return false }; if m, ok := err.(interface{ Unwrap() []error }); ok { for _, e := range m.Unwrap() { if Is(e, target) { return true } }; return false }; if x, ok := err.(interface{ Is(error) bool }); ok && x.Is(target) { return true }; err = Unwrap(err) } }
func as(err error, target any) bool
func As(err error, target any) bool { for err != nil { if as(err, target) { return true }; if m, ok := err.(interface{ Unwrap() []error }); ok { for _, e := range m.Unwrap() { if As(e, target) { return true } }; return false }; err = Unwrap(err) }; return false }
type joinError struct { errs []error }
func (e *joinError) Error() string { s := ""; for i, x := range e.errs { if i > 0 { s += "\\n" }; s += x.Error() }; return s }
func (e *joinError) Unwrap() []error { return e.errs }
func Join(errs ...error) error { var l []error; for _, e := range errs { if e != nil { l = append(l, e) } }; if len(l) == 0 { return nil }; return &joinError{l} }`,
    io: `package io
import "errors"
type Reader interface { Read(p []byte) (n int, err error) }
type Writer interface { Write(p []byte) (n int, err error) }
type Closer interface { Close() error }
type ReadCloser interface { Read(p []byte) (n int, err error); Close() error }
var EOF = errors.New("EOF")
func ReadAll(r Reader) ([]byte, error) { var all []byte; for i := 0; i < 100000; i++ { b := make([]byte, 4096); n, err := r.Read(b); all = append(all, b[:n]...); if err == EOF { return all, nil }; if err != nil { return all, err } }; return all, nil }
func WriteString(w Writer, s string) (n int, err error) { return w.Write([]byte(s)) }
func Copy(dst Writer, src Reader) (written int64, err error) { b, err := ReadAll(src); if err != nil { return 0, err }; n, err := dst.Write(b); return int64(n), err }
type discard struct{}
func (discard) Write(p []byte) (int, error) { return len(p), nil }
var Discard Writer = discard{}`,
    fmt: `package fmt
import "io"
type Stringer interface { String() string }
func Println(a ...any) (n int, err error)
func Printf(format string, a ...any) (n int, err error)
func Print(a ...any) (n int, err error)
func Sprintf(format string, a ...any) string
func Sprint(a ...any) string
func Sprintln(a ...any) string
func Fprintln(w io.Writer, a ...any) (n int, err error) { return w.Write([]byte(Sprintln(a...))) }
func Fprintf(w io.Writer, format string, a ...any) (n int, err error) { return w.Write([]byte(Sprintf(format, a...))) }
func Fprint(w io.Writer, a ...any) (n int, err error) { return w.Write([]byte(Sprint(a...))) }
type wrapError struct { msg string; err error }
func (e *wrapError) Error() string { return e.msg }
func (e *wrapError) Unwrap() error { return e.err }
type plainError struct { s string }
func (e *plainError) Error() string { return e.s }
func wrapped(format string, a []any) error
func Errorf(format string, a ...any) error { s := Sprintf(format, a...); if e := wrapped(format, a); e != nil { return &wrapError{s, e} }; return &plainError{s} }`,
    os: `package os
import "errors"
type File struct { fd int; name string }
func out(fd int, s string)
func in() string
func (f *File) Write(p []byte) (n int, err error) { out(f.fd, string(p)); return len(p), nil }
func (f *File) WriteString(s string) (n int, err error) { out(f.fd, s); return len(s), nil }
func (f *File) Read(p []byte) (n int, err error) { s := in(); if s == "" { return 0, eof() }; b := []byte(s); n = copy(p, b); back(string(b[n:])); return n, nil }
func (f *File) Close() error { return nil }
func eof() error
func back(s string)
var Stdin = &File{0, "/dev/stdin"}
var Stdout = &File{1, "/dev/stdout"}
var Stderr = &File{2, "/dev/stderr"}
var Args []string = args()
func args() []string
func Exit(code int)
func Getenv(key string) string
func LookupEnv(key string) (string, bool)
func Hostname() (name string, err error)
type PathError struct { Op string; Path string; Err error }
func (e *PathError) Error() string { return e.Op + " " + e.Path + ": " + e.Err.Error() }
func (e *PathError) Unwrap() error { return e.Err }
var ErrNotExist = errors.New("file does not exist")
var noFile = errors.New("no such file or directory")
func (e *PathError) Is(target error) bool { return target == ErrNotExist && e.Err == noFile }
func read(name string) (string, string)
func write(name string, data string) string
func ReadFile(name string) ([]byte, error) { s, bad := read(name); if bad == "" { return []byte(s), nil }; if bad == "no such file or directory" { return nil, &PathError{"open", name, noFile} }; return nil, &PathError{"open", name, errors.New(bad)} }
type FileMode uint32
func WriteFile(name string, data []byte, perm FileMode) error { if bad := write(name, string(data)); bad != "" { return &PathError{"open", name, errors.New(bad)} }; return nil }`,
    time: `package time
type Duration int64
const ( Nanosecond Duration = 1; Microsecond = 1000 * Nanosecond; Millisecond = 1000 * Microsecond; Second = 1000 * Millisecond; Minute = 60 * Second; Hour = 60 * Minute )
func (d Duration) String() string
func (d Duration) Seconds() float64 { return float64(d) / 1e9 }
func (d Duration) Minutes() float64 { return float64(d) / 6e10 }
func (d Duration) Milliseconds() int64 { return int64(d) / 1000000 }
func (d Duration) Round(m Duration) Duration { if m <= 0 { return d }; r := d % m; if r+r < m { return d - r }; return d + m - r }
func (d Duration) Truncate(m Duration) Duration { if m <= 0 { return d }; return d - d%m }
type Time struct { ns int64 }
const ( RFC3339 = "2006-01-02T15:04:05Z07:00"; DateTime = "2006-01-02 15:04:05"; DateOnly = "2006-01-02"; TimeOnly = "15:04:05"; Kitchen = "3:04PM" )
func now() int64
func Now() Time { return Time{now()} }
func (t Time) Format(layout string) string
func (t Time) String() string { return t.Format("2006-01-02 15:04:05") + " +0000 UTC" }
func (t Time) Sub(u Time) Duration { return Duration(t.ns - u.ns) }
func (t Time) Add(d Duration) Time { return Time{t.ns + int64(d)} }
func (t Time) Before(u Time) bool { return t.ns < u.ns }
func (t Time) After(u Time) bool { return t.ns > u.ns }
func (t Time) IsZero() bool { return t.ns == 0 }
func (t Time) Unix() int64 { return t.ns / 1000000000 }
func Since(t Time) Duration { return Now().Sub(t) }
func Until(t Time) Duration { return t.Sub(Now()) }
func Sleep(d Duration)
type Timer struct { C <-chan Time; id int }
func start(d Duration, f func()) int
func stop(id int) bool
func (t *Timer) Stop() bool { return stop(t.id) }
func NewTimer(d Duration) *Timer { c := make(chan Time, 1); id := start(d, func() { c <- Now() }); return &Timer{c, id} }
func AfterFunc(d Duration, f func()) *Timer { return &Timer{nil, start(d, f)} }
func After(d Duration) <-chan Time { return NewTimer(d).C }
type Ticker struct { C <-chan Time; c chan Time; d Duration; id int }
func (t *Ticker) next() { t.id = start(t.d, func() { select { case t.c <- Now(): default: }; t.next() }) }
func (t *Ticker) Stop() { stop(t.id) }
func NewTicker(d Duration) *Ticker { c := make(chan Time, 1); t := &Ticker{C: c, c: c, d: d}; t.next(); return t }
func Tick(d Duration) <-chan Time { return NewTicker(d).C }
func parse(s string) (int64, bool)
type durErr struct { s string }
func (e *durErr) Error() string { return "time: invalid duration " + e.s }
func ParseDuration(s string) (Duration, error) { n, ok := parse(s); if !ok { return 0, &durErr{"\\"" + s + "\\""} }; return Duration(n), nil }`,
    sync: `package sync
type Mutex struct { on bool; wait []chan bool }
func fatal(s string)
func (m *Mutex) Lock() { if !m.on { m.on = true; return }; c := make(chan bool, 1); m.wait = append(m.wait, c); hang("sync.Mutex.Lock", c) }
func hang(why string, c chan bool)
func (m *Mutex) TryLock() bool { if m.on { return false }; m.on = true; return true }
func (m *Mutex) Unlock() { if !m.on { fatal("sync: unlock of unlocked mutex") }; if len(m.wait) > 0 { c := m.wait[0]; m.wait = m.wait[1:]; c <- true; return }; m.on = false }
type RWMutex struct { Mutex }
func (m *RWMutex) RLock() { m.Lock() }
func (m *RWMutex) RUnlock() { m.Unlock() }
type WaitGroup struct { n int; wait []chan bool }
func (w *WaitGroup) Add(delta int) { w.n += delta; if w.n < 0 { panic("sync: negative WaitGroup counter") }; if w.n == 0 { for _, c := range w.wait { c <- true }; w.wait = nil } }
func (w *WaitGroup) Done() { w.Add(-1) }
func (w *WaitGroup) Wait() { if w.n == 0 { return }; c := make(chan bool, 1); w.wait = append(w.wait, c); hang("sync.WaitGroup.Wait", c) }
func (w *WaitGroup) Go(f func()) { w.Add(1); go func() { defer w.Done(); f() }() }
type Once struct { did bool }
func (o *Once) Do(f func()) { if !o.did { o.did = true; f() } }`,
    context: `package context
import ( "errors"; "time" )
type Context interface { Done() <-chan struct{}; Err() error }
type CancelFunc func()
var Canceled = errors.New("context canceled")
type deadline struct{}
func (deadline) Error() string { return "context deadline exceeded" }
var DeadlineExceeded error = deadline{}
type ctx struct { done chan struct{}; err error; kids []*ctx }
func (c *ctx) Done() <-chan struct{} { return c.done }
func (c *ctx) Err() error { return c.err }
func (c *ctx) end(e error) { if c.err != nil || c.done == nil { return }; c.err = e; close(c.done); for _, k := range c.kids { k.end(e) } }
var root = &ctx{}
func Background() Context { return root }
func TODO() Context { return root }
func WithCancel(parent Context) (Context, CancelFunc) { c := &ctx{done: make(chan struct{})}; if p, ok := parent.(*ctx); ok { p.kids = append(p.kids, c); if p.err != nil { c.end(p.err) } }; return c, func() { c.end(Canceled) } }
func WithTimeout(parent Context, d time.Duration) (Context, CancelFunc) { c, stop := WithCancel(parent); t := time.AfterFunc(d, func() { c.(*ctx).end(DeadlineExceeded) }); return c, func() { t.Stop(); stop() } }`,
    'net/url': `package url
type Error struct { Op string; URL string; Err error }
func (e *Error) Error() string { return e.Op + " \\"" + e.URL + "\\": " + e.Err.Error() }
func (e *Error) Unwrap() error { return e.Err }
func (e *Error) Timeout() bool { t, ok := e.Err.(interface{ Timeout() bool }); return ok && t.Timeout() }`,
    'net/http': `package http
import ( "context"; "errors"; "io"; "net/url"; "strconv"; "strings"; "time" )
const ( StatusOK = 200; StatusCreated = 201; StatusNoContent = 204; StatusMovedPermanently = 301; StatusFound = 302; StatusBadRequest = 400; StatusUnauthorized = 401; StatusForbidden = 403; StatusNotFound = 404; StatusMethodNotAllowed = 405; StatusTooManyRequests = 429; StatusInternalServerError = 500; StatusBadGateway = 502; StatusServiceUnavailable = 503; StatusGatewayTimeout = 504; MethodGet = "GET"; MethodPost = "POST"; MethodHead = "HEAD" )
func StatusText(code int) string
type Header map[string][]string
func key(s string) string
func (h Header) Get(k string) string { v := h[key(k)]; if len(v) == 0 { return "" }; return v[0] }
func (h Header) Set(k, v string) { h[key(k)] = []string{v} }
func (h Header) Add(k, v string) { h[key(k)] = append(h[key(k)], v) }
type URL struct { Path string; Host string; RawQuery string }
type Request struct { Method string; URL *URL; Header Header; Body io.ReadCloser; Host string; full string; ctx context.Context }
func (r *Request) Context() context.Context { return r.ctx }
type Response struct { Status string; StatusCode int; Header Header; Body io.ReadCloser; ContentLength int64 }
type body struct { s string }
func (b *body) Read(p []byte) (int, error) { if b.s == "" { return 0, io.EOF }; x := []byte(b.s); n := copy(p, x); b.s = string(x[n:]); return n, nil }
func (b *body) Close() error { return nil }
type late struct{}
func (late) Error() string { return "context deadline exceeded (Client.Timeout exceeded while awaiting headers)" }
func (late) Timeout() bool { return true }
func (late) Is(t error) bool { return t == context.DeadlineExceeded }
type Client struct { Timeout time.Duration }
var DefaultClient = &Client{}
type answer struct { code int; text string; ctype string; bad string }
func split(u string) (string, string, string, string)
func start(method, u, data string, h Header, ch chan *answer)
type ResponseWriter interface { Header() Header; Write(p []byte) (int, error); WriteHeader(code int) }
type Handler interface { ServeHTTP(w ResponseWriter, r *Request) }
type HandlerFunc func(w ResponseWriter, r *Request)
func (f HandlerFunc) ServeHTTP(w ResponseWriter, r *Request) { f(w, r) }
type recorder struct { Code int; h Header; s string; sent bool }
func (r *recorder) Header() Header { return r.h }
func (r *recorder) WriteHeader(c int) { if !r.sent { r.Code = c; r.sent = true } }
func (r *recorder) Write(p []byte) (int, error) { r.sent = true; r.s += string(p); return len(p), nil }
var local = map[string]Handler{}
type ServeMux struct { m map[string]Handler }
func NewServeMux() *ServeMux { return &ServeMux{map[string]Handler{}} }
func (m *ServeMux) Handle(p string, h Handler) { m.m[p] = h }
func (m *ServeMux) HandleFunc(p string, f func(ResponseWriter, *Request)) { m.m[p] = HandlerFunc(f) }
func (m *ServeMux) ServeHTTP(w ResponseWriter, r *Request) { if h, ok := m.m[r.Method+" "+r.URL.Path]; ok { h.ServeHTTP(w, r); return }; if h, ok := m.m[r.URL.Path]; ok { h.ServeHTTP(w, r); return }; if h, ok := m.m["/"]; ok { h.ServeHTTP(w, r); return }; NotFound(w, r) }
var DefaultServeMux = NewServeMux()
func HandleFunc(p string, f func(ResponseWriter, *Request)) { DefaultServeMux.HandleFunc(p, f) }
func Handle(p string, h Handler) { DefaultServeMux.Handle(p, h) }
func Error(w ResponseWriter, msg string, code int) { w.Header().Set("Content-Type", "text/plain; charset=utf-8"); w.WriteHeader(code); w.Write([]byte(msg + "\\n")) }
func NotFound(w ResponseWriter, r *Request) { Error(w, "404 page not found", 404) }
func ListenAndServe(addr string, h Handler) error
func NewRequest(method, u string, b io.Reader) (*Request, error) { return NewRequestWithContext(context.Background(), method, u, b) }
func NewRequestWithContext(ctx context.Context, method, u string, b io.Reader) (*Request, error) { host, path, query, bad := split(u); if bad != "" { return nil, &url.Error{"parse", u, errors.New(bad)} }; s := ""; if b != nil { x, _ := io.ReadAll(b); s = string(x) }; return &Request{Method: method, URL: &URL{path, host, query}, Host: host, Header: Header{}, Body: &body{s}, full: u, ctx: ctx}, nil }
func (c *Client) Do(r *Request) (*Response, error) {
	op := r.Method[:1] + strings.ToLower(r.Method[1:]); ch := make(chan *answer, 1)
	if strings.HasPrefix(r.full, "http") && r.Host == "" { return nil, &url.Error{op, r.full, errors.New("http: no Host in request URL")} }
	if !strings.HasPrefix(r.full, "http://") && !strings.HasPrefix(r.full, "https://") { i := strings.Index(r.full, "://"); p := ""; if i > 0 { p = r.full[:i] }; return nil, &url.Error{op, r.full, errors.New("unsupported protocol scheme \\"" + p + "\\"")} }
	if h, ok := local[r.Host]; ok { go func() { w := &recorder{Code: 200, h: Header{}}; h.ServeHTTP(w, r); ch <- &answer{w.Code, w.s, w.h.Get("Content-Type"), ""} }() } else { b, _ := io.ReadAll(r.Body); start(r.Method, r.full, string(b), r.Header, ch) }
	var limit <-chan time.Time; var tm *time.Timer; if c.Timeout > 0 { tm = time.NewTimer(c.Timeout); limit = tm.C }
	select {
	case a := <-ch:
		if tm != nil { tm.Stop() }
		if a.bad != "" { return nil, &url.Error{op, r.full, errors.New(a.bad)} }
		h := Header{}; if a.ctype != "" { h.Set("Content-Type", a.ctype) }
		return &Response{Status: strconv.Itoa(a.code) + " " + StatusText(a.code), StatusCode: a.code, Header: h, Body: &body{a.text}, ContentLength: int64(len(a.text))}, nil
	case <-limit: return nil, &url.Error{op, r.full, late{}}
	case <-r.ctx.Done(): return nil, &url.Error{op, r.full, r.ctx.Err()}
	}
}
func (c *Client) Get(u string) (*Response, error) { r, err := NewRequest("GET", u, nil); if err != nil { return nil, err }; return c.Do(r) }
func (c *Client) Head(u string) (*Response, error) { r, err := NewRequest("HEAD", u, nil); if err != nil { return nil, err }; return c.Do(r) }
func (c *Client) Post(u, ctype string, b io.Reader) (*Response, error) { r, err := NewRequest("POST", u, b); if err != nil { return nil, err }; r.Header.Set("Content-Type", ctype); return c.Do(r) }
func Get(u string) (*Response, error) { return DefaultClient.Get(u) }
func Post(u, ctype string, b io.Reader) (*Response, error) { return DefaultClient.Post(u, ctype, b) }`,
    'net/http/httptest': `package httptest
import ( "io"; "net/http"; "strconv" )
var port = 41230
type Server struct { URL string; host string }
func NewServer(h http.Handler) *Server { port++; a := "127.0.0.1:" + strconv.Itoa(port); http.local[a] = h; return &Server{"http://" + a, a} }
func (s *Server) Close() { delete(http.local, s.host) }
func (s *Server) Client() *http.Client { return &http.Client{} }
type buf struct { s string }
func (b *buf) String() string { return b.s }
type ResponseRecorder struct { Code int; Body *buf; h http.Header }
func NewRecorder() *ResponseRecorder { return &ResponseRecorder{200, &buf{}, http.Header{}} }
func (r *ResponseRecorder) Header() http.Header { return r.h }
func (r *ResponseRecorder) WriteHeader(c int) { r.Code = c }
func (r *ResponseRecorder) Write(p []byte) (int, error) { r.Body.s += string(p); return len(p), nil }
func NewRequest(method, target string, b io.Reader) *http.Request { if target[0] == '/' { target = "http://example.com" + target }; r, err := http.NewRequest(method, target, b); if err != nil { panic(err) }; return r }`,
    strings: `package strings
import "io"
func Contains(s, sub string) bool
func ContainsAny(s, chars string) bool
func HasPrefix(s, p string) bool
func HasSuffix(s, p string) bool
func Index(s, sub string) int
func LastIndex(s, sub string) int
func Count(s, sub string) int
func Split(s, sep string) []string
func SplitN(s, sep string, n int) []string
func Fields(s string) []string
func Join(l []string, sep string) string
func Repeat(s string, n int) string
func Replace(s, old, new string, n int) string
func ReplaceAll(s, old, new string) string
func ToUpper(s string) string
func ToLower(s string) string
func TrimSpace(s string) string
func Trim(s, cut string) string
func TrimLeft(s, cut string) string
func TrimRight(s, cut string) string
func TrimPrefix(s, p string) string
func TrimSuffix(s, p string) string
func EqualFold(a, b string) bool
func Cut(s, sep string) (before, after string, found bool) { i := Index(s, sep); if i < 0 { return s, "", false }; return s[:i], s[i+len(sep):], true }
type Reader struct { s string }
func NewReader(s string) *Reader { return &Reader{s} }
func (r *Reader) Read(p []byte) (n int, err error) { if r.s == "" { return 0, io.EOF }; b := []byte(r.s); n = copy(p, b); r.s = string(b[n:]); return n, nil }
type Builder struct { s string }
func (b *Builder) WriteString(s string) (int, error) { b.s += s; return len(s), nil }
func (b *Builder) WriteByte(c byte) error { b.s += string([]byte{c}); return nil }
func (b *Builder) WriteRune(r rune) (int, error) { b.s += string(r); return 1, nil }
func (b *Builder) Write(p []byte) (int, error) { b.s += string(p); return len(p), nil }
func (b *Builder) String() string { return b.s }
func (b *Builder) Len() int { return len(b.s) }
func (b *Builder) Reset() { b.s = "" }`,
    bytes: `package bytes
import "io"
type Buffer struct { s string }
func NewBufferString(s string) *Buffer { return &Buffer{s} }
func NewReader(b []byte) *Buffer { return &Buffer{string(b)} }
func (b *Buffer) Write(p []byte) (int, error) { b.s += string(p); return len(p), nil }
func (b *Buffer) WriteString(s string) (int, error) { b.s += s; return len(s), nil }
func (b *Buffer) String() string { return b.s }
func (b *Buffer) Len() int { return len(b.s) }
func (b *Buffer) Read(p []byte) (n int, err error) { if b.s == "" { return 0, io.EOF }; x := []byte(b.s); n = copy(p, x); b.s = string(x[n:]); return n, nil }`,
    strconv: `package strconv
type NumError struct { Func string; Num string; Err error }
func (e *NumError) Error() string { return "strconv." + e.Func + ": parsing " + Quote(e.Num) + ": " + e.Err.Error() }
func (e *NumError) Unwrap() error { return e.Err }
type numErr struct { s string }
func (e *numErr) Error() string { return e.s }
var ErrSyntax error = &numErr{"invalid syntax"}
var ErrRange error = &numErr{"value out of range"}
func Itoa(i int) string
func Quote(s string) string
func num(s string, float bool) (float64, bool)
func Atoi(s string) (int, error) { n, ok := num(s, false); if !ok { return 0, &NumError{"Atoi", s, ErrSyntax} }; return int(n), nil }
func ParseInt(s string, base int, bits int) (int64, error) { n, ok := num(s, false); if !ok { return 0, &NumError{"ParseInt", s, ErrSyntax} }; return int64(n), nil }
func ParseFloat(s string, bits int) (float64, error) { n, ok := num(s, true); if !ok { return 0, &NumError{"ParseFloat", s, ErrSyntax} }; return n, nil }
func ParseBool(s string) (bool, error) { switch s { case "1", "t", "T", "true", "TRUE", "True": return true, nil; case "0", "f", "F", "false", "FALSE", "False": return false, nil }; return false, &NumError{"ParseBool", s, ErrSyntax} }
func FormatBool(b bool) string { if b { return "true" }; return "false" }`,
    sort: `package sort
func Strings(l []string)
func Ints(l []int)
func Float64s(l []float64)
func Slice(l any, less func(i, j int) bool)`,
    math: `package math
const ( Pi = 3.141592653589793; MaxInt = 9007199254740991; MaxInt64 = 9007199254740991 )
func Sqrt(x float64) float64
func Floor(x float64) float64
func Ceil(x float64) float64
func Round(x float64) float64
func Abs(x float64) float64
func Pow(x, y float64) float64
func Max(x, y float64) float64
func Min(x, y float64) float64
func Inf(sign int) float64`,
    bufio: `package bufio
import ( "io"; "strings" )
type Scanner struct { r io.Reader; l []string; i int; ready bool; err error }
func NewScanner(r io.Reader) *Scanner { return &Scanner{r: r, i: -1} }
func (s *Scanner) Scan() bool { if !s.ready { s.ready = true; b, err := io.ReadAll(s.r); s.err = err; if len(b) > 0 { s.l = strings.Split(strings.TrimSuffix(string(b), "\\n"), "\\n") } }; s.i++; return s.i < len(s.l) }
func (s *Scanner) Text() string { if s.i < 0 || s.i >= len(s.l) { return "" }; return strings.TrimSuffix(s.l[s.i], "\\r") }
func (s *Scanner) Bytes() []byte { return []byte(s.Text()) }
func (s *Scanner) Err() error { return s.err }`,
    log: `package log
import ( "fmt"; "os"; "time" )
var flags = 3
const ( LstdFlags = 3 )
func SetFlags(f int) { flags = f }
func head() string { if flags == 0 { return "" }; return time.Now().Format("2006/01/02 15:04:05 ") }
func put(s string) { if len(s) == 0 || s[len(s)-1] != '\\n' { s += "\\n" }; os.Stderr.WriteString(head() + s) }
func Println(a ...any) { put(fmt.Sprintln(a...)) }
func Print(a ...any) { put(fmt.Sprint(a...)) }
func Printf(format string, a ...any) { put(fmt.Sprintf(format, a...)) }
func Fatal(a ...any) { put(fmt.Sprint(a...)); os.Exit(1) }
func Fatalf(format string, a ...any) { put(fmt.Sprintf(format, a...)); os.Exit(1) }`,
    flag: `package flag
import ( "fmt"; "os"; "sort"; "strconv"; "strings"; "time" )
type item struct { name, kind, def, usage string; s *string; i *int; b *bool; d *time.Duration; f *float64 }
var items = map[string]*item{}
var rest []string
var CommandLine = &FlagSet{}
type FlagSet struct { x int }
func StringVar(p *string, name string, value string, usage string) { *p = value; def := ""; if value != "" { def = strconv.Quote(value) }; items[name] = &item{name: name, kind: "string", def: def, usage: usage, s: p} }
func IntVar(p *int, name string, value int, usage string) { *p = value; def := ""; if value != 0 { def = strconv.Itoa(value) }; items[name] = &item{name: name, kind: "int", def: def, usage: usage, i: p} }
func BoolVar(p *bool, name string, value bool, usage string) { *p = value; def := ""; if value { def = "true" }; items[name] = &item{name: name, kind: "", def: def, usage: usage, b: p} }
func DurationVar(p *time.Duration, name string, value time.Duration, usage string) { *p = value; def := ""; if value != 0 { def = value.String() }; items[name] = &item{name: name, kind: "duration", def: def, usage: usage, d: p} }
func Float64Var(p *float64, name string, value float64, usage string) { *p = value; def := ""; if value != 0 { def = fmt.Sprint(value) }; items[name] = &item{name: name, kind: "float", def: def, usage: usage, f: p} }
func String(name string, value string, usage string) *string { p := new(string); StringVar(p, name, value, usage); return p }
func Int(name string, value int, usage string) *int { p := new(int); IntVar(p, name, value, usage); return p }
func Bool(name string, value bool, usage string) *bool { p := new(bool); BoolVar(p, name, value, usage); return p }
func Duration(name string, value time.Duration, usage string) *time.Duration { p := new(time.Duration); DurationVar(p, name, value, usage); return p }
func Float64(name string, value float64, usage string) *float64 { p := new(float64); Float64Var(p, name, value, usage); return p }
func Args() []string { return rest }
func NArg() int { return len(rest) }
func Arg(i int) string { if i < 0 || i >= len(rest) { return "" }; return rest[i] }
func PrintDefaults() { var l []string; for n := range items { l = append(l, n) }; sort.Strings(l); for _, n := range l { f := items[n]; s := "  -" + n; if f.kind != "" { s += " " + f.kind }; if len(n) == 1 && f.kind == "" { s += "\\t" } else { s += "\\n    \\t" }; s += f.usage; if f.def != "" { s += " (default " + f.def + ")" }; fmt.Fprintln(os.Stderr, s) } }
var Usage = func() { fmt.Fprintf(os.Stderr, "Usage of %s:\\n", os.Args[0]); PrintDefaults() }
func bad(s string) { fmt.Fprintln(os.Stderr, s); Usage(); os.Exit(2) }
func Parse() {
	a := os.Args[1:]
	for len(a) > 0 {
		x := a[0]; if len(x) < 2 || x[0] != '-' { break }; a = a[1:]; if x == "--" { break }
		n := strings.TrimPrefix(strings.TrimPrefix(x, "-"), "-"); n, v, has := strings.Cut(n, "=")
		f, ok := items[n]; if !ok { if n == "h" || n == "help" { Usage(); os.Exit(0) }; bad("flag provided but not defined: -" + n) }
		if f.b != nil { if !has { *f.b = true; continue }; b, err := strconv.ParseBool(v); if err != nil { bad("invalid boolean value " + strconv.Quote(v) + " for -" + n + ": parse error") }; *f.b = b; continue }
		if !has { if len(a) == 0 { bad("flag needs an argument: -" + n) }; v = a[0]; a = a[1:] }
		wrong := false
		switch { case f.s != nil: *f.s = v; case f.i != nil: i, err := strconv.Atoi(v); wrong = err != nil; *f.i = i; case f.d != nil: d, err := time.ParseDuration(v); wrong = err != nil; *f.d = d; case f.f != nil: d, err := strconv.ParseFloat(v, 64); wrong = err != nil; *f.f = d }
		if wrong { bad("invalid value " + strconv.Quote(v) + " for flag -" + n + ": parse error") }
	}
	rest = a
}`,
    'encoding/json': `package json
import ( "errors"; "io" )
func enc(v any, prefix, indent string, pretty bool) (string, string)
func dec(s string, v any) string
func Marshal(v any) ([]byte, error) { s, bad := enc(v, "", "", false); if bad != "" { return nil, errors.New(bad) }; return []byte(s), nil }
func MarshalIndent(v any, prefix, indent string) ([]byte, error) { s, bad := enc(v, prefix, indent, true); if bad != "" { return nil, errors.New(bad) }; return []byte(s), nil }
func Unmarshal(data []byte, v any) error { if bad := dec(string(data), v); bad != "" { return errors.New(bad) }; return nil }
type Encoder struct { w io.Writer; p, i string; on bool }
func NewEncoder(w io.Writer) *Encoder { return &Encoder{w: w} }
func (e *Encoder) SetIndent(prefix, indent string) { e.p = prefix; e.i = indent; e.on = true }
func (e *Encoder) Encode(v any) error { s, bad := enc(v, e.p, e.i, e.on); if bad != "" { return errors.New(bad) }; _, err := e.w.Write([]byte(s + "\\n")); return err }
type Decoder struct { r io.Reader }
func NewDecoder(r io.Reader) *Decoder { return &Decoder{r} }
func (d *Decoder) Decode(v any) error { b, err := io.ReadAll(d.r); if err != nil { return err }; if len(b) == 0 { return io.EOF }; return Unmarshal(b, v) }`,
    runtime: `package runtime
const ( GOOS = "linux"; GOARCH = "amd64" )
func NumCPU() int { return 2 }
func Version() string { return "go1.27.5" }`,
    testing: `package testing
type T struct { name string }
func (t *T) Name() string { return t.name }
func (t *T) Error(a ...any)
func (t *T) Errorf(format string, a ...any)
func (t *T) Fatal(a ...any)
func (t *T) Fatalf(format string, a ...any)
func (t *T) Log(a ...any)
func (t *T) Logf(format string, a ...any)
func (t *T) Skip(a ...any)
func (t *T) Fail()
func (t *T) FailNow()
func (t *T) Failed() bool
func (t *T) Helper() {}
func (t *T) Parallel() {}
func (t *T) Cleanup(f func())
func (t *T) TempDir() string { return "/tmp" }
func (t *T) Run(name string, f func(t *T)) bool`
  };
  const REAL = 'archive/tar archive/zip arena bytes cmp compress/gzip container/heap container/list crypto crypto/md5 crypto/rand crypto/sha256 crypto/tls database/sql embed encoding/base64 encoding/csv encoding/hex encoding/xml expvar go/ast hash html html/template iter log/slog maps math/rand math/rand/v2 net net/mail net/netip net/smtp os/exec os/signal os/user path path/filepath reflect regexp runtime/debug runtime/pprof slices sync/atomic syscall testing/quick text/tabwriter text/template unicode unicode/utf8 unsafe'.split(' ');

  /* ---------- values ---------- */
  class St { constructor(f) { this.f = f; } } class Ar { constructor(a) { this.a = a; } } class Sl { constructor(a, o, n, c) { this.a = a; this.o = o; this.n = n; this.c = c; } } class Mp { constructor() { this.m = new Map(); } } class Bx { constructor(t, v) { this.t = t; this.v = v; } }
  class Ref { constructor(g, s) { this.get = g; this.set = s; } } class Ch { constructor(cap) { this.cap = cap; this.q = []; this.rq = []; this.sq = []; this.closed = false; } } class Fn { constructor(run) { this.run = run; } } class Tup { constructor(l) { this.l = l; } }
  class Panic extends Error { constructor(v, text) { super('panic'); this.v = v; this.text = text; } } class Quit extends Error { constructor(code) { super('exit'); this.code = code; } } class Leave extends Error {} class Fatal extends Error {}
  const GenF = Object.getPrototypeOf(function* () {}).constructor;
  const zero = t => { const u = U(t); switch (u.k) { case 'basic': return u.kind === 'string' ? '' : u.kind === 'bool' ? false : u.kind === 'nil' ? null : 0; case 'struct': { const f = {}; u.f.forEach(x => { f[x.n] = zero(x.t); }); return new St(f); } case 'array': return new Ar(Array.from({ length: u.n }, () => zero(u.e))); default: return null; } };
  const copy = v => { if (v instanceof St) { const f = {}; for (const k in v.f) f[k] = v.keep && v.keep[k] ? v.f[k] : v.f[k]; return new St(f); } if (v instanceof Ar) return new Ar(v.a.slice()); return v; };
  // A struct inside a struct is a value, a pointer to a struct looks the same. So the type decides what is copied.
  const dup = (v, t) => { const u = U(t); if (u.k === 'struct') { const f = {}; u.f.forEach(x => { f[x.n] = dup(v.f[x.n], x.t); }); return new St(f); } if (u.k === 'array') return new Ar(v.a.map(x => dup(x, u.e))); return v; };
  const mk = l => new Sl(l, 0, l.length, l.length), arr = s => (s === null ? [] : s.a.slice(s.o, s.o + s.n)), bytesOf = s => mk(Array.from(utf8.encode(s))), textOf = s => text8.decode(Uint8Array.from(arr(s)));
  const eqT = (a, b, t) => { const u = U(t); if (u.k === 'iface') { if (a === null || b === null) return a === b; if (!(a instanceof Bx) || !(b instanceof Bx)) return a === b; return same(a.t, b.t) && eqT(a.v, b.v, a.t); } if (u.k === 'struct') return u.f.every(x => eqT(a.f[x.n], b.f[x.n], x.t)); if (u.k === 'array') return a.a.every((x, i) => eqT(x, b.a[i], u.e)); return a === b; };
  const keyOf = (v, t) => { const u = U(t); if (u.k === 'iface') return v === null ? null : tn(v.t, 1) + '|' + String(keyOf(v.v, v.t)); if (u.k === 'struct') return u.f.map(x => String(keyOf(v.f[x.n], x.t))).join('\u0000'); return v; };

  /* ---------- text for a value ---------- */
  const fl = (v, verb) => { if (v === Infinity) return '+Inf'; if (v === -Infinity) return '-Inf'; if (Number.isNaN(v)) return 'NaN'; const a = Math.abs(v); if (a !== 0 && (a < 1e-4 || a >= (verb === 'g' ? 1e21 : 1e21))) return v.toExponential().replace(/e([+-])(\d)$/, 'e$10$2'); return String(v); };
  const quote = s => '"' + s.replace(/[\\"]/g, '\\$&').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(/\r/g, '\\r') + '"';
  const durS = n => { if (n === 0) return '0s'; const neg = n < 0 ? '-' : ''; n = Math.abs(n); const f = (x, d) => String(+(x).toFixed(d)); if (n < 1e3) return neg + n + 'ns'; if (n < 1e6) return neg + f(n / 1e3, 3) + 'µs'; if (n < 1e9) return neg + f(n / 1e6, 6) + 'ms'; const h = Math.floor(n / 36e11), m = Math.floor((n % 36e11) / 6e10), s = (n % 6e10) / 1e9; return neg + (h ? h + 'h' : '') + (h || m ? m + 'm' : '') + f(s, 9) + 's'; };

  function Machine(k, io, prog, opt) {
    let steps = 0, clock = 0, cur = null, main = null, exit = 0, tid = 0; const runq = [], timers = [], envs = new Map(), t0 = +k.now(), stats = new Set(); let stdin = null, count = opt.count;
    const nowMs = () => clock + steps * 2e-4;
    const boxErr = s => new Bx({ k: 'named', n: 'Error', pkg: 'runtime', m: {}, u: B.string, rt: true }, s), die = s => { throw new Panic(boxErr(s), 'runtime error: ' + s); }, plain = s => { throw new Panic(boxErr(s), s); }, nil = () => { const p = new Panic(boxErr('invalid memory address or nil pointer dereference'), 'runtime error: invalid memory address or nil pointer dereference\n[signal SIGSEGV: segmentation violation code=0x1 addr=0x0 pc=0x4a1c3e]'); throw p; };
    const find = (v, env) => { for (let e = env; e; e = e.up) { const c = e.m.get(v); if (c) return c; } const c = globals.get(v); if (c) return c; throw new Error('no cell for ' + (v && v.n)); }, globals = new Map();
    const put = (env, v, x) => { if (v && v.n !== '_') env.m.set(v, { v: x }); }, Env = up => ({ m: new Map(), up });
    const spend = () => { if (++steps > (opt.max || 1500000)) throw new Fatal('simulator: stopped after ' + steps + ' steps. Is there a loop without an end?'); };

    /* goroutines, channels, timers */
    const go = gen => { const g = { gen, val: undefined, id: ++tid, fr: [], pan: null }; runq.push(g); return g; }, wake = (g, v) => { g.val = v; runq.push(g); }, park = function* (why) { cur.why = why; return yield; };
    const pop = l => { while (l.length) { const w = l.shift(); if (w.sel) { if (w.sel.done) continue; w.sel.done = true; } return w; } return null; };
    const send1 = (c, v) => { if (c.closed) plain('send on closed channel'); const w = pop(c.rq); if (w) { wake(w.g, { i: w.i, v, ok: true }); return true; } if (c.q.length < c.cap) { c.q.push(v); return true; } return false; };
    const recv1 = c => { if (c.q.length) { const v = c.q.shift(), w = pop(c.sq); if (w) { c.q.push(w.v); wake(w.g, { i: w.i }); } return { v, ok: true }; } const w = pop(c.sq); if (w) { wake(w.g, { i: w.i }); return { v: w.v, ok: true }; } return c.closed ? { v: undefined, ok: false } : null; };
    function* send(c, v) { if (c === null) { yield* park('chan send (nil chan)'); } if (send1(c, v)) return; c.sq.push({ g: cur, v }); const r = yield* park('chan send'); if (r && r.boom) plain('send on closed channel'); }
    function* recv(c) { if (c === null) yield* park('chan receive (nil chan)'); const r = recv1(c); if (r) return r; c.rq.push({ g: cur }); return yield* park('chan receive'); }
    const timer = (ms, f) => { const t = { id: ++tid, at: clock + Math.max(0, ms), f }; let i = timers.length; while (i > 0 && timers[i - 1].at > t.at) i--; timers.splice(i, 0, t); return t.id; };
    function drive(first) {
      main = first; let end = null; try {
        for (;;) {
          if (runq.length) { cur = runq.shift(); let r; try { r = cur.gen.next(cur.val); } catch (e) { if (e instanceof Leave) r = { done: true }; else throw e; } if (r.done && cur === main) break; } else if (timers.length) { const t = timers.shift(); clock = Math.max(clock, t.at); t.f(); } else { const l = main.fr.length ? main.fr[main.fr.length - 1] : null; throw new Fatal('fatal error: all goroutines are asleep - deadlock!\n\ngoroutine 1 [' + (main.why || 'select') + ']:\n' + trace(main) + (l ? '' : '')); }
        }
      } catch (e) { end = e; } finally { k.s.skew += (nowMs() - (opt.t0 || 0)) / 1000; }
      if (!end) return exit; if (end instanceof Quit) return end.code; if (end instanceof RangeError) { io.err('runtime: goroutine stack exceeds 1000000000-byte limit\nfatal error: stack overflow'); return 2; }
      if (end instanceof Fatal) { io.err(end.message); return 2; } if (end instanceof Panic) { io.err('panic: ' + end.show + '\n\ngoroutine ' + (cur === main ? 1 : cur.id + 16) + ' [running]:\n' + (end.where || trace(cur))); return 2; } throw end;
    }
    const trace = g => g.fr.filter(f => !f.lib).reverse().map(f => 'main.' + f.name + '(' + (f.args ? '...' : '') + ')\n\t' + (opt.dir || '/home/vagrant/health') + '/' + f.file + ':' + (f.s ? f.s.l : 1) + ' +0x1d').join('\n');

    /* calling */
    function* invoke(n, env0, recv_, args, P) {
      spend(); const g = cur, env = Env(env0), frame = { name: n.on ? (n.ptr ? '(*' + n.on.n + ')' : n.on.n) + '.' + n.n : n.n || 'func1', lib: P.lib, file: n.file, args: args.length, s: null }; if (g.fr.length > 1800) throw new RangeError('deep'); g.fr.push(frame); if (n.rv) put(env, n.rv, recv_); n.pv.forEach((v, i) => put(env, v, args[i])); if (n.nr) n.nr.forEach(v => put(env, v, zero(v.t)));
      const fr = { d: [], n, P }; let res, pan = null; try { const r = yield* list(n.body.b, env, fr); if (r && r.ret) res = r.v; } catch (e) { if (!(e instanceof Panic || e instanceof Leave)) throw e; pan = e; if (e instanceof Panic && !e.where) { e.where = trace(g); yield* describe(e); } }
      while (fr.d.length) { const f = fr.d.pop(), old = g.pan; g.pan = pan instanceof Panic ? { p: pan, done: false } : null; try { yield* f(); if (g.pan && g.pan.done) { pan = null; res = n.t.r.length === 1 ? zero(n.t.r[0]) : new Tup(n.t.r.map(zero)); } } catch (e) { if (!(e instanceof Panic || e instanceof Leave)) throw e; pan = e; if (e instanceof Panic && !e.where) { e.where = trace(g); yield* describe(e); } } finally { g.pan = old; } }
      g.fr.pop(); if (pan) throw pan; if (n.nr) { const l = n.nr.map((v, i) => (v.n === '_' ? zero(n.t.r[i]) : env.m.get(v).v)); return l.length === 1 ? l[0] : new Tup(l); } return res;
    }
    function* describe(p) { if (p.text) { p.show = p.text; return; } const v = p.v; if (v === null) { p.show = 'panic called with nil argument (use GODEBUG=panicnil=1 to disable)'; return; } const s = yield* fv(v.v, v.t, 'v', {}); p.show = member(v.t, 'Error') ? s : U(v.t).kind === 'string' && v.t.k === 'basic' ? s : tn(v.t, 1) + '(' + (U(v.t).kind === 'string' ? quote(s) : s) + ')'; }
    const natives = N();
    function fnOf(d, P) { // a function of a package as a value
      if (d.fnv) return d.fnv; const key = P.path + '.' + (d.on ? d.on.n + '.' : '') + d.n; if (d.body) return (d.fnv = new Fn((a, r) => invoke(d, null, r, a, P))); const f = natives[key]; if (!f) throw new Fatal('simulator: ' + key.replace(/^.*\//, '') + ' is not supported here. Use Go on your practice server.');
      return (d.fnv = new Fn(function* (a, r) { const x = f.call({ t: d.t, r }, ...(d.on ? [r].concat(a) : a)); return x && typeof x.next === 'function' && x[Symbol.iterator] ? yield* x : x; }));
    }
    const owner = t => t.P || progOf[t.pkg] || prog, progOf = {};
    // Finds the function for a method call. v is the value, t its type.
    function bind(v, t, m, ref) {
      for (const e of m.path) { if (v === null || v === undefined) nil(); v = v.f[e.n]; t = e.t; } if (m.im) { if (v === null) nil(); const q = member(v.t, m.name); return bind(v.v, v.t, Object.assign({}, q, { name: m.name })); }
      const M = m.method, ptr = U(t).k === 'ptr'; let r = v; const inner = ptr ? U(t).e : t, isS = U(inner).k === 'struct'; if (M.ptr) { if (!ptr && !isS) r = ref; } else if (ptr) { if (v === null) nil(); r = isS ? dup(v, inner) : v.get(); } else r = dup(v, t); const f = fnOf(M.d, M.d.P); return { run: a => f.run(a, r) };
    }
    function* callFn(f, a) { if (f === null) nil(); return yield* f.run(a); }
    function* method(b, name, a) { const m = member(b.t, name); return yield* bind(b.v, b.t, Object.assign({}, m, { name })).run(a || []); }

    /* expressions */
    const packed = (v, t) => (t ? new Bx(t, dup(v, t)) : v);
    function* ev(e, env, fr) {
      let v; if (e.cv !== undefined) v = e.cv; else v = yield* ev1(e, env, fr); return e.box ? new Bx(e.box, dup(v, e.box)) : v;
    }
    function* sv(e, env, fr) { const v = yield* ev(e, env, fr); return e.box || !e.t ? v : dup(v, e.t); } // a value to keep
    const base = (v, path) => { for (const e of path) { if (v === null) nil(); v = v.f[e.n]; } if (v === null || v === undefined) nil(); return v; };
    const at = (s, i) => { if (s instanceof Ar) { if (i < 0 || i >= s.a.length) die('index out of range [' + i + '] with length ' + s.a.length); return [s.a, i]; } const n = s === null ? 0 : s.n; if (i < 0 || i >= n) die('index out of range [' + i + ']' + (i < 0 ? '' : ' with length ' + n)); return [s.a, s.o + i]; };
    function* ref(e, env, fr) { // a place that can be read and written
      switch (e.k) {
        case 'par': return yield* ref(e.x, env, fr); case 'id': { const c = find(e.d, env); return { get: () => c.v, set: v => { c.v = v; }, own: c, k: 'v' }; }
        case 'sel': { if (e.pk) { const c = find(e.d, env); return { get: () => c.v, set: v => { c.v = v; }, own: c, k: 'v' }; } const o = base(yield* ev(e.x, env, fr), e.m.path); return { get: () => o.f[e.n], set: v => { o.f[e.n] = v; }, own: o, k: e.n }; }
        case 'idx': { const s = yield* ev(e.x, env, fr), i = yield* ev(e.i, env, fr); if (e.map) { const kk = keyOf(i, U(e.x.t).key), z = U(e.x.t).e; return { get: () => (s && s.m.has(kk) ? s.m.get(kk)[1] : zero(z)), set: v => { if (s === null) plain('assignment to entry in nil map'); s.m.set(kk, [i, v]); }, own: null }; } const [a, j] = at(s, i); return { get: () => a[j], set: v => { a[j] = v; }, own: a, k: j }; }
        case 'star': { const p = yield* ev(e.x, env, fr); if (p === null) nil(); if (p instanceof Ref) return { get: p.get, set: p.set, own: p, k: 'v', p }; return { get: () => p, set: v => { p.f = v.f; if (v.a) p.a = v.a; }, own: p, k: '*' }; } default: { const v = yield* ev(e, env, fr); return { get: () => v, set() {}, own: null }; }
      }
    }
    const store = (r, v, t) => { const u = t && U(t); if (u && (u.k === 'struct') && r.own) { const o = r.get(); if (o instanceof St) { o.f = dup(v, t).f; return; } } r.set(v); };
    function* addr(x, env, fr) { const r = yield* ref(x, env, fr), u = U(x.t); if (u.k === 'struct') return r.get(); if (r.p) return r.p; const o = r.own; if (!o.refs) Object.defineProperty(o, 'refs', { value: new Map(), enumerable: false }); if (!o.refs.has(r.k)) o.refs.set(r.k, new Ref(r.get, r.set)); return o.refs.get(r.k); }
    function* args(e, env, fr) {
      let a = []; if (e.spread) { const t = yield* ev(e.a[0], env, fr); a = t.l.map((v, i) => packed(v, e.spread[i])); } else for (const x of e.a) a.push(yield* sv(x, env, fr)); if (e.va >= 0 && !e.dots) { const r = a.splice(e.va); a.push(r.length ? mk(r) : null); } return a;
    }
    // Gives [function, arguments], so that go and defer can use it later.
    function* ready(e, env, fr) {
      const f = e.f.k === 'par' ? e.f.x : e.f; if (e.bi) { if (e.bi === 'recover') return function* () { return built(e, []); }; const a = []; for (const x of e.a) a.push(e.ty && x === e.a[0] ? null : yield* sv(x, env, fr)); return function* () { return yield* builtG(e, a); }; }
      if (f.k === 'sel' && f.m && !f.m.field) { const v = yield* ev(f.x, env, fr); let r = null; if (f.m.method && f.m.method.ptr && !f.m.path.length && U(f.x.t).k !== 'ptr' && U(f.x.t).k !== 'struct') r = yield* addr(f.x, env, fr); const b = bind(v, f.x.t, Object.assign({ name: f.n }, f.m), r), a = yield* args(e, env, fr); return () => b.run(a); }
      const fnv = yield* ev(e.f, env, fr), a = yield* args(e, env, fr); return () => callFn(fnv, a);
    }
    function* builtG(e, a) { if (e.bi === 'close') { const c = a[0]; if (c === null) plain('close of nil channel'); if (c.closed) plain('close of closed channel'); c.closed = true; let w; while ((w = pop(c.rq))) wake(w.g, { i: w.i, v: undefined, ok: false }); while ((w = pop(c.sq))) wake(w.g, { boom: true }); return undefined; } if (e.bi === 'panic') throw new Panic(a[0]); if (e.bi === 'print' || e.bi === 'println') { const l = []; for (const x of a) l.push(yield* fv(x.v, x.t, 'v', {})); io.ctx.e(l.join(e.bi === 'print' ? '' : ' ') + (e.bi === 'print' ? '' : '\n')); return undefined; } return built(e, a); }
    function built(e, a) {
      const t0_ = e.a[0] && e.a[0].t, u = t0_ && U(t0_); switch (e.bi) {
        case 'len': { const x = a[0]; if (typeof x === 'string') return utf8.encode(x).length; if (x === null) return 0; return x instanceof Mp ? x.m.size : x instanceof Ch ? x.q.length : x instanceof Ar ? x.a.length : x.n; } case 'cap': return a[0] === null ? 0 : a[0] instanceof Ch ? a[0].cap : a[0] instanceof Ar ? a[0].a.length : a[0].c;
        case 'append': { const s = a[0], add = e.dots ? (typeof a[1] === 'string' ? Array.from(utf8.encode(a[1])) : arr(a[1]).map(x => dup(x, u.e))) : a.slice(1); if (!add.length) return s; const n = s === null ? 0 : s.n, c = s === null ? 0 : s.c, need = n + add.length; if (need <= c) { add.forEach((x, i) => { s.a[s.o + n + i] = x; }); return new Sl(s.a, s.o, need, c); } const nc = need > 2 * c ? need + (need % 2 && need > 1 ? 1 : 0) : c < 256 ? 2 * c : Math.ceil(c * 1.25 + 192); const b = arr(s).concat(add); while (b.length < nc) b.push(zero(U(e.t).e)); return new Sl(b, 0, need, nc); }
        case 'make': { const y = U(e.ty); if (y.k === 'map') return new Mp(); if (y.k === 'chan') return new Ch(a[1] || 0); const n = a[1], c = a[2] === undefined ? n : a[2]; if (n < 0) die('makeslice: len out of range'); return new Sl(Array.from({ length: c }, () => zero(y.e)), 0, n, c); }
        case 'new': { const z = zero(e.ty); if (z instanceof St) return z; const c = { v: z }; return new Ref(() => c.v, v => { c.v = v; }); } case 'delete': if (a[0]) a[0].m.delete(keyOf(a[1], u.key)); return undefined; case 'clear': if (a[0]) a[0].m.clear(); return undefined;
        case 'copy': { const src = typeof a[1] === 'string' ? Array.from(utf8.encode(a[1])) : arr(a[1]), n = Math.min(a[0] === null ? 0 : a[0].n, src.length); for (let i = 0; i < n; i++) a[0].a[a[0].o + i] = src[i]; return n; }
        case 'min': return typeof a[0] === 'string' ? a.slice().sort()[0] : Math.min(...a); case 'max': return typeof a[0] === 'string' ? a.slice().sort().pop() : Math.max(...a); case 'recover': { const p = cur.pan; if (!p || p.done) return null; p.done = true; return p.p.v; } default: throw new Error(e.bi);
      }
    }
    function* ev1(e, env, fr) {
      switch (e.k) {
        case 'par': return yield* ev(e.x, env, fr); case 'lit': return e.v;
        case 'id': { const d = e.d; if (d.k === 'nil') return null; if (d.k === 'func') return fnOf(d.d, fr ? fr.P : prog); if (d.k === 'const') return d.v; return find(d, env).v; }
        case 'fn': { const n = e; if (!n.t0) { n.t0 = 1; n.file = fr && fr.n.file; } const P = fr ? fr.P : prog; return new Fn(a => invoke(Object.assign({}, n, { t: U(e.t), n: (fr && fr.n.n ? fr.n.n + '.' : '') + 'func1' }), env, undefined, a, P)); }
        case 'comp': {
          const t = e.ct, u = U(t); if (u.k === 'struct') { const s = zero(t); for (let i = 0; i < e.e.length; i++) { const z = e.e[i]; s.f[z.key ? z.key.n : u.f[i].n] = yield* sv(z.v, env, fr); } return s; } if (u.k === 'map') { const m = new Mp(); for (const z of e.e) { const kk = yield* sv(z.key, env, fr); m.m.set(keyOf(kk, u.key), [kk, yield* sv(z.v, env, fr)]); } return m; }
          const l = []; for (const z of e.e) l[z.at_] = yield* sv(z.v, env, fr); const n = u.k === 'array' ? u.n : l.length; for (let i = 0; i < n; i++) if (l[i] === undefined) l[i] = zero(u.e); return u.k === 'array' ? new Ar(l) : mk(l);
        }
        case 'sel': { if (e.pk) { const d = e.d; return d.k === 'func' ? fnOf(d.d, d.d.P) : find(d, env).v; } const v = yield* ev(e.x, env, fr); if (e.m.field) return base(v, e.m.path).f[e.n]; const b = bind(v, e.x.t, Object.assign({ name: e.n }, e.m), U(e.x.t).k === 'struct' || U(e.x.t).k === 'ptr' || isI(e.x.t) ? null : yield* addr(e.x, env, fr)); return new Fn(a => b.run(a)); }
        case 'idx': { const s = yield* ev(e.x, env, fr), i = yield* ev(e.i, env, fr); if (e.map) { const kk = keyOf(i, U(e.x.t).key), hit = s !== null && s.m.has(kk), v = hit ? s.m.get(kk)[1] : zero(U(e.x.t).e); return e.ok ? new Tup([v, hit]) : v; } if (typeof s === 'string') { const b = utf8.encode(s); if (i < 0 || i >= b.length) die('index out of range [' + i + '] with length ' + b.length); return b[i]; } const [a, j] = at(s, i); return a[j]; }
        case 'slice': { const s = yield* ev(e.x, env, fr), a = e.a ? yield* ev(e.a, env, fr) : 0; if (typeof s === 'string') { const by = utf8.encode(s), b = e.b ? yield* ev(e.b, env, fr) : by.length; if (b > by.length) die('slice bounds out of range [:' + b + '] with length ' + by.length); if (a > b || a < 0) die('slice bounds out of range [' + a + ':' + b + ']'); return text8.decode(by.slice(a, b)); } const z = s === null ? new Sl([], 0, 0, 0) : s instanceof Ar ? new Sl(s.a, 0, s.a.length, s.a.length) : s, b = e.b ? yield* ev(e.b, env, fr) : z.n; if (b > z.c || b < 0) die('slice bounds out of range [:' + b + '] with capacity ' + z.c); if (a > b || a < 0) die('slice bounds out of range [' + a + ':' + b + ']'); return s === null ? null : new Sl(z.a, z.o + a, b - a, z.c - a); }
        case 'star': { const p = yield* ev(e.x, env, fr); if (p === null) nil(); return p instanceof Ref ? p.get() : p; }
        case 'assert': { const v = yield* ev(e.x, env, fr), t = e.t, ok = v !== null && (isI(t) ? !lacks(v.t, t) : same(v.t, t)); if (e.ok) return new Tup(ok ? [isI(t) ? v : v.v, true] : [zero(t), false]); if (!ok) { const p = 'interface conversion: ' + (isI(t) ? (v === null ? 'interface is nil, not ' + tn(t, 1) : tn(v.t, 1) + ' is not ' + tn(t, 1) + ': missing method ' + Object.keys(U(t).m)[0]) : tn(e.x.t, 1).replace('any', 'interface {}') + ' is ' + (v === null ? 'nil' : tn(v.t, 1)) + ', not ' + tn(t, 1)); plain(p); } return isI(t) ? v : v.v; }
        case 'un': { if (e.op === '&') { const y = e.x.k === 'par' ? e.x.x : e.x; if (y.k === 'comp') { const v = yield* ev(y, env, fr); if (v instanceof St) return v; const c = { v }; return new Ref(() => c.v, z => { c.v = z; }); } return yield* addr(y, env, fr); } const v = yield* ev(e.x, env, fr); if (e.op === '<-') { const r = yield* recv(v), z = r.ok ? r.v : zero(U(e.x.t).e); return e.ok ? new Tup([z, r.ok]) : z; } return e.op === '!' ? !v : e.op === '-' ? wrap(-v, U(e.t)) + 0 : e.op === '^' ? Number(~BigInt(v)) : v; }
        case 'bin': { const a = yield* ev(e.x, env, fr); if (e.op === '&&') return a && (yield* ev(e.y, env, fr)); if (e.op === '||') return a || (yield* ev(e.y, env, fr)); const b = yield* ev(e.y, env, fr); return calc(e.op, a, b, e.ct || e.x.t); }
        case 'call': { spend(); if (e.conv) { const x = e.a[0], v = yield* ev(x, env, fr); return conv(v, x.t, e.conv); } const f = yield* ready(e, env, fr); return yield* f(); }
        default: throw new Fatal('simulator: this expression is not supported here (' + e.k + ', line ' + e.l + ').');
      }
    }
    const calc = (op, a, b, t) => { const u = U(t); if (op === '==' || op === '!=') return eqT(a, b, t) === (op === '=='); if ((op === '/' || op === '%') && u.kind === 'int' && b === 0) die('integer divide by zero'); if (u.kind === 'string' && op !== '+') { const x = utf8.encode(a), y = utf8.encode(b); let c = 0; for (let i = 0; i < Math.max(x.length, y.length) && !c; i++) c = (x[i] === undefined ? -1 : x[i]) - (y[i] === undefined ? -1 : y[i]); return op2(op, c, 0, B.int); } return op2(op, a, b, u); };
    const conv = (v, f, t) => { const u = U(t), g = U(f); if (u.k === 'iface') return v; if (u.kind === 'int') return wrap(g.kind === 'float' ? Math.trunc(v) : v, u); if (u.kind === 'string') { if (g.kind === 'int') return String.fromCodePoint(v >= 0 && v <= 0x10ffff ? v : 0xfffd); if (g.k === 'slice') return g.e === B.uint8 ? textOf(v) : arr(v).map(c => String.fromCodePoint(c)).join(''); return v; } if (u.k === 'slice' && g.kind === 'string') return u.e === B.uint8 ? bytesOf(v) : mk([...v].map(c => c.codePointAt(0))); return dup(v, t); };

    /* statements */
    function* list(b, env, fr) { for (let i = 0; i < b.length; i++) { const r = yield* st(b[i], env, fr); if (r) return r; } return null; }
    const loop = (r, s) => { if (r.brk && (!r.to || r.to === s.label)) return 'stop'; if (r.cont && (!r.to || r.to === s.label)) return 'next'; return 'out'; };
    function* st(s, env, fr) {
      spend(); const f = cur.fr[cur.fr.length - 1]; if (f) f.s = s; if (count && !fr.P.lib && s.k !== 'block') count.add(s);
      switch (s.k) {
        case 'expr': yield* ev(s.x, env, fr); return null; case 'block': return yield* list(s.b, Env(env), fr);
        case 'decl': { if (s.what !== 'var') return null; for (const d of s.l1) yield* vars(d, env, fr); return null; }
        case 'def': case 'asg': {
          let l; const T = s.lhs.map(x => x.t); if (s.rhs.length !== s.lhs.length) { const places = s.k === 'asg' ? yield* refs(s.lhs, env, fr) : null, t = yield* ev(s.rhs[0], env, fr); l = t.l.map((v, i) => packed(v, s.packs && s.packs[i])); if (places) { places.forEach((p, i) => { if (p) store(p, l[i], T[i]); }); return null; } } else if (s.k === 'asg') { const places = yield* refs(s.lhs, env, fr); l = []; for (const x of s.rhs) l.push(yield* sv(x, env, fr)); places.forEach((p, i) => { if (p) store(p, l[i], T[i]); }); return null; } else { l = []; for (const x of s.rhs) l.push(yield* sv(x, env, fr)); }
          s.vs.forEach((v, i) => { if (!v) return; if (v.set) { const c = find(v.v, env); if (c.v instanceof St && U(v.v.t).k === 'struct') c.v.f = l[i].f; else c.v = l[i]; } else put(env, v.v, l[i]); }); return null;
        }
        case 'opas': { const r = yield* ref(s.x, env, fr), b = yield* ev(s.y, env, fr); r.set(calc(s.op, r.get(), b, s.ct)); return null; } case 'inc': { const r = yield* ref(s.x, env, fr); r.set(calc(s.op, r.get(), 1, s.x.t)); return null; }
        case 'send': { const c = yield* ev(s.ch, env, fr), v = yield* sv(s.v, env, fr); yield* send(c, v); return null; }
        case 'go': { const g = yield* ready(s.x, env, fr); go(function* () { yield* g(); }()); return null; } case 'defer': fr.d.push(yield* ready(s.x, env, fr)); return null;
        case 'ret': { let v; if (s.tup) { const t = yield* ev(s.x[0], env, fr); v = new Tup(t.l.map((x, i) => packed(x, s.packs[i]))); } else if (s.x.length === 1) v = yield* sv(s.x[0], env, fr); else if (s.x.length) { const l = []; for (const x of s.x) l.push(yield* sv(x, env, fr)); v = new Tup(l); } if (fr.n.nr && s.x.length) { const l = v instanceof Tup ? v.l : [v]; fr.n.nr.forEach((q, i) => { if (q.n !== '_') find(q, env).v = l[i]; }); } return { ret: true, v }; }
        case 'if': { const e = Env(env); if (s.init) yield* st(s.init, e, fr); if (yield* ev(s.cond, e, fr)) return yield* list(s.th.b, Env(e), fr); return s.el ? yield* st(s.el, e, fr) : null; }
        case 'for': { let e = Env(env); if (s.init) yield* st(s.init, e, fr); for (;;) { spend(); if (s.cond && !(yield* ev(s.cond, e, fr))) return null; const r = yield* list(s.body.b, Env(e), fr); if (r) { const z = loop(r, s); if (z === 'stop') return null; if (z === 'out') return r; } const n = Env(env); e.m.forEach((c, v) => n.m.set(v, { v: c.v })); e = n; if (s.post) yield* st(s.post, e, fr); } }
        case 'forr': {
          const x = yield* ev(s.x, env, fr), u = U(s.x.t); let i = 0, it; const src = u.kind === 'string' ? (() => { const l = []; let o = 0; for (const c of x) { l.push([o, c.codePointAt(0)]); o += utf8.encode(c).length; } return l; })() : u.k === 'map' && x ? (() => { const l = [...x.m.keys()]; const r = l.length > 1 ? Math.floor(Math.random() * l.length) : 0; return l.slice(r).concat(l.slice(0, r)); })() : null, n = u.kind === 'int' ? x : u.k === 'slice' ? (x === null ? 0 : x.n) : u.k === 'array' ? x.a.length : src ? src.length : 0;
          for (;;) {
            spend(); if (u.k === 'chan') { const r = yield* recv(x); if (!r.ok) return null; it = [r.v]; } else { if (i >= n) return null; if (u.kind === 'int') it = [i]; else if (u.kind === 'string') it = src[i]; else if (u.k === 'map') { if (!x.m.has(src[i])) { i++; continue; } it = x.m.get(src[i]); it = [it[0], dup(it[1], u.e)]; } else it = [i, s.lhs.length > 1 ? dup(u.k === 'array' ? x.a[i] : x.a[x.o + i], u.e) : null]; i++; }
            const e = Env(env); if (s.def) s.vs.forEach((v, j) => { if (v) put(e, v, it[j]); }); else for (let j = 0; j < s.lhs.length; j++) if (!s.lhs[j].blank) store(yield* ref(s.lhs[j], env, fr), it[j], s.lhs[j].t); const r = yield* list(s.body.b, e, fr); if (r) { const z = loop(r, s); if (z === 'stop') return null; if (z === 'out') return r; }
          }
        }
        case 'switch': { const e = Env(env); if (s.init) yield* st(s.init, e, fr); const v = s.tag ? yield* ev(s.tag, e, fr) : true; let hit = -1; for (let i = 0; i < s.cs.length && hit < 0; i++) for (const x of s.cs[i].e || []) { const w = yield* ev(x, e, fr); if (s.tag ? eqT(v, w, s.tag.t) : w) { hit = i; break; } } if (hit < 0) hit = s.cs.findIndex(c => !c.e); while (hit >= 0) { const r = yield* list(s.cs[hit].b, Env(e), fr); if (r && r.fall) { hit++; continue; } if (r && r.brk && (!r.to || r.to === s.label)) return null; return r; } return null; }
        case 'tswitch': { const e = Env(env); if (s.init) yield* st(s.init, e, fr); const v = yield* ev(s.x, e, fr); let c = s.cs.find(z => (z.e || []).length && z.ty.some(t => (t === null ? v === null : v !== null && (isI(t) ? !lacks(v.t, t) : same(v.t, t))))); if (!c) c = s.cs.find(z => !z.e); if (!c) return null; const b = Env(e); if (c.v) put(b, c.v, c.ty.length === 1 && c.ty[0] && !isI(c.ty[0]) ? v.v : v); const r = yield* list(c.b, b, fr); return r && r.brk && (!r.to || r.to === s.label) ? null : r; }
        case 'select': {
          const L = []; let def = null; for (const c of s.cs) { if (!c.s) { def = c; continue; } if (c.s.k === 'send') L.push({ c, ch: yield* ev(c.s.ch, env, fr), v: yield* sv(c.s.v, env, fr), snd: true }); else L.push({ c, ch: yield* ev(c.rx.x, env, fr) }); }
          let pick = null, got; for (const x of L) { if (x.ch === null) continue; if (x.snd) { if (send1(x.ch, x.v)) { pick = x; break; } } else { const r = recv1(x.ch); if (r) { pick = x; got = r; break; } } }
          if (!pick) { if (def) { const r = yield* list(def.b, Env(env), fr); return r && r.brk && (!r.to || r.to === s.label) ? null : r; } const sel = { done: false }; L.forEach((x, i) => { if (x.ch !== null) (x.snd ? x.ch.sq : x.ch.rq).push({ g: cur, sel, i, v: x.v }); }); const r = yield* park(L.length ? 'select' : 'select (no cases)'); if (r.boom) plain('send on closed channel'); pick = L[r.i]; got = r; }
          const e = Env(env), S = pick.c.s; if (!pick.snd && S.k !== 'expr') { const z = got.ok ? got.v : zero(U(pick.c.rx.x.t).e), l = [z, got.ok]; if (S.k === 'def') S.vs.forEach((v, i) => { if (v) put(e, v.v, l[i]); }); else for (let i = 0; i < S.lhs.length; i++) if (!S.lhs[i].blank) store(yield* ref(S.lhs[i], env, fr), l[i], S.lhs[i].t); } const r = yield* list(pick.c.b, e, fr); return r && r.brk && (!r.to || r.to === s.label) ? null : r;
        }
        case 'break': return { brk: true, to: s.to }; case 'continue': return { cont: true, to: s.to }; case 'fall': return { fall: true }; default: throw new Fatal('simulator: this statement is not supported here.');
      }
    }
    function* refs(l, env, fr) { const r = []; for (const x of l) r.push(x.blank ? null : yield* ref(x, env, fr)); return r; }
    function* vars(d, env, fr, glob) { let l = null; if (d.v) { if (d.v.length !== d.ns.length) { const t = yield* ev(d.v[0], env, fr); l = t.l.map((v, i) => packed(v, d.packs && d.packs[i])); } else { l = []; for (const x of d.v) l.push(yield* sv(x, env, fr)); } } d.vs.forEach((v, i) => { if (!v) return; const x = l ? l[i] : zero(v.t); if (glob) globals.set(v, { v: x }); else put(env, v, x); }); }

    /* fmt */
    function* fv(v, t, verb, o, deep) { // one value as text
      if (t === undefined) return '<nil>'; const u = U(t); if (verb !== 'T' && !o.sharp && 'vsq'.includes(verb) && u.k !== 'iface') { if (t.rt) return v.startsWith('assignment') ? v : 'runtime error: ' + v; for (const m of ['Error', 'String']) { const q = member(t, m); if (q && !q.field && !(q.method && q.method.ptr && U(t).k !== 'ptr')) { if (v === null) return '<nil>'; return yield* method(new Bx(t, v), m); } } }
      switch (u.k) {
        case 'basic': return u.kind === 'string' ? (o.sharp ? quote(v) : v) : u.kind === 'float' ? fl(v) : String(v); case 'iface': return v === null ? '<nil>' : yield* fv(v.v, v.t, verb, o, true);
        case 'slice': case 'array': { const l = u.k === 'array' ? v.a : arr(v), r = []; for (const x of l) r.push(yield* fv(x, u.e, verb, o, true)); return o.sharp ? tn(t, 1) + (v === null ? '(nil)' : '{' + r.join(', ') + '}') : '[' + r.join(' ') + ']'; }
        case 'map': { const l = v === null ? [] : [...v.m.values()], r = []; l.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)); for (const [a, b] of l) r.push((yield* fv(a, u.key, verb, o, true)) + ':' + (yield* fv(b, u.e, verb, o, true))); return (o.sharp ? tn(t, 1) + '{' : 'map[') + r.join(o.sharp ? ', ' : ' ') + (o.sharp ? '}' : ']'); }
        case 'struct': { const r = []; for (const f of u.f) r.push((o.plus || o.sharp ? f.n + ':' : '') + (yield* fv(v.f[f.n], f.t, verb, o, true))); return (o.sharp ? tn(t, 1) : '') + '{' + r.join(o.sharp ? ', ' : ' ') + '}'; }
        case 'ptr': if (v === null) return '<nil>'; if (v instanceof St && U(u.e).k === 'struct' && !deep) return '&' + (yield* fv(v, u.e, verb, o, true)); return '0xc000012' + (120 + (tid % 8) * 8).toString(16).padStart(3, '0'); case 'func': return v === null ? '<nil>' : '0x4a2f60'; case 'chan': return v === null ? '<nil>' : '0xc0000240e0'; default: return '?';
      }
    }
    function* sprint(l, ln) { let s = ''; for (let i = 0; i < l.length; i++) { const b = l[i], str = b && U(b.t).kind === 'string', p = l[i - 1], ps = p && U(p.t).kind === 'string'; if (i && (ln || (!str && !ps))) s += ' '; s += b === null ? '<nil>' : yield* fv(b.v, b.t, 'v', {}); } return s + (ln ? '\n' : ''); }
    function* sprintf(f, l) {
      let out = '', i = 0; const re = /%([-+# 0]*)(\*|\d+)?(?:\.(\*|\d*))?(.)?/gs; let last = 0, m; while ((m = re.exec(f))) {
        out += f.slice(last, m.index); last = re.lastIndex; const verb = m[4]; if (verb === undefined) { out += '%!(NOVERB)'; continue; } if (verb === '%') { out += '%'; continue; } const o = { plus: m[1].includes('+'), minus: m[1].includes('-'), sharp: m[1].includes('#'), zero: m[1].includes('0'), sp: m[1].includes(' ') }; let w = m[2] === '*' ? l[i++].v : m[2] ? +m[2] : 0; const pr = m[3] === undefined ? null : m[3] === '*' ? l[i++].v : +m[3]; if (w < 0) { o.minus = true; w = -w; }
        if (i >= l.length) { out += '%!' + verb + '(MISSING)'; continue; } const b = l[i++], wrong = function* () { return '%!' + verb + '(' + (b === null ? '<nil>' : tn(b.t, 1) + '=' + (yield* fv(b.v, b.t, 'v', {}))) + ')'; }; let s; const u = b && U(b.t), v = b && b.v;
        if (verb === 'T') s = b === null ? '<nil>' : tn(b.t, 1); else if (b === null) s = verb === 'v' ? '<nil>' : '%!' + verb + '(<nil>)'; else if (verb === 'v' || verb === 'w') { s = yield* fv(v, b.t, 'v', o); if (u.kind === 'float' && pr !== null) s = String(+v.toPrecision(pr || 1)); }
        else if (verb === 's' || verb === 'q') { const text = u.kind === 'string' || member(b.t, 'Error') || member(b.t, 'String'); if (verb === 'q' && u.kind === 'int' && !text) s = "'" + String.fromCodePoint(v) + "'"; else if (u.k === 'slice' && u.e === B.uint8) s = textOf(v); else if (text) s = yield* fv(v, b.t, 's', {}); else if (u.k === 'slice') { const r = []; for (const x of arr(v)) r.push(yield* sprintf('%' + verb, [isI(u.e) ? x : new Bx(u.e, x)])); s = '[' + r.join(' ') + ']'; } else s = yield* wrong(); if (pr !== null) s = [...s].slice(0, pr).join(''); if (verb === 'q' && text) s = quote(s); }
        else if (verb === 'd' || verb === 'b' || verb === 'o' || verb === 'c' || verb === 'U') { if (u.k === 'slice' && verb === 'd') { s = '[' + arr(v).join(' ') + ']'; } else if (u.kind !== 'int') s = yield* wrong(); else s = verb === 'c' ? String.fromCodePoint(v) : verb === 'U' ? 'U+' + v.toString(16).toUpperCase().padStart(4, '0') : (o.plus && v >= 0 ? '+' : '') + v.toString({ d: 10, b: 2, o: 8 }[verb]); }
        else if (verb === 'x' || verb === 'X') { s = u.kind === 'int' ? (o.sharp ? '0x' : '') + v.toString(16) : u.kind === 'string' ? Array.from(utf8.encode(v)).map(x => x.toString(16).padStart(2, '0')).join('') : u.k === 'slice' ? arr(v).map(x => x.toString(16).padStart(2, '0')).join('') : yield* wrong(); if (verb === 'X') s = s.toUpperCase(); }
        else if ('fFeEgG'.includes(verb)) { if (u.kind !== 'float') s = yield* wrong(); else s = (o.plus && v >= 0 ? '+' : '') + (verb === 'f' || verb === 'F' ? v.toFixed(pr === null ? 6 : pr) : verb === 'e' ? v.toExponential(pr === null ? 6 : pr).replace(/e([+-])(\d)$/, 'e$10$2') : pr === null ? fl(v, 'g') : String(+v.toPrecision(pr || 1))); }
        else if (verb === 't') s = u.kind === 'bool' ? String(v) : yield* wrong(); else if (verb === 'p') s = '0xc000012120'; else s = yield* wrong(); const n = [...s].length; if (w > n) s = o.minus ? s + ' '.repeat(w - n) : o.zero && u && u.k === 'basic' && u.kind !== 'string' ? (/^[+-]/.test(s) ? s[0] + '0'.repeat(w - n) + s.slice(1) : '0'.repeat(w - n) + s) : ' '.repeat(w - n) + s; out += s;
      }
      out += f.slice(last); if (i < l.length) { const r = []; for (const b of l.slice(i)) r.push(b === null ? '<nil>' : tn(b.t, 1) + '=' + (yield* fv(b.v, b.t, 'v', {}))); out += '%!(EXTRA ' + r.join(', ') + ')'; } return out;
    }

    /* functions in JavaScript */
    function N() {
      const w = (fd, s) => { if (fd === 2) io.ctx.e(s); else if (opt.out) opt.out(s); else io.ctx.o(s); }, two = (...l) => new Tup(l), STAT = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 304: 'Not Modified', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 418: "I'm a teapot", 429: 'Too Many Requests', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout' };
      const sortBy = (l, f) => { if (l === null) return; const b = arr(l).sort(f); b.forEach((x, i) => { l.a[l.o + i] = x; }); }, cutset = c => '[' + c.replace(/[\]\\^-]/g, '\\$&') + ']+';
      const n = {
        'errors.as'(err, tg) { const t = U(tg.t); if (t.k !== 'ptr') plain('errors: target must be a non-nil pointer'); const want = t.e; if (isI(want) ? !lacks(err.t, want) : same(err.t, want)) { if (tg.v instanceof Ref) tg.v.set(isI(want) ? err : err.v); else tg.v.f = err.v.f; return true; } return false; },
        *'fmt.Println'(a) { const s = yield* sprint(arr(a), true); w(1, s); return two(utf8.encode(s).length, null); }, *'fmt.Printf'(f, a) { const s = yield* sprintf(f, arr(a)); w(1, s); return two(utf8.encode(s).length, null); }, *'fmt.Print'(a) { const s = yield* sprint(arr(a)); w(1, s); return two(utf8.encode(s).length, null); }, *'fmt.Sprintf'(f, a) { return yield* sprintf(f, arr(a)); }, *'fmt.Sprint'(a) { return yield* sprint(arr(a)); }, *'fmt.Sprintln'(a) { return yield* sprint(arr(a), true); },
        'fmt.wrapped'(f, a) { let i = 0, hit = null; for (const m of f.matchAll(/%[-+# 0]*\d*(?:\.\d+)?(.)/g)) { if (m[1] === '%') continue; const b = arr(a)[i++]; if (m[1] === 'w' && b && !hit && member(b.t, 'Error')) hit = b; } return hit; },
        'os.out': (fd, s) => { w(fd, s); }, 'os.in'() { if (stdin === null) stdin = io.in || ''; const s = stdin; stdin = ''; return s; }, 'os.back': s => { stdin = s; }, 'os.eof': () => findG('io', 'EOF'), 'os.args': () => mk((opt.args || ['main']).slice()), 'os.Exit': c => { throw new Quit(c & 255); }, 'os.Getenv': x => opt.env[x] || '', 'os.LookupEnv': x => two(opt.env[x] || '', has(opt.env, x)), 'os.Hostname': () => two(k.s.host, null),
        'os.read'(p) { try { return two(k.read(p), ''); } catch (e) { return two('', (e.message || '').replace(/^N/, 'n').replace(/^P/, 'p').replace(/^I/, 'i')); } }, 'os.write'(p, t) { try { k.write(p, t); return ''; } catch (e) { return (e.message || 'permission denied').replace(/^.*: /, '').toLowerCase(); } },
        'time.Duration.String': durS, 'time.now': () => Math.round((t0 + nowMs()) * 1e6), *'time.Sleep'(d) { const g = cur; timer(d / 1e6, () => wake(g)); yield* park('sleep'); }, 'time.start': (d, f) => timer(d / 1e6, () => { go(callFn(f, [])); }), 'time.stop': id => { const i = timers.findIndex(t => t.id === id); if (i < 0) return false; timers.splice(i, 1); return true; },
        'time.Time.Format'(t, l) { const d = new Date(t.f.ns / 1e6), z = (x, m) => String(x).padStart(m || 2, '0'), M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], h = d.getHours(); return l.replace(/2006|01|02|15|04|05|\.000|Z07:00|January|Jan|Monday|Mon|MST|3|PM/g, x => ({ 2006: d.getFullYear(), '01': z(d.getMonth() + 1), '02': z(d.getDate()), 15: z(h), '04': z(d.getMinutes()), '05': z(d.getSeconds()), '.000': '.' + z(d.getMilliseconds(), 3), 'Z07:00': 'Z', January: M[d.getMonth()], Jan: M[d.getMonth()].slice(0, 3), Monday: D[d.getDay()], Mon: D[d.getDay()].slice(0, 3), MST: 'UTC', 3: h % 12 || 12, PM: h < 12 ? 'AM' : 'PM' }[x])); },
        'time.parse'(s) { if (s === '0') return two(0, true); if (!/^[-+]?(\d+(\.\d*)?|\.\d+)(ns|us|µs|ms|s|m|h)((\d+(\.\d*)?|\.\d+)(ns|us|µs|ms|s|m|h))*$/.test(s)) return two(0, false); let v = 0; for (const m of s.matchAll(/([\d.]+)(ns|us|µs|ms|s|m|h)/g)) v += m[1] * { ns: 1, us: 1e3, 'µs': 1e3, ms: 1e6, s: 1e9, m: 6e10, h: 36e11 }[m[2]]; return two(Math.round(s[0] === '-' ? -v : v), true); },
        'sync.fatal': s => { throw new Fatal('fatal error: ' + s + '\n\ngoroutine 1 [running]:\n' + trace(cur)); }, *'sync.hang'(why, c) { const r = recv1(c); if (r) return; c.rq.push({ g: cur }); yield* park(why); },
        'net/http.StatusText': c => STAT[c] || '', 'net/http.key': s => s.toLowerCase().replace(/(^|-)[a-z]/g, x => x.toUpperCase()),
        'net/http.split'(u) { const q = u.length > 120 ? u.slice(0, 120) : u; if (/^:/.test(u)) return two('', '', '', 'missing protocol scheme'); if (/\s/.test(u.split('/')[2] || '')) return two('', '', '', 'invalid character " " in host name'); if (/^[\w.]+:\d+/.test(q) && !/^\w+:\/\//.test(q) && /^\d|\./.test(q)) return two('', '', '', 'first path segment in URL cannot contain colon'); const m = u.match(/^(\w+):\/\/([^/?#]*)([^?#]*)(?:\?([^#]*))?/); return m ? two(m[2], m[3] || '/', m[4] || '', '') : two('', u, '', ''); },
        'net/http.start'(method_, u, data, h, ch) {
          let x; const host = u.split('/')[2] || '', name = host.replace(/:\d+$/, ''), port = (host.match(/:(\d+)$/) || [])[1] || (/^https/.test(u) ? '443' : '80'); try { const head = {}; if (h) h.m.forEach(([a, b]) => { head[a] = arr(b)[0]; }); x = k.sim.fetch(u, { method: method_, body: data || undefined, headers: head, agent: 'Go-http-client/1.1' }); } catch (e) { x = { err: [7, e.message] }; } const T = member({ k: 'x' }, 'x') || null, A = (code, text, ct, bad) => new St({ code, text, ctype: ct, bad }); let ms = 2 + ((host.length * 7 + u.length * 3) % 40) / 10, a;
          if (x.err) { const ip = x.ip || (/^[\d.]+$/.test(name) ? name : name === 'localhost' ? '127.0.0.1' : '127.0.0.1'); a = { 6: 'dial tcp: lookup ' + name + ' on 127.0.0.53:53: no such host', 7: 'dial tcp ' + (name === 'localhost' ? '127.0.0.1' : ip) + ':' + port + ': connect: ' + (/No route|unreach/i.test(x.err[1]) ? 'no route to host' : 'connection refused'), 28: 'dial tcp ' + ip + ':' + port + ': i/o timeout', 60: 'tls: failed to verify certificate: x509: certificate signed by unknown authority' }[x.err[0]] || 'EOF'; if (x.err[0] === 28) ms = 30000; a = A(0, '', '', a); } else { if (x.slow) ms = x.slow; const box = k.s.box; if (/^https/.test(u) && box && box.kind === 'scratch' && !k.sim.get('/etc/ssl/certs/ca-certificates.crt')) a = A(0, '', '', 'tls: failed to verify certificate: x509: certificate signed by unknown authority'); else a = A(x.status, method_ === 'HEAD' ? '' : x.body || '', (x.headers && (x.headers['content-type'] || x.headers['Content-Type'])) || '', ''); } void T; if (!x.err && !/^(localhost|[\d.]+)$|\.test$/.test(name) && !(k.s.box)) ms += 80; timer(ms, () => { if (!send1(ch, a)) ch.q.push(a); });
        },
        'net/http.ListenAndServe'() { throw new Fatal('simulator: a Go web server cannot stay running here. Use Go on your practice server, or test the handler with net/http/httptest.'); },
        'strings.Contains': (a, b) => a.includes(b), 'strings.ContainsAny': (a, b) => [...b].some(c => a.includes(c)), 'strings.HasPrefix': (a, b) => a.startsWith(b), 'strings.HasSuffix': (a, b) => a.endsWith(b), 'strings.Index': (a, b) => { const i = a.indexOf(b); return i < 0 ? i : utf8.encode(a.slice(0, i)).length; }, 'strings.LastIndex': (a, b) => { const i = a.lastIndexOf(b); return i < 0 ? i : utf8.encode(a.slice(0, i)).length; }, 'strings.Count': (a, b) => (b === '' ? [...a].length + 1 : a.split(b).length - 1), 'strings.Split': (a, b) => mk(b === '' ? [...a] : a.split(b)), 'strings.SplitN': (a, b, c) => { const l = a.split(b); return mk(c < 0 || l.length <= c ? l : l.slice(0, c - 1).concat(l.slice(c - 1).join(b))); }, 'strings.Fields': a => mk(a.split(/\s+/).filter(Boolean)), 'strings.Join': (l, s) => arr(l).join(s), 'strings.Repeat': (s, c) => (c < 0 ? plain('strings: negative Repeat count') : s.repeat(c)),
        'strings.Replace': (s, a, b, c) => { if (c < 0) return s.split(a).join(b); let i = 0; while (c-- > 0 && (i = s.indexOf(a, i)) >= 0) { s = s.slice(0, i) + b + s.slice(i + a.length); i += b.length; } return s; }, 'strings.ReplaceAll': (s, a, b) => s.split(a).join(b), 'strings.ToUpper': s => s.toUpperCase(), 'strings.ToLower': s => s.toLowerCase(), 'strings.TrimSpace': s => s.trim(), 'strings.Trim': (s, c) => s.replace(new RegExp('^' + cutset(c)), '').replace(new RegExp(cutset(c) + '$'), ''), 'strings.TrimLeft': (s, c) => s.replace(new RegExp('^' + cutset(c)), ''), 'strings.TrimRight': (s, c) => s.replace(new RegExp(cutset(c) + '$'), ''), 'strings.TrimPrefix': (s, p) => (s.startsWith(p) ? s.slice(p.length) : s), 'strings.TrimSuffix': (s, p) => (p && s.endsWith(p) ? s.slice(0, -p.length) : s), 'strings.EqualFold': (a, b) => a.toLowerCase() === b.toLowerCase(),
        'strconv.Itoa': i => String(i), 'strconv.Quote': quote, 'strconv.num': (s, f) => ((f ? /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i : /^[-+]?\d+$/).test(s) ? two(Number(s), true) : two(0, false)),
        'sort.Strings': l => sortBy(l, (a, b) => (a < b ? -1 : a > b ? 1 : 0)), 'sort.Ints': l => sortBy(l, (a, b) => a - b), 'sort.Float64s': l => sortBy(l, (a, b) => a - b), *'sort.Slice'(b, f) { const l = b.v; if (l === null) return; for (let i = 1; i < l.n; i++) for (let j = i; j > 0 && (yield* callFn(f, [j, j - 1])); j--) { const a = l.a, x = a[l.o + j]; a[l.o + j] = a[l.o + j - 1]; a[l.o + j - 1] = x; } },
        'encoding/json.enc'(v, p, ind, pretty) { try { const s = JSON.stringify(js(v, ANY), null, pretty ? ind : undefined); return two((pretty && p ? s.split('\n').join('\n' + p) : s).replace(/[<>&]/g, c => '\\u00' + c.charCodeAt(0).toString(16)), ''); } catch (e) { if (typeof e === 'string') return two('', e); throw e; } },
        'encoding/json.dec'(s, b) { let x; try { x = JSON.parse(s); } catch (e) { return s.trim() === '' || /end of (JSON|data)/i.test(e.message) ? 'unexpected end of JSON input' : "invalid character '" + (s.trim().match(/^[^{["\d\-tfn]/) || [s.trim().slice(-1)])[0] + "' looking for beginning of value"; } if (!b || U(b.t).k !== 'ptr') return 'json: Unmarshal(non-pointer ' + (b ? tn(b.t, 1) : 'nil') + ')'; try { const t = U(b.t).e, old = b.v instanceof Ref ? b.v.get() : b.v, y = un(x, t, '', old); if (b.v instanceof Ref) b.v.set(y); else b.v.f = y.f; return ''; } catch (e) { if (typeof e === 'string') return e; throw e; } },
        'testing.T.Fail': t => { t.x.bad = true; }, 'testing.T.FailNow': t => { t.x.bad = true; throw new Leave('t'); }, 'testing.T.Failed': t => t.x.bad, 'testing.T.Cleanup': (t, f) => { t.x.clean.unshift(f); },
        *'testing.T.Log'(t, a) { t.x.log.push([place(), (yield* sprint(arr(a), true)).trimEnd()]); }, *'testing.T.Logf'(t, f, a) { t.x.log.push([place(), yield* sprintf(f, arr(a))]); }, *'testing.T.Error'(t, a) { t.x.bad = true; t.x.log.push([place(), (yield* sprint(arr(a), true)).trimEnd()]); }, *'testing.T.Errorf'(t, f, a) { t.x.bad = true; t.x.log.push([place(), yield* sprintf(f, arr(a))]); }, *'testing.T.Fatal'(t, a) { t.x.bad = true; t.x.log.push([place(), (yield* sprint(arr(a), true)).trimEnd()]); throw new Leave('t'); }, *'testing.T.Fatalf'(t, f, a) { t.x.bad = true; t.x.log.push([place(), yield* sprintf(f, arr(a))]); throw new Leave('t'); }, *'testing.T.Skip'(t, a) { t.x.skip = true; t.x.log.push([place(), (yield* sprint(arr(a), true)).trimEnd()]); throw new Leave('t'); },
        *'testing.T.Run'(t, name, f) { const lv = t.f.name.split('/').length - 1; if (opt.only && opt.only[lv] && !new RegExp(opt.only[lv]).test(name.replace(/\s/g, '_'))) return true; const c = newT(t.f.name + '/' + name.replace(/\s/g, '_'), t); t.x.kids.push(c); yield* runT(c, f); if (c.x.bad) t.x.bad = true; return !c.x.bad; }
      };
      ['Sqrt', 'Floor', 'Ceil', 'Abs', 'Pow', 'Max', 'Min'].forEach(f => { n['math.' + f] = Math[f.toLowerCase()]; }); n['math.Round'] = x => Math.sign(x) * Math.round(Math.abs(x)); n['math.Inf'] = x => (x < 0 ? -Infinity : Infinity); return n;
    }
    const jn = f => { const m = (f.tag || '').match(/json:"([^"]*)"/), p = m ? m[1].split(',') : ['']; return { n: p[0] || f.n, skip: p[0] === '-' || !/^[A-Z]/.test(f.n), omit: p.includes('omitempty') }; };
    function js(v, t) { const u = U(t); if (t.pkg === 'time' && t.n === 'Time') return natives['time.Time.Format'](v, '2006-01-02T15:04:05Z07:00'); switch (u.k) { case 'iface': return v === null ? null : js(v.v, v.t); case 'basic': return v; case 'ptr': return v === null ? null : js(v instanceof Ref ? v.get() : v, u.e); case 'struct': { const o = {}; u.f.forEach(f => { const j = jn(f), x = v.f[f.n]; if (j.skip) return; if (j.omit && (x === null || x === 0 || x === '' || x === false || (x instanceof Sl && !x.n))) return; o[j.n] = js(x, f.t); }); return o; } case 'slice': return v === null ? null : u.e === B.uint8 ? btoa(String.fromCharCode(...arr(v))) : arr(v).map(x => js(x, u.e)); case 'array': return v.a.map(x => js(x, u.e)); case 'map': { if (v === null) return null; const o = {}; [...v.m.values()].map(([a, b]) => [String(a), b]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([a, b]) => { o[a] = js(b, u.e); }); return o; } default: throw 'json: unsupported type: ' + tn(t, 1); } }
    function un(x, t, path, old) {
      const u = U(t), what = x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x === 'boolean' ? 'bool' : typeof x, no = () => { throw 'json: cannot unmarshal ' + what + ' into Go ' + (path ? 'struct field ' + path + ' of type ' : 'value of type ') + tn(t, 1); }; if (x === null) return zero(t);
      switch (u.k) { case 'iface': return typeof x === 'string' ? new Bx(B.string, x) : typeof x === 'number' ? new Bx(B.float64, x) : typeof x === 'boolean' ? new Bx(B.bool, x) : Array.isArray(x) ? new Bx({ k: 'slice', e: ANY }, un(x, { k: 'slice', e: ANY })) : new Bx({ k: 'map', key: B.string, e: ANY }, un(x, { k: 'map', key: B.string, e: ANY })); case 'basic': if (u.kind === 'string' ? typeof x !== 'string' : u.kind === 'bool' ? typeof x !== 'boolean' : typeof x !== 'number' || (u.kind === 'int' && !Number.isInteger(x))) no(); return x; case 'ptr': { const v = un(x, u.e, path); if (v instanceof St) return v; const c = { v }; return new Ref(() => c.v, z => { c.v = z; }); } case 'slice': if (!Array.isArray(x)) no(); return mk(x.map(y => un(y, u.e, path))); case 'map': { if (what !== 'object') no(); const m = new Mp(); Object.keys(x).forEach(q => m.m.set(q, [q, un(x[q], u.e, path)])); return m; } case 'struct': { if (what !== 'object') no(); const s = old instanceof St ? dup(old, t) : zero(t); Object.keys(x).forEach(q => { const f = u.f.find(z => jn(z).n === q && !jn(z).skip) || u.f.find(z => jn(z).n.toLowerCase() === q.toLowerCase() && !jn(z).skip); if (f) s.f[f.n] = un(x[q], f.t, tn(t) + '.' + jn(f).n); }); return s; } default: return no(); }
    }
    const place = () => { const f = cur.fr.filter(x => !x.lib).pop(); return f ? f.file + ':' + f.s.l : ''; };
    const newT = (name, up) => { const t = new St({ name }); Object.defineProperty(t, 'x', { value: { bad: false, skip: false, log: [], kids: [], clean: [], up, at: 0 }, enumerable: false }); return t; };
    function* runT(t, f) { const x = t.x, s0 = nowMs(), keep = cur.fr.length; if (opt.verbose) opt.say('=== RUN   ' + t.f.name); try { yield* callFn(f, [t]); } catch (e) { if (!(e instanceof Leave)) throw e; cur.fr.length = keep; } for (const c of x.clean) yield* callFn(c, []); x.at = (nowMs() - s0) / 1000; }
    const findG = (path, n) => globals.get(progOf_[path].G[n]).v, progOf_ = {};

    /* start: first the packages that are used, then main */
    const order = [], visit = P => { if (progOf_[P.path]) return; progOf_[P.path] = P; P.uses.forEach(visit); order.push(P); }; visit(prog); order.forEach(P => P.files.forEach(f => f.ast.decls.forEach(d => { if (d.k === 'func') { d.P = P; d.file = f.name; d.fnv = null; } })));
    function* boot(P) { const fr = { d: [], P, n: { file: P.files[0].name, n: 'init' } }; cur.fr = [{ name: 'init', lib: P.lib, file: P.files[0].name }]; for (const d of P.inits) { yield* vars(d, null, fr, true); if (!P.lib && opt.ld) d.ns.forEach(n => { const q = (P.path === 'main' || P.name === 'main' ? 'main' : P.path) + '.' + n.v; if (has(opt.ld, q)) { const c = globals.get(P.G[n.v]); if (c && typeof c.v === 'string') c.v = opt.ld[q]; } }); } for (const f of P.files) for (const d of f.ast.decls) if (d.k === 'func' && d.n === 'init' && !d.recv) yield* fnOf(d, P).run([]); }
    return {
      run() { return drive(go(function* () { for (const P of order) yield* boot(P); cur.fr = []; yield* fnOf(prog.G.main.d, prog).run([]); }())); },
      // Runs the tests. Gives [name, T, ...].
      tests(names) { const all = []; const code = drive(go(function* () { for (const P of order) yield* boot(P); cur.fr = []; for (const n of names) { const t = newT(n, null); all.push(t); yield* runT(t, fnOf(prog.G[n].d, prog)); if (opt.verbose || t.x.bad) report(t, 0, opt.say); } }())); return { all, code }; }, nowMs
    };
    function report(t, d, say) { const x = t.x, pad = '    '.repeat(d); if (d && !opt.verbose && !x.bad) return; say(pad + '--- ' + (x.bad ? 'FAIL' : x.skip ? 'SKIP' : 'PASS') + ': ' + t.f.name + ' (' + x.at.toFixed(2) + 's)'); x.log.forEach(([p, m]) => say(pad + '    ' + p + ': ' + m.split('\n').join('\n' + pad + '        '))); x.kids.forEach(c => report(c, d + 1, say)); }
  }
  DQ.goRun = { Machine, LIB, REAL, GenF, copy };
})();
