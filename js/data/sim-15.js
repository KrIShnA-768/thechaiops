/* Goals for the simulated terminal in Stage 15, and DQ.labs: the state in which each lesson's own commands start.
   ok(sim, r): r has line, out, err and code of the last command. "way" is one correct solution, used by tests.html.
   The work of pandas, scikit-learn, DVC and MLflow is done by js/sim-ml.js. sim.sage() looks into the pretend SageMaker. */
(function () {
  const F = DQ.stageFiles, dir = '/home/vagrant/shop/forecast/';
  const g = (what, tip, ok, way) => ({ do: what, tip, ok, way });
  const mine = (s, name, text, mode) => s.put(dir + name, s.F(mode || 0o644, 'vagrant', 'vagrant', text));
  const write = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text.trimEnd() + '\nEOF';
  const lab = (...parts) => s => { s.run('cd ~/shop'); parts.forEach(f => (typeof f === 'string' ? s.run(f) : f(s))); s.s.history = []; s.s.code = 0; };
  const files = o => s => Object.keys(o).forEach(n => mine(s, n, F[o[n]]));

  /* building blocks for the starting states */
  const repo = ['git config --global user.name "Asha"', 'git config --global user.email "asha@example.com"', 'git config --global init.defaultBranch main', 'git init', 'git add .', 'git commit -q -m "The shop"', 'sudo apt update', 'sudo apt install -y python3-venv jq'].join('; ');
  const box = 'mkdir -p ~/shop/forecast; cd ~/shop/forecast; python3 -m venv .venv; source .venv/bin/activate; pip install -q pandas';
  const data = s => { files({ 'make_data.py': 'S15_DATA', 'look.py': 'S15_LOOK' })(s); s.run('python make_data.py'); };
  const model = s => { s.run('pip install -q scikit-learn'); files({ 'train.py': 'S15_TRAIN', 'ask.py': 'S15_ASK' })(s); s.run('python train.py'); };
  const tested = s => { s.run('pip install -q pytest'); files({ 'requirements.txt': 'S15_REQ1', 'test_model.py': 'S15_TEST', '.gitignore': 'S15_IGNORE' })(s); s.run('git add .gitignore requirements.txt make_data.py look.py train.py ask.py test_model.py metrics.json; git commit -q -m "Add the sales forecast"'); };
  const dvc = s => s.run('pip install -q dvc; dvc init --subdir -q; dvc add -q sales.csv; dvc remote add -d store ~/dvcstore; dvc push; git add .; git commit -q -m "Data version 1"');
  const engine = 'sudo apt install -y docker.io docker-buildx; sudo usermod -aG docker vagrant', service = files({ 'app.py': 'S15_APP', 'requirements.txt': 'S15_REQ2', Dockerfile: 'S15_DOCKER' }), build = 'docker build -q -t forecast:1.0 .';
  const hub = ['ssh-keygen -t ed25519', 'sudo apt install -y gh', 'gh repo create chaicart --public', 'gh ssh-key add ~/.ssh/id_ed25519.pub', 'git remote add origin git@github.com:YOUR-NAME/chaicart.git', 'git push -u origin main'].join('; ');
  const cluster = s => {
    [['kubectl', 'https://dl.k8s.io/release/v1.37.4/bin/linux/amd64/kubectl'], ['k3d', 'https://github.com/k3d-io/k3d/releases/download/v5.9.0/k3d-linux-amd64']].forEach(([n, u]) => { s.run('curl -fsSL -o ' + n + ' ' + u + ' && sudo install -m 0755 ' + n + ' /usr/local/bin/' + n + ' && rm ' + n); });
    mine(s, 'k3d.yaml', F.S9_K3D); ['k3d cluster create --config k3d.yaml', 'rm k3d.yaml', 'kubectl create namespace shop', 'kubectl config set-context --current --namespace=shop'].forEach(x => s.run(x));
  };
  const cloud = s => { s.run('docker pull -q motoserver/moto:5.2.7; sudo snap install aws-cli --classic'); mine(s, 'cloud.sh', F.S7_CLOUD, 0o755); s.run('./cloud.sh; export AWS_PROFILE=local'); };
  const base = [repo, box, data], full = base.concat(model, tested);

  DQ.labs = Object.assign(DQ.labs || {}, {
    '15-1': lab(repo), '15-2': lab(...base), '15-3': lab(...base, model), '15-4': lab(...full), '15-5': lab(...full, dvc), '15-6': lab(...full, engine),
    '15-7': lab(...full, service, hub), '15-8': lab(...full, engine, service, build, cluster), '15-9': lab(...full), '15-10': lab(...full, engine, cloud)
  });

  const text = (s, p) => { const n = s.get(dir + p); return n && n.t !== undefined ? n.t : ''; }, was = (r, re) => re.test(r.line), num = s => { try { return JSON.parse(text(s, 'metrics.json')); } catch (e) { return {}; } };

  Object.assign(DQ.missions, {
    '15-1': { intro: 'You are in the repository of the shop. pandas is not installed yet.', setup: DQ.labs['15-1'], goals: [
      g('Make the folder `forecast` with a virtual environment, switch it on, and install pandas.', '`python3 -m venv .venv`, `source .venv/bin/activate`, `pip install pandas`', s => !!s.get(dir + '.venv/lib/python3.12/site-packages/pandas'), 'mkdir -p forecast; cd forecast; python3 -m venv .venv; source .venv/bin/activate; pip install pandas'),
      g('Write `make_data.py`, and make `sales.csv`.', 'Copy the script from the lesson, then `python make_data.py`', s => /^date,temp/.test(text(s, 'sales.csv')), write('make_data.py', F.S15_DATA) + '\npython make_data.py'),
      g('How many lines does the file have?', '`wc -l`', (s, r) => was(r, /wc/) && /\b366\b/.test(r.out), 'wc -l sales.csv'),
      g('Write `look.py`, and see how many temperatures are missing.', '`python look.py`', (s, r) => /temp\s+5/.test(r.out), write('look.py', F.S15_LOOK) + '\npython look.py'),
      g('Find the days without a temperature.', 'Two commas with nothing between them', (s, r) => was(r, /grep|awk/) && (r.out.match(/,,/g) || []).length === 5, 'grep ",," sales.csv')] },
    '15-2': { intro: 'The table is ready. Now teach the computer how much chai you sell.', setup: DQ.labs['15-2'], goals: [
      g('Install scikit-learn, write `train.py`, and train a model.', '`pip install scikit-learn`', s => num(s).model > 0 && !!text(s, 'model.joblib'), 'pip install scikit-learn; ' + write('train.py', F.S15_TRAIN) + '\npython train.py'),
      g('Write `ask.py`, and show what the model has learned.', 'Without numbers behind it', (s, r) => /temp: -\d/.test(r.out), write('ask.py', F.S15_ASK) + '\npython ask.py'),
      g('How many cups on a normal day with 35 degrees?', '`python ask.py TEMPERATURE WEEKEND FESTIVAL`', (s, r) => was(r, /ask\.py 35(\.0)? 0 0/) && /cups: \d+/.test(r.out), 'python ask.py 35 0 0'),
      g('Train a forest with 200 trees.', '`--kind` and `--trees`', (s, r) => was(r, /--kind forest/) && was(r, /--trees 200/) && /"model"/.test(r.out) && (s.s.forest = true), 'python train.py --kind forest --trees 200'),
      g('Go back to the better model.', 'Which one had the smaller error?', (s, r) => !!s.s.forest && was(r, /train\.py/) && /"model": 7\.\d/.test(r.out), 'python train.py')] },
    '15-3': { intro: 'The model works on your laptop. Make it ready for others.', setup: DQ.labs['15-3'], goals: [
      g('Write `requirements.txt` with exact versions of pandas and scikit-learn.', 'Two equal signs', s => /^pandas==\d/m.test(text(s, 'requirements.txt')) && /^scikit-learn==\d/m.test(text(s, 'requirements.txt')), write('requirements.txt', F.S15_REQ1)),
      g('Install pytest, write `test_model.py`, and make it green.', '`python -m pytest -q test_model.py`', (s, r) => was(r, /pytest/) && /\d passed/.test(r.out) && !/failed/.test(r.out), 'pip install pytest; ' + write('test_model.py', F.S15_TEST) + '\npython -m pytest -q test_model.py'),
      g('Change the limit to 5 cups, and see the red test.', '`sed -i` or `nano`', (s, r) => was(r, /pytest/) && /1 failed/.test(r.out) && (s.s.red = true), "sed -i 's/< 12/< 5/' test_model.py; python -m pytest -q test_model.py"),
      g('Bring the limit of 12 back, and test again.', 'The limit was agreed on with Meena', (s, r) => !!s.s.red && /< 12/.test(text(s, 'test_model.py')) && was(r, /pytest/) && r.code === 0, "sed -i 's/< 5/< 12/' test_model.py; python -m pytest -q test_model.py"),
      g('Write `.gitignore`, and commit the code. The model and `.venv` must stay out.', '`git ls-files` shows what is in Git', (s, r) => was(r, /git ls-files/) && /train\.py/.test(r.out) && !/joblib|\.venv/.test(r.out), write('.gitignore', F.S15_IGNORE) + '\ngit add .; git rm -q --cached sales.csv; git commit -q -m "Add the sales forecast"; git ls-files')] },
    '15-4': { intro: 'The code is in Git, the table is not. Give the table versions.', setup: DQ.labs['15-4'], goals: [
      g('Install DVC, and start it in this folder.', '`dvc init --subdir`', s => !!s.get(dir + '.dvc/config'), 'pip install dvc; dvc init --subdir'),
      g('Give `sales.csv` to DVC.', '`dvc add`', s => /md5: [0-9a-f]{32}/.test(text(s, 'sales.csv.dvc')), 'dvc add sales.csv'),
      g('Set up `~/dvcstore` as the storage, and bring the data there.', '`dvc remote add -d`, then `dvc push`', (s, r) => was(r, /dvc push/) && !!s.get('/home/vagrant/dvcstore/files/md5'), 'dvc remote add -d store ~/dvcstore; dvc push'),
      g('Delete the table and the cache, and get the table back.', '`rm -r .dvc/cache sales.csv`, then `dvc pull`', (s, r) => was(r, /dvc pull/) && /fetched/.test(r.out) && !!text(s, 'sales.csv'), 'rm -r .dvc/cache sales.csv; dvc pull'),
      g('Write the training as a stage, and run it.', '`dvc stage add -n train -d ... -o ... -M ...`, then `dvc repro`', s => /python train\.py/.test(text(s, 'dvc.yaml')) && /model\.joblib/.test(text(s, 'dvc.lock')), 'dvc stage add -n train -d train.py -d sales.csv -o model.joblib -M metrics.json python train.py; dvc repro'),
      g('Run it once more. It must do nothing.', 'The same command again', (s, r) => was(r, /dvc repro/) && /didn't change, skipping\nData/.test(r.out), 'dvc repro')] },
    '15-5': { intro: 'Three models want to win. Write everything into the lab book.', setup: DQ.labs['15-5'], goals: [
      g('Install MLflow, and show its version.', '`mlflow --version`', (s, r) => /mlflow, version 3/.test(r.out), 'pip install mlflow; mlflow --version'),
      g('Write `track.py`, and try three models.', '`python track.py`', (s, r) => /champion is version 1/.test(r.out), write('track.py', F.S15_TRACK) + '\npython track.py'),
      g('Show all runs of the experiment.', '`mlflow runs list --experiment-id 1`', (s, r) => was(r, /runs list/) && /linear-0/.test(r.out), 'mlflow runs list --experiment-id 1'),
      g('Ask the champion, without a file name.', '`champion.py`', (s, r) => /version 1 says \d+ cups/.test(r.out), write('champion.py', F.S15_CHAMPION) + '\npython champion.py'),
      g('Add a forest with 500 trees to the list in `track.py`, and run it again.', 'One more `("forest", 500)`', (s, r) => /forest +500 trees/.test(r.out), 'sed -i \'s/("forest", 200)/("forest", 200), ("forest", 500)/\' track.py; python track.py')] },
    '15-6': { intro: 'Docker runs, and `model.joblib` is ready. Give the model a door.', setup: DQ.labs['15-6'], goals: [
      g('Write `app.py`, `requirements.txt` and `Dockerfile`, and build `forecast:1.0`.', '`docker build -t forecast:1.0 .`', (s, r) => was(r, /docker build/) && r.code === 0, write('app.py', F.S15_APP) + '\n' + write('requirements.txt', F.S15_REQ2) + '\n' + write('Dockerfile', F.S15_DOCKER) + '\n' + build),
      g('Start it on port 8000, only for this computer, and ask `/health`.', '`-p 127.0.0.1:8000:8000`', (s, r) => was(r, /health/) && /"status":"ok"/.test(r.out), 'docker run -d --name forecast -p 127.0.0.1:8000:8000 forecast:1.0; sleep 5; curl -s localhost:8000/health'),
      g('How many cups on a weekend with 18 degrees?', "`curl -s --json '{...}'`", (s, r) => was(r, /predict/) && /"cups":246/.test(r.out), "curl -s --json '{\"temp\": 18, \"weekend\": true}' localhost:8000/predict"),
      g('Send an impossible temperature. The service must refuse it.', 'Try 180', (s, r) => was(r, /predict/) && /less than or equal|greater than or equal/.test(r.out), "curl -s --json '{\"temp\": 180}' localhost:8000/predict"),
      g('Prove that it does not run as root.', '`docker exec forecast id`', (s, r) => was(r, /docker (exec|inspect)/) && /10001/.test(r.out), 'docker exec forecast id')] },
    '15-7': { intro: 'The repository is on the pretend GitHub. Let it train for you.', setup: DQ.labs['15-7'], goals: [
      g('Write the workflow `model.yml`, commit it and push it.', 'It lies in `../.github/workflows/`', s => s.ci().runs.some(r => /model/.test(JSON.stringify(r.name || r.wf || r.y || ''))), 'mkdir -p ../.github/workflows; ' + write('../.github/workflows/model.yml', F.S15_FLOW) + '\ngit add ../.github .; git rm -q --cached sales.csv; git commit -q -m "Train in CI"; git push'),
      g('Wait until the run is green.', '`gh run watch`', (s, r) => was(r, /gh run/) && /✓/.test(r.out), 'gh run watch'),
      g('Load the model that the pipeline has trained.', '`gh run download --name model --dir /tmp/model`', s => !!s.get('/tmp/model/model.joblib'), 'gh run download --name model --dir /tmp/model'),
      g('Compare its numbers with yours.', '`diff metrics.json /tmp/model/metrics.json` says nothing when both are the same', (s, r) => was(r, /diff|cmp/) && was(r, /metrics\.json/) && r.code === 0, 'diff metrics.json /tmp/model/metrics.json')] },
    '15-8': { intro: 'The cluster `chai` runs, and the image `forecast:1.0` is built.', setup: DQ.labs['15-8'], goals: [
      g('Bring the image into the cluster.', '`k3d image import`', (s, r) => was(r, /image import/) && r.code === 0, 'k3d image import forecast:1.0 --cluster chai'),
      g('Write `k8s.yaml`, apply it, and wait until both copies are ready.', '`kubectl rollout status deployment/forecast`', (s, r) => was(r, /rollout status/) && /successfully rolled out/.test(r.out), write('k8s.yaml', F.S15_K8S) + '\nkubectl apply -f k8s.yaml; kubectl rollout status deployment/forecast'),
      g('Open a way in, and ask for a weekend with 18 degrees.', '`kubectl port-forward service/forecast 9000:80`, then `curl`', (s, r) => was(r, /curl/) && /"cups":246/.test(r.out), "kubectl port-forward service/forecast 9000:80; curl -s --json '{\"temp\": 18, \"weekend\": true}' localhost:9000/predict"),
      g('Run three copies.', '`kubectl scale`', (s, r) => was(r, /get (pods|deploy)/) && (/3\/3/.test(r.out) || (r.out.match(/forecast-\S+ +1\/1/g) || []).length === 3), 'kubectl scale deployment/forecast --replicas=3; kubectl rollout status deployment/forecast; kubectl get deployment forecast')] },
    '15-9': { intro: 'A coffee shop has opened next door. Does the model know that?', setup: DQ.labs['15-9'], goals: [
      g('Write `drift.py`, and check the model with the old data.', '`python drift.py sales.csv`', (s, r) => was(r, /drift\.py/) && /^OK$/m.test(r.out), write('drift.py', F.S15_DRIFT) + '\npython drift.py sales.csv'),
      g('Make the new days, and see the alarm.', '`new_days.py`, then `drift.py new_days.csv`', (s, r) => /ALARM/.test(r.out) && r.code === 1, write('new_days.py', F.S15_NEW) + '\npython new_days.py; python drift.py new_days.csv'),
      g('Train a challenger. It must win.', '`python retrain.py new_days.csv`', (s, r) => /the new model takes over/.test(r.out), write('retrain.py', F.S15_RETRAIN) + '\npython retrain.py new_days.csv'),
      g('Prove that the old model is still there.', '`ls`', (s, r) => was(r, /^ls/) && /model-old\.joblib/.test(r.out), 'ls'),
      g('Bring the old model back, as if the coffee shop had closed.', '`cp model-old.joblib model.joblib`, then ask it for 18 degrees on a weekend', (s, r) => was(r, /ask\.py/) && /cups: 246/.test(r.out), 'cp model-old.joblib model.joblib; python ask.py 18 1 0')] },
    '15-10': { intro: 'The pretend AWS runs. Nothing here can cost money.', setup: DQ.labs['15-10'], goals: [
      g('Pack the model as `model.tar.gz`, and bring it into a new bucket.', '`tar -czf`, `aws s3 mb`, `aws s3 cp`', (s, r) => was(r, /s3 (cp|ls)/) && /model\.tar\.gz/.test(r.out), 'tar -czf model.tar.gz model.joblib; aws s3 mb s3://chaicart-models; aws s3 cp model.tar.gz s3://chaicart-models/forecast/1.0/model.tar.gz'),
      g('Create the model `forecast-1-0`.', '`aws sagemaker create-model`', s => !!s.sage().model['forecast-1-0'], 'aws sagemaker create-model --model-name forecast-1-0 --execution-role-arn arn:aws:iam::123456789012:role/forecast --primary-container Image=123456789012.dkr.ecr.ap-south-1.amazonaws.com/forecast:1.0,ModelDataUrl=s3://chaicart-models/forecast/1.0/model.tar.gz'),
      g('Start the endpoint `forecast`.', 'First the configuration, then the endpoint', s => !!s.sage().end.forecast, 'aws sagemaker create-endpoint-config --endpoint-config-name forecast-1-0 --production-variants VariantName=main,ModelName=forecast-1-0,InstanceType=ml.t2.medium,InitialInstanceCount=1; aws sagemaker create-endpoint --endpoint-name forecast --endpoint-config-name forecast-1-0'),
      g('Stop the costs, and prove it.', '`delete-endpoint`, then `list-endpoints`', (s, r) => was(r, /list-endpoints/) && !Object.keys(s.sage().end).length, 'aws sagemaker delete-endpoint --endpoint-name forecast; aws sagemaker list-endpoints'),
      g('Delete the bucket too.', '`aws s3 rb ... --force`', (s, r) => was(r, /s3 rb/) && r.code === 0, 'aws s3 rb s3://chaicart-models --force')] }
  });
})();
