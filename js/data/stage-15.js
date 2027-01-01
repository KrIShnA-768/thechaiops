/* Stage 15: MLOps, the second career path.
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only.
   All scripts ran on Ubuntu 24.04 with Python 3.12, pandas 3.1.2, scikit-learn 1.10.0, DVC 3.68.0, MLflow 3.19.0, FastAPI 0.170.6, Docker and k3d, on 30 December 2026.
   DQ.labs (in sim-15.js) prepares the simulator for each lesson. tests.html runs the commands and compares the output. */
(function () {
  const c = (goal, cmd, parts, out, more) => Object.assign({ os: 'all', goal, cmd, parts, out }, more);
  const q = (question, o, w) => ({ q: question, o, w });
  const L = note => ({ sample: true, check: true, note }), bad = note => Object.assign(note ? L(note) : {}, { fails: true });
  const doc = (title, url, by) => ({ title, url, by });
  const vid = (id, title, teacher, lang, note) => ({ id, title, teacher, lang, note });
  const NONE = '(no message means it worked)', WF = '../.github/workflows/model.yml';

  const F = {
    S15_DATA: `"""Makes one year of sales for ChaiCart. All numbers are invented."""
import csv
import math
import random
from datetime import date, timedelta

random.seed(7)

with open("sales.csv", "w", newline="") as f:
    out = csv.writer(f, lineterminator="\\n")
    out.writerow(["date", "temp", "weekend", "festival", "cups"])
    for n in range(365):
        day = date(2026, 1, 1) + timedelta(days=n)
        temp = round(27 + 7 * math.sin((n - 80) / 58) + random.gauss(0, 2), 1)
        weekend = int(day.weekday() >= 5)
        festival = int(random.random() < 0.05)
        cups = 200 - 5 * (temp - 20) + 40 * weekend + 90 * festival
        cups = round(cups + random.gauss(0, 9))
        if n % 80 == 40:
            temp = ""  # the thermometer was broken
        out.writerow([day, temp, weekend, festival, cups])
print("sales.csv is ready")
`,
    S15_LOOK: `import pandas as pd

sales = pd.read_csv("sales.csv")
print("rows and columns:", sales.shape)
print("empty cells:")
print(sales.isna().sum())
print()
print("cups on a normal day and on the weekend:")
print(sales.groupby("weekend")["cups"].mean().round(1))
print()
print("cups and temperature move together:", round(sales["cups"].corr(sales["temp"]), 2))
`,
    S15_TRAIN: `"""Learns how many cups ChaiCart sells on a day."""
import argparse
import json

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

FEATURES = ["temp", "weekend", "festival"]


def load(path):
    return pd.read_csv(path).dropna()


def split(sales):
    """The old days are for learning, the newest days are for the test."""
    cut = int(len(sales) * 0.8)
    return sales[:cut], sales[cut:]


def make_model(kind, trees):
    if kind == "forest":
        return RandomForestRegressor(n_estimators=trees, random_state=1)
    return LinearRegression()


def error(model, days):
    return round(float(mean_absolute_error(days["cups"], model.predict(days[FEATURES]))), 1)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--data", default="sales.csv")
    p.add_argument("--kind", choices=["linear", "forest"], default="linear")
    p.add_argument("--trees", type=int, default=50)
    a = p.parse_args()

    old, new = split(load(a.data))
    model = make_model(a.kind, a.trees).fit(old[FEATURES], old["cups"])
    guess = round(float((new["cups"] - old["cups"].mean()).abs().mean()), 1)
    result = {"days": len(old), "simple_guess": guess, "model": error(model, new)}

    joblib.dump(model, "model.joblib")
    with open("metrics.json", "w") as f:
        json.dump(result, f)
    print(json.dumps(result))
`,
    S15_ASK: `"""Asks the model: python ask.py TEMPERATURE WEEKEND FESTIVAL"""
import sys

import joblib
import pandas as pd

from train import FEATURES

model = joblib.load("model.joblib")
if len(sys.argv) == 4:
    day = pd.DataFrame([[float(x) for x in sys.argv[1:]]], columns=FEATURES)
    print("cups:", round(model.predict(day)[0]))
else:
    print("start with", round(model.intercept_, 1), "cups")
    for name, weight in zip(FEATURES, model.coef_):
        print(f"{name}: {weight:+.1f}")
`,
    S15_REQ1: `pandas==3.1.2
scikit-learn==1.10.0
`,
    S15_REQ2: `fastapi==0.170.6
pandas==3.1.2
scikit-learn==1.10.0
uvicorn==0.58.0
`,
    S15_IGNORE: `.venv/
__pycache__/
.pytest_cache/
model.joblib
model-old.joblib
mlflow.db
mlruns/
`,
    S15_TEST: `import joblib
import pandas as pd

from train import FEATURES, error, load, split

sales = load("sales.csv")
model = joblib.load("model.joblib")


def cups(temp, weekend=0, festival=0):
    return model.predict(pd.DataFrame([[temp, weekend, festival]], columns=FEATURES))[0]


def test_data_is_possible():
    assert len(sales) > 300
    assert sales["temp"].between(-10, 55).all()
    assert (sales["cups"] >= 0).all()


def test_model_is_good_enough():
    assert error(model, split(sales)[1]) < 12


def test_model_makes_sense():
    assert cups(15) > cups(35)              # cold days sell more chai
    assert cups(25, festival=1) > cups(25)  # festivals too
`,
    S15_TRACK: `"""Tries three models and writes everything down in MLflow."""
import mlflow
import mlflow.sklearn

from train import FEATURES, error, load, make_model, split

mlflow.set_tracking_uri("sqlite:///mlflow.db")
mlflow.set_experiment("chai-sales")
old, new = split(load("sales.csv"))

best = None
for kind, trees in [("linear", 0), ("forest", 10), ("forest", 200)]:
    with mlflow.start_run(run_name=f"{kind}-{trees}") as run:
        model = make_model(kind, trees).fit(old[FEATURES], old["cups"])
        mae = error(model, new)
        mlflow.log_params({"kind": kind, "trees": trees})
        mlflow.log_metric("mae", mae)
        info = mlflow.sklearn.log_model(model, name="model", serialization_format="cloudpickle")
        print(f"{kind:7} {trees:4} trees: {mae} cups wrong")
        if best is None or mae < best[0]:
            best = (mae, info.model_uri)

version = mlflow.register_model(best[1], "chai-sales").version
mlflow.MlflowClient().set_registered_model_alias("chai-sales", "champion", version)
print("champion is version", version)
`,
    S15_CHAMPION: `"""Loads the model that has the name tag "champion"."""
import mlflow
import pandas as pd

from train import FEATURES

mlflow.set_tracking_uri("sqlite:///mlflow.db")
version = mlflow.MlflowClient().get_model_version_by_alias("chai-sales", "champion")
model = mlflow.sklearn.load_model("models:/chai-sales@champion")
day = pd.DataFrame([[18.0, 1, 0]], columns=FEATURES)
print("version", version.version, "says", round(model.predict(day)[0]), "cups")
`,
    S15_APP: `"""Answers the question: how many cups will we sell?"""
import joblib
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, Field

VERSION = "1.0"
app = FastAPI()
model = joblib.load("model.joblib")


class Day(BaseModel):
    temp: float = Field(ge=-10, le=55)
    weekend: bool = False
    festival: bool = False


@app.get("/health")
def health():
    return {"status": "ok", "model": VERSION}


@app.post("/predict")
def predict(day: Day):
    row = pd.DataFrame([{"temp": day.temp, "weekend": int(day.weekend), "festival": int(day.festival)}])
    return {"cups": max(0, round(float(model.predict(row)[0]))), "model": VERSION}
`,
    S15_DOCKER: `FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py model.joblib ./
USER 10001
EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
`,
    S15_FLOW: `name: model
on:
  push:
    paths: ["forecast/**", ".github/workflows/model.yml"]
  pull_request:
  schedule:
    - cron: "0 3 * * 1"

permissions:
  contents: read

defaults:
  run:
    working-directory: forecast

jobs:
  train:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: "3.12"
      - run: pip install -r requirements.txt
      - run: pip install pytest
      - run: python make_data.py
      - run: python train.py
      - run: python -m pytest -q test_model.py
      - uses: actions/upload-artifact@v7
        with:
          name: model
          path: |
            forecast/model.joblib
            forecast/metrics.json
`,
    S15_K8S: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: forecast
spec:
  replicas: 2
  selector:
    matchLabels:
      app: forecast
  template:
    metadata:
      labels:
        app: forecast
    spec:
      containers:
        - name: api
          image: forecast:1.0
          ports:
            - containerPort: 8000
          readinessProbe:
            httpGet:
              path: /health
              port: 8000
          resources:
            requests:
              cpu: 100m
              memory: 200Mi
            limits:
              memory: 400Mi
          securityContext:
            runAsNonRoot: true
            allowPrivilegeEscalation: false
---
apiVersion: v1
kind: Service
metadata:
  name: forecast
spec:
  selector:
    app: forecast
  ports:
    - port: 80
      targetPort: 8000
`,
    S15_NEW: `"""Makes 60 new days. A coffee shop has opened next door, so we sell less."""
import csv
import random
from datetime import date, timedelta

random.seed(3)

with open("new_days.csv", "w", newline="") as f:
    out = csv.writer(f, lineterminator="\\n")
    out.writerow(["date", "temp", "weekend", "festival", "cups"])
    for n in range(60):
        day = date(2027, 1, 1) + timedelta(days=n)
        temp = round(random.gauss(21, 2), 1)
        weekend = int(day.weekday() >= 5)
        festival = int(random.random() < 0.05)
        cups = 140 - 5 * (temp - 20) + 40 * weekend + 90 * festival
        out.writerow([day, temp, weekend, festival, round(cups + random.gauss(0, 9))])
print("new_days.csv is ready")
`,
    S15_DRIFT: `"""Compares the newest days with the days that the model has learned from."""
import sys

import joblib

from train import error, load, split

LIMIT = 1.5  # an error 1.5 times as big as in the test is too much

model = joblib.load("model.joblib")
before = error(model, split(load("sales.csv"))[1])
fresh = load(sys.argv[1])
now = error(model, fresh)
change = round(fresh["temp"].mean() - load("sales.csv")["temp"].mean(), 1)

print(f"error in the test: {before} cups, error now: {now} cups")
print(f"temperature: {change:+} degrees compared with the training")
if now > before * LIMIT:
    print("ALARM: the model does not fit any more")
    sys.exit(1)
print("OK")
`,
    S15_RETRAIN: `"""Trains a new model with the newest days. It replaces the old one only if it is better."""
import sys

import joblib

from train import FEATURES, error, load, make_model

days = load(sys.argv[1])
learn, test = days[:-20], days[-20:]

champion = joblib.load("model.joblib")
challenger = make_model("linear", 0).fit(learn[FEATURES], learn["cups"])
old, new = error(champion, test), error(challenger, test)
print(f"old model: {old} cups wrong, new model: {new} cups wrong")

if new < old:
    joblib.dump(champion, "model-old.joblib")
    joblib.dump(challenger, "model.joblib")
    print("the new model takes over, the old one is kept")
else:
    print("the old model stays")
`
  };
  DQ.stageFiles = Object.assign(DQ.stageFiles || {}, F);
  const make = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text.trimEnd() + '\nEOF';
  const FREE = '**Everything in this lesson is free** and runs on your own computer. You need no account and no graphics card.';
  const WHERE = 'You are in the folder `~/shop/forecast`, and the box of Python packages is on: `source .venv/bin/activate`.';
  const SIM = 'The simulator has no real pandas or scikit-learn. It knows the scripts of these lessons and calculates the same numbers. Your own scripts need your practice server.';

  DQ.lessons.push(
  { id: '15-1', stage: 15, minutes: 50, title: 'Look at the data first: Python and pandas',
    goal: 'Load a table with Python, find holes in it, and read three facts out of it.',
    why: ['Every evening Meena throws away chai, or she has too little. "If I knew how much we sell tomorrow!" You have the sales of one year. A program could learn from them.', 'But a program that learns from bad data gives bad answers. So the first step is always the same: **look at the data**.'],
    terms: [['Data set', 'A collection of examples. Here: one row for each day.'], ['CSV', 'A simple text file with a table. Commas stand between the columns.'], ['pandas', 'The most used Python package for tables.'], ['DataFrame', 'A table in pandas, with named columns.'], ['Missing value', 'An empty cell. pandas shows it as `NaN`.'], ['Correlation', 'A number from -1 to 1. It says whether two columns go up and down together.'], ['Virtual environment', 'A box for the Python packages of one project. You know it from Stage 4.']],
    explain: [
      ['What is in our table?', ['**date**: the day.', '**temp**: how warm it was.', '**weekend** and **festival**: 1 means yes, 0 means no.', '**cups**: how many cups we sold. This is what we want to know for tomorrow.', 'The numbers are invented, by a small script. So you can practise without the data of real people.']],
      ['Three questions for every new table', ['**How big is it?** 365 rows are little, but enough for a first try.', '**What is missing?** Five times the thermometer was broken.', '**Does it make sense?** No day with minus 5 cups, no 90 degrees.']],
      ['What to do with holes?', ['Take the row out, if there are only a few. We do this.', 'Or fill it with a sensible value, for example the mean of the days around it.', 'Never fill in 0 without thinking. 0 degrees is a real temperature, and the program would believe it.']],
      ['Moving together is not the reason', ['Cups and temperature have -0.65: the warmer it is, the less chai we sell. That makes sense.', 'But two things can also move together by chance, or because of a third one. Ice cream and sunburn go up together, but ice cream does not burn the skin.']],
      ['What it costs: read this first', [FREE, SIM]]
    ],
    analogy: 'Before you cook, you look into the **vegetable basket**. You take out the rotten tomato, and you see that there are no onions. Nobody starts the fire first and looks afterwards.',
    diagram: { title: 'From the table to the first facts', type: 'flow', items: [['CSV file', 'One row for each day'], ['Load', 'pandas makes a table'], ['Check', 'How big? What is missing?'], ['Group', 'Weekend against normal day'], ['Facts', 'Now you may start to learn']] },
    commandIntro: 'You are in the folder `shop` of your ChaiCart repository.',
    commands: [
      c('Make a folder and a box for the packages', 'mkdir -p forecast && cd forecast\npython3 -m venv .venv\nsource .venv/bin/activate\npip install -q pandas', [['forecast', 'All files of this stage live here'], ['venv', 'Our packages do not touch the rest of the computer'], ['source', 'Switches the box on. Do it again in each new terminal']], NONE, L('Your pip may print another line, or nothing.')),
      c('Make the data', make('make_data.py', F.S15_DATA) + '\npython make_data.py', [['random.seed(7)', 'The same "random" numbers each time. So your table is like ours'], ['csv.writer', 'Writes the table'], ['temp = ""', 'On purpose: real data has holes too']], 'sales.csv is ready'),
      c('Look at the first lines', 'head -n 4 sales.csv', [['head', 'You need no pandas to look into a CSV file']], 'date,temp,weekend,festival,cups\n2026-01-01,19.6,0,0,207\n2026-01-02,22.4,0,0,193\n2026-01-03,22.4,1,1,322'),
      c('Ask your three questions', make('look.py', F.S15_LOOK) + '\npython look.py', [['read_csv', 'Loads the file as a table'], ['isna().sum()', 'Counts the empty cells in each column'], ['groupby("weekend")', 'Makes one group for 0 and one for 1'], ['corr', 'Do both move together?']], 'rows and columns: (365, 5)\nempty cells:\ndate        0\ntemp        5\nweekend     0\nfestival    0\ncups        0\ndtype: int64\n\ncups on a normal day and on the weekend:\nweekend\n0    170.6\n1    209.1\nName: cups, dtype: float64\n\ncups and temperature move together: -0.65'),
      c('Find the days with holes', 'grep -n ",," sales.csv', [['",,"', 'Two commas with nothing between them'], ['-n', 'Shows the number of the line']], '42:2026-02-10,,0,0,201\n122:2026-05-01,,0,0,148\n202:2026-07-20,,0,0,136\n282:2026-10-08,,0,0,179\n362:2026-12-27,,1,0,249')
    ],
    errors: [
      ["ModuleNotFoundError: No module named 'pandas'", 'The box is off, or the package is not installed.', '`source .venv/bin/activate`, then `pip install pandas`.'],
      ["FileNotFoundError: [Errno 2] No such file or directory: 'sales.csv'", 'You are in another folder.', '`pwd`, then go to the folder with the file.'],
      ['error: externally-managed-environment', 'You try to install into the Python of the system.', 'Make a virtual environment first. Do not use `--break-system-packages`.'],
      ["KeyError: 'temp'", 'The column has another name, perhaps with a space.', 'Look at `sales.columns`, or at the first line of the file.'],
      ['The numbers are texts, and cannot be added', 'One cell has a word in it, such as "unknown".', '`sales.dtypes` shows the kind of each column. Find the cell and repair it.']
    ],
    task: { intro: 'Get to know the table like a new colleague.', steps: ['Make `sales.csv` and run `look.py`.', 'Add one line to `look.py`: how many cups on a festival day, and on a day without?', 'Which day had the most cups? Try `sales.nlargest(3, "cups")`.', 'Put a wrong value into a copy of the file, for example 500 degrees. Which line of your script would show it? `sales.describe()` helps.', 'Write three sentences for Meena: what do we already know?'], files: [['make_data.py', F.S15_DATA], ['look.py', F.S15_LOOK]], check: ['I know how many rows and holes the table has.', 'I found a wrong value with my own check.', 'My three sentences have no technical words.'] },
    fix: { scene: 'Ravi fills the holes in the temperature. After that, the program thinks that five days were icy.', code: 'sales["temp"] = sales["temp"].fillna(0)', ask: 'What is a better idea?', pick: ['Take out the five rows, or fill in the mean of the days around', 'Fill in 100', 'Delete the column temp', 'Fill in the number of cups'], hint: 'What does 0 mean for a thermometer?', answer: '`sales = sales.dropna()` for a few rows, or `sales["temp"].interpolate()` for the value between the days around.', why: '0 is a real temperature. The program would learn from five days that never happened.' },
    quiz: [
      q('What do you do first with a new table?', ['Look: size, holes, strange values', 'Train a big model', 'Put it into Kubernetes', 'Delete all rows with 0'], 'Bad data gives bad answers.'),
      q('What does `isna().sum()` show?', ['The number of empty cells in each column', 'The sum of all cups', 'The number of files', 'The biggest value'], 'Here: five empty temperatures.'),
      q('Cups and temperature have a correlation of -0.65. What does this mean?', ['When it is warmer, we mostly sell less', 'When it is warmer, we mostly sell more', '65 days are missing', 'The program is 65% right'], 'The minus means: in opposite directions.'),
      q('Why does the script use `random.seed(7)`?', ['So that everybody gets the same numbers', 'So that it is faster', 'To protect the data', 'To make 7 rows'], 'Results that can be repeated are important in this whole stage.')
    ],
    interview: [['How do you check new data?', 'Number of rows, types of the columns, missing values, smallest and largest values, double rows, and whether the values make sense. I write these checks as a script or test, so they run each time.'], ['What is the difference between correlation and cause?', 'Correlation says that two things move together. It does not say that one makes the other. There can be a third reason, or chance.'], ['How do you handle missing values?', 'First I ask why they are missing. Then I drop a few rows, or fill them with a sensible value, and I write down what I did. The live system must do exactly the same.']],
    docs: [doc('10 minutes to pandas', 'https://pandas.pydata.org/docs/user_guide/10min.html', 'pandas'), doc('Working with missing data', 'https://pandas.pydata.org/docs/user_guide/missing_data.html', 'pandas')],
    videos: [vid('EXIgjIBu4EU', 'Learn Pandas in 30 Minutes - Python Pandas Tutorial', 'Tech With Tim', 'en'), vid('E9WGC0SLPVs', 'Python Pandas Full Course in Hindi (2027) | Pandas Tutorial for Beginners', 'CodeWithHarry', 'hi')],
    cards: [['What is a DataFrame?', 'A table in pandas, with named columns.'], ['Three questions for a new table?', 'How big? What is missing? Does it make sense?'], ['What does a correlation of -0.65 say?', 'When one goes up, the other mostly goes down. It does not say why.'], ['Why not fill holes with 0?', '0 is a real value. The model would learn something wrong.']]
  },

  { id: '15-2', stage: 15, minutes: 55, title: 'Your first model: how much chai tomorrow?',
    goal: 'Train a small model, test it honestly, and explain what it has learned.',
    why: ['You could write rules: "On the weekend 40 cups more." But how much exactly? And 5 or 6 cups less for each degree?', 'In **machine learning** you do not write the numbers. You show the examples, and the program finds the numbers itself.'],
    terms: [['Machine learning (ML)', 'A program finds rules in examples, instead of getting them from a person.'], ['Model', 'The result of learning: a file with numbers that can answer a question.'], ['Training', 'The program looks at the examples, and sets its numbers.'], ['Feature', 'What the model gets to see: temperature, weekend, festival.'], ['Target (label)', 'What it shall say: the number of cups.'], ['Test data', 'Examples that the model has never seen. Only they show how good it is.'], ['MAE', 'Mean absolute error: how far off are we on average? Here in cups.'], ['Overfitting', 'The model has learned the examples by heart, but fails with new ones.'], ['Baseline', 'The simplest possible answer. A model must be better than this.']],
    explain: [
      ['Two kinds of questions', ['**How much?** A number, such as cups, price or minutes. This is called regression. We do this.', '**Which one?** A group, such as "spam or not", "which kind of tea". This is called classification.', 'Both learn from examples with the right answer. This is supervised learning.']],
      ['Why we hide the newest days', ['Nobody can test a pupil with the questions that he has already seen, together with the answers.', 'So the first 80% of the days are for learning, and the newest 20% only for the test.', 'With things in time, always test with the **newest** days. If you mix them, the model looks into the future, and seems better than it is.']],
      ['Is 7.5 good?', ['The model is wrong by 7.5 cups on average. Alone, this number says nothing.', 'Compare it with a simple guess: "always the average of last year". This one is wrong by 35.7 cups.', 'So the model helps. If it were not better than the simple guess, you would not need it.']],
      ['Bigger is not better', ['`LinearRegression` draws a straight line. A **random forest** asks many small decision trees.', 'Here the forest is worse: 9.0 cups. Our data really follows a straight line, and the forest learns the noise too.', 'Start simple. A simple model is faster, cheaper, and you can explain it.']],
      ['What it costs: read this first', [FREE, SIM, 'Never open a file `.joblib` or `.pkl` from a stranger. It can run any code on your computer.']]
    ],
    analogy: 'The old **tea seller at the station**. He looks at the sky, sees that it is Sunday, and puts on 240 cups. He never made a table. He has seen a thousand days. A model does the same, but it can only know what was in its days.',
    diagram: { title: 'Learn with old days, test with new ones', type: 'flow', items: [['Sales', '360 good days'], ['Old days', '288 for learning'], ['Model', 'Finds its numbers'], ['New days', '72 for the test'], ['Error', '7.5 cups on average']] },
    commandIntro: WHERE,
    commands: [
      c('Install scikit-learn', 'pip install -q scikit-learn', [['scikit-learn', 'The most used package for classic machine learning. Its name in the code is `sklearn`']], NONE, L('Your pip may print another line, or nothing.')),
      c('Write the training, and run it', make('train.py', F.S15_TRAIN) + '\npython train.py', [['FEATURES', 'What the model may see'], ['split', 'Old days for learning, new days for the test'], ['.fit(...)', 'Here it learns. This takes a moment, not a day'], ['mean_absolute_error', 'How many cups are we wrong on average?'], ['joblib.dump', 'Saves the model as a file']], '{"days": 288, "simple_guess": 35.7, "model": 7.5}'),
      c('What has it learned?', make('ask.py', F.S15_ASK) + '\npython ask.py', [['start with 296.1', 'The number of cups at 0 degrees'], ['temp: -4.9', 'For each degree more, about 5 cups less'], ['weekend: +38.5', 'On Saturday and Sunday, about 38 cups more']], 'start with 296.1 cups\ntemp: -4.9\nweekend: +38.5\nfestival: +93.4'),
      c('Ask for tomorrow', 'python ask.py 18 1 0\npython ask.py 35 0 0', [['18 1 0', '18 degrees, weekend, no festival'], ['35 0 0', 'A hot normal day']], 'cups: 246\ncups: 125'),
      c('Try a more complicated model', 'python train.py --kind forest', [['--kind forest', 'A random forest with 50 trees'], ['9.0', 'More complicated, but worse. That happens often']], '{"days": 288, "simple_guess": 35.7, "model": 9.0}'),
      c('Go back to the simple one', 'python train.py', [['model.joblib', 'Is written again. The simple model is now in the file']], '{"days": 288, "simple_guess": 35.7, "model": 7.5}')
    ],
    errors: [
      ["ModuleNotFoundError: No module named 'sklearn'", 'The package has another name than in the code.', '`pip install scikit-learn`'],
      ['ValueError: Input X contains NaN', 'There are still holes in the table.', '`dropna()` before the training, as in `load`.'],
      ['The model is nearly perfect in the test', 'The test days were also in the training, or a feature already knows the answer.', 'Look at your split. Ask for each feature: do I know it **before** the day?'],
      ['The model is good in the training and bad in the test', 'Overfitting.', 'Simpler model, fewer features, or more data.'],
      ['InconsistentVersionWarning', 'The model was saved with another version of scikit-learn.', 'Use the same version for training and for running. Write it into `requirements.txt`.']
    ],
    task: { intro: 'Play with the model, until you can explain it.', steps: ['Run the training and write down the three numbers.', 'Calculate the cups for 18 degrees on a weekend by hand, with the numbers of `ask.py`. Do you get the same?', 'Ask for 60 degrees. Why is the answer nonsense?', 'Take the feature `festival` out of the list. How much worse is it?', 'Test with the oldest days in place of the newest. What changes?', 'Explain to a friend in two minutes what the model does. No technical words.'], files: [['train.py', F.S15_TRAIN], ['ask.py', F.S15_ASK]], check: ['My own calculation is the same as the answer of the model.', 'I can say why the test days are secret.', 'I know what the simple guess is.'] },
    fix: { scene: 'Asha is happy: "My model is wrong by only 0.4 cups!" Then you see her list of features.', code: 'FEATURES = ["temp", "weekend", "festival", "money_of_the_day"]', ask: 'What is wrong?', pick: ['The money of the day is only known when the day is over', 'Four features are too many', 'The names must be in capital letters', '0.4 is not allowed'], hint: 'What do you know on the evening before?', answer: 'Take out `money_of_the_day`. It already contains the answer.', why: 'This is called data leakage. In the test the model looks wonderful. In real life the number is not there yet.' },
    quiz: [
      q('What is a model in machine learning?', ['The result of learning: numbers that can answer a question', 'A drawing of the shop', 'The table with the sales', 'A fast computer'], 'Our model is a small file.'),
      q('Why do you test with days that the model has not seen?', ['Only this shows whether it also works with new days', 'It is faster', 'The old days are wrong', 'Python wants it so'], 'Otherwise you only test its memory.'),
      q('The model is wrong by 7.5 cups, the simple guess by 35.7. What do you say?', ['The model helps', 'The model is useless', 'The simple guess is better', 'Both are the same'], 'Always compare with the simplest answer.'),
      q('What is overfitting?', ['Good with the known examples, bad with new ones', 'The file is too big', 'The computer is too slow', 'There are no examples'], 'Learned by heart, but not understood.')
    ],
    interview: [['Explain training and test data.', 'The model learns with one part. I measure it with another part that it has never seen. With data in time, the test part is the newest one, so the model cannot look into the future.'], ['What is data leakage?', 'A feature contains the answer, or something that is not known at the time of the question. The test looks great, and in production the model fails.'], ['How do you know that a model is good enough?', 'I compare it with a simple baseline, and I ask the business what an error costs. Before the test we agree on a limit.']],
    docs: [doc('Getting started', 'https://scikit-learn.org/stable/getting_started.html', 'scikit-learn'), doc('Common pitfalls and recommended practices', 'https://scikit-learn.org/stable/common_pitfalls.html', 'scikit-learn'), doc('Datasets, generalization, and overfitting', 'https://developers.google.com/machine-learning/crash-course/overfitting', 'Google')],
    videos: [vid('8jazNUpO3lQ', 'Machine Learning Tutorial Python - 2: Linear Regression Single Variable', 'codebasics', 'en'), vid('kewNp0b_O9E', 'Train Test Split in Machine Learning 🔥 | 80/20 Rule Explained with Python | ML Series #12 In Hindi', '​Analytics To AI', 'hi')],
    cards: [['Feature and target?', 'Feature: what the model sees. Target: what it shall say.'], ['Why keep test data secret?', 'Only new examples show how good the model really is.'], ['What is a baseline?', 'The simplest answer. A model must beat it.'], ['What is overfitting?', 'Learned by heart: good with old examples, bad with new ones.']]
  },

  { id: '15-3', stage: 15, minutes: 50, title: 'What MLOps is, and a training that anyone can repeat',
    goal: 'Explain the life of a model, and make your training repeatable and tested.',
    why: ['Two weeks later Meena asks: "Which model says 246 cups? With which data?" You look at your folder: `model_final.joblib`, `model_final2.joblib`, `model_REALLY_final.joblib` ...', 'This happens in many companies. The model works on one laptop, and never reaches the shop. **MLOps** is DevOps for this problem.'],
    terms: [['MLOps', 'DevOps for machine learning: bring models safely into use, and keep them good.'], ['Pipeline', 'All steps in a fixed order, run by a machine: data, training, test, delivery.'], ['Reproducible', 'Same code, same data, same versions: the same result.'], ['Experiment', 'One try with certain settings, and its result.'], ['Registry', 'The shelf for finished models, with version numbers.'], ['Serving', 'The model runs as a service and answers questions.'], ['Drift', 'The world changes, and the model gets worse.'], ['Quality gate', 'A test with a limit. If it is red, nothing is delivered.']],
    explain: [
      ['What is different from DevOps?', ['In DevOps the **code** has versions. In MLOps there are three: **code, data and model**.', 'A normal program breaks loudly. A model fails quietly: it still answers, only worse.', 'A normal program stays as good as it was. A model gets old, because the world changes.', 'The rest you already know: Git, tests, Docker, pipelines, Kubernetes, monitoring. That is most of the work.']],
      ['The life of a model', ['**1. Data**: collect, check, give it a version. Lessons 1 and 4.', '**2. Training**: try things, write down the results. Lessons 2 and 5.', '**3. Test**: good enough? Does it make sense? This lesson.', '**4. Delivery**: as a service, by a pipeline. Lessons 6, 7 and 8.', '**5. Watch**: does it still fit? If not, go back to 1. Lesson 9.']],
      ['Who does what?', ['A **data scientist** finds the model. A **data engineer** brings the data.', 'An **ML engineer** or **MLOps engineer** builds the way into production, and keeps it running.', 'In small teams one person does all of this. As a beginner, you often come from DevOps, and the data scientist sits next to you.']],
      ['Four things that make it repeatable', ['Fixed versions of the packages, in `requirements.txt`.', 'A fixed seed, wherever there is luck.', 'A script, not clicks in a notebook.', 'The data too. This is the next lesson.']],
      ['Tests for a model', ['**The data**: enough rows, possible values.', '**The quality**: the error is under a limit that you agreed on before.', '**The sense**: cold days sell more chai than hot days. If not, something is broken, even if the error is small.']],
      ['What it costs: read this first', [FREE, SIM]]
    ],
    analogy: 'Grandmother cooks wonderful dal, but nobody can cook it again: "a little of this, until it looks right". MLOps is the **recipe book with the kitchen around it**: exact amounts, the same pot, somebody tastes before it goes out, and somebody notices when the lentils from the market have changed.',
    diagram: { title: 'The life of a model', type: 'flow', loop: 'The world changes: start again with new data', items: [['Data', 'Check it, give it a version'], ['Train', 'Write down each try'], ['Test', 'Good enough? Does it make sense?'], ['Deliver', 'Container, pipeline, cluster'], ['Watch', 'Is it still right?']] },
    commandIntro: WHERE,
    commands: [
      c('Fix the versions', make('requirements.txt', F.S15_REQ1) + '\npip install -q -r requirements.txt\npip install -q pytest', [['==', 'Exactly this version. Also in half a year, and on the server'], ['pytest', 'Only for the tests. The model does not need it']], NONE, L('Your pip may print another line, or nothing.')),
      c('Train twice, and compare', 'python train.py\nsha256sum metrics.json\npython train.py\nsha256sum metrics.json', [['sha256sum', 'The fingerprint of a file'], ['The same number', 'The training is repeatable']], '{"days": 288, "simple_guess": 35.7, "model": 7.5}\n25c1c7755dc705a8fce2c09665fabf669c50e94f0e787bfe3f8f7712d1084c74  metrics.json\n{"days": 288, "simple_guess": 35.7, "model": 7.5}\n25c1c7755dc705a8fce2c09665fabf669c50e94f0e787bfe3f8f7712d1084c74  metrics.json'),
      c('Write tests for data and model', make('test_model.py', F.S15_TEST) + '\npython -m pytest -q test_model.py', [['< 12', 'The limit. We agreed on it with Meena **before** the test'], ['cups(15) > cups(35)', 'Does the model make sense?'], ['3 passed', 'All good']], '...                                                                      [100%]\n3 passed in 1.21s', L('Your time is different.')),
      c('See a red test once', "sed 's/< 12/< 5/' test_model.py > test_strict.py\npython -m pytest -q test_strict.py | tail -n 2\nrm test_strict.py", [['< 5', 'A limit that is too hard for our model'], ['1 failed', 'In a pipeline, the delivery would stop here']], 'FAILED test_strict.py::test_model_is_good_enough - assert 7.5 < 5\n1 failed, 2 passed in 1.21s', L('Your time is different. The real pytest also prints more details above.')),
      c('Put the code into Git, but not the model', make('.gitignore', F.S15_IGNORE) + '\ngit add .gitignore requirements.txt make_data.py look.py train.py ask.py test_model.py metrics.json\ngit commit -q -m "Add the sales forecast"\ngit status --short', [['model.joblib', 'Can be made again, so it does not belong into Git'], ['metrics.json', 'Small and useful: Git shows how the quality changed'], ['?? sales.csv', 'Not in Git yet. The next lesson takes care of it']], '?? sales.csv')
    ],
    errors: [
      ['Another result on each computer', 'Other package versions, no seed, or other data.', 'Compare `pip freeze`, set the seed, and give the data a version.'],
      ['"It works in my notebook"', 'The cells were run in another order, or one was deleted.', 'Restart the notebook and run all cells. Then move the code into a script.'],
      ['remote: error: File model.pkl is 312.00 MB; this exceeds GitHub\'s file size limit of 100.00 MB', 'A model or a data file is in Git.', 'Take it out of the commit, add it to `.gitignore`, and use DVC or a registry.'],
      ['AssertionError: assert 13.4 < 12', 'The model is not good enough. The gate did its job.', 'Look for the reason in the data. Do not simply raise the limit.'],
      ["ImportError while importing test module", 'pytest cannot find `train.py`.', 'Start it as `python -m pytest` in the folder of the project.']
    ],
    task: { intro: 'Make your forecast ready for a second person.', steps: ['Write `requirements.txt` with exact versions.', 'Write the tests, and see each of them red once.', 'Delete the folder `.venv` and `model.joblib`. Build everything again only with your files. How long does it take?', 'Commit the code, without the model and the data.', 'Draw the life of your model on one page. Write to each step: who does it, and with which tool?', 'Write a short README: what does it predict, with which data, how good is it, and what can it not do?'], files: [['requirements.txt', F.S15_REQ1], ['test_model.py', F.S15_TEST], ['.gitignore', F.S15_IGNORE]], check: ['The same training twice gives the same numbers.', 'I have seen a red test.', 'The README also says what the model cannot do.'] },
    fix: { scene: 'The gate is red: the new model is wrong by 14 cups. Ravi has a quick repair for the pipeline.', code: '-    assert error(model, split(sales)[1]) < 12\n+    assert error(model, split(sales)[1]) < 20', ask: 'What do you say?', pick: ['First find out why it got worse. The limit was agreed on before', 'Good idea, 20 is a round number', 'Better delete the test', 'Take 200, then it never disturbs again'], hint: 'What is a gate for?', answer: 'Keep the limit. Look at the data: new holes, a wrong unit, a festival without a mark?', why: 'If the limit follows the result, it protects nobody. It changes only when the people who use the model agree.' },
    quiz: [
      q('Which three things have versions in MLOps?', ['Code, data and model', 'Code, coffee and tea', 'Only the code', 'Server, screen and keyboard'], 'Only all three together explain a result.'),
      q('Why is a bad model more dangerous than a crashed program?', ['It still answers, and nobody notices at once', 'It uses more power', 'It deletes files', 'It cannot be stopped'], 'So you must measure its quality.'),
      q('What makes a training repeatable?', ['Fixed versions, a fixed seed, the same data and a script', 'A faster computer', 'A longer name for the file', 'More trees'], 'Then you and the pipeline get the same result.'),
      q('What is a quality gate?', ['A test with a limit that stops the delivery', 'The door of the data centre', 'A password', 'A kind of model'], 'Red means: this model stays at home.')
    ],
    interview: [['What is MLOps, in your own words?', 'DevOps for machine learning. Code, data and models have versions. Training, tests and delivery are automatic, and we watch the quality in use, because models get old.'], ['How is testing a model different from testing code?', 'I test the data, the error against a limit, and some simple truths, for example that a colder day sells more chai. The result is a number, not only right or wrong.'], ['How do you make a training reproducible?', 'Fixed package versions, a seed, versions for the data, a script in Git, and the settings and results of each run are written down.']],
    docs: [doc('MLOps principles', 'https://ml-ops.org/content/mlops-principles', 'INNOQ'), doc('Continuous delivery and automation pipelines in machine learning', 'https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning', 'Google'), doc('Get started with pytest', 'https://docs.pytest.org/en/stable/getting-started.html', 'pytest')],
    videos: [vid('biqYkVf-a7Y', 'MLOps Explained - What It Is, Why You Need It and How It Works', 'TechWorld with Nana', 'en'), vid('OLFM0xWf6jU', 'MLOps Zero to Hero Course | Complete Beginner Friendly', 'Abhishek.Veeramalla', 'en'), vid('6SRifO6dmuE', 'What is MLOps? | MLOps Explained in Hindi | End to End Explanation with Example', 'CampusX', 'hi')],
    cards: [['What is MLOps?', 'DevOps for machine learning: deliver models safely and keep them good.'], ['The five steps in the life of a model?', 'Data, train, test, deliver, watch. Then again.'], ['Three kinds of tests for a model?', 'Data, quality with a limit, and common sense.'], ['Why is the model not in Git?', 'It is big, and it can be made again from code and data.']]
  },

  { id: '15-4', stage: 15, minutes: 50, title: 'Versions for data: DVC',
    goal: 'Give a data file versions, go back to an old one, and let a pipeline run only what is needed.',
    why: ['On Monday the model was good, on Friday it is bad. The code is the same. Somebody has "cleaned up" the table. But what did it look like on Monday?', 'Git is made for text, not for big files. **DVC** closes the gap: the big file lies in a storage, and Git keeps only its fingerprint.'],
    terms: [['DVC', 'Data Version Control. A free program that works together with Git.'], ['Pointer file', 'The small file `sales.csv.dvc`. It has the fingerprint of the data, and lies in Git.'], ['Hash', 'The fingerprint of a file. One other letter, another hash.'], ['Cache', 'The folder `.dvc/cache`: all versions on your computer.'], ['Remote', 'The common storage of the team: a folder, S3, Azure Blob Storage or Google Cloud Storage.'], ['Stage', 'One step in `dvc.yaml`: what goes in, what is run, what comes out.'], ['dvc.lock', 'The exact fingerprints of the last run.']],
    explain: [
      ['How it works', ['`dvc add sales.csv` puts the file into the cache, and writes a note: `sales.csv.dvc`.', 'The note goes into Git. The big file goes into `.gitignore`.', '`dvc push` brings the data into the common storage. `dvc pull` gets it.', 'So one commit in Git means: exactly this code with exactly this data.']],
      ['Going back in time', ['Always two steps. **Git** brings back the old note, **DVC** brings back the data for this note.', '`git checkout HEAD~1 sales.csv.dvc`, then `dvc checkout`.']],
      ['A pipeline that thinks', ['In `dvc.yaml` you write: `train.py` and `sales.csv` go in, `model.joblib` comes out.', '`dvc repro` compares the fingerprints. If nothing changed, it does nothing. With a training of six hours you will love this.']],
      ['Where does the data live?', ['Here in a folder, for practice. In a company: S3 on AWS, Blob Storage on Azure, Cloud Storage on Google Cloud. The commands stay the same.', 'Data about people has rules. Not everybody may load it, and sometimes it must be deleted, also from old versions. Ask before you copy it.']],
      ['What it costs: read this first', [FREE, 'DVC sends anonymous usage numbers to its makers. Switch this off with `dvc config core.analytics false`. ' + SIM]]
    ],
    analogy: 'The **cloakroom** of a wedding hall. You give in your heavy coat, and get a small number. The number fits into your pocket (Git). With the number you always get exactly this coat back (DVC). If you lose the number, there are a hundred black coats.',
    diagram: { title: 'The note in Git, the data in the storage', type: 'board', items: [['Git', ['train.py', 'sales.csv.dvc', 'dvc.yaml', 'dvc.lock']], ['DVC storage', ['e24a7a6e...: sales of version 1', '80b1...: sales of version 2', 'the model']], ['Your folder', ['git checkout: the note', 'dvc checkout: the data']]] },
    commandIntro: WHERE,
    commands: [
      c('Start DVC in this folder', 'pip install -q dvc\ndvc init --subdir -q\ngit status --short', [['--subdir', 'We are in a folder of a bigger repository. At the top of a repository you do not need it'], ['A', 'DVC has already added its three small files to Git']], 'A  .dvc/.gitignore\nA  .dvc/config\nA  .dvcignore\n?? sales.csv', L('Your pip may print another line.')),
      c('Give the table to DVC', 'dvc add -q sales.csv\ncat sales.csv.dvc', [['dvc add', 'Puts the file into the cache, and writes the note'], ['md5', 'The fingerprint of the file'], ['size', 'In bytes']], 'outs:\n- md5: e24a7a6ee7ee50f10cec8cfe2c0e055e\n  size: 8771\n  hash: md5\n  path: sales.csv'),
      c('Set up the common storage', 'dvc remote add -d store ~/dvcstore\ndvc push\ngit add .\ngit commit -q -m "Data version 1"', [['-d', 'This is the default storage'], ['~/dvcstore', 'A folder. In a company: `s3://bucket/path`'], ['push', 'Brings the data there']], 'Setting \'store\' as a default remote.\n1 file pushed'),
      c('Somebody changes the table', "sed -i '$d' sales.csv\ndvc status", [["sed -i '$d'", 'Deletes the last line'], ['modified', 'DVC sees it at once']], 'sales.csv.dvc:\n\tchanged outs:\n\t\tmodified:           sales.csv'),
      c('Save this as version 2', 'dvc add -q sales.csv\ngit commit -q -a -m "Data version 2"\nwc -l sales.csv', [['365', 'One line less than before']], '365 sales.csv'),
      c('Go back to version 1', 'git checkout -q HEAD~1 sales.csv.dvc\ndvc checkout\nwc -l sales.csv', [['git checkout', 'Brings the old note'], ['dvc checkout', 'Brings the data for this note'], ['366', 'All lines are back']], 'M       sales.csv\n366 sales.csv'),
      c('Write the training as a stage', 'dvc stage add -q -n train -d train.py -d sales.csv -o model.joblib -M metrics.json python train.py\ndvc repro -q\ndvc repro', [['-d', 'Depends on this file'], ['-o', 'This comes out, and goes into the cache'], ['-M', 'Numbers. They stay in Git'], ["didn't change, skipping", 'Nothing new, so nothing to do']], '{"days": 288, "simple_guess": 35.7, "model": 7.5}\n\'sales.csv.dvc\' didn\'t change, skipping\nStage \'train\' didn\'t change, skipping\nData and pipelines are up to date.'),
      c('Everything is lost? No problem', 'dvc push\nrm -r .dvc/cache sales.csv model.joblib\ndvc pull', [['rm -r', 'We pretend that this is a new laptop'], ['dvc pull', 'Gets data and model from the storage']], '1 file pushed\nA       model.joblib\nA       sales.csv\n2 files fetched and 2 files added')
    ],
    errors: [
      ["ERROR:  output 'sales.csv' is already tracked by SCM (e.g. Git).", 'The file is already in Git.', '`git rm --cached sales.csv`, commit, and then `dvc add`.'],
      ['ERROR: you are not inside of a DVC repository', 'You are in another folder, or `dvc init` is missing.', 'Go to the folder with `.dvc`.'],
      ['ERROR: failed to pull data from the cloud - Checkout failed for following targets', 'Somebody forgot `dvc push`.', 'The person with the data runs `dvc push`. Put it into the pipeline, so that nobody can forget it.'],
      ['ERROR: failed to push data to the cloud - config file error: no remote specified', 'There is no storage yet.', '`dvc remote add -d NAME PLACE`'],
      ['The code is old, but the data is new', '`git checkout` was run without `dvc checkout`.', '`dvc install` adds a Git hook that does both together.']
    ],
    task: { intro: 'Prove that you can go back.', steps: ['Give `sales.csv` to DVC, with a folder as storage.', 'Change the table, train again, and commit as version 2.', 'Go back to version 1, train, and compare `metrics.json` with the old one.', 'Clone your repository into a new folder. Get the data with `dvc pull`, and train there.', 'Add the tests as a second stage: `dvc stage add -n test -d test_model.py -d model.joblib python -m pytest -q test_model.py`.', 'Write into the README: how does a new colleague get the data?'], files: [], check: ['In Git there is only the note, not the table.', 'After a clone and `dvc pull`, the training gives the same numbers.', 'The second `dvc repro` does nothing.'] },
    fix: { scene: 'Meera has added new data and pushed the code. Asha runs `git pull` and `dvc pull`, and gets this.', code: 'ERROR: failed to pull data from the cloud - Checkout failed for following targets:\nsales.csv\nIs your cache up to date?', ask: 'What did Meera forget? Write the command.', accept: [/^dvc\s+push$/], hint: 'The note is there, but the coat is not in the cloakroom.', answer: 'dvc push', why: 'Git carries only the note. The data must go into the common storage separately.' },
    quiz: [
      q('What lies in Git when you use DVC?', ['A small note with the fingerprint of the data', 'The complete data', 'The password of the storage', 'Nothing'], 'The data lies in the storage.'),
      q('You want the data of last week. What do you do?', ['`git checkout` for the note, then `dvc checkout`', 'Only `git checkout`', 'Only `dvc add`', 'Ask everybody by email'], 'Git brings the note, DVC the data.'),
      q('Why does the second `dvc repro` do nothing?', ['Nothing has changed, so the result would be the same', 'It is broken', 'It may run only once a day', 'The model is too small'], 'It compares the fingerprints.'),
      q('Which one can be a remote for DVC?', ['S3, Azure Blob Storage, Google Cloud Storage or a folder', 'Only GitHub', 'Only a USB stick', 'Only a paid service of DVC'], 'The commands stay the same.')
    ],
    interview: [['How do you version data?', 'With DVC or a similar tool. The data lies in object storage, and Git keeps the fingerprint. So a commit describes code and data together, and I can repeat every old result.'], ['Why not simply put the data into Git?', 'Git keeps every version forever, so the repository gets huge and slow, and GitHub refuses files over 100 MB. And personal data can hardly be deleted from the history.'], ['What does `dvc repro` do?', 'It looks at the steps in dvc.yaml, compares the fingerprints of all inputs, and runs only the steps where something changed.']],
    docs: [doc('Get started with DVC', 'https://doc.dvc.org/start', 'DVC'), doc('Get started: data pipelines', 'https://doc.dvc.org/start/data-pipelines/data-pipelines', 'DVC'), doc('dvc init', 'https://doc.dvc.org/command-reference/init', 'DVC')],
    videos: [vid('kLKBcPonMYw', 'Versioning Data with DVC (Hands-On Tutorial!)', 'DVCorg', 'en'), vid('RKSY8keIQm8', 'Tutorial 6- End To End Data Science Projects In Hindi-Data Versioning Using DVC', 'Krish Naik Hindi', 'hi')],
    cards: [['What does DVC put into Git?', 'A small note with the fingerprint of the data.'], ['Back to old data: which two commands?', '`git checkout` for the note, `dvc checkout` for the data.'], ['What does `dvc push` do?', 'Brings the data into the common storage.'], ['When does `dvc repro` run a step?', 'Only when one of its inputs has changed.']]
  },

  { id: '15-5', stage: 15, minutes: 50, title: 'The lab book: MLflow',
    goal: 'Write down each try automatically, and give the best model a version and a name tag.',
    why: ['You have tried 14 models. Which one was the best? With how many trees? You are sure that it was number 9. Or was it 11?', 'A scientist has a lab book. For models this is **MLflow**: it writes down settings, results and the model itself. And it has a shelf with the finished models.'],
    terms: [['MLflow', 'A free program for experiments and models.'], ['Run', 'One try: settings, results, model.'], ['Experiment', 'A folder for all runs that belong together.'], ['Parameter', 'A setting that you choose, such as the number of trees.'], ['Metric', 'A result that you measure, such as the error.'], ['Artifact', 'A file that belongs to a run: the model, a picture.'], ['Model registry', 'The shelf: finished models with version 1, 2, 3.'], ['Alias', 'A name tag on one version, such as `champion`. It can move to another one.'], ['Champion, challenger', 'The model in use, and the new one that wants its place.']],
    explain: [
      ['What do you write down?', ['**Parameters**: what did I choose?', '**Metrics**: what came out?', '**The model** as a file.', '**The version** of code and data. MLflow notes the Git commit when you start a script. The fingerprint of the data you can add yourself as a tag.']],
      ['The registry', ['A run is a try. Most tries are thrown away.', 'Only a good one gets into the registry, with a version number.', 'The name tag `champion` says which one is in use. The service asks for `models:/chai-sales@champion`, never for a file name.', 'Going back is easy: put the name tag back on the old version.']],
      ['Where does it all live?', ['Here in a small file, `mlflow.db`, and in the folder `mlruns`. This is enough for one person.', 'A team starts an MLflow server with PostgreSQL and S3. You know both already.', 'An MLflow server is open to everybody who reaches it, unless you set up a login. So: only inside, or behind a proxy with a login.']],
      ['And the big clouds?', ['SageMaker, Azure Machine Learning and the Gemini platform of Google (long known as Vertex AI) all have their own lab book and registry. Azure Machine Learning even speaks the language of MLflow: your code stays the same.']],
      ['What it costs: read this first', [FREE, 'MLflow needs a lot of packages: about 1 GB on the disk. ' + SIM]]
    ],
    analogy: 'A chai maker tries a new mix each day. Each time she writes on a **card**: how much ginger, how long, how many guests came back. The best card gets a gold pin. If the new mix is a flop, she moves the pin back to the old card.',
    diagram: { title: 'From many tries to one champion', type: 'flow', items: [['Tries', 'Three runs with other settings'], ['Compare', 'Which error is the smallest?'], ['Registry', 'The best becomes version 1'], ['Name tag', 'champion points to it'], ['Service', 'Asks only for the champion']] },
    commandIntro: WHERE,
    commands: [
      c('Install MLflow', 'pip install -q mlflow\nmlflow --version', [['mlflow', 'A big package. This can take some minutes']], 'mlflow, version 3.19.0', L('Your pip may print another line, or nothing.')),
      c('Try three models', make('track.py', F.S15_TRACK) + '\npython track.py 2> track.log', [['sqlite:///mlflow.db', 'The lab book is one file'], ['start_run', 'Opens a new page in the lab book'], ['log_params, log_metric', 'Setting and result'], ['register_model', 'Puts the best one on the shelf'], ['2> track.log', 'MLflow prints many notes. They go into a file']], 'linear     0 trees: 7.5 cups wrong\nforest    10 trees: 8.9 cups wrong\nforest   200 trees: 9.1 cups wrong\nchampion is version 1', L('The first time takes about half a minute.')),
      c('Which experiments are there?', 'mlflow experiments search', [['0 Default', 'Always there'], ['1 chai-sales', 'Ours']], 'Experiment Id  Name        Artifact Location\n-------------  ----------  ------------------------------------\n0              Default     /home/vagrant/shop/forecast/mlruns/0\n1              chai-sales  /home/vagrant/shop/forecast/mlruns/1', L('Your folder can be different.')),
      c('Show all tries', 'mlflow runs list --experiment-id 1', [['Name', 'We gave it: kind and number of trees'], ['ID', 'The number of the run. The newest is on top']], 'Date                     Name        ID\n-----------------------  ----------  --------------------------------\n2026-12-30 15:39:03 UTC  forest-200  60c29ea78d39472bfb953f9bed82a0e7\n2026-12-30 15:38:59 UTC  forest-10   0e506415afd436d9b12c5e22c3425c59\n2026-12-30 15:38:55 UTC  linear-0    0b158cff096e46954b727e067afaf45b', { sample: true, note: 'Your times and numbers are different.' }),
      c('Use the champion', make('champion.py', F.S15_CHAMPION) + '\npython champion.py 2>> track.log', [['@champion', 'The name tag. Nobody needs to know the version or the file'], ['version 1', 'The model behind the name tag']], 'version 1 says 246 cups'),
      c('Look at it in the browser', 'mlflow server --backend-store-uri sqlite:///mlflow.db --port 5055', [['--backend-store-uri', 'Our lab book'], ['5055', 'Open `http://localhost:5055`. Click on `chai-sales`, choose all three runs, and press Compare'], ['Ctrl+C', 'Stops it']], '(the page opens in the browser, not here)', { sample: true, note: 'The simulator has no page for this. Do it on your practice server.' })
    ],
    errors: [
      ['MlflowException: The saved sklearn model references untrusted types', 'New versions of MLflow save in a safer way, and do not know all parts of our model.', 'For your own models: `serialization_format="cloudpickle"`, as in `track.py`. Never load such a file from a stranger.'],
      ['Registered Model with name=chai-sales not found', 'The script looks into another lab book.', 'The same `set_tracking_uri` in all scripts, and start them in the same folder.'],
      ['[Errno 98] Address already in use', 'Something else uses the port.', 'Take another one: `--port 5056`.'],
      ['All runs are in "Default"', '`set_experiment` is missing.', 'Write it before the first `start_run`.'],
      ['Nobody knows which data was used', 'Only settings and results were written down.', 'Add the fingerprint: `mlflow.set_tag("data", "e24a7a6e")`.']
    ],
    task: { intro: 'Keep a lab book for a real question.', steps: ['Run `track.py`, and open the page in the browser.', 'Add two more tries to the list, for example forests with 5 and 500 trees.', 'Compare all runs. Is there one that beats the straight line?', 'Write the fingerprint of the data as a tag into each run.', 'Register a second model, and move the name tag `champion` to it. Then move it back.', 'Write one sentence for Meena: which model do we use, and why?'], files: [['track.py', F.S15_TRACK], ['champion.py', F.S15_CHAMPION]], check: ['Each try has settings, result and data version.', '`champion.py` works without a file name or version.', 'I moved the name tag back once.'] },
    fix: { scene: 'The new version 7 gives strange answers in the shop. The service loads the model like this.', code: 'model = mlflow.sklearn.load_model("models:/chai-sales@champion")', ask: 'What is the fastest safe way back?', pick: ['Put the name tag `champion` on version 6 again, and restart the service', 'Delete the registry', 'Train a new model at once', 'Write the file name of an old model into the code'], hint: 'What does the service ask for?', answer: '`set_registered_model_alias("chai-sales", "champion", 6)`, then restart the service, because it loads the model at the start.', why: 'No new image, no new code. First everything works again, then you look for the reason in peace.' },
    quiz: [
      q('What is a metric in MLflow?', ['A result that you measure, such as the error', 'A setting that you choose', 'The name of the server', 'A password'], 'Settings are parameters.'),
      q('What is the registry for?', ['Finished models with version numbers', 'All log files', 'The users of the shop', 'Docker images only'], 'It is the shelf of the good models.'),
      q('What is the advantage of the name tag `champion`?', ['The service stays the same when another version is chosen', 'The model gets better', 'The training is faster', 'It hides the model'], 'Also the way back is easy.'),
      q('Who may reach your MLflow server?', ['Only the team, behind a login', 'Everybody in the internet', 'Search engines', 'Nobody, not even you'], 'Without extra settings there is no login.')
    ],
    interview: [['Why do you track experiments?', 'So that I can compare tries and repeat the best one. I write down settings, results, code version, data version and the model.'], ['What does a model registry do?', 'It keeps finished models with versions and name tags. Delivery asks for the champion, and a rollback only moves the tag.'], ['How would you run MLflow for a team?', 'As a server with a PostgreSQL database for the numbers and object storage for the files, behind a login, with a backup of both.']],
    docs: [doc('ML experiment tracking', 'https://mlflow.org/docs/latest/ml/tracking/', 'MLflow'), doc('ML model registry', 'https://mlflow.org/docs/latest/ml/model-registry/', 'MLflow'), doc('Model persistence', 'https://scikit-learn.org/stable/model_persistence.html', 'scikit-learn')],
    videos: [vid('6ngxBkx05Fs', 'MLFlow Tutorial | ML Ops Tutorial', 'codebasics', 'en'), vid('aWMwjmrpB8Y', 'Why Every MLOps Engineer Needs MLflow | Hindi', 'edquest official', 'hi')],
    cards: [['Parameter or metric: the number of trees?', 'Parameter: you choose it.'], ['What is the model registry?', 'The shelf with finished models and their versions.'], ['How do you go back to an old model?', 'Put the name tag `champion` on the old version.'], ['What must be written down for each run?', 'Settings, results, code version, data version, model.']]
  },

  { id: '15-6', stage: 15, minutes: 55, title: 'The model as a service, in a container',
    goal: 'Put the model behind a small web API, check what comes in, and pack it into an image.',
    why: ['Meena will not type `python ask.py`. The website of the shop shall ask, each evening, automatically.', 'So the model gets a **door**: an address that takes a day and gives back the cups. From here on it is a normal service, and you already know everything about services.'],
    terms: [['Serving', 'A model runs as a service and answers.'], ['FastAPI', 'A Python package for web APIs. It checks the input for you.'], ['Uvicorn', 'The program that runs a FastAPI app.'], ['Endpoint', 'One address of the API, such as `/predict`.'], ['Validation', 'Is the input complete and possible? If not, the answer is 422.'], ['Online', 'One question, an answer at once.'], ['Batch', 'Many questions together, for example each night.'], ['Latency', 'How long does one answer take?']],
    explain: [
      ['Online or batch?', ['Does somebody wait for the answer? Then **online**, as an API.', 'Is once a night enough? Then a **batch** job that writes a table. It is cheaper and simpler. For many problems it is the better choice.', 'We build the API, because you learn more.']],
      ['Check the input', ['The model answers everything. At 180 degrees it says "0 cups" without any doubt.', '`Field(ge=-10, le=55)` lets only possible temperatures in. Everything else gets the answer 422 with a reason.']],
      ['The same work as in the training', ['If the training takes `weekend` as 0 and 1, the service must do the same.', 'If both do it differently, the model gets nonsense, and nobody sees an error. This is called **training-serving skew**. Best is: both use the same code.']],
      ['Where does the model file come from?', ['**In the image**, as here: simple, and one image always means one model.', '**Loaded at the start** from the registry: a new model without a new image, but the start needs the network.', 'Start with the first way.']],
      ['Say who answered', ['The answer contains `"model": "1.0"`. When a strange number comes up, you know at once which model it was.']],
      ['What it costs: read this first', [FREE, 'The image is big, about 700 MB, because of the packages. ' + SIM]]
    ],
    analogy: 'The old tea seller gets a **counter with a bell**. Before, only his nephew could ask him. Now everybody can: you ring, say the weather and the day, and get a number. And if somebody says "It is 180 degrees today", he shakes his head and does not guess.',
    diagram: { title: 'One question, one answer', type: 'flow', items: [['Website', 'It is 18 degrees, weekend'], ['FastAPI', 'Is this possible?'], ['Model', '246 cups'], ['Answer', 'cups and model version'], ['Log', 'For lesson 9']] },
    commandIntro: WHERE + ' Docker is running.',
    commands: [
      c('Write the service', make('app.py', F.S15_APP) + '\n' + make('requirements.txt', F.S15_REQ2), [['model = joblib.load', 'Once at the start, not for each question'], ['class Day', 'What may come in: a number from -10 to 55, and two yes or no'], ['@app.post("/predict")', 'The address for questions'], ['max(0, ...)', 'There are no minus cups']], NONE),
      c('Write the recipe for the image, and build it', make('Dockerfile', F.S15_DOCKER) + '\ndocker build -q -t forecast:1.0 .', [['COPY requirements.txt', 'First the packages. Docker keeps this layer, so the next build is fast'], ['model.joblib', 'The model is a part of the image'], ['USER 10001', 'Not as root'], ['0.0.0.0', 'Listen also outside the container']], 'sha256:bb69222dbbacc745911abca82fb2b5f80e6caf8e4d7c33a8293a944ea0967ca4', L('Your number is different. The first build takes one or two minutes.')),
      c('Start it, and ask how it is', 'docker run -d --name forecast -p 127.0.0.1:8000:8000 forecast:1.0\nsleep 5\ncurl -s localhost:8000/health', [['sleep 5', 'pandas and scikit-learn need a moment to load'], ['"model":"1.0"', 'This version answers']], 'c0643d2d4fce37105c4f8b9ad72cd29cc42b8427a9f50becc5cf2331c8c2836e\n{"status":"ok","model":"1.0"}', L('Your number is different.')),
      c('Ask for a cool Saturday', "curl -s --json '{\"temp\": 18, \"weekend\": true}' localhost:8000/predict", [['--json', 'Sends the data with POST'], ['246', 'The same answer as `ask.py`. This is important!']], '{"cups":246,"model":"1.0"}'),
      c('Ask something impossible', "curl -s --json '{\"temp\": 180}' localhost:8000/predict | jq .detail[0].msg", [['180', 'Perhaps somebody sent Fahrenheit?'], ['less than or equal to 55', 'FastAPI refuses, and says why']], '"Input should be less than or equal to 55"'),
      c('Look at the log, and clean up', 'docker logs forecast 2>&1 | tail -n 3\ndocker rm -f forecast', [['200 OK', 'A good answer'], ['422', 'The input was not possible']], 'INFO:     172.17.0.1:40028 - "GET /health HTTP/1.1" 200 OK\nINFO:     172.17.0.1:40035 - "POST /predict HTTP/1.1" 200 OK\nINFO:     172.17.0.1:40042 - "POST /predict HTTP/1.1" 422 Unprocessable Content\nforecast', L('Your numbers behind the address are different.'))
    ],
    errors: [
      ["FileNotFoundError: [Errno 2] No such file or directory: 'model.joblib'", 'The model is not in the image.', 'Is it in `COPY`? Is it perhaps in `.dockerignore`? Train first, then build.'],
      ['curl: (56) Recv failure: Connection reset by peer', 'The service listens only inside the container, or is still loading.', '`--host 0.0.0.0`, and wait some seconds. `docker logs` shows more.'],
      ['{"detail":[{"type":"missing","loc":["body","temp"],"msg":"Field required"}]}', 'The question has no temperature.', 'Send all fields that have no default value.'],
      ['The API gives another answer than `ask.py`', 'Training and service prepare the data differently, or the image has an old model.', 'Compare the same day in both. Build the image again.'],
      ['The image is 5 GB', 'A package brought parts for the graphics card.', 'For small models use scikit-learn. For PyTorch there is a smaller version for CPU only.']
    ],
    task: { intro: 'Make your service ready for a stranger.', steps: ['Build the image, and ask for five days. Compare with `ask.py`.', 'Open `http://localhost:8000/docs`. FastAPI has written a page for your API.', 'Send wrong things: no temperature, a word, 180 degrees. Is each answer clear?', 'Add a list: many days in one question. Call the address `/predict/batch`.', 'Measure the time: `curl -s -o /dev/null -w "%{time_total}\\n"`. How long for one answer?', 'Scan the image with `trivy image forecast:1.0`, as in Stage 6.'], files: [['app.py', F.S15_APP], ['requirements.txt', F.S15_REQ2], ['Dockerfile', F.S15_DOCKER]], check: ['The API and `ask.py` say the same.', 'Impossible input gets 422, not a number.', 'The container does not run as root.'] },
    fix: { scene: 'The container runs, but nobody gets an answer: "Connection reset by peer". The log is fine.', code: 'CMD ["uvicorn", "app:app", "--port", "8000"]\n\nINFO:     Uvicorn running on http://127.0.0.1:8000', ask: 'Which option is missing? Write it with its value.', accept: [/^["']?--host["']?[\s,=]+["']?0\.0\.0\.0["']?$/], hint: 'Look at the address in the log. Who can reach 127.0.0.1 in a container?', answer: '--host 0.0.0.0', why: '127.0.0.1 is only the inside of the container. With 0.0.0.0 the service also listens to the outside, and `-p` decides who reaches it.' },
    quiz: [
      q('When is a batch job better than an API?', ['When once a night is enough and nobody waits', 'When a guest waits for the answer', 'Never', 'When the model is very small'], 'Simpler and cheaper.'),
      q('Why does the service check the temperature?', ['The model would also answer nonsense, and sound sure', 'To save memory', 'Because Docker wants it', 'To make the model better'], 'A model never says "I do not know".'),
      q('What is training-serving skew?', ['Training and service prepare the data in different ways', 'The server is slow', 'The image is too big', 'Two models have the same name'], 'It gives wrong answers without any error.'),
      q('Why does the answer contain the model version?', ['So you know which model gave a strange answer', 'To look professional', 'FastAPI needs it', 'To make it longer'], 'You need it for each search for a mistake.')
    ],
    interview: [['How do you bring a model into production?', 'Behind an API with input checks, a health check and a version, packed as an image with fixed package versions. Then through the same pipeline as every other service. If nobody waits for the answer, I use a batch job.'], ['What is training-serving skew, and how do you avoid it?', 'The features are calculated differently in training and in use. I use the same code for both, or a feature store, and a test compares some answers.'], ['Model in the image or loaded at the start?', 'In the image it is simple and always the same. Loaded from a registry I can change the model without a build, but the start depends on the network. For small models I take the image.']],
    docs: [doc('FastAPI in containers', 'https://fastapi.tiangolo.com/deployment/docker/', 'FastAPI'), doc('Request body', 'https://fastapi.tiangolo.com/tutorial/body/', 'FastAPI')],
    videos: [vid('h5wLuVDr0oc', 'Deploy ML models with FastAPI, Docker, and Heroku | Tutorial', 'AssemblyAI', 'en'), vid('_c-gUN7n7vc', 'Create a Docker Image & Deploy Your ML Model with FastAPI | Hindi', 'edquest official', 'hi')],
    cards: [['Online or batch?', 'Online: somebody waits. Batch: once a night is enough.'], ['Which status does FastAPI give for impossible input?', '422, with the reason.'], ['What is training-serving skew?', 'Training and service prepare the data differently.'], ['Why `--host 0.0.0.0` in a container?', 'Otherwise only the inside of the container can reach the service.']]
  },

  { id: '15-7', stage: 15, minutes: 50, title: 'A pipeline that trains and tests',
    goal: 'Let GitHub Actions train and test the model at each change, and stop a bad one.',
    why: ['Asha changes one line in `train.py`. It still runs. But is the model still good? Did somebody test it?', 'In Stage 6 a pipeline tested your code. Now it also **trains**, and the quality gate decides whether the model may go out.'],
    terms: [['CI', 'At each change: train and test automatically.'], ['CD', 'A good model is delivered automatically, or with one click.'], ['CT', 'Continuous training: train again by a plan, or when new data comes.'], ['Quality gate', 'The test with the limit. Red stops everything.'], ['Artifact', 'The file that the pipeline keeps: our model and its numbers.'], ['Path filter', 'The workflow runs only when certain files change.'], ['Runner', 'The empty computer that does the work.']],
    explain: [
      ['What is new compared with Stage 6?', ['One step more: training. And the test looks at a **number**, not only at right or wrong.', 'Our training takes seconds. A big one takes hours, so it does not run at each push. Then the pipeline tests with a small part of the data, and the big training runs at night.']],
      ['Where does the data come from?', ['The runner is empty. `sales.csv` is not in Git.', 'In a company the step is `dvc pull`, with a read-only account for the storage. Our practice storage is a folder on your computer, so GitHub cannot reach it. We make the data again: `python make_data.py`.']],
      ['When does it run?', ['**push** and **pull_request**: when the code changes.', '**schedule**: each Monday at 3 o\'clock (UTC). Because the data changes, even when the code does not. This is continuous training.', 'By hand works too, with `workflow_dispatch`.']],
      ['Do not trust the pipeline blindly', ['A green pipeline says: good with the old test days. It cannot know what happens tomorrow.', 'So a new model first gets only a few of the questions, or it answers in the background and nobody sees it (**shadow**). Then you compare.']],
      ['What it costs: read this first', ['GitHub Actions is free for public repositories. For private ones there is a free amount each month, and then it can cost money: look at Settings, Billing.', 'Runners with a graphics card always cost money. We never need one. ' + SIM]]
    ],
    analogy: 'In the kitchen of a big hotel, every pot goes past the **taster**. He has a spoon and a list. If the soup is too salty, it does not leave the kitchen, no matter who cooked it, and no matter how hungry the guests are.',
    diagram: { title: 'From the change to the model', type: 'flow', items: [['Push', 'Asha changes train.py'], ['Data', 'dvc pull, or make it'], ['Train', 'On an empty computer'], ['Gate', 'Error under 12 cups?'], ['Artifact', 'Model and numbers are kept']] },
    commandIntro: WHERE + ' The repository is on GitHub, as in Stage 6.',
    commands: [
      c('Write the workflow', 'mkdir -p ../.github/workflows\n' + make(WF, F.S15_FLOW), [['paths', 'Only when something in `forecast` changes'], ['cron: "0 3 * * 1"', 'Each Monday at 3:00 UTC'], ['working-directory: forecast', 'All commands run in this folder'], ['pytest', 'The gate. If it is red, the next step does not run'], ['upload-artifact', 'Keeps the model and its numbers']], NONE),
      c('Send it to GitHub', 'git add ../.github app.py Dockerfile requirements.txt\ngit commit -q -m "Train and test the model in CI"\ngit push', [['push', 'Starts the workflow']], 'To github.com:YOUR-NAME/chaicart.git\n   2a1c6aa..9de8e57  main -> main', L('Your numbers are different.')),
      c('Wait for the result', 'gh run watch', [['✓ train', 'Trained, tested, kept']], '✓ main model · 20500104729\nTriggered via push less than a minute ago\n\nJOBS\n✓ train in 17s (ID 20500000001)\n\nARTIFACTS\nmodel', { sample: true, note: 'With more than one run, `gh` asks you which one.' }),
      c('What did the training say?', 'gh run view --log $(gh run list --workflow model.yml --limit 1 --json databaseId --jq ".[0].databaseId") | grep simple_guess', [['view --log', 'The complete log'], ['grep simple_guess', 'Only the line with our numbers']], 'train\tRun python train.py\t2026-12-30T15:38:56.3380000Z {"days": 288, "simple_guess": 35.7, "model": 7.5}', { sample: true, note: 'Your times are different.' }),
      c('Get the model of the pipeline', 'gh run download --name model --dir /tmp/model\nls /tmp/model\ncat /tmp/model/metrics.json', [['--name model', 'The name of the artifact'], ['metrics.json', 'The same numbers as on your computer: repeatable!']], 'metrics.json  model.joblib\n{"days": 288, "simple_guess": 35.7, "model": 7.5}'),
      c('Make the model worse on purpose', "git switch -q -c worse\nsed -i 's/FEATURES = .*/FEATURES = [\"weekend\", \"festival\"]/' train.py\ngrep -n FEATURES train.py | head -n 1", [['switch -c', 'On a branch, so nothing can happen to `main`'], ['No temp', 'Now the model does not know how warm it is']], '11:FEATURES = ["weekend", "festival"]'),
      c('Back to the good one', 'git restore train.py\ngit switch -q main', [['restore', 'Throws the change away'], ['The task below', 'There you send such a change, and watch the gate']], NONE)
    ],
    errors: [
      ["FileNotFoundError: No such file or directory: 'sales.csv'", 'The runner has only what is in Git.', 'Add `dvc pull` or the step that makes the data, before the training.'],
      ['No files were found with the provided path: model.joblib', 'The path of the artifact starts at the top of the repository, not in `working-directory`.', '`forecast/model.joblib`'],
      ['The workflow does not start', 'The path filter does not fit, or the file is not in `.github/workflows` at the top.', 'Compare the changed files with `paths`.'],
      ['Green here, red there', 'Another version of Python or of a package.', 'Fix the versions in `requirements.txt`, and use the same Python.'],
      ['The timetable does not run', 'GitHub starts it only on the main branch, and stops it after 60 days without activity in a public repository.', 'Merge the workflow into `main`, and look now and then whether it still runs.']
    ],
    task: { intro: 'Watch the gate stop a bad model.', steps: ['Bring the workflow to GitHub, and make it green.', 'On a new branch, take `temp` out of the features. In the tests, `cups` then needs a small change too.', 'Open a pull request. Look at the red line: how many cups is it wrong?', 'Protect `main`, so that a red pull request cannot be merged.', 'Close the pull request without merging, and write one sentence why.', 'Add a second job that builds the image from the artifact, but only on `main`: `needs: train`.'], files: [['model.yml', F.S15_FLOW]], check: ['A good model is green, and lies in the artifacts.', 'A bad model is red, and cannot be merged.', 'The numbers of the pipeline are the same as mine.'] },
    fix: { scene: 'The gate is red, but the model was still uploaded and used.', code: '      - run: python -m pytest -q test_model.py\n        continue-on-error: true\n      - uses: actions/upload-artifact@v7', ask: 'Which line must go? Write it.', accept: [/^continue-on-error:\s*true$/], hint: 'What does the runner do after an error?', answer: 'continue-on-error: true', why: 'With this line, a red test is only decoration. Without it, the job stops, and no bad model leaves the kitchen.' },
    quiz: [
      q('What does CT mean in MLOps?', ['Continuous training: train again by a plan or with new data', 'Container test', 'Cloud terminal', 'Code template'], 'The data changes even when the code does not.'),
      q('What does the quality gate do?', ['It stops a model whose error is over the limit', 'It makes the model better', 'It opens the firewall', 'It deletes the data'], 'Red means no delivery.'),
      q('How does the runner get the data in a company?', ['With `dvc pull` and a read-only account', 'It is always there', 'From the laptop of Asha', 'By email'], 'The runner is empty at the start.'),
      q('What is a shadow model?', ['It answers in the background, but nobody uses its answers yet', 'A model without a name', 'A stolen model', 'A model for the night'], 'So you compare it without a risk.')
    ],
    interview: [['Describe a CI/CD pipeline for a model.', 'Get code and data, install fixed versions, check the data, train, compare the error with a limit and with the current model, build the image, deliver to a few users first, and watch. Each step stops when it fails.'], ['When do you retrain?', 'By a plan, for example each week, when enough new data is there, or when the monitoring shows that the quality falls. Always through the same tests.'], ['How do you deliver a new model safely?', 'First as a shadow, then for a small part of the users, compare the numbers, and keep the old version ready.']],
    docs: [doc('Building and testing Python', 'https://docs.github.com/en/actions/tutorials/build-and-test-code/python', 'GitHub'), doc('Continuous delivery and automation pipelines in machine learning', 'https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning', 'Google')],
    videos: [vid('9I8X-3HIErc', 'MLOps Tutorial#1. Continuous Integration (CI/CD) for ML Pipelines with Github Actions', 'Data Science Garage', 'en'), vid('gLptmcuCx6Q', "What is CI/CD Pipeline? | Simply Explained by Shradha Ma'am", 'Apna College', 'hi')],
    cards: [['CI, CD, CT?', 'Test at each change, deliver automatically, train again and again.'], ['What does the gate check?', 'Is the error under the agreed limit, and does the model make sense?'], ['Why a timetable for training?', 'The data changes, even when the code does not.'], ['What is a shadow model?', 'It answers in the background, only to compare.']]
  },

  { id: '15-8', stage: 15, minutes: 55, title: 'The model on Kubernetes',
    goal: 'Run the model with two copies, bring a new version without a break, and go back.',
    why: ['At Diwali everybody asks the forecast at the same time. One container is not enough. And if it crashes at night, somebody must start it again.', 'Kubernetes does this, as in Stage 9. For Kubernetes, a model is a normal service. Only a few things are special: much memory, a slow start, and sometimes a graphics card.'],
    terms: [['Deployment', 'Keeps the number of copies that you asked for.'], ['Service', 'One fixed address for all copies.'], ['Readiness probe', 'Is this copy ready for questions? A model must first be loaded.'], ['Request and limit', 'How much memory is reserved, and how much is allowed.'], ['Rollout', 'New copies come, old ones go, step by step.'], ['Canary', 'The new version first gets only a few questions.'], ['KServe', 'A free add-on for Kubernetes, made only for models.'], ['Kubeflow', 'A free collection for the whole ML work on Kubernetes. Big and heavy.'], ['GPU', 'Graphics card. Fast for big models, and expensive.']],
    explain: [
      ['What is special about a model?', ['**It starts slowly.** Loading packages and the model takes seconds, for big models minutes. Without a readiness probe, guests get errors.', '**It needs memory** all the time, also when nobody asks. Measure first, then set request and limit.', '**Each copy has its own model** in the memory. Three copies need three times as much.']],
      ['Which size?', ['Our model needs about 150 MB. We reserve 200 and allow 400.', 'If the limit is too small, Kubernetes kills the pod: `OOMKilled`. You know this from lesson 9-7.']],
      ['A new model comes', ['New model, new image, new number: `forecast:1.1`. Never the same number for another model.', 'Kubernetes changes one copy after the other. `kubectl rollout undo` goes back.', 'Better in a team: change the number in Git, and Argo CD does the rest. See lesson 9-11.']],
      ['Do you need a special tool?', ['For one or two models: a Deployment is enough.', '**KServe** is nice when you have many models: it can switch off a model that nobody asks, and share the questions between old and new.', '**Kubeflow** is for big teams. Do not start with it.', 'A big language model needs a graphics card, and a program such as vLLM.']],
      ['What it costs: read this first', [FREE, 'In the cloud a cluster costs money every hour, and a machine with a graphics card very much more. Do not try this for practice. ' + SIM]]
    ],
    analogy: 'One old tea seller has become a **team of two** with the same recipe book. The sign at the counter turns to "open" only when the tea is hot. When a new recipe comes, first one of them learns it, then the other. The counter never closes.',
    diagram: { title: 'Two copies behind one address', type: 'layers', items: [['Website', 'asks http://forecast/predict'], ['Service forecast', 'One address, port 80'], ['Pod 1 and pod 2', 'The same image, each with its own model'], ['Readiness probe', 'Only a loaded model gets questions'], ['Deployment', 'Keeps two copies alive']] },
    commandIntro: WHERE + ' The cluster `chai` from Stage 9 is running, and your namespace is `shop`.',
    commands: [
      c('Bring the image into the cluster', 'k3d image import forecast:1.0 --cluster chai', [['image import', 'Only for practice. In a company, the cluster loads it from a registry']], 'INFO[0000] Importing image(s) into cluster \'chai\'\nINFO[0000] Starting new tools node...\nINFO[0000] Saving 1 image(s) from runtime...\nINFO[0000] Importing images into nodes...\nINFO[0001] Removing the tarball(s) from image volume...\nINFO[0001] Removing k3d-tools node...\nINFO[0001] Successfully imported image(s)\nINFO[0001] Successfully imported 1 image(s) into 1 cluster(s)', L('The real output is longer and has colours.')),
      c('Write the plan, and start it', make('k8s.yaml', F.S15_K8S) + '\nkubectl apply -f k8s.yaml\nkubectl rollout status deployment/forecast', [['replicas: 2', 'Two copies'], ['readinessProbe', 'Asks `/health` until the model is loaded'], ['memory: 200Mi', 'Reserved for each copy'], ['runAsNonRoot', 'Kubernetes refuses root']], 'deployment.apps/forecast created\nservice/forecast created\ndeployment "forecast" successfully rolled out', { sample: true, note: 'You may see more lines while it waits.' }),
      c('Are both ready?', 'kubectl get pods -l app=forecast', [['1/1', 'The model is loaded'], ['-l', 'Only the pods with this label']], 'NAME                       READY   STATUS    RESTARTS   AGE\nforecast-9zbgn9pkw-8b2wj   1/1     Running   0          20s\nforecast-9zbgn9pkw-w8zcn   1/1     Running   0          20s', { sample: true, note: 'Your names are different.' }),
      c('Open a way in for a test', 'kubectl port-forward service/forecast 9000:80', [['9000:80', 'Port 9000 here leads to port 80 of the Service'], ['Second terminal', 'The command stays open. Work on in another one']], 'Forwarding from 127.0.0.1:9000 -> 8000\nForwarding from [::1]:9000 -> 8000', { note: 'Stop it with Ctrl+C when you are ready.' }),
      c('Ask the model in the cluster', "curl -s --json '{\"temp\": 18, \"weekend\": true}' localhost:9000/predict", [['246', 'Laptop, container, cluster: always the same answer']], '{"cups":246,"model":"1.0"}'),
      c('Build version 1.1', "sed -i 's/VERSION = \"1.0\"/VERSION = \"1.1\"/' app.py\ndocker build -q -t forecast:1.1 .\nk3d image import forecast:1.1 --cluster chai", [['1.1', 'A new number for each new model or program']], 'sha256:fdc67953c748d5bf3e2febb5620770e1107a253434dab439aca51e4eb7957c6b\nINFO[0001] Successfully imported 1 image(s) into 1 cluster(s)', { sample: true, note: 'Your number is different, and the real output is longer.' }),
      c('Change to the new version', 'kubectl set image deployment/forecast api=forecast:1.1\nkubectl rollout status deployment/forecast\nkubectl get deployment forecast -o jsonpath="{.spec.template.spec.containers[0].image}"', [['set image', 'Quick for practice. In a team you change the file in Git'], ['api', 'The name of the container']], 'deployment.apps/forecast image updated\nWaiting for deployment "forecast" rollout to finish: 1 out of 2 new replicas have been updated...\ndeployment "forecast" successfully rolled out\nforecast:1.1', { sample: true, note: 'You may see more lines while it waits.' }),
      c('Something is strange: go back', 'kubectl rollout undo deployment/forecast\nkubectl rollout status deployment/forecast\nkubectl get deployment forecast -o jsonpath="{.spec.template.spec.containers[0].image}"', [['undo', 'The version before'], ['forecast:1.0', 'We are back']], 'deployment.apps/forecast rolled back\nWaiting for deployment "forecast" rollout to finish: 1 out of 2 new replicas have been updated...\ndeployment "forecast" successfully rolled out\nforecast:1.0', { sample: true, note: 'Newer versions of kubectl also warn that the file on your disk does not fit any more. They are right: change the file too.' })
    ],
    errors: [
      ['Pod shows `OOMKilled`', 'The limit for memory is too small.', 'Measure with `kubectl top pod`, then raise the limit.'],
      ['Guests get errors for some seconds after each update', 'No readiness probe, so questions come before the model is loaded.', 'Add `readinessProbe` with `/health`.'],
      ['`ErrImageNeverPull` or `ImagePullBackOff`', 'The cluster does not have the image.', '`k3d image import`, or check the name and the registry.'],
      ['`Insufficient nvidia.com/gpu`', 'The pod wants a graphics card, and no machine has a free one.', 'Does the model really need it? Small models run without.'],
      ['Both versions answer with the same number', 'The new model has the old image number, and the old image is still in use.', 'A new number for each build. Never `latest`.']
    ],
    task: { intro: 'Run your model like a real service.', steps: ['Bring version 1.0 into the cluster, with two copies.', 'Delete one pod while you ask questions in a loop. Does anybody get an error?', 'Bring version 1.1, and watch the answers change from 1.0 to 1.1.', 'Go back to 1.0, and also change the file.', 'Set the memory limit to 50Mi. What happens? Read the reason with `kubectl describe pod`.', 'Add an automatic scaling, as in lesson 9-7. Why is it slower for a model than for a small web page?'], files: [['k8s.yaml', F.S15_K8S]], check: ['During the update, no question was lost.', 'I went back in less than a minute.', 'I have seen OOMKilled once, and can explain it.'] },
    fix: { scene: 'After each update, the website shows errors for ten seconds. The new pods are "Running" at once.', code: '      containers:\n        - name: api\n          image: forecast:1.2\n          ports:\n            - containerPort: 8000', ask: 'Which part is missing? Write its name.', accept: [/^readinessProbe:?$/], hint: 'Running does not mean ready. The model must be loaded first.', answer: 'readinessProbe', why: 'Without it, Kubernetes sends questions as soon as the program starts. The old copies are already gone, but the new model is still loading.' },
    quiz: [
      q('Why is the readiness probe so important for models?', ['Loading the model takes time, and until then it cannot answer', 'It makes the model better', 'It saves money', 'It is needed for the name'], 'Running is not the same as ready.'),
      q('Three copies of a model with 2 GB run. How much memory?', ['About 6 GB', '2 GB', 'Less than 2 GB', 'None'], 'Each copy has its own model.'),
      q('What is KServe?', ['A free add-on for Kubernetes, made for models', 'A cloud of Google', 'A database', 'A kind of graphics card'], 'It is useful with many models.'),
      q('You want to go back to the old model. What do you do?', ['`kubectl rollout undo`, and also change the file', 'Delete the cluster', 'Train again', 'Wait'], 'First repair, then look for the reason.')
    ],
    interview: [['How do you run a model on Kubernetes?', 'As a Deployment with a Service, a readiness probe that waits for the model, measured requests and limits, not as root, and a new image number for each model. Delivery by GitOps, and a rollback is ready.'], ['When would you use KServe or Kubeflow?', 'KServe when we have many models and want scaling to zero or canary releases. Kubeflow for a big team with many training pipelines. For one small model, a Deployment is enough.'], ['What do you look at with a GPU in Kubernetes?', 'It is given as a whole to one pod by default, it is expensive, and the image and drivers must fit. So I check first whether the model needs it, and I switch machines off when nobody uses them.']],
    docs: [doc('Deployments', 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/', 'Kubernetes'), doc('KServe', 'https://kserve.github.io/website/', 'KServe'), doc('Schedule GPUs', 'https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/', 'Kubernetes')],
    videos: [vid('hw17NDhjVHo', 'Build and Deploy your First MLOps project in 40 minutes to Kubernetes', 'Abhishek.Veeramalla', 'en'), vid('lzg1hMbSzfo', '☸️ Deploy Your First Machine Learning Project on Kubernetes | YAML | Docker | Hindi', 'Neural Arc', 'hi')],
    cards: [['Why does a model need a readiness probe?', 'It must be loaded before it can answer.'], ['Four copies, 1 GB model: how much memory?', 'About 4 GB. Each copy has its own.'], ['How do you go back to the old version?', '`kubectl rollout undo`, and change the file in Git too.'], ['When KServe?', 'With many models, for scaling to zero and canary releases.']]
  },

  { id: '15-9', stage: 15, minutes: 50, title: 'When the model gets old: drift and retraining',
    goal: 'Notice that a model does not fit any more, and replace it only with a better one.',
    why: ['In January a coffee shop opens next door. The forecast still says 200 cups. In reality you sell 140. No alarm, no error, all lamps are green, and each evening you throw away 60 cups.', 'That is the most dangerous thing about models: they fail **quietly**. So you must measure whether they are still right.'],
    terms: [['Drift', 'The world is not the same any more as in the training.'], ['Data drift', 'The input has changed: a much colder winter.'], ['Concept drift', 'The rule itself has changed: same weather, fewer guests.'], ['Ground truth', 'What really happened. We know it only in the evening.'], ['Retraining', 'Train again, with newer data.'], ['Champion, challenger', 'The old model against the new one. The better one wins.'], ['Threshold', 'The limit for the alarm.'], ['Feedback loop', 'The model changes the world that it later learns from.']],
    explain: [
      ['Four things to watch', ['**The service**: does it answer, how fast, how many errors? As in Stage 10.', '**The input**: are the values like in the training? You see this at once.', '**The answers**: does it suddenly always say the same?', '**The truth**: how far off were we really? This is the best sign, but it comes late. Sometimes after a day, for a loan after years.']],
      ['Data drift or concept drift?', ['Here the temperature is 6 degrees lower: the input has changed a little. But that is January, and the model knows cold days.', 'The error went from 7.5 to 57.9 cups. The **rule** has changed: a coffee shop is there. This is concept drift.', 'So a change of the input alone is not always bad. Look at the error, if you can.']],
      ['Training again is not the answer to everything', ['First ask: **why?** A broken thermometer? Then repair the thermometer, not the model.', 'A new model must win against the old one, with days that both have not seen.', 'Keep the old one. Perhaps the coffee shop closes again.']],
      ['Which data do you take?', ['Only the new days? Then the model forgets the summer. Only the old ones? Then it does not know the coffee shop.', 'Often: the last months, and then again and again. Our script takes only the new days, because the old rule is not true any more. In summer it must learn again.']],
      ['How often?', ['By a plan: each Monday. Simple and good.', 'By an alarm: when the error is too big.', 'With people: at the start a person looks at the comparison, and presses the button.']],
      ['What it costs: read this first', [FREE, SIM]]
    ],
    analogy: 'An old **street map**. When it was printed, it was perfect. Then came a new bridge and a one-way street. The map does not break. It still shows a way, quite sure of itself, straight into the river. So you compare it with the road now and then, and print it again.',
    diagram: { title: 'Watch, compare, replace', type: 'flow', loop: 'Again next Monday', items: [['New days', 'Forecast and truth'], ['Drift check', 'Error much bigger than in the test?'], ['Why?', 'Broken sensor or a new world?'], ['Train', 'A challenger with new data'], ['Compare', 'Only the better one stays']] },
    commandIntro: WHERE,
    commands: [
      c('First a healthy case', make('drift.py', F.S15_DRIFT) + '\npython drift.py sales.csv', [['LIMIT = 1.5', 'We accept an error up to 1.5 times as big'], ['OK', 'The model fits the days that it knows']], 'error in the test: 7.5 cups, error now: 7.1 cups\ntemperature: +0.0 degrees compared with the training\nOK'),
      c('Two months later', make('new_days.py', F.S15_NEW) + '\npython new_days.py\npython drift.py new_days.csv', [['140', 'In the script: 60 cups less, because of the coffee shop'], ['57.9', 'The model is wrong by 58 cups each day'], ['ALARM', 'The script ends with code 1. So a pipeline or cron can react']], 'new_days.csv is ready\nerror in the test: 7.5 cups, error now: 57.9 cups\ntemperature: -6.1 degrees compared with the training\nALARM: the model does not fit any more', bad('Without a message, you would only notice it by the thrown-away chai.')),
      c('Train a challenger', make('retrain.py', F.S15_RETRAIN) + '\npython retrain.py new_days.csv', [['days[:-20]', 'The challenger learns with the older ones of the new days'], ['days[-20:]', 'Both models are tested with the last 20 days'], ['55.5 against 7.1', 'A clear winner'], ['model-old.joblib', 'The way back']], 'old model: 55.5 cups wrong, new model: 7.1 cups wrong\nthe new model takes over, the old one is kept'),
      c('And if we do it again?', 'python retrain.py new_days.csv', [['7.1 against 7.1', 'Not better, so nothing changes. That is right']], 'old model: 7.1 cups wrong, new model: 7.1 cups wrong\nthe old model stays'),
      c('What has changed in the model?', 'python ask.py', [['start with', 'About 60 cups less than before'], ['temp, weekend, festival', 'Nearly the same. Only the number of guests changed, not their habits']], 'start with 236.8 cups\ntemp: -4.9\nweekend: +37.1\nfestival: +93.2'),
      c('Look every Monday at six', '(crontab -l 2>/dev/null; echo "0 6 * * 1 cd ~/shop/forecast && .venv/bin/python drift.py new_days.csv || echo DRIFT >> drift.log") | crontab -\ncrontab -l | tail -n 1', [['|| echo DRIFT', 'Only when the script ends with code 1'], ['In a company', 'A message to the team, as in lesson 10-5']], '0 6 * * 1 cd ~/shop/forecast && .venv/bin/python drift.py new_days.csv || echo DRIFT >> drift.log')
    ],
    errors: [
      ['All lamps are green, but the answers are wrong', 'You watch only the service, not the quality.', 'Save each forecast with its version, and compare it with the truth later.'],
      ['The alarm rings each day', 'The limit is too strict, or one day alone is not enough.', 'Compare a week, not a day. Agree on a limit that means something.'],
      ['The new model is worse than the old one', 'Too few new days, or mistakes in the data.', 'Keep the champion. Collect more days, and check the data.'],
      ['After the retraining the summer is wrong', 'The model learned only winter days.', 'Use more months, and train again regularly.'],
      ['The model trains itself worse and worse', 'It learns from its own answers. If you cook only 140 cups, you can never sell 200.', 'Write down also: were we sold out? Watch out for this feedback loop.']
    ],
    task: { intro: 'Be the doctor of your model.', steps: ['Run the drift check with old and new days.', 'Write down: is it data drift, concept drift, or both? How do you see it?', 'Put a mistake into a copy of `new_days.csv`: all temperatures 10 times too big. What does the check say? Would training again be right?', 'Train the challenger, and register it in MLflow as version 2.', 'Change `drift.py`, so that it also gives an alarm when more than 5% of the cells are empty.', 'Write a short plan for the team: who gets the alarm, what do they check first, who decides about the new model?'], files: [['new_days.py', F.S15_NEW], ['drift.py', F.S15_DRIFT], ['retrain.py', F.S15_RETRAIN]], check: ['I can explain data drift and concept drift with chai.', 'My check also finds broken data.', 'The old model is still there.'] },
    fix: { scene: 'The alarm rings. Ravi wants to train again at once. You look into the new table first.', code: 'date,temp,weekend,festival,cups\n2027-01-04,71.2,0,0,168\n2027-01-05,69.8,0,0,175', ask: 'What do you do first?', pick: ['Repair the data: the temperature comes in Fahrenheit now', 'Train again with these days', 'Raise the limit for the alarm', 'Switch the check off'], hint: '71 degrees in January?', answer: 'Find the source that sends Fahrenheit, and change it back to Celsius: `(f - 32) * 5 / 9`.', why: 'The world has not changed, only the unit. A model that learns from this is wrong again as soon as somebody repairs the thermometer.' },
    quiz: [
      q('What is concept drift?', ['The rule has changed: same weather, fewer guests', 'The server is too slow', 'The file has another name', 'The model was deleted'], 'With data drift, only the input changes.'),
      q('Why do you not see drift in the normal monitoring?', ['The service answers fast and without errors, only wrong', 'Models have no log', 'Prometheus is too small', 'Drift happens only at night'], 'You must compare with the truth.'),
      q('When does the challenger take over?', ['When it is better than the champion with days that both have not seen', 'Always, because it is newer', 'When it is bigger', 'Never'], 'New is not automatically better.'),
      q('The alarm rings. What is the first question?', ['Why? Is the data right?', 'Which graphics card do we buy?', 'Who made this mistake?', 'Can we delete the alarm?'], 'A broken sensor needs a repair, not a new model.')
    ],
    interview: [['What is drift, and how do you find it?', 'The world changes and the model does not. I compare the input with the training data, watch the answers, and as soon as the truth is known, I compare the error with the error of the test.'], ['How would you automate retraining?', 'By a plan and by an alarm. The pipeline checks the data, trains a challenger and compares it with the champion on new days. Only a better model is registered. At the start a person agrees.'], ['Your model became worse overnight. What do you do?', 'First the data: missing values, units, a changed source. Then the last release, and I go back if needed. Only when the world has really changed do I train again.']],
    docs: [doc('What is Evidently?', 'https://docs.evidentlyai.com/introduction', 'Evidently AI'), doc('Cross-validation: evaluating estimator performance', 'https://scikit-learn.org/stable/modules/cross_validation.html', 'scikit-learn')],
    videos: [vid('QJTRNxUxmuc', 'Machine Learning Model Drift - Concept Drift & Data Drift in ML - Explanation', '1littlecoder', 'en'), vid('jIiGBgLrvuw', 'Why Your ML Model is Failing: Data Drift & Concept Drift EXPLAINED In Hindi', 'AI SayI', 'hi')],
    cards: [['Data drift or concept drift: a coffee shop opens next door?', 'Concept drift: same weather, fewer guests.'], ['What is ground truth?', 'What really happened. Often you know it only later.'], ['When does a new model replace the old one?', 'Only when it is better on days that both have not seen.'], ['First question after a drift alarm?', 'Is the data right?']]
  },

  { id: '15-10', stage: 15, minutes: 55, title: 'ML in the cloud: AWS, Azure and Google side by side',
    goal: 'Know the ML services of the three big clouds, bring a model into a pretend SageMaker, and avoid the most expensive mistake.',
    why: ['In the job advert it says: "Experience with SageMaker, Azure ML or Vertex AI." You have never opened one of them. But you know every part inside: storage, training, registry, endpoint, monitoring.', 'In this lesson you learn the names. And you learn why an endpoint that you forgot can cost more than your rent.'],
    terms: [['Amazon SageMaker AI', 'The ML service of AWS.'], ['Azure Machine Learning', 'The ML service of Microsoft.'], ['Gemini platform (Vertex AI)', 'The ML service of Google Cloud. Google now writes Gemini platform on its pages. Many adverts and videos still say Vertex AI.'], ['Endpoint', 'A model that runs in the cloud and answers. It costs money as long as it exists.'], ['Workspace', 'In Azure: the place for all ML things of a team.'], ['Managed service', 'The provider takes care of the servers. You pay for it.'], ['Notebook', 'A page in the browser with code and results. In the cloud a computer runs behind it.'], ['Model artifact', 'The saved model, here `model.tar.gz` in S3.']],
    explain: [
      ['Same ideas, other names', ['Whole service: **SageMaker AI**, Azure Machine Learning, Gemini platform (Vertex AI).', 'Data: **S3**, Azure Blob Storage, Google Cloud Storage.', 'Images: **ECR**, Azure Container Registry, Google Artifact Registry.', 'Pipelines: **SageMaker Pipelines**, Azure ML pipelines, pipelines in the Gemini platform.', 'Lab book: **MLflow on SageMaker**, Azure ML with MLflow, experiments in the Gemini platform.', 'Shelf for models: **SageMaker Model Registry**, Azure ML registry, the model registry of the Gemini platform.', 'Model as a service: **real-time endpoint**, managed online endpoint, endpoint in the Gemini platform.', 'Ready-made language models: **Amazon Bedrock**, Microsoft Foundry, Gemini platform.']],
      ['What you know already fits', ['Your image from lesson 6 is the main part everywhere. SageMaker only wants two special addresses, `/ping` and `/invocations`, on port 8080.', 'MLflow, DVC and Docker work in all three clouds. If you build with them, you can move later.']],
      ['Which one should you learn?', ['The one in the adverts near you. All three are asked for.', 'A company with Office and Windows often has Azure. Many start-ups have AWS. Teams with much data often like Google.', 'Learn one, and be able to translate the words of the other two.']],
      ['Do you need it at all?', ['Small model, few questions: your container on a normal server or in a serverless service such as **AWS Lambda**, Azure Container Apps or Google Cloud Run is much cheaper. It costs nearly nothing when nobody asks.', 'The big ML services are good for big trainings, many models and big teams.']],
      ['What it costs: read this first', ['**In this lesson: nothing.** We use Moto, the pretend AWS on your computer, as in Stage 7. We do not practise in a real cloud.', '**An endpoint costs money every hour, also without a single question**, until you delete it. The same is true for a notebook that you left on. This is the most common expensive mistake.', 'SageMaker AI has a free amount for the first two months after your first use. Then you pay. If you ever try it for real: first a budget with an alarm, the smallest machine, and delete everything on the same day.']]
    ],
    analogy: 'Three big **wedding halls** in the city. All have a kitchen, tables, lights and a cook. In one the cook is called chef, in the other khansama. If you can organise a wedding, you can do it in all three. But never forget to give back the key in the evening: they count every hour, also when the hall is empty.',
    diagram: { title: 'Three clouds, the same parts', type: 'board', items: [['AWS', ['SageMaker AI', 'S3 and ECR', 'Model Registry', 'Real-time endpoint', 'Bedrock']], ['Azure', ['Azure Machine Learning', 'Blob Storage and ACR', 'Azure ML registry', 'Managed online endpoint', 'Microsoft Foundry']], ['Google Cloud', ['Gemini platform (Vertex AI)', 'Cloud Storage and Artifact Registry', 'Model registry', 'Endpoint', 'Gemini models']]] },
    commandIntro: 'The pretend AWS from Stage 7 is running: `./cloud.sh` and `export AWS_PROFILE=local`. Never run these commands with a real account.',
    commands: [
      c('Pack the model, and bring it to S3', 'tar -czf model.tar.gz model.joblib\naws s3 mb s3://chaicart-models\naws s3 cp model.tar.gz s3://chaicart-models/forecast/1.0/model.tar.gz', [['model.tar.gz', 'SageMaker wants the model in this form'], ['forecast/1.0/', 'The version is a part of the path']], 'make_bucket: chaicart-models\nupload: ./model.tar.gz to s3://chaicart-models/forecast/1.0/model.tar.gz'),
      c('Tell SageMaker about the model', 'aws sagemaker create-model --model-name forecast-1-0 \\\n  --execution-role-arn arn:aws:iam::123456789012:role/forecast \\\n  --primary-container Image=123456789012.dkr.ecr.ap-south-1.amazonaws.com/forecast:1.0,ModelDataUrl=s3://chaicart-models/forecast/1.0/model.tar.gz', [['execution-role-arn', 'With these rights the model runs. It should only read this bucket'], ['Image', 'Your container from ECR'], ['ModelDataUrl', 'The model from S3']], '{\n    "ModelArn": "arn:aws:sagemaker:ap-south-1:123456789012:model/forecast-1-0"\n}'),
      c('Which machine, and how many?', 'aws sagemaker create-endpoint-config --endpoint-config-name forecast-1-0 \\\n  --production-variants VariantName=main,ModelName=forecast-1-0,InstanceType=ml.t2.medium,InitialInstanceCount=1', [['production-variants', 'More than one is possible. So you give a new model only 10% of the questions'], ['ml.t2.medium', 'A small machine. This line decides the price']], '{\n    "EndpointConfigArn": "arn:aws:sagemaker:ap-south-1:123456789012:endpoint-config/forecast-1-0"\n}'),
      c('Start the endpoint', 'aws sagemaker create-endpoint --endpoint-name forecast --endpoint-config-name forecast-1-0\naws sagemaker describe-endpoint --endpoint-name forecast | jq -r .EndpointStatus', [['create-endpoint', '**In a real account the clock starts now**, and runs day and night'], ['InService', 'Ready. In the real cloud this takes some minutes']], '{\n    "EndpointArn": "arn:aws:sagemaker:ap-south-1:123456789012:endpoint/forecast"\n}\nInService'),
      c('Delete it, always', 'aws sagemaker delete-endpoint --endpoint-name forecast\naws sagemaker delete-endpoint-config --endpoint-config-name forecast-1-0\naws sagemaker delete-model --model-name forecast-1-0\naws s3 rb s3://chaicart-models --force', [['delete-endpoint', 'Stops the costs. The other two only tidy up'], ['rb --force', 'Deletes the bucket with everything in it. Only for practice']], 'delete: s3://chaicart-models/forecast/1.0/model.tar.gz\nremove_bucket: chaicart-models'),
      c('Check that nothing is left', "aws sagemaker list-endpoints | jq '.Endpoints | length'\naws s3 ls", [['0', 'No endpoint is running any more'], ['One region', 'In a real account, look into each region that you used']], '0')
    ],
    errors: [
      ['A bill of hundreds of dollars for a practice project', 'An endpoint or a notebook was left on.', 'Delete endpoints on the same day. Set a budget with an alarm before the first click.'],
      ['ResourceLimitExceeded', 'New accounts may not start big machines.', 'Take a smaller one, or ask for more in Service Quotas.'],
      ['The endpoint status is `Failed`', 'The container does not answer on `/ping`, or it may not read the model.', 'Look at the logs in CloudWatch, then at the rights of the role.'],
      ['AccessDenied for the bucket', 'The role of the model may not read the bucket.', 'Give it `s3:GetObject` for exactly this folder.'],
      ['In Google Cloud the endpoint cannot be deleted', 'A model is still deployed on it.', 'First undeploy the model, then delete the endpoint.']
    ],
    task: { intro: 'Translate your project into three languages.', steps: ['Do all steps of this lesson with the pretend AWS, and prove that nothing is left.', 'Make a table with three columns: which service would you use for data, image, training, registry, endpoint and monitoring at AWS, Azure and Google?', 'Look up the price of the smallest real-time machine at one provider. What does it cost in a month with 730 hours, if nobody asks anything? Write the date next to it.', 'Compare it with a small container service that switches off.', 'Read three job adverts for MLOps near you. Which cloud do they want?', 'Write a recommendation for ChaiCart: one page, with costs, and one reason against it.'], files: [], check: ['No endpoint and no bucket is left.', 'I can name the ML service of all three clouds.', 'I know what an endpoint costs when nobody uses it.'] },
    fix: { scene: 'Asha tried SageMaker in a real account on Friday. "I have deleted everything!" On Monday the costs are still going up.', code: 'aws sagemaker delete-model --model-name forecast-1-0\naws sagemaker delete-endpoint-config --endpoint-config-name forecast-1-0', ask: 'Which command did she forget? Write its name, such as `delete-...`.', accept: [/^(aws\s+sagemaker\s+)?delete-endpoint(\s+--endpoint-name\s+[\w-]+)?$/], hint: 'What is still running, and counts the hours?', answer: 'delete-endpoint', why: 'The endpoint has its own machine and runs on, even when the model and the configuration are gone from the list.' },
    quiz: [
      q('What is the ML service of Azure called?', ['Azure Machine Learning', 'SageMaker', 'Vertex AI', 'Bedrock'], 'SageMaker is AWS, Vertex AI is the well-known older name at Google.'),
      q('Nobody asks your real-time endpoint for a week. What does it cost?', ['As much as with questions: you pay for the running machine', 'Nothing', 'Only one cent', 'Only the storage'], 'So delete it when you do not need it.'),
      q('What helps you to move between the clouds?', ['Open tools such as Docker, MLflow and DVC', 'A longer contract', 'A bigger machine', 'A second screen'], 'They work everywhere.'),
      q('A small model gets ten questions a day. What fits?', ['A container service that switches off when nobody asks', 'A machine with a graphics card, day and night', 'Three endpoints in three clouds', 'A Kubernetes cluster only for this'], 'You pay only for the moments of work.')
    ],
    interview: [['Compare SageMaker, Azure ML and Vertex AI.', 'All three have notebooks, training, pipelines, a registry, endpoints and monitoring. I choose by the cloud the company already has, the knowledge of the team, the region and the price. With Docker and MLflow, the change is easier.'], ['How do you control the costs of ML in the cloud?', 'Budgets with alarms, tags, small machines, switching off notebooks and test endpoints automatically, cheap spare machines for training, and a serverless or batch solution when few questions come.'], ['You only know AWS, and we use Azure. Is this a problem?', 'No. I know the ideas, and which Azure service belongs to each AWS service. I need some time for the names, the rights and the portal. I have built the same model with open tools.']],
    docs: [doc('Delete endpoints and resources', 'https://docs.aws.amazon.com/sagemaker/latest/dg/realtime-endpoints-delete-resources.html', 'Amazon Web Services'), doc('Amazon SageMaker AI pricing', 'https://aws.amazon.com/sagemaker/ai/pricing/', 'Amazon Web Services'), doc('Online endpoints for real-time inference', 'https://learn.microsoft.com/en-us/azure/machine-learning/concept-endpoints-online', 'Microsoft'), doc('MLflow and Azure Machine Learning', 'https://learn.microsoft.com/en-us/azure/machine-learning/concept-mlflow', 'Microsoft'), doc('Undeploy a model and delete the endpoint', 'https://docs.cloud.google.com/vertex-ai/docs/predictions/undeploy-model', 'Google')],
    videos: [vid('9uQSdS5f6ms', 'AWS SageMaker vs Azure ML: Which One is Better for your ML Projects  🤔', 'ClickIT DevOps & Software Development', 'en'), vid('aGnnmUXr8Q8', '👉 AWS SageMaker Kya Hai Aur Kyun Use Hota Hai? | AWS AI/ML | Hindi #AWSSageMaker', 'Technical Cloud Knowledge', 'hi')],
    cards: [['The ML services of AWS, Azure and Google?', 'SageMaker AI, Azure Machine Learning, Gemini platform (Vertex AI).'], ['What does an endpoint cost when nobody asks?', 'The full price of the machine, every hour.'], ['Which command stops the costs of an endpoint?', '`aws sagemaker delete-endpoint`'], ['Which tools work in all three clouds?', 'Docker, MLflow, DVC, Kubernetes.']]
  }
  );
})();
