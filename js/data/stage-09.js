/* Stage 9: Kubernetes.
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only.
   Everything runs in a small cluster inside Docker (k3d). No cloud account is needed.
   DQ.labs (in sim-09.js) prepares the simulator for each lesson. tests.html runs the commands and compares the output. */
(function () {
  const c = (goal, cmd, parts, out, more) => Object.assign({ os: 'all', goal, cmd, parts, out }, more);
  const q = (question, o, w) => ({ q: question, o, w });
  const L = note => ({ sample: true, check: true, note }); // names, addresses and times differ, the rest is tested
  const doc = (title, url, by) => ({ title, url, by });
  const vid = (id, title, teacher, lang) => ({ id, title, teacher, lang });
  const K = 'https://kubernetes.io/docs/', k8s = 'Kubernetes', NONE = '(no message means it worked)';
  /* The Deployment of the API grows from lesson to lesson. o says which parts are in it. */
  const api = o => `apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  labels:
    app: api
spec:
${o.hpa ? '' : '  replicas: 3\n'}  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
${o.safe ? `      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        seccompProfile:
          type: RuntimeDefault
` : ''}      containers:
        - name: api
          image: chaicart:1.0
          ports:
            - name: http
              containerPort: 8000
${o.config ? `          envFrom:
            - configMapRef:
                name: api
` : ''}${o.db ? `          env:
            - name: DB_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: db
                  key: password
            - name: DATABASE_URL
              value: postgresql://shop:$(DB_PASSWORD)@db:5432/shop
` : ''}${o.probes ? `          readinessProbe:
            httpGet:
              path: /health
              port: http
            periodSeconds: 5
          livenessProbe:
            httpGet:
              path: /health
              port: http
            initialDelaySeconds: 10
          resources:
            requests:
              cpu: 100m
              memory: 64Mi
            limits:
              memory: 128Mi
` : ''}${o.safe ? `          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: ["ALL"]
` : ''}`;
  const F = {
    S9_K3D: `apiVersion: k3d.io/v1alpha5
kind: Simple
metadata:
  name: chai
servers: 1
agents: 1
image: rancher/k3s:v1.37.4-k3s1
kubeAPI:
  hostIP: "127.0.0.1"
  hostPort: "6550"
ports:
  - port: 127.0.0.1:8080:80
    nodeFilters:
      - loadbalancer
`,
    S9_POD: `apiVersion: v1
kind: Pod
metadata:
  name: hello
  labels:
    app: hello
spec:
  containers:
    - name: api
      image: chaicart:1.0
      ports:
        - containerPort: 8000
`,
    S9_API1: api({}),
    S9_SVC: `apiVersion: v1
kind: Service
metadata:
  name: api
spec:
  selector:
    app: api
  ports:
    - name: http
      port: 80
      targetPort: http
`,
    S9_CONFIG: `apiVersion: v1
kind: ConfigMap
metadata:
  name: api
data:
  VERSION: "festival-1"
`,
    S9_API2: api({ config: true }),
    S9_API3: api({ config: true, db: true }),
    S9_DB: `apiVersion: v1
kind: Service
metadata:
  name: db
spec:
  clusterIP: None
  selector:
    app: db
  ports:
    - name: postgres
      port: 5432
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: db
spec:
  serviceName: db
  replicas: 1
  selector:
    matchLabels:
      app: db
  template:
    metadata:
      labels:
        app: db
    spec:
      automountServiceAccountToken: false
      # Lesson 9 explains securityContext: the database does not run as root.
      securityContext:
        runAsNonRoot: true
        runAsUser: 70
        fsGroup: 70
        seccompProfile:
          type: RuntimeDefault
      containers:
        - name: postgres
          image: postgres:16-alpine
          securityContext:
            allowPrivilegeEscalation: false
            capabilities:
              drop: ["ALL"]
          ports:
            - name: postgres
              containerPort: 5432
          env:
            - name: POSTGRES_USER
              value: shop
            - name: POSTGRES_DB
              value: shop
            - name: POSTGRES_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: db
                  key: password
            - name: PGDATA
              value: /var/lib/postgresql/data/pgdata
          readinessProbe:
            exec:
              command: ["pg_isready", "-h", "127.0.0.1", "-U", "shop"]
          volumeMounts:
            - name: data
              mountPath: /var/lib/postgresql/data
            - name: init
              mountPath: /docker-entrypoint-initdb.d
      volumes:
        - name: init
          configMap:
            name: db-init
  volumeClaimTemplates:
    - metadata:
        name: data
      spec:
        accessModes: ["ReadWriteOnce"]
        resources:
          requests:
            storage: 1Gi
`,
    S9_BACKUP: `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: backup
spec:
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 1Gi
---
apiVersion: batch/v1
kind: CronJob
metadata:
  name: backup
spec:
  schedule: "30 2 * * *"
  concurrencyPolicy: Forbid
  jobTemplate:
    spec:
      backoffLimit: 2
      template:
        metadata:
          labels:
            app: backup
        spec:
          restartPolicy: Never
          automountServiceAccountToken: false
          securityContext:
            runAsNonRoot: true
            runAsUser: 70
            fsGroup: 70
            seccompProfile:
              type: RuntimeDefault
          containers:
            - name: backup
              image: postgres:16-alpine
              securityContext:
                allowPrivilegeEscalation: false
                capabilities:
                  drop: ["ALL"]
              env:
                - name: PGPASSWORD
                  valueFrom:
                    secretKeyRef:
                      name: db
                      key: password
              command:
                - sh
                - -c
                - pg_dump -h db -U shop shop > /backup/shop-$(date +%F).sql && ls /backup
              volumeMounts:
                - name: backup
                  mountPath: /backup
          volumes:
            - name: backup
              persistentVolumeClaim:
                claimName: backup
`,
    S9_API4: api({ config: true, db: true, probes: true }),
    S9_API5: api({ config: true, db: true, probes: true, hpa: true }),
    S9_HPA: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api
  minReplicas: 2
  maxReplicas: 6
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 60
`,
    S9_INGRESS: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
spec:
  ingressClassName: traefik
  rules:
    - host: shop.localhost
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: api
                port:
                  name: http
`,
    S9_GATEWAY: `# For reading only. Our cluster does not have the Gateway API switched on.
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: shop
spec:
  parentRefs:
    - name: public
  hostnames: ["shop.example.com"]
  rules:
    - matches:
        - path:
            type: PathPrefix
            value: /
      backendRefs:
        - name: api
          port: 80
`,
    S9_API6: api({ config: true, db: true, probes: true, hpa: true, safe: true }),
    S9_RBAC: `apiVersion: v1
kind: ServiceAccount
metadata:
  name: support
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: look
rules:
  - apiGroups: [""]
    resources: ["pods", "pods/log"]
    verbs: ["get", "list"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: support-look
subjects:
  - kind: ServiceAccount
    name: support
    namespace: shop
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: look
`,
    S9_NETPOL: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: db
spec:
  podSelector:
    matchLabels:
      app: db
  policyTypes: ["Ingress"]
  ingress:
    - from:
        - podSelector:
            matchLabels:
              app: api
        - podSelector:
            matchLabels:
              app: backup
      ports:
        - port: 5432
`,
    S9_CHART: `apiVersion: v2
name: chaicart
description: The ChaiCart menu API
type: application
version: 0.1.0
appVersion: "1.0"
`,
    S9_VALUES: `replicas: 2

image:
  name: chaicart
  tag: "1.0"

version: festival-1
database: true

resources:
  requests:
    cpu: 100m
    memory: 64Mi
  limits:
    memory: 128Mi

ingress:
  enabled: true
  host: shop.localhost
`,
    S9_HELPERS: `{{- define "chaicart.labels" -}}
app: {{ .Release.Name }}
{{- end }}
`,
    S9_TDEPLOY: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}
  labels:
    {{- include "chaicart.labels" . | nindent 4 }}
spec:
  replicas: {{ .Values.replicas }}
  selector:
    matchLabels:
      {{- include "chaicart.labels" . | nindent 6 }}
  template:
    metadata:
      labels:
        {{- include "chaicart.labels" . | nindent 8 }}
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        seccompProfile:
          type: RuntimeDefault
      containers:
        - name: api
          image: "{{ .Values.image.name }}:{{ .Values.image.tag }}"
          ports:
            - name: http
              containerPort: 8000
          env:
            - name: VERSION
              value: {{ .Values.version | quote }}
            {{- if .Values.database }}
            - name: DB_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: db
                  key: password
            - name: DATABASE_URL
              value: postgresql://shop:$(DB_PASSWORD)@db:5432/shop
            {{- end }}
          readinessProbe:
            httpGet:
              path: /health
              port: http
            periodSeconds: 5
          resources:
            {{- toYaml .Values.resources | nindent 12 }}
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: ["ALL"]
`,
    S9_TSVC: `apiVersion: v1
kind: Service
metadata:
  name: {{ .Release.Name }}
  labels:
    {{- include "chaicart.labels" . | nindent 4 }}
spec:
  selector:
    {{- include "chaicart.labels" . | nindent 4 }}
  ports:
    - name: http
      port: 80
      targetPort: http
`,
    S9_TING: `{{- if .Values.ingress.enabled }}
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: {{ .Release.Name }}
  labels:
    {{- include "chaicart.labels" . | nindent 4 }}
spec:
  ingressClassName: traefik
  rules:
    - host: {{ required "Please set ingress.host" .Values.ingress.host }}
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: {{ .Release.Name }}
                port:
                  name: http
{{- end }}
`,
    S9_TEST: `replicas: 1
version: test
database: false
ingress:
  host: test.localhost
`,
    S9_APP: `apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: api
  namespace: argocd
  finalizers:
    - resources-finalizer.argocd.argoproj.io
spec:
  project: default
  source:
    repoURL: https://github.com/YOUR-NAME/chaicart.git
    targetRevision: main
    path: k8s/chart
  destination:
    server: https://kubernetes.default.svc
    namespace: shop
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
`
  };
  Object.assign(DQ.stageFiles, F);
  const make = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text + 'EOF';
  const LOCAL = '**Free local way (all of this stage):** k3d puts a small cluster into Docker on your own machine. No account, no card, no bill. You can delete it in five seconds.';

  DQ.lessons.push(
  {
    id: '9-1', stage: 9, minutes: 60, title: 'What Kubernetes is, and your first cluster',
    goal: 'Explain what Kubernetes does, make a small free cluster on your own machine, and look around with `kubectl`.',
    why: ['The festival sale is coming. Ten times more guests will open ChaiCart. One server is not enough, and if it breaks at midnight, nobody sells tea.', 'Priya asks: "Who starts the containers again when a server dies? Who spreads them over five servers?" **Kubernetes** does this work. You tell it what you want, and it keeps things that way.'],
    terms: [['Kubernetes', 'A system that runs containers on many servers, and repairs what breaks. Short form: K8s.'], ['Cluster', 'A group of servers that Kubernetes controls together.'], ['Node', 'One server in the cluster.'], ['Control plane', 'The part that decides. It knows what should run, and where.'], ['kubectl', 'The command that talks to the cluster. Many people say "kube control".'], ['Namespace', 'A department inside the cluster, with its own names.'], ['k3s', 'A small, complete Kubernetes in one program. Good for learning and for small servers.'], ['k3d', 'A tool that starts k3s inside Docker containers.'], ['Context', 'A saved setting: which cluster and which namespace `kubectl` talks to.']],
    explain: [
      ['What it costs: read this first', [LOCAL, '**In the cloud it costs money.** A managed cluster (EKS in AWS, GKE in Google Cloud, AKS in Azure) can have a price per hour for the cluster itself, also when nothing runs in it. Servers, disks, load balancers and traffic cost extra.', 'So do not make a cloud cluster for this course. All 11 lessons work without one.']],
      ['You say what, not how', ['With Docker you give orders: "start this container".', 'With Kubernetes you write a wish: "three copies of the API must run". This is the **desired state**.', 'Kubernetes compares the wish with reality, again and again. If one copy dies, it starts a new one. This is called the **reconcile loop**. It is the most important idea of this stage.']],
      ['The parts of the control plane', ['**API server**: the only door. `kubectl` and all other parts talk to it.', '**etcd**: the memory. A database with all wishes and states. (Small k3s clusters use SQLite in its place.)', '**Scheduler**: chooses a node for each new pod.', '**Controller manager**: runs the loops that compare wish and reality.']],
      ['The parts on each node', ['**kubelet**: the worker. It starts the containers, and reports how they are.', '**Container runtime**: the program that really runs containers, mostly `containerd`. Images that you build with Docker work here too.', '**kube-proxy** or something similar: sends network traffic to the right place.']],
      ['When do you need it?', ['Good reasons: many services, many servers, many teams, load that goes up and down.', 'One small website on one server does **not** need it. Docker Compose from Stage 5 is simpler and cheaper.', 'Saying this in a job interview is a good sign, not a bad one.']],
      ['Is your practice server big enough?', ['The cluster needs about 2 GB of free memory. The server from Stage 1 has 2 GB in total, and that is too small.', 'Open the `Vagrantfile`, write `vb.memory = 4096`, and run `vagrant reload`. Your laptop should then have 8 GB or more.', 'If that is too much for your laptop, use the simulated terminal. All commands of this stage work there.']]
    ],
    analogy: 'Kubernetes is the **manager of a big restaurant**. The owner says: "three cooks must always work". The manager watches. One cook goes home ill, and the manager calls another one at once. The owner never has to phone a cook.',
    diagram: { title: 'From your command to a running container', type: 'flow', items: [['kubectl', 'You send a wish'], ['API server', 'Checks it and saves it'], ['Scheduler', 'Chooses a node'], ['kubelet', 'Starts the container there'], ['Controller', 'Watches, and repairs']] },
    commandIntro: 'You work on your practice server. Docker from Stage 5 is installed there, and the image of the API is ready.',
    commands: [
      c('Download kubectl', 'curl -fsSLO https://dl.k8s.io/release/v1.37.4/bin/linux/amd64/kubectl\ncurl -fsSLO https://dl.k8s.io/release/v1.37.4/bin/linux/amd64/kubectl.sha256', [['v1.37.4', 'A fixed version. `kubectl` may be one version above or below the cluster'], ['.sha256', 'The checksum: a fingerprint of the right file'], ['-O', 'Save under the same name']], '(no message means it worked)', { note: 'This is for normal computers with Intel or AMD. For ARM, write `arm64` in place of `amd64`.' }),
      c('Is the file right?', 'echo "$(cat kubectl.sha256)  kubectl" | sha256sum --check', [['--check', 'Compares the file with the fingerprint'], ['Two spaces', 'The command needs them between fingerprint and name']], 'kubectl: OK'),
      c('Install it', 'sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl\nkubectl version --client', [['install', 'Copies a file, and sets owner and permissions in one step'], ['0755', 'Everybody may run it, only root may change it'], ['--client', 'Only the version of the command. There is no cluster yet']], 'Client Version: v1.37.4\nKustomize Version: v5.8.1'),
      c('Install k3d in the same way', 'curl -fsSL -o k3d https://github.com/k3d-io/k3d/releases/download/v5.9.0/k3d-linux-amd64\necho "06d8f25bc3a971c4eb29e0ff08429b180402db0f4dec838c9eac427e296800a0  k3d" | sha256sum --check\nsudo install -m 0755 k3d /usr/local/bin/k3d', [['-o k3d', 'Save under a short name'], ['The long number', 'The fingerprint from the release page of k3d']], 'k3d: OK'),
      c('Describe the cluster', 'mkdir -p k8s\n' + make('k3d.yaml', F.S9_K3D), [['servers, agents', 'One node with the control plane, one node only for work'], ['image', 'The exact Kubernetes version'], ['127.0.0.1:8080:80', 'Port 8080 of your server leads to port 80 of the cluster. We need it in lesson 8']], '(no message means it worked)'),
      c('Make the cluster', 'k3d cluster create --config k3d.yaml', [['cluster create', 'Starts the containers, and saves the access in `~/.kube/config`']], 'INFO[0000] Using config file k3d.yaml (k3d.io/v1alpha5#simple)\nINFO[0000] Prep: Network\nINFO[0000] Created network \'k3d-chai\'\nINFO[0000] Created image volume k3d-chai-images\nINFO[0001] Starting new tools node...\nINFO[0001] Creating node \'k3d-chai-server-0\'\nINFO[0001] Pulling image \'rancher/k3s:v1.37.4-k3s1\'\nINFO[0001] Creating node \'k3d-chai-agent-0\'\nINFO[0002] Creating LoadBalancer \'k3d-chai-serverlb\'\nINFO[0002] Starting cluster \'chai\'\nINFO[0002] Starting servers...\nINFO[0002] Starting agents...\nINFO[0003] Starting helpers...\nINFO[0003] Cluster \'chai\' created successfully!\nINFO[0003] You can now use it like this:\nkubectl cluster-info', L('The first time takes some minutes, because the image is about 250 MB. The numbers in brackets are seconds.')),
      c('The secret of k3d', 'docker ps --format "table {{.Names}}\\t{{.Image}}"', [['k3d-chai-server-0', 'A whole Kubernetes node inside a container'], ['serverlb', 'Hands the ports of your server to the cluster']], 'NAMES               IMAGE\nk3d-chai-serverlb   ghcr.io/k3d-io/k3d-proxy:5.9.0\nk3d-chai-agent-0    rancher/k3s:v1.37.4-k3s1\nk3d-chai-server-0   rancher/k3s:v1.37.4-k3s1'),
      c('Look at the nodes', 'kubectl get nodes', [['get', 'Shows a list'], ['Ready', 'The node can take work'], ['control-plane', 'Here the decisions are made']], 'NAME                STATUS   ROLES           AGE   VERSION\nk3d-chai-agent-0    Ready    <none>          16s   v1.37.4+k3s1\nk3d-chai-server-0   Ready    control-plane   16s   v1.37.4+k3s1', L('Your ages are different.')),
      c('What runs already?', 'kubectl get pods --all-namespaces', [['--all-namespaces', 'All departments. Short form: `-A`'], ['coredns', 'The phone book of the cluster: names to addresses'], ['traefik', 'The front door for web traffic'], ['metrics-server', 'Measures CPU and memory']], 'NAMESPACE     NAME                                     READY   STATUS    RESTARTS   AGE\nkube-system   coredns-fz6sd5zbs-7chnf                  1/1     Running   0          16s\nkube-system   local-path-provisioner-426hxs2d4-88474   1/1     Running   0          16s\nkube-system   metrics-server-4chspxvql-lhxdg           1/1     Running   0          16s\nkube-system   svclb-traefik-07836fd1-b4psm             2/2     Running   0          16s\nkube-system   svclb-traefik-07836fd1-dpcxj             2/2     Running   0          16s\nkube-system   traefik-8qrkc8rht-55826                  1/1     Running   0          16s', L('The random letters at the end of the names are different on your machine.')),
      c('Make a department for the shop', 'kubectl create namespace shop\nkubectl config set-context --current --namespace=shop', [['namespace', 'Keeps our things apart from the system'], ['set-context', 'From now on, `kubectl` looks into `shop` if you say nothing else']], 'namespace/shop created\nContext "k3d-chai" modified.'),
      c('Where am I?', 'kubectl config get-contexts', [['*', 'The context in use'], ['NAMESPACE', 'The department in use']], 'CURRENT   NAME       CLUSTER    AUTHINFO         NAMESPACE\n*         k3d-chai   k3d-chai   admin@k3d-chai   shop', { note: 'Look here before each dangerous command. Many bad days began with the wrong cluster.' }),
      c('Bring our image into the cluster', 'k3d image import chaicart:1.0 --cluster chai', [['image import', 'The nodes have their own store for images. They do not see the images of your Docker']], 'INFO[0000] Importing image(s) into cluster \'chai\'\nINFO[0000] Starting new tools node...\nINFO[0000] Saving 1 image(s) from runtime...\nINFO[0000] Importing images into nodes...\nINFO[0001] Removing the tarball(s) from image volume...\nINFO[0001] Removing k3d-tools node...\nINFO[0001] Successfully imported image(s)\nINFO[0001] Successfully imported 1 image(s) into 1 cluster(s)', L('The numbers in brackets can differ.'))
    ],
    errors: [
      ['"The connection to the server localhost:8080 was refused"', 'kubectl knows no cluster. The file `~/.kube/config` is missing, or you use `sudo`.', 'Run `k3d kubeconfig merge chai --kubeconfig-merge-default`. Use `kubectl` without `sudo`.'],
      ['"The connection to the server 127.0.0.1:6550 was refused"', 'The cluster is stopped, for example after a restart of the server.', '`k3d cluster start chai`'],
      ['"Failed to connect to the Docker daemon" or "permission denied"', 'Docker does not run, or your user is not in the group `docker`.', '`sudo systemctl start docker`. For the group see Stage 5, lesson 1.'],
      ['"port 8080 is already allocated"', 'Something else uses the port, often an old Compose project.', 'Find it with `ss -tlnp`, and stop it. Or choose another port in `k3d.yaml`.'],
      ['Nodes are NotReady, or everything is very slow', 'Too little memory.', 'Look with `free -h`. Give the practice server 4096 MB.'],
      ['"exec format error" when you start kubectl', 'The file is for another kind of processor.', 'Check with `uname -m`. For `aarch64` you need the file with `arm64`.']
    ],
    task: { intro: 'Get to know your cluster. You will use it in all lessons of this stage.', steps: ['Make the cluster from the file below, and create the namespace `shop`.', 'Run `kubectl cluster-info`, and find the address of the API server.', 'Run `kubectl describe node k3d-chai-agent-0`. How much CPU and memory does it have? What runs on it?', 'Stop the cluster with `k3d cluster stop chai`. Read the error of `kubectl get nodes`. Start it again.', 'Run `kubectl api-resources | head`. Find the short name of `namespaces`.', 'Draw the parts of a cluster on paper, and explain them to a friend in two minutes.'], files: [['k3d.yaml', F.S9_K3D]], check: ['`kubectl get nodes` shows two nodes with `Ready`.', '`kubectl config get-contexts` shows the namespace `shop`.', 'You can say what the API server, the scheduler and the kubelet do.'] },
    fix: { scene: 'Ravi restarted his practice server in the morning. Now Kubernetes does not answer.', code: '$ kubectl get nodes\nThe connection to the server 127.0.0.1:6550 was refused - did you specify the right host or port?\n$ k3d cluster list\nNAME   SERVERS   AGENTS   LOADBALANCER\nchai   0/1       0/1      true', ask: 'Which command helps?', accept: [/^k3d cluster start chai$/], hint: 'The cluster still exists, but 0 of 1 servers run.', answer: 'k3d cluster start chai', why: 'The list shows `0/1`: the containers exist, but they are stopped. A start is enough. With `delete` and `create`, everything inside the cluster would be lost.' },
    quiz: [
      q('What is the desired state?', ['What should run, as you wrote it down', 'What runs at this moment', 'The newest version of Kubernetes', 'A backup of the cluster'], 'Kubernetes compares this wish with reality, and repairs the difference.'),
      q('Which part chooses the node for a new pod?', ['The scheduler', 'The kubelet', 'etcd', 'kubectl'], 'The kubelet then starts the containers on that node.'),
      q('What is k3d?', ['A tool that runs a small cluster inside Docker containers', 'The newest version of Kubernetes', 'A cloud service of Amazon', 'A replacement for kubectl'], 'So you can learn for free, and delete everything in seconds.'),
      q('When is Kubernetes too much?', ['For one small website on one server', 'For fifty services of ten teams', 'For load that changes a lot', 'For a shop on many servers'], 'Docker Compose is easier there. Good engineers choose the smallest tool that does the job.')
    ],
    interview: [['What problem does Kubernetes solve?', 'It runs containers on many servers. I describe the desired state, and controllers keep it: they restart, replace, spread and scale containers. It also gives names, load balancing, settings and storage in one common way.'], ['Explain the parts of a cluster.', 'The control plane has the API server, etcd, the scheduler and the controllers. Each node has a kubelet, a container runtime and network rules. All parts talk through the API server.'], ['Would you use Kubernetes for a small start-up?', 'Only with a reason. One or two services run well on one server or on a simple container service. Kubernetes helps with many services and changing load, but somebody must care for it.']],
    docs: [doc('Overview', K + 'concepts/overview/', k8s), doc('Cluster architecture', K + 'concepts/architecture/', k8s), doc('Install kubectl on Linux', K + 'tasks/tools/install-kubectl-linux/', k8s), doc('k3d', 'https://k3d.io/stable/', 'k3d'), doc('K3s', 'https://docs.k3s.io/', 'K3s'), doc('Amazon EKS pricing', 'https://aws.amazon.com/eks/pricing/', 'Amazon Web Services')],
    videos: [vid('08V9i-ENZSk', 'Kubernetes Tutorial for Beginners (2026) | Learn K8s in 16 Minutes 🚀', 'Cloud Guru', 'en'), vid('s_o8dwzRlu4', 'Kubernetes Crash Course for Absolute Beginners [NEW]', 'TechWorld with Nana', 'en'), vid('FqfoDUhzyDo', 'Kubernetes Explained for DevOps Enginners // Easy Tutorial in 20 minutes (HINDI)', 'TrainWithShubham', 'hi')],
    cards: [['What is the reconcile loop?', 'Compare the wish with reality, repair the difference, and start again.'], ['What does the kubelet do?', 'It runs on each node, starts the containers, and reports their state.'], ['What is a node?', 'One server in the cluster.'], ['How do you see which cluster and namespace you use?', '`kubectl config get-contexts`']]
  },
  {
    id: '9-2', stage: 9, minutes: 60, title: 'Pods, YAML, and how to find a fault',
    goal: 'Write a Kubernetes file, run your first pod, and find out why a pod does not start.',
    why: ['Now the menu API moves into the cluster. Asha writes a file, sends it, and sees `ImagePullBackOff`. What does this mean?', 'You will see such words every day in a DevOps job. There is a fixed order in which you look, and it finds almost every fault. **This is the most useful lesson of the stage.**'],
    terms: [['Pod', 'The smallest thing that Kubernetes runs: one container, or a few that belong closely together. They share one address.'], ['Manifest', 'A YAML file that describes one thing in the cluster.'], ['Label', 'A small tag, such as `app: api`. With labels, things find each other.'], ['Selector', 'A search for labels.'], ['Event', 'A short note of the cluster: what happened to this thing?'], ['CrashLoopBackOff', 'The container starts, ends, and starts again. Kubernetes waits longer each time.'], ['ImagePullBackOff', 'The node cannot get the image.']],
    explain: [
      ['The four parts of each file', ['`apiVersion`: which part of Kubernetes knows this kind of thing.', '`kind`: what it is, for example `Pod`.', '`metadata`: name and labels.', '`spec`: your wish. It is different for each kind. `kubectl explain pod.spec` shows what is possible.']],
      ['One pod, how many containers?', ['Normally **one**. The API and the database are two pods, because you want to restart and scale them alone.', 'A second container in the pod is a helper that cannot live alone, for example one that forwards logs. It is called a **sidecar**.', 'An **init container** runs first, and must finish before the others start.']],
      ['Pods are not pets', ['A pod gets an address, and loses it when it dies. A new pod has another name and another address.', 'If you delete a single pod, it is gone. Nobody starts it again. So in real life you almost never make single pods. Lesson 3 shows the better way.']],
      ['The words in the column STATUS', ['`Pending`: no node has been chosen yet. Often there is too little CPU or memory.', '`ContainerCreating`: the node fetches the image or prepares storage.', '`Running`: at least one container runs. This does **not** say that your program works.', '`Completed`: the program ended without an error.', '`CrashLoopBackOff`, `ImagePullBackOff`, `CreateContainerConfigError`: something is wrong. Read on.']],
      ['The order for finding a fault', ['1. `kubectl get pods`: which word is in STATUS? How many RESTARTS?', '2. `kubectl describe pod NAME`: read the **Events** at the end.', '3. `kubectl logs NAME`: what did the program say? After a crash add `--previous`.', '4. `kubectl exec -it NAME -- sh`: go inside and look, but only when 1 to 3 did not help.', 'Learn this order by heart. In interviews it is one of the most frequent questions.']],
      ['What it costs: read this first', [LOCAL, 'In a cloud cluster you do not pay for a pod itself, but for the servers that it needs.']]
    ],
    analogy: 'A pod is a **lunch box**: the tea and the biscuit in it travel together and arrive at the same table. A label is the **sticker** on the box. The waiter does not look for box number 7281, but for "all boxes with the sticker *menu*".',
    diagram: { title: 'Find the fault in four steps', type: 'flow', items: [['get pods', 'Which status?'], ['describe', 'What do the events say?'], ['logs', 'What did the program say?'], ['exec', 'Go in and look'], ['Repair', 'Change the file, apply again']] },
    commandIntro: 'The cluster `chai` runs, and `kubectl` uses the namespace `shop`.',
    commands: [
      c('Write the file', make('k8s/pod.yaml', F.S9_POD), [['kind: Pod', 'We want one pod'], ['app: hello', 'A label. You choose name and value'], ['containerPort', 'Only information for people and tools. It opens nothing']], '(no message means it worked)'),
      c('Send it to the cluster', 'kubectl apply -f k8s/pod.yaml', [['apply', 'Make it as in the file: new, changed or already right'], ['-f', 'From this file']], 'pod/hello created'),
      c('Step 1: look', 'kubectl get pods -o wide', [['READY 1/1', 'One of one containers is ready'], ['-o wide', 'More columns: address and node']], 'NAME    READY   STATUS    RESTARTS   AGE   IP          NODE                NOMINATED NODE   READINESS GATES\nhello   1/1     Running   0          1s    10.42.0.5   k3d-chai-server-0   <none>           <none>', L('Address and node can be different.')),
      c('Step 2: the whole story', 'kubectl describe pod hello', [['State', 'What the container does now'], ['Events', 'Read them from top to bottom: node chosen, image there, container started']], '...\nConditions:\n  Type              Status\n  PodScheduled      True\n  Initialized       True\n  ContainersReady   True\n  Ready             True\nQoS Class:        BestEffort\nEvents:\n  Type     Reason      Age    From                Message\n  ----     ------      ----   ----                -------\n  Normal   Scheduled   0s     default-scheduler   Successfully assigned shop/hello to k3d-chai-server-0\n  Normal   Pulled      0s     kubelet             Container image "chaicart:1.0" already present on machine\n  Normal   Created     0s     kubelet             Container created\n  Normal   Started     0s     kubelet             Container started', L('We show only the end. Ages are different.')),
      c('Step 3: what did the program say?', 'kubectl logs hello', [['logs', 'All that the program wrote to its output']], 'ChaiCart API 1.0 on port 8000'),
      c('Step 4: go inside', 'kubectl exec hello -- id', [['exec', 'Runs a command in the container'], ['--', 'All behind it belongs to the container, not to kubectl'], ['uid=10001', 'Our image does not run as root. Good']], 'uid=10001(shop) gid=10001(shop) groups=10001(shop)'),
      c('Open it from outside', 'kubectl port-forward pod/hello 9000:8000', [['9000:8000', 'Port 9000 here leads to port 8000 in the pod'], ['Only for tests', 'Real guests come in another way: lessons 4 and 8']], 'Forwarding from 127.0.0.1:9000 -> 8000\nForwarding from [::1]:9000 -> 8000', { note: 'The command stays open. Work on in a second terminal, and stop it with Ctrl+C when you are ready.' }),
      c('In the second terminal', 'curl -s http://localhost:9000/health', [['localhost:9000', 'The door that the first terminal keeps open']], '{"status": "ok", "version": "1.0"}'),
      c('A label finds the pod', 'kubectl get pods -l app=hello --show-labels', [['-l', 'Only with this label'], ['--show-labels', 'One more column']], 'NAME    READY   STATUS    RESTARTS   AGE   LABELS\nhello   1/1     Running   0          1s    app=hello', L('Your age is different.')),
      c('A pod with a wrong image', 'kubectl run typo --image=chaicart:9.9', [['run', 'Makes one pod without a file. Only for quick tests'], ['9.9', 'This version does not exist']], 'pod/typo created'),
      c('Find the reason', 'kubectl get pod typo\nkubectl get events --field-selector involvedObject.name=typo,type=Warning', [['ImagePullBackOff', 'The node could not get the image, and waits before it tries again'], ['--field-selector', 'Only events of this pod, and only warnings']], 'NAME   READY   STATUS             RESTARTS   AGE\ntypo   0/1     ImagePullBackOff   0          2s\nLAST SEEN         TYPE      REASON   OBJECT     MESSAGE\n0s (x4 over 0s)   Warning   Failed   pod/typo   Failed to pull image "chaicart:9.9": failed to pull and unpack image "docker.io/library/chaicart:9.9": failed to resolve reference "docker.io/library/chaicart:9.9": pull access denied, repository does not exist or may require authorization: server message: insufficient_scope: authorization failed\n0s (x4 over 0s)   Warning   Failed   pod/typo   Error: ErrImagePull\n0s (x4 over 0s)   Warning   Failed   pod/typo   Error: ImagePullBackOff', L('The text can be longer on your machine.')),
      c('A pod that crashes', 'kubectl run crash --image=chaicart:1.0 --env=PORT=tea\nkubectl get pod crash', [['PORT=tea', 'The program expects a number']], 'pod/crash created\nNAME    READY   STATUS             RESTARTS     AGE\ncrash   0/1     CrashLoopBackOff   1 (0s ago)   2s', L('At first you can see `Error`, and after some seconds `CrashLoopBackOff`.')),
      c('Ask the crashed container', 'kubectl logs crash --previous', [['--previous', 'The log of the container before. The new one may have said nothing yet']], 'Traceback (most recent call last):\n  File "/app/app.py", line 8, in <module>\n    PORT = int(os.environ.get("PORT", "8000"))\nValueError: invalid literal for int() with base 10: \'tea\'', L('The real message has more lines above.')),
      c('Clean up', 'kubectl delete pod hello typo crash', [['delete', 'Single pods do not come back']], 'pod "hello" deleted from shop namespace\npod "typo" deleted from shop namespace\npod "crash" deleted from shop namespace'),
      c('Nothing left', 'kubectl get pods', [['No resources', 'The namespace is empty']], 'No resources found in shop namespace.')
    ],
    errors: [
      ['ImagePullBackOff or ErrImagePull', 'Name or tag is wrong, the image is private, or you forgot `k3d image import`.', '`kubectl describe pod`, and read the last events.'],
      ['CrashLoopBackOff', 'The program ends right after the start.', '`kubectl logs NAME --previous`. Often a setting is missing or wrong.'],
      ['Pending for a long time', 'No node has enough CPU or memory, or the storage does not exist.', '`kubectl describe pod` shows `FailedScheduling` with the reason.'],
      ['"unknown field \\"spec.container\\""', 'A typing mistake: the name is `containers`.', '`kubectl explain pod.spec` shows the right names.'],
      ['"error converting YAML to JSON: yaml: line 7: ..."', 'Wrong spaces in the YAML file.', 'Use two spaces for each level, never tabs. Look also at the line before.'],
      ['"pods \\"hello\\" not found", but you made it', 'You are in another namespace.', 'Add `-n shop`, or search with `-A`.']
    ],
    task: { intro: 'Train the order get, describe, logs. Break things on purpose.', steps: ['Run the pod from the file below, and open its menu with a port-forward.', 'Change the image to `chaicart:0.0`, and apply again. Write down STATUS and the reason in the events.', 'Repair it. Then add a label `team: tea`, and find the pod with it.', 'Write `container:` in place of `containers:`. What does the API server say?', 'Make a pod that ends at once: `kubectl run done --image=alpine:3.24 --restart=Never -- echo hi`. Which STATUS does it have, and why is this fine?', 'Write your own small card: STATUS on the left, "where do I look first" on the right.'], files: [['k8s/pod.yaml', F.S9_POD]], check: ['You can say the four steps without looking.', 'You know why `Running` does not mean "works".', '`kubectl get pods` is empty at the end.'] },
    fix: { scene: 'Asha wants to start the menu API, but the server says no.', code: 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: menu\nspec:\n  container:\n    - name: api\n      image: chaicart:1.0\n\n$ kubectl apply -f menu.yaml\nError from server (BadRequest): error when creating "menu.yaml": Pod in version "v1" cannot be handled as a Pod: strict decoding error: unknown field "spec.container"', ask: 'Write the wrong line in its right form.', accept: [/^containers:$/], hint: 'A pod can have more than one. So the word is in the plural.', answer: 'containers:', why: 'The field is a list, and its name is `containers`. The message names the exact place: `spec.container`. Read such messages from the end.' },
    quiz: [
      q('A pod shows CrashLoopBackOff. What do you look at first?', ['The log of the container before, with `--previous`', 'The CPU of the node', 'The network of the cluster', 'The version of kubectl'], 'The program starts and ends. It mostly says why.'),
      q('What does `Running` tell you?', ['A container runs, but not that the program works', 'All guests get an answer', 'The image is the newest', 'The tests are green'], 'For "it works" we need a readiness probe. It comes in lesson 7.'),
      q('What happens when you delete a single pod?', ['It is gone, and nobody starts it again', 'Kubernetes starts it again at once', 'It waits in a bin for 30 days', 'The node restarts'], 'Only a controller, such as a Deployment, starts a new one.'),
      q('Where do you find the reason for `Pending`?', ['In the events of `kubectl describe pod`', 'In `kubectl logs`', 'In the Dockerfile', 'In the image'], 'There is no log yet, because no container has started.')
    ],
    interview: [['A pod does not start. What do you do?', 'I look at the status with `kubectl get pods`. Then I read the events with `kubectl describe pod`. If the container started, I read `kubectl logs`, after a crash with `--previous`. Only then I go inside with `exec`.'], ['What is a pod, and why not just a container?', 'A pod is a group of one or more containers that share network and storage, and live on the same node. Mostly it has one container. The pod is the unit that Kubernetes starts, moves and deletes.'], ['What is the difference between ImagePullBackOff and CrashLoopBackOff?', 'With the first, the node cannot get the image: wrong name, wrong tag or no access. With the second, the image is there, but the program ends again and again.']],
    docs: [doc('Pods', K + 'concepts/workloads/pods/', k8s), doc('Labels and selectors', K + 'concepts/overview/working-with-objects/labels/', k8s), doc('Debug pods', K + 'tasks/debug/debug-application/debug-pods/', k8s), doc('Debug running pods', K + 'tasks/debug/debug-application/debug-running-pod/', k8s), doc('kubectl quick reference', K + 'reference/kubectl/quick-reference/', k8s)],
    videos: [vid('WSCB-f4uyGk', 'Stop Guessing Pod Errors: Debug Kubernetes in 4 Steps', 'K4 Coding Academy', 'en'), vid('Krpb44XR0bk', 'Kubernetes Components explained! Pods, Services, Secrets, ConfigMap | Kubernetes Tutorial 14', 'TechWorld with Nana', 'en'), vid('5NXmbV50IxE', 'Kubernetes Course in Hindi (13 Hours) | Full Hands-On Experience', 'Kubesimplify Hindi', 'hi')],
    cards: [['The four steps for finding a fault?', 'get, describe, logs, exec.'], ['What is a pod?', 'The smallest thing that Kubernetes runs: one or a few containers with one address.'], ['How do you read the log of a crashed container?', '`kubectl logs NAME --previous`'], ['What does ImagePullBackOff mean?', 'The node cannot get the image: wrong name, wrong tag, or no access.']]
  },
  {
    id: '9-3', stage: 9, minutes: 60, title: 'Deployments: copies, updates and the way back',
    goal: 'Run three copies of the API, see how Kubernetes repairs them, bring a new version without a break, and go back.',
    why: ['A single pod is a single risk. For the festival we want three copies, and a new version **while guests are shopping**.', 'In Stage 6 you wrote a script for this. In Kubernetes it is built in, and it is called a **Deployment**.'],
    terms: [['Deployment', 'Keeps a number of equal pods running, and changes them step by step to a new version.'], ['ReplicaSet', 'The helper of a Deployment. It counts the pods of one version.'], ['Replica', 'One of several equal copies.'], ['Rolling update', 'New pods come and old pods go, a few at a time.'], ['Rollback', 'The way back to the version before.'], ['Revision', 'One saved version of a Deployment.']],
    explain: [
      ['Who controls whom?', ['You write a **Deployment**. It makes a **ReplicaSet**. The ReplicaSet makes the **pods**.', 'A new version means a new ReplicaSet. The old one stays with 0 pods. This is why the way back is so quick.', 'You only change the Deployment. Never change the pods or the ReplicaSet by hand.']],
      ['Three places with the same label', ['`metadata.labels` is the label of the Deployment itself.', '`spec.template.metadata.labels` is the label that each pod gets.', '`spec.selector.matchLabels` is the search: "these pods are mine". It must fit the label of the template, and you **cannot change it later**.']],
      ['How a rolling update works', ['`maxSurge: 25%`: so many pods more than wished may run for a short time.', '`maxUnavailable: 25%`: so many may be missing.', 'With 3 pods this means: one new pod starts first. When it is ready, one old pod goes. Then the next.', 'If the new pod never gets ready, the update **stops**. The old pods go on working. This saves you at night.']],
      ['Without a break? Only with your help', ['Kubernetes must know when a pod is really ready. Without a readiness probe (lesson 7), "started" counts as "ready".', 'For some seconds, old and new versions run **at the same time**. Changes of the database must fit both. You know this rule from Stage 6.', '`strategy: Recreate` stops all old pods first. This makes a break, but some programs need it.']],
      ['Files or commands?', ['`kubectl scale` and `kubectl set image` are quick, and good for learning and for emergencies.', 'In a team, change the **file** in Git and run `kubectl apply`. Otherwise the file says 3 and the cluster has 5, and nobody knows why.', '`kubectl diff -f FILE` shows what would change, before you do it.']],
      ['What it costs: read this first', [LOCAL, 'In the cloud, more copies need more servers, and more servers cost more money. During a rolling update you need a little extra room.']]
    ],
    analogy: 'A Deployment is a **shift plan**: "three waiters in the blue uniform". When the uniform changes to red, one waiter in red comes, then one in blue goes home, until all are red. The guests never wait. If the red uniform does not fit, the change stops, and the blue ones stay.',
    diagram: { title: 'A rolling update with three pods', type: 'flow', items: [['3 old', 'All guests see version 1.0'], ['+1 new', 'It starts, and must be ready'], ['-1 old', 'Only now one old pod goes'], ['Again', 'Until all are new'], ['3 new', 'The old ReplicaSet stays with 0 pods']] },
    commandIntro: 'The cluster runs. The image `chaicart:1.0` is in it.',
    commands: [
      c('Write the Deployment', make('k8s/api.yaml', F.S9_API1), [['replicas: 3', 'Three equal pods'], ['matchLabels', 'These pods are mine'], ['template', 'The plan for each pod. It looks like the pod file of lesson 2']], '(no message means it worked)'),
      c('Send it, and wait', 'kubectl apply -f k8s/api.yaml\nkubectl rollout status deployment/api', [['rollout status', 'Waits until all is ready. In a pipeline it ends with an error if it is not']], '...\ndeployment.apps/api created\ndeployment "api" successfully rolled out', L('You can see some lines "Waiting for deployment" before.')),
      c('The family', 'kubectl get deployment,replicaset,pods', [['deployment.apps/api', 'The boss'], ['replicaset.apps/api-...', 'Its name has a number that is made from the template'], ['pod/api-...-...', 'Each pod has the name of its ReplicaSet and five more letters']], 'NAME                  READY   UP-TO-DATE   AVAILABLE   AGE\ndeployment.apps/api   3/3     3            3           1s\n\nNAME                            DESIRED   CURRENT   READY   AGE\nreplicaset.apps/api-hdq4lv6ng   3         3         3       0s\n\nNAME                      READY   STATUS    RESTARTS   AGE\npod/api-hdq4lv6ng-9hjq7   1/1     Running   0          0s\npod/api-hdq4lv6ng-btghd   1/1     Running   0          0s\npod/api-hdq4lv6ng-pnm62   1/1     Running   0          0s', L('The letters in the names are different.')),
      c('Now kill a pod', 'kubectl delete $(kubectl get pods -o name | head -n 1)\nkubectl get pods', [['-o name', 'Only names'], ['head -n 1', 'The first one'], ['AGE', 'One pod is very young: Kubernetes has replaced the dead one']], 'pod "api-hdq4lv6ng-9hjq7" deleted from shop namespace\nNAME                  READY   STATUS    RESTARTS   AGE\napi-hdq4lv6ng-btghd   1/1     Running   0          1s\napi-hdq4lv6ng-pnm62   1/1     Running   0          1s\napi-hdq4lv6ng-tx76z   1/1     Running   0          0s', L('Names and ages are different.')),
      c('More copies for the festival', 'kubectl scale deployment/api --replicas=5\nkubectl get deployment api', [['scale', 'Changes only the number']], 'deployment.apps/api scaled\nNAME   READY   UP-TO-DATE   AVAILABLE   AGE\napi    5/5     5            5           3s', L('Your age is different.')),
      c('What does the file say?', 'kubectl diff -f k8s/api.yaml', [['-', 'So it is in the cluster'], ['+', 'So it is in the file. `apply` would bring back 3']], 'diff -u -N /tmp/LIVE/apps.v1.Deployment.shop.api /tmp/MERGED/apps.v1.Deployment.shop.api\n   name: api\n   namespace: shop\n spec:\n-  replicas: 5\n+  replicas: 3\n   selector:\n     matchLabels:\n       app: api', Object.assign(L('`kubectl diff` ends with code 1 when there is a difference. This is not a fault.'), { fails: true })),
      c('Build version 2.0', 'sed -i \'s/"lemon", 15/"lemon", 18/\' app.py\nsed -i \'s/"VERSION", "1.0"/"VERSION", "2.0"/\' app.py\ndocker build -q -t chaicart:2.0 .\nk3d image import chaicart:2.0 --cluster chai | tail -n 1', [['sed', 'A new price, and a new version number'], ['import', 'The nodes must know the new image']], 'sha256:cd88e03620f2d2aeb76bbf5f227d6f392d3e952dff2015ed3aa3d7dcb92d48b0\nINFO[0001] Successfully imported 1 image(s) into 1 cluster(s)', L('The long number is different.')),
      c('Bring it in with the file', 'sed -i "s/chaicart:1.0/chaicart:2.0/" k8s/api.yaml\nkubectl apply -f k8s/api.yaml\nkubectl annotate deployment/api kubernetes.io/change-cause="lemon tea costs 18"\nkubectl rollout status deployment/api', [['apply', 'The file wins: version 2.0, and 3 copies again'], ['change-cause', 'A note for the history. People will thank you']], 'deployment.apps/api configured\ndeployment.apps/api annotated\nWaiting for deployment "api" rollout to finish: 0 out of 3 new replicas have been updated...\nWaiting for deployment "api" rollout to finish: 1 out of 3 new replicas have been updated...\nWaiting for deployment "api" rollout to finish: 2 out of 3 new replicas have been updated...\ndeployment "api" successfully rolled out', L('You see one or more lines "Waiting".')),
      c('Does the new version run?', 'kubectl logs deployment/api --tail=1', [['deployment/api', 'kubectl takes one of its pods'], ['2.0', 'The program says its version at the start']], 'Found 3 pods, using pod/api-l5xhc4mqs-c5z7r\nChaiCart API 2.0 on port 8000', L('You can see a line `Found 3 pods` before.')),
      c('Now a bad version', 'kubectl set image deployment/api api=chaicart:3.0\nkubectl rollout status deployment/api --timeout=30s', [['api=', 'The name of the container in the pod'], ['--timeout', 'Do not wait for ever']], 'deployment.apps/api image updated\nWaiting for deployment "api" rollout to finish: 1 out of 3 new replicas have been updated...\nerror: timed out waiting for the condition', Object.assign(L('The image does not exist, so the update stops.'), { fails: true })),
      c('Do the guests feel it?', 'kubectl get pods', [['ImagePullBackOff', 'Only the new pod is ill'], ['Running', 'The three old ones go on working']], 'NAME                  READY   STATUS             RESTARTS   AGE\napi-krjfxbg8l-rz5x6   0/1     ImagePullBackOff   0          30s\napi-l5xhc4mqs-c5z7r   1/1     Running            0          32s\napi-l5xhc4mqs-kzb5l   1/1     Running            0          32s\napi-l5xhc4mqs-qxzdw   1/1     Running            0          32s', L('Names and ages are different.')),
      c('The way back', 'kubectl rollout undo deployment/api\nkubectl rollout status deployment/api', [['undo', 'Back to the revision before']], '...\ndeployment "api" successfully rolled out', L('You can see some lines "Waiting" before.')),
      c('The history', 'kubectl rollout history deployment/api', [['REVISION', 'The old revision gets a new number when you go back to it']], 'deployment.apps/api\nREVISION  CHANGE-CAUSE\n1         <none>\n3         lemon tea costs 18\n4         lemon tea costs 18', { note: 'Also put the right version into the file, so that file and cluster agree.' })
    ],
    errors: [
      ['"`selector` does not match template `labels`"', 'The two labels are different.', 'Write the same label in `matchLabels` and in the template.'],
      ['"spec.selector: ... field is immutable"', 'You changed the selector of a Deployment that exists.', 'Delete the Deployment, and make it new. Plan this, because the pods stop.'],
      ['The update hangs', 'The new pods do not get ready.', '`kubectl get pods`, then `describe` and `logs` of a **new** pod. Go back with `kubectl rollout undo`.'],
      ['The new image does not appear', 'You used the same tag again, for example `latest`. For Kubernetes nothing changed.', 'Give each version its own tag.'],
      ['The number of copies jumps back', 'Somebody used `scale`, and later somebody else used `apply` with the old file.', 'Change the number in the file. Or let the autoscaler decide (lesson 7).'],
      ['You delete a pod, and it comes back', 'This is the job of the ReplicaSet.', 'To stop it, delete the Deployment, or scale it to 0.']
    ],
    task: { intro: 'Change versions like a professional, also when the new version is bad.', steps: ['Make the Deployment, and wait with `kubectl rollout status`.', 'Open a second terminal with `kubectl get pods --watch`. In the first one, delete two pods. What do you see?', 'Bring version 2.0, and write a `change-cause`.', 'Set an image that does not exist. How many old pods go on working, and why?', 'Go back. Then look at the ReplicaSets with `kubectl get rs`, and explain each line.', 'Write in your notes: what must be true for an update without a break?'], files: [['k8s/api.yaml', F.S9_API1]], check: ['Three pods are `Running` at the end.', '`kubectl diff -f k8s/api.yaml` shows nothing.', 'You can explain Deployment, ReplicaSet and pod in one sentence.'] },
    fix: { scene: 'Karan writes a new Deployment for the kitchen screen. The API server refuses it.', code: 'spec:\n  selector:\n    matchLabels:\n      app: kitchen\n  template:\n    metadata:\n      labels:\n        app: kichen\n\nThe Deployment "kitchen" is invalid: spec.template.metadata.labels: Invalid value: {"app":"kichen"}: `selector` does not match template `labels`', ask: 'Write the wrong line in its right form.', accept: [/^app:\s*["']?kitchen["']?$/], hint: 'Compare the two labels letter by letter.', answer: 'app: kitchen', why: 'The Deployment searches for `app: kitchen`, but its pods would have another label. It would never find its own pods. So Kubernetes stops you early.' },
    quiz: [
      q('Which thing do you change for a new version?', ['The Deployment', 'The pods', 'The ReplicaSet', 'The node'], 'It makes a new ReplicaSet, and that makes the pods.'),
      q('The new pod never gets ready. What happens?', ['The update stops, and old pods go on working', 'All old pods are deleted', 'The cluster restarts', 'Kubernetes deletes the Deployment'], 'So a bad version does not take the shop down, if Kubernetes can see that it is bad.'),
      q('Why is `rollout undo` so quick?', ['The old ReplicaSet is still there, with 0 pods', 'It builds the old image again', 'It restarts the nodes', 'It loads a backup from Git'], 'It only needs to be scaled up again.'),
      q('You used `kubectl scale` to 5. The file says 3. What does the next `kubectl apply` do?', ['It sets 3 again', 'It keeps 5', 'It asks you', 'It makes 8'], 'The file is the wish. So change the file, not only the cluster.')
    ],
    interview: [['How does a rolling update work?', 'The Deployment makes a new ReplicaSet and scales it up step by step, while the old one goes down. `maxSurge` and `maxUnavailable` set the pace. New pods must be ready first, so readiness probes are important.'], ['How do you roll back?', '`kubectl rollout undo`, or with GitOps a revert in Git. I check with `kubectl rollout status`, and look for the reason after the shop works again.'], ['What is the difference between a Deployment and a ReplicaSet?', 'A ReplicaSet keeps a number of equal pods. A Deployment manages ReplicaSets, so it can change versions and go back. In practice I write only Deployments.']],
    docs: [doc('Deployments', K + 'concepts/workloads/controllers/deployment/', k8s), doc('Labels and selectors', K + 'concepts/overview/working-with-objects/labels/', k8s), doc('Exposing services and importing images in k3d', 'https://k3d.io/stable/usage/importing_images/', 'k3d')],
    videos: [vid('DsHHcA0kAAM', 'How to Do Kubernetes Rolling Updates & Rollbacks (Hands-On)', 'Cloud With VarJosh', 'en'), vid('X48VuDVv0do', 'Kubernetes Tutorial for Beginners [FULL COURSE in 4 Hours]', 'TechWorld with Nana', 'en'), vid('Z_aErOrG_7I', 'Kubernetes Full Course for Beginners 2026 ☸️ K8s Tutorial in Hindi | Helm Chart 🎯31 LPA', 'PathNex - Shaping Careers', 'hi')],
    cards: [['Who makes the pods of a Deployment?', 'Its ReplicaSet.'], ['What does `maxSurge` mean?', 'How many pods more than wished may run during an update.'], ['How do you go back to the version before?', '`kubectl rollout undo deployment/NAME`'], ['Which field of a Deployment can you never change?', '`spec.selector`']]
  },
  {
    id: '9-4', stage: 9, minutes: 50, title: 'Services: one name for many pods',
    goal: 'Give the API one fixed name and address, reach it from other pods, and find out why a Service does not answer.',
    why: ['Three pods run, each with its own address. After each update the addresses are new. How should the web page find the API?', 'A **Service** gives one name that never changes: `http://api`. Behind it, pods may come and go.'],
    terms: [['Service', 'A fixed name and address for a group of pods. It spreads the requests over them.'], ['ClusterIP', 'The normal kind of Service. It works only inside the cluster.'], ['NodePort', 'Opens a high port (30000 to 32767) on each node.'], ['LoadBalancer', 'Asks the cloud for a real load balancer with a public address.'], ['Endpoint', 'The address of one pod that is ready behind a Service.'], ['CoreDNS', 'The phone book of the cluster. It knows the names of all Services.'], ['Headless Service', 'A Service without its own address. The name leads directly to the pods.']],
    explain: [
      ['How a Service finds its pods', ['It has a **selector**, for example `app: api`. All ready pods with this label belong to it.', 'It does not know the Deployment at all. Only labels count.', 'If the label is wrong, the Service is there, but **nobody is behind it**. This is the most frequent fault.']],
      ['port and targetPort', ['`port` is the door of the Service: `http://api:80`.', '`targetPort` is the door of the container. In our file it is `http`, the **name** of the port in the pod.', 'A name is better than a number: if the container changes its port, the Service still fits.']],
      ['The full name', ['In the same namespace, `api` is enough.', 'From another namespace: `api.shop`.', 'The complete name is `api.shop.svc.cluster.local`.']],
      ['The kinds of Service', ['**ClusterIP**: only inside. For almost everything.', '**NodePort**: a high port on each node. For tests, or behind your own load balancer.', '**LoadBalancer**: a public address from the cloud. One for each Service, and each one costs money.', 'For web pages, use one front door for all Services. This is the Ingress of lesson 8.']],
      ['Which pod gets the request?', ['Any ready one, more or less by chance. So a pod must not keep important things only in its own memory. The basket of a guest belongs in a database or in Redis.', 'A pod that is not ready gets no requests.']],
      ['What it costs: read this first', [LOCAL, '**In the cloud, each Service of the type `LoadBalancer` starts a real load balancer. It costs money for each hour, also without guests.** After a test, delete the Service, and check in the console of the cloud that the load balancer is gone.']]
    ],
    analogy: 'A Service is the **phone number of a pizza shop**. You always call the same number. Which worker picks up, and whether a new one started today, does not matter to you.',
    diagram: { title: 'One name, three pods', type: 'layers', items: [['A pod asks http://api', 'It knows only the name'], ['CoreDNS', 'api is 10.43.x.x'], ['Service api, port 80', 'Search: pods with app=api that are ready'], ['Pod 1, Pod 2, Pod 3', 'Port 8000 in the container']] },
    commandIntro: 'The Deployment `api` runs with three pods.',
    commands: [
      c('The addresses of the pods', 'kubectl get pods -o wide', [['IP', 'Each pod has its own. They change with each new pod']], 'NAME                  READY   STATUS    RESTARTS   AGE   IP          NODE                NOMINATED NODE   READINESS GATES\napi-hdq4lv6ng-9hjq7   1/1     Running   0          0s    10.42.0.5   k3d-chai-server-0   <none>           <none>\napi-hdq4lv6ng-btghd   1/1     Running   0          0s    10.42.1.5   k3d-chai-agent-0    <none>           <none>\napi-hdq4lv6ng-pnm62   1/1     Running   0          0s    10.42.0.6   k3d-chai-server-0   <none>           <none>', L('Your names and addresses are different.')),
      c('Write the Service', make('k8s/service.yaml', F.S9_SVC), [['selector', 'All pods with `app: api`'], ['port: 80', 'The door of the Service'], ['targetPort: http', 'The port with the name `http` in the pod']], '(no message means it worked)'),
      c('Send it', 'kubectl apply -f k8s/service.yaml\nkubectl get service api', [['CLUSTER-IP', 'The fixed address inside the cluster'], ['EXTERNAL-IP <none>', 'Nobody outside can reach it']], 'service/api created\nNAME   TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)   AGE\napi    ClusterIP   10.43.100.41   <none>        80/TCP    1s', L('Your address is different.')),
      c('Who is behind it?', 'kubectl get endpointslices -l kubernetes.io/service-name=api', [['ENDPOINTS', 'The three addresses of the pods. **Empty here means: the label is wrong or no pod is ready**']], 'NAME        ADDRESSTYPE   PORTS   ENDPOINTS                       AGE\napi-jv8m9   IPv4          8000    10.42.0.5,10.42.0.6,10.42.1.5   1s', L('Compare the addresses with the list of the pods.')),
      c('Ask it from another pod', 'kubectl run try --rm -it --image=alpine:3.24 --restart=Never -- wget -qO- http://api/menu', [['--rm -it', 'Show me the answer, and delete the pod afterwards'], ['--restart=Never', 'Run only once'], ['http://api', 'Only the name. DNS does the rest']], '{"source": "list", "items": [{"name": "masala", "price": 25}, {"name": "ginger", "price": 20}, {"name": "lemon", "price": 15}, {"name": "green", "price": 30}]}\npod "try" deleted from shop namespace'),
      c('The phone book', 'kubectl run try --rm -it --image=alpine:3.24 --restart=Never -- nslookup api.shop.svc.cluster.local', [['10.43.0.10', 'The address of CoreDNS'], ['api.shop.svc...', 'Name, namespace, and the end of all names in the cluster']], 'Server:\t\t10.43.0.10\nAddress:\t10.43.0.10:53\n\nName:\tapi.shop.svc.cluster.local\nAddress: 10.43.100.41\npod "try" deleted from shop namespace', L('Your address is different.')),
      c('Open it on your server', 'kubectl port-forward service/api 9000:80', [['9000:80', 'Port 9000 here leads to port 80 of the Service'], ['Second terminal', 'The command stays open. Work on in another one']], 'Forwarding from 127.0.0.1:9000 -> 8000\nForwarding from [::1]:9000 -> 8000', { note: 'Stop it with Ctrl+C when you are ready.' }),
      c('In the second terminal', 'curl -s http://localhost:9000/health', [['curl', 'Your server asks, and a pod in the cluster answers']], '{"status": "ok", "version": "1.0"}'),
      c('Now a mistake on purpose', 'kubectl patch service api -p \'{"spec":{"selector":{"app":"apy"}}}\'\nkubectl run try --rm -it --image=alpine:3.24 --restart=Never -- wget -qO- -T 3 http://api/menu', [['patch', 'Changes one small part'], ['apy', 'No pod has this label'], ['refused', 'The name works, but nobody is behind it']], 'service/api patched\nwget: can\'t connect to remote host: Connection refused\npod "try" deleted from shop namespace\npod shop/try terminated (Error)', Object.assign(L('The exact words can differ.'), { fails: true })),
      c('Find it', 'kubectl describe service api | grep -E "Selector|Endpoints"\nkubectl get pods --show-labels', [['Endpoints', 'Empty!'], ['app=api', 'The pods have another label than the Service searches']], 'Selector:                 app=apy\nEndpoints:                \nNAME                  READY   STATUS    RESTARTS   AGE   LABELS\napi-hdq4lv6ng-9hjq7   1/1     Running   0          8s    app=api,pod-template-hash=hdq4lv6ng\napi-hdq4lv6ng-btghd   1/1     Running   0          8s    app=api,pod-template-hash=hdq4lv6ng\napi-hdq4lv6ng-pnm62   1/1     Running   0          8s    app=api,pod-template-hash=hdq4lv6ng', L('Names and ages are different.')),
      c('Repair it with the file', 'kubectl apply -f k8s/service.yaml\nkubectl get endpointslices -l kubernetes.io/service-name=api', [['configured', 'The file brought back the right label']], 'service/api configured\nNAME        ADDRESSTYPE   PORTS   ENDPOINTS                       AGE\napi-jv8m9   IPv4          8000    10.42.0.5,10.42.0.6,10.42.1.5   9s', L('Your addresses are different.'))
    ],
    errors: [
      ['"Connection refused" with the name of a Service', 'No pod is behind it, or `targetPort` is wrong.', '`kubectl describe service NAME`. Is `Endpoints` empty? Then compare the labels.'],
      ['"bad address \'api\'" or "Name or service not known"', 'The Service has another name, or it is in another namespace.', '`kubectl get services -A`. Use `NAME.NAMESPACE`.'],
      ['EXTERNAL-IP stays `<pending>`', 'The cluster has nobody who can make a load balancer.', 'Use an Ingress or `port-forward`. In our k3d, port 80 is already taken by Traefik.'],
      ['"unable to listen on port 9000: address already in use"', 'An old port-forward still runs.', 'End it, or take another port on the left side.'],
      ['"Service api does not have a service port 8000"', 'For a Service you need its own port, not the port of the container.', 'Write `9000:80`.'],
      ['It works sometimes', 'One of the pods is ill, but has no readiness probe.', 'Look at the logs of all pods: `kubectl logs -l app=api --prefix`. See lesson 7.']
    ],
    task: { intro: 'Connect pods by name, and practise the most frequent fault.', steps: ['Make the Service, and check that three endpoints are there.', 'Scale the Deployment to 5. How many endpoints does the Service have now?', 'Make a second namespace `other`. Ask the API from there, first with `api`, then with `api.shop`. What is different?', 'Change `targetPort` to `9999`. What do you see in the endpoints, and what does `wget` say?', 'Send ten requests from a test pod, and look with `kubectl logs -l app=api --prefix` who answered.', 'Delete the namespace `other`, and bring everything back with `kubectl apply -f k8s/api.yaml -f k8s/service.yaml`.'], files: [['k8s/service.yaml', F.S9_SVC]], check: ['`kubectl describe service api` shows three endpoints.', 'A test pod can read `http://api/menu`.', 'You can explain `port` and `targetPort`.'] },
    fix: { scene: 'The new Service of the kitchen does not answer. The pods run well.', code: '$ kubectl describe service kitchen\nSelector:    app=kitchen,tier=front\nPort:        80/TCP\nTargetPort:  8000/TCP\nEndpoints:\n$ kubectl get pods --show-labels\nNAME            READY   STATUS    LABELS\nkitchen-7d9-x   1/1     Running   app=kitchen,tier=back', ask: 'What is wrong?', pick: ['The Service searches for `tier=front`, but the pod has `tier=back`', 'The port 80 is not allowed', 'The pod is not ready', 'The Service needs the type LoadBalancer'], hint: 'All labels of the selector must fit, not only one of them.', answer: 'Write `tier: back` into the selector of the Service, or remove the line with `tier`.', why: 'A pod belongs to the Service only if **all** labels of the selector fit. Empty `Endpoints` is the clear sign for this.' },
    quiz: [
      q('How does a Service know its pods?', ['By labels', 'By the name of the Deployment', 'By their addresses in the file', 'By the image'], 'The selector is a search for labels. Only ready pods count.'),
      q('`Endpoints` is empty. What does this mean?', ['No ready pod has the right labels', 'The cluster is full', 'The internet is down', 'The Service is new and needs a day'], 'Compare the selector with `kubectl get pods --show-labels`.'),
      q('How do you reach the Service `api` in the namespace `shop` from another namespace?', ['With `api.shop`', 'With `shop/api`', 'With `api` alone', 'Not at all'], 'The short name works only in the same namespace.'),
      q('Which kind of Service can cost money in the cloud by itself?', ['LoadBalancer', 'ClusterIP', 'Headless', 'None of them'], 'It starts a real load balancer, with a price for each hour.')
    ],
    interview: [['What is a Service, and why do you need it?', 'Pods come and go, and their addresses change. A Service gives a fixed name and address, and spreads requests over all ready pods with the right labels.'], ['What are the types of Service?', 'ClusterIP for inside, NodePort for a port on each node, LoadBalancer for a public address from the cloud. For web traffic I use one Ingress or Gateway in front of ClusterIP Services.'], ['A Service does not answer. How do you find the reason?', 'I check the endpoints. If they are empty, I compare selector and labels, and look whether the pods are ready. If they are there, I check `targetPort`, ask a pod directly, and look for network policies.']],
    docs: [doc('Service', K + 'concepts/services-networking/service/', k8s), doc('DNS for Services and Pods', K + 'concepts/services-networking/dns-pod-service/', k8s), doc('Networking services in K3s', 'https://docs.k3s.io/networking/networking-services', 'K3s')],
    videos: [vid('T4Z7visMM4E', 'Kubernetes Services explained | ClusterIP vs NodePort vs LoadBalancer vs Headless Service', 'TechWorld with Nana', 'en'), vid('LepslIb2me0', 'Kubernetes Networking: NodePort, LoadBalancer, Ingress, or Gateway API?', 'Anton Putra', 'en'), vid('ejFV3gnthcs', 'What is Cluster IP and NodePort Services in Kubernetes FULL DEMO in hindi | Kubernetes Tutorials', 'Cloud Tech Burner', 'hi')],
    cards: [['What does a Service give you?', 'One fixed name and address for a group of pods.'], ['A Service does not answer. First look?', 'At its endpoints. Empty means: wrong labels, or no ready pod.'], ['`port` or `targetPort`: which one is the container?', '`targetPort`. `port` is the door of the Service.'], ['Full name of the Service `api` in `shop`?', '`api.shop.svc.cluster.local`']]
  },
  {
    id: '9-5', stage: 9, minutes: 50, title: 'ConfigMaps and Secrets',
    goal: 'Take settings and passwords out of the image, give them to pods, and know what a Secret does not protect.',
    why: ['The same image must run in the test and in the real shop, with other settings. And the password of the database must never be inside an image or in Git.', 'Kubernetes has two boxes for this: a **ConfigMap** for open settings, and a **Secret** for the rest.'],
    terms: [['ConfigMap', 'A small box with settings: names and values, or whole files.'], ['Secret', 'The same box for passwords and keys. Fewer people may open it.'], ['Base64', 'Another way to write the same text. Everybody can turn it back. It is **not** encryption.'], ['Environment variable', 'A setting that a program gets at its start.'], ['Volume mount', 'A folder that is put into the container from outside.']],
    explain: [
      ['Two ways into the pod', ['**As environment variables**: simple. The program reads them only at its start. A change needs new pods.', '**As files** in a folder: Kubernetes changes the files after about a minute. The program must read them again by itself.', 'For passwords, files are a little safer: environment variables often end up in logs and error reports.']],
      ['One key or all keys', ['`envFrom` takes all names of a ConfigMap at once.', '`env` with `valueFrom` takes one key, and you can give it another name.', '`$(DB_PASSWORD)` inside a value puts in a variable that stands **above** it. We use this for the address of the database in lesson 6.']],
      ['A Secret is not a safe', ['The text in it is only Base64. Whoever may read the Secret knows the password.', 'By default it is stored without encryption in the memory of the cluster (etcd). Encryption can be switched on, and cloud clusters often do this.', 'So: few people with the right to read Secrets (lesson 9), and **never** a Secret file in Git, not even in Base64.']],
      ['How teams do it', ['**Sealed Secrets** or **SOPS**: the encrypted form may lie in Git, and only the cluster can open it.', '**External Secrets Operator**: takes the values from AWS Secrets Manager, Vault or a similar service.', 'For learning, we make the Secret with one command and a random password.']],
      ['When something is missing', ['If a pod wants a ConfigMap or Secret that does not exist, it waits with `CreateContainerConfigError`.', 'If it wants it as files, it waits with `ContainerCreating`, and the event says `FailedMount`.', 'As soon as you make the missing thing, the pod starts by itself.']],
      ['What it costs: read this first', [LOCAL, 'ConfigMaps and Secrets themselves are free in each cluster. A secret service in the cloud, such as AWS Secrets Manager, costs a small amount for each secret and month.']]
    ],
    analogy: 'The image is a **printed cookbook**. The ConfigMap is the **note on the fridge**: "today with less sugar". The Secret is the same note in a **closed envelope**. Anybody who may open the drawer can read it, so choose who gets the key.',
    diagram: { title: 'One image, different boxes', type: 'board', items: [['Test', ['ConfigMap: version test', 'Secret: test password', 'Image chaicart:1.0']], ['Real shop', ['ConfigMap: version festival-1', 'Secret: real password', 'Image chaicart:1.0']]] },
    commandIntro: 'Deployment and Service `api` run.',
    commands: [
      c('Write the settings', make('k8s/config.yaml', F.S9_CONFIG), [['data', 'Names and values. **All values are text**, so put quotes around numbers and `true`']], '(no message means it worked)'),
      c('Send them', 'kubectl apply -f k8s/config.yaml\nkubectl get configmap api -o yaml | head -n 4', [['-o yaml', 'Shows the thing as it is in the cluster']], 'configmap/api created\napiVersion: v1\ndata:\n  VERSION: festival-1\nkind: ConfigMap'),
      c('Use them in the Deployment', make('k8s/api.yaml', F.S9_API2), [['envFrom', 'All names of the ConfigMap become environment variables']], '(no message means it worked)'),
      c('Bring it in', 'kubectl apply -f k8s/api.yaml\nkubectl rollout status deployment/api', [['New pods', 'The template changed, so there is a rolling update']], '...\ndeployment "api" successfully rolled out', L('You can see some lines "Waiting" before.')),
      c('Does the program see it?', 'kubectl exec deployment/api -- printenv VERSION', [['printenv', 'Prints one variable']], 'festival-1'),
      c('Change a setting', 'sed -i "s/festival-1/festival-2/" k8s/config.yaml\nkubectl apply -f k8s/config.yaml\nkubectl exec deployment/api -- printenv VERSION', [['festival-1', 'Still the old value! The pods have read it at their start']], 'configmap/api configured\nfestival-1'),
      c('New pods read the new value', 'kubectl rollout restart deployment/api\nkubectl rollout status deployment/api | tail -n 1\nkubectl exec deployment/api -- printenv VERSION', [['rollout restart', 'New pods with the same template, one after the other, without a break']], 'deployment.apps/api restarted\ndeployment "api" successfully rolled out\nfestival-2'),
      c('A Secret with a random password', 'kubectl create secret generic db --from-literal=password="$(openssl rand -hex 16)"', [['generic', 'A normal Secret with your own names'], ['openssl rand', 'Nobody has to think of a password, and nobody sees it']], 'secret/db created'),
      c('It hides a little', 'kubectl describe secret db', [['32 bytes', 'The size, not the text']], 'Name:         db\nNamespace:    shop\nLabels:       <none>\nAnnotations:  <none>\n\nType:  Opaque\n\nData\n====\npassword:  32 bytes'),
      c('But it is no safe', 'kubectl get secret db -o jsonpath=\'{.data.password}\' | base64 --decode | wc -c', [['jsonpath', 'Only this one value'], ['base64 --decode', 'Anybody can do this. **Base64 is not encryption**'], ['wc -c', 'We only count the letters, so the password is not on the screen']], '32'),
      c('A file as a ConfigMap', 'kubectl create configmap db-init --from-file=init.sql', [['--from-file', 'The name of the file becomes the key. We need it in lesson 6']], 'configmap/db-init created'),
      c('What is in the namespace?', 'kubectl get configmaps,secrets', [['DATA', 'How many keys are inside'], ['kube-root-ca.crt', 'Kubernetes puts it into each namespace']], 'NAME                         DATA   AGE\nconfigmap/api                1      6s\nconfigmap/db-init            1      1s\nconfigmap/kube-root-ca.crt   1      13s\n\nNAME        TYPE     DATA   AGE\nsecret/db   Opaque   1      2s', L('Your ages are different.'))
    ],
    errors: [
      ['CreateContainerConfigError', 'The ConfigMap, the Secret or the key in it does not exist.', '`kubectl describe pod` names it. Look for typing mistakes and for the namespace.'],
      ['The new setting has no effect', 'Environment variables are read only at the start.', '`kubectl rollout restart deployment/NAME`'],
      ['"cannot unmarshal number into Go struct field ConfigMap.data of type string"', 'A value is a number or `true` without quotes.', 'Write `"8000"` and `"true"`.'],
      ['"illegal base64 data at input byte ..."', 'Under `data` of a Secret you wrote the plain text.', 'Use `stringData` for plain text, or make the Secret with `kubectl create secret`.'],
      ['The password has a line break at the end', '`echo` adds one before `base64`.', 'Use `echo -n`, or better `--from-literal`.'],
      ['A Secret is in Git', 'Somebody saved the YAML file.', 'Change the password **now**. Deleting the file is not enough, because the old commit keeps it.']
    ],
    task: { intro: 'Take all settings out of the image.', steps: ['Make the ConfigMap, and use it in the Deployment.', 'Change the value, and prove that running pods keep the old one. Then restart them.', 'Make the Secret `db`, and give its password to a test pod as the variable `DB_PASSWORD`.', 'Mount the same Secret as a file in a second test pod, and read the file with `cat`.', 'Ask for a Secret that does not exist. Write down the status and the event. Then make the Secret, and watch the pod start.', 'Look into your Git repository: is there any password or any Secret file? Add `*secret*.yaml` to `.gitignore`.'], files: [['k8s/config.yaml', F.S9_CONFIG], ['k8s/api.yaml', F.S9_API2]], check: ['`/health` shows the value from the ConfigMap.', 'No password is in a file of the project.', 'You can explain why Base64 is not encryption.'] },
    fix: { scene: 'The new pods of the API do not start. The status is `CreateContainerConfigError`.', code: '$ kubectl describe pod api-6c8-kx2 | tail -n 1\n  Warning  Failed  2s  kubelet  Error: secret "database" not found\n$ kubectl get secrets\nNAME   TYPE     DATA   AGE\ndb     Opaque   1      3d\n\nenv:\n  - name: DB_PASSWORD\n    valueFrom:\n      secretKeyRef:\n        name: database\n        key: password', ask: 'Write the wrong line in its right form.', accept: [/^name:\s*["']?db["']?$/], hint: 'Compare the name in the event with the list of Secrets.', answer: 'name: db', why: 'The Secret has the name `db`. The pod waits, and starts by itself as soon as the name fits. The event says exactly what is missing.' },
    quiz: [
      q('Is a Secret encrypted by Base64?', ['No, everybody can turn Base64 back', 'Yes, with AES', 'Yes, but only at night', 'Only in the cloud'], 'Base64 is only another way of writing. Protect who may read Secrets.'),
      q('You changed a ConfigMap that is used with `envFrom`. When do the pods see it?', ['After they are started again', 'At once', 'After one minute', 'Never'], 'Files from a ConfigMap change by themselves, environment variables do not.'),
      q('What belongs in a ConfigMap?', ['The name of the shop and the log level', 'The password of the database', 'The private key of the server', 'The image of the API'], 'Open settings only. Passwords and keys belong in a Secret.'),
      q('What must a value in a ConfigMap be?', ['Text, so write `"8000"` with quotes', 'A number', 'Base64', 'One word only'], 'Without quotes, YAML makes a number of it, and Kubernetes refuses it.')
    ],
    interview: [['How do you give settings to an application in Kubernetes?', 'Open settings in a ConfigMap, passwords in a Secret, both as environment variables or as files. The image stays the same for all environments.'], ['Are Kubernetes Secrets safe?', 'Only a little by default. They are Base64, and anyone with read access knows them. I limit access with RBAC, switch on encryption at rest, and take the values from a secret manager or keep them encrypted with Sealed Secrets or SOPS.'], ['A ConfigMap changed, but the application did not. Why?', 'Environment variables are read at the start of the container. I restart the Deployment with `kubectl rollout restart`, or put a checksum of the settings into the template, so that a change starts new pods.']],
    docs: [doc('ConfigMaps', K + 'concepts/configuration/configmap/', k8s), doc('Secrets', K + 'concepts/configuration/secret/', k8s), doc('Good practices for Secrets', K + 'concepts/security/secrets-good-practices/', k8s)],
    videos: [vid('Q9fHJLSyd7Q', 'Day 19/40 - kubernetes configmap and secret - CKA Full Course 2024', 'Tech Tutorials with Piyush', 'en'), vid('Krpb44XR0bk', 'Kubernetes Components explained! Pods, Services, Secrets, ConfigMap | Kubernetes Tutorial 14', 'TechWorld with Nana', 'en'), vid('x-CYMgZPynM', 'Kubernetes Hindi Bootcamp - part 7 (ConfigMaps and Secrets)', 'Kubesimplify Hindi', 'hi'), vid('lShbkDe-QBM', '[Urdu/Hindi/اردو] Using Kubernetes - 04 - Secrets and Config maps', 'WBITT', 'hi')],
    cards: [['ConfigMap or Secret for a password?', 'Secret.'], ['Is Base64 encryption?', 'No. Everybody can turn it back.'], ['How do pods get a changed ConfigMap from `envFrom`?', '`kubectl rollout restart deployment/NAME`'], ['What does CreateContainerConfigError mean?', 'A ConfigMap, a Secret or a key in it is missing.']]
  },
  {
    id: '9-6', stage: 9, minutes: 65, title: 'Storage, the database, and backups',
    goal: 'Run PostgreSQL in the cluster, keep its data when the pod dies, and make a backup each night.',
    why: ['Pods come and go. If the database stored its data inside the pod, one restart would delete all orders.', 'So the data gets its own place, outside the pod. And because disks and people make mistakes, there is a **backup** too.'],
    terms: [['Volume', 'A folder that comes from outside the container.'], ['PersistentVolumeClaim (PVC)', 'An order: "I need 1 GB of storage that stays".'], ['PersistentVolume (PV)', 'The real piece of storage that you get.'], ['StorageClass', 'The kind of storage: who makes it, and how.'], ['StatefulSet', 'Like a Deployment, but each pod keeps its name and its own storage.'], ['Job', 'Runs a task once, until it is done.'], ['CronJob', 'Starts a Job at fixed times.']],
    explain: [
      ['Order, delivery, use', ['You write a **claim** (PVC). The storage class makes a **volume** (PV) for it. The pod uses the claim.', 'In our cluster the class `local-path` makes a folder on the node. So the pod must stay on this node.', 'In the cloud, the class makes a real disk, for example an EBS disk in AWS.']],
      ['Why a StatefulSet for the database', ['The pod always has the same name: `db-0`. After a restart it finds **its** storage again.', 'With more copies: `db-0`, `db-1`, `db-2`, started one after the other.', 'It needs a **headless Service** (`clusterIP: None`), so that each pod has its own name: `db-0.db`.', '**Careful:** three pods are not three copies of your data. PostgreSQL must be told to copy the data. For this, people use an **operator**, such as CloudNativePG.']],
      ['Should a database be in Kubernetes at all?', ['For learning and for test systems: yes, gladly.', 'For the real shop, many teams take a managed database, such as RDS from Stage 7. Backups, updates and a second copy are then included.', 'Both answers are right, if you can say why.']],
      ['What survives, and what does not', ['The pod dies: data is safe.', 'You delete the StatefulSet: the claims **stay**. Kubernetes is careful here.', 'You delete the claim: with `reclaimPolicy: Delete`, the data is **gone**.', 'You delete the namespace or the k3d cluster: all is gone.']],
      ['A backup is only good if you have tried it', ['The CronJob runs `pg_dump` each night at 02:30 (UTC) and writes into its own volume.', 'This helps against a wrong `DELETE`. It does **not** help when the node burns down, because the backup lies on the same node. In real life, copy it away, for example to S3.', 'Restore it regularly on a test system. A backup without a test is only a hope.']],
      ['What it costs: read this first', [LOCAL, '**In the cloud, each PVC makes a real disk that costs money for each GB and month, also when no pod uses it.** Claims of a StatefulSet stay after you delete it. So check `kubectl get pvc -A` and the list of disks in the console after each test.']]
    ],
    analogy: 'A Deployment is a team of **taxi drivers**: any driver, any car. A StatefulSet is a row of **market stalls with numbers**: stall 0 always has the same place and the same cupboard. When the seller is ill, another one comes, but the cupboard stays.',
    diagram: { title: 'Where the orders live', type: 'layers', items: [['Pod db-0', 'May die at any time'], ['Claim data-db-0', 'The order for storage, keeps its name'], ['Volume pvc-...', 'The real folder or disk'], ['Backup', 'A copy, best in another place']] },
    commandIntro: 'The API, its ConfigMap, the Secret `db` and the ConfigMap `db-init` from lesson 5 are in the cluster.',
    commands: [
      c('Which storage is there?', 'kubectl get storageclass', [['local-path (default)', 'Used when you name no class'], ['WaitForFirstConsumer', 'The storage is made when the first pod needs it'], ['Delete', 'Claim deleted means data deleted']], 'NAME                   PROVISIONER             RECLAIMPOLICY   VOLUMEBINDINGMODE      ALLOWVOLUMEEXPANSION   AGE\nlocal-path (default)   rancher.io/local-path   Delete          WaitForFirstConsumer   false                  25s', L('Your age is different.')),
      c('Write the database', make('k8s/db.yaml', F.S9_DB), [['clusterIP: None', 'A headless Service'], ['volumeClaimTemplates', 'One claim for each pod'], ['PGDATA', 'The data goes into a folder below the volume. PostgreSQL wants to own this folder'], ['initdb.d', 'PostgreSQL runs these files at the very first start']], '(no message means it worked)'),
      c('Start it', 'kubectl apply -f k8s/db.yaml\nkubectl rollout status statefulset/db', [['statefulset/db', 'Pods start one after the other']], '...\nstatefulset rolling update complete 1 pods at revision db-msnsw7wgx...', L('You can see a line "Waiting for 1 pods" before.')),
      c('Pod, claim and volume', 'kubectl get pods,pvc -l app=db', [['db-0', 'A fixed name, no random letters'], ['Bound', 'The claim has got its volume'], ['RWO', 'ReadWriteOnce: one node may write']], 'NAME       READY   STATUS    RESTARTS   AGE\npod/db-0   1/1     Running   0          0s\n\nNAME                              STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE\npersistentvolumeclaim/data-db-0   Bound    pvc-ee03bbfc-99ef-4714-ae48-24e09d5ddde9   1Gi        RWO            local-path     <unset>                 0s', L('Ages and the long name are different.')),
      c('Connect the API', make('k8s/api.yaml', F.S9_API3), [['secretKeyRef', 'The password comes from the Secret'], ['$(DB_PASSWORD)', 'Kubernetes puts the variable in'], ['@db:5432', 'The name of the Service']], '(no message means it worked)'),
      c('Bring it in, and ask', 'kubectl apply -f k8s/api.yaml\nkubectl rollout status deployment/api | tail -n 1\nkubectl run try --rm -it --image=alpine:3.24 --restart=Never -- wget -qO- http://api/menu', [['"source": "database"', 'The menu now comes from PostgreSQL']], 'deployment.apps/api configured\ndeployment "api" successfully rolled out\n{"source": "database", "items": [{"name": "masala", "price": 25}, {"name": "ginger", "price": 20}, {"name": "lemon", "price": 15}, {"name": "green", "price": 30}]}\npod "try" deleted from shop namespace'),
      c('A new tea', 'kubectl exec db-0 -- psql -U shop -d shop -c "INSERT INTO menu (name, price) VALUES (\'rose\', 35);"', [['exec db-0', 'The database client is in the same image'], ['-c', 'Run this one command']], 'INSERT 0 1'),
      c('Now the pod dies', 'kubectl delete pod db-0\nkubectl rollout status statefulset/db | tail -n 1\nkubectl exec db-0 -- psql -U shop -d shop -c "SELECT count(*) FROM menu;"', [['delete pod', 'We play a crash'], ['5', 'The new pod has the same name and the same data']], 'pod "db-0" deleted from shop namespace\nstatefulset rolling update complete 1 pods at revision db-msnsw7wgx...\n count\n-------\n     5\n(1 row)', L('The empty spaces can differ.')),
      c('A backup each night', make('k8s/backup.yaml', F.S9_BACKUP), [['30 2 * * *', 'At 02:30 each day, as in cron from Stage 1'], ['concurrencyPolicy: Forbid', 'Never two backups at the same time'], ['restartPolicy: Never', 'A Job must have `Never` or `OnFailure`']], '(no message means it worked)'),
      c('Do not wait for the night', 'kubectl apply -f k8s/backup.yaml\nkubectl create job backup-now --from=cronjob/backup\nkubectl wait --for=condition=complete job/backup-now --timeout=60s', [['--from=cronjob', 'Start the same Job now'], ['wait', 'Ends as soon as it is done']], 'persistentvolumeclaim/backup created\ncronjob.batch/backup created\njob.batch/backup-now created\njob.batch/backup-now condition met'),
      c('Did it work?', 'kubectl logs job/backup-now\nkubectl get cronjobs,jobs', [['shop-....sql', 'The file with the backup'], ['1/1', 'One of one runs is complete']], 'shop-2026-12-27.sql\nNAME                   SCHEDULE     TIMEZONE   SUSPEND   ACTIVE   LAST SCHEDULE   AGE\ncronjob.batch/backup   30 2 * * *   <none>     False     0        <none>          3s\n\nNAME                   STATUS     COMPLETIONS   DURATION   AGE\njob.batch/backup-now   Complete   1/1           2s         2s', L('Date and ages are different.'))
    ],
    errors: [
      ['The claim stays `Pending`', 'No pod uses it yet, or the storage class does not exist.', '`kubectl describe pvc NAME`. "waiting for first consumer" is fine.'],
      ['The pod is `Pending`: "volume node affinity conflict" or "didn\'t match PersistentVolume\'s node affinity"', 'The storage is on another node, and that node is full or switched off.', 'With local storage the pod must stay there. In the cloud, look at the zones.'],
      ['"password authentication failed"', 'The Secret is newer than the data. PostgreSQL uses `POSTGRES_PASSWORD` only at the very first start.', 'Change the password with `ALTER USER`. On a test system: delete the claim and start again.'],
      ['"initdb: error: directory exists but is not empty"', 'The volume has its own files, such as `lost+found`.', 'Set `PGDATA` to a folder below, as in our file.'],
      ['A changed `init.sql` does nothing', 'It runs only when the data folder is empty.', 'Use migrations, as in Stage 4.'],
      ['"updates to statefulset spec for fields other than ... are forbidden"', 'You changed `volumeClaimTemplates` of a StatefulSet that exists.', 'Plan it: backup, delete the StatefulSet with `--cascade=orphan`, and make it new.']
    ],
    task: { intro: 'Prove that your data survives, and that your backup is real.', steps: ['Start the database, and connect the API.', 'Add your favourite tea. Delete the pod `db-0`. Is the tea still there?', 'Delete the whole StatefulSet, and look at `kubectl get pvc`. Then apply the file again. Is the tea still there?', 'Run the backup now, and read the file in the volume with a small test pod.', 'Practise the emergency: delete a row from the menu, and bring it back with the backup.', 'Write down: what is lost when the node breaks, and what would you do in the real shop?'], files: [['k8s/db.yaml', F.S9_DB], ['k8s/backup.yaml', F.S9_BACKUP], ['k8s/api.yaml', F.S9_API3]], check: ['The menu says `"source": "database"`.', 'The tea is there after the pod is replaced.', 'You have restored a backup at least once.'] },
    fix: { scene: 'Asha writes a Job that imports the prices of the festival. The API server refuses it.', code: 'apiVersion: batch/v1\nkind: Job\nmetadata:\n  name: import\nspec:\n  template:\n    spec:\n      restartPolicy: Always\n      containers:\n        - name: import\n          image: chaicart:1.0\n\nThe Job "import" is invalid: spec.template.spec.restartPolicy: Unsupported value: "Always": supported values: "OnFailure", "Never"', ask: 'Write the wrong line in its right form.', accept: [/^restartPolicy:\s*["']?(Never|OnFailure)["']?$/], hint: 'A Job must come to an end. The message names the two possible values.', answer: 'restartPolicy: Never', why: 'With `Always`, the container would start again and again, and the Job would never be complete. `Never` makes a new pod after an error, `OnFailure` restarts the container in the same pod.' },
    quiz: [
      q('The pod `db-0` is deleted. What happens to the data?', ['It stays in the volume, and the new `db-0` uses it', 'It is lost', 'It moves to the API', 'It is sent by email'], 'The claim lives longer than the pod.'),
      q('Why a StatefulSet for a database?', ['Each pod keeps its name and its own storage', 'It is faster than a Deployment', 'It copies the data to all pods', 'It needs no storage'], 'Copying the data is still the job of the database itself.'),
      q('What starts a backup each night?', ['A CronJob', 'A Service', 'A ReplicaSet', 'A ConfigMap'], 'It makes a Job at each planned time.'),
      q('When is a backup good?', ['When you have restored it successfully', 'When the file is big', 'When the Job is green', 'When it lies on the same disk'], 'Only a restore shows that all is in it.')
    ],
    interview: [['What is the difference between a Deployment and a StatefulSet?', 'Pods of a Deployment are all equal and have random names. Pods of a StatefulSet have fixed names, their own storage, and a fixed order. I use it for databases and queues.'], ['Explain PV, PVC and StorageClass.', 'The claim is the request, the volume is the real storage, and the class says who makes it and how. The pod only knows the claim.'], ['Would you run the production database in Kubernetes?', 'I first look at a managed service, because backups, updates and failover are included. In the cluster I would use a good operator and test the restore. The decision depends on cost, rules and the experience of the team.']],
    docs: [doc('Persistent volumes', K + 'concepts/storage/persistent-volumes/', k8s), doc('StatefulSets', K + 'concepts/workloads/controllers/statefulset/', k8s), doc('Jobs', K + 'concepts/workloads/controllers/job/', k8s), doc('CronJob', K + 'concepts/workloads/controllers/cron-jobs/', k8s)],
    videos: [vid('pPQKAR1pA9U', 'Kubernetes StatefulSet simply explained | Deployment vs StatefulSet', 'TechWorld with Nana', 'en'), vid('uqAZKGeIJ4A', 'Kubernetes Full Course for Beginners (3 Hours) | Pods to Ingress with Hands-On Demos', 'Pravanjan Rath', 'en'), vid('zmzH3xpJCGs', 'PV and PVC |Storage in Kubernetes| Kubernetes for beginners(Hindi/Urdu)', 'Technicalshiksha', 'hi')],
    cards: [['What is a PVC?', 'An order for storage that stays when the pod dies.'], ['Name of the first pod of the StatefulSet `db`?', '`db-0`, always.'], ['Which `restartPolicy` may a Job have?', '`Never` or `OnFailure`.'], ['Do the claims disappear with the StatefulSet?', 'No. You must delete them yourself.']]
  }
  ,{
    id: '9-7', stage: 9, minutes: 60, title: 'Ready for the sale: health checks, limits and automatic scaling',
    goal: 'Tell Kubernetes when a pod is healthy and what it needs, and let the number of pods follow the load.',
    why: ['The festival begins at 18:00. At 17:59 one pod runs, but it hangs. Kubernetes sees "Running" and sends it guests.', 'Three things are missing: a **health check**, a word about **CPU and memory**, and somebody who adds pods when the guests come. All three are only a few lines.'],
    terms: [['Readiness probe', 'The question "may I send you guests?" If the answer is no, the pod gets no requests.'], ['Liveness probe', 'The question "are you still alive?" If the answer is no, the container is started again.'], ['Startup probe', 'Gives slow programs time at their start. The other two probes wait for it.'], ['Request', 'What a pod needs at least. The scheduler keeps this much free for it.'], ['Limit', 'The most that a pod may use.'], ['OOMKilled', 'The container used more memory than allowed, and was stopped at once.'], ['HPA', 'Horizontal Pod Autoscaler: changes the number of pods by itself.'], ['Millicore', 'One thousandth of a CPU. `100m` is one tenth.']],
    explain: [
      ['Two questions, two effects', ['**Readiness** says no: the pod stays, but the Service takes it off the list. When it says yes again, it comes back.', '**Liveness** says no: the container is started again.', 'During a rolling update, Kubernetes waits for readiness. Only so an update has no break.']],
      ['The dangerous liveness probe', ['Do not ask for the database in the liveness probe. If the database is slow for a minute, **all** pods are restarted at once, and a small problem becomes a big one.', 'Liveness asks only: "does my own program still answer?"', 'If you are not sure, use only a readiness probe.']],
      ['Requests and limits', ['`requests` are for planning. If no node has so much free, the pod stays `Pending`.', 'Memory over the **limit**: the container is killed (`OOMKilled`, exit code 137).', 'CPU over the limit: the program is not killed, only slowed down. Many teams therefore set no CPU limit, but always a CPU request.', 'Look first with `kubectl top pods`, then write the numbers.']],
      ['How the autoscaler counts', ['It looks about every 15 seconds. The rule: **pods now x load now / wished load**, rounded up.', 'Two pods have 116% load, and we want 60%: 2 x 116 / 60 = 3.9, so 4 pods.', 'The percent is a part of the **request**. Without a request, the autoscaler shows `<unknown>` and does nothing.', 'Up is quick. Down waits five minutes, so that the number does not jump.']],
      ['Pods are not nodes', ['The HPA adds **pods**. When all nodes are full, the new pods are `Pending`.', 'In the cloud, the **Cluster Autoscaler** or **Karpenter** then adds nodes.', '**KEDA** can scale by other things, such as the length of a queue. A **PodDisruptionBudget** says how many pods must stay while a node is repaired.']],
      ['What it costs: read this first', [LOCAL, '**In the cloud, automatic scaling can also scale your bill.** More pods need more nodes. So always set `maxReplicas`, set a highest number of nodes, and make a budget alarm as in Stage 7.']]
    ],
    analogy: 'Readiness is the sign **"open / closed"** on the counter. Liveness is the **pulse** of the waiter. The request is the **reserved table**, the limit is "not more than four chairs". And the autoscaler is the **boss who opens more counters** when the queue grows.',
    diagram: { title: 'How the shop grows with its guests', type: 'flow', items: [['More guests', 'CPU goes up'], ['metrics-server', 'Measures each pod'], ['HPA', 'Counts: we need 4'], ['Deployment', 'Starts two more pods'], ['Ready?', 'Only then do guests come']] },
    commandIntro: 'API and database run, as in lesson 6.',
    commands: [
      c('Add probes and numbers', make('k8s/api.yaml', F.S9_API4), [['readinessProbe', 'Every 5 seconds: may guests come?'], ['livenessProbe', 'Is the program still alive?'], ['cpu: 100m', 'One tenth of a CPU, reserved'], ['memory: 128Mi', 'Above this the container is stopped']], '(no message means it worked)'),
      c('Bring it in', 'kubectl apply -f k8s/api.yaml\nkubectl rollout status deployment/api', [['rollout', 'Each new pod must be ready before an old one goes']], '...\ndeployment "api" successfully rolled out', L('You can see some lines "Waiting" before.')),
      c('What do the pods really use?', 'kubectl top pods', [['CPU(cores)', '`1m` is one thousandth of a CPU'], ['MEMORY', 'Our limit of 128 Mi is far above this']], 'NAME                  CPU(cores)   MEMORY(bytes)\napi-fp8rl7q28-t497r   1m           21Mi\napi-fp8rl7q28-tc57g   1m           21Mi\napi-fp8rl7q28-tw2md   1m           21Mi\ndb-0                  1m           34Mi', L('Your numbers and names are different. After the start it takes about a minute until numbers appear.')),
      c('A probe with a wrong path', 'kubectl patch deployment api -p \'{"spec":{"template":{"spec":{"containers":[{"name":"api","readinessProbe":{"httpGet":{"path":"/ready"}}}]}}}}\'\nkubectl rollout status deployment/api --timeout=30s', [['/ready', 'Our program does not know this path, and answers 404'], ['timed out', 'The update stops']], 'deployment.apps/api patched\nWaiting for deployment "api" rollout to finish: 1 out of 3 new replicas have been updated...\nerror: timed out waiting for the condition', Object.assign(L('This is a mistake on purpose.'), { fails: true })),
      c('Running, but not ready', 'kubectl get pods -l app=api\nkubectl get events --field-selector type=Warning | tail -n 1', [['0/1 Running', 'The program runs, but it says "no guests"'], ['statuscode: 404', 'Here is the reason'], ['The other pods', 'Still serve all guests']], 'NAME                  READY   STATUS    RESTARTS   AGE\napi-8wfsv8p9j-28qmb   0/1     Running   0          30s\napi-fp8rl7q28-t497r   1/1     Running   0          31s\napi-fp8rl7q28-tc57g   1/1     Running   0          31s\napi-fp8rl7q28-tw2md   1/1     Running   0          31s\n0s (x7 over 30s)   Warning   Unhealthy   pod/api-8wfsv8p9j-28qmb   Readiness probe failed: HTTP probe failed with statuscode: 404', L('Names and ages are different.')),
      c('Back', 'kubectl rollout undo deployment/api\nkubectl rollout status deployment/api | tail -n 1', [['undo', 'The good version again']], 'deployment.apps/api rolled back\ndeployment "api" successfully rolled out'),
      c('The autoscaler', make('k8s/hpa.yaml', F.S9_HPA), [['scaleTargetRef', 'Whom do I scale?'], ['minReplicas: 2', 'Never fewer. One pod alone is a risk'], ['maxReplicas: 6', 'Protects your nodes, and your wallet'], ['60', 'Percent of the CPU request']], '(no message means it worked)'),
      c('The file must not count any more', "sed -i '/^  replicas: 3$/d' k8s/api.yaml\nkubectl apply -f k8s/hpa.yaml -f k8s/api.yaml", [['sed ... d', 'Deletes the line with `replicas`. Otherwise each `apply` would fight with the autoscaler']], 'horizontalpodautoscaler.autoscaling/api created\ndeployment.apps/api configured', { note: 'Kubernetes sets a missing number to 1 for a moment. Then the autoscaler brings it back to 2. In a real shop, do this in a quiet hour.' }),
      c('Look at it', 'kubectl get hpa', [['TARGETS', 'Load now / wished load']], 'NAME   REFERENCE        TARGETS       MINPODS   MAXPODS   REPLICAS   AGE\napi    Deployment/api   cpu: 1%/60%   2         6         2          1s', L('In the first minute you can see `<unknown>`.')),
      c('Here come the guests', 'kubectl run load --image=alpine:3.24 --restart=Never -- sh -c "while true; do wget -qO- http://api/menu > /dev/null; done"\nsleep 90\nkubectl get pods -l app=api', [['while true', 'Asks for the menu again and again'], ['sleep 90', 'Gives the autoscaler time']], 'pod/load created\nNAME                  READY   STATUS    RESTARTS   AGE\napi-fp8rl7q28-ck2tw   1/1     Running   0          92s\napi-fp8rl7q28-lvfk8   1/1     Running   0          0s\napi-fp8rl7q28-ql2ql   1/1     Running   0          0s\napi-fp8rl7q28-tw2md   1/1     Running   0          2m5s', L('How many pods you get depends on your computer.')),
      c('And the numbers', 'kubectl get hpa\nkubectl top pods -l app=api', [['59%', 'Under 60%, so the number of pods is right now'], ['The rule', 'More pods share the same work']], 'NAME   REFERENCE        TARGETS        MINPODS   MAXPODS   REPLICAS   AGE\napi    Deployment/api   cpu: 59%/60%   2         6         4          93s\nNAME                  CPU(cores)   MEMORY(bytes)\napi-fp8rl7q28-ck2tw   59m          21Mi\napi-fp8rl7q28-lvfk8   59m          21Mi\napi-fp8rl7q28-ql2ql   59m          21Mi\napi-fp8rl7q28-tw2md   59m          21Mi', L('Your numbers are different.')),
      c('The guests go home', 'kubectl delete pod load\nsleep 400\nkubectl get hpa', [['sleep 400', 'Down only after five quiet minutes']], 'pod "load" deleted from shop namespace\nNAME   REFERENCE        TARGETS       MINPODS   MAXPODS   REPLICAS   AGE\napi    Deployment/api   cpu: 1%/60%   2         6         2          8m14s', L('Real time! You can also look again later.'))
    ],
    errors: [
      ['TARGETS shows `<unknown>`', 'The pods have no CPU request, or the metrics are not there yet.', 'Set `resources.requests.cpu`. Check `kubectl top pods`.'],
      ['OOMKilled, exit code 137', 'The container used more memory than its limit.', '`kubectl describe pod` shows it under `Last State`. Raise the limit, or find the leak.'],
      ['Pods restart again and again, but the log looks fine', 'The liveness probe is too strict: too short a time, or a wrong path.', 'Read the events. Use a `startupProbe` for slow programs.'],
      ['`Pending` with "Insufficient cpu"', 'All nodes are full, seen by the requests.', 'Lower the requests to true values, or add a node.'],
      ['The number of pods jumps between file and autoscaler', '`replicas` is still in the file.', 'Remove the line.'],
      ['The HPA does not scale, although the shop is slow', 'The pods wait for the database, and do not use CPU.', 'Scale by another number, or repair the database. More pods can even make it worse.']
    ],
    task: { intro: 'Prepare ChaiCart for the festival, and prove it with a load test.', steps: ['Add probes, requests and limits to the API.', 'Set a wrong path in the readiness probe, and prove that the guests do not feel it.', 'Set the memory request **and** the memory limit to `10Mi` (the limit may not be smaller than the request). Read the reason in `kubectl describe pod`. Repair it.', 'Install the autoscaler, start the load, and write down the number of pods every 30 seconds.', 'Start a second load pod. Does the number reach `maxReplicas`?', 'Write a small plan for the sale: how many pods, how many nodes, who watches, and how do you go back?'], files: [['k8s/api.yaml', F.S9_API5], ['k8s/hpa.yaml', F.S9_HPA]], check: ['`kubectl get hpa` shows a percent number, not `<unknown>`.', 'More pods run under load, and fewer later.', 'You can explain readiness and liveness with your own example.'] },
    fix: { scene: 'The sale has begun, but the autoscaler does nothing.', code: '$ kubectl get hpa\nNAME   REFERENCE        TARGETS              MINPODS   MAXPODS   REPLICAS\napi    Deployment/api   cpu: <unknown>/60%   2         6         2\n$ kubectl describe hpa api | tail -n 1\n  failed to get cpu utilization: missing request for cpu in container api', ask: 'What is missing?', pick: ['`resources.requests.cpu` in the container of the Deployment', 'A bigger `maxReplicas`', 'A second Service', 'A liveness probe'], hint: '60 percent of what?', answer: 'Add `resources: requests: cpu: 100m` to the container.', why: 'The percent is a part of the request. Without a request there is nothing to compare with, so the autoscaler cannot count.' },
    quiz: [
      q('The readiness probe fails. What happens?', ['The pod gets no more requests, but it is not restarted', 'The container is restarted', 'The pod is deleted', 'The node is restarted'], 'Restarting is the job of the liveness probe.'),
      q('What does the scheduler look at?', ['The requests', 'The limits', 'The logs', 'The name of the pod'], 'It keeps the requested part free on a node.'),
      q('A container uses more memory than its limit. What happens?', ['It is killed: OOMKilled', 'It becomes slower', 'It gets more memory', 'Nothing'], 'For CPU it would only become slower.'),
      q('Two pods have 120% load, the target is 60%. How many pods does the HPA want?', ['4', '2', '3', '12'], '2 x 120 / 60 = 4.')
    ],
    interview: [['What is the difference between readiness and liveness?', 'Readiness decides whether the pod gets traffic. Liveness decides whether the container is restarted. I keep liveness very simple, and never check the database there.'], ['What are requests and limits?', 'The request is reserved, and the scheduler plans with it. The limit is the upper border: over the memory limit the container is killed, over the CPU limit it is slowed down.'], ['How does the Horizontal Pod Autoscaler work?', 'It compares the measured load with the target, and changes the number of replicas between a minimum and a maximum. It needs metrics and CPU requests. If the nodes are full, a node autoscaler must help.']],
    docs: [doc('Configure probes', K + 'tasks/configure-pod-container/configure-liveness-readiness-startup-probes/', k8s), doc('Resources for pods and containers', K + 'concepts/configuration/manage-resources-containers/', k8s), doc('Horizontal pod autoscaling', K + 'concepts/workloads/autoscaling/horizontal-pod-autoscale/', k8s)],
    videos: [vid('7CaZXIlVS0c', 'Why Kubernetes Kills Your Pods 💀 (Fix Liveness & Readiness Probes)', 'Tech IT Factory', 'en'), vid('Iq7LIBwJ9pE', 'Kubernetes HPA Tutorial: Auto-Scale Pods Based on CPU & Memory Metrics for Beginners', 'CodeLucky', 'en'), vid('5NXmbV50IxE', 'Kubernetes Course in Hindi (13 Hours) | Full Hands-On Experience', 'Kubesimplify Hindi', 'hi')],
    cards: [['Readiness probe says no. Effect?', 'No more requests for this pod. No restart.'], ['Liveness probe says no. Effect?', 'The container is started again.'], ['What does OOMKilled mean?', 'More memory used than the limit allows.'], ['What does the HPA need to count percent?', 'A CPU request in the pod.']]
  },
  {
    id: '9-8', stage: 9, minutes: 50, title: 'The front door: Ingress and Gateway',
    goal: 'Lead web traffic from outside to the right Service, read the typical errors, and know where the way goes.',
    why: ['The API works, but only inside the cluster. Guests need an address such as `http://shop.example.com`.', 'One load balancer for each Service would be expensive. An **Ingress** is one front door for all: it reads the name and the path, and sends each guest to the right counter.'],
    terms: [['Ingress', 'A rule: this name and path go to that Service.'], ['Ingress controller', 'The program that does the work, a reverse proxy. In our cluster it is Traefik.'], ['Ingress class', 'Says which controller cares for this rule.'], ['Gateway API', 'The newer way to write such rules. It can do more, and it separates the work of teams.'], ['TLS', 'The encryption behind `https`.'], ['cert-manager', 'An extra program that gets free certificates and renews them.']],
    explain: [
      ['Rule and worker', ['The Ingress is only a **rule** in the memory of the cluster. Without a controller, nothing happens.', 'k3s brings **Traefik** as the controller. Others are HAProxy, Cilium, or the load balancer of a cloud.', 'It works like Nginx from Stage 3, but it learns the addresses of the pods by itself.']],
      ['The way of a request', ['Your server, port 8080, to the k3d load balancer. Then to Traefik on port 80. Then to a ready pod.', 'Traefik looks at the **host name** first, then at the longest path that fits.']],
      ['Two answers that you should know', ['`404 page not found` from Traefik: no rule fits. Is the host name right? Is the Service name right?', '`503` and `no available server`: a rule fits, but no pod is ready behind it.', 'So look **who** is speaking. A 404 with JSON comes from our own API.']],
      ['Ingress today, Gateway tomorrow', ['The Ingress still works, and you will meet it in most companies. But it gets no new functions.', 'The very popular controller **ingress-nginx** was retired in March 2026. It gets **no more security repairs**. If you find it at work, say so, and help to plan the change.', 'The successor is the **Gateway API**: a `Gateway` is the door (often made by the platform team), and an `HTTPRoute` is the rule (made by the team of the app). Our file shows how similar it looks.']],
      ['HTTPS', ['A certificate lies in a Secret, and the Ingress names it under `tls`.', 'Nobody does this by hand for many names. **cert-manager** asks Let\'s Encrypt for free certificates, and renews them.', 'For this you need a real domain. So we only read about it here.']],
      ['What it costs: read this first', [LOCAL, '**In the cloud, this lesson is the first one with a public address.** The controller mostly gets a load balancer, and this has a price for each hour and for traffic. A managed cluster has its own price too.', 'After a test in the cloud, delete first the Ingress and the Services, then the cluster. Otherwise load balancers can stay, and you go on paying.']]
    ],
    analogy: 'The Ingress is the **reception of a big office house**. All visitors use one door. The receptionist reads the name on the letter and sends them to the right floor. An empty office is "503", an unknown name is "404".',
    diagram: { title: 'The way of a guest', type: 'flow', items: [['Browser', 'http://shop.localhost:8080'], ['Load balancer', 'Port 80 of the cluster'], ['Traefik', 'Which rule fits?'], ['Service api', 'Which pods are ready?'], ['Pod', 'Answers with the menu']] },
    commandIntro: 'The API with probes and autoscaler runs. Port 8080 of your server leads into the cluster (lesson 1).',
    commands: [
      c('Who is behind the door now?', 'curl -s http://localhost:8080/menu', [['404', 'Traefik answers: it has no rule yet']], '404 page not found'),
      c('Which controller do we have?', 'kubectl get ingressclass', [['traefik', 'We write this name into the rule']], 'NAME      CONTROLLER                      PARAMETERS   AGE\ntraefik   traefik.io/ingress-controller   <none>       50s', L('Your age is different.')),
      c('Write the rule', make('k8s/ingress.yaml', F.S9_INGRESS), [['host', 'Only for this name. All names that end with `.localhost` lead to your own machine'], ['pathType: Prefix', 'This path and all below it'], ['backend', 'The Service and its port']], '(no message means it worked)'),
      c('Send it', 'kubectl apply -f k8s/ingress.yaml\nkubectl get ingress', [['ADDRESS', 'The nodes on which Traefik listens']], 'ingress.networking.k8s.io/shop created\nNAME   CLASS     HOSTS            ADDRESS                 PORTS   AGE\nshop   traefik   shop.localhost   172.18.0.3,172.18.0.4   80      1s', L('Your addresses are different. The address appears after some seconds.')),
      c('Come in through the front door', 'curl -s http://shop.localhost:8080/menu', [['shop.localhost', 'The name from the rule'], ['8080', 'Only because of our small cluster. In real life it is 80 or 443']], '{"source": "database", "items": [{"name": "masala", "price": 25}, {"name": "ginger", "price": 20}, {"name": "lemon", "price": 15}, {"name": "green", "price": 30}]}'),
      c('With another name', 'curl -s -H "Host: tea.localhost" http://localhost:8080/menu', [['-H "Host: ..."', 'Says another name. A good trick for tests'], ['404', 'No rule fits']], '404 page not found'),
      c('Our own 404', 'curl -s http://shop.localhost:8080/cake', [['JSON', 'This 404 comes from our API. So the way through the Ingress is fine']], '{"error": "not found"}'),
      c('Nobody at work', 'kubectl scale deployment/api --replicas=0\nsleep 5\ncurl -s -i http://shop.localhost:8080/menu | head -n 1', [['503', 'The rule fits, but no pod is ready']], 'deployment.apps/api scaled\nHTTP/1.1 503 Service Unavailable', { note: 'With 0 copies, the autoscaler also rests. You need to scale up by hand again.' }),
      c('Back to work', 'kubectl scale deployment/api --replicas=2\nkubectl rollout status deployment/api | tail -n 1\ncurl -s http://shop.localhost:8080/health', [['health', 'The shop is open again']], 'deployment.apps/api scaled\ndeployment "api" successfully rolled out\n{"status": "ok", "version": "festival-1"}'),
      c('Look at the whole rule', 'kubectl describe ingress shop', [['Backends', 'Service, port, and the real addresses of the pods. If nothing is there, you know where to look']], 'Name:             shop\nLabels:           <none>\nNamespace:        shop\nAddress:          172.18.0.3,172.18.0.4\nIngress Class:    traefik\nDefault backend:  <default>\nRules:\n  Host             Path   Backends\n  ----             ----   --------\n  shop.localhost\n                   /      api:http (10.42.0.11:8000,10.42.0.12:8000)\nEvents:          <none>', L('Your addresses are different.'))
    ],
    errors: [
      ['`404 page not found`', 'No rule fits the name or the path, or the rule names a Service that does not exist.', '`kubectl describe ingress NAME`. Check the `Host` with `curl -H`.'],
      ['`503` or "no available server"', 'The Service has no ready pods.', '`kubectl get endpointslices`, then `kubectl get pods`.'],
      ['The Ingress has no ADDRESS', 'No controller feels responsible.', 'Compare `ingressClassName` with `kubectl get ingressclass`.'],
      ['"Could not resolve host: shop.localhost"', 'An old `curl` or another program does not know the rule for `.localhost`.', 'Use `curl -H "Host: shop.localhost" http://localhost:8080`.'],
      ['"pathType: Required value"', 'The field is missing. It has no default.', 'Write `pathType: Prefix`.'],
      ['You find ingress-nginx in a company', 'It is retired since March 2026, and gets no more repairs.', 'Tell the team, and plan the change to another controller or to the Gateway API.']
    ],
    task: { intro: 'Open the shop for guests, and learn to tell 404 from 503.', steps: ['Make the Ingress, and open the menu with `curl`.', 'Open it in the browser of your laptop: `vagrant ssh -- -L 8081:127.0.0.1:8080`, and then `http://shop.localhost:8081/menu`.', 'Add a second rule: the path `/hello` leads to the Service of a second small Deployment.', 'Make a 404 of Traefik, a 404 of the API, and a 503. Write down how you can tell them apart.', 'Read the file `gateway.yaml` below. Which part is new, and which part do you know from the Ingress?', 'Find out what a load balancer costs in the cloud of your choice. Write the price and the date in your notes.'], files: [['k8s/ingress.yaml', F.S9_INGRESS], ['gateway.yaml (reading only)', F.S9_GATEWAY]], check: ['The menu opens through `http://shop.localhost:8080`.', 'You can say who speaks when you see a 404.', 'You know why ingress-nginx is no good choice for a new cluster.'] },
    fix: { scene: 'The kitchen screen opens its page and sees only this:', code: '$ curl -s http://kitchen.localhost:8080/\nno available server\n$ kubectl describe ingress kitchen | tail -n 3\n  kitchen.localhost\n                     /   kitchen:80 ()\n$ kubectl get pods -l app=kitchen\nNAME                       READY   STATUS    RESTARTS   AGE\nkitchen-6f7d9c-2kq8p       0/1     Running   0          4m', ask: 'Where is the fault?', pick: ['The pod is not ready, so the Service has no address behind it', 'The host name in the rule is wrong', 'Traefik does not run', 'The Service does not exist'], hint: 'The rule fits, because it is a 503 and not a 404. Look at READY.', answer: '`kubectl describe pod` shows why the readiness probe fails.', why: '`0/1 Running` means: the program runs, but its readiness probe says no. So the Service leaves it out, the brackets are empty, and Traefik has nobody to ask.' },
    quiz: [
      q('What does an Ingress need to work?', ['An Ingress controller in the cluster', 'A public address for each pod', 'A StatefulSet', 'A second cluster'], 'The Ingress is only a rule. The controller does the work.'),
      q('Traefik says `404 page not found`. What does it mean?', ['No rule fits this name and path', 'All pods are ill', 'The database is empty', 'The certificate is too old'], 'With ill pods you would see a 503.'),
      q('Why one Ingress and not many Services of the type LoadBalancer?', ['One front door for all, and only one load balancer to pay', 'Services cannot do HTTP', 'It is a rule of Linux', 'Pods need it to start'], 'It also gives one place for names and certificates.'),
      q('What is the successor of the Ingress?', ['The Gateway API', 'The NodePort', 'Docker Compose', 'kube-proxy'], 'The Ingress still works, but it gets no new functions.')
    ],
    interview: [['What is the difference between a Service and an Ingress?', 'A Service gives a group of pods one address, without looking into the request. An Ingress works with HTTP: it reads host name and path, ends TLS, and sends the request to the right Service.'], ['A page shows 503. What do you check?', 'I check which part answers. If it is the ingress controller, I look at the endpoints of the Service and the readiness of the pods, then at the last changes and the logs.'], ['What do you know about the Gateway API?', 'It is the newer standard after the Ingress. The Gateway is the entry point and the HTTPRoute the rule, so platform and app teams can work apart. It also knows weights for canary releases. ingress-nginx is retired, so many teams move now.']],
    docs: [doc('Ingress', K + 'concepts/services-networking/ingress/', k8s), doc('Gateway API', K + 'concepts/services-networking/gateway/', k8s), doc('Gateway API project', 'https://gateway-api.sigs.k8s.io/', 'Kubernetes SIG Network'), doc('Ingress NGINX retirement', 'https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/', k8s), doc('Traefik', 'https://doc.traefik.io/traefik/', 'Traefik'), doc('Exposing services in k3d', 'https://k3d.io/stable/usage/exposing_services/', 'k3d'), doc('Amazon EKS pricing', 'https://aws.amazon.com/eks/pricing/', 'Amazon Web Services')],
    videos: [vid('80Ew_fsV4rM', 'Kubernetes Ingress Tutorial for Beginners | simply explained | Kubernetes Tutorial 22', 'TechWorld with Nana', 'en'), vid('xaZ87iSvMAI', 'Gateway API Explained: The Future of Kubernetes Networking', 'KodeKloud', 'en'), vid('5NXmbV50IxE', 'Kubernetes Course in Hindi (13 Hours) | Full Hands-On Experience', 'Kubesimplify Hindi', 'hi')],
    cards: [['Ingress without a controller: what happens?', 'Nothing. It is only a rule.'], ['503 from the front door?', 'The rule fits, but no pod is ready.'], ['404 from the front door?', 'No rule fits the host name or the path.'], ['What replaces the Ingress step by step?', 'The Gateway API.']]
  },
  {
    id: '9-9', stage: 9, minutes: 60, title: 'Security: who may do what',
    goal: 'Give people and programs only the rights they need, run pods without root, and close the way to the database.',
    why: ['Karan from support needs to read logs. Today he uses the key of the administrator, and could delete the whole shop by mistake.', 'And if an attacker gets into the API, he can reach the database and everything else in the cluster. We close three doors: **rights, pods and network**.'],
    terms: [['RBAC', 'Role-Based Access Control: rights are given through roles.'], ['ServiceAccount', 'The identity of a program in the cluster.'], ['Role', 'A list of allowed actions in one namespace.'], ['ClusterRole', 'The same for the whole cluster, or as a template for many namespaces.'], ['RoleBinding', 'Connects a person or program with a role.'], ['Pod Security Standards', 'Three levels of rules for pods: `privileged`, `baseline`, `restricted`.'], ['NetworkPolicy', 'A firewall rule between pods.'], ['Least privilege', 'Give only the rights that are needed, not more.']],
    explain: [
      ['RBAC in one sentence', ['**Who** (subject) may do **what** (verb) with **which things** (resource)?', 'Verbs are `get`, `list`, `watch`, `create`, `update`, `patch`, `delete`.', 'Everything that is not allowed is forbidden. There is no rule that says "no".']],
      ['Careful with these rights', ['`secrets` with `get` or `list`: all passwords can be read.', '`pods/exec`: a door into each container.', '`create pods`: whoever may start a pod can mount all Secrets of the namespace into it.', '`*` and `cluster-admin`: only for very few people, and never for a program without a good reason.']],
      ['Programs do not need a key', ['By default, each pod gets a token for the API server. Our API never talks to it.', '`automountServiceAccountToken: false` takes it away. A thief then finds nothing.']],
      ['Safe pods', ['`runAsNonRoot`: never as root.', '`readOnlyRootFilesystem`: a thief cannot store programs.', '`allowPrivilegeEscalation: false` and `drop: ["ALL"]`: no way to more rights.', 'With a **label on the namespace**, Kubernetes refuses all pods that do not follow these rules. The level `restricted` is the strictest.']],
      ['The network is open by default', ['Each pod can reach each other pod, also in other namespaces.', 'As soon as **one** NetworkPolicy chooses a pod, only what the rules allow comes in.', 'A policy needs a network plugin that knows it. k3s can do it. In other clusters test it, because otherwise it is silently ignored.']],
      ['More layers, for later', ['Scan images (Trivy from Stage 6), sign them, and write rules with **Kyverno** or **OPA Gatekeeper**.', 'Switch on the audit log. Update the cluster often: each Kubernetes version gets repairs for about 14 months.']],
      ['What it costs: read this first', [LOCAL, 'Everything in this lesson is a part of Kubernetes, and free in each cluster. Missing security is what gets expensive: open clusters are often used to mine crypto money, and the owner pays the bill.']]
    ],
    analogy: 'A **hotel**: the key card of the cleaner opens the rooms of one floor, not the safe (RBAC). In the kitchen everyone wears gloves, or does not come in (Pod Security). And the door to the wine cellar opens only from the bar (NetworkPolicy).',
    diagram: { title: 'Three doors for a thief', type: 'layers', items: [['API server', 'RBAC: who may do what?'], ['Pod', 'No root, no writing, no token'], ['Network', 'Only the API may talk to the database'], ['Data', 'Password in a Secret, few people may read it']] },
    commandIntro: 'The whole shop runs in the namespace `shop`.',
    commands: [
      c('An identity and a role', make('k8s/rbac.yaml', F.S9_RBAC), [['ServiceAccount', 'Who?'], ['Role', 'May look at pods and read logs'], ['RoleBinding', 'Connects both']], '(no message means it worked)'),
      c('Send it', 'kubectl apply -f k8s/rbac.yaml', [['Three things', 'In one file, with `---` between them']], 'serviceaccount/support created\nrole.rbac.authorization.k8s.io/look created\nrolebinding.rbac.authorization.k8s.io/support-look created'),
      c('What may support do?', 'kubectl auth can-i list pods --as=system:serviceaccount:shop:support\nkubectl auth can-i delete pods --as=system:serviceaccount:shop:support', [['can-i', 'Asks without doing it'], ['--as', 'Play this identity. Only administrators may do that']], 'yes\nno', { fails: true, note: 'The answer `no` ends with code 1. So you can use it in scripts.' }),
      c('Prove it', 'kubectl get secrets --as=system:serviceaccount:shop:support', [['Forbidden', 'The message says who, what and where. Read it like a sentence']], 'Error from server (Forbidden): secrets is forbidden: User "system:serviceaccount:shop:support" cannot list resource "secrets" in API group "" in the namespace "shop"', { fails: true }),
      c('How strict would the rules be?', 'kubectl label namespace shop pod-security.kubernetes.io/warn=restricted\nkubectl rollout restart deployment/api', [['warn', 'Only warn, do not refuse. A good first step'], ['Warning', 'A list of all that is missing']], 'namespace/shop labeled\nWarning: would violate PodSecurity "restricted:latest": allowPrivilegeEscalation != false (container "api" must set securityContext.allowPrivilegeEscalation=false), unrestricted capabilities (container "api" must set securityContext.capabilities.drop=["ALL"]), runAsNonRoot != true (pod or container "api" must set securityContext.runAsNonRoot=true), seccompProfile (pod or container "api" must set securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost")\ndeployment.apps/api restarted', L('The order of the words can differ.')),
      c('Make the API safe', make('k8s/api.yaml', F.S9_API6), [['runAsUser: 10001', 'The number of the user `shop` in our image. Kubernetes needs a number to be sure'], ['readOnlyRootFilesystem', 'Nobody can write into the container'], ['drop: ["ALL"]', 'Gives back all special rights']], '(no message means it worked)'),
      c('Bring it in: no warning any more', 'kubectl apply -f k8s/api.yaml\nkubectl rollout status deployment/api | tail -n 1', [['configured', 'And no `Warning` before it']], 'deployment.apps/api configured\ndeployment "api" successfully rolled out'),
      c('Try to write', 'kubectl exec deployment/api -- touch /app/virus', [['Read-only file system', 'A thief cannot leave anything here']], 'touch: cannot touch \'/app/virus\': Read-only file system\ncommand terminated with exit code 1', Object.assign(L('The first line can name the pod.'), { fails: true })),
      c('Now refuse unsafe pods', 'kubectl label namespace shop pod-security.kubernetes.io/enforce=restricted\nkubectl run bad --image=alpine:3.24', [['enforce', 'Refuse them'], ['Forbidden', 'The message lists each missing line']], 'namespace/shop labeled\nError from server (Forbidden): pods "bad" is forbidden: violates PodSecurity "restricted:latest": allowPrivilegeEscalation != false (container "bad" must set securityContext.allowPrivilegeEscalation=false), unrestricted capabilities (container "bad" must set securityContext.capabilities.drop=["ALL"]), runAsNonRoot != true (pod or container "bad" must set securityContext.runAsNonRoot=true), seccompProfile (pod or container "bad" must set securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost")', Object.assign(L('The order of the words can differ.'), { fails: true })),
      c('Can a stranger reach the database?', 'kubectl run try -n default --rm -it --image=postgres:16-alpine --restart=Never -- pg_isready -h db.shop -t 3', [['-n default', 'A pod in another namespace'], ['accepting connections', 'Yes! It would still need the password, but the door is open']], 'db.shop:5432 - accepting connections\npod "try" deleted from default namespace'),
      c('Close the door', make('k8s/netpol.yaml', F.S9_NETPOL) + '\nkubectl apply -f k8s/netpol.yaml', [['podSelector', 'This rule protects the pods with `app: db`'], ['from', 'Only the API and the backup may come in'], ['5432', 'And only to this port']], 'networkpolicy.networking.k8s.io/db created'),
      c('Ask again', 'kubectl run try -n default --rm -it --image=postgres:16-alpine --restart=Never -- pg_isready -h db.shop -t 3', [['no response', 'The stranger gets no answer at all']], 'db.shop:5432 - no response\npod "try" deleted from default namespace\npod default/try terminated (Error)', Object.assign(L('The last lines can differ.'), { fails: true })),
      c('And our shop?', 'curl -s http://shop.localhost:8080/menu', [['"source": "database"', 'The API still gets in. **Always test both: what must be closed, and what must stay open**']], '{"source": "database", "items": [{"name": "masala", "price": 25}, {"name": "ginger", "price": 20}, {"name": "lemon", "price": 15}, {"name": "green", "price": 30}]}')
    ],
    errors: [
      ['"... is forbidden: User ... cannot list resource ..."', 'The role does not allow it, or the binding is in another namespace.', 'Read the sentence, and add only this one verb and resource to the role.'],
      ['"container has runAsNonRoot and image has non-numeric user (shop)"', 'Kubernetes cannot know whether the name `shop` is root.', 'Add `runAsUser: 10001`, or write the number after `USER` in the Dockerfile.'],
      ['"violates PodSecurity \\"restricted:latest\\""', 'Some lines of `securityContext` are missing.', 'The message names each one. Copy the block from this lesson.'],
      ['The Deployment is there, but it has 0 pods', 'The pods are refused, not the Deployment.', '`kubectl get events` or `kubectl describe replicaset` shows the reason.'],
      ['"Read-only file system" in the log of a program', 'It wants to write temporary files.', 'Mount an `emptyDir` at that place, for example `/tmp`.'],
      ['After a NetworkPolicy nothing finds any name', 'A rule for outgoing traffic (`Egress`) also closes DNS.', 'Allow port 53 (UDP and TCP) to `kube-system`.']
    ],
    task: { intro: 'Close the three doors, and prove that they are closed.', steps: ['Make the role for support, and test four actions with `kubectl auth can-i`: two that are allowed, and two that are not.', 'Support should also see Deployments, but not change them. Extend the role. (Deployments are in the group `apps`.)', 'Make the API safe, and switch on `enforce=restricted`.', 'Delete the pod `db-0`. Does the database start again under the strict rules? Why?', 'Add the NetworkPolicy, and test from the namespace `default` and through the shop.', 'Write a small table: door, rule, how I tested it.'], files: [['k8s/rbac.yaml', F.S9_RBAC], ['k8s/api.yaml', F.S9_API6], ['k8s/netpol.yaml', F.S9_NETPOL]], check: ['`kubectl auth can-i list secrets --as=system:serviceaccount:shop:support` says `no`.', 'A pod without `securityContext` is refused.', 'The menu still comes from the database.'] },
    fix: { scene: 'Asha has set `runAsNonRoot: true`. Now the pod does not start, although the image uses the user `shop`.', code: '$ kubectl get pods\nNAME            READY   STATUS                       RESTARTS\napi-5c7-m2x9q   0/1     CreateContainerConfigError   0\n$ kubectl describe pod api-5c7-m2x9q | tail -n 1\n  Error: container has runAsNonRoot and image has non-numeric user (shop), cannot verify user is non-root\n\n# Dockerfile\nRUN useradd --create-home --uid 10001 shop\nUSER shop\n\n# api.yaml\nsecurityContext:\n  runAsNonRoot: true', ask: 'Which line do you add in `securityContext`?', accept: [/^runAsUser:\s*10001$/], hint: 'Kubernetes wants a number. The Dockerfile knows it.', answer: 'runAsUser: 10001', why: 'Kubernetes looks only at the settings of the image. There it finds the name `shop`, and a name could also stand for root. With the number it is sure. `USER 10001` in the Dockerfile would help too.' },
    quiz: [
      q('What does a RoleBinding do?', ['It connects a person or program with a role', 'It connects two pods', 'It opens a port', 'It saves a password'], 'The role alone gives nobody a right.'),
      q('A NetworkPolicy allows only `app: api` to reach the database. What happens to other pods?', ['They get no connection', 'They get a warning', 'They are deleted', 'They need a password'], 'As soon as one policy chooses a pod, only the allowed traffic comes in.'),
      q('Why `automountServiceAccountToken: false`?', ['A thief in the pod then finds no key for the API server', 'The pod starts faster', 'The pod needs less memory', 'So that logs are smaller'], 'Our API never talks to the API server, so it needs no key.'),
      q('What is a good first step before `enforce=restricted`?', ['`warn=restricted`: see what would be refused', 'Delete all pods', 'Give everybody cluster-admin', 'Switch off RBAC'], 'You see all problems, and nothing breaks.')
    ],
    interview: [['Explain RBAC in Kubernetes.', 'A Role lists allowed verbs on resources in a namespace. A RoleBinding connects it with a user, a group or a ServiceAccount. ClusterRole and ClusterRoleBinding do the same for the whole cluster. I start with nothing and add only what is needed.'], ['How do you make a pod safe?', 'No root, a read-only file system, no privilege escalation, all capabilities dropped, no token if it is not needed, limits for memory, and a small scanned image. The namespace enforces this with Pod Security.'], ['How do you separate pods in the network?', 'With NetworkPolicies. I begin with a rule that closes all incoming traffic in the namespace, then I open single ways. I test that the allowed way works and that the forbidden one does not.']],
    docs: [doc('Using RBAC', K + 'reference/access-authn-authz/rbac/', k8s), doc('RBAC good practices', K + 'concepts/security/rbac-good-practices/', k8s), doc('Pod Security Standards', K + 'concepts/security/pod-security-standards/', k8s), doc('Network policies', K + 'concepts/services-networking/network-policies/', k8s)],
    videos: [vid('0JRbx_8O9AQ', 'Kubernetes RBAC Explained', 'Appvia', 'en'), vid('18FEA5xXBGY', 'Kubernetes Network Policies Explained', 'DevOps & AI Toolkit', 'en'), vid('5NXmbV50IxE', 'Kubernetes Course in Hindi (13 Hours) | Full Hands-On Experience', 'Kubesimplify Hindi', 'hi')],
    cards: [['How do you test a right without using it?', '`kubectl auth can-i VERB THING --as=WHO`'], ['Which right shows all passwords?', '`get` or `list` on `secrets`.'], ['The three Pod Security levels?', 'privileged, baseline, restricted.'], ['Who can reach a pod without any NetworkPolicy?', 'Every pod in the cluster.']]
  },
  {
    id: '9-10', stage: 9, minutes: 65, title: 'Helm: one package for all environments',
    goal: 'Turn your YAML files into a Helm chart, install it for the test and for the real shop, upgrade it and go back.',
    why: ['You now have many files. The test shop needs the same files with one copy, another name and no database. Copying them all is how mistakes begin.', '**Helm** makes one package with gaps for the values. One command installs all of it, one command brings back the old version.'],
    terms: [['Helm', 'The package manager for Kubernetes. Like `apt`, but for clusters.'], ['Chart', 'The package: templates and default values in one folder.'], ['Release', 'One installed copy of a chart, with its own name.'], ['Values', 'The settings that fill the gaps.'], ['Template', 'A YAML file with gaps: `{{ .Values.replicas }}`.'], ['Revision', 'Each install, upgrade or rollback gets the next number.'], ['Kustomize', 'Another way: no gaps, but small changes on top of normal YAML.']],
    explain: [
      ['The folder of a chart', ['`Chart.yaml`: name and version of the chart.', '`values.yaml`: the default values.', '`templates/`: the YAML files with gaps.', '`templates/_helpers.tpl`: small pieces that are used again and again. Files with `_` at the beginning are not sent to the cluster.']],
      ['Reading a template', ['`{{ .Values.image.tag }}` puts in a value. `{{ .Release.Name }}` is the name of the release.', '`| quote` puts quotes around it. `| nindent 4` starts a new line and moves the text 4 spaces to the right.', '`{{- if ... }} ... {{- end }}` keeps or leaves out a part. The minus sign eats the empty line before it.', '**Spaces are the most frequent fault.** So always look at the result with `helm template` first.']],
      ['Two versions in Chart.yaml', ['`version` is the version of the **package**. Raise it when a template changes.', '`appVersion` is the version of the **program** inside. It is only information.']],
      ['One command for everything', ['`helm upgrade --install NAME CHART` installs, or upgrades if it is there. Good for pipelines.', '`--rollback-on-failure` waits until all is ready, and goes back by itself if not. (In Helm 3 this was `--atomic`. You will still see it in older texts.)', 'From weak to strong: `values.yaml`, then `-f file`, then `--set`. The strongest wins.']],
      ['Helm or Kustomize?', ['**Helm** is good for packages that others install, and for many differences between environments. It has versions and a rollback.', '**Kustomize** is built into `kubectl` (`kubectl apply -k`). The files stay normal YAML, and small changes lie on top. Good for few differences.', 'Many teams use both: Helm for programs of others, Kustomize for their own.']],
      ['Charts of other people', ['You can install a whole monitoring system with one command. But you also run foreign code with many rights.', 'Read the values, fix the version with `--version`, and look at the result with `helm template` before you install it.']],
      ['What it costs: read this first', [LOCAL, 'Helm is free. But a chart can order expensive things in the cloud: load balancers and disks. Search the result for `LoadBalancer` and `PersistentVolumeClaim` before you install it.']]
    ],
    analogy: 'A chart is a **printed form for a party order**: "___ cups of tea, delivered to ___". The values are what you write into the gaps. Each filled form is a release. If the new order was wrong, you take out the old form again.',
    diagram: { title: 'One chart, two releases', type: 'board', items: [['Chart', ['templates/', 'values.yaml', 'version 0.1.0']], ['Release api in test', ['1 copy', 'test.localhost', 'no database']], ['Release api in shop', ['2 copies', 'shop.localhost', 'with database']]] },
    commandIntro: 'The shop from lesson 9 runs with plain files. We move the API into a chart. The database stays as it is.',
    commands: [
      c('Install Helm', 'curl -fsSLO https://get.helm.sh/helm-v4.3.3-linux-amd64.tar.gz\necho "6cdf79e68da335e67f615c89c9ff090ff4733dbfef5ee8fd5f93ffbdd7460656  helm-v4.3.3-linux-amd64.tar.gz" | sha256sum --check\ntar -xzf helm-v4.3.3-linux-amd64.tar.gz\nsudo install -m 0755 linux-amd64/helm /usr/local/bin/helm\nhelm version --short', [['sha256sum', 'Check first, then unpack'], ['--short', 'Only the version']], 'helm-v4.3.3-linux-amd64.tar.gz: OK\nv4.3.3+g1ab2c3d', L('The letters at the end can differ.')),
      c('The chart and its values', 'mkdir -p k8s/chart/templates\n' + make('k8s/chart/Chart.yaml', F.S9_CHART) + '\n' + make('k8s/chart/values.yaml', F.S9_VALUES), [['Chart.yaml', 'Who am I?'], ['values.yaml', 'All that can change, with a good default']], '(no message means it worked)'),
      c('A small helper', make('k8s/chart/templates/_helpers.tpl', F.S9_HELPERS), [['define', 'Gives this piece a name'], ['.Release.Name', 'The name that you choose at the install']], '(no message means it worked)'),
      c('The Deployment with gaps', make('k8s/chart/templates/deployment.yaml', F.S9_TDEPLOY), [['include ... | nindent 4', 'Puts the helper in, 4 spaces to the right'], ['if .Values.database', 'Only the real shop has a database'], ['toYaml', 'Copies a whole part of the values']], '(no message means it worked)'),
      c('Service and Ingress', make('k8s/chart/templates/service.yaml', F.S9_TSVC) + '\n' + make('k8s/chart/templates/ingress.yaml', F.S9_TING), [['if .Values.ingress.enabled', 'The whole file can be switched off'], ['required', 'Stops with your own message if the value is missing']], '(no message means it worked)'),
      c('Check it', 'helm lint k8s/chart', [['lint', 'Finds many mistakes, without a cluster']], '==> Linting k8s/chart\n[INFO] Chart.yaml: icon is recommended\n\n1 chart(s) linted, 0 chart(s) failed'),
      c('Look at the result', 'helm template api k8s/chart --show-only templates/ingress.yaml', [['template', 'Fills the gaps and prints it. Nothing is installed'], ['--show-only', 'Only this one file']], '---\n# Source: chaicart/templates/ingress.yaml\napiVersion: networking.k8s.io/v1\nkind: Ingress\nmetadata:\n  name: api\n  labels:\n    app: api\nspec:\n  ingressClassName: traefik\n  rules:\n    - host: shop.localhost\n      http:\n        paths:\n          - path: /\n            pathType: Prefix\n            backend:\n              service:\n                name: api\n                port:\n                  name: http'),
      c('The values of the test shop', make('k8s/test.yaml', F.S9_TEST), [['Only the differences', 'All other values come from `values.yaml`']], '(no message means it worked)'),
      c('Install the test shop', 'helm upgrade --install api k8s/chart -n test --create-namespace -f k8s/test.yaml --rollback-on-failure --timeout 2m', [['upgrade --install', 'Works the first time and each other time'], ['-n test', 'Another namespace, so the name `api` is free'], ['-f', 'These values win over the defaults'], ['--rollback-on-failure', 'Wait, and go back if it does not get ready']], 'Release "api" does not exist. Installing it now.\nNAME: api\nLAST DEPLOYED: Sun Dec 27 13:02:50 2026\nNAMESPACE: test\nSTATUS: deployed\nREVISION: 1\nDESCRIPTION: Install complete\nTEST SUITE: None', L('Your time is different.')),
      c('Is it there?', 'curl -s http://test.localhost:8080/health', [['"version": "test"', 'The value from `test.yaml`']], '{"status": "ok", "version": "test"}'),
      c('Now the real shop', 'helm upgrade --install api k8s/chart -n shop', [['cannot be imported', 'The old things were made by `kubectl`. Helm does not touch what is not its own. Good!']], 'Release "api" does not exist. Installing it now.\nError: unable to continue with install: Service "api" in namespace "shop" exists and cannot be imported into the current release: invalid ownership metadata; label validation error: missing key "app.kubernetes.io/managed-by": must be set to "Helm"; annotation validation error: missing key "meta.helm.sh/release-name": must be set to "api"; annotation validation error: missing key "meta.helm.sh/release-namespace": must be set to "shop"', Object.assign(L('We show only the message for the first thing. It is one long line.'), { fails: true })),
      c('Hand it over', 'kubectl delete -f k8s/ingress.yaml -f k8s/hpa.yaml -f k8s/service.yaml -f k8s/api.yaml\nhelm upgrade --install api k8s/chart -n shop --rollback-on-failure --timeout 2m | grep -E "STATUS|REVISION"\ncurl -s http://shop.localhost:8080/menu', [['delete', 'This makes a short break. In a real shop you would plan it, or give the old things the labels of Helm'], ['STATUS: deployed', 'All pods are ready']], 'ingress.networking.k8s.io "shop" deleted from shop namespace\nhorizontalpodautoscaler.autoscaling "api" deleted from shop namespace\nservice "api" deleted from shop namespace\ndeployment.apps "api" deleted from shop namespace\nSTATUS: deployed\nREVISION: 1\n{"source": "database", "items": [{"name": "masala", "price": 25}, {"name": "ginger", "price": 20}, {"name": "lemon", "price": 15}, {"name": "green", "price": 30}]}'),
      c('An upgrade', 'helm upgrade api k8s/chart -n shop --set version=festival-9 --rollback-on-failure --timeout 2m | grep REVISION\ncurl -s http://shop.localhost:8080/health', [['--set', 'One value on the command line. It is the strongest']], 'REVISION: 2\n{"status": "ok", "version": "festival-9"}'),
      c('A bad upgrade goes back by itself', 'helm upgrade api k8s/chart -n shop --set image.tag=9.9 --rollback-on-failure --timeout 30s', [['image.tag=9.9', 'This image does not exist'], ['rolled back', 'Helm has already repaired it']], 'Error: UPGRADE FAILED: release api failed, and has been rolled back due to rollback-on-failure being set: resource Deployment/shop/api not ready. status: InProgress, message: Available: 2/2\ncontext deadline exceeded', Object.assign(L('The words can differ a little.'), { fails: true })),
      c('The history', 'helm history api -n shop\nhelm list --all-namespaces', [['REVISION', 'Each step has a number'], ['failed', 'The bad try is saved too']], 'REVISION   UPDATED                    STATUS       CHART            APP VERSION   DESCRIPTION\n1          Sun Dec 27 13:02:53 2026   superseded   chaicart-0.1.0   1.0           Install complete\n2          Sun Dec 27 13:02:55 2026   superseded   chaicart-0.1.0   1.0           Upgrade complete\n3          Sun Dec 27 13:02:57 2026   failed       chaicart-0.1.0   1.0           Upgrade "api" failed: resource Deployment/shop/api not ready. status: InProgress, message: Available: 2/2\n4          Sun Dec 27 13:03:29 2026   deployed     chaicart-0.1.0   1.0           Rollback to 2\nNAME   NAMESPACE   REVISION   UPDATED                                   STATUS     CHART            APP VERSION\napi    shop        4          2026-12-27 13:03:29.000000000 +0000 UTC   deployed   chaicart-0.1.0   1.0\napi    test        1          2026-12-27 13:02:50.000000000 +0000 UTC   deployed   chaicart-0.1.0   1.0', L('Your times are different.')),
      c('Go back by hand', 'helm rollback api 1 -n shop\ncurl -s http://shop.localhost:8080/health', [['rollback api 1', 'Back to revision 1. This makes a new revision']], 'Rollback was a success! Happy Helming!\n{"status": "ok", "version": "festival-1"}')
    ],
    errors: [
      ['"nil pointer evaluating interface {}.tag"', 'A part of the values is missing, for example `image`.', 'Compare the path with `values.yaml`. Capital letters count.'],
      ['"YAML parse error on ...: error converting YAML to JSON"', 'The spaces are wrong after the gaps are filled.', '`helm template --debug` prints the result. Often the number after `nindent` is wrong.'],
      ['"exists and cannot be imported into the current release"', 'The thing was made without Helm.', 'Delete it first, or give it the labels and annotations that the message names.'],
      ['"UPGRADE FAILED: another operation ... is in progress"', 'An earlier run was stopped in the middle.', '`helm history`, then `helm rollback` to the last good revision.'],
      ['"cannot reuse a name that is still in use"', '`helm install` for a release that is there.', 'Use `helm upgrade --install`.'],
      ['A value does not arrive', 'A typing mistake in `values.yaml` or `--set`. Helm does not complain about unknown values.', 'Check with `helm get values NAME`, and with `helm template`.']
    ],
    task: { intro: 'Make the package of ChaiCart. This is the main piece of your project.', steps: ['Write the chart, and check it with `helm lint` and `helm template`.', 'Install the test shop and the real shop from the same chart.', 'Add an autoscaler to the chart: `autoscaling.enabled`, off by default. If it is on, `replicas` must not be in the Deployment.', 'Make a bad upgrade with `--rollback-on-failure`, and look at the history.', 'Remove `ingress.host` from the values, and read your own message.', 'Write a `README.md` for the chart: which values exist, and what is their default?'], files: [['k8s/chart/Chart.yaml', F.S9_CHART], ['k8s/chart/values.yaml', F.S9_VALUES], ['k8s/chart/templates/_helpers.tpl', F.S9_HELPERS], ['k8s/chart/templates/deployment.yaml', F.S9_TDEPLOY], ['k8s/chart/templates/service.yaml', F.S9_TSVC], ['k8s/chart/templates/ingress.yaml', F.S9_TING], ['k8s/test.yaml', F.S9_TEST]], check: ['`helm lint` says `0 chart(s) failed`.', '`helm list -A` shows two releases.', 'Both shops answer under their own name.'] },
    fix: { scene: 'Priya wants to give the pods a label for the team. The chart is broken since then.', code: '# templates/deployment.yaml\nmetadata:\n  name: api\n  labels:\n    {{- include "chaicart.labels" . | nindent 2 }}\nspec:\n\n$ helm template api k8s/chart --show-only templates/deployment.yaml\nmetadata:\n  name: api\n  labels:\n  app: api\nspec:', ask: 'Write the wrong line in its right form.', accept: [/^\{\{-?\s*include "chaicart\.labels" \.\s*\|\s*nindent 4\s*-?\}\}$/], hint: 'Look at the result: `app` must stand below `labels`, two spaces further to the right.', answer: '{{- include "chaicart.labels" . | nindent 4 }}', why: 'With 2 spaces, `app` is a neighbour of `labels` and not its child. So `labels` is empty, and `app` is an unknown field. `helm template` shows this at once.' },
    quiz: [
      q('What is a release?', ['An installed copy of a chart, with a name', 'The version of Kubernetes', 'A file with values', 'A new pod'], 'You can install the same chart many times, with different names or namespaces.'),
      q('`values.yaml` says 2 copies, `-f test.yaml` says 1, `--set replicas=3`. How many?', ['3', '2', '1', '6'], '`--set` is the strongest.'),
      q('How do you see the finished YAML without installing it?', ['`helm template`', '`helm list`', '`helm history`', '`helm uninstall`'], 'Do this always before the first install.'),
      q('What does `--rollback-on-failure` do?', ['It waits, and goes back if the new version does not get ready', 'It never allows an upgrade', 'It deletes the namespace', 'It makes a backup of the database'], 'In Helm 3 the same option was called `--atomic`.')
    ],
    interview: [['What is Helm, and why do teams use it?', 'A package manager for Kubernetes. A chart holds templates and default values, so one package serves all environments. It keeps revisions, so I can upgrade and roll back a whole application.'], ['How do you handle differences between test and production?', 'The same chart, with a small values file for each environment. It holds only the differences. Secrets are not in it, they come from a secret store.'], ['Helm or Kustomize?', 'Kustomize keeps normal YAML and puts small changes on top, so it is easy to read. Helm has templates, packages and versions, so it is better for sharing and for many differences. I check the result of both with a diff before I apply it.']],
    docs: [doc('Helm documentation', 'https://helm.sh/docs/', 'Helm'), doc('Install Helm', 'https://helm.sh/docs/intro/install/', 'Helm'), doc('Using Helm', 'https://helm.sh/docs/intro/using_helm/', 'Helm'), doc('Charts', 'https://helm.sh/docs/topics/charts/', 'Helm'), doc('Template guide', 'https://helm.sh/docs/chart_template_guide/getting_started/', 'Helm'), doc('Kustomize in kubectl', K + 'tasks/manage-kubernetes-objects/kustomization/', k8s), doc('kubeconform: check YAML files in a pipeline', 'https://github.com/yannh/kubeconform', 'Yann Hamon')],
    videos: [vid('w51lDVuRWuk', 'Helm and Helm Charts Explained - Helm Tutorial for Beginners', 'DevOps Journey', 'en'), vid('jr1xVETnA_E', 'Helm Tutorial for Beginners – Deploy, Upgrade and Rollback Apps in Kubernetes', 'TechOps Tutorials', 'en'), vid('12ticXUqLkE', 'Complete HELM Course for beginners (in hindi) #helm #k8s', 'techwithayushhh', 'hi')],
    cards: [['Chart or release: which one is installed?', 'The release. The chart is the package.'], ['Which command shows the filled YAML?', '`helm template NAME CHART`'], ['One command for the first and all later installs?', '`helm upgrade --install NAME CHART`'], ['Which values win?', '`--set`, then `-f file`, then `values.yaml`.']]
  },
  {
    id: '9-11', stage: 9, minutes: 65, title: 'GitOps with Argo CD',
    goal: 'Let the cluster follow your Git repository by itself, see it repair changes made by hand, and go back with `git revert`.',
    why: ['On the evening of the sale, somebody ran `kubectl scale` on the live shop, and nobody knows who or why. Next week, the same person is on holiday.', 'With **GitOps**, nobody changes the cluster by hand any more. You change a file in Git, a colleague looks at it, and the cluster follows. **Git is the truth.**'],
    terms: [['GitOps', 'The wished state lies in Git, and a program in the cluster makes it true.'], ['Argo CD', 'A widely used GitOps program. It runs inside the cluster.'], ['Application', 'A thing of Argo CD: this folder in Git belongs to that namespace.'], ['Sync', 'Bring the cluster to the state in Git.'], ['Synced / OutOfSync', 'The cluster fits Git / there is a difference.'], ['Drift', 'The cluster is no longer as it was planned.'], ['Self-heal', 'Argo CD takes back changes made by hand.'], ['Prune', 'What is deleted in Git is also deleted in the cluster.']],
    explain: [
      ['Push or pull?', ['**Push**: the pipeline has a key to the cluster and runs `helm upgrade`. If somebody steals the key, he has the cluster.', '**Pull**: a program **in** the cluster reads Git and does the work. No key leaves the cluster.', 'GitOps uses pull. The pipeline of Stage 6 only builds the image, and writes the new tag into Git.']],
      ['The four rules of GitOps', ['1. You describe the wished state, not the steps.', '2. It has versions and cannot be changed secretly: Git.', '3. A program fetches it by itself.', '4. The program compares all the time, and repairs.']],
      ['How Argo CD works', ['It looks into Git about every three minutes. A webhook or a refresh makes it quicker.', 'It fills the Helm chart itself. There is no release in `helm list`, because Argo CD uses only `helm template`.', '`automated` means: sync without a click. `prune` and `selfHeal` are off by default. You switch them on knowingly.']],
      ['Going back', ['`git revert` makes a new commit that undoes the bad one. Argo CD follows.', 'So the way back is also written down, with name, time and reason.', 'Careful: data in a database does not go back with it.']],
      ['Secrets in GitOps', ['All is in Git, **but never a readable password**. Use Sealed Secrets, SOPS or the External Secrets Operator.', 'In our lesson, the Secret `db` was made by hand and does not belong to the chart.']],
      ['Other ways', ['**Flux** does the same work with other tools, and has no big web page of its own.', 'For one small team with one cluster, a pipeline with `helm upgrade` is also fine. Say so in an interview.']],
      ['What it costs: read this first', [LOCAL, 'Argo CD is free. It needs about 1 GB of memory more. If your practice server becomes slow, use the simulated terminal for this lesson.', 'Your repository must be public, or Argo CD needs a read key for it. So before you push, check that no password is in any file.']]
    ],
    analogy: 'Git is the **recipe book** in the kitchen, and Argo CD is the **strict chef**. He tastes each pot every few minutes and compares it with the book. If a cook adds salt secretly, the chef makes it right again. If you want more salt, write it into the book.',
    diagram: { title: 'From a commit to the cluster', type: 'flow', items: [['Change', 'A pull request in Git'], ['Review', 'A colleague says yes'], ['Argo CD', 'Sees the new commit'], ['Compare', 'Git and cluster differ'], ['Sync', 'The cluster follows Git']] },
    commandIntro: 'Your project is in the public repository `chaicart` on GitHub (Stage 2). The database and the Secret run in the namespace `shop`. Replace YOUR-NAME with your GitHub name.',
    commands: [
      c('Hand over from Helm', 'helm uninstall api -n shop', [['uninstall', 'From now on, Argo CD cares for the API']], 'release "api" uninstalled'),
      c('Put the chart into Git', 'git add k8s/chart\ngit commit -q -m "Add the Helm chart"\ngit push -q\ngit ls-files k8s', [['git push', 'Only what is in Git counts from now on'], ['ls-files', 'Check: no Secret, no password']], 'k8s/chart/Chart.yaml\nk8s/chart/templates/_helpers.tpl\nk8s/chart/templates/deployment.yaml\nk8s/chart/templates/ingress.yaml\nk8s/chart/templates/service.yaml\nk8s/chart/values.yaml'),
      c('Install Argo CD', 'kubectl create namespace argocd\nkubectl apply -n argocd --server-side --force-conflicts -f https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.7/manifests/install.yaml | tail -n 3', [['v3.6.7', 'A fixed version, not `stable`'], ['--server-side', 'The files are too big for the normal way'], ['tail', 'The list is long']], 'namespace/argocd created\ndeployment.apps/argocd-repo-server serverside-applied\ndeployment.apps/argocd-server serverside-applied\nstatefulset.apps/argocd-application-controller serverside-applied', L('Your last lines can have another order.')),
      c('Wait until it works', 'kubectl wait -n argocd --for=condition=Available deployment --all --timeout=300s\nkubectl rollout status -n argocd statefulset/argocd-application-controller | tail -n 1', [['--for=condition=Available', 'All parts must be ready'], ['application-controller', 'This part compares Git and cluster']], 'deployment.apps/argocd-applicationset-controller condition met\ndeployment.apps/argocd-dex-server condition met\ndeployment.apps/argocd-notifications-controller condition met\ndeployment.apps/argocd-redis condition met\ndeployment.apps/argocd-repo-server condition met\ndeployment.apps/argocd-server condition met\nstatefulset rolling update complete 1 pods at revision argocd-application-controller-hcl8659mn...', L('The order can differ. It takes one to three minutes.')),
      c('Write the Application', make('k8s/argocd-app.yaml', F.S9_APP), [['repoURL, path', 'Where in Git?'], ['destination', 'This cluster, namespace `shop`'], ['prune, selfHeal', 'Delete what is gone in Git, and repair changes made by hand'], ['finalizers', 'If you delete the Application, its things are deleted too']], '(no message means it worked)'),
      c('Go', 'kubectl apply -f k8s/argocd-app.yaml\nsleep 20\nkubectl get application api -n argocd', [['Synced', 'The cluster is as in Git'], ['Healthy', 'And all pods are ready']], 'application.argoproj.io/api created\nNAME   SYNC STATUS   HEALTH STATUS\napi    Synced        Healthy', { note: 'Do you see `Progressing`? Wait a few seconds more.' }),
      c('The shop is open', 'curl -s http://shop.localhost:8080/health', [['festival-1', 'The value from `values.yaml` in Git']], '{"status": "ok", "version": "festival-1"}'),
      c('Somebody changes the cluster by hand', 'kubectl scale deployment/api --replicas=5\nsleep 10\nkubectl get deployment api', [['scale', 'Nobody has asked Git'], ['2/2', 'Argo CD has taken it back. This is self-heal']], 'deployment.apps/api scaled\nNAME   READY   UP-TO-DATE   AVAILABLE   AGE\napi    2/2     2            2           31s', L('For a moment you can see more pods.')),
      c('The right way: change Git', 'sed -i "s/^replicas: 2/replicas: 3/" k8s/chart/values.yaml\nsed -i "s/festival-1/festival-2/" k8s/chart/values.yaml\ngit commit -q -am "Three copies for the sale"\ngit push -q', [['-am', 'All changed files, and a message that says why']], '(no message means it worked)'),
      c('Do not wait three minutes', 'kubectl annotate application api -n argocd argocd.argoproj.io/refresh=normal\nsleep 20\nkubectl get deployment api\ncurl -s http://shop.localhost:8080/health', [['refresh=normal', 'Look into Git now']], 'application.argoproj.io/api annotated\nNAME   READY   UP-TO-DATE   AVAILABLE   AGE\napi    3/3     3            3           51s\n{"status": "ok", "version": "festival-2"}', L('Your age is different.')),
      c('Which commit runs?', "kubectl get application api -n argocd -o jsonpath='{.status.sync.revision}' | cut -c 1-7\ngit log --oneline -n 1 | cut -c 1-7", [['The same number', 'You always know exactly what runs in the shop']], '3085fd0\n3085fd0', L('Your numbers are different, but both lines are equal.')),
      c('Go back with Git', 'git revert --no-edit HEAD > /dev/null\ngit push -q\nkubectl annotate application api -n argocd argocd.argoproj.io/refresh=normal\nsleep 20\ncurl -s http://shop.localhost:8080/health', [['git revert', 'A new commit that undoes the last one'], ['festival-1', 'The old version is back, and the history shows why']], 'application.argoproj.io/api annotated\n{"status": "ok", "version": "festival-1"}'),
      c('The web page of Argo CD', "kubectl get secret argocd-initial-admin-secret -n argocd -o jsonpath='{.data.password}' | base64 --decode; echo", [['admin', 'The name for the login. This is the first password'], ['Change it', 'After the first login, and then delete this Secret']], 'your-first-password', { sample: true, note: 'Open the page with `kubectl port-forward -n argocd service/argocd-server 8443:443`, and then `https://localhost:8443`. The browser warns, because the certificate is home-made. The simulator does not have this page.' })
    ],
    errors: [
      ['`ComparisonError`: "authentication required: Repository not found"', 'The address is wrong, or the repository is private.', 'Check `repoURL`. For a private one, give Argo CD a read-only key.'],
      ['`ComparisonError`: "app path does not exist"', 'The folder is not in Git, or it is on another branch.', '`git ls-files`, and compare `path` and `targetRevision`.'],
      ['`OutOfSync`, and it stays so', 'Automatic sync is off, or something fails at each try.', '`kubectl describe application NAME -n argocd`, and read `Conditions`.'],
      ['`Synced`, but `Degraded` or `Progressing`', 'The files are in the cluster, but the pods do not get ready.', 'Look for the fault as in lesson 2: get, describe, logs.'],
      ['Your change by hand disappears', '`selfHeal` is on. This is what you wanted.', 'Change it in Git.'],
      ['"metadata.annotations: Too long" at the install', 'The normal `apply` stores the whole file in a note, and that is too big.', 'Use `--server-side`.']
    ],
    task: { intro: 'Let your cluster follow your repository. This finishes the project of this stage.', steps: ['Put the chart into your repository, and check that no password is in it.', 'Install Argo CD, and make the Application.', 'Change the number of copies in Git with a pull request. Watch how the cluster follows.', 'Scale by hand, delete the Service by hand, and see what Argo CD does.', 'Bring a bad image tag into Git. What do `Sync` and `Health` say? Do the guests feel it? Go back with `git revert`.', 'Draw the whole way: from your commit, through the pipeline of Stage 6, to the running pod.'], files: [['k8s/argocd-app.yaml', F.S9_APP]], check: ['The Application is `Synced` and `Healthy`.', 'A change in Git arrives without `kubectl` or `helm`.', 'You can explain push and pull, and name one advantage of each.'] },
    fix: { scene: 'Ravi scales the shop by hand to 6 copies. Ten seconds later there are 2 again. He tries it three times.', code: '$ kubectl scale deployment/api --replicas=6\ndeployment.apps/api scaled\n$ sleep 10; kubectl get deployment api\nNAME   READY   UP-TO-DATE   AVAILABLE   AGE\napi    2/2     2            2           3d\n\nsyncPolicy:\n  automated:\n    prune: true\n    selfHeal: true', ask: 'What is the right way to get 6 copies?', pick: ['Change `replicas` in `values.yaml` in Git, and let Argo CD sync', 'Scale more often, until it stays', 'Delete Argo CD', 'Delete the Deployment, and make it by hand'], hint: 'Who is the truth here: the cluster or Git?', answer: 'A commit with `replicas: 6`, checked by a colleague.', why: 'With `selfHeal: true`, Argo CD takes back each change that is not in Git. This is no fault, but the reason why you use it: the cluster always fits the repository, and everybody can see who changed what.' },
    quiz: [
      q('What is the truth in GitOps?', ['The Git repository', 'The cluster', 'The laptop of the boss', 'The pipeline'], 'The cluster is only a copy of what Git says.'),
      q('What is the advantage of pull over push?', ['No key of the cluster leaves the cluster', 'It is always faster', 'You need no Git', 'You need no images'], 'The program in the cluster fetches the state by itself.'),
      q('What does `prune: true` do?', ['It deletes from the cluster what was deleted in Git', 'It deletes old commits', 'It makes images smaller', 'It restarts pods at night'], 'It is off by default, because deleting is dangerous.'),
      q('How do you go back to the version before?', ['With `git revert` and a push', 'With `kubectl delete`', 'With a new cluster', 'With `docker stop`'], 'Argo CD then brings the cluster to the older state, and the history shows it.')
    ],
    interview: [['What is GitOps?', 'The wished state of the system lies in Git, and an agent in the cluster keeps the cluster equal to it. Changes are commits with a review, and going back is a revert. Changes made by hand are seen and repaired.'], ['How does Argo CD work?', 'An Application connects a folder in Git with a namespace. Argo CD renders the YAML, a Helm chart or Kustomize, compares it with the cluster, and shows Synced or OutOfSync. With automated sync, prune and self-heal it does the changes itself.'], ['How does a new image get into the cluster with GitOps?', 'The pipeline tests the code, builds and scans the image, pushes it with a fixed tag, and changes this tag in the repository with the manifests. Argo CD sees the commit and brings it in. The pipeline needs no access to the cluster.']],
    docs: [doc('Argo CD', 'https://argo-cd.readthedocs.io/en/stable/', 'Argo project'), doc('Getting started with Argo CD', 'https://argo-cd.readthedocs.io/en/stable/getting_started/', 'Argo project'), doc('Automated sync', 'https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/', 'Argo project'), doc('The principles of GitOps', 'https://opengitops.dev/', 'OpenGitOps')],
    videos: [vid('8YLsQIG2Svo', 'Introduction to Argo CD & GitOps', 'Kunal Kushwaha', 'en'), vid('c1sOAdQx91U', 'How to Use Argo CD for GitOps (Beginner-Friendly Tutorial)', 'Akuity', 'en'), vid('ZLZLheMfegM', 'ArgoCD Crash Course in Hindi | (Part-1) | ArgoCD Overview', 'techwithayushhh', 'hi'), vid('iUH0jkpRxKg', 'Lecture-1|What is GitOps |GitOps explained with ArgoCD| GitOps Introduction in Hindi #gitops #argocd', 'Technical Cloud Knowledge', 'hi')],
    cards: [['What is GitOps in one sentence?', 'Git holds the wished state, and a program in the cluster makes it true.'], ['What does OutOfSync mean?', 'The cluster is different from Git.'], ['What does `selfHeal` do?', 'It takes back changes made by hand.'], ['Rollback in GitOps?', '`git revert`, then push.']]
  }
  );
})();
