/* Stage 10: Observability and SRE.
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only.
   Everything runs in Docker Compose on the practice server. No cloud account is needed.
   DQ.labs (in sim-10.js) prepares the simulator for each lesson. tests.html runs the commands and compares the output. */
(function () {
  const c = (goal, cmd, parts, out, more) => Object.assign({ os: 'all', goal, cmd, parts, out }, more);
  const q = (question, o, w) => ({ q: question, o, w });
  const L = note => ({ sample: true, check: true, note }); // numbers, names and times differ, the rest is tested
  const doc = (title, url, by) => ({ title, url, by });
  const vid = (id, title, teacher, lang, note) => ({ id, title, teacher, lang, note });
  const PD = 'https://prometheus.io/docs/', GD = 'https://grafana.com/docs/', prom = 'Prometheus', graf = 'Grafana Labs', sre = 'Google SRE', NONE = '(no message means it worked)';
  /* The API and the Compose file grow from lesson to lesson. o says which parts are in them. */
  const app = o => `"""The ChaiCart menu API, with metrics${o.trace ? ', logs and traces' : ' and logs'} for the people who look after it."""
import json
import os
import random
import signal
import sys
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

${o.trace ? `from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
` : ''}from prometheus_client import CONTENT_TYPE_LATEST, Counter, Gauge, Histogram, disable_created_metrics, generate_latest

PORT = int(os.environ.get("PORT", "8000"))
VERSION = os.environ.get("VERSION", "2.0")
DATABASE_URL = os.environ.get("DATABASE_URL", "")
MENU = [("masala", 25), ("ginger", 20), ("lemon", 15), ("green", 30)]
# Faults for practice only. Never build this into a real shop.
FAIL = int(os.environ.get("FAIL", "0"))  # so many percent of the answers are broken
SLOW = float(os.environ.get("SLOW", "0"))  # extra seconds for each menu

disable_created_metrics()
REQUESTS = Counter("shop_requests", "Answered requests", ["path", "status"])
SECONDS = Histogram("shop_request_seconds", "Time for one answer", ["path"],
                    buckets=(0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5))
Gauge("shop_build_info", "The running version", ["version"]).labels(VERSION).set(1)
${o.trace ? `
ENDPOINT = os.environ.get("OTEL_EXPORTER_OTLP_ENDPOINT", "")
provider = TracerProvider()
if ENDPOINT:
    provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter()))
trace.set_tracer_provider(provider)
tracer = trace.get_tracer("shop")
` : ''}

def read_menu():
    if not DATABASE_URL:
        return "list", MENU
    import psycopg
${o.trace ? `    with tracer.start_as_current_span("read the menu") as span:
        span.set_attribute("db.system.name", "postgresql")
        with psycopg.connect(DATABASE_URL, connect_timeout=3) as db:
            return "database", db.execute("SELECT name, price FROM menu ORDER BY id").fetchall()
` : `    with psycopg.connect(DATABASE_URL, connect_timeout=3) as db:
        return "database", db.execute("SELECT name, price FROM menu ORDER BY id").fetchall()
`}

def answer(path):
    if path == "/health":
        return 200, {"status": "ok", "version": VERSION}
    if path == "/menu":
        if SLOW:
${o.trace ? `            with tracer.start_as_current_span("cook the menu"):
                time.sleep(SLOW)
` : `            time.sleep(SLOW)
`}        if random.randrange(100) < FAIL:
            return 500, {"error": "the kitchen is closed"}
        try:
            source, rows = read_menu()
        except Exception:
            return 503, {"error": "the database does not answer"}
        return 200, {"source": source, "items": [{"name": name, "price": price} for name, price in rows]}
    return 404, {"error": "not found"}


def write_log(path, status, seconds, data${o.trace ? ', trace_id' : ''}):
    line = {"time": datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"),
            "level": "error" if status >= 500 else "info",
            "path": path, "status": status, "ms": round(seconds * 1000)}
${o.trace ? `    if ENDPOINT:
        line["trace_id"] = trace_id
` : ''}    if status >= 500:
        line["error"] = data["error"]
    print(json.dumps(line), flush=True)


class Shop(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/metrics":
            return self.send(200, generate_latest(), CONTENT_TYPE_LATEST)
        if self.path == "/health":
            return self.send_json(*answer(self.path))
        start = time.perf_counter()
${o.trace ? `        with tracer.start_as_current_span(f"GET {self.path}") as span:
            status, data = answer(self.path)
            span.set_attribute("http.response.status_code", status)
            if status >= 500:
                span.set_status(trace.StatusCode.ERROR)
            trace_id = format(span.get_span_context().trace_id, "032x")
` : `        status, data = answer(self.path)
`}        seconds = time.perf_counter() - start
        path = "/menu" if self.path == "/menu" else "other"
        REQUESTS.labels(path, status).inc()
        SECONDS.labels(path).observe(seconds)
        write_log(self.path, status, seconds, data${o.trace ? ', trace_id' : ''})
        self.send_json(status, data)

    def send_json(self, status, data):
        self.send(status, json.dumps(data).encode() + b"\\n", "application/json")

    def send(self, status, body, kind):
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *_):
        pass  # we write our own lines


def stop(*_):
${o.trace ? '    provider.shutdown()\n' : ''}    sys.exit(0)


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, stop)
    print(f"ChaiCart API {VERSION} on port {PORT}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Shop).serve_forever()
`;
  const compose = o => `services:
  api:
    build: .
    image: chaicart:${o.trace ? '2.1' : '2.0'}
    ports:
      - "127.0.0.1:8080:8000"
    environment:
      DATABASE_URL: postgresql://shop:\${DB_PASSWORD}@db:5432/shop
      FAIL: \${FAIL:-0}
      SLOW: \${SLOW:-0}
${o.trace ? '      OTEL_SERVICE_NAME: menu-api\n      OTEL_EXPORTER_OTLP_ENDPOINT: http://jaeger:4318\n' : ''}    depends_on:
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

  guests:
    image: alpine:3.24
    init: true
    command: ["sh", "-c", "while true; do wget -qO- http://api:8000/menu > /dev/null; sleep 0.2; done"]
${o.prom ? `
  prometheus:
    image: prom/prometheus:v3.17.0
    command:
      - --config.file=/etc/prometheus/prometheus.yml
      - --storage.tsdb.path=/prometheus
      - --storage.tsdb.retention.time=7d
      - --web.enable-lifecycle
    ports:
      - "127.0.0.1:9090:9090"
    volumes:
      - ./monitoring/prometheus:/etc/prometheus:ro
      - prom-data:/prometheus
    restart: unless-stopped

  node:
    image: prom/node-exporter:v1.13.1
    command: ["--path.rootfs=/host"]
    volumes:
      - /:/host:ro
    restart: unless-stopped
` : ''}${o.grafana ? `
  grafana:
    image: grafana/grafana:13.4.1
    ports:
      - "127.0.0.1:3000:3000"
    environment:
      GF_SECURITY_ADMIN_PASSWORD: \${GRAFANA_PASSWORD:?write it into .env}
      GF_AUTH_ANONYMOUS_ENABLED: "true"
      GF_ANALYTICS_REPORTING_ENABLED: "false"
    volumes:
      - ./monitoring/grafana:/etc/grafana/provisioning:ro
      - ./monitoring/boards:/boards:ro
      - grafana-data:/var/lib/grafana
    restart: unless-stopped
` : ''}${o.alert ? `
  alertmanager:
    image: prom/alertmanager:v0.35.1
    ports:
      - "127.0.0.1:9093:9093"
    volumes:
      - ./monitoring/alertmanager:/etc/alertmanager:ro
    restart: unless-stopped

  bell:
    image: python:3.12-slim
    init: true
    command: ["python", "/bell.py"]
    volumes:
      - ./monitoring/bell.py:/bell.py:ro
    restart: unless-stopped
` : ''}${o.loki ? `
  loki:
    image: grafana/loki:3.7.11
    command: ["-config.file=/etc/loki/loki.yaml"]
    volumes:
      - ./monitoring/loki:/etc/loki:ro
      - loki-data:/loki
    restart: unless-stopped

  alloy:
    image: grafana/alloy:v1.23.0
    volumes:
      - ./monitoring/alloy:/etc/alloy:ro
      - /var/run/docker.sock:/var/run/docker.sock:ro
    restart: unless-stopped

  logcli:
    image: grafana/logcli:3.7.11
    profiles: ["tools"]
    environment:
      LOKI_ADDR: http://loki:3100
` : ''}${o.trace ? `
  jaeger:
    image: jaegertracing/jaeger:2.23.0
    ports:
      - "127.0.0.1:16686:16686"
    restart: unless-stopped
` : ''}
volumes:
  db-data:
${o.prom ? '  prom-data:\n' : ''}${o.grafana ? '  grafana-data:\n' : ''}${o.loki ? '  loki-data:\n' : ''}`;
  const promYml = o => `global:
  scrape_interval: 5s
  evaluation_interval: 5s
${o.rules ? `
rule_files:
  - rules/*.yml
` : ''}${o.alert ? `
alerting:
  alertmanagers:
    - static_configs:
        - targets: ["alertmanager:9093"]
` : ''}
scrape_configs:
  - job_name: prometheus
    static_configs:
      - targets: ["localhost:9090"]
  - job_name: api
    static_configs:
      - targets: ["api:8000"]
  - job_name: node
    static_configs:
      - targets: ["node:9100"]
`;
  const panel = (id, title, expr, unit, x, y, type) => ({ id, type: type || 'timeseries', title, datasource: { type: 'prometheus', uid: 'prometheus' }, gridPos: { x, y, w: 12, h: 8 }, fieldConfig: { defaults: { unit }, overrides: [] }, targets: [{ refId: 'A', expr }] });
  const board = { uid: 'chaicart', title: 'ChaiCart API', schemaVersion: 41, refresh: '10s', time: { from: 'now-30m', to: 'now' }, panels: [
    panel(1, 'Requests per second', 'sum(rate(shop_requests_total[1m]))', 'reqps', 0, 0), panel(2, 'Broken answers', 'shop:errors:ratio_rate1m', 'percentunit', 12, 0), panel(3, 'Slow guests (95%)', 'shop:seconds:p95_1m', 's', 0, 8), panel(4, 'Is the API up?', 'up{job="api"}', 'none', 12, 8, 'stat')
  ] };
  const F = {
    S10_APP1: app({}), S10_APP2: app({ trace: true }),
    S10_REQ1: `psycopg[binary]==3.2.3
prometheus-client==0.27.0
`,
    S10_REQ2: `psycopg[binary]==3.2.3
prometheus-client==0.27.0
opentelemetry-sdk==1.46.2
opentelemetry-exporter-otlp-proto-http==1.46.2
`,
    S10_ENV1: 'DB_PASSWORD=practice-only-123\n', S10_ENV2: 'DB_PASSWORD=practice-only-123\nGRAFANA_PASSWORD=practice-only-456\n',
    S10_COMPOSE1: compose({}), S10_COMPOSE2: compose({ prom: 1 }), S10_COMPOSE3: compose({ prom: 1, grafana: 1 }), S10_COMPOSE4: compose({ prom: 1, grafana: 1, alert: 1 }), S10_COMPOSE5: compose({ prom: 1, grafana: 1, alert: 1, loki: 1 }), S10_COMPOSE6: compose({ prom: 1, grafana: 1, alert: 1, loki: 1, trace: 1 }),
    S10_PROM1: promYml({}), S10_PROM2: promYml({ rules: 1 }), S10_PROM3: promYml({ rules: 1, alert: 1 }),
    S10_RECORD: `groups:
  - name: shop
    rules:
      - record: shop:requests:rate1m
        expr: sum(rate(shop_requests_total[1m]))
      - record: shop:errors:ratio_rate1m
        expr: |
          (sum(rate(shop_requests_total{status=~"5.."}[1m])) or vector(0))
            / sum(rate(shop_requests_total[1m]))
      - record: shop:seconds:p95_1m
        expr: histogram_quantile(0.95, sum by (le) (rate(shop_request_seconds_bucket[1m])))
`,
    S10_DATASOURCE: `apiVersion: 1
datasources:
  - name: Prometheus
    uid: prometheus
    type: prometheus
    url: http://prometheus:9090
    isDefault: true
`,
    S10_PROVIDER: `apiVersion: 1
providers:
  - name: chaicart
    type: file
    options:
      path: /boards
`,
    S10_BOARD: JSON.stringify(board, null, 2) + '\n',
    S10_ALERTS: `groups:
  - name: shop-alerts
    rules:
      - alert: ShopDown
        expr: up{job="api"} == 0
        for: 30s
        labels:
          severity: page
        annotations:
          summary: The menu API does not answer.
          runbook: runbooks/shop-down.md
      - alert: ManyErrors
        expr: shop:errors:ratio_rate1m > 0.05
        for: 1m
        labels:
          severity: page
        annotations:
          summary: '{{ $value | humanizePercentage }} of the answers are broken.'
          runbook: runbooks/many-errors.md
      - alert: DiskFillsUp
        expr: node_filesystem_avail_bytes{mountpoint="/"} / node_filesystem_size_bytes{mountpoint="/"} < 0.15
        for: 10m
        labels:
          severity: ticket
        annotations:
          summary: 'Only {{ $value | humanizePercentage }} of the disk is free.'
`,
    S10_ALERTTEST: `rule_files:
  - rules/alerts.yml
evaluation_interval: 10s
tests:
  - name: the API is gone for one minute
    interval: 10s
    input_series:
      - series: up{job="api", instance="api:8000"}
        values: 1x3 0x9
    alert_rule_test:
      - eval_time: 50s
        alertname: ShopDown
        exp_alerts: []
      - eval_time: 2m
        alertname: ShopDown
        exp_alerts:
          - exp_labels:
              severity: page
              job: api
              instance: api:8000
            exp_annotations:
              summary: The menu API does not answer.
              runbook: runbooks/shop-down.md
`,
    S10_AM: `route:
  receiver: bell
  group_by: [alertname]
  group_wait: 10s
  group_interval: 1m
  repeat_interval: 4h
  routes:
    - matchers: ['severity="ticket"']
      receiver: tickets
      group_wait: 5m

receivers:
  - name: bell
    webhook_configs:
      - url: http://bell:8000/
  - name: tickets
    webhook_configs:
      - url: http://bell:8000/

# If the shop is down, one alarm is enough.
inhibit_rules:
  - source_matchers: ['alertname="ShopDown"']
    target_matchers: ['alertname="ManyErrors"']
`,
    S10_BELL: `"""A small bell: it writes each alert that Alertmanager sends into its log."""
import json
from http.server import BaseHTTPRequestHandler, HTTPServer


class Bell(BaseHTTPRequestHandler):
    def do_POST(self):
        data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        for alert in data["alerts"]:
            labels, notes = alert["labels"], alert["annotations"]
            print(alert["status"].upper(), labels["alertname"], labels.get("severity", "-"), "|",
                  notes.get("summary", ""), flush=True)
        self.send_response(200)
        self.end_headers()

    def log_message(self, *_):
        pass


HTTPServer(("0.0.0.0", 8000), Bell).serve_forever()
`,
    S10_LOKI: `auth_enabled: false

server:
  http_listen_port: 3100

common:
  instance_addr: 127.0.0.1
  path_prefix: /loki
  replication_factor: 1
  ring:
    kvstore:
      store: inmemory
  storage:
    filesystem:
      chunks_directory: /loki/chunks
      rules_directory: /loki/rules

schema_config:
  configs:
    - from: 2024-01-01
      store: tsdb
      object_store: filesystem
      schema: v13
      index:
        prefix: index_
        period: 24h

# Lines older than 7 days are deleted.
limits_config:
  retention_period: 168h
compactor:
  working_directory: /loki/compactor
  retention_enabled: true
  delete_request_store: filesystem

analytics:
  reporting_enabled: false
`,
    S10_ALLOY: `// 1. Find all containers.
discovery.docker "all" {
  host = "unix:///var/run/docker.sock"
}

// 2. Give each one a short label with the name of its Compose service.
discovery.relabel "names" {
  targets = discovery.docker.all.targets

  rule {
    source_labels = ["__meta_docker_container_label_com_docker_compose_service"]
    target_label  = "service"
  }
  rule {
    source_labels = ["__meta_docker_container_name"]
    target_label  = "container"
  }
}

// 3. Read their logs.
loki.source.docker "read" {
  host       = "unix:///var/run/docker.sock"
  targets    = discovery.relabel.names.output
  forward_to = [loki.write.store.receiver]
}

// 4. Send them to Loki.
loki.write "store" {
  endpoint {
    url = "http://loki:3100/loki/api/v1/push"
  }
}
`,
    S10_SLO: `groups:
  - name: shop-slo
    rules:
      # The SLI: which part of the answers was broken?
      - record: shop:errors:ratio_rate5m
        expr: |
          (sum(rate(shop_requests_total{status=~"5.."}[5m])) or vector(0))
            / sum(rate(shop_requests_total[5m]))
      - record: shop:errors:ratio_rate1h
        expr: |
          (sum(rate(shop_requests_total{status=~"5.."}[1h])) or vector(0))
            / sum(rate(shop_requests_total[1h]))
      # The SLO is 99.5% good answers in 30 days. So 0.5% may be broken.
      - alert: BudgetBurnsFast
        expr: |
          shop:errors:ratio_rate1h > (14.4 * 0.005)
            and shop:errors:ratio_rate5m > (14.4 * 0.005)
        labels:
          severity: page
        annotations:
          summary: '{{ $value | humanizePercentage }} broken in the last hour. The budget of 30 days is gone in 2 days.'
          runbook: runbooks/many-errors.md
`,
    S10_RUNBOOK: `# Runbook: ManyErrors

**What the guest sees:** the menu does not load.

1. Since when? Look at the dashboard "ChaiCart API".
2. What was changed? \`docker compose ps\` shows when the API was started.
3. Which error? \`docker compose logs api --tail 50 | grep error\`
4. "the database does not answer": \`docker compose ps db\`, then \`docker compose up -d db\`
5. An error of the API after a change: go back to the last good version first. Search for the reason later.
6. Still broken after 15 minutes: call the second person on duty.
`,
    S10_REVIEW: `# Incident review: menu broken for some guests

- Date: 27 December 2026 (practice, simulated)
- Length: from the first broken answer to the last one
- Effect: about one of four guests saw an error instead of the menu
- Found by: the alert ManyErrors

## Timeline (UTC)
- 10:00 A new setting goes live
- 10:01 First broken answers
- 10:03 The alert fires, the person on duty says "I have it"
- 10:06 Decision: go back to the old setting
- 10:07 The broken answers stop

## What went well
- The alert came before the first guest called.

## Why it could happen
- The setting went live without a test, and to all guests at once.
- Our runbook did not say how to go back.

## What we change
| What | Who | Until |
| --- | --- | --- |
| Test each setting in the pipeline | Asha | 5 January |
| Write "how to go back" into the runbook | Ravi | 30 December |
`
  };
  Object.assign(DQ.stageFiles, F);
  const make = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text.trimEnd() + '\nEOF';
  const LOCAL = '**Everything in this lesson is free.** It runs in containers on your practice server, without an account. A practice server with 4 GB of memory is enough.';
  const pq = "docker compose exec prometheus promtool query instant http://localhost:9090 ";

  DQ.lessons.push(
  { id: '10-1', stage: 10, minutes: 50, title: 'Seeing inside: metrics, logs and traces',
    goal: 'Know the three kinds of signals, and give the menu API numbers and logs that a machine can read.',
    why: ['A guest calls: "Your menu has not worked since this morning." Nobody in the team knew. The container was "running" all the time.', 'A running program is not always a working program. So the program itself must tell us how it feels. In this lesson it learns to talk.'],
    terms: [['Monitoring', 'Watching known things, and getting an alarm when they are bad.'], ['Observability', 'So many good signals that you can also answer **new** questions, without changing the program.'], ['Metric', 'A number with a name that changes over time, such as "answers so far: 512".'], ['Log', 'One line about one event.'], ['Trace', 'The way of one request through all parts of the system.'], ['Label', 'A small sign on a metric, such as `status="500"`. It splits one number into groups.'], ['Histogram', 'A metric that counts how many values were below certain borders, such as 0.1 seconds.'], ['Golden signals', 'Four numbers that Google watches first: latency, traffic, errors, saturation.']],
    explain: [
      ['Three signals, three questions', ['**Metrics** say **that** something is wrong. They are small and cheap, and good for alarms.', '**Logs** say **what** happened in one case.', '**Traces** say **where** the time was lost.', 'You go in this order: first the number, then the trace or the line.']],
      ['The four golden signals', ['**Latency**: how long does an answer take?', '**Traffic**: how many requests come?', '**Errors**: which part of them fails?', '**Saturation**: how full is the system? For example CPU, memory, disk.', 'If you can only watch four things, watch these.']],
      ['Three types of metrics', ['A **counter** only goes up, like the number on a gas meter. After a restart it begins at 0.', 'A **gauge** goes up and down, like a thermometer.', 'A **histogram** counts values in boxes. With it you can say later: "95 of 100 guests waited less than 0.2 seconds."']],
      ['Labels: useful, but dangerous', ['A label makes one time series for each value. `status` has a few values: good.', 'The name or number of a guest has thousands of values: very bad. The store runs out of memory. This is called **high cardinality**.', 'So our program writes `path="other"` for all unknown paths. Otherwise a stranger could make endless new series.']],
      ['Logs for machines', ['Old logs are sentences. Searching in them is slow and error-prone.', 'A **structured log** is one JSON object per line. Then you can ask for `status >= 500`.', 'Never write passwords, tokens or data of guests into a log.']],
      ['What it costs: read this first', [LOCAL, 'Cloud monitoring is different. You often pay for each metric, each GB of logs and each day that you keep them. The bill for logs can be higher than the bill for the servers.']]
    ],
    analogy: 'Think of a car. The **metrics** are the dashboard: speed, fuel, temperature. The **log** is the driver\'s notebook: "10:05 strange noise". The **trace** is the recorded route of one trip: where did we stand in the traffic jam?',
    diagram: { title: 'From the alarm to the reason', type: 'flow', items: [['Metric', '20% of the answers fail'], ['Trace', 'The time is lost at the database'], ['Log', '"the database does not answer"'], ['You', 'Now you know what to repair']] },
    commandIntro: 'You start with the shop from Stage 5: `app.py`, `Dockerfile`, `init.sql` and `.env`.',
    commands: [
      c('The API learns to talk', make('app.py', F.S10_APP1), [['Counter', 'Counts answers, split by path and status'], ['Histogram', 'Counts how fast the answers were'], ['/metrics', 'Here the program shows its numbers'], ['write_log', 'One JSON line for each request'], ['FAIL, SLOW', 'Two faults that we can switch on, only for practice']], NONE),
      c('One more package', make('requirements.txt', F.S10_REQ1), [['prometheus-client', 'The official library for metrics in Python']], NONE),
      c('The shop, with guests', make('compose.yaml', F.S10_COMPOSE1), [['guests', 'A container that asks for the menu again and again. Without guests there is nothing to see'], ['${FAIL:-0}', 'The value of FAIL, or 0 if it is not set']], NONE),
      c('Start it', 'docker compose up -d --build', [['--build', 'Builds the new image first']], '...\n[+] Running 5/5\n ✔ Network shop_default       Created\n ✔ Volume "shop_db-data"      Created\n ✔ Container shop-db-1        Healthy\n ✔ Container shop-api-1       Started\n ✔ Container shop-guests-1    Started', L('The first build takes a minute.')),
      c('Does the menu still work?', 'curl -s http://localhost:8080/menu', [['8080', 'The door of the API on the server']], '{"source": "database", "items": [{"name": "masala", "price": 25}, {"name": "ginger", "price": 20}, {"name": "lemon", "price": 15}, {"name": "green", "price": 30}]}'),
      c('Look at the counter', 'sleep 5\ncurl -s http://localhost:8080/metrics | grep shop_requests', [['# HELP', 'A sentence about the metric'], ['# TYPE', 'Counter, gauge or histogram'], ['{path="/menu",status="200"}', 'The labels']], '# HELP shop_requests_total Answered requests\n# TYPE shop_requests_total counter\nshop_requests_total{path="/menu",status="200"} 23.0', L('Your number is different. The simulator leaves out the many lines about Python itself.')),
      c('And how fast was it?', 'curl -s http://localhost:8080/metrics | grep shop_request_seconds', [['le="0.025"', '"Less or equal": so many answers took at most 0.025 seconds'], ['+Inf', 'All answers'], ['_sum', 'All seconds together'], ['_count', 'The number of answers']], '# HELP shop_request_seconds Time for one answer\n# TYPE shop_request_seconds histogram\nshop_request_seconds_bucket{le="0.01",path="/menu"} 6.0\nshop_request_seconds_bucket{le="0.025",path="/menu"} 22.0\nshop_request_seconds_bucket{le="0.05",path="/menu"} 22.0\nshop_request_seconds_bucket{le="0.1",path="/menu"} 22.0\nshop_request_seconds_bucket{le="0.25",path="/menu"} 22.0\nshop_request_seconds_bucket{le="0.5",path="/menu"} 23.0\nshop_request_seconds_bucket{le="1.0",path="/menu"} 23.0\nshop_request_seconds_bucket{le="2.5",path="/menu"} 23.0\nshop_request_seconds_bucket{le="+Inf",path="/menu"} 23.0\nshop_request_seconds_count{path="/menu"} 23.0\nshop_request_seconds_sum{path="/menu"} 0.276', L('Your numbers are different.')),
      c('The logs are now JSON', 'docker compose logs api --tail 2 --no-log-prefix', [['--no-log-prefix', 'Leaves out the name of the container, so that the line is clean JSON']], '{"time": "2026-12-27T17:48:13.774Z", "level": "info", "path": "/menu", "status": 200, "ms": 11}\n{"time": "2026-12-27T17:48:13.996Z", "level": "info", "path": "/menu", "status": 200, "ms": 11}', L('Times are different.')),
      c('Switch on a fault', 'FAIL=30 docker compose up -d api\nsleep 15\ncurl -s http://localhost:8080/metrics | grep requests_total{', [['FAIL=30', 'Only for this command: 30 of 100 answers are broken'], ['status="500"', 'A new time series appears'], ['Small numbers', 'The counters began at 0 again, because the container is new']], '[+] Running 2/2\n ✔ Container shop-db-1        Healthy\n ✔ Container shop-api-1       Started\nshop_requests_total{path="/menu",status="200"} 47.0\nshop_requests_total{path="/menu",status="500"} 20.0', L('Your numbers are different.')),
      c('Ask the log for the reason', "docker compose logs api --tail 100 --no-log-prefix | grep '^{' | jq -r 'select(.status >= 500) | .error' | sort | uniq -c", [["grep '^{'", 'Only the JSON lines, not the greeting at the start'], ['jq select', 'Only lines with this condition'], ['uniq -c', 'Counts equal lines']], '     22 the kitchen is closed', L('Your number is different.')),
      c('And off again', 'docker compose up -d api\ncurl -s http://localhost:8080/health', [['Without FAIL', 'The value goes back to 0']], '...\n{"status": "ok", "version": "2.0"}', L('The container is made new.'))
    ],
    errors: [
      ["ModuleNotFoundError: No module named 'prometheus_client'", 'The package is not in the image.', 'Write `prometheus-client` into `requirements.txt`, and build again with `--build`. Note: a hyphen in the package, an underscore in the import.'],
      ['`/metrics` answers "not found"', 'The old image still runs.', '`docker compose up -d --build`'],
      ['Duplicated timeseries in CollectorRegistry', 'The same metric is made twice in the program.', 'Make each metric once, at the top of the file.'],
      ['The counter jumps back to 0', 'The program was started again. This is normal.', 'Never use the bare number. Use `rate()`, as in lesson 3.'],
      ['jq: parse error: Invalid numeric literal', 'A line is not JSON, such as the greeting at the start.', "Filter first with `grep '^{'`."],
      ['The number of time series grows and grows', 'A label has too many values, such as a user number.', 'Remove this label. Write such things into the log.']
    ],
    task: { intro: 'Give the API a voice, and listen to it.', steps: ['Bring the new `app.py`, `requirements.txt` and `compose.yaml` in, and start everything.', 'Find the four golden signals. Which of them can you already see, and which one is missing?', 'Call a path that does not exist, such as `/tea`. Which `path` and `status` do you see in the metrics, and which in the log?', 'Start the API with `SLOW=0.4`. Which boxes of the histogram grow now?', 'Start it with `FAIL=30`, and find the reason with `jq`.', 'Write down in your own words: one question for metrics, one for logs, one for traces.'], files: [['app.py', F.S10_APP1], ['requirements.txt', F.S10_REQ1], ['compose.yaml', F.S10_COMPOSE1]], check: ['`/metrics` shows `shop_requests_total` with labels.', 'Each request makes one JSON line.', 'You can say why a guest number must not be a label.'] },
    fix: { scene: 'A colleague added a label. Two days later the metrics store has no memory left.', code: 'REQUESTS = Counter("shop_requests", "Answered requests", ["path", "status", "guest_id"])\n...\nREQUESTS.labels(path, status, guest_id).inc()', ask: 'What is the problem?', pick: ['`guest_id` makes a new time series for each guest', 'The counter has no unit', 'A counter must not have labels', 'The word `status` is not allowed'], hint: 'How many different values can each label have?', answer: 'Remove `guest_id` from the labels. If you need it, write it into the log line.', why: 'Each different combination of labels is its own time series in memory. Thousands of guests make thousands of series.' },
    quiz: [
      q('Which signal shows best **where** one slow request lost its time?', ['A trace', 'A counter', 'A gauge', 'An alarm'], 'A trace follows one request through all parts.'),
      q('Which are the four golden signals?', ['Latency, traffic, errors, saturation', 'CPU, memory, disk, network', 'Build, test, deploy, run', 'Metrics, logs, traces, alarms'], 'They describe what the guests feel, and how full the system is.'),
      q('What does a counter do after a restart?', ['It begins at 0 again', 'It goes on where it stopped', 'It shows an error', 'It becomes a gauge'], 'That is why we look at its speed, not at the bare number.'),
      q('Which label is dangerous?', ['The number of the guest', 'The status code', 'The method', 'The region'], 'It has no upper border for its values.')
    ],
    interview: [['What is the difference between monitoring and observability?', 'Monitoring checks known problems, with dashboards and alarms. Observability means that the system gives enough signals to answer questions that I did not think of before. The base is metrics, logs and traces that fit together.'], ['What are the golden signals?', 'Latency, traffic, errors and saturation. I begin with them for each service, because they show what the user feels.'], ['What is high cardinality, and why is it a problem?', 'A label with very many values makes very many time series. This costs memory and money, and queries get slow. User numbers or full addresses belong into logs or traces, not into metric labels.']],
    docs: [doc('Metric types', PD + 'concepts/metric_types/', prom), doc('Python client library', 'https://prometheus.github.io/client_python/', prom), doc('Monitoring distributed systems (SRE book)', 'https://sre.google/sre-book/monitoring-distributed-systems/', sre)],
    videos: [vid('umm-MyCl3Q4', 'Observability Crash Course: Logs, Metrics, Traces Explained', 'System Design Lab', 'en'), vid('uE-GLMVPEs4', '#1 How Prometheus and Grafana works | Prometheus Architecture explained - DevOps - (Hindi/Urdu)', 'Solution', 'hi')],
    cards: [['Metrics, logs, traces: which question does each answer?', 'That something is wrong. What happened. Where the time was lost.'], ['Counter or gauge: number of answers so far?', 'Counter. It only goes up.'], ['Why no guest number as a label?', 'Each value is a new time series. The memory fills up.'], ['Name the four golden signals.', 'Latency, traffic, errors, saturation.']]
  },
  { id: '10-2', stage: 10, minutes: 50, title: 'Prometheus collects the numbers',
    goal: 'Start Prometheus, let it collect from the API and the server, and ask your first questions.',
    why: ['The API shows its numbers now, but only the numbers of this moment. What was at 3 o\'clock in the night? Nobody knows.', '**Prometheus** visits each program every few seconds, writes the numbers down with the time, and answers questions about them. It is free, and you find it in very many companies.'],
    terms: [['Prometheus', 'A free program that collects and stores metrics, and answers questions about them.'], ['Scrape', 'One visit: Prometheus reads `/metrics` of a program.'], ['Target', 'One address that is visited.'], ['Job', 'A group of targets of the same kind.'], ['Exporter', 'A small helper that turns numbers of another system into metrics, such as the numbers of a Linux server.'], ['Time series', 'One metric with its labels, and all its values over time.'], ['Instance', 'The address of the target. Prometheus adds this label by itself.'], ['Retention', 'How long the numbers are kept.']],
    explain: [
      ['Pull, not push', ['Many systems **send** their numbers. Prometheus **fetches** them.', 'So it notices at once when a program is gone: the visit fails. It writes this down as the metric `up` with the value 0.', 'For short jobs that end before the visit, there is the Pushgateway.']],
      ['The file prometheus.yml', ['`global` says how often it visits. We use 5 seconds for practice. In real shops it is often 15 to 60 seconds.', '`scrape_configs` is the list of jobs. In Docker Compose the name of the service is the address: `api:8000`.', 'In Kubernetes, Prometheus finds the pods by itself. This is called **service discovery**.']],
      ['The node exporter', ['Linux does not speak the language of Prometheus. The **node exporter** reads CPU, memory and disk, and shows them on port 9100.', 'It gets the disk of the server, but only for reading (`:ro`).', 'There are exporters for nearly everything: PostgreSQL, nginx, Redis.']],
      ['Where do I ask?', ['Prometheus has its own web page on port 9090, with a field for questions and small graphs.', 'It listens only on the server itself (`127.0.0.1`), because it has **no login**. Open it from your computer through SSH: `ssh -L 9090:localhost:9090 vagrant@SERVER`, then `http://localhost:9090`.', 'In this lesson we ask with `promtool`. It works everywhere, also in the simulator.']],
      ['What it costs: read this first', [LOCAL, 'The images need about 150 MB. The numbers of 7 days need only a few MB here.', 'There is also "managed Prometheus" in the clouds. It costs money for each sample. You do not need it for learning.']]
    ],
    analogy: 'Prometheus is a **meter reader**. It walks through the street every few seconds, reads each meter, and writes the number and the time into a book. If nobody opens the door, it writes that down too: `up = 0`.',
    diagram: { title: 'Who visits whom?', type: 'flow', items: [['API :8000', '/metrics'], ['Node exporter :9100', 'CPU, memory, disk'], ['Prometheus :9090', 'Visits both, stores the numbers'], ['You', 'Ask questions in PromQL']] },
    commandIntro: 'The shop from lesson 1 runs.',
    commands: [
      c('Whom should it visit?', 'mkdir -p monitoring/prometheus\n' + make('monitoring/prometheus/prometheus.yml', F.S10_PROM1), [['scrape_interval: 5s', 'One visit every 5 seconds'], ['job_name', 'The name of the group'], ['api:8000', 'The name of the service in Compose, and its port **inside**']], NONE),
      c('Add two containers', make('compose.yaml', F.S10_COMPOSE2), [['prometheus', 'Settings from our folder, numbers in the volume `prom-data`'], ['retention.time=7d', 'Older numbers are deleted'], ['web.enable-lifecycle', 'Allows us to load new settings without a restart'], ['node', 'The exporter for the server']], NONE),
      c('Start', 'docker compose up -d', [['up -d', 'Starts only what is new']], '...\n ✔ Container shop-prometheus-1 Started\n ✔ Container shop-node-1      Started', L('The images are loaded first.')),
      c('Check the settings', 'docker compose exec prometheus promtool check config /etc/prometheus/prometheus.yml', [['promtool', 'The helper program of Prometheus. It is in the same image'], ['SUCCESS', 'The file has no mistake']], 'Checking /etc/prometheus/prometheus.yml\n SUCCESS: /etc/prometheus/prometheus.yml is valid prometheus config file syntax'),
      c('Whom can it reach?', "sleep 30\ncurl -s http://localhost:9090/api/v1/targets | jq -r '.data.activeTargets[] | .scrapePool + \" \" + .health'", [['/api/v1/targets', 'The list of all targets'], ['up', 'The last visit worked']], 'prometheus up\napi up\nnode up'),
      c('The first question', pq + "'up'", [['query instant', 'One question about this moment'], ["'up'", 'A metric that Prometheus makes itself: 1 is good, 0 is bad'], ['@[...]', 'The time, in seconds since 1970']], 'up{instance="localhost:9090", job="prometheus"} => 1 @[1798393733.076]\nup{instance="api:8000", job="api"} => 1 @[1798393733.076]\nup{instance="node:9100", job="node"} => 1 @[1798393733.076]', L('The time is different.')),
      c('Our own counter', pq + "'shop_requests_total'", [['job, instance', 'Added by Prometheus']], 'shop_requests_total{instance="api:8000", job="api", path="/menu", status="200"} => 184 @[1798393734.078]', L('Your number is different.')),
      c('How much memory is free?', pq + "'node_memory_MemAvailable_bytes / 1024^3'", [['/ 1024^3', 'From bytes to GB'], ['No name', 'After a calculation the name of the metric is gone, because it is a new number']], '{instance="node:9100", job="node"} => 2.22109375 @[1798393735.079]', L('Your number is different.')),
      c('Now stop the API', 'docker compose stop api\nsleep 10\n' + pq + "'up == 0'", [['up == 0', 'Shows only targets that do not answer']], '[+] Stopping 1/1\n ✔ Container shop-api-1       Stopped\nup{instance="api:8000", job="api"} => 0 @[1798393747.081]', L('The time is different.')),
      c('Why? Ask for the error', "curl -s http://localhost:9090/api/v1/targets | jq -r '.data.activeTargets[] | select(.health == \"down\") | .lastError'", [['lastError', 'The words of the last failed visit']], 'Get "http://api:8000/metrics": dial tcp: lookup api on 127.0.0.11:53: no such host', L('The words can be a little different on your server.')),
      c('Start it again', 'docker compose start api\nsleep 10\n' + pq + "'sum(up)'", [['sum(up)', 'All three are there again']], '...\n{} => 3 @[1798393760.085]', L('The time is different.'))
    ],
    errors: [
      ['`connect: connection refused` at a target', 'Nothing listens on this port, or the program is stopped.', 'Use the port **inside** the container (8000), not the one of the server (8080).'],
      ['`no such host` at a target', 'The name is wrong, or the container does not run.', 'Use the name of the service in `compose.yaml`. Check with `docker compose ps`.'],
      ['`server returned HTTP status 404 Not Found`', 'The program has no `/metrics`.', 'Add the library, or set `metrics_path`.'],
      ['parsing YAML file ...: field ... not found in type config.ScrapeConfig', 'A wrong word or wrong spaces in the settings.', 'Compare with the example, and check with `promtool check config`.'],
      ['Lifecycle API is not enabled', 'The flag `--web.enable-lifecycle` is missing.', 'Add it, or use `docker compose restart prometheus`.'],
      ['I changed the file, but nothing happens', 'Prometheus reads the file only at the start, or when you ask it.', '`curl -X POST http://localhost:9090/-/reload`']
    ],
    task: { intro: 'Build your own meter reader.', steps: ['Start Prometheus and the node exporter with the files of this lesson.', 'Prove that all three targets are `up`.', 'Change the target of the API to `api:80`, load the settings again, and read the error. Repair it.', 'Find out how full the disk is: which two metrics do you need?', 'Stop the API for one minute. What does `up` show, and what does `shop_requests_total` show?', 'Open the web page of Prometheus through SSH, and look at the graph of `up`.'], files: [['monitoring/prometheus/prometheus.yml', F.S10_PROM1], ['compose.yaml', F.S10_COMPOSE2]], check: ['`up` is 1 for `api`, `node` and `prometheus`.', 'You can explain pull and push.', 'Port 9090 is open only on `127.0.0.1`.'] },
    fix: { scene: 'The API runs, and `curl http://localhost:8080/metrics` works on the server. But the target is down.', code: 'scrape_configs:\n  - job_name: api\n    static_configs:\n      - targets: ["localhost:8080"]\n\nlastError: dial tcp 127.0.0.1:8080: connect: connection refused', ask: 'Write the right target.', accept: [/^\s*(-\s*targets:\s*)?\[?\s*["']?api:8000["']?\s*\]?\s*$/i], hint: 'For Prometheus, `localhost` is its own container.', answer: '`api:8000`', why: 'Inside a container, `localhost` is the container itself. The other container has the name of its service, and the port on which the program listens inside.' },
    quiz: [
      q('How do numbers come into Prometheus?', ['Prometheus fetches them from `/metrics`', 'Each program sends them by mail', 'It reads the logs', 'You type them in'], 'This is called pull, or scraping.'),
      q('What does `up == 0` mean?', ['The last visit of this target failed', 'The server has no load', 'There are no guests', 'Prometheus is new'], 'Prometheus makes this metric for each target.'),
      q('What is an exporter?', ['A helper that shows numbers of another system as metrics', 'A backup of Prometheus', 'A program that sends mails', 'A paid version'], 'The node exporter does it for Linux.'),
      q('Why does our Prometheus listen only on 127.0.0.1?', ['It has no login, so strangers must not reach it', 'It is faster', 'Docker needs it', 'To save memory'], 'Use SSH to reach it from your own computer.')
    ],
    interview: [['How does Prometheus work?', 'It fetches metrics from the `/metrics` address of each target in a fixed interval, stores them as time series with labels, checks rules, and answers PromQL queries. Alarms go to Alertmanager.'], ['Pull or push: what is the advantage of pull?', 'Prometheus sees at once that a target is gone, the targets need no address of the monitoring, and I can look at `/metrics` with curl. For very short jobs there is the Pushgateway.'], ['How do you monitor a Linux server with it?', 'I run the node exporter, add it as a target, and watch CPU, memory, disk and network. I make alarms for things that need a human, such as a disk that fills up.']],
    docs: [doc('Overview', PD + 'introduction/overview/', prom), doc('Getting started', PD + 'prometheus/latest/getting_started/', prom), doc('Monitoring Linux with the node exporter', PD + 'guides/node-exporter/', prom)],
    videos: [vid('_F1ulJWsipc', 'Prometheus Crash Course 2026 — Complete Guide', 'Thetips4you', 'en'), vid('eHZdfAsMLSw', 'Learn Prometheus Monitoring in Hindi 🚀 Complete Beginner Tutorial', 'Technical Cloud Knowledge', 'hi')],
    cards: [['What is a scrape?', 'One visit of Prometheus at `/metrics` of a target.'], ['Which metric shows that a target is gone?', '`up`, with the value 0.'], ['What does the node exporter show?', 'CPU, memory, disk and network of a Linux server.'], ['How do you check prometheus.yml?', '`promtool check config FILE`']]
  },
  { id: '10-3', stage: 10, minutes: 60, title: 'Asking good questions: PromQL',
    goal: 'Turn counters into useful numbers: requests per second, part of errors, and waiting time.',
    why: ['`shop_requests_total` is 48213. Is that good or bad? The bare number says nothing.', '**PromQL** is the language of Prometheus. With five or six words of it you can answer nearly all questions of daily work.'],
    terms: [['PromQL', 'Prometheus Query Language: the language for questions to Prometheus.'], ['Selector', 'A metric name with conditions, such as `up{job="api"}`.'], ['Range', 'A time window in square brackets, such as `[5m]`.'], ['rate()', 'How fast does a counter grow, per second?'], ['Aggregation', 'Many series become few, for example with `sum by (status)`.'], ['Percentile', 'The 95th percentile: 95 of 100 values are not higher than this.'], ['p95', 'Short for 95th percentile.'], ['Recording rule', 'A question that Prometheus answers all the time, and stores under a new name.']],
    explain: [
      ['First rate, then sum', ['A counter only grows, and begins at 0 after a restart. `rate(counter[1m])` gives the growth per second in the last minute. It also understands restarts.', '`sum by (status) (rate(...))` adds the series together, but keeps the label `status`.', 'Always in this order: **first `rate`, then `sum`**. Otherwise restarts give wrong numbers.', 'The window should be at least four times as long as the scrape interval.']],
      ['The part of errors', ['Errors per second, divided by all requests per second.', '`status=~"5.."` means: the status fits the pattern "5 and two more signs".', 'If there are no errors, there is no series, and the answer is **empty**, not 0. `or vector(0)` gives a real 0.']],
      ['Why the average lies', ['Nine guests wait 0.1 seconds, one waits 10 seconds. The average is about 1 second. But no guest waited about 1 second: nine were much faster, and one was much slower.', 'The **p95** is more honest: 95 of 100 guests waited less than this.', '`histogram_quantile(0.95, ...)` works it out from the boxes. It is an estimate, because it only knows the borders of the boxes. The label `le` must stay in the `sum`.']],
      ['Recording rules', ['Long questions are slow, and everybody writes them a little differently.', 'A recording rule gives the answer a name: `shop:errors:ratio_rate1m`. Dashboards and alarms then use the same number.', 'The usual pattern of the name is `level:metric:operation`.']],
      ['What it costs: read this first', [LOCAL]]
    ],
    analogy: 'The counter is the **kilometre counter** of a car: 48213 km. `rate()` is the **speedometer**: how fast am I now? For driving you need the speedometer.',
    diagram: { title: 'From the counter to the answer', type: 'flow', items: [['shop_requests_total', '48213: says nothing'], ['rate(...[1m])', 'Per second'], ['sum by (status)', 'In groups'], ['errors / all', '0.2 = 20% broken']] },
    commandIntro: 'Prometheus has been collecting for three minutes. All commands ask it with `promtool`.',
    commands: [
      c('How many requests per second?', pq + "'sum(rate(shop_requests_total[1m]))'", [['[1m]', 'Look at the last minute'], ['rate', 'Growth per second'], ['sum', 'All series together']], '{} => 4.509090909090909 @[1798393876.105]', L('Your number is different.')),
      c('A mistake that everybody makes once', pq + "'rate(shop_requests_total)'", [['expected type range vector', '`rate` needs a time window: `[1m]` is missing']], 'query error: invalid parameter "query": 1:6: parse error: expected type range vector in call to function "rate", got instant vector', { fails: true }),
      c('Make some errors, and wait', 'FAIL=20 SLOW=0.4 docker compose up -d api\nsleep 90', [['FAIL=20', '20 of 100 answers are broken'], ['SLOW=0.4', 'Each menu takes 0.4 seconds longer']], '...\n ✔ Container shop-api-1       Started', L('Only the last line.')),
      c('In groups', pq + "'sum by (status) (rate(shop_requests_total[1m]))'", [['by (status)', 'One line for each status']], '{status="200"} => 1.2727272727272727 @[1798393975.113]\n{status="500"} => 0.3272727272727272 @[1798393975.113]', L('Your numbers are different.')),
      c('Which part is broken?', pq + "'sum(rate(shop_requests_total{status=~\"5..\"}[1m])) / sum(rate(shop_requests_total[1m]))'", [['=~"5.."', 'All 500, 502, 503 and so on'], ['0.2', 'Means 20 percent']], '{} => 0.20454545454545453 @[1798393976.114]', L('Your number is near 0.2.')),
      c('The average time', pq + "'rate(shop_request_seconds_sum[1m]) / rate(shop_request_seconds_count[1m])'", [['_sum / _count', 'All seconds, divided by the number of answers']], '{instance="api:8000", job="api", path="/menu"} => 0.412 @[1798393977.115]', L('Your number is different.')),
      c('The honest number: p95', pq + "'histogram_quantile(0.95, sum by (le) (rate(shop_request_seconds_bucket[1m])))'", [['0.95', '95 of 100 answers were faster'], ['by (le)', 'The borders of the boxes must stay']], '{} => 0.9227272727272728 @[1798393978.116]', L('Your number is different. It is an estimate.')),
      c('How many in the last two minutes?', pq + "'sum(increase(shop_requests_total[2m]))'", [['increase', 'Growth in the whole window, not per second. It is worked out, so it can have a point']], '{} => 212.34536023783738 @[1798393979.117]', L('Your number is different.')),
      c('Off again', 'docker compose up -d api', [['Without FAIL and SLOW', 'Everything is normal again']], '...\n ✔ Container shop-api-1       Started', L('Only the last line.')),
      c('Give the questions a name', 'mkdir -p monitoring/prometheus/rules\n' + make('monitoring/prometheus/rules/record.yml', F.S10_RECORD) + '\n' + make('monitoring/prometheus/prometheus.yml', F.S10_PROM2), [['record', 'The new name'], ['expr', 'The question'], ['or vector(0)', 'Gives 0 if there are no errors'], ['rule_files', 'Prometheus reads all files in this folder']], NONE),
      c('Check, and load', 'docker compose exec prometheus promtool check rules /etc/prometheus/rules/record.yml\ncurl -X POST http://localhost:9090/-/reload', [['check rules', 'Finds mistakes before Prometheus does'], ['/-/reload', 'Reads the settings again, without a restart']], 'Checking /etc/prometheus/rules/record.yml\n  SUCCESS: 3 rules found'),
      c('Ask by the short name', 'sleep 60\n' + pq + "'shop:errors:ratio_rate1m'", [['ratio_rate1m', 'A part, worked out over one minute']], 'shop:errors:ratio_rate1m => 0 @[1798394048.13]', L('It becomes 0 when the last error is older than one minute.'))
    ],
    errors: [
      ['expected type range vector in call to function "rate", got instant vector', 'The time window is missing.', 'Write `[1m]` or `[5m]` behind the metric.'],
      ['The answer is empty', 'No series fits. Often a label is written wrongly, or there were no errors yet.', 'Ask first only for the metric name, and look at its labels.'],
      ['`histogram_quantile` gives NaN or nothing', 'There were no requests in the window, or `le` is gone.', 'Write `sum by (le) (...)`, and make some requests.'],
      ['The number is much too high after a restart', '`sum` was used before `rate`.', 'First `rate`, then `sum`.'],
      ['`rate` over `[5s]` shows nothing', 'There are not two values in such a short window.', 'Use at least four times the scrape interval.'],
      ['found duplicate series for the match group', 'Two sides of a division have different labels.', 'Add both sides with `sum` first, or use `on (...)`.']
    ],
    task: { intro: 'Answer the questions of your boss with numbers.', steps: ['How many menus per second do we serve?', 'Which part of the answers is broken? Test it with `FAIL=10`.', 'How long does the slowest 5% of the guests wait? Compare average and p95 with `SLOW=0.4`.', 'How full is the memory of the server in percent?', 'Write the three recording rules, check them, and load them.', 'Add one own rule: the free part of the disk.'], files: [['monitoring/prometheus/rules/record.yml', F.S10_RECORD], ['monitoring/prometheus/prometheus.yml', F.S10_PROM2]], check: ['`shop:errors:ratio_rate1m` gives a number, also without errors.', 'You can explain why `rate` comes before `sum`.', 'You can explain p95 to a person without technical words.'] },
    fix: { scene: 'The dashboard should show requests per second, but it shows a line that only climbs.', code: 'sum(shop_requests_total)', ask: 'Write the right question for requests per second, with a window of 5 minutes.', accept: [/^\s*sum\s*\(\s*rate\s*\(\s*shop_requests_total\s*\[\s*5m\s*\]\s*\)\s*\)\s*$/], hint: 'You want the speedometer, not the kilometre counter.', answer: '`sum(rate(shop_requests_total[5m]))`', why: 'A counter only grows. `rate` turns it into growth per second, and `sum` adds the series.' },
    quiz: [
      q('What does `rate(x[5m])` give?', ['The growth per second, over the last 5 minutes', 'The value 5 minutes ago', 'The growth in 5 minutes', 'The highest value'], 'The growth in the whole window would be `increase`.'),
      q('Which order is right?', ['First `rate`, then `sum`', 'First `sum`, then `rate`', 'It does not matter', 'Never use both'], '`rate` must see each restart in its own series.'),
      q('Why do we look at p95 and not only at the average?', ['A few very slow answers are hidden in the average', 'It is faster', 'Prometheus has no average', 'It is always smaller'], 'The average can be a value that no guest has seen.'),
      q('What is a recording rule for?', ['It works a question out regularly, and stores the answer under a name', 'It records videos', 'It sends alarms', 'It deletes old numbers'], 'Dashboards and alarms then use the same number.')
    ],
    interview: [['How do you calculate the error rate in PromQL?', 'I divide the rate of the 5xx requests by the rate of all requests: `sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))`. I take care of the case without errors.'], ['What is the difference between rate and increase?', '`rate` is per second, `increase` is the growth in the whole window. Both handle restarts of the counter.'], ['Why percentiles?', 'Because averages hide slow requests. With p95 or p99 I see what the slow part of the users feels. With histograms it is an estimate, so I choose buckets near my target.']],
    docs: [doc('Querying basics', PD + 'prometheus/latest/querying/basics/', prom), doc('Query functions', PD + 'prometheus/latest/querying/functions/', prom), doc('Histograms and summaries', PD + 'practices/histograms/', prom), doc('Metric and label naming', PD + 'practices/naming/', prom)],
    videos: [vid('RC1ivt-ZN_U', 'PromQL Tutorial: A COMPLETE Guide to Prometheus Queries', 'Rayan Slim', 'en'), vid('yYbXak-1hew', 'Understanding Prometheus Histograms | Motivation and Concepts, Instrumentation, Querying in PromQL', 'Prometheus Monitoring with Julius | PromLabs', 'en'), vid('eHZdfAsMLSw', 'Learn Prometheus Monitoring in Hindi 🚀 Complete Beginner Tutorial', 'Technical Cloud Knowledge', 'hi')],
    cards: [['Requests per second from a counter?', '`sum(rate(counter[5m]))`'], ['What does p95 = 0.4 s mean?', '95 of 100 answers took 0.4 seconds or less.'], ['Which label must stay for `histogram_quantile`?', '`le`'], ['What does `status=~"5.."` mean?', 'All statuses that begin with 5 and have three digits.']]
  },
  { id: '10-4', stage: 10, minutes: 50, title: 'Dashboards that help: Grafana',
    goal: 'Build a dashboard for the shop as a file, so that it can be checked, shared and restored.',
    why: ['At night, with an alarm on the phone, nobody wants to type PromQL. You want one page: is the shop well, yes or no?', '**Grafana** draws these pages. We do not click it together. We write it as a file into Git, like all our work.'],
    terms: [['Grafana', 'A free program that draws dashboards from many sources.'], ['Data source', 'Where the numbers come from, here Prometheus.'], ['Panel', 'One picture on the dashboard.'], ['Provisioning', 'Grafana reads data sources and dashboards from files at the start.'], ['uid', 'A fixed short name of a dashboard or data source. Files use it to find each other.'], ['Dashboard as code', 'The dashboard is a file in Git, not only a click in a program.'], ['RED', 'Rate, Errors, Duration: three pictures for each service.'], ['USE', 'Utilisation, Saturation, Errors: three questions for each resource, such as a disk.']],
    explain: [
      ['A good dashboard answers one question', ['"Do our guests get their menu?" The most important picture is at the top left.', 'For a **service** use **RED**: requests per second, broken part, duration.', 'For a **resource** (CPU, disk) use **USE**: how busy, how full, which errors.', 'Bad: 40 pictures, no titles, no units. Nobody finds anything at night.']],
      ['Three files', ['The **data source** file says where Prometheus is.', 'The **provider** file says in which folder the dashboards are.', 'The **dashboard** itself is a JSON file. You do not write it from nothing: build it in Grafana by clicking, export it as JSON, and put it into Git.']],
      ['Look at it', ['Grafana listens on port 3000, only on the server itself. Open it through SSH: `ssh -L 3000:localhost:3000 vagrant@SERVER`, then `http://localhost:3000`.', 'With Vagrant: `vagrant ssh -- -L 3000:localhost:3000`.', '**The simulator does not draw the pictures.** It only shows what Grafana answers on its web address (API). To see the graphs, start the files on a real practice server.']],
      ['Who may look?', ['For practice we switch on "anonymous": everybody who reaches the page may look, but not change anything. That is only fine because the port is closed to the outside.', 'In a real company: a login for each person, no anonymous access, and HTTPS in front.', 'The admin password stands in `.env`, and `.env` is not in Git.']],
      ['What it costs: read this first', [LOCAL, 'The Grafana image is big, about 700 MB on the disk. **Grafana Cloud** has a free plan with limits, but you need an account. You do not need it here.']]
    ],
    analogy: 'Prometheus is the **kitchen book** with all numbers. Grafana is the **board on the wall** with the four most important ones, big enough to read from the door.',
    diagram: { title: 'From the file to the picture', type: 'flow', items: [['Git', 'JSON and YAML files'], ['Provisioning', 'Grafana reads them at the start'], ['Data source', 'Asks Prometheus'], ['Panel', 'Draws the line']] },
    commandIntro: 'Prometheus and the recording rules from lesson 3 run.',
    commands: [
      c('A password for the admin', make('.env', F.S10_ENV2) + '\nchmod 600 .env\nmkdir -p monitoring/grafana/datasources monitoring/grafana/dashboards monitoring/boards', [['.env', 'Practice passwords. Choose your own. Never bring this file into Git'], ['chmod 600', 'Only you may read it']], NONE),
      c('Where are the numbers?', make('monitoring/grafana/datasources/prometheus.yml', F.S10_DATASOURCE), [['uid: prometheus', 'The panels use this name'], ['http://prometheus:9090', 'The name of the service, not `localhost`']], NONE),
      c('Where are the dashboards?', make('monitoring/grafana/dashboards/boards.yml', F.S10_PROVIDER), [['path: /boards', 'A folder in the container. Compose puts our files there']], NONE),
      c('The dashboard', make('monitoring/boards/chaicart.json', F.S10_BOARD), [['uid: chaicart', 'Its fixed name'], ['gridPos', 'Place and size on a grid that is 24 fields wide'], ['unit', '`reqps`, `percentunit`, `s`: a number without a unit is a riddle'], ['expr', 'The question. We use our recording rules'], ['type: stat', 'One big number in place of a line']], NONE),
      c('Is the JSON right?', "jq -r '.panels[] | .title + \": \" + .targets[0].expr' monitoring/boards/chaicart.json", [['jq', 'Would show an error if a comma were missing']], 'Requests per second: sum(rate(shop_requests_total[1m]))\nBroken answers: shop:errors:ratio_rate1m\nSlow guests (95%): shop:seconds:p95_1m\nIs the API up?: up{job="api"}'),
      c('Add Grafana, and start', make('compose.yaml', F.S10_COMPOSE3) + '\ndocker compose up -d', [['provisioning:ro', 'Grafana may only read our files'], ['grafana-data', 'Users and changes stay here'], ['ANONYMOUS_ENABLED', 'Looking without login. Only for practice']], '...\n ✔ Container shop-grafana-1   Started', L('The first start takes a while, because the image is big.')),
      c('Is it well?', 'sleep 15\ncurl -s http://localhost:3000/api/health', [['/api/health', 'A page for machines'], ['"database": "ok"', 'Its own small store works']], '{\n  "database": "ok",\n  "version": "13.4.1",\n  "commit": "4f1c2a9d"\n}', L('The commit is different.')),
      c('Is our dashboard there?', "curl -s http://localhost:3000/api/search | jq -r '.[] | .title + \" -> \" + .url'", [['/api/search', 'The list of all dashboards'], ['/d/chaicart/', 'Open this address in your browser']], 'ChaiCart API -> /d/chaicart/chaicart-api'),
      c('Did it come from a file?', "curl -s http://localhost:3000/api/dashboards/uid/chaicart | jq '.meta.provisioned, (.dashboard.panels | length)'", [['true', 'It comes from a file. Changes by click are not kept'], ['4', 'The number of panels']], 'true\n4')
    ],
    errors: [
      ['"No data" in all panels', 'The data source is wrong, or the `uid` in the panels does not fit.', 'The `uid` in the JSON must be the same as in the data source file.'],
      ['`dial tcp 127.0.0.1:9090: connect: connection refused` in Grafana', 'The address of the data source is `localhost`.', 'Write `http://prometheus:9090`.'],
      ['The dashboard does not appear', 'The JSON is broken, or it has no `title`, or the folder is wrong.', '`jq . FILE` finds the mistake. Read `docker compose logs grafana`.'],
      ['Cannot save provisioned dashboard', 'It comes from a file.', 'Export the JSON, put it into the file in Git, and restart.'],
      ['Unauthorized', 'You are not logged in, and anonymous access is off.', 'Log in as `admin` with the password from `.env`.'],
      ['I changed the password in `.env`, but the old one is still valid', 'The password is only used at the very first start. Then it is in the volume.', '`docker compose exec grafana grafana cli admin reset-admin-password NEW`']
    ],
    task: { intro: 'Build a page that you would like to see at three in the night.', steps: ['Bring in the three files, and start Grafana.', 'Open it through SSH, and look at all four panels.', 'Start the API with `FAIL=20 SLOW=0.4`. Which panels change first? Make a screenshot.', 'Add a panel for the free part of the disk: `node_filesystem_avail_bytes / node_filesystem_size_bytes`.', 'Delete the Grafana container and its volume, and start it again. Is your dashboard still there? Why?', 'Show the page to a friend for ten seconds. Can your friend say whether the shop is well?'], files: [['monitoring/boards/chaicart.json', F.S10_BOARD], ['monitoring/grafana/datasources/prometheus.yml', F.S10_DATASOURCE], ['monitoring/grafana/dashboards/boards.yml', F.S10_PROVIDER], ['compose.yaml', F.S10_COMPOSE3]], check: ['The dashboard comes from a file in Git.', 'Each panel has a title and a unit.', '`.env` is not in Git.'] },
    fix: { scene: 'Grafana runs, Prometheus runs. All panels say: No data.', code: '# monitoring/grafana/datasources/prometheus.yml\ndatasources:\n  - name: Prometheus\n    uid: prometheus\n    type: prometheus\n    url: http://localhost:9090', ask: 'Write the right `url`.', accept: [/^\s*(url:\s*)?["']?http:\/\/prometheus:9090\/?["']?\s*$/i], hint: 'Where is `localhost` when Grafana says it?', answer: '`url: http://prometheus:9090`', why: 'Grafana asks from inside its own container. There, `localhost` is Grafana itself.' },
    quiz: [
      q('What does RED stand for?', ['Rate, Errors, Duration', 'Read, Edit, Delete', 'Red, Emergency, Danger', 'Restart, Execute, Deploy'], 'Three pictures for each service.'),
      q('Why do we keep the dashboard as a file in Git?', ['Changes can be checked, shared and taken back', 'It is faster', 'Grafana needs Git', 'It is prettier'], 'If the server is lost, the dashboard is not.'),
      q('What belongs to the top left?', ['The number that shows whether the guests are well', 'The logo', 'The version of Grafana', 'The CPU of each server'], 'There the eye looks first.'),
      q('All panels show "No data". What do you check first?', ['The data source: address and uid', 'The colours', 'The size of the panels', 'The password of the database'], 'If all panels are empty, the common part is the reason.')
    ],
    interview: [['What makes a good dashboard?', 'It answers one question for one group of people. The most important number is at the top, each panel has a title and a unit, and there are few panels. For services I use RED, for resources USE.'], ['How do you manage dashboards as code?', 'I keep the JSON and the provisioning files in Git, review changes in a pull request, and Grafana loads them at the start. So every environment has the same dashboards.'], ['What is the difference between Prometheus and Grafana?', 'Prometheus collects, stores and evaluates metrics. Grafana only shows them, and can ask many sources, for example Prometheus and Loki.']],
    docs: [doc('Grafana documentation', GD + 'grafana/latest/', graf), doc('Provisioning', GD + 'grafana/latest/administration/provisioning/', graf), doc('Best practices for dashboards', GD + 'grafana/latest/visualizations/dashboards/build-dashboards/best-practices/', graf), doc('The USE method', 'https://www.brendangregg.com/usemethod.html', 'Brendan Gregg')],
    videos: [vid('5PyypFPxw0Q', 'How to CREATE Your FIRST GRAFANA DASHBOARD (Beginner Tutorial)', 'Ferds the NetDev', 'en'), vid('Fpw4Rwpb160', 'Grafana & Prometheus Tutorial: Create a COMPLETE Dashboard', 'Rayan Slim', 'en'), vid('sjWaC1uvT68', 'Loki-Grafana Dashboard Tutorial in Hindi | Custom Log Dashboards with PromQL | DevOps Tools Guide', 'Tech on Target', 'hi')],
    cards: [['RED: which three pictures?', 'Rate, Errors, Duration.'], ['What is provisioning in Grafana?', 'Data sources and dashboards come from files at the start.'], ['Which address has Prometheus for Grafana in Compose?', '`http://prometheus:9090`'], ['Name two signs of a bad dashboard.', 'Too many panels, and numbers without a unit.']]
  },
  { id: '10-5', stage: 10, minutes: 60, title: 'Waking the right person: alerts',
    goal: 'Write alerts for problems that guests feel, test them, and send them to the right place.',
    why: ['Nobody looks at a dashboard for 24 hours. The computer must call us.', 'But an alarm that rings ten times each night without a reason is worse than none. After a week, nobody listens any more. Good alerts are few, and each one needs a human.'],
    terms: [['Alert', 'A message: something needs a human now.'], ['Alerting rule', 'A PromQL condition in Prometheus. If it is true for some time, the alert fires.'], ['Pending', 'The condition is true, but not yet long enough.'], ['Firing', 'The alert is active.'], ['Alertmanager', 'Takes alerts from Prometheus, puts them together, and sends them on.'], ['Receiver', 'Where the message goes: chat, mail, phone.'], ['Silence', 'Alerts are switched off for a while, for example during planned work.'], ['Alert fatigue', 'So many alarms that people do not react any more.'], ['Runbook', 'A short plan: what do I do when this alert comes?']],
    explain: [
      ['Two programs, two jobs', ['**Prometheus** decides **whether** there is a problem.', '**Alertmanager** decides **who** hears it, and how often.', 'It puts equal alerts together (**grouping**), repeats them only after hours, and can hold back alerts that only follow from a bigger one (**inhibition**).']],
      ['What deserves an alarm?', ['Alarm on **symptoms** that guests feel: the shop does not answer, 5% of the answers are broken.', 'Do not alarm on every cause: "CPU is at 90%" is no problem if all guests are happy.', 'Three questions: Is it urgent? Can a human do something? Do guests feel it? If one answer is no, make a **ticket** for tomorrow, or only a picture.']],
      ['The word `for`', ['`for: 1m` means: the condition must be true for one full minute. A short hiccup does not wake anybody.', 'Too short: false alarms. Too long: the guests call first.', 'First the alert is **pending**, then **firing**, then **resolved**.']],
      ['Labels and annotations', ['**Labels** such as `severity: page` decide where the alert goes.', '**Annotations** are for the human: what is wrong, and where is the runbook?', 'Each alert that wakes somebody needs a runbook.']],
      ['Test your alerts', ['An alert that you never tested is a hope, not an alarm.', '`promtool test rules` plays an invented story: "the API is gone for one minute". The test says whether the alert comes. You can run it in your pipeline.', 'And once a month: really stop something in the test shop.']],
      ['What it costs: read this first', [LOCAL, 'Our "bell" is a small program that writes each message into its log. So you need no account.', 'Later you can send to mail, or to a free chat. **PagerDuty**, **Jira Service Management** (it takes the place of Opsgenie, which ends in April 2027) and phone calls usually cost money. Check the plan first.']]
    ],
    analogy: 'Prometheus is the **smoke detector**. Alertmanager is the **porter**: ten detectors ring in the same house, but he calls the fire brigade only once. And he knows that today somebody is making toast for a party (a silence).',
    diagram: { title: 'The way of an alert', type: 'flow', items: [['Rule', 'up == 0'], ['pending', '30 seconds: only a hiccup?'], ['firing', 'Prometheus reports it'], ['Alertmanager', 'Groups, holds back, sends'], ['Bell', 'A human wakes up']] },
    commandIntro: 'Prometheus, the rules and Grafana run.',
    commands: [
      c('Three alerts', make('monitoring/prometheus/rules/alerts.yml', F.S10_ALERTS), [['expr', 'The condition'], ['for', 'So long must it be true'], ['severity', '`page` wakes somebody, `ticket` waits until tomorrow'], ['humanizePercentage', 'Turns 0.2 into 20%']], NONE),
      c('Play a story as a test', make('monitoring/prometheus/alerts_test.yml', F.S10_ALERTTEST) + '\ndocker compose exec prometheus promtool test rules /etc/prometheus/alerts_test.yml', [['1x3 0x9', 'Four times 1, then ten times 0. One value every 10 seconds'], ['eval_time: 50s', 'Too early: no alert may fire'], ['eval_time: 2m', 'Now it must fire, with these labels']], 'Processing test file: /etc/prometheus/alerts_test.yml\n  SUCCESS'),
      c('Who hears what?', 'mkdir -p monitoring/alertmanager\n' + make('monitoring/alertmanager/alertmanager.yml', F.S10_AM), [['group_wait: 10s', 'Wait a moment: maybe more alerts of this group come'], ['repeat_interval: 4h', 'Remind again only after 4 hours'], ['routes', 'Tickets take another way'], ['inhibit_rules', 'If the shop is down, do not also report the errors']], NONE),
      c('A bell for practice', make('monitoring/bell.py', F.S10_BELL), [['do_POST', 'Alertmanager sends its message to this program'], ['print', 'The bell "rings" in its log']], NONE),
      c('Tell Prometheus about it, and start', make('monitoring/prometheus/prometheus.yml', F.S10_PROM3) + '\n' + make('compose.yaml', F.S10_COMPOSE4) + '\ndocker compose up -d\ncurl -X POST http://localhost:9090/-/reload', [['alerting', 'Where is Alertmanager?'], ['/-/reload', 'Load rules and settings again']], '...\n ✔ Container shop-alertmanager-1 Started\n ✔ Container shop-bell-1      Started', L('Only the last lines.')),
      c('Is the way right?', 'docker compose exec alertmanager amtool check-config /etc/alertmanager/alertmanager.yml\ndocker compose exec alertmanager amtool config routes test --config.file=/etc/alertmanager/alertmanager.yml severity=ticket', [['amtool', 'The helper program of Alertmanager'], ['routes test', 'Where would an alert with this label go?'], ['tickets', 'The answer: to this receiver']], 'Checking \'/etc/alertmanager/alertmanager.yml\'  SUCCESS\nFound:\n - global config\n - route\n - 1 inhibit rules\n - 2 receivers\n - 0 templates\n\ntickets'),
      c('Now stop the shop', "docker compose stop api\nsleep 20\ncurl -s http://localhost:9090/api/v1/alerts | jq -r '.data.alerts[] | .labels.alertname + \" \" + .state'", [['pending', 'It could still be a hiccup']], '...\nShopDown pending', L('Only the last line.')),
      c('Half a minute later', "sleep 40\ncurl -s http://localhost:9090/api/v1/alerts | jq -r '.data.alerts[] | .labels.alertname + \" \" + .state'\ndocker compose logs bell --no-log-prefix", [['firing', 'Longer than 30 seconds'], ['FIRING ShopDown', 'The bell rang']], 'ShopDown firing\nFIRING ShopDown page | The menu API does not answer.'),
      c('Repair, and wait for the good news', 'docker compose start api\nsleep 90\ndocker compose logs bell --no-log-prefix --tail 1', [['RESOLVED', 'Alertmanager also tells us that it is over']], '...\nRESOLVED ShopDown page | The menu API does not answer.', L('Only the last line. It can take up to a minute.')),
      c('Planned work: be quiet', "docker compose exec alertmanager amtool silence add alertname=ShopDown -d 1h -a asha -c 'New server' --alertmanager.url=http://localhost:9093\ndocker compose exec alertmanager amtool silence query --alertmanager.url=http://localhost:9093", [['-d 1h', 'Ends by itself after one hour. Never silence without an end'], ['-c', 'The reason, for your colleagues']], 'ee212aeb-2005-481a-a18e-1b23822065f3\nID                                     Matchers               Ends At                   Created By   Comment\nee212aeb-2005-481a-a18e-1b23822065f3   alertname="ShopDown"   2026-12-27 18:53:09 UTC   asha         New server', L('The number and the time are different.'))
    ],
    errors: [
      ['The alert stays `pending` and never fires', 'The condition is true only for moments, or `for` is too long.', 'Look at the graph of the `expr`. Use a longer window in `rate`.'],
      ['It fires in Prometheus, but no message comes', 'Prometheus does not know Alertmanager, or the receiver cannot be reached.', 'Check `alerting:` in `prometheus.yml`, then `docker compose logs alertmanager`.'],
      ['undefined receiver "..." used in route', 'The name in `route` does not stand in `receivers`.', 'Write both the same. Check with `amtool check-config`.'],
      ['The same alert comes again and again', '`repeat_interval` is too short, or the alert jumps on and off.', 'Set hours, and use a longer `for`.'],
      ['`promtool test rules` shows FAILED with `exp` and `got`', 'The labels or texts are not exactly the same.', 'Compare both blocks. Labels of the series, such as `job`, belong to it too.'],
      ['The alert text shows 0.2134', 'The number is not made for humans.', 'Use `{{ $value | humanizePercentage }}`.']
    ],
    task: { intro: 'Build an alarm that you can trust.', steps: ['Bring in the rules, the test, Alertmanager and the bell.', 'Run the test. Then change `for: 30s` to `for: 5m`: what does the test say?', 'Stop the API, and write down the times: stopped, pending, firing, bell.', 'Start it with `FAIL=20`. Which alert comes, and with which number?', 'Stop the API while many errors are there. Why does only one alert ring?', 'Write a runbook for `ShopDown` with at most eight lines.'], files: [['monitoring/prometheus/rules/alerts.yml', F.S10_ALERTS], ['monitoring/prometheus/alerts_test.yml', F.S10_ALERTTEST], ['monitoring/alertmanager/alertmanager.yml', F.S10_AM], ['monitoring/bell.py', F.S10_BELL]], check: ['The test shows SUCCESS.', 'The bell shows FIRING and later RESOLVED.', 'Each `page` alert has a runbook.'] },
    fix: { scene: 'This alert wakes the team five times each night. When they look, everything is fine.', code: '- alert: HighCPU\n  expr: cpu_busy > 0.8\n  labels:\n    severity: page\n  annotations:\n    summary: CPU is high', ask: 'What is the best change?', pick: ['Do not wake anybody for the CPU: alarm on errors or slow answers, and show the CPU only as a picture', 'Raise the volume of the phone', 'Set `severity: critical`', 'Send it to more people'], hint: 'Do the guests feel it?', answer: 'Remove the page alert. Use an alert on a symptom, such as many errors, with a `for` time.', why: 'High CPU for a moment is normal, for example during the backup. Only problems that guests feel, and that need a human now, may wake somebody.' },
    quiz: [
      q('What is the job of Alertmanager?', ['To group alerts and send them to the right place', 'To collect metrics', 'To draw pictures', 'To repair the shop'], 'Whether there is a problem is decided by Prometheus.'),
      q('What does `for: 1m` mean?', ['The condition must be true for one minute before the alert fires', 'The alert lasts one minute', 'One alert per minute', 'The alert is deleted after one minute'], 'Until then it is `pending`.'),
      q('Which alert may wake somebody at night?', ['10% of the guests get an error', 'The CPU is at 85%', 'A new version is ready', 'The backup took 2 minutes longer'], 'Guests feel it, and a human must act now.'),
      q('You will change the server between 2 and 3 o\'clock. What do you do?', ['Make a silence of one hour, with a reason', 'Stop Alertmanager', 'Delete the rule', 'Switch off the phone'], 'A silence ends by itself.')
    ],
    interview: [['How do you avoid alert fatigue?', 'I alert on symptoms that users feel, not on every cause. Each alert must need a human action and have a runbook. I use a `for` time, grouping and inhibition, and I look at the alerts regularly and delete the useless ones.'], ['What is the way of an alert from the problem to the phone?', 'Prometheus evaluates the rule, the alert is pending, then firing. It goes to Alertmanager, which groups it, checks silences and inhibition, and sends it to a receiver.'], ['How do you test alerts?', 'With `promtool test rules` in the pipeline, where I give invented series and expected alerts. And with real practice: I break something in the test environment and see whether the alert comes.']],
    docs: [doc('Alerting rules', PD + 'prometheus/latest/configuration/alerting_rules/', prom), doc('Unit testing for rules', PD + 'prometheus/latest/configuration/unit_testing_rules/', prom), doc('Alertmanager', PD + 'alerting/latest/alertmanager/', prom), doc('Practices: alerting', PD + 'practices/alerting/', prom)],
    videos: [vid('czddtsR6X6o', 'Prometheus Alerting Explained | Alert Rules & Alertmanager Tutorial', 'Skillfyme', 'en'), vid('GiaYg19-OTM', 'Prometheus - How to setup AlertManager in Prometheus', 'DevopsGuru', 'en'), vid('76i459fP0lo', 'AWS Monitoring Project 2026 in Hindi | Prometheus + Grafana + Node Exporter + Gmail Alerts', 'HR 82 DevOps', 'hi')],
    cards: [['Pending or firing: what is the difference?', 'Pending: true, but not yet long enough. Firing: the alert is active.'], ['Alarm on symptoms or causes?', 'On symptoms that guests feel.'], ['What is a silence?', 'Alerts are quiet for a fixed time, with a reason.'], ['What does each alert that wakes a human need?', 'A runbook.']]
  },
  { id: '10-6', stage: 10, minutes: 55, title: 'All logs in one place: Loki and Alloy',
    goal: 'Collect the logs of all containers in Loki, and search them with LogQL.',
    why: ['Five containers, later fifty. In which one is the error? And a container that was deleted has taken its logs with it.', '**Grafana Loki** keeps all logs in one place. It works like Prometheus, but for lines of text. **Alloy** is the messenger that brings the lines.'],
    terms: [['Loki', 'A free store for logs. It is made to work together with Prometheus and Grafana.'], ['Alloy', 'A collector from Grafana. It reads logs (and more) and sends them on. It took the place of **Promtail**, which you still find in older guides.'], ['LogQL', 'The language for questions to Loki. It looks like PromQL.'], ['Stream', 'All lines with the same labels.'], ['Pipeline', 'Steps behind the selector, with `|`: search, read JSON, filter.'], ['logcli', 'The command-line program for Loki.'], ['Elastic Stack (ELK)', 'Another well-known system for logs. It can search in all words, but it needs much more memory.']],
    explain: [
      ['Why Loki is cheap', ['Many systems make a search list of **every word**. That is fast, but big.', 'Loki only notes the **labels**, such as `service="api"`. The text itself is stored packed.', 'So you first choose the stream by label, then Loki reads the text. Few labels, good labels: the same rule as in Prometheus.']],
      ['The four steps of Alloy', ['**Find** all containers (`discovery.docker`).', '**Name** them: the Compose service becomes the label `service`.', '**Read** their logs (`loki.source.docker`).', '**Send** them to Loki (`loki.write`).', 'Each part has a name, and the next part refers to it.']],
      ['A question in LogQL', ['`{service="api"}` chooses the stream. This part is a must.', '`|= "error"` keeps lines that contain this text. `!=` throws them out.', '`| json` reads the JSON. Then you can filter: `| status >= 500`.', '`count_over_time(...[5m])` counts lines, and you have a number like in Prometheus.']],
      ['Be careful with the Docker socket', ['Alloy must ask Docker for the logs, so it gets the file `/var/run/docker.sock`.', 'Whoever reaches this file can control the whole server, **even with `:ro`**. So give it only to programs that you trust, and never open their port to the outside.', 'In Kubernetes, Alloy reads the log files on each node. There you do not need the socket.']],
      ['How long do we keep logs?', ['We delete lines after 7 days: `retention_period: 168h`.', 'Logs can contain data of people, such as addresses. Keep them only as long as you need them. The law of your country can also have rules for this.']],
      ['What it costs: read this first', [LOCAL, 'The three images need about 700 MB on the disk.', 'In the cloud, logs are often the most expensive part of monitoring: you pay for each GB. Do not log each small thing, and set a retention.']]
    ],
    analogy: 'Imagine a **library without a list of all words**, but with clear signs on the shelves: "API, December". You go to the right shelf, and look through a few books. That is Loki. Elastic has a list of each word in each book, and this list is as big as the library.',
    diagram: { title: 'The way of a log line', type: 'flow', items: [['Container', 'Writes a line'], ['Alloy', 'Reads it, adds the label `service`'], ['Loki', 'Stores it for 7 days'], ['logcli or Grafana', 'Ask with LogQL']] },
    commandIntro: 'The shop runs with metrics, dashboard and alerts.',
    commands: [
      c('Settings of the log store', 'mkdir -p monitoring/loki monitoring/alloy\n' + make('monitoring/loki/loki.yaml', F.S10_LOKI), [['auth_enabled: false', 'One team, no separate customers. So nobody from outside may reach the port'], ['filesystem', 'Store on this disk. Big shops use S3'], ['retention_period', 'Delete after 7 days']], NONE),
      c('The messenger', make('monitoring/alloy/config.alloy', F.S10_ALLOY), [['discovery.docker', '1. Find the containers'], ['discovery.relabel', '2. Give short names'], ['loki.source.docker', '3. Read'], ['loki.write', '4. Send'], ['forward_to', 'The next station']], NONE),
      c('Add three services, and start', make('compose.yaml', F.S10_COMPOSE5) + '\ndocker compose up -d', [['loki', 'No `ports`: only other containers reach it'], ['alloy', 'Gets the Docker socket. Read the warning above'], ['profiles: ["tools"]', '`logcli` starts only when we call it']], '...\n ✔ Container shop-loki-1      Started\n ✔ Container shop-alloy-1     Started', L('Only the last lines.')),
      c('Which services send logs?', 'sleep 30\ndocker compose run --rm logcli --quiet labels service', [['run --rm', 'One command in a new container, which is then deleted'], ['labels service', 'All values of this label']], 'api', L('On a real server you also see the other containers, such as `db` and `grafana`.')),
      c('The newest lines of the API', "docker compose run --rm logcli --quiet query '{service=\"api\"}' --limit 2 -o raw", [['{service="api"}', 'The stream'], ['--limit 2', 'Only two lines, the newest first'], ['-o raw', 'Only the text, without labels']], '{"time": "2026-12-27T17:50:12.168Z", "level": "info", "path": "/menu", "status": 200, "ms": 13}\n{"time": "2026-12-27T17:50:11.946Z", "level": "info", "path": "/menu", "status": 200, "ms": 11}', L('Times are different.')),
      c('Make some errors', 'FAIL=20 docker compose up -d api\nsleep 60', [['FAIL=20', '20 of 100 answers are broken']], '...\n ✔ Container shop-api-1       Started', L('Only the last line.')),
      c('Search for a word', "docker compose run --rm logcli --quiet query '{service=\"api\"} |= \"kitchen\"' --limit 1 -o raw", [['|= "kitchen"', 'Only lines that contain this text']], '{"time": "2026-12-27T17:51:21.177Z", "level": "error", "path": "/menu", "status": 500, "ms": 11, "error": "the kitchen is closed"}', L('Times are different.')),
      c('Better: read the JSON', "docker compose run --rm logcli --quiet query '{service=\"api\"} | json | status >= 500 | line_format \"{{.status}} {{.error}}\"' --limit 3 -o raw", [['| json', 'Each field becomes a label'], ['| status >= 500', 'A real comparison, not a search for text'], ['line_format', 'Shows only what I want to see']], '500 the kitchen is closed\n500 the kitchen is closed\n500 the kitchen is closed'),
      c('Count lines', "docker compose run --rm logcli --quiet instant-query 'sum by (status) (count_over_time({service=\"api\"} | json [1m]))' | jq -c '.[] | [.metric.status, .value[1]]'", [['count_over_time', 'How many lines in the last minute?'], ['sum by (status)', 'In groups, as in PromQL']], '["200","228"]\n["500","42"]', L('Your numbers are different.')),
      c('A mistake', "docker compose run --rm logcli --quiet query '{service=\"api\"'", [['unexpected', 'The bracket `}` is missing']], 'Query failed: Error response from server: parse error at line 1, col 15: unexpected end of input', Object.assign(L('The words are a little different in the real program.'), { fails: true })),
      c('Off again', 'docker compose up -d api', [['Without FAIL', 'All answers are good again']], '...\n ✔ Container shop-api-1       Started', L('Only the last line.'))
    ],
    errors: [
      ['`labels service` shows nothing', 'Alloy does not send, or it is too early.', '`docker compose logs alloy`. Does it have the Docker socket?'],
      ['queries require at least one regexp or equality matcher', 'The selector `{}` is empty.', 'Name at least one label: `{service="api"}`.'],
      ['entry out of order / too far behind', 'Very old lines are sent, for example of a container that has run for weeks.', 'This is normal at the first start. New lines are accepted.'],
      ['`__error__="JSONParserErr"`', 'A line is not JSON, such as the greeting of the API.', 'Add `| __error__=""` to leave such lines out.'],
      ['Loki stops: `failed parsing config`', 'A mistake in `loki.yaml`.', 'Read `docker compose logs loki`, and check the spaces.'],
      ['Too many streams', 'Somebody made a label from a value like `trace_id`.', 'Keep it in the text. `| json` finds it anyway.']
    ],
    task: { intro: 'Find the needle without going from container to container.', steps: ['Start Loki, Alloy and `logcli`.', 'Show the last five lines of the API.', 'Start the API with `FAIL=20`, and show only status and error of the broken answers.', 'Stop the database for 30 seconds. Which new error text do you find?', 'Count the errors per minute with `count_over_time`. Compare with the number in Prometheus.', 'Delete the API container, and start it again. Are the old lines still in Loki?'], files: [['monitoring/loki/loki.yaml', F.S10_LOKI], ['monitoring/alloy/config.alloy', F.S10_ALLOY], ['compose.yaml', F.S10_COMPOSE5]], check: ['You find an error with one command, without `docker logs`.', 'Old lines are deleted after 7 days.', 'You can explain the danger of the Docker socket.'] },
    fix: { scene: 'You want all broken answers of the API, but this search also finds the price 500 and the time 12:00:500.', code: '{service="api"} |= "500"', ask: 'Write a better question that reads the JSON and compares the status.', accept: [/^\s*\{\s*service\s*=\s*"api"\s*\}\s*\|\s*json\s*(\|[^|]*)?\|\s*status\s*(>=\s*500|=\s*"?500"?|==\s*500|=~\s*"5\.\."|>\s*499)\s*$/], hint: 'First `| json`, then a condition.', answer: '`{service="api"} | json | status >= 500`', why: '`|=` only looks for signs in the text. After `| json`, `status` is a field that you can compare.' },
    quiz: [
      q('What does Loki put into its search list?', ['Only the labels', 'Every word', 'Every number', 'Nothing'], 'So it stays small and cheap.'),
      q('What is the job of Alloy?', ['It reads logs and sends them to Loki', 'It draws dashboards', 'It stores metrics for years', 'It wakes the team'], 'It took the place of Promtail.'),
      q('What does `|= "error"` do?', ['Keeps only lines that contain "error"', 'Deletes lines with "error"', 'Writes "error" into each line', 'Renames a label'], '`!=` is the opposite.'),
      q('Why is the Docker socket dangerous?', ['Whoever reaches it can control the whole server', 'It is slow', 'It costs money', 'It fills the disk'], 'Give it only to programs that you trust.')
    ],
    interview: [['How do you collect logs from containers?', 'The programs write structured lines to standard output. A collector such as Alloy or Fluent Bit reads them, adds a few labels, and sends them to a central store such as Loki or Elasticsearch. There I search and set the retention.'], ['What is the difference between Loki and Elasticsearch?', 'Loki indexes only labels, so it is cheaper and simpler, and good together with Grafana. Elasticsearch indexes the whole text, so free search is stronger, but it needs more memory and care.'], ['What do you not write into logs?', 'Passwords, tokens, card numbers and personal data that nobody needs. I also set a retention, and limit who can read them.']],
    docs: [doc('Loki documentation', GD + 'loki/latest/', graf), doc('LogQL', GD + 'loki/latest/query/', graf), doc('Labels', GD + 'loki/latest/get-started/labels/', graf), doc('Alloy documentation', GD + 'alloy/latest/', graf)],
    videos: [vid('3W99Go4S39E', 'Docker Tutorial: Getting started with Grafana Loki and Alloy | Complete Promtail Migration Guide', 'Free Linux Tutorials', 'en'), vid('TLnH7efQNd0', 'Intro to Logging | Zero to Hero: Loki | Grafana', 'Grafana', 'en'), vid('Nxw88sctxrI', 'Easy Grafana Tutorial 🔥 | DevOps & SRE & L2  Project | Loki + Promtail', 'Careerinitwithshubham', 'hi')],
    cards: [['LogQL: all lines of the API with status 500 or more?', '`{service="api"} | json | status >= 500`'], ['What does Loki index?', 'Only the labels, not the text.'], ['Which program took the place of Promtail?', 'Grafana Alloy.'], ['Why set a retention for logs?', 'Disk, money, and protection of personal data.']]
  },
  { id: '10-7', stage: 10, minutes: 55, title: 'Following one request: tracing',
    goal: 'Add tracing with OpenTelemetry, and find in Jaeger where a slow request loses its time.',
    why: ['The p95 is high. The API says: "I am waiting for others." The database says: "I am fast." Who is right?', 'A **trace** shows one request like a film: which part began when, and how long did it take? In a shop with many small services this is often the only way to the truth.'],
    terms: [['Trace', 'The whole way of one request.'], ['Span', 'One piece of the way, with a name, a start and a duration. Spans can be inside other spans.'], ['Trace ID', 'The number that all spans of one request share. We also write it into the log.'], ['OpenTelemetry (OTel)', 'A free, common standard for traces, metrics and logs. It works with many products.'], ['OTLP', 'The language in which OpenTelemetry sends its data.'], ['Jaeger', 'A free store and web page for traces.'], ['Instrumentation', 'Adding code (or a library) that creates signals.'], ['Sampling', 'Keeping only a part of the traces, to save money.'], ['Collector', 'A program between the apps and the store: it takes, filters and sends on.']],
    explain: [
      ['How a trace is made', ['The first program makes a **trace ID**. Each piece of work becomes a **span**.', 'If it calls another service, it sends the trace ID along in the header `traceparent`. The next service continues the same trace.', 'At the end, all spans together look like a staircase.']],
      ['Our program', ['`with tracer.start_as_current_span("read the menu")` measures everything inside this block.', 'We measure three things: the whole request, "cook the menu" and "read the menu".', 'There are also ready libraries that do this for Flask, FastAPI or psycopg by themselves. We write it by hand once, to understand it.']],
      ['Why OpenTelemetry?', ['Before, each product had its own library. Changing the product meant changing all programs.', 'With OpenTelemetry, only the address changes: `OTEL_EXPORTER_OTLP_ENDPOINT`. Today it is Jaeger, tomorrow Grafana Tempo or a paid product.']],
      ['Connect the signals', ['The log line has the `trace_id`. So you go: alarm, log line, trace.', 'This is the real gain: three signals, one story.']],
      ['Not all traces', ['A big shop has thousands of requests per second. It keeps for example 5%, but **all** with errors.', 'Never put passwords, card numbers or whole answers into a span.']],
      ['What it costs: read this first', [LOCAL, 'Our Jaeger keeps the traces only in memory. After a restart they are gone. That is fine for learning.', 'Paid tracing products often count spans. Without sampling, this gets expensive quickly.']]
    ],
    analogy: 'You send a **parcel**. The metric says: "Parcels take 5 days." The trace is the **parcel tracking** of your one parcel: collected Monday, sorted Tuesday, three days in the customs office. Now you know where to complain.',
    diagram: { title: 'One request as a staircase', type: 'layers', items: [['GET /menu', '412 ms: the whole request'], ['cook the menu', '400 ms: here is the time!'], ['read the menu', '10 ms: the database is innocent']] },
    commandIntro: 'Metrics, dashboard, alerts and logs run.',
    commands: [
      c('Two more packages', make('requirements.txt', F.S10_REQ2), [['opentelemetry-sdk', 'Makes the spans'], ['exporter-otlp-proto-http', 'Sends them by HTTP']], NONE),
      c('The API with spans', make('app.py', F.S10_APP2), [['TracerProvider', 'The base of all spans'], ['BatchSpanProcessor', 'Collects spans, and sends them together'], ['start_as_current_span', 'Measures the block below it'], ['set_attribute', 'A note on the span'], ['trace_id', 'Also goes into the log line'], ['provider.shutdown()', 'Sends the last spans before the end']], NONE),
      c('Add Jaeger, and start', make('compose.yaml', F.S10_COMPOSE6) + '\ndocker compose up -d --build', [['4318', 'Jaeger takes traces here (OTLP over HTTP). Only containers reach it'], ['16686', 'The web page of Jaeger'], ['OTEL_SERVICE_NAME', 'The name of our service in Jaeger']], '...\n ✔ Container shop-alloy-1     Running\n ✔ Container shop-jaeger-1    Started', L('Only the last lines.')),
      c('Does Jaeger know us?', 'sleep 20\ncurl -s http://localhost:16686/api/services | jq -c .data', [['menu-api', 'Our service sends traces']], '["menu-api"]', L('Jaeger can also show itself in this list.')),
      c('Make the kitchen slow', 'SLOW=0.4 docker compose up -d api\nsleep 30', [['SLOW=0.4', 'A hidden 0.4 seconds. We look for it']], '...\n ✔ Container shop-api-1       Started', L('Only the last line.')),
      c('Look at one trace', "curl -s 'http://localhost:16686/api/traces?service=menu-api&limit=1' | jq -r '.data[0].spans[] | .operationName + \": \" + (.duration / 1000 | tostring) + \" ms\"'", [['limit=1', 'The newest trace'], ['duration / 1000', 'Jaeger counts in millionths of a second'], ['cook the menu', 'Here is nearly all the time']], 'GET /menu: 334 ms\ncook the menu: 333 ms\nread the menu: 0.8 ms', L('Your numbers are different.')),
      c('From the log to the trace', "ID=$(docker compose logs api --no-log-prefix --tail 1 | jq -r .trace_id)\ncurl -s http://localhost:16686/api/traces/$ID | jq '.data[0].spans | length'", [['.trace_id', 'The number from the log line'], ['/api/traces/$ID', 'Exactly this one request'], ['3', 'It has three spans']], '3', { note: 'If you see nothing, wait a few seconds: spans are sent in small packets.' }),
      c('Only traces with errors', "FAIL=20 docker compose up -d api\nsleep 30\ncurl -s 'http://localhost:16686/api/traces?service=menu-api&limit=3&tags=%7B%22error%22%3A%22true%22%7D' | jq '.data | length'", [['tags=...', 'Search by notes on the spans. It means {"error":"true"}'], ['%7B, %22, %3A', 'The signs {, " and :, written so that they may stand in an address']], '...\n3', L('Only the last line.')),
      c('Back to normal', 'docker compose up -d api', [['Without FAIL and SLOW', 'Fast and good again']], '...\n ✔ Container shop-api-1       Started', L('Only the last line.'))
    ],
    errors: [
      ['Our service is not in the list', 'The address is wrong, or nobody has asked for the menu yet.', 'Check `OTEL_EXPORTER_OTLP_ENDPOINT`: `http://jaeger:4318`, with `http://`.'],
      ['`Connection refused` to port 4318 in the log of the API', 'Jaeger does not run.', '`docker compose up -d jaeger`. The API itself goes on working without it.'],
      ['The service is called `unknown_service`', '`OTEL_SERVICE_NAME` is missing.', 'Set it in `compose.yaml`.'],
      ['The trace ends at the border to the next service', 'The trace ID was not sent along.', 'Use the instrumentation of your HTTP library. It adds the header `traceparent`.'],
      ['The last traces before a stop are missing', 'The spans were still waiting to be sent.', 'Call `provider.shutdown()` at the end of the program.'],
      ['All traces are gone after a restart', 'Jaeger keeps them in memory.', 'That is fine for practice. In a company you use a real store.']
    ],
    task: { intro: 'Find the slow part, with proof.', steps: ['Bring in the new API and Jaeger.', 'Open Jaeger through SSH: `ssh -L 16686:localhost:16686 vagrant@SERVER`, then `http://localhost:16686`. Look at one trace.', 'Start the API with `SLOW=0.4`. Which span grows?', 'Freeze the database with `docker compose pause db`. How long does "read the menu" take now, and why just so long? (Tip: `connect_timeout`) Wake it with `docker compose unpause db`.', 'Take a `trace_id` from an error in Loki, and open this trace.', 'Write three sentences: how did you get from the alarm to the reason?'], files: [['app.py', F.S10_APP2], ['requirements.txt', F.S10_REQ2], ['compose.yaml', F.S10_COMPOSE6]], check: ['Jaeger shows `menu-api` with three spans per request.', 'The log line and the trace have the same ID.', 'You can explain trace, span and sampling.'] },
    fix: { scene: 'The menu takes 1.2 seconds. A colleague wants to buy a bigger database server.', code: 'GET /menu            1210 ms\n  cook the menu        20 ms\n  call price-service 1150 ms\n  read the menu        15 ms', ask: 'What do you answer?', pick: ['The database is fast. We must look at the price-service', 'Yes, the database is too slow', 'We need more API containers', 'The trace is broken'], hint: 'Which line has nearly all the time?', answer: 'The price-service takes 1150 of 1210 ms. The database takes only 15 ms.', why: 'A trace shows where the time is. A bigger database would cost money and change nothing.' },
    quiz: [
      q('What is a span?', ['One piece of a request, with start and duration', 'A group of servers', 'A kind of alarm', 'A log file'], 'All spans with the same trace ID make the trace.'),
      q('What is the big advantage of OpenTelemetry?', ['It is a common standard: you can change the store without changing the code', 'It is a paid product', 'It replaces the database', 'It needs no code and no settings at all'], 'Many products understand OTLP.'),
      q('Why write the `trace_id` into the log line?', ['To jump from a line to the right trace', 'To save space', 'Jaeger needs the log', 'It is the password'], 'It connects the signals.'),
      q('What is sampling?', ['Keeping only a part of the traces', 'Copying the database', 'Testing with sample data', 'Deleting all errors'], 'It saves money. Traces with errors are often all kept.')
    ],
    interview: [['When do you use tracing?', 'When a request goes through several services, and I must know where the time or the error is. Metrics show me that it is slow, the trace shows me where.'], ['What is OpenTelemetry?', 'An open standard with libraries and a collector for traces, metrics and logs. The code is independent of the product, because the data goes out in OTLP.'], ['How does a trace continue in another service?', 'By context propagation: the caller sends the header `traceparent` with trace ID and span ID, and the next service uses it as the parent.']],
    docs: [doc('Traces', 'https://opentelemetry.io/docs/concepts/signals/traces/', 'OpenTelemetry'), doc('Getting started with Python', 'https://opentelemetry.io/docs/languages/python/getting-started/', 'OpenTelemetry'), doc('OpenTelemetry Collector', 'https://opentelemetry.io/docs/collector/', 'OpenTelemetry'), doc('Jaeger documentation', 'https://www.jaegertracing.io/docs/2.23/', 'Jaeger')],
    videos: [vid('mm6jggb7ZGg', 'Distributed Tracing and OpenTelemetry Explained: Spans, Trace IDs and Observability', 'CodeFlow Daily', 'en'), vid('sf78d5tnrvE', 'Jaeger Distributed Tracing Complete Guide - Microservices Observability Tutorial for Beginners', 'CodeLucky', 'en'), vid('uE-GLMVPEs4', '#1 How Prometheus and Grafana works | Prometheus Architecture explained - DevOps - (Hindi/Urdu)', 'Solution', 'hi', 'I found no good Hindi video about tracing. This one explains monitoring in general.')],
    cards: [['Trace and span: what is what?', 'The trace is the whole way of a request. A span is one piece of it.'], ['What is OTLP?', 'The language in which OpenTelemetry sends its data.'], ['Which variable says where the traces go?', '`OTEL_EXPORTER_OTLP_ENDPOINT`'], ['Which header carries the trace to the next service?', '`traceparent`']]
  },
  { id: '10-8', stage: 10, minutes: 55, title: 'How good is good enough? SLI, SLO and error budget',
    goal: 'Set a clear target for the shop, measure it, and get an alarm when the budget burns too fast.',
    why: ['The boss says: "The shop must always work." 100% is impossible, and each extra 9 costs a lot. So how good must it be?', 'Google calls this job **SRE**, Site Reliability Engineering. Its best idea is simple: agree on a number **before** the trouble. Then developers and operators do not have to argue.'],
    terms: [['SRE', 'Site Reliability Engineering: looking after systems with the methods of software work.'], ['SLI', 'Service Level Indicator: what we **measure**, such as the part of good answers.'], ['SLO', 'Service Level Objective: our own **target**, such as 99.5% in 30 days.'], ['SLA', 'Service Level Agreement: a **promise in a contract**. If we break it, we pay.'], ['Error budget', 'What may go wrong: 100% minus the SLO.'], ['Burn rate', 'How fast the budget is used. 1 means: it is exactly gone at the end of the time.'], ['Toil', 'Work by hand that comes again and again and could be automated.']],
    explain: [
      ['Three words, one picture', ['The **SLI** is the thermometer. The **SLO** is the temperature that we want. The **SLA** is the contract with the guest.', 'The SLO must be stricter than the SLA. Then you get a warning before it costs money.', 'Measure what the guest feels: "the menu came, and it came in less than 0.5 seconds".']],
      ['What does 99.5% mean?', ['In 30 days there are 43,200 minutes.', '99% allows 432 minutes, about 7 hours.', '99.5% allows 216 minutes.', '99.9% allows 43 minutes.', '99.99% allows 4 minutes. Nobody wakes up and repairs something in 4 minutes. You need machines for that, and much money.']],
      ['The error budget is for spending', ['Budget left? Then bring new things out, and try something.', 'Budget gone? Then stop new features, and make the shop stable first.', 'This rule is agreed by all **before**. So it is not a fight between "faster" and "safer".']],
      ['Alarm on the burn rate', ['"One error" is no reason for an alarm. "At this speed the budget of 30 days is gone in 2 days" is one.', 'The burn rate is: broken part now, divided by the allowed part. With 10% broken and 0.5% allowed it is 20.', 'The number 14.4 comes from the SRE workbook: so fast, 2% of the monthly budget is gone in one hour.', 'We ask two windows. **1 hour**: it is serious. **5 minutes**: it is still going on.']],
      ['Toil', ['An SRE should spend at most half of the time on toil. The rest is for work that removes toil.', 'Good first question each week: "What did I do by hand twice?"']],
      ['What it costs: read this first', [LOCAL, 'Reliability itself has a price: a second server, a second region, people on duty. Choose the SLO as high as the guests need, not as high as possible.']]
    ],
    analogy: 'The error budget is **pocket money**. You get 216 minutes per month. If you save, you can afford a risky trip. If everything is spent on the 5th, you stay at home until the next month.',
    diagram: { title: 'From the measurement to the decision', type: 'flow', items: [['SLI', '99.8% good answers'], ['SLO', 'We want 99.5%'], ['Budget', '0.5% may fail: 40% of it is used'], ['Decision', 'New features may go out']] },
    commandIntro: 'The whole stack has been running for ten minutes.',
    commands: [
      c('Our SLI: the part of good answers', pq + "'1 - shop:errors:ratio_rate1m'", [['1 - ...', 'All minus the broken part'], ['1', '100% of the answers were good']], '{} => 1 @[1798394314.336]', L('The time is different.')),
      c('A second SLI: fast enough', pq + "'sum(rate(shop_request_seconds_bucket{le=\"0.5\"}[5m])) / sum(rate(shop_request_seconds_count[5m]))'", [['le="0.5"', 'Answers in at most 0.5 seconds. This border must be one of our boxes']], '{} => 1 @[1798394315.337]', L('Your number is different.')),
      c('How many minutes may we be down?', 'for bad in 100 50 10 1; do echo "$bad of 10000 broken: $((43200 * bad / 10000)) minutes"; done', [['43200', 'All minutes of 30 days: 30 x 24 x 60'], ['50 of 10000', 'That is 0.5%, so an SLO of 99.5%'], ['1 of 10000', 'An SLO of 99.99%']], '100 of 10000 broken: 432 minutes\n50 of 10000 broken: 216 minutes\n10 of 10000 broken: 43 minutes\n1 of 10000 broken: 4 minutes'),
      c('Write the SLO as rules', make('monitoring/prometheus/rules/slo.yml', F.S10_SLO), [['ratio_rate5m, ratio_rate1h', 'The same SLI in two windows'], ['0.005', 'The budget: 0.5%'], ['14.4', 'The burn rate that is worth an alarm'], ['and', 'Both windows must be bad']], NONE),
      c('Check, and load', 'docker compose exec prometheus promtool check rules /etc/prometheus/rules/slo.yml\ncurl -X POST http://localhost:9090/-/reload', [['3 rules', 'Two numbers and one alert']], 'Checking /etc/prometheus/rules/slo.yml\n  SUCCESS: 3 rules found'),
      c('A bad change goes live', 'FAIL=30 docker compose up -d api\nsleep 240\n' + pq + "'shop:errors:ratio_rate5m / 0.005'", [['/ 0.005', 'Broken part divided by budget: the burn rate'], ['Far over 14.4', 'The budget burns']], '...\n{} => 48.69339299837315 @[1798394564.373]', L('Your number is different.')),
      c('Does the alarm come?', "curl -s http://localhost:9090/api/v1/alerts | jq -r '.data.alerts[] | .labels.alertname + \" \" + .state'\ndocker compose logs bell --no-log-prefix", [['BudgetBurnsFast', 'The slow, serious alarm'], ['ManyErrors', 'The quick one from lesson 5']], 'ManyErrors firing\nBudgetBurnsFast firing\nFIRING ManyErrors page | 29.96% of the answers are broken.\nFIRING BudgetBurnsFast page | 7.478% broken in the last hour. The budget of 30 days is gone in 2 days.', L('The numbers are different.')),
      c('Go back', 'docker compose up -d api\nsleep 330\n' + pq + "'shop:errors:ratio_rate5m'", [['0', 'The last five minutes were clean'], ['The short window', 'So the alarm also ends quickly']], '...\nshop:errors:ratio_rate5m => 0 @[1798394903.402]', L('Only the last line.')),
      c('How much budget did it cost?', pq + "'sum(increase(shop_requests_total{status=~\"5..\"}[1h])) / (0.005 * sum(increase(shop_requests_total[1h])))'", [['increase(...[1h])', 'All answers in the last hour'], ['0.005 *', 'So many may be broken'], ['1', 'Would mean: the budget of this hour is just used up. We are far above it']], '{} => 12.164817608020924 @[1798394904.403]', L('Your number is different. In a real shop you ask this for 30 days.'))
    ],
    errors: [
      ['The SLO is 100%', 'Then each small error is a broken promise, and nobody may change anything.', 'Choose a number that guests really need, for example 99.5%.'],
      ['The SLI is green, but guests complain', 'You measure the wrong thing, for example only `/health`.', 'Measure real requests, as near to the guest as possible.'],
      ['The burn alarm rings long after the repair', 'Only the long window is asked.', 'Add the short window with `and`.'],
      ['The ratio shows NaN', 'There were no requests at all. 0 divided by 0 has no answer.', 'With little traffic, use longer windows, or a small robot guest.'],
      ['The latency SLI is empty', 'The border, such as `le="0.4"`, does not exist in the histogram.', 'Use one of your buckets, or add this bucket.'],
      ['Nobody cares that the budget is gone', 'There is no agreement what happens then.', 'Write one page: who decides, and what stops.']
    ],
    task: { intro: 'Write the first SLO of ChaiCart.', steps: ['Write one sentence each: SLI, SLO and the window of time.', 'Work out the budget in minutes for 99.5% and 99.9%. Which one can our small team keep?', 'Bring in `slo.yml`, and check it.', 'Start `FAIL=5`. Does the burn alarm come? Work out the burn rate first on paper.', 'Start `FAIL=30`. After how many minutes does it ring?', 'Write a rule for your team: what do we do when the budget is gone?'], files: [['monitoring/prometheus/rules/slo.yml', F.S10_SLO]], check: ['You can explain SLI, SLO and SLA in three sentences.', 'You can say how many minutes 99.9% allows in 30 days.', 'The alarm rings with a big fault, and not with a tiny one.'] },
    fix: { scene: 'SLO: 99.9% good answers in 30 days. Since this morning 1.44% of the answers are broken.', code: 'allowed: 0.1%  = 0.001\nnow:     1.44% = 0.0144', ask: 'How high is the burn rate? Write the number.', accept: [/^\s*14[.,]4\s*x?\s*$/], hint: 'Broken part now, divided by the allowed part.', answer: '14.4', why: '0.0144 / 0.001 = 14.4. At this speed the budget of 30 days is gone after about 2 days.' },
    quiz: [
      q('Which one is a promise in a contract?', ['SLA', 'SLO', 'SLI', 'SRE'], 'The A stands for agreement.'),
      q('The SLO is 99.9% in 30 days. How long may the shop be down?', ['About 43 minutes', 'About 7 hours', 'About 4 minutes', 'Not at all'], '43,200 minutes x 0.001 = 43.'),
      q('The error budget is used up. What does the team do?', ['It stops new features, and makes the shop stable first', 'It deletes the SLO', 'It buys a new dashboard', 'Nothing'], 'This was agreed before.'),
      q('What is toil?', ['Repeated work by hand that could be automated', 'A hard bug', 'A long meeting', 'A kind of server'], 'SRE teams try to keep it under half of their time.')
    ],
    interview: [['Explain SLI, SLO, SLA and error budget.', 'The SLI is the measured value, for example the part of good requests. The SLO is our internal target for it, such as 99.5% in 30 days. The SLA is a contract with consequences. The error budget is 100% minus the SLO, and tells us how much risk we can take.'], ['Why not 100%?', 'Because it is not possible, each step costs much more, and users do not notice it, since their own network fails more often. It would also stop every change.'], ['What is a burn-rate alert?', 'It compares how fast we use the budget with the allowed speed. With a long and a short window I get alarms that are serious and still current.']],
    docs: [doc('Service level objectives (SRE book)', 'https://sre.google/sre-book/service-level-objectives/', sre), doc('Implementing SLOs (workbook)', 'https://sre.google/workbook/implementing-slos/', sre), doc('Alerting on SLOs (workbook)', 'https://sre.google/workbook/alerting-on-slos/', sre), doc('Eliminating toil (SRE book)', 'https://sre.google/sre-book/eliminating-toil/', sre)],
    videos: [vid('NpE9nNmI9g4', 'SLA vs SLO vs SLI: All you need to know', 'Lightstep is now ServiceNow Cloud Observability', 'en'), vid('LkuunG_GBfs', 'Error Budgets Explained: Balancing Reliability and Feature Velocity', 'Harness', 'en'), vid('76i459fP0lo', 'AWS Monitoring Project 2026 in Hindi | Prometheus + Grafana + Node Exporter + Gmail Alerts', 'HR 82 DevOps', 'hi', 'I found no good Hindi video about SLOs. This one repeats monitoring and alerts.')],
    cards: [['SLI, SLO, SLA in one word each?', 'Measured, wanted, promised.'], ['Error budget of an SLO of 99.5%?', '0.5%, that is 216 minutes in 30 days.'], ['How do you work out the burn rate?', 'Broken part now, divided by the allowed part.'], ['What is toil?', 'Repeated work by hand that could be automated.']]
  },
  { id: '10-9', stage: 10, minutes: 60, title: 'When it burns: incidents, on-call and learning',
    goal: 'Handle an incident calmly from the alarm to the repair, and write a review without blame.',
    why: ['It is 22:14. The bell rings. Your heart beats fast. What do you do first?', 'Good teams do not improvise. They have roles, a runbook, and one rule: **first help the guests, then search for the reason**. And afterwards they learn from it, without looking for a guilty person.'],
    terms: [['Incident', 'Something is broken for guests, and it cannot wait.'], ['On-call', 'This week you are the one who reacts to alarms.'], ['Incident lead', 'The person who keeps the overview and decides. This person does not repair.'], ['Severity', 'How bad is it? For example SEV1: shop closed. SEV3: small, can wait.'], ['Mitigation', 'Something that stops the pain now, such as going back to the old version.'], ['Escalation', 'Calling more help.'], ['MTTR', 'Mean time to restore: how long does a repair take on average?'], ['Blameless review', 'A text after the incident (also called **postmortem**): what happened, why, and what do we change? Without blame.'], ['RCA', 'Root cause analysis: looking for the deeper reasons.']],
    explain: [
      ['The first five minutes', ['**1. Say "I have it."** Then nobody does it twice.', '**2. Look:** what do the guests feel? Since when? How many?', '**3. Ask: what changed?** Most incidents come from a change: a new version, a new setting.', '**4. Stop the pain:** go back to the last good state. You do not need to know the reason for that.', '**5. Tell people:** a short message each 15 to 30 minutes, also if there is nothing new.']],
      ['Roles', ['Small incident: one person does everything.', 'Big incident: one **leads**, one **repairs**, one **writes** to guests and boss.', 'You may always call somebody. Waking a colleague is better than a closed shop.']],
      ['Write down everything', ['Open a note at once: time, what I saw, what I did.', 'At night you believe that you will remember. You will not.', 'The timeline is the base of the review.']],
      ['The review without blame', ['Bad: "Ravi made a mistake." Then next time, Ravi will say nothing.', 'Good: "It was possible to bring a setting live without a test." You can repair that.', 'Ask "why" several times. There is rarely only one reason.', 'The result is a short list: **what, who, until when**. Without this list, the review was only a story.']],
      ['On-call must be fair', ['A plan with equal turns, a second person as a backup, and free time or money for bad nights.', 'More than two alarms per shift: something is wrong with the alarms or the system. Repair it.', 'New people first go along with somebody (**shadowing**).']],
      ['What it costs: read this first', [LOCAL, 'This lesson is practice in a simulated shop. In your portfolio, call it "incident exercise", never "I was on call".']]
    ],
    analogy: 'The **fire brigade** first brings people out and puts the fire out. Only later somebody looks for the cable that burned. And the report does not say "the cook is guilty", but "there was no smoke detector in the kitchen".',
    diagram: { title: 'The life of an incident', type: 'flow', items: [['Alarm', 'I have it'], ['Look', 'What, since when, how many?'], ['Mitigate', 'Go back first'], ['Watch', 'Is it really over?'], ['Learn', 'Review and tasks']] },
    commandIntro: 'The full stack runs. The first command is the bad change. Behave as if you did not know it.',
    commands: [
      c('22:10 Somebody changes a setting', 'mkdir -p runbooks reviews\nFAIL=25 docker compose up -d api 2> /dev/null\nsleep 120', [['> /dev/null', 'Nobody told us about the change. That happens']], NONE),
      c('22:12 The bell rings', 'docker compose logs bell --no-log-prefix --tail 1', [['FIRING', 'Now it begins. Say: "I have it"']], 'FIRING ManyErrors page | 25.1% of the answers are broken.', L('The number is different.')),
      c('What do the guests feel?', pq + "'sum by (status) (rate(shop_requests_total[1m]))'", [['200 and 500', 'The shop is not closed. Some guests get an error']], '{status="200"} => 3.381818181818182 @[1798394742.494]\n{status="500"} => 1.1272727272727272 @[1798394742.494]', L('The numbers are different.')),
      c('Which error is it?', "docker compose run --rm logcli --quiet query '{service=\"api\"} | json | level=\"error\" | line_format \"{{.error}}\"' --limit 200 -o raw | sort | uniq -c", [['One text only', 'All errors have the same reason'], ['Not the database', 'The text says something about the kitchen']], '    125 the kitchen is closed', L('The number is different.')),
      c('What changed?', "docker compose ps api\ndocker compose exec api env | grep -E 'FAIL|SLOW'", [['CREATED', 'The API was started just before the alarm. A strong hint'], ['FAIL=25', 'This setting is new']], 'NAME         IMAGE          COMMAND           SERVICE   CREATED         STATUS                   PORTS\nshop-api-1   chaicart:2.1   "python app.py"   api       2 minutes ago   Up 2 minutes (healthy)   127.0.0.1:8080->8000/tcp\nFAIL=25\nSLOW=0', L('The time is different.')),
      c('Go back first', 'docker compose up -d api\nsleep 100\n' + pq + "'shop:errors:ratio_rate1m'", [['up -d api', 'Brings back the setting from our files'], ['0', 'No broken answers in the last minute']], '...\nshop:errors:ratio_rate1m => 0 @[1798394856.521]', L('Only the last line.')),
      c('Wait for the all-clear', 'sleep 60\ndocker compose logs bell --no-log-prefix | grep ManyErrors', [['RESOLVED', 'Only now tell the guests that it is over']], 'FIRING ManyErrors page | 25.1% of the answers are broken.\nRESOLVED ManyErrors page | 5.933% of the answers are broken.', L('The numbers are different.')),
      c('How long did it last?', pq + "'sum(increase(shop_requests_total{status=~\"5..\"}[10m]))'", [['increase', 'So many guests saw an error, about']], '{} => 146.64000000000001 @[1798394918.53]', L('Your number is different.')),
      c('A better runbook', make('runbooks/many-errors.md', F.S10_RUNBOOK), [['Short', 'You read it at night'], ['Commands', 'To copy, not to remember'], ['The last line', 'When do I call help?']], NONE),
      c('The review', make('reviews/2026-12-27-menu.md', F.S10_REVIEW) + "\ngrep -c 'Asha\\|Ravi' reviews/2026-12-27-menu.md", [['Timeline', 'Facts with times'], ['Why it could happen', 'Reasons in the system, not in a person'], ['What we change', 'With a name and a date'], ['2', 'Names stand only in the tasks']], '2')
    ],
    errors: [
      ['Two people repair the same thing, or against each other', 'Nobody said "I have it", and nobody leads.', 'One person leads. Say loudly what you do.'],
      ['One hour of searching, and the guests still see errors', 'You looked for the reason before you stopped the pain.', 'Go back first. The reason is still there tomorrow, in logs and traces.'],
      ['"It is repaired", and ten minutes later it is back', 'You did not watch long enough.', 'Wait for the all-clear, and watch 15 to 30 minutes more.'],
      ['The review has 20 tasks, and none is done', 'Too many, without names and dates.', 'Take two or three that help most. Put them into the normal board.'],
      ['The same incident comes again', 'Only the symptom was repaired.', 'Search for the deeper reason in the review: why was it possible?'],
      ['Nobody wants to be on call', 'Too many alarms, no fair plan.', 'Delete useless alarms, share the turns, and give free time back.']
    ],
    task: { intro: 'Do a full incident exercise, from the alarm to the review.', steps: ['Ask a friend to break something without telling you: `FAIL=25`, `SLOW=1`, or stop the database. Alone? Write three commands on paper slips, and draw one.', 'Write down the time of each step from the alarm on.', 'Mitigate first. Only then look for the reason, with metrics, logs and traces.', 'Write two messages: one for the guests (no technical words), one for the team.', 'Write the review with the template. Read it again: is a person blamed anywhere?', 'Improve your runbook with what you learned. Work out how long it took until the repair.'], files: [['runbooks/many-errors.md', F.S10_RUNBOOK], ['reviews/2026-12-27-menu.md', F.S10_REVIEW]], check: ['The bell shows FIRING and RESOLVED.', 'The review has a timeline, reasons, and tasks with name and date.', 'It says clearly that this was an exercise.'] },
    fix: { scene: 'You read this sentence in a review.', code: 'Cause: Ravi did not test the new setting. Ravi must be more careful in the future.', ask: 'Which sentence is better?', pick: ['A setting could go live without a test. The pipeline will check each setting from 5 January (Asha).', 'Ravi was warned, and this will not happen again.', 'The cause is unknown.', 'Nobody may change settings any more.'], hint: 'What can we change, so that it cannot happen to anybody?', answer: 'Describe the gap in the system, and give a task with a name and a date.', why: '"Be more careful" changes nothing, and people who are blamed hide the next mistake. A check in the pipeline protects everybody.' },
    quiz: [
      q('What comes first in an incident?', ['Stopping the pain for the guests', 'Finding the reason', 'Finding the guilty person', 'Writing the review'], 'Often this means going back to the last good version.'),
      q('What is the best first question?', ['What changed?', 'Who was it?', 'Can we buy a bigger server?', 'Is it Friday?'], 'Most incidents follow a change.'),
      q('What does the incident lead do?', ['Keeps the overview, and decides', 'Repairs everything alone', 'Writes the code', 'Waits for the boss'], 'Who repairs does not see the whole picture.'),
      q('What does a good review need at the end?', ['A few tasks with a name and a date', 'A list of guilty people', 'Twenty ideas', 'A new dashboard'], 'Without tasks nothing changes.')
    ],
    interview: [['An alert wakes you at night. What do you do?', 'I acknowledge it, look at what users feel and since when, and check what changed. If a change is the likely cause, I roll back first. I write down times, inform people, call help if I need it, and watch until it is stable. The next day we write a review.'], ['What is a blameless postmortem?', 'A written review that explains what happened and why the system allowed it, without blaming a person. It ends with a few concrete tasks. So people speak openly, and we fix the real gaps.'], ['Have you ever handled an incident?', 'Say the truth: "Not in a job. In my learning project I practised it: an error alert fired, I found the change with logs and metrics, rolled back, and wrote a review. I can show you the timeline."']],
    docs: [doc('Managing incidents (SRE book)', 'https://sre.google/sre-book/managing-incidents/', sre), doc('Postmortem culture (SRE book)', 'https://sre.google/sre-book/postmortem-culture/', sre), doc('Being on-call (SRE book)', 'https://sre.google/sre-book/being-on-call/', sre), doc('Incident response guide', 'https://docs.pagerduty.com/ops-guides/incident-response-guide', 'PagerDuty')],
    videos: [vid('NUmOZ3nnS7I', 'Incident Management in SRE Explained (Google SRE Book)', 'Tech Tutorials with Piyush', 'en'), vid('9JYVOUKNQ3A', 'How to run a Post-Mortem meeting, step-by-step', 'Bran van der Meer', 'en'), vid('AJADiiSEBZM', 'What Is RCA Root Cause Analysis Explained in Hindi', 'SUPER FAST STUDY & Experiment', 'hi')],
    cards: [['First step in an incident, before you search for the reason?', 'Stop the pain, for example with a rollback.'], ['What does the incident lead not do?', 'Repair. This person keeps the overview.'], ['Blameless review: what do you write in place of a name?', 'Why the system allowed the mistake.'], ['What does each task of a review need?', 'A person and a date.']]
  }
  );
})();
