/* Stage 7: Cloud (AWS).
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only.
   All commands run against Moto, a pretend AWS in a container. Real AWS is always optional, with the costs first.
   DQ.labs (in sim-07.js) prepares the simulator for each lesson. tests.html runs the commands and compares the output. */
(function () {
  const c = (goal, cmd, parts, out, more) => Object.assign({ os: 'all', goal, cmd, parts, out }, more);
  const q = (question, o, w) => ({ q: question, o, w });
  const L = note => ({ sample: true, check: true, note }); // ids and times differ, the rest is tested
  const QUIET = '(no message means it worked)';
  const doc = (title, url, by) => ({ title, url, by });
  const aws = (path, title) => doc(title, 'https://docs.aws.amazon.com/' + path, 'Amazon Web Services');
  const price = (path, title) => doc(title, 'https://aws.amazon.com/' + path, 'Amazon Web Services');
  const vid = (id, title, teacher, lang) => ({ id, title, teacher, lang });

  const F = {
    S7_CLOUD: `#!/usr/bin/env bash
# Starts a new, empty pretend AWS on this computer. The profile "local" points to it.
set -euo pipefail
docker rm -f cloud >/dev/null 2>&1 || true
docker run -d --name cloud -p 127.0.0.1:5000:5000 motoserver/moto:5.2.7 >/dev/null
aws configure set aws_access_key_id practice --profile local
aws configure set aws_secret_access_key practice --profile local
aws configure set region ap-south-1 --profile local
aws configure set endpoint_url http://127.0.0.1:5000 --profile local
aws configure set cli_pager "" --profile local
until curl -s -o /dev/null http://127.0.0.1:5000/moto-api/; do sleep 1; done
echo "The pretend AWS is ready. Now run: export AWS_PROFILE=local"
`,
    S7_BUDGET: `{
  "BudgetName": "practice",
  "BudgetLimit": { "Amount": "5", "Unit": "USD" },
  "TimeUnit": "MONTHLY",
  "BudgetType": "COST"
}
`,
    S7_NOTIFY: `[
  {
    "Notification": {
      "NotificationType": "ACTUAL",
      "ComparisonOperator": "GREATER_THAN",
      "Threshold": 50,
      "ThresholdType": "PERCENTAGE"
    },
    "Subscribers": [ { "SubscriptionType": "EMAIL", "Address": "you@example.com" } ]
  },
  {
    "Notification": {
      "NotificationType": "FORECASTED",
      "ComparisonOperator": "GREATER_THAN",
      "Threshold": 100,
      "ThresholdType": "PERCENTAGE"
    },
    "Subscribers": [ { "SubscriptionType": "EMAIL", "Address": "you@example.com" } ]
  }
]
`,
    S7_POLICY: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::chaicart-asha-2026"
    },
    {
      "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::chaicart-asha-2026/*"
    }
  ]
}
`,
    S7_TRUST: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "ec2.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }
  ]
}
`,
    S7_LIFE: `{
  "Rules": [
    {
      "ID": "delete-old-versions",
      "Status": "Enabled",
      "Filter": { "Prefix": "" },
      "NoncurrentVersionExpiration": { "NoncurrentDays": 30 }
    }
  ]
}
`,
    S7_NETWORK: `#!/usr/bin/env bash
# Builds the network of the shop, and writes all ids to ids.env.
set -euo pipefail

new() { aws ec2 "$@" --output text; }
name() { echo "ResourceType=$1,Tags=[{Key=Name,Value=$2},{Key=project,Value=chaicart}]"; }
subnet() { new create-subnet --vpc-id "$VPC" --cidr-block "$2" --availability-zone "$REGION$3" --tag-specifications "$(name subnet "$1")" --query Subnet.SubnetId; }
group() { new create-security-group --group-name "$1" --description "$2" --vpc-id "$VPC" --query GroupId; }

REGION=$(aws configure get region)
VPC=$(new create-vpc --cidr-block 10.0.0.0/16 --tag-specifications "$(name vpc shop)" --query Vpc.VpcId)

# Two public and two private subnets, in two Availability Zones
PUBLIC_A=$(subnet public-a 10.0.1.0/24 a)
PUBLIC_B=$(subnet public-b 10.0.2.0/24 b)
PRIVATE_A=$(subnet private-a 10.0.11.0/24 a)
PRIVATE_B=$(subnet private-b 10.0.12.0/24 b)

# The way to the internet, for the public subnets only
IGW=$(new create-internet-gateway --tag-specifications "$(name internet-gateway shop)" --query InternetGateway.InternetGatewayId)
new attach-internet-gateway --internet-gateway-id "$IGW" --vpc-id "$VPC"
TABLE=$(new create-route-table --vpc-id "$VPC" --tag-specifications "$(name route-table public)" --query RouteTable.RouteTableId)
new create-route --route-table-id "$TABLE" --destination-cidr-block 0.0.0.0/0 --gateway-id "$IGW" >/dev/null
for id in "$PUBLIC_A" "$PUBLIC_B"; do
  new associate-route-table --route-table-id "$TABLE" --subnet-id "$id" >/dev/null
  new modify-subnet-attribute --subnet-id "$id" --map-public-ip-on-launch
done

# Three firewalls: the world -> web -> app -> db
WEB=$(group web "The load balancer")
APP=$(group app "The shop servers")
DB=$(group db "The database")
new authorize-security-group-ingress --group-id "$WEB" --protocol tcp --port 80 --cidr 0.0.0.0/0 >/dev/null
new authorize-security-group-ingress --group-id "$APP" --protocol tcp --port 8000 --source-group "$WEB" >/dev/null
new authorize-security-group-ingress --group-id "$DB" --protocol tcp --port 5432 --source-group "$APP" >/dev/null

cat > ids.env <<END
VPC=$VPC
PUBLIC_A=$PUBLIC_A
PUBLIC_B=$PUBLIC_B
PRIVATE_A=$PRIVATE_A
PRIVATE_B=$PRIVATE_B
IGW=$IGW
TABLE=$TABLE
WEB=$WEB
APP=$APP
DB=$DB
END
echo "The network is ready. The ids are in ids.env."
`,
    S7_DATA: `#!/bin/bash
# The server runs this once, as root, at its first start.
dnf install -y docker
systemctl enable --now docker
docker run -d --name shop --restart unless-stopped -p 8000:8000 ghcr.io/your-name/chaicart:COMMIT
`
  };
  Object.assign(DQ.stageFiles, F);
  const make = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text + 'EOF';
  const START = 'Start with `./cloud.sh` and `export AWS_PROFILE=local` from lesson 1. Then all commands go to the pretend AWS on your computer, and cost nothing. ';
  const IDS = 'Your ids are different. AWS makes a new one for each thing.';
  const inOne = vid('N4sJj-SxX00', 'AWS in ONE VIDEO 🔥 For Beginners 2026 [HINDI] | MPrashant', 'M Prashant', 'hi');

  DQ.lessons.push(
  {
    id: '7-1', stage: 7, minutes: 55, title: 'What is the cloud? Costs first',
    goal: 'Explain regions, zones and shared responsibility, and set a budget alarm before anything else.',
    why: ['Before the festival, ChaiCart has 100 visitors an hour. In the festival week it has 20,000. One computer under the counter cannot do this, and buying ten for one week is silly.', 'In the **cloud** you rent computers by the second, and give them back. But a rented thing that you forget keeps costing money. So this stage begins with the bill.'],
    terms: [['Cloud', 'Computers, storage and services of another company that you rent over the internet and pay by use.'], ['AWS', 'Amazon Web Services, the cloud of Amazon.'], ['Region', 'A place in the world with data centres of AWS, such as `ap-south-1` in Mumbai.'], ['Availability Zone (AZ)', 'One or more data centres inside a region, with their own power and network.'], ['Shared responsibility', 'AWS protects the buildings and machines. You protect what you put on them.'], ['Budget', 'An amount that you choose. AWS sends an e-mail when you come near it.'], ['Moto', 'A free program that pretends to be AWS on your own computer.'], ['Profile', 'A named group of settings for the `aws` command.']],
    explain: [
      ['What you rent', ['**IaaS** (infrastructure as a service): you rent a bare server, and do the rest yourself. Example: EC2.', '**PaaS** (platform as a service): you rent a ready service, such as a database that AWS keeps running. Example: RDS.', '**SaaS** (software as a service): you use a finished program in the browser. Example: a web mail.']],
      ['Regions and zones', ['Choose the region near your customers, because distance is time. Prices and laws also differ from region to region.', 'Each region has at least three Availability Zones. A fire or a power cut normally hits only one. So important things run in **two zones**.', 'In December 2026 AWS counted 40 regions with 127 zones.']],
      ['Who is responsible for what?', ['AWS: buildings, power, hardware, and the software below your rented thing.', 'You: who may sign in, what is open to the internet, your data, and updates inside your own servers.', 'Most famous "cloud leaks" were settings of the customer, not mistakes of the provider.']],
      ['**What it costs: read this before you open an account**', ['We read these rules on the pages of AWS in December 2026. **They can change, so read them again on the day.**', 'New customers can choose a **free plan**. It gives 100 US dollars of credit, and up to 100 more for small tasks. It ends after 6 months, or when the credit is used up. AWS says that you are not charged unless you move to a **paid plan**.', 'This is only for people who never had an AWS account. **Careful:** joining AWS Organizations moves you to the paid plan automatically. When the free plan ends, AWS closes the account. You have 90 days to change to the paid plan, then everything is deleted.', 'On a **paid plan** there is no stop at zero. A budget sends an e-mail. **It does not switch anything off.**', 'Costs reach the bill hours later, so an alarm is late too. The best protection is to delete things on the same day.']],
      ['The free local way', ['You need **no account** for this stage. We use **Moto**, a pretend AWS in a container. The `aws` commands are the same as for the real one.', 'Moto remembers what you make, and answers like AWS. But its servers are only entries in a list. No page opens on them, and nobody can sign in.', 'It keeps everything in memory. When the container stops, all is gone. For practice this is good: a new cloud in three seconds.']]
    ],
    analogy: 'The cloud is **electricity from the grid**. You do not build a power station for one lamp. You use what you need, and the meter counts. And if you leave the heater on when you go on holiday, the meter counts that too.',
    diagram: { title: 'From the world to one server', type: 'flow', items: [['AWS', 'Many regions in the world'], ['Region', 'Mumbai: ap-south-1'], ['Zone', 'ap-south-1a, 1b, 1c'], ['Your server', 'Runs in one zone']] },
    commandIntro: 'These commands run on your practice server from Stage 5, with Docker. They need no AWS account and cost nothing.',
    commands: [
      c('Install the AWS command line', 'sudo snap install aws-cli --classic', [['snap', 'Another way to install programs on Ubuntu'], ['aws-cli', 'The official package of AWS'], ['--classic', 'The program may read your files']], 'aws-cli (v2/stable) 2.35.21 from Amazon Web Services (aws✓) installed', { sample: true, note: 'On Windows and Mac, use the installer from the documentation below.' }),
      c('Look at the version', 'aws --version', [['--version', 'You need 2.32 or newer for this stage']], 'aws-cli/2.35.21 Python/3.14.3 Linux/6.8.0-51-generic exe/x86_64.ubuntu.24', { sample: true, note: 'Your numbers are different.' }),
      c('Start the pretend AWS', 'docker run -d --name cloud -p 127.0.0.1:5000:5000 motoserver/moto:5.2.7', [['--name cloud', 'The name of the container'], ['127.0.0.1:5000', 'Only your own computer can reach it'], ['motoserver/moto', 'The free program Moto']], 'c0643d2d4fce37105c4f8b9ad72cd29cc42b8427a9f50becc5cf2331c8c2836e', { sample: true, note: 'The first time, Docker also shows the download.' }),
      c('Make a profile that points to it', "aws configure set aws_access_key_id practice --profile local\naws configure set aws_secret_access_key practice --profile local\naws configure set region ap-south-1 --profile local\naws configure set endpoint_url http://127.0.0.1:5000 --profile local\naws configure set cli_pager \"\" --profile local", [['--profile local', 'These settings get the name `local`'], ['practice', 'Moto accepts any key. It is not a secret'], ['endpoint_url', '**The important line.** It sends the commands to your computer, and not to Amazon'], ['cli_pager ""', 'Print answers directly, without a reading program']], QUIET),
      c('Use this profile in this terminal', 'export AWS_PROFILE=local', [['export', 'Also valid for programs that you start here'], ['AWS_PROFILE', 'The `aws` command reads this variable']], QUIET, { note: 'Do this in each new terminal. Without it you get "Unable to locate credentials", which is a good and safe mistake.' }),
      c('Ask: who am I?', 'aws sts get-caller-identity', [['sts', 'The AWS service for identities'], ['get-caller-identity', 'Shows the account and the user']], '{\n    "UserId": "AKIAIOSFODNN7EXAMPLE",\n    "Account": "123456789012",\n    "Arn": "arn:aws:sts::123456789012:user/moto"\n}', { note: 'The account `123456789012` is the pretend one. **Always look at this number before you change anything.** With another number you are in a real account.' }),
      c('List the zones of the region', "aws ec2 describe-availability-zones --query 'AvailabilityZones[].ZoneName' --output text", [['describe-...', 'Read commands of AWS often start like this'], ['--query', 'Takes only a part of the answer'], ['--output text', 'Plain text in place of JSON']], 'ap-south-1a\tap-south-1b\tap-south-1c'),
      c('Write the budget', make('budget.json', F.S7_BUDGET), [['Amount', 'The limit for one month'], ['TimeUnit', 'Starts again every month']], QUIET),
      c('Write who gets an e-mail, and when', make('notify.json', F.S7_NOTIFY), [['ACTUAL, 50', 'When half of the money is spent'], ['FORECASTED, 100', 'When AWS expects that the month ends above the limit'], ['Address', 'In a real account, write your own address']], QUIET),
      c('Create the budget with its alarms', 'ACCOUNT=$(aws sts get-caller-identity --query Account --output text)\naws budgets create-budget --account-id "$ACCOUNT" --budget file://budget.json --notifications-with-subscribers file://notify.json', [['ACCOUNT=$(...)', 'Keeps the account number'], ['file://', 'Read the value from this file']], QUIET),
      c('Check it', "aws budgets describe-budgets --account-id \"$ACCOUNT\" --query 'Budgets[].[BudgetName,BudgetLimit.Amount,BudgetLimit.Unit]' --output text", [['[a,b,c]', 'Three fields of each budget']], 'practice\t5\tUSD')
    ],
    errors: [
      ['"Unable to locate credentials"', 'No profile is chosen, or it has no key.', 'Run `export AWS_PROFILE=local`.'],
      ['"Could not connect to the endpoint URL: http://127.0.0.1:5000/"', 'The container is not running.', '`docker start cloud`. The pretend AWS is then empty again.'],
      ['"port is already allocated" when the container starts', 'Your own registry from Stage 5 uses port 5000.', '`docker ps` shows its name. Stop it with `docker stop NAME`, remove the failed container with `docker rm cloud`, and start again.'],
      ['"The config profile (locl) could not be found"', 'A typing mistake in the name.', '`aws configure list-profiles` shows all names.'],
      ['The account number is not 123456789012', 'Your commands go to a real account.', 'Stop. Check `echo $AWS_PROFILE` and `aws configure get endpoint_url`.'],
      ['The bill is higher than the budget', 'A budget only warns.', 'Find out what costs money under **Billing**, in **Cost Explorer**, and delete it. Lesson 10 shows how.']
    ],
    task: { intro: 'Get your free cloud, and set the alarm. Do this before every other lesson.', steps: ['Save the file `cloud.sh` below, and run `chmod +x cloud.sh`. From now on it gives you a new, empty cloud in one step.', 'Run `./cloud.sh`, then `export AWS_PROFILE=local`, then `aws sts get-caller-identity`.', 'Create the budget from this lesson.', 'Run `docker restart cloud`, wait a moment, and list the budgets again. What happened, and why?', 'Read the page about the free plan below. Write in your notes: how much credit, how long, and what happens at the end.', '**Only if you want a real account:** first choose the free plan, then switch on MFA for the root user, then make the same budget with your own e-mail. Do nothing else on this day.'], files: [['cloud.sh', F.S7_CLOUD]], check: ['My commands go to the account 123456789012', 'I can explain region, zone and shared responsibility', 'I know that a budget warns, but does not stop anything'] },
    fix: { scene: 'Ravi wants to practise on Moto. He is careful, and asks first who he is.', code: '$ aws sts get-caller-identity --query Account --output text\n847201936650\n$ aws configure get endpoint_url\n$ echo "$AWS_PROFILE"\n\n$ aws configure list-profiles\ndefault\nlocal', ask: 'This is a real account! Which command sends his next commands to the pretend AWS?', accept: [/^export\s+AWS_PROFILE=["']?local["']?$/, /^\$env:AWS_PROFILE\s*=\s*["']local["']$/i], hint: 'The variable is empty, so the profile `default` is used.', answer: 'export AWS_PROFILE=local', why: 'The profile `local` has the setting `endpoint_url`, which points to your computer. The number of the account shows where you are.' },
    quiz: [
      q('What does an AWS budget do at its limit?', ['It sends you a message', 'It switches off all servers', 'It closes the account', 'It pays the rest for you'], 'A normal budget warns. The things keep running, and keep costing.'),
      q('Why run a shop in two Availability Zones?', ['A power cut or fire normally hits only one', 'It is free', 'Pages get more beautiful', 'AWS does not allow one'], 'Zones have their own power and network.'),
      q('Who must make sure that your files are not open to the world?', ['You', 'AWS', 'Your internet provider', 'Nobody'], 'Settings and data are the part of the customer.'),
      q('Which setting sends the commands to your own computer?', ['`endpoint_url`', '`region`', '`cli_pager`', '`output`'], 'It is the address to which the `aws` command talks.')
    ],
    interview: [['What is the difference between a region and an Availability Zone?', 'A region is a place in the world, such as Mumbai. It has several Availability Zones. Each is one or more data centres with its own power and network, close enough for fast connections.'], ['Explain the shared responsibility model.', 'The provider is responsible for security **of** the cloud: buildings, hardware, base software. The customer is responsible for security **in** the cloud: access, settings, data and updates on own servers.'], ['How do you keep cloud costs under control?', 'Budgets with alarms, tags that show who owns what, small sizes first, switching off or deleting unused things, and a regular look at the bill. In my learning project I used a local pretend AWS, so practice cost nothing.']],
    docs: [aws('awsaccountbilling/latest/aboutv2/free-tier-plans.html', 'Free plan and paid plan'), price('free/free-tier-faqs/', 'Questions about the free plan'), aws('cost-management/latest/userguide/budgets-managing-costs.html', 'AWS Budgets'), price('compliance/shared-responsibility-model/', 'Shared responsibility'), aws('cli/latest/userguide/getting-started-install.html', 'Install the AWS CLI'), doc('Moto: server mode', 'https://docs.getmoto.org/en/latest/docs/server_mode.html', 'Moto')],
    videos: [vid('rSYPGrlH8Qc', 'AWS Regions & Availability Zones Explained | AWS Global Infrastructure for Beginners', 'CodeLucky', 'en'), vid('4WmGPqiTbWg', 'Set Up a Safe AWS Account: Free Plan, Budget Alerts, Cost Explorer | Ch.3', 'PM Techhub', 'en'), vid('KmNZo741hsg', 'Learn AWS Billing, Monitoring & VPC in One Shot (Hindi)', 'TrainWithShubham', 'hi')],
    cards: [['Region or zone?', 'A region is a place in the world. A zone is one part of it, with its own power and network.'], ['Does a budget stop the costs?', 'No. It only sends a message.'], ['Which command shows who you are in AWS?', '`aws sts get-caller-identity`'], ['Shared responsibility in one sentence?', 'AWS protects the cloud, you protect what you put into it.']]
  },
  {
    id: '7-2', stage: 7, minutes: 50, title: 'IAM: who may do what?',
    goal: 'Give people and servers exactly the rights that they need, without long-lived keys.',
    why: ['Ravi puts an access key with all rights into the code, and pushes it to a public repository. Programs search GitHub for such keys day and night. Next morning, 40 foreign servers run on the bill of the shop.', 'With **IAM** each person and each program gets only the rights for its own work. A lost key of the menu reader can then read the menu, and nothing more.'],
    terms: [['IAM', 'Identity and Access Management: the AWS service for users and rights.'], ['Root user', 'The owner of the account. It can do everything, so use it nearly never.'], ['User', 'One person or program in the account.'], ['Group', 'A list of users that get the same rights.'], ['Role', 'Rights without a password. A person, a server or a pipeline takes the role for a short time.'], ['Policy', 'A JSON text that says what is allowed or denied.'], ['ARN', 'Amazon Resource Name: the full, unique name of a thing in AWS.'], ['MFA', 'A second proof at sign-in, such as a code from your phone.']],
    explain: [
      ['How AWS decides', ['At the start **everything is forbidden**.', 'A policy with `Allow` opens a door.', 'A policy with `Deny` closes it, and **a `Deny` always wins**.', 'This idea is called **least privilege**: give only what the work needs.']],
      ['How to read a policy', ['`Effect`: `Allow` or `Deny`.', '`Action`: what, for example `s3:GetObject`. The part before the colon is the service.', '`Resource`: on which thing, as an ARN.', 'The word `*` means "all". `"Action": "*"` with `"Resource": "*"` is full power.', 'For S3, listing works on the **bucket**, and reading works on the **objects** in it, written with `/*`. So our policy has two parts.']],
      ['Users or roles?', ['An **access key** of a user works until somebody deletes it. If it leaks, it is open for months.', 'A **role** gives keys that end after some hours, and are renewed without your work.', 'A server gets a role through an **instance profile**. A pipeline in GitHub gets one with **OIDC**: GitHub gives the job a signed proof of who it is, and AWS gives short keys in return. In both cases no key is stored.']],
      ['How people sign in today', ['`aws login` opens the browser. You sign in as on the website, and the command gets a short key. It needs version 2.32 or newer. `aws logout` ends it.', 'Companies with many accounts use **IAM Identity Center**, with one sign-in for all people.', 'Switch on **MFA** for the root user on the first day, and make no access key for it.']],
      ['What it costs, and the free local way', ['IAM itself is free, also in a real account.', 'Moto stores users, roles and policies, but **does not check them**: there you may always do everything. The real AWS checks each command.', 'In a real account, **CloudTrail** keeps the events of the last 90 days. There you can see who did what.']]
    ],
    analogy: 'IAM is the **key box of a hotel**. A guest card opens one room, and only until the day you leave. The cleaner has a card for one floor. The master key lies in the safe, and nobody carries it in a pocket.',
    diagram: { title: 'Three ways to get rights', type: 'board', items: [['User in a group', ['Priya', 'group shop-readers', 'policy: read one bucket']], ['Server with a role', ['EC2 server', 'instance profile', 'role shop-server']], ['Pipeline with a role', ['GitHub Actions', 'OIDC, no key', 'role shop-deploy']]] },
    commandIntro: START + 'In a real account these commands are also free, but do not try them with the root user.',
    commands: [
      c('Make a group', 'aws iam create-group --group-name shop-readers --query Group.Arn --output text', [['create-group', 'The group is empty at first'], ['Group.Arn', 'Show only the full name']], 'arn:aws:iam::123456789012:group/shop-readers'),
      c('Write what the group may do', make('read-menu.json', F.S7_POLICY), [['Version', 'Always this date. It is the version of the language, not your date'], ['s3:ListBucket', 'See the names of the files'], ['s3:GetObject', 'Read a file'], ['/*', 'All objects in this bucket']], QUIET, { note: 'Bucket names are unique in the world. Write your own name for `chaicart-asha-2026`.' }),
      c('Give this policy to the group', 'aws iam put-group-policy --group-name shop-readers --policy-name read-menu --policy-document file://read-menu.json', [['put-group-policy', 'Writes the policy directly into the group'], ['--policy-document', 'The JSON file']], QUIET),
      c('Make a user', 'aws iam create-user --user-name priya --query User.Arn --output text', [['create-user', 'Without a password and without a key, so nobody can sign in yet']], 'arn:aws:iam::123456789012:user/priya'),
      c('Put her into the group', 'aws iam add-user-to-group --user-name priya --group-name shop-readers', [['add-user-to-group', 'Now she has the rights of the group']], QUIET),
      c('Check it', "aws iam list-groups-for-user --user-name priya --query 'Groups[].GroupName' --output text", [['list-groups-for-user', 'All groups of one user']], 'shop-readers'),
      c('Write who may take a role', make('trust.json', F.S7_TRUST), [['Principal', 'Who may take the role: here the service EC2'], ['sts:AssumeRole', 'The action "take this role"']], QUIET),
      c('Make a role for servers', 'aws iam create-role --role-name shop-server --assume-role-policy-document file://trust.json --query Role.Arn --output text', [['create-role', 'A role has no password'], ['--assume-role-policy-document', 'The trust policy from the last step']], 'arn:aws:iam::123456789012:role/shop-server'),
      c('Give the role a ready-made policy of AWS', 'aws iam attach-role-policy --role-name shop-server --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore', [['attach-role-policy', 'Connects a policy that already exists'], ['iam::aws:policy', 'Made by AWS, not by you'], ['AmazonSSMManagedInstanceCore', 'Lets you open a shell on the server without SSH. Lesson 5 needs it']], QUIET),
      c('See what the role may do', "aws iam list-attached-role-policies --role-name shop-server --query 'AttachedPolicies[].PolicyName' --output text", [['list-attached-role-policies', 'Only the attached ones. `list-role-policies` shows the ones written inside']], 'AmazonSSMManagedInstanceCore')
    ],
    errors: [
      ['"AccessDenied ... is not authorized to perform: s3:GetObject"', 'No policy allows it, or one denies it.', 'The message names the user, the action and the thing. Add exactly this right, not `*`.'],
      ['"MalformedPolicyDocument"', 'The JSON is broken, or a field is missing.', 'Check it with `python3 -m json.tool read-menu.json`.'],
      ['"EntityAlreadyExists"', 'The name is in use.', 'Take another name, or use the one that is there.'],
      ['"DeleteConflict ... must detach all policies first"', 'The role or user still has policies.', 'Detach and delete them first.'],
      ['Listing works, but reading does not', 'The policy has the ARN of the bucket without `/*`.', 'Objects need `arn:aws:s3:::NAME/*`.']
    ],
    task: { intro: 'Plan and build the rights of the small shop team.', steps: ['Make a table on paper: Priya (reads the menu), Ravi (deploys), the server, the pipeline. What does each one need? What never?', 'Build the group, the user and the role from this lesson.', 'Write a second policy `upload-menu.json` that also allows `s3:PutObject`, but only for `menu.txt`.', 'Make a group `shop-editors` with it, and a user `ravi`.', 'Write one more statement with `"Effect": "Deny"` for `s3:DeleteBucket`. Explain who can still delete the bucket.', '**Real account, optional and free:** switch on MFA for the root user, and look at your last events in CloudTrail.'], files: [['read-menu.json', F.S7_POLICY], ['trust.json', F.S7_TRUST]], check: ['I can read a policy aloud: who, what, on which thing', 'I can say why a role is safer than an access key', 'No policy in my project has `*` for both Action and Resource'] },
    fix: { scene: 'Priya can see the list of files, but she cannot open one. The policy:', code: '{\n  "Effect": "Allow",\n  "Action": ["s3:ListBucket", "s3:GetObject"],\n  "Resource": "arn:aws:s3:::chaicart-asha-2026"\n}\n\n$ aws s3 cp s3://chaicart-asha-2026/menu.txt .\nfatal error: An error occurred (403) when calling the HeadObject operation: Forbidden', ask: 'Which second ARN must be in `Resource`? Write only the ARN.', accept: [/^["']?arn:aws:s3:::chaicart-asha-2026\/\*["']?,?$/, /^["']?arn:aws:s3:::chaicart-asha-2026\/menu\.txt["']?,?$/], hint: 'A bucket and the objects inside it are two different things.', answer: 'arn:aws:s3:::chaicart-asha-2026/*', why: '`s3:ListBucket` works on the bucket. `s3:GetObject` works on objects, and their names start after the slash.' },
    quiz: [
      q('One policy allows an action, another one denies it. What happens?', ['It is denied', 'It is allowed', 'The newer one wins', 'AWS asks you'], 'An explicit `Deny` always wins.'),
      q('A server must read files from S3. What do you use?', ['A role', 'An access key in the code', 'The root user', 'The password of a colleague'], 'A role gives short keys that nobody has to store.'),
      q('What does least privilege mean?', ['Give only the rights that the work needs', 'Give all rights, but only to a few people', 'Give rights only to managers', 'Give no rights at all'], 'Then a mistake or a lost key does little harm.'),
      q('What do you do with the root user?', ['Protect it with MFA and use it nearly never', 'Use it for daily work', 'Share it in the team', 'Put its key into the pipeline'], 'It can do everything, also close the account.')
    ],
    interview: [['What is the difference between a user and a role?', 'A user is a fixed identity, and its access keys work until somebody deletes them. A role has no password. Someone or something trusted takes it and gets keys for a short time.'], ['How does AWS evaluate policies?', 'By default everything is denied. An `Allow` opens it. An explicit `Deny` in any policy always wins.'], ['An access key was pushed to a public repository. What do you do?', 'First switch the key off and make a new one if it is needed. Then look in CloudTrail at what was done with it, and delete foreign things in all regions. Removing it from Git alone is not enough, because it was already seen.']],
    docs: [aws('IAM/latest/UserGuide/best-practices.html', 'Good habits in IAM'), aws('IAM/latest/UserGuide/reference_policies_evaluation-logic.html', 'How AWS decides'), aws('IAM/latest/UserGuide/id_roles.html', 'IAM roles'), aws('cli/latest/userguide/cli-configure-sign-in.html', 'Sign in with aws login'), aws('IAM/latest/UserGuide/id_roles_use_switch-role-ec2_instance-profiles.html', 'Instance profiles')],
    videos: [vid('SoLW3NKO5Ec', 'AWS IAM Tutorial for Beginners | Users, Groups, Roles & Policies Explained', 'AWS with Jaymit', 'en'), vid('ks_nJs-fvrM', 'AWS IAM Explained in One Shot (Hindi) | Users, Roles, Policies, Access Keys | Complete AWS Security', 'SkillUpX', 'hi')],
    cards: [['`Allow` and `Deny` together: who wins?', '`Deny`, always.'], ['User or role for a server?', 'A role. Its keys end after a short time, and nothing is stored.'], ['The three main parts of a policy statement?', 'Effect, Action and Resource.'], ['What is an ARN?', 'The full, unique name of a thing in AWS.']]
  },
  {
    id: '7-3', stage: 7, minutes: 50, title: 'S3: files in the cloud',
    goal: 'Keep files in a private bucket, share one for five minutes, and bring a deleted file back.',
    why: ['The pictures and backups of the shop lie on one disk. Disks break.', 'S3 keeps each file in at least three zones by itself. But one wrong setting has often shown the private files of a company to the whole world. So we learn to close it first.'],
    terms: [['S3', 'Simple Storage Service: a store for files, as big as you like.'], ['Bucket', 'A container for files. Its name is unique in the whole world.'], ['Object', 'One file in a bucket, with its key.'], ['Key', 'The full name of an object, such as `images/masala.jpg`. There are no real folders.'], ['Versioning', 'S3 keeps the old versions of each file.'], ['Delete marker', 'A note "this is deleted" on top of the old versions.'], ['Presigned URL', 'A link that opens one private file for a short time.'], ['Lifecycle rule', 'Moves or deletes files by itself after some days.']],
    explain: [
      ['A store, not a disk', ['You put a whole file in, and get a whole file out. You cannot change one line inside.', 'It is good for pictures, backups, logs and packages. It is not for a running database.', 'S3 is built for 99.999999999% durability. With ten million files, you would lose about one in ten thousand years.', 'That protects against broken disks. It does **not** protect against your own `rm`. For this there is versioning.']],
      ['Private is the normal case', ['New buckets are private, and **Block Public Access** is on. Leave it on.', 'Does everybody need to see a file, such as a picture on a web page? Put **CloudFront** (a network of fast copies) in front of the bucket, and keep the bucket private.', 'Does one person need one file? Make a **presigned URL**.']],
      ['What happens when you delete', ['Without versioning, the file is gone.', 'With versioning, S3 puts a **delete marker** on top. The file looks deleted. Remove the marker, and it is back.', 'Old versions cost money too. A lifecycle rule deletes them after some days.']],
      ['**What it costs: read this first**', ['In a real account you pay for the stored size (in the US about 0.023 dollars per GB and month), for requests, and for data that goes out to the internet. The first 100 GB out per month are free, for all services together.', 'For our small files this is less than one cent. Expensive surprises come from old versions, from big logs, and from public files that many people download.', '**Free local way:** the same commands on Moto, as here. For real local storage there are free programs that speak the language of S3, such as Garage.']]
    ],
    analogy: 'S3 is a **luggage store at the station**. You give a bag and get a number. You do not know on which shelf it stands. A presigned URL is a ticket for one bag that is valid for five minutes.',
    diagram: { title: 'A file is deleted and comes back', type: 'layers', items: [['Delete marker', 'On top: the file looks deleted'], ['Version 2', 'lemon 18'], ['Version 1', 'lemon 15'], ['Bucket', 'Private, with versioning']] },
    commandIntro: START + 'Bucket names are unique in the world, so use your own name in the first command.',
    commands: [
      c('Choose a name', 'BUCKET=chaicart-asha-2026', [['BUCKET=', 'A variable, so that you write the name only once'], ['the name', 'Small letters, numbers and hyphens']], QUIET),
      c('Make the bucket', 'aws s3 mb "s3://$BUCKET"', [['mb', 'Make bucket'], ['s3://', 'So the command knows that this is not a local folder']], 'make_bucket: chaicart-asha-2026'),
      c('Close it for the public', 'aws s3api put-public-access-block --bucket "$BUCKET" --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true', [['s3api', 'The complete set of S3 commands. `s3` is the short, comfortable one'], ['BlockPublic...', 'Four locks. The real AWS sets them by itself, but it is good to be sure']], QUIET),
      c('Keep old versions', 'aws s3api put-bucket-versioning --bucket "$BUCKET" --versioning-configuration Status=Enabled', [['Status=Enabled', 'From now on nothing is really overwritten']], QUIET),
      c('Bring a file to S3', 'aws s3 cp menu.txt "s3://$BUCKET/menu.txt"', [['cp', 'Copy: first from, then to']], 'upload: ./menu.txt to s3://chaicart-asha-2026/menu.txt'),
      c('Change it, and bring it again', "sed -i 's/lemon 15/lemon 18/' menu.txt && aws s3 cp menu.txt \"s3://$BUCKET/menu.txt\"", [['sed -i', 'Changes the price in the local file']], 'upload: ./menu.txt to s3://chaicart-asha-2026/menu.txt'),
      c('Look into the bucket', 'aws s3 ls "s3://$BUCKET"', [['ls', 'Time, size in bytes, name']], '2026-12-27 17:15:30         38 menu.txt', { sample: true, note: 'Your time is different.' }),
      c('Try to read it like a stranger', "curl -s -o /dev/null -w '%{http_code}\\n' \"http://127.0.0.1:5000/$BUCKET/menu.txt\"", [["-w '%{http_code}'", 'Print only the status'], ['403', 'Forbidden. This is what we want']], '403'),
      c('Make a link for five minutes', 'URL=$(aws s3 presign "s3://$BUCKET/menu.txt" --expires-in 300) && curl -s "$URL"', [['presign', 'Signs the link with your key'], ['--expires-in 300', '300 seconds. After that the link is dead']], 'masala 25\nginger 20\nlemon 18\ngreen 30', { note: 'Everybody who has the link can read the file. Do not put it into a public chat.' }),
      c('Delete the file', 'aws s3 rm "s3://$BUCKET/menu.txt"', [['rm', 'With versioning: only a delete marker']], 'delete: s3://chaicart-asha-2026/menu.txt'),
      c('Find the delete marker', "MARKER=$(aws s3api list-object-versions --bucket \"$BUCKET\" --query 'DeleteMarkers[0].VersionId' --output text)", [['list-object-versions', 'Shows all versions and markers'], ['DeleteMarkers[0]', 'The first one']], QUIET),
      c('Remove the marker, and read the file', 'aws s3api delete-object --bucket "$BUCKET" --key menu.txt --version-id "$MARKER" >/dev/null\naws s3 cp "s3://$BUCKET/menu.txt" back.txt && cat back.txt', [['--version-id', 'Deletes exactly this version, here the marker'], ['back.txt', 'The file is back, with the new price']], 'download: s3://chaicart-asha-2026/menu.txt to ./back.txt\nmasala 25\nginger 20\nlemon 18\ngreen 30'),
      c('Write a rule for old versions', make('lifecycle.json', F.S7_LIFE), [['Filter', 'An empty prefix means: all objects'], ['NoncurrentDays', 'Old versions are deleted after 30 days']], QUIET),
      c('Give the rule to the bucket', 'aws s3api put-bucket-lifecycle-configuration --bucket "$BUCKET" --lifecycle-configuration file://lifecycle.json', [['lifecycle', 'S3 does the work once a day']], QUIET, { note: 'The newest CLI can print a small JSON answer here. That is fine.' })
    ],
    errors: [
      ['"BucketAlreadyExists"', 'Somebody in the world has this name.', 'Add your name and a year.'],
      ['"NoSuchBucket"', 'A typing mistake, or `$BUCKET` is empty in this terminal.', '`echo "$BUCKET"`, then `aws s3 ls`.'],
      ['"BucketNotEmpty" also after `aws s3 rm --recursive`', 'Old versions and delete markers are still there.', 'Delete all versions. On the website there is the button **Empty**.'],
      ['403 with a presigned URL', 'The time is over, or the `&` in the link was not in quotes.', 'Make a new link, and write it in double quotes.'],
      ['"IllegalLocationConstraintException" with `s3api create-bucket`', 'Outside `us-east-1` it needs the region twice.', 'Use `aws s3 mb`, which does this for you.']
    ],
    task: { intro: 'Build the file store of the shop, and lose nothing.', steps: ['Make your bucket with the four locks and versioning.', 'Make a folder `images` with three small files. Bring it to S3 with `aws s3 sync images "s3://$BUCKET/images"`.', 'Change one file, and run the same `sync` again. How many files are copied?', 'Delete one image, and bring it back.', 'Make a link for 60 seconds. Try it at once, and again after two minutes.', '**Real account, optional:** a few small files cost less than one cent. Delete the bucket on the same day, with all versions.'], files: [['lifecycle.json', F.S7_LIFE]], check: ['A stranger gets 403', 'I brought a deleted file back', 'I can say what costs money in S3'] },
    fix: { scene: 'Meena deleted the price list by mistake. The bucket has versioning. She looks at the versions.', code: "$ aws s3api list-object-versions --bucket chaicart-asha-2026 --prefix prices.csv\n{\n    \"Versions\": [ { \"Key\": \"prices.csv\", \"VersionId\": \"a81f\", \"IsLatest\": false } ],\n    \"DeleteMarkers\": [ { \"Key\": \"prices.csv\", \"VersionId\": \"77c2\", \"IsLatest\": true } ]\n}", ask: 'Which version id must she delete to get the file back?', accept: [/^["']?77c2["']?$/, /delete-object\b(?=.*--bucket\s+\S+)(?=.*--key\s+["']?prices\.csv["']?)(?=.*--version-id\s+["']?77c2["']?)/], hint: 'Delete the note "this is deleted", not the file.', answer: '77c2', why: 'The delete marker is the newest version. Without it, the version `a81f` is the newest again, and the file is back. If she deletes `a81f`, the file is really gone.' },
    quiz: [
      q('What does versioning protect against?', ['Overwriting and deleting by mistake', 'A high bill', 'Slow internet', 'A weak password'], 'Old versions stay, also after a normal delete.'),
      q('A customer needs one private file today. What do you do?', ['Make a presigned URL that ends soon', 'Make the bucket public', 'Send your access key', 'Rename the file'], 'It opens one file for a short time.'),
      q('Which is a good use of S3?', ['Backups and pictures', 'The data files of a running database', 'The memory of a server', 'A place for passwords in plain text'], 'S3 stores whole files. It is not a disk.'),
      q('Who can take the bucket name `chaicart`?', ['Only one customer in the world', 'Every AWS customer once', 'One customer per zone', 'Nobody, names are numbers'], 'The normal names are shared by everybody.')
    ],
    interview: [['How do you protect an S3 bucket?', 'Block Public Access on, small IAM policies, versioning, encryption, which is on by default, and logs of the access. Public web files go through CloudFront, and the bucket stays private.'], ['What is a presigned URL?', 'A link with a signature and an end time. It lets somebody without an AWS account read or write one object for a short time.'], ['A bucket has versioning and someone deletes an object. What happens?', 'S3 puts a delete marker on top. The old versions are still there. When you delete the marker, the object is back.']],
    docs: [aws('AmazonS3/latest/userguide/Welcome.html', 'What is S3?'), aws('AmazonS3/latest/userguide/access-control-block-public-access.html', 'Block Public Access'), aws('AmazonS3/latest/userguide/Versioning.html', 'Versioning'), aws('AmazonS3/latest/userguide/ShareObjectPreSignedURL.html', 'Share a file with a presigned URL'), aws('AmazonS3/latest/userguide/object-lifecycle-mgmt.html', 'Lifecycle rules'), price('s3/pricing/', 'Prices of S3')],
    videos: [vid('mt32JEAxrA4', 'AWS S3 - Bucket, Objects, Versioning, Bucket Policy, LifeCycle, Storage Classes (DEMO)', 'knowledgeindia - LearnCloud', 'en'), vid('OlKFD2no5CQ', 'Lecture 27: Create S3 Bucket in AWS Step by Step | AWS in Hindi', 'Network Shield', 'hi'), vid('3BRIA2SDQUk', 'S3 Versioning-Hindi/Urdu | Lec-36 | How to enable versioning on S3 Bucket| AWS Tutorial for beginner', 'Technical Guftgu', 'hi')],
    cards: [['What is a delete marker?', 'A note on top of the versions that says "deleted". Remove it, and the file is back.'], ['How do you share one private file for five minutes?', '`aws s3 presign s3://BUCKET/KEY --expires-in 300`'], ['Are there folders in S3?', 'No. The key only looks like a path.'], ['Which four locks keep a bucket private?', 'The settings of Block Public Access.']]
  },
  {
    id: '7-4', stage: 7, minutes: 60, title: 'VPC: your own network',
    goal: 'Build a network with public and private parts in two zones, and explain the way of a packet.',
    why: ['The database of the shop must never be on the internet. The web page must be. In the cloud you draw this line yourself.', 'Everything from Stage 2 comes back here: IP ranges, routes and firewalls. Only now you build them with commands, not with cables.'],
    terms: [['VPC', 'Virtual Private Cloud: your own closed network in one region.'], ['CIDR block', 'A range of IP addresses, such as `10.0.0.0/16`.'], ['Subnet', 'A part of the VPC, in exactly one zone.'], ['Route table', 'A list: for these addresses, go this way.'], ['Internet gateway', 'The door between the VPC and the internet.'], ['Public subnet', 'A subnet whose route table leads to an internet gateway.'], ['Private subnet', 'A subnet without this way.'], ['Security group', 'A firewall around one server or database.'], ['NAT gateway', 'Lets private servers call out to the internet, but nobody can call in. **It costs money every hour.**']],
    explain: [
      ['What makes a subnet public?', ['Not its name. Only its **route table**: is there a line `0.0.0.0/0` to an internet gateway?', '`0.0.0.0/0` means "all other addresses".', 'A server there also needs a public IP address, and a security group that lets visitors in.']],
      ['Plan the addresses', ['The VPC gets `10.0.0.0/16`, which is 65,536 addresses.', 'Each subnet gets a `/24`, which is 256. AWS keeps five of them for itself, so 251 are left.', 'Subnets must not overlap. And do not use the same range as your office, or you can never connect the two.']],
      ['Security groups know each other', ['A rule can name **another security group** in place of an address.', 'The database lets in only members of the group `app`. When a third shop server is added, it may enter at once, without a new rule.', 'Security groups are **stateful**: the answer to an allowed question may always go back.', 'There are also **network ACLs** around a whole subnet. They have no memory, so they need rules in both directions. Beginners leave them as they are.']],
      ['**What it costs: read this first**', ['Free: VPC, subnets, route tables, internet gateway, security groups.', '**Not free: a NAT gateway.** In the US it costs 0.045 dollars per hour, and 0.045 per GB. That is about 33 dollars a month, also when nobody uses it. We do not create one.', '**Not free: each public IPv4 address**, 0.005 dollars per hour, about 3.65 a month.', 'Cheaper ways: a free gateway endpoint for S3, or practice servers in the public subnet with a strict security group.', '**Free local way:** Moto, as here. The real network with cables of software was in Stage 2 and 5.']]
    ],
    analogy: 'A VPC is a **shop building**. The public subnet is the sales room with a door to the street. The private subnet is the store room, with a door only to the sales room. The security groups are the guards at each door, and they know the staff by their badges.',
    diagram: { title: 'The network of the shop', type: 'board', items: [['Zone a', ['public-a 10.0.1.0/24', 'private-a 10.0.11.0/24']], ['Zone b', ['public-b 10.0.2.0/24', 'private-b 10.0.12.0/24']], ['Guards', ['web: 80 from the world', 'app: 8000 from web', 'db: 5432 from app']]] },
    commandIntro: START + 'First we build one public subnet by hand, to understand it. Then a script builds everything.',
    commands: [
      c('Make a VPC', 'VPC=$(aws ec2 create-vpc --cidr-block 10.0.0.0/16 --query Vpc.VpcId --output text) && echo "$VPC"', [['--cidr-block', 'The addresses of the whole network'], ['VPC=$(...)', 'Keeps the id for the next commands']], 'vpc-092ef722c5607c486', L(IDS)),
      c('Make a subnet in zone a', 'SUBNET=$(aws ec2 create-subnet --vpc-id "$VPC" --cidr-block 10.0.1.0/24 --availability-zone ap-south-1a --query Subnet.SubnetId --output text) && echo "$SUBNET"', [['10.0.1.0/24', 'A part of the VPC range'], ['--availability-zone', 'A subnet is in one zone only']], 'subnet-058652cfe5a7f007e', L(IDS)),
      c('A second subnet with the same addresses is refused', 'aws ec2 create-subnet --vpc-id "$VPC" --cidr-block 10.0.1.128/25 --availability-zone ap-south-1b', [['10.0.1.128/25', 'The upper half of the first subnet']], '\naws: [ERROR]: An error occurred (InvalidSubnet.Conflict) when calling the CreateSubnet operation: The CIDR \'10.0.1.128/25\' conflicts with another subnet', { fails: true }),
      c('Make the door, and put it into the wall', 'IGW=$(aws ec2 create-internet-gateway --query InternetGateway.InternetGatewayId --output text)\naws ec2 attach-internet-gateway --internet-gateway-id "$IGW" --vpc-id "$VPC"', [['create', 'The door exists, but leads nowhere'], ['attach', 'Now it belongs to this VPC']], QUIET),
      c('Make a route table with the way out', 'TABLE=$(aws ec2 create-route-table --vpc-id "$VPC" --query RouteTable.RouteTableId --output text)\naws ec2 create-route --route-table-id "$TABLE" --destination-cidr-block 0.0.0.0/0 --gateway-id "$IGW"', [['0.0.0.0/0', 'All addresses that no other line names'], ['--gateway-id', 'Go through this door']], '{\n    "Return": true\n}'),
      c('Use this table for the subnet. Now it is public', 'aws ec2 associate-route-table --route-table-id "$TABLE" --subnet-id "$SUBNET" --query AssociationState.State --output text', [['associate', 'Connects table and subnet. Without this, the main table of the VPC is used, which has no way out']], 'associated'),
      c('Read the routes', "aws ec2 describe-route-tables --route-table-ids \"$TABLE\" --query 'RouteTables[0].Routes[].[DestinationCidrBlock,GatewayId]' --output text", [['local', 'Inside the VPC everybody can reach everybody, if the security groups agree'], ['igw-...', 'All the rest goes to the internet']], '10.0.0.0/16\tlocal\n0.0.0.0/0\tigw-021f17df146b90987', L(IDS)),
      c('Begin again with an empty cloud', 'docker restart cloud && sleep 3', [['restart', 'Moto forgets everything'], ['sleep 3', 'Give it a moment to start']], 'cloud'),
      c('Write the script for the whole network', make('network.sh', F.S7_NETWORK), [['new, name, subnet, group', 'Small functions, so that we do not write the same thing four times'], ['--tag-specifications', 'Names and a project tag. Without names nobody knows later what this is'], ['--map-public-ip-on-launch', 'Servers here get a public address'], ['--source-group', 'Only members of this security group may enter'], ['ids.env', 'The last part writes all ids into this file']], QUIET),
      c('Run it', 'chmod +x network.sh && ./network.sh', [['network.sh', 'About 25 commands in a few seconds']], 'The network is ready. The ids are in ids.env.'),
      c('Look at the subnets', "aws ec2 describe-subnets --filters Name=tag:project,Values=chaicart --query 'Subnets[].[CidrBlock,AvailabilityZone,Tags[?Key==`Name`]|[0].Value]' --output text", [['--filters', 'Only things with our tag'], ['Tags[?Key==`Name`]', 'Takes the tag with the key `Name`']], '10.0.1.0/24\tap-south-1a\tpublic-a\n10.0.2.0/24\tap-south-1b\tpublic-b\n10.0.11.0/24\tap-south-1a\tprivate-a\n10.0.12.0/24\tap-south-1b\tprivate-b'),
      c('Who may reach the database?', ". ./ids.env\naws ec2 describe-security-groups --group-ids \"$DB\" --query 'SecurityGroups[0].IpPermissions[].[FromPort,UserIdGroupPairs[0].GroupId,length(IpRanges)]' --output text", [['. ./ids.env', 'Reads all ids into this terminal'], ['5432', 'The port of PostgreSQL'], ['0', 'No address ranges. Only the group `app` may enter']], '5432\tsg-0b6134b62a5e6ed66\t0', L(IDS))
    ],
    errors: [
      ['"InvalidSubnet.Conflict"', 'The addresses overlap with another subnet.', 'Take the next free range. `ipcalc` from Stage 2 helps.'],
      ['"InvalidSubnet.Range"', 'The subnet is outside the range of the VPC.', 'With `10.0.0.0/16` it must begin with `10.0.`.'],
      ['"DependencyViolation" when you delete a VPC', 'Something is still inside.', 'Delete in this order: servers and load balancers, NAT gateways, subnets, gateway (detach first), route tables, security groups, VPC.'],
      ['The server has a public IP, but the page does not open', 'No route to the internet gateway, or the port is closed in the security group.', 'Check in this order: route table, public IP, security group, program.'],
      ['A private server cannot download updates', 'That is what "private" means.', 'A NAT gateway (costs money), or an endpoint, or an image that already has everything.']
    ],
    task: { intro: 'Build the network, and prove that the database is safe.', steps: ['Draw the network on paper with all addresses, before you run anything.', 'Build one public subnet by hand, with the commands above.', 'Start again with an empty cloud, and run `network.sh`.', 'For each of the four subnets, find out if it is public. Use the route tables, not the names.', 'Try to add a rule that opens port 5432 for `0.0.0.0/0`. Then remove it with `revoke-security-group-ingress`. Why is this rule so dangerous?', 'Run `network.sh` a second time. What do you get? Write down the problem. Stage 8 solves it.', '**Real account, optional:** all parts of this script are free. Delete them on the same day. Do not add a NAT gateway.'], files: [['network.sh', F.S7_NETWORK]], check: ['I can say what makes a subnet public', 'The database lets in only the group app', 'I know the two things in a network that cost money'] },
    fix: { scene: 'Priya made a subnet with the name `public-c`. The server in it has a public address, but no page opens. This is the route table of the subnet:', code: 'Destination     Target\n10.0.0.0/16     local\n\nInternet gateway of the VPC: igw-0abc', ask: 'Which destination is missing in the table, so that the way to `igw-0abc` works?', accept: [/^0\.0\.0\.0\/0(\s+(->\s*)?igw-0abc)?$/, /create-route\b(?=.*--destination-cidr-block\s+["']?0\.0\.0\.0\/0)(?=.*--gateway-id\s+["']?igw-0abc)/], hint: 'It means: all other addresses.', answer: '0.0.0.0/0', why: 'A name does not make a subnet public. Only the route `0.0.0.0/0` to an internet gateway does.' },
    quiz: [
      q('What makes a subnet public?', ['A route to an internet gateway', 'The word "public" in its name', 'A small range of addresses', 'A database in it'], 'The route table decides.'),
      q('How should the database firewall name the shop servers?', ['By their security group', 'By 0.0.0.0/0', 'By their names', 'By the address of your laptop'], 'New servers in the group then get in without a new rule.'),
      q('Which of these costs money also when nobody uses it?', ['A NAT gateway', 'A subnet', 'A route table', 'A security group'], 'About 33 dollars a month in the US.'),
      q('A subnet is in how many Availability Zones?', ['Exactly one', 'All zones of the region', 'Two', 'None'], 'So you need at least two subnets for two zones.')
    ],
    interview: [['Explain public and private subnets.', 'A public subnet has a route to an internet gateway. A private one has not. Load balancers go into public subnets, applications and databases into private ones.'], ['What is the difference between a security group and a network ACL?', 'A security group protects one resource, has only allow rules and is stateful. A network ACL protects a subnet, has allow and deny rules, and is stateless, so it needs rules in both directions.'], ['How does a server in a private subnet get updates?', 'Through a NAT gateway in a public subnet, which costs money by the hour and by GB. Alternatives are VPC endpoints, or images that already have all packages.']],
    docs: [aws('vpc/latest/userguide/what-is-amazon-vpc.html', 'What is a VPC?'), aws('vpc/latest/userguide/configure-subnets.html', 'Subnets'), aws('vpc/latest/userguide/VPC_Route_Tables.html', 'Route tables'), aws('vpc/latest/userguide/vpc-security-groups.html', 'Security groups'), price('vpc/pricing/', 'Prices: NAT gateway and public IPv4')],
    videos: [vid('4xjE8Adjum0', 'Amazon VPC Explained | Subnet, Route Table, IGW, NAT Gateway, Elastic IP,  Security Group, NACL', 'Everything at Cloud ☁️', 'en'), vid('yrvdUrq6pnE', 'AWS VPC Tutorial - Public & Private Subnets, Routing Tables, Internet & NAT Gateway #2', 'Cloud Guru', 'en'), vid('A0sDs79BhVc', 'AWS VPC Basic(Hindi Part -1) - Cloud and Tech Tutorials', 'Cloud and tech Tutorials', 'hi'), vid('ikfKyl-ZbY8', 'AWS VPC and network configuration(Hindi) (Part 2)- Cloud and Tech Tutorials', 'Cloud and tech Tutorials', 'hi')],
    cards: [['What makes a subnet public?', 'A route `0.0.0.0/0` to an internet gateway.'], ['What does "stateful" mean for a security group?', 'The answer to an allowed request may always go back.'], ['Which part of a VPC costs about 33 dollars a month?', 'A NAT gateway.'], ['How many addresses does AWS keep in each subnet?', 'Five.']]
  },
  {
    id: '7-5', stage: 7, minutes: 55, title: 'EC2: servers for rent',
    goal: 'Start a server that sets itself up, reach it without SSH, and give it back.',
    why: ['A normal server takes days: buy it, carry it, connect it. With EC2 it takes a minute.', 'But a server that you set up by hand is still a problem: nobody can build it a second time. So our server gets its instructions at birth, and we never sign in to repair it.'],
    terms: [['EC2', 'Elastic Compute Cloud: virtual servers by the second.'], ['Instance', 'One virtual server.'], ['AMI', 'Amazon Machine Image: the disk picture from which a server starts.'], ['Instance type', 'The size, such as `t3.micro` with 2 virtual CPUs and 1 GB memory.'], ['User data', 'A script that the server runs once, at its first start.'], ['EBS', 'Elastic Block Store: the disk of a server.'], ['Instance profile', 'The box that carries a role into a server.'], ['IMDSv2', 'The safe way in which a server asks AWS for its own data and keys.'], ['Session Manager', 'A shell on the server through AWS, without an open port.']],
    explain: [
      ['A server is born', ['You choose the image, the size, the subnet, the security groups and the role.', 'AWS starts it, and it runs your **user data** as root. Ours installs Docker and starts the image of the shop from Stage 6.', 'If something is wrong, change the script and start a **new** server. Do not repair the old one.']],
      ['No SSH, no open port 22', ['Port 22 on the internet gets thousands of attacks a day.', 'With **Session Manager** the server itself calls out to AWS, and you get your shell through this line: `aws ssm start-session --target ID`. It needs the role from lesson 2, and a small plugin on your computer.', 'There is no key file to lose, and AWS writes down who opened a session.']],
      ['The life of a server', ['`running`: you pay by the second, at least 60 seconds.', '`stopped`: you do not pay for the server, but you **still pay for the disk**.', '`terminated`: gone, normally with its disk.', 'After stop and start the server has a **new public address**. A fixed one is called Elastic IP.']],
      ['The keys inside', 'A program on the server gets its short keys from the address `169.254.169.254`. Attackers know this too, and try to make your program ask for them. **IMDSv2** needs a token first, which stops the simple tricks. So we always set `HttpTokens=required`.'],
      ['**What it costs: read this first**', ['`t3.micro` in the US: 0.0104 dollars per hour, about 7.60 a month.', 'The public IPv4 address: 0.005 per hour, about 3.65 a month.', 'The disk: a few cents to one dollar a month, also when the server is stopped.', 'With the free plan this comes out of your credit. **Terminate the server on the same day.**', '**Free local way:** Moto shows the commands, but its servers are pretend: nothing runs in them. For a server that really runs, use Multipass or Vagrant from Stage 1, and run the same user data there. On Ubuntu write `apt-get` for `dnf`, and `docker.io` for `docker`.']]
    ],
    analogy: 'EC2 is a **hotel room**. You choose the size, it is ready in minutes, and you pay for the time. The user data is the note at the desk: "please put a kettle and tea into the room". Stopping is leaving for a day while your luggage stays, and luggage costs. Terminating is checking out.',
    diagram: { title: 'How a server sets itself up', type: 'flow', items: [['run-instances', 'Image, size, network, role'], ['pending', 'AWS starts it'], ['User data', 'Installs Docker, starts the shop'], ['running', 'The page answers'], ['terminate', 'Gone, no more costs']] },
    commandIntro: START + 'You also need `./network.sh` from lesson 4, and the role `shop-server` from lesson 2. A new cloud is empty, so make both again.',
    commands: [
      c('Read the ids of the network', '. ./ids.env', [['.', 'Runs the lines in this terminal']], QUIET),
      c('Find the newest image of Amazon Linux', 'AMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 --query Parameter.Value --output text) && echo "$AMI"', [['ssm get-parameter', 'AWS publishes the newest number here'], ['al2023', 'Amazon Linux 2023']], 'ami-04b00f931abb39c4d', { sample: true, note: 'The number is different in each region, and changes with each update.' }),
      c('Write the instructions for the first start', make('user-data.sh', F.S7_DATA), [['#!/bin/bash', 'Must be the first line'], ['dnf', 'The package tool of Amazon Linux, like `apt`'], ['ghcr.io/...', 'Your public image from Stage 6']], QUIET, { note: 'Write your GitHub name in small letters for `your-name`, and for `COMMIT` the complete commit number of your image from Stage 6. The image must be public. Never write a password here. Everybody who may read the settings of the server can read this text.' }),
      c('Put the role into an instance profile', 'aws iam create-instance-profile --instance-profile-name shop-server --query InstanceProfile.Arn --output text\naws iam add-role-to-instance-profile --instance-profile-name shop-server --role-name shop-server', [['create-instance-profile', 'The empty box'], ['add-role-to-instance-profile', 'Puts the role into it']], 'arn:aws:iam::123456789012:instance-profile/shop-server'),
      c('Start the server', "ID=$(aws ec2 run-instances --image-id \"$AMI\" --instance-type t3.micro --subnet-id \"$PUBLIC_A\" --security-group-ids \"$APP\" --iam-instance-profile Name=shop-server --metadata-options HttpTokens=required --user-data file://user-data.sh --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=shop-1},{Key=project,Value=chaicart}]' --query 'Instances[0].InstanceId' --output text) && echo \"$ID\"", [['--instance-type t3.micro', 'A small, cheap size'], ['HttpTokens=required', 'Only the safe IMDSv2'], ['--user-data', 'The script for the first start'], ['Tags', 'A name, so that you find it again']], 'i-0595682ff07bbde6e', L(IDS)),
      c('Wait until it runs', 'aws ec2 wait instance-running --instance-ids "$ID"', [['wait', 'Asks again and again, and ends when it is true']], QUIET),
      c('Look at it', "aws ec2 describe-instances --instance-ids \"$ID\" --query 'Reservations[].Instances[].[State.Name,InstanceType,PrivateIpAddress]' --output text", [['Reservations[].Instances[]', 'AWS puts servers into groups by start']], 'running\tt3.micro\t10.0.1.4', { sample: true, note: 'Your private address is different. Look also at `PublicIpAddress`.' }),
      c('Stop it. The disk still costs', "aws ec2 stop-instances --instance-ids \"$ID\" --query 'StoppingInstances[].CurrentState.Name' --output text", [['stop-instances', 'Like switching off a computer']], 'stopping', { note: 'Moto can already say `stopped` here.', sample: true }),
      c('Give it back', "aws ec2 terminate-instances --instance-ids \"$ID\" --query 'TerminatingInstances[].CurrentState.Name' --output text\naws ec2 wait instance-terminated --instance-ids \"$ID\"", [['terminate-instances', 'Deletes the server and its disk. There is no way back']], 'shutting-down'),
      c('Is anything left?', "aws ec2 describe-volumes --query 'length(Volumes)'", [['describe-volumes', 'All disks'], ['length', 'Only the number']], '0')
    ],
    errors: [
      ['"InvalidAMIID.NotFound"', 'The image number belongs to another region.', 'Ask for the number again in your region, as above.'],
      ['The server runs, but the shop does not answer', 'The user data failed, or the security group is closed.', 'Read `/var/log/cloud-init-output.log` on the server through Session Manager.'],
      ['You changed the user data, but nothing happens', 'It runs only at the first start.', 'Terminate the server, and start a new one.'],
      ['"Invalid IAM Instance Profile name"', 'In a real account a new profile needs some seconds.', 'Wait ten seconds, and try again.'],
      ['Costs, although all servers are stopped', 'Disks, snapshots and fixed addresses still cost.', 'Terminate, and look at `describe-volumes` and `describe-addresses`.']
    ],
    task: { intro: 'Let a server set itself up, twice.', steps: ['Start one server with the commands above, in the pretend AWS. Read its state after each step.', 'Start a second one with the same script in `PUBLIC_B`, and the name `shop-2`.', 'List both with one command: name, zone and state.', '**Now for real, free and local:** change the script for Ubuntu, and run it on a new machine from Multipass or Vagrant. Does `curl localhost:8000/health` answer?', 'Terminate all servers, and check that no disk is left.', '**Real account, optional:** one `t3.micro` for one hour costs about 2 cents. Set the budget from lesson 1 first. Terminate it on the same day, and check with `aws ec2 describe-instances`.'], files: [['user-data.sh', F.S7_DATA]], check: ['The server needed no hand work after its start', 'Port 22 is not open to the world', 'I know what still costs money when a server is stopped'] },
    fix: { scene: 'Ravi wants a cheap weekend. He stops the server on Friday. On Monday, the web address of the shop does not work any more, but the server runs.', code: '$ aws ec2 describe-instances ... PublicIpAddress      # on Friday\n203.0.113.25\n$ aws ec2 stop-instances ...\n$ aws ec2 start-instances ...\n$ aws ec2 describe-instances ... PublicIpAddress      # on Monday\n203.0.113.191', ask: 'What is the reason?', pick: ['After stop and start a server gets a new public address', 'The security group was deleted at the weekend', 'The disk was deleted by the stop', 'The user data ran again and broke the shop'], hint: 'Compare the two answers.', answer: 'After stop and start a server gets a new public address', why: 'The normal public address is only borrowed. Use a load balancer, as in the next lesson, or a fixed Elastic IP, which costs the same as any public IPv4 address.' },
    quiz: [
      q('When does user data run?', ['Once, at the first start', 'At every start', 'Every hour', 'Only when you sign in'], 'So a new script needs a new server.'),
      q('A server is stopped. What do you still pay for?', ['Its disk', 'Its CPU', 'Its memory', 'Nothing at all'], 'The disk with your data still exists.'),
      q('How do you get a shell without an open port 22?', ['With Session Manager', 'With a longer password', 'With port 23', 'It is not possible'], 'The server calls out to AWS, so no port must be open.'),
      q('How does a program on the server get rights to S3?', ['Through the role in the instance profile', 'Through a key in the user data', 'Through the public address', 'Through the AMI number'], 'The keys are short, and renewed by themselves.')
    ],
    interview: [['What is the difference between stopping and terminating an instance?', 'A stopped instance keeps its disk and can start again, usually with a new public address. A terminated one is deleted, normally with its root disk.'], ['What is user data?', 'A script or cloud-init file that runs at the first boot. It lets a server set itself up, so that you can replace servers and not repair them.'], ['How do you give an application on EC2 access to other AWS services?', 'With an IAM role in an instance profile, and IMDSv2 required. No access keys on the server.']],
    docs: [aws('AWSEC2/latest/UserGuide/concepts.html', 'What is EC2?'), aws('AWSEC2/latest/UserGuide/user-data.html', 'User data'), aws('AWSEC2/latest/UserGuide/Stop_Start.html', 'Stop and start'), aws('AWSEC2/latest/UserGuide/configuring-instance-metadata-service.html', 'IMDSv2'), aws('systems-manager/latest/userguide/session-manager.html', 'Session Manager'), price('ec2/pricing/on-demand/', 'Prices of EC2')],
    videos: [vid('OQbe_MCSI_0', 'AWS Beginner Tutorial: Create a VPC + Subnet + EC2 Instance', 'Rayan Slim', 'en'), vid('Ens8asZLomk', 'AWS EC2 Instance & Security Groups: A Complete Beginner’s Guide [HINDI]', 'M Prashant', 'hi'), vid('0hXNdqunKPM', 'Create AWS VPC EC2 Instances in Public and Private Subnets | Aws Security Group (Hindi)', 'Techno Devs with Saurabh', 'hi')],
    cards: [['What is an AMI?', 'The disk picture from which a server starts.'], ['When does user data run?', 'Once, at the first start.'], ['What still costs money when a server is stopped?', 'Its disk, and a fixed IP address.'], ['Why `HttpTokens=required`?', 'It forces IMDSv2, so it is harder to steal the keys of the server.']]
  },
  );

  /* Lessons 6 to 8 */
  Object.assign(F, {
    S7_SCALE: `{
  "PredefinedMetricSpecification": { "PredefinedMetricType": "ASGAverageCPUUtilization" },
  "TargetValue": 50
}
`,
    S7_TEMPLATE: `cat > template.json <<EOF
{
  "ImageId": "$AMI",
  "InstanceType": "t3.micro",
  "SecurityGroupIds": ["$APP"],
  "IamInstanceProfile": { "Name": "shop-server" },
  "MetadataOptions": { "HttpTokens": "required" },
  "UserData": "$(base64 -w0 user-data.sh)"
}
EOF`,
    S7_BILL: `"""Adds up one order of the shop. AWS Lambda calls the function handler."""
import json

PRICES = {"masala": 25, "ginger": 20, "lemon": 15, "green": 30}


def handler(event, context):
    order = json.loads(event["body"])
    unknown = [name for name in order if name not in PRICES]
    if unknown:
        return {"statusCode": 400, "body": json.dumps({"error": "unknown tea", "names": unknown})}
    total = sum(PRICES[name] * count for name, count in order.items())
    return {"statusCode": 200, "body": json.dumps({"total": total})}
`,
    S7_TRY: `"""Calls the function on this computer, in the same way as AWS does."""
import json

import bill

for order in ({"masala": 2, "lemon": 1}, {"coffee": 1}):
    print(bill.handler({"body": json.dumps(order)}, None))
`,
    S7_LTRUST: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "lambda.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }
  ]
}
`
  });
  Object.assign(DQ.stageFiles, F);

  DQ.lessons.push(
  {
    id: '7-6', stage: 7, minutes: 60, title: 'Load balancer and auto scaling',
    goal: 'Let two to four servers share the work, and let AWS replace a broken one by itself.',
    why: ['The festival sale begins at 18:00. At 18:05 the only server is full. At 18:10 it breaks, and Priya is on the bus.', 'With a **load balancer** the visitors go to several servers. With **auto scaling** AWS starts more when it gets busy, and a new one when one breaks. Nobody has to wake up.'],
    terms: [['Load balancer', 'Takes all visits and gives each one to a healthy server. You built a small one with Nginx in Stage 2.'], ['ALB', 'Application Load Balancer: the one of AWS that understands HTTP.'], ['Target group', 'The list of servers behind the load balancer, with a health check.'], ['Health check', 'A small question every few seconds: are you well?'], ['Listener', 'The port on which the load balancer listens, and where it sends the visits.'], ['Launch template', 'The recipe for a new server.'], ['Auto Scaling group', 'Keeps the number of servers that you want.'], ['Target tracking', 'A rule such as "keep the processors at about 50 percent".'], ['CloudWatch', 'The AWS service for numbers, logs and alarms.']],
    explain: [
      ['The parts work together', ['The **listener** on port 80 takes a visit.', 'It gives it to the **target group**. Only healthy servers get visits.', 'The **Auto Scaling group** starts servers from the **launch template** and puts them into the target group.', 'A sick server is thrown away, and a new one is started. This is called **self-healing**.']],
      ['Up and down', ['**Vertical scaling**: a bigger server. Simple, but there is a biggest size, and a restart.', '**Horizontal scaling**: more servers. This is what a group does.', '`min` is the smallest number, `max` the biggest, `desired` the number now. **`max` also protects your wallet.**']],
      ['The servers must forget', 'Any server can disappear at any moment. So keep nothing important on it. Orders go into the database, pictures into S3, sessions into Redis. Such servers are called **stateless**.'],
      ['Zero visitors must notice', ['The health check asks `/health`, the page from Stage 5.', 'A new server needs one or two minutes until the shop runs. The **grace period** tells the group to be patient for so long.', 'In a real shop add HTTPS. AWS Certificate Manager gives public certificates for the load balancer for free.']],
      ['**What it costs: read this first**', ['An ALB in the US: 0.0225 dollars per hour, and 0.008 per unit of work and hour. That is **about 16 dollars a month, also without visitors**. It also has a public address in each zone, which costs extra.', 'Two `t3.micro` servers: about 15 dollars a month, and their public addresses.', 'In a real account this lesson costs a few cents per hour. **Delete everything before you close the computer**, in the order of this lesson.', '**Free local way:** Moto for the commands. For a load balancer that really moves visits, use Nginx with two containers, as in Stage 6. You see the same idea working.']]
    ],
    analogy: 'It is the **counter of a big tea shop**. One person at the door sends each guest to a free counter. When the queue grows, the manager opens another counter. When a seller feels ill, the manager sends somebody new, and the guests hardly notice.',
    diagram: { title: 'The way of a visit', type: 'flow', items: [['Visitor', 'Port 80'], ['Load balancer', 'In two zones'], ['Target group', 'Only healthy servers'], ['Servers', 'Two to four, from one template']] },
    commandIntro: START + 'You also need the network from lesson 4, and the role, the profile and `user-data.sh` from lesson 5.',
    commands: [
      c('Read the ids, and find the image', '. ./ids.env\nAMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 --query Parameter.Value --output text)', [['. ./ids.env', 'The ids of the network']], QUIET),
      c('Make the target group with a health check', 'TG=$(aws elbv2 create-target-group --name shop --protocol HTTP --port 8000 --vpc-id "$VPC" --health-check-path /health --query \'TargetGroups[0].TargetGroupArn\' --output text) && echo "$TG"', [['elbv2', 'The newer family of load balancers'], ['--port 8000', 'The port of the shop on the servers'], ['--health-check-path', 'The page that must answer with 200']], 'arn:aws:elasticloadbalancing:ap-south-1:123456789012:targetgroup/shop/50f390247536384b', L('The end of the name is different.')),
      c('Make the load balancer in two zones', 'LB=$(aws elbv2 create-load-balancer --name shop --subnets "$PUBLIC_A" "$PUBLIC_B" --security-groups "$WEB" --query \'LoadBalancers[0].LoadBalancerArn\' --output text)\naws elbv2 describe-load-balancers --names shop --query \'LoadBalancers[0].DNSName\' --output text', [['--subnets', 'At least two, in different zones'], ['DNSName', 'The address for your visitors. Later your own domain points to it']], 'shop-1.ap-south-1.elb.amazonaws.com', { sample: true, note: 'Your address is different. With Moto it leads nowhere.' }),
      c('Connect port 80 with the target group', 'aws elbv2 create-listener --load-balancer-arn "$LB" --protocol HTTP --port 80 --default-actions "Type=forward,TargetGroupArn=$TG" --query \'Listeners[0].Port\' --output text', [['forward', 'Send each visit to this target group']], '80'),
      c('Write the recipe for a server', F.S7_TEMPLATE, [['<<EOF', 'Without quotes: the shell fills in `$AMI` and `$APP`'], ['base64 -w0', 'A template wants the script in this form, in one line'], ['The other lines', 'The same settings as in lesson 5']], QUIET),
      c('Save the recipe in AWS', "aws ec2 create-launch-template --launch-template-name shop --launch-template-data file://template.json --query LaunchTemplate.LatestVersionNumber --output text", [['create-launch-template', 'Templates have versions, so you can go back']], '1'),
      c('Make the group: at least 2, at most 4', "aws autoscaling create-auto-scaling-group --auto-scaling-group-name shop --launch-template LaunchTemplateName=shop --min-size 2 --max-size 4 --vpc-zone-identifier \"$PUBLIC_A,$PUBLIC_B\" --target-group-arns \"$TG\" --health-check-type ELB --health-check-grace-period 120 --tags Key=project,Value=chaicart,PropagateAtLaunch=true", [['--vpc-zone-identifier', 'The servers are spread over both subnets'], ['--health-check-type ELB', 'Believe the health check of the load balancer, not only "is it switched on?"'], ['--health-check-grace-period', 'Wait 120 seconds before the first check counts']], QUIET),
      c('Are the servers healthy?', "aws elbv2 describe-target-health --target-group-arn \"$TG\" --query 'TargetHealthDescriptions[].TargetHealth.State' --output text", [['describe-target-health', 'In a real account you see `initial` for a minute first']], 'healthy\thealthy'),
      c('Keep the processors at about 50 percent', make('scale.json', F.S7_SCALE) + '\naws autoscaling put-scaling-policy --auto-scaling-group-name shop --policy-name half-busy --policy-type TargetTrackingScaling --target-tracking-configuration file://scale.json --query PolicyARN --output text | grep -o "policyName/.*"', [['ASGAverageCPUUtilization', 'The average of all servers in the group'], ['TargetValue', 'Above it AWS starts servers, below it AWS stops some']], 'policyName/half-busy'),
      c('Now break one server', "BROKEN=$(aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names shop --query 'AutoScalingGroups[0].Instances[0].InstanceId' --output text)\naws ec2 terminate-instances --instance-ids \"$BROKEN\" --query 'TerminatingInstances[0].CurrentState.Name' --output text", [['Instances[0]', 'The first server of the group']], 'shutting-down'),
      c('Count the servers in the group', "aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names shop --query 'AutoScalingGroups[0].[length(Instances),DesiredCapacity]' --output text", [['length(Instances)', 'How many are there?'], ['DesiredCapacity', 'How many should be there?']], '2\t2', { note: 'The broken server is already replaced. In a real account this takes a few minutes.' }),
      c('An alarm when a server is sick', "aws cloudwatch put-metric-alarm --alarm-name shop-sick-server --namespace AWS/ApplicationELB --metric-name UnHealthyHostCount --statistic Maximum --period 60 --evaluation-periods 2 --threshold 0 --comparison-operator GreaterThanThreshold --dimensions \"Name=TargetGroup,Value=${TG##*:}\" \"Name=LoadBalancer,Value=${LB##*loadbalancer/}\"", [['UnHealthyHostCount', 'How many servers do not answer the health check'], ['--evaluation-periods 2', 'Two minutes in a row. One bad moment is not an alarm'], ['${TG##*:}', 'The part after the last colon']], QUIET, { note: 'To get a message, make an SNS topic with your e-mail, and add it with `--alarm-actions`.' }),
      c('Clean up, in this order', "aws autoscaling delete-auto-scaling-group --auto-scaling-group-name shop --force-delete\naws elbv2 delete-load-balancer --load-balancer-arn \"$LB\"\naws elbv2 delete-target-group --target-group-arn \"$TG\"\naws ec2 delete-launch-template --launch-template-name shop >/dev/null\naws cloudwatch delete-alarms --alarm-names shop-sick-server", [['The group first', 'If you only terminate the servers, the group starts new ones'], ['--force-delete', 'Also ends its servers']], QUIET, { note: 'In a real account the load balancer needs a moment to go. If the target group is "in use", wait and repeat.' })
    ],
    errors: [
      ['"At least two subnets in two different Availability Zones must be specified"', 'You gave one subnet, or two in the same zone.', 'Use `PUBLIC_A` and `PUBLIC_B`.'],
      ['You terminate servers, and new ones appear', 'The group does its work.', 'Delete the group, or set `min` and `desired` to 0.'],
      ['The target is "unhealthy", but the shop runs', 'Wrong path or port, or the security group `app` does not let `web` in.', 'Ask `/health` on the server itself, then check the rule for port 8000.'],
      ['Servers start and die in a circle', 'The shop needs longer than the grace period.', 'Make the period longer, or the start faster.'],
      ['"503 Service Temporarily Unavailable" from the load balancer', 'There is no healthy server in the target group.', '`describe-target-health` shows the reason.']
    ],
    task: { intro: 'Prepare the shop for the festival.', steps: ['Build the target group, the load balancer, the listener and the group.', 'Set the wanted number to 4 with `aws autoscaling set-desired-capacity`. Then try 5. What does AWS say?', 'Terminate two servers at once. Count them again.', 'In which zones do the servers run? Find it with one command.', 'Write down: what would customers lose if a server disappears now? Is our shop stateless?', '**Really working, free and local:** start two containers of the shop behind Nginx, as in Stage 6. Stop one while a `curl` loop runs.', 'Clean up in the right order. Prove that no server is left.'], files: [['scale.json', F.S7_SCALE], ['template.sh', F.S7_TEMPLATE + '\n']], check: ['Two servers run in two zones', 'A broken server is replaced without me', 'I know the price of a load balancer that nobody visits'] },
    fix: { scene: 'After practice, Meena wants to save money. She terminates both servers. Five minutes later there are two new ones. She does it again. Two new ones again.', code: "$ aws ec2 terminate-instances --instance-ids i-0aa i-0bb\n$ aws autoscaling describe-auto-scaling-groups --query 'AutoScalingGroups[].[AutoScalingGroupName,MinSize,DesiredCapacity]' --output text\nshop    2    2", ask: 'Which command ends this? Write the complete command. It must also remove the servers that still run.', accept: [/^aws\s+autoscaling\s+delete-auto-scaling-group\b(?=.*--auto-scaling-group-name[ =]["']?shop\b)(?=.*--force-delete\b).*$/, /^aws\s+autoscaling\s+update-auto-scaling-group\b(?=.*--auto-scaling-group-name[ =]["']?shop\b)(?=.*--min-size[ =]0\b)(?=.*--desired-capacity[ =]0\b).*$/], hint: 'Not the servers are the problem, but the one who starts them.', answer: 'aws autoscaling delete-auto-scaling-group --auto-scaling-group-name shop --force-delete', why: 'The group must keep two servers, so it replaces each one that disappears. Delete the group, or set its numbers to 0.' },
    quiz: [
      q('A server in an Auto Scaling group breaks. What happens?', ['The group starts a new one', 'The shop is closed until morning', 'The load balancer repairs it', 'The other servers stop too'], 'The group keeps the wanted number.'),
      q('What does the load balancer do with a sick server?', ['It sends no visits there', 'It makes it bigger', 'It sends all visits there', 'It restarts the region'], 'Only targets with a good health check get visits.'),
      q('Why must the servers be stateless?', ['Each one can disappear at any time', 'It makes them cheaper to buy', 'AWS deletes files every night', 'Load balancers cannot read files'], 'Data belongs into a database or S3.'),
      q('Which number protects you from an endless bill?', ['`max-size`', '`min-size`', 'The port', 'The grace period'], 'The group never starts more servers than this.')
    ],
    interview: [['How does target tracking work?', 'You choose a number and a goal, such as 50 percent CPU. AWS makes the alarms by itself, adds servers when the average is above, and removes some when it is well below.'], ['What is the difference between vertical and horizontal scaling?', 'Vertical means a bigger machine, with a limit and often a restart. Horizontal means more machines behind a load balancer, which also survives the loss of one.'], ['A target is unhealthy. How do you search?', 'I read the reason in the target health. Then I check the health path and port, the security group between load balancer and server, the logs of the program, and whether it is still starting.']],
    docs: [aws('elasticloadbalancing/latest/application/introduction.html', 'Application Load Balancer'), aws('elasticloadbalancing/latest/application/target-group-health-checks.html', 'Health checks'), aws('autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html', 'EC2 Auto Scaling'), aws('autoscaling/ec2/userguide/as-scaling-target-tracking.html', 'Target tracking'), aws('AmazonCloudWatch/latest/monitoring/CloudWatch_Alarms.html', 'CloudWatch alarms'), price('elasticloadbalancing/pricing/', 'Prices of load balancers')],
    videos: [vid('c4DeyLesQr8', 'AWS Application Load Balancer with Auto Scaling group | Auto Scaling policies:Step by step tutorial', 'kodEdge', 'en'), vid('QTTn-RaVZn4', 'AWS ELB & Auto Scaling Groups Explained: Practical Examples for Beginners! [HINDI]', 'M Prashant', 'hi')],
    cards: [['What is a target group?', 'The list of servers behind a load balancer, with a health check.'], ['Why do terminated servers come back?', 'An Auto Scaling group keeps the wanted number.'], ['What does "stateless" mean?', 'Nothing important is on the server, so it can disappear at any time.'], ['What costs about 16 dollars a month without one visitor?', 'An Application Load Balancer.']]
  },
  {
    id: '7-7', stage: 7, minutes: 55, title: 'RDS: a database that AWS looks after',
    goal: 'Create a private PostgreSQL database with backups, and bring it back from a snapshot.',
    why: ['A shop server may disappear. The orders may not. So the database needs the most care: updates, backups, a second copy.', 'With **RDS** the provider does this daily work. You choose the settings, and wrong settings here are expensive: a public database or no backups.'],
    terms: [['RDS', 'Relational Database Service: PostgreSQL, MySQL and others, run by AWS.'], ['Managed service', 'The provider installs, updates and repairs it. You only use it.'], ['Endpoint', 'The address of the database for your program.'], ['Snapshot', 'A copy of the whole database at one moment. It stays until you delete it.'], ['Automated backup', 'A daily copy with all changes since. It goes back to any second of the last days.'], ['Multi-AZ', 'A second copy in another zone that takes over by itself.'], ['Read replica', 'A copy only for reading. It takes work off the main database.'], ['Secrets Manager', 'The AWS service that keeps passwords and changes them.']],
    explain: [
      ['What AWS does, and what stays with you', ['AWS: the machine, the installation, small updates, daily backups, the change to the second copy.', 'You: tables, indexes, slow queries, who may connect, how long backups live. The SQL from Stage 2 is the same.', 'You cannot sign in to the machine. That is part of the deal.']],
      ['Settings that matter', ['`--no-publicly-accessible`: no address on the internet.', '`--storage-encrypted`: **you cannot switch this on later** for a running database.', '`--backup-retention-period 7`: seven days back, to any second.', '`--deletion-protection`: a delete is refused.', '`--manage-master-user-password`: AWS makes the password and keeps it in Secrets Manager. You never type it.']],
      ['Backup is not the same as Multi-AZ', ['Multi-AZ helps when a **machine or zone** fails. It copies each change at once.', 'So it also copies each **mistake** at once. After `DELETE FROM orders;` both copies are empty.', 'Against mistakes only a backup helps.']],
      ['A restore makes a new database', 'You never restore "into" the old one. You get a **new** database with a new endpoint. Your program must then use the new address. Practise this before you need it.'],
      ['**What it costs: read this first**', ['`db.t4g.micro` with PostgreSQL in the US: 0.016 dollars per hour, about 12 a month. The disk and extra backups cost more. Multi-AZ costs double.', 'Secrets Manager also costs a little for each secret and month. Read the price page.', 'A **stopped** database starts again by itself after 7 days, and then costs again. Snapshots cost until you delete them.', '**Free local way:** Moto for the commands. For a database that really works, use the PostgreSQL container from Stage 5, with `pg_dump` and `pg_restore` from Stage 2.']]
    ],
    analogy: 'Your own database server is a **cow in your yard**: fresh milk, but you feed it, also on Sunday. RDS is the **milkman**. You pay more for each litre, but you sleep well. You still decide what to cook.',
    diagram: { title: 'Three kinds of safety', type: 'board', items: [['Multi-AZ', ['A zone fails', 'Takes over by itself', 'Copies mistakes too']], ['Automated backup', ['A wrong DELETE', 'Back to any second', '1 to 35 days']], ['Snapshot', ['Before a big change', 'One moment', 'Until you delete it']]] },
    commandIntro: START + 'You also need the network from lesson 4: `./network.sh`.',
    commands: [
      c('Say which subnets the database may use', ". ./ids.env\naws rds create-db-subnet-group --db-subnet-group-name shop --db-subnet-group-description \"Private subnets\" --subnet-ids \"$PRIVATE_A\" \"$PRIVATE_B\" --query DBSubnetGroup.SubnetGroupStatus --output text", [['db-subnet-group', 'A list of subnets in at least two zones'], ['PRIVATE_A, PRIVATE_B', 'Without a way from the internet']], 'Complete'),
      c('Create the database', 'aws rds create-db-instance --db-instance-identifier shop --engine postgres --db-instance-class db.t4g.micro --allocated-storage 20 --db-name shop --master-username shop --manage-master-user-password --db-subnet-group-name shop --vpc-security-group-ids "$DB" --no-publicly-accessible --storage-encrypted --backup-retention-period 7 --deletion-protection --query DBInstance.DBInstanceIdentifier --output text', [['--db-instance-class', 'The size of the machine'], ['--allocated-storage 20', '20 GB, the smallest for this disk'], ['--manage-master-user-password', 'No password in your history'], ['The last five', 'Private, encrypted, with backups and protection']], 'shop'),
      c('Wait until it is ready', 'aws rds wait db-instance-available --db-instance-identifier shop', [['wait', 'In a real account this takes about 5 to 15 minutes']], QUIET),
      c('Check the important settings', "aws rds describe-db-instances --db-instance-identifier shop --query 'DBInstances[0].{public:PubliclyAccessible,encrypted:StorageEncrypted,backups:BackupRetentionPeriod,protected:DeletionProtection}'", [['{name:Field}', 'Makes your own names for the fields']], '{\n    "public": false,\n    "encrypted": true,\n    "backups": 7,\n    "protected": true\n}'),
      c('Find the address for your program', "aws rds describe-db-instances --db-instance-identifier shop --query 'DBInstances[0].Endpoint.Address' --output text", [['Endpoint', 'It goes into `DATABASE_URL` of the shop']], 'shop.aaaaaaaaaa.ap-south-1.rds.amazonaws.com', { sample: true, note: 'Your address is different. With Moto nobody answers there.' }),
      c('Make a snapshot before a big change', 'aws rds create-db-snapshot --db-instance-identifier shop --db-snapshot-identifier shop-before-festival --query DBSnapshot.DBSnapshotIdentifier --output text\naws rds wait db-snapshot-available --db-snapshot-identifier shop-before-festival', [['create-db-snapshot', 'A copy of this moment']], 'shop-before-festival'),
      c('Try to delete the database', 'aws rds delete-db-instance --db-instance-identifier shop --skip-final-snapshot', [['--skip-final-snapshot', 'Dangerous: delete without a last copy']], '\naws: [ERROR]: An error occurred (InvalidParameterCombination) when calling the DeleteDBInstance operation: Cannot delete protected DB Instance, please disable deletion protection and try again.', { fails: true, sample: true, check: true, note: 'The protection works. Moto can use other words for the same message.' }),
      c('Restore the snapshot as a new database', 'aws rds restore-db-instance-from-db-snapshot --db-instance-identifier shop-restored --db-snapshot-identifier shop-before-festival --db-instance-class db.t4g.micro --db-subnet-group-name shop --vpc-security-group-ids "$DB" --no-publicly-accessible --query DBInstance.DBInstanceIdentifier --output text', [['shop-restored', 'A new name, because it is a new database'], ['--vpc-security-group-ids', 'Say it again, or it gets the default group']], 'shop-restored'),
      c('List all databases', "aws rds describe-db-instances --query 'DBInstances[].[DBInstanceIdentifier,DBInstanceStatus]' --output text", [['DBInstances[]', 'Both exist, and in a real account both cost money']], 'shop\tavailable\nshop-restored\tavailable'),
      c('Delete both. The first needs its protection off', "aws rds modify-db-instance --db-instance-identifier shop --no-deletion-protection --apply-immediately >/dev/null\nfor name in shop shop-restored; do aws rds delete-db-instance --db-instance-identifier \"$name\" --skip-final-snapshot >/dev/null; done\naws rds describe-db-instances --query 'length(DBInstances)'", [['--no-deletion-protection', 'You must do this on purpose, as an own step'], ['--apply-immediately', 'Now, and not in the next maintenance time']], '0'),
      c('Delete the snapshot too', 'aws rds delete-db-snapshot --db-snapshot-identifier shop-before-festival --query DBSnapshot.DBSnapshotIdentifier --output text', [['delete-db-snapshot', 'Snapshots stay, and cost, when the database is gone']], 'shop-before-festival')
    ],
    errors: [
      ['"connection timed out" from the shop server', 'The security group `db` does not let the server in, or the server is in another VPC.', 'Allow port 5432 from the group `app`.'],
      ['"Cannot delete protected DB Instance"', 'The protection is on.', 'Ask yourself twice. Then `modify-db-instance --no-deletion-protection`.'],
      ['"DBSubnetGroupDoesNotCoverEnoughAZs"', 'Both subnets are in one zone.', 'Take subnets in two zones.'],
      ['After a restore the shop still shows the old data', 'It still uses the old address.', 'Put the new endpoint into the settings, and restart the shop.'],
      ['"FinalDBSnapshotIdentifier is required"', 'You must choose: last copy or none.', 'For real data: `--final-db-snapshot-identifier shop-last`.']
    ],
    task: { intro: 'Give the orders a safe home, and prove it.', steps: ['Create the subnet group and the database with all five safe settings.', 'Write a check script `check-db.sh`. It ends with exit code 1 if a database is public or has no backups.', 'Make a snapshot, restore it, and compare the settings of both databases. Which ones are different?', '**Really working, free and local:** start the PostgreSQL container of Stage 5. Put in three orders. Make a copy with `pg_dump`. Delete the table. Bring it back. How many minutes did you need?', 'Write the price of `db.t4g.micro` for one month into your notes, with and without Multi-AZ.', 'Delete databases, snapshots and the subnet group.'], check: ['My database is private, encrypted and has backups', 'I restored a copy, not only made one', 'I can explain why Multi-AZ is not a backup'] },
    fix: { scene: 'Friday, 15:02. Ravi runs `DELETE FROM orders;` in the wrong window. The database has Multi-AZ and seven days of automated backups. Meena says: "No problem, we switch to the second copy."', code: '15:01:40  last good order\n15:02:10  DELETE FROM orders;  -- 4,212 rows\n15:04:00  Meena opens the console', ask: 'What is the right way?', pick: ['Restore to 15:02:00 as a new database, and copy the orders back', 'Switch to the second copy of Multi-AZ', 'Restart the database', 'Add a read replica and use it'], hint: 'How fast does the second copy learn about the DELETE?', answer: 'Restore to 15:02:00 as a new database, and copy the orders back', why: 'Multi-AZ copies each change at once, also the wrong one. The automated backup can go back to one moment. The result is a new database.' },
    quiz: [
      q('What does Multi-AZ protect against?', ['The failure of a machine or a zone', 'A wrong DELETE', 'Slow queries', 'A high bill'], 'It copies all changes at once, also mistakes.'),
      q('Where does a restored snapshot go?', ['Into a new database', 'Over the old database', 'Into an S3 bucket', 'Onto your laptop'], 'It has a new name and a new address.'),
      q('What happens with a stopped RDS database after 7 days?', ['It starts again by itself', 'It is deleted', 'It moves to another zone', 'It becomes free'], 'And then it costs money again.'),
      q('Which setting can you not simply switch on later?', ['Encryption of the disk', 'Deletion protection', 'The length of the backups', 'Multi-AZ'], 'You need a snapshot, an encrypted copy of it, and a restore.')
    ],
    interview: [['Why use RDS and not PostgreSQL on EC2?', 'The provider does installation, updates, backups and the change to a second copy. You pay more and cannot reach the machine. Your own server makes sense for special settings or extensions.'], ['What is the difference between automated backups and snapshots?', 'Automated backups run daily, keep the changes in between, and allow a restore to any second inside the chosen days. Snapshots are made by hand, are one moment, and stay until you delete them.'], ['What is the difference between Multi-AZ and a read replica?', 'Multi-AZ is for availability: a copy that takes over by itself. A read replica is for speed: a copy for reading, normally a little behind.']],
    docs: [aws('AmazonRDS/latest/UserGuide/Welcome.html', 'What is RDS?'), aws('AmazonRDS/latest/UserGuide/USER_WorkingWithAutomatedBackups.html', 'Automated backups'), aws('AmazonRDS/latest/UserGuide/USER_RestoreFromSnapshot.html', 'Restore from a snapshot'), aws('AmazonRDS/latest/UserGuide/USER_StopInstance.html', 'Stop a database for a time'), aws('AmazonRDS/latest/UserGuide/rds-secrets-manager.html', 'Passwords in Secrets Manager'), price('rds/postgresql/pricing/', 'Prices of RDS for PostgreSQL')],
    videos: [vid('yhmNhxUWLEI', 'AWS RDS Tutorial for Beginners: PostgreSQL Database, Python and psql', 'Laxmi Kant | KGP Talkie', 'en'), vid('kiJHpKU_CSo', 'Amazon RDS in Hindi | Relation Database Service on AWS Explain in Details | AWS Interview Question', 'Tech Mahato', 'hi')],
    cards: [['Does Multi-AZ help after a wrong DELETE?', 'No. It copies the mistake at once. Use a backup.'], ['Where does a restore go?', 'Into a new database with a new address.'], ['Which setting must be right on the first day?', 'Encryption of the disk.'], ['What is a managed service?', 'The provider installs, updates and repairs it.']]
  },
  {
    id: '7-8', stage: 7, minutes: 50, title: 'Serverless: code without a server',
    goal: 'Write a small function, test it on your computer, and put it into AWS Lambda.',
    why: ['Once an hour the shop needs a bill added up. For this a server runs all day, and sleeps 59 minutes of each hour.', '**Serverless** means: you give AWS only the function. It runs when somebody calls it, and you pay for these milliseconds. There are still servers, but they are not your work.'],
    terms: [['Serverless', 'You bring the code. The provider brings, starts and stops the servers.'], ['Lambda', 'The AWS service that runs your functions.'], ['Handler', 'The function that Lambda calls.'], ['Event', 'The data that comes with a call, such as an order.'], ['Runtime', 'The language and its version, such as `python3.14`.'], ['Trigger', 'What calls the function: a web request, a new file in S3, a clock.'], ['Cold start', 'The first call after a pause is slower, because AWS must start a new place for it.'], ['API Gateway', 'The AWS service that gives functions a web address.']],
    explain: [
      ['How a call works', ['Something happens: an event.', 'Lambda starts your handler with two values: `event` (the data) and `context` (facts about the call).', 'Your function gives back an answer. For a web request this is a status code and a body.', 'Ten calls at once? Lambda runs ten copies. Nobody calls? Nothing runs.']],
      ['Good and bad work for functions', ['Good: small jobs, work that comes in waves, reactions to files, night jobs.', 'Bad: work longer than **15 minutes**, programs that must always answer very fast, heavy work around the clock. There a server is cheaper.', 'A function is stateless too. Keep nothing in it.']],
      ['Test it at home', 'A handler is a normal Python function. Call it with a small dictionary, on your own computer, without AWS. This is faster than each upload, and it also works in the pipeline of Stage 6.'],
      ['Serverless is more than Lambda', ['**Fargate** runs your container without a server that you manage.', '**DynamoDB** is a database that you pay by request.', '**S3** is serverless too: you never saw its servers.', '**EventBridge Scheduler** is the clock, like `cron`.']],
      ['**What it costs: read this first**', ['Free each month, also after the first year: 1 million calls and 400,000 GB-seconds. A small shop stays far below this.', 'Danger: a function that calls itself in a circle, for example by writing a file into the bucket that starts it. AWS stops some circles, not all. Set a small `--timeout`, and have a budget alarm.', 'The logs go to CloudWatch and stay for ever, if you do not set a time.', '**Free local way:** test the handler with `python3`, and create the function in Moto. **Moto runs functions only if it may control Docker, which gives it power over your computer. We do not allow this**, so we do not call the function there.']]
    ],
    analogy: 'A server is your **own car**: it costs money in the garage too. Lambda is a **taxi**. You pay for the ride. The first taxi of the night needs a few minutes to come: a cold start. And for a daily trip of eight hours, a taxi is the wrong choice.',
    diagram: { title: 'One order becomes a bill', type: 'flow', items: [['Order', 'masala 2, lemon 1'], ['API Gateway', 'Makes an event'], ['Lambda', 'Runs handler(event)'], ['Answer', 'total 65'], ['Nothing', 'No call, no cost']] },
    commandIntro: START + 'The first steps need no AWS at all, only Python.',
    commands: [
      c('Write the function', make('bill.py', F.S7_BILL), [['handler(event, context)', 'The two values that Lambda gives'], ['event["body"]', 'The text of the web request'], ['statusCode 400', 'The mistake is on the side of the caller']], QUIET),
      c('Write a small test program', make('try_bill.py', F.S7_TRY), [['import bill', 'Loads your function like any other file'], ['None', 'We do not use the context']], QUIET),
      c('Call the function at home', 'python3 try_bill.py', [['65', '2 times 25, and 15'], ['400', 'Coffee is not on the menu']], '{\'statusCode\': 200, \'body\': \'{"total": 65}\'}\n{\'statusCode\': 400, \'body\': \'{"error": "unknown tea", "names": ["coffee"]}\'}'),
      c('Install the program zip', 'sudo apt install -y zip', [['zip', 'Lambda wants the code as a zip file']], 'Reading package lists... Done\nBuilding dependency tree... Done\nThe following NEW packages will be installed:\n  zip\nUnpacking zip (3.0-13ubuntu0.2) ...\nSetting up zip (3.0-13ubuntu0.2) ...', { sample: true, note: 'Shortened. Run `sudo apt update` first.' }),
      c('Pack the function', 'zip bill.zip bill.py', [['bill.zip', 'The name of the package'], ['bill.py', 'Only the function, without the test']], '  adding: bill.py (deflated 42%)', { sample: true, note: 'The percentage can be different.' }),
      c('Write who may take the role', make('lambda-trust.json', F.S7_LTRUST), [['lambda.amazonaws.com', 'This time the service Lambda']], QUIET),
      c('Make the role, and let it write logs', 'ROLE=$(aws iam create-role --role-name shop-bill --assume-role-policy-document file://lambda-trust.json --query Role.Arn --output text)\naws iam attach-role-policy --role-name shop-bill --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole', [['AWSLambdaBasicExecutionRole', 'Only the right to write logs']], QUIET),
      c('Create the function', 'aws lambda create-function --function-name bill --runtime python3.14 --handler bill.handler --role "$ROLE" --zip-file fileb://bill.zip --timeout 5 --memory-size 128 --query FunctionArn --output text', [['--handler bill.handler', 'File `bill`, function `handler`'], ['fileb://', 'Read the file as binary data'], ['--timeout 5', 'Stop after five seconds. This also protects the wallet']], 'arn:aws:lambda:ap-south-1:123456789012:function:bill', { note: 'In a real account a new role needs about ten seconds. If you see "cannot be assumed", wait and repeat.' }),
      c('Look at its settings', "aws lambda get-function-configuration --function-name bill --query '[Runtime,Handler,Timeout,MemorySize]' --output text", [['MemorySize', 'In MB. More memory also gives more CPU']], 'python3.14\tbill.handler\t5\t128'),
      c('A new price, and a new version of the code', "sed -i 's/\"lemon\": 15/\"lemon\": 18/' bill.py && python3 try_bill.py | head -n 1 && zip -q bill.zip bill.py && aws lambda update-function-code --function-name bill --zip-file fileb://bill.zip --query LastUpdateStatus --output text", [['python3 try_bill.py', 'Test first'], ['zip -q', 'Replaces the file in the package, quietly'], ['update-function-code', 'Only the code. The settings stay']], '{\'statusCode\': 200, \'body\': \'{"total": 68}\'}\nSuccessful'),
      c('Delete it', 'aws lambda delete-function --function-name bill\naws lambda list-functions --query \'length(Functions)\'', [['delete-function', 'A function without calls costs nothing, but clean is clean']], '0', { note: 'The newest CLI can print a small JSON answer for the delete.' })
    ],
    errors: [
      ['"Unable to import module \'bill\'"', 'The file is not at the top of the zip, or a package is missing.', '`unzip -l bill.zip` shows what is inside.'],
      ['"Handler \'handler\' missing on module"', 'The name after the dot is not a function in the file.', 'It must be FILE.FUNCTION, here `bill.handler`.'],
      ['"The role defined for the function cannot be assumed by Lambda"', 'The trust policy names another service, or the role is some seconds old.', 'Check `lambda.amazonaws.com`, wait, and repeat.'],
      ['"Task timed out after 5.00 seconds"', 'The work needs longer, or the function waits for something it cannot reach.', 'Read the log first. Do not only make the time longer.'],
      ['The change is not there', 'You changed the file, but not the zip.', 'Pack again, then `update-function-code`.']
    ],
    task: { intro: 'Write the second function of the shop.', steps: ['Run the bill function at home with three orders of your own.', 'Add a rule: more than 10 cups get 10 percent off. Write a test for exactly 10 and for 11 cups.', 'Bring it into the pretend AWS, and look at the settings.', 'Write a function `night_report` that gets a list of orders and gives back the best tea. Test it at home.', 'Decide for each: Lambda or server? The menu page; a picture that must be made smaller; a chat that is always open; the monthly report. Write one sentence why.', '**Real account, optional:** the function stays inside the free amount. Call it with `aws lambda invoke --function-name bill --cli-binary-format raw-in-base64-out --payload file://event.json out.json`. Then delete function, role and log group.'], files: [['bill.py', F.S7_BILL], ['try_bill.py', F.S7_TRY], ['lambda-trust.json', F.S7_LTRUST]], check: ['My function works at home, before any upload', 'I can explain event, handler and trigger', 'I know two jobs for which Lambda is a bad choice'] },
    fix: { scene: 'Priya renamed the file. Now each call of the function fails.', code: '$ unzip -l bill.zip\n  billing.py\n$ aws lambda get-function-configuration --function-name bill --query Handler --output text\nbill.handler\n\n[ERROR] Runtime.ImportModuleError: Unable to import module \'bill\': No module named \'bill\'', ask: 'What must the value of `--handler` be now?', accept: [/^(--handler[ =])?["']?billing\.handler["']?$/], hint: 'FILE.FUNCTION, without `.py`.', answer: 'billing.handler', why: 'The part before the dot is the file, and the part after it is the function. The file is now `billing.py`.' },
    quiz: [
      q('What do you pay for with Lambda?', ['Calls and the time they run', 'One server per month', 'The number of lines of code', 'The number of your users'], 'No call, no cost for the function.'),
      q('What is a cold start?', ['The slower first call after a pause', 'A function in a cold region', 'A crash at the start', 'A server without a fan'], 'AWS must first prepare a place for your code.'),
      q('Which job is wrong for Lambda?', ['A calculation that needs two hours', 'Making a small picture from a big one', 'A short report each night', 'Adding up an order'], 'A call may last at most 15 minutes.'),
      q('How do you test a handler quickly?', ['Call it on your computer with a small event', 'Upload it after each change', 'Read it aloud', 'Only in the live shop'], 'It is a normal function.')
    ],
    interview: [['What does serverless mean?', 'The provider runs and scales the servers. I bring code or a container and pay by use. Limits are the longest run time, cold starts, and a stronger tie to one provider.'], ['When would you not use Lambda?', 'For work over 15 minutes, for steady heavy load where servers are cheaper, and for long open connections or very strict response times.'], ['How do you give a function access to a bucket?', 'With its execution role and a small policy for exactly this bucket and action. No keys in the code or in the settings.']],
    docs: [aws('lambda/latest/dg/welcome.html', 'What is Lambda?'), aws('lambda/latest/dg/python-handler.html', 'The handler in Python'), aws('lambda/latest/dg/lambda-runtimes.html', 'Runtimes and their end dates'), aws('lambda/latest/dg/gettingstarted-limits.html', 'Limits'), price('lambda/pricing/', 'Prices of Lambda')],
    videos: [vid('bpczPOxUeVI', 'AWS Lambda Tutorial for Beginners - Build Your First Serverless Function | Python (Step-by-Step)', 'Tech With Kobina', 'en'), vid('NWzfgAw_DYA', 'AWS Lambda Tutorial for Beginners | Create Your First Lambda Function [HINDI]', 'M Prashant', 'hi')],
    cards: [['What is a handler?', 'The function that Lambda calls, written as FILE.FUNCTION.'], ['How long may one Lambda call last?', 'At most 15 minutes.'], ['What is a trigger?', 'What calls the function: a request, a file, a clock.'], ['`file://` or `fileb://` for a zip?', '`fileb://`, because a zip is binary.']]
  },
  );

  /* Lessons 9 and 10 */
  Object.assign(F, {
    S7_BACKUP: `#!/usr/bin/env bash
# Makes a package of the folder data, and brings it to two regions.
set -euo pipefail
FIRST=$1
SECOND=$2
NAME="shop-$(date +%Y-%m-%d-%H%M).tar.gz"

tar -czf "$NAME" data
sha256sum "$NAME" > "$NAME.sha256"
for file in "$NAME" "$NAME.sha256"; do
  aws s3 cp --only-show-errors "$file" "s3://$FIRST/$file"
done
aws s3 sync --only-show-errors "s3://$FIRST" "s3://$SECOND" --source-region ap-south-1 --region ap-southeast-1
rm "$NAME" "$NAME.sha256"
echo "Saved $NAME in two regions."
`,
    S7_RESTORE: `#!/usr/bin/env bash
# Gets the newest package from a bucket, checks it, and unpacks it into the folder restored.
set -euo pipefail
BUCKET=$1
REGION=$2
NAME=$(aws s3 ls "s3://$BUCKET/" --region "$REGION" | awk '/tar.gz$/ {print $4}' | sort | tail -n 1)

aws s3 cp --only-show-errors "s3://$BUCKET/$NAME" . --region "$REGION"
aws s3 cp --only-show-errors "s3://$BUCKET/$NAME.sha256" . --region "$REGION"
sha256sum -c "$NAME.sha256"
rm -rf restored
mkdir restored
tar -xzf "$NAME" -C restored
echo "Restored $NAME."
`,
    S7_COSTS: `"""A rough price for one month. Prices: US East, December 2026. Look at the price pages before you decide."""
HOURS = 730

PARTS = [
    # name, how many, dollars per hour
    ("Server t3.micro", 2, 0.0104),
    ("Load balancer", 1, 0.0225),
    ("Public IPv4 address", 4, 0.005),
    ("Database db.t4g.micro", 1, 0.016),
    ("NAT gateway", 0, 0.045),
]

total = 0
for name, count, price in PARTS:
    month = count * price * HOURS
    total = total + month
    print(f"{name:24} {count} x {price:.4f} = {month:6.2f}")
print(f"{'Together per month':42} {total:6.2f} dollars")
`,
    S7_LEFT: `#!/usr/bin/env bash
# Shows what can cost money in one region. Run it for each region that you used.
set -euo pipefail
FOUND=0

show() {
  local what="$1"
  shift
  local ids
  ids=$(aws "$@" --output text | xargs)
  if [ -n "$ids" ]; then
    echo "$what: $ids"
    FOUND=1
  fi
}

show "Servers" ec2 describe-instances --filters Name=instance-state-name,Values=pending,running,stopping,stopped --query 'Reservations[].Instances[].InstanceId'
show "Disks" ec2 describe-volumes --query 'Volumes[].VolumeId'
show "NAT gateways" ec2 describe-nat-gateways --query 'NatGateways[?State==\`available\`].NatGatewayId'
show "Fixed addresses" ec2 describe-addresses --query 'Addresses[].PublicIp'
show "Load balancers" elbv2 describe-load-balancers --query 'LoadBalancers[].LoadBalancerName'
show "Scaling groups" autoscaling describe-auto-scaling-groups --query 'AutoScalingGroups[].AutoScalingGroupName'
show "Databases" rds describe-db-instances --query 'DBInstances[].DBInstanceIdentifier'
show "Database snapshots" rds describe-db-snapshots --query 'DBSnapshots[].DBSnapshotIdentifier'
show "Buckets" s3api list-buckets --query 'Buckets[].Name'

if [ "$FOUND" = 0 ]; then
  echo "Nothing is left in this region."
fi
exit "$FOUND"
`
  });
  Object.assign(DQ.stageFiles, F);

  DQ.lessons.push(
  {
    id: '7-9', stage: 7, minutes: 50, title: 'Backup and disaster recovery',
    goal: 'Lose a whole region on purpose, bring the data back, and say how long it took.',
    why: ['A flood stops the data centres in Mumbai. The shop has backups. They are in Mumbai.', 'Another shop has a backup every night, for three years. On the day they need it, the file is empty. Nobody had ever opened one. **A backup counts only when a restore works.**'],
    terms: [['Disaster recovery (DR)', 'The plan and the work to be back after a big failure.'], ['RPO', 'Recovery point objective: how much data you may lose, as time. Example: at most one hour of orders.'], ['RTO', 'Recovery time objective: how long you may be closed.'], ['Replication', 'Copying by itself to another place.'], ['Failover', 'Going over to the second place.'], ['3-2-1 rule', 'Three copies, on two kinds of storage, one of them far away.'], ['Pilot light', 'In the second region only the data runs. The rest is started when you need it.'], ['Warm standby', 'In the second region a small copy of everything runs all the time.']],
    explain: [
      ['Two questions first', ['**RPO**: when the copy is made each night at 02:00, and the disaster comes at 01:00, 23 hours of orders are gone. Is this fine?', '**RTO**: count everything: somebody must notice, decide, start, restore, check, and change the address.', 'The owner of the shop answers these questions, not the technician. Smaller numbers cost more money.']],
      ['Four strategies, from cheap to expensive', ['**Backup and restore**: only copies in another region. Hours. Cheapest.', '**Pilot light**: the data is always there, the servers are off. Often tens of minutes.', '**Warm standby**: a small shop runs in both regions. Minutes.', '**Active/active**: both regions serve customers all the time. Nearly no break, but the highest price and the most difficult.']],
      ['What must be copied?', ['The data: database and files.', 'The images of your program.', 'The code that builds everything. With `network.sh` you can build the network again in seconds. By hand you need a day, and forget something. Stage 8 is about this.', 'Settings and secrets, in a safe form.', 'The written plan. And **not only inside the cloud that is down**.']],
      ['Protect the copies from people too', ['Attackers delete the backups first. So keep a copy in **another account**, with other rights.', 'Versioning and **S3 Object Lock** stop deletes for a time that you choose.', 'Check each copy with a checksum, and test a restore on a fixed day, for example each first Monday.']],
      ['**What it costs: read this first**', ['You pay for the storage in both regions, and for the way between them, a few cents per GB. For our small files less than one cent.', 'Pilot light costs a database around the clock. Warm standby costs a small second shop.', 'Restores also cost: a forgotten test database is a classic.', '**Free local way:** Moto pretends all regions. Here you lose a region without tears.']]
    ],
    analogy: 'A backup is a **spare key**. Under the door mat it is easy to find, for the thief too. At home it does not help when the home burns. With a good friend in another town it helps. But try it once: many spare keys do not open the door.',
    diagram: { title: 'Four strategies', type: 'layers', items: [['Backup and restore', 'Hours, cheapest'], ['Pilot light', 'Data runs, servers are off'], ['Warm standby', 'A small shop runs all the time'], ['Active/active', 'Both regions work, most expensive']] },
    commandIntro: START + 'We make a backup in two regions, destroy the first bucket, and bring everything back.',
    commands: [
      c('Choose two names', 'FIRST=chaicart-asha-mumbai SECOND=chaicart-asha-singapore', [['FIRST, SECOND', 'Use your own name, because bucket names are unique in the world']], QUIET),
      c('Make a bucket in each region', 'aws s3 mb "s3://$FIRST" --region ap-south-1\naws s3 mb "s3://$SECOND" --region ap-southeast-1', [['ap-south-1', 'Mumbai'], ['ap-southeast-1', 'Singapore, about 3,900 km away']], 'make_bucket: chaicart-asha-mumbai\nmake_bucket: chaicart-asha-singapore'),
      c('Get some data to protect', 'mkdir -p data && cp menu.txt orders.csv data/ && ls data', [['data', 'In a real shop also the output of `pg_dump`']], 'menu.txt  orders.csv'),
      c('Write the backup script', make('backup.sh', F.S7_BACKUP), [['$1, $2', 'The two buckets'], ['sha256sum', 'The fingerprint, to check the file later'], ['aws s3 sync', 'Copies what is missing in the second bucket'], ['--source-region', 'The region of the first bucket']], QUIET),
      c('Run it', 'chmod +x backup.sh && ./backup.sh "$FIRST" "$SECOND"', [['./backup.sh', 'With both names']], 'Saved shop-2026-12-27-1715.tar.gz in two regions.', { sample: true, note: 'Your date and time are different.' }),
      c('Write the restore script', make('restore.sh', F.S7_RESTORE), [['tail -n 1', 'The newest one. This works because the date is in the name'], ['sha256sum -c', 'Stops here if the file is damaged'], ['restored', 'A new folder. Never restore over the last good data']], QUIET),
      c('An order comes after the backup', 'echo "99,Kiran,masala,4,25" >> data/orders.csv', [['>>', 'Adds a line. This order is in no backup']], QUIET),
      c('The disaster: Mumbai is gone', 'aws s3 rb "s3://$FIRST" --force', [['rb --force', 'Deletes the bucket with everything in it. Look twice at the name!']], 'delete: s3://chaicart-asha-mumbai/shop-2026-12-27-1715.tar.gz\ndelete: s3://chaicart-asha-mumbai/shop-2026-12-27-1715.tar.gz.sha256\nremove_bucket: chaicart-asha-mumbai', { sample: true, note: 'Your file names are different.' }),
      c('Restore from Singapore, and measure the time', 'chmod +x restore.sh && time ./restore.sh "$SECOND" ap-southeast-1', [['time', 'Shows how long a command needs. This is one part of your RTO']], 'shop-2026-12-27-1715.tar.gz: OK\nRestored shop-2026-12-27-1715.tar.gz.\n\nreal\t0m1.000s\nuser\t0m0.600s\nsys\t0m0.100s', { sample: true, note: 'Shortened. The date and the time are different.' }),
      c('What did we lose?', 'diff -r data restored/data', [['diff -r', 'Compares two folders'], ['<', 'This line is only in the first folder: the order after the backup. That is your RPO']], 'diff -r data/orders.csv restored/data/orders.csv\n8d7\n< 99,Kiran,masala,4,25', { fails: true })
    ],
    errors: [
      ['The restore works, but the shop does not start', 'Only the data was saved. Settings, secrets or images are missing.', 'Practise with an **empty** machine, not with your own.'],
      ['"sha256sum: WARNING: 1 computed checksum did NOT match"', 'The file was damaged or changed on the way.', 'Take the copy before it, and find out why.'],
      ['The backup is empty', 'The script had a mistake, but nobody saw it.', '`set -euo pipefail`, an alarm when no new file comes, and a restore test.'],
      ['"NoSuchBucket" in the second region', 'The name is wrong, or `$SECOND` is empty.', '`echo "$SECOND"`'],
      ['Backups older than a month are gone', 'A lifecycle rule deleted them.', 'Decide how long you need them. Write it down.']
    ],
    task: { intro: 'Write the emergency plan of the shop, and prove it.', steps: ['Ask as the owner: how many orders may we lose? How long may we be closed? Write RPO and RTO.', 'Do the lesson: backup, disaster, restore. Write down the time from "it is gone" to "it is back and checked".', 'Let the backup run each hour with `cron` from Stage 1. Cron does not know your terminal settings, so write them all in the line: `0 * * * * cd /home/vagrant/shop && PATH=$PATH:/snap/bin AWS_PROFILE=local ./backup.sh BUCKET-1 BUCKET-2 >> backup.log 2>&1`. Which RPO do you have now?', 'Damage one package in the bucket on purpose. Does `restore.sh` stop?', 'Write `DISASTER.md`: who decides, where the copies are, the commands, how to check, whom to tell.', 'Give the plan to a friend, or read it as if you knew nothing. Which step is missing?', '**Real account, optional:** two buckets with small files cost less than one cent. Delete both.'], files: [['backup.sh', F.S7_BACKUP], ['restore.sh', F.S7_RESTORE]], check: ['I restored from the second region, and the checksum was right', 'I measured the time', 'I can explain RPO and RTO with an example'] },
    fix: { scene: 'The shop promises: "We lose at most one hour of orders, and we are back after four hours." The facts of the last test:', code: 'Backup:            each night at 02:00\nCopy to region 2:  a few minutes later\nLast restore test: 2 hours 40 minutes, all checks good', ask: 'Which promise is broken?', pick: ['The RPO: up to 24 hours of orders can be lost', 'The RTO: the restore is too slow', 'Both promises are broken', 'None, the test was good'], hint: 'Compare each promise with one line.', answer: 'The RPO: up to 24 hours of orders can be lost', why: 'The restore needs less than four hours, so the RTO is fine. But between two backups there are 24 hours. For one hour you need hourly copies or the automated backups of RDS.' },
    quiz: [
      q('What does RPO mean?', ['How much data you may lose, as time', 'How long the repair takes', 'How much a backup costs', 'How many regions you have'], 'A backup each hour gives an RPO of about one hour.'),
      q('When does a backup count?', ['When a restore from it worked', 'When the file exists', 'When the script is long', 'When it is in the same building'], 'Only a test proves it.'),
      q('Which strategy is the cheapest?', ['Backup and restore', 'Active/active', 'Warm standby', 'Pilot light'], 'You pay only for storage, but the way back takes hours.'),
      q('Why a copy in another account?', ['An attacker with your rights cannot delete it', 'It is faster', 'AWS does not allow another way', 'It makes the files smaller'], 'Attackers often delete the backups first.')
    ],
    interview: [['Explain RPO and RTO.', 'RPO is the largest loss of data that is acceptable, measured in time. RTO is the longest acceptable time until the service is back. Together they decide the strategy and the price.'], ['Name the usual DR strategies in the cloud.', 'Backup and restore, pilot light, warm standby and multi-site active/active. From left to right they get faster, more expensive and more complex.'], ['How do you know that your backups work?', 'I restore them regularly into an empty place, check the checksum and the data, and write down the time. In my learning project I deleted the first region and restored from the second.']],
    docs: [aws('whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html', 'Four strategies for disaster recovery'), aws('AmazonS3/latest/userguide/replication.html', 'S3 replication'), aws('AmazonS3/latest/userguide/object-lock.html', 'S3 Object Lock'), aws('aws-backup/latest/devguide/whatisbackup.html', 'AWS Backup'), doc('Data Integrity: What You Read Is What You Wrote', 'https://sre.google/sre-book/data-integrity/', 'Google')],
    videos: [vid('rD3nBaS3OG4', 'RPO and RTO Explained', 'Amazon Web Services', 'en'), vid('dn4F15S4cNw', 'Cloud Disaster Recovery Architecture: Backup, Pilot Light, Warm Standby, Active‑Active', 'Go Cloud Architects', 'en'), vid('MB_87kKuq3g', 'MS SQL Server Disaster Recovery RPO vs RTO Hindi - Day 07 #ibharatsoftware', 'IBharat Software', 'hi')],
    cards: [['RPO or RTO: "we may be closed for four hours"?', 'RTO.'], ['RPO or RTO: "we may lose one hour of orders"?', 'RPO.'], ['What is the 3-2-1 rule?', 'Three copies, two kinds of storage, one far away.'], ['What is a pilot light?', 'In the second region only the data runs. Servers start when you need them.']]
  },
  {
    id: '7-10', stage: 7, minutes: 60, title: 'Architecture, Azure and Google Cloud, clean-up',
    goal: 'Draw and price the whole shop, find the same parts at other providers, and leave nothing behind.',
    why: ['The owner asks three questions: What do we build? What does it cost? And must it be AWS?', 'Then one more thing. The most expensive cloud story of a beginner is always the same: "I forgot to delete it."'],
    terms: [['Architecture', 'The big parts of a system, and how they work together.'], ['Well-Architected Framework', 'A free list of good questions from AWS, in six groups.'], ['Cost estimate', 'A price that you calculate before you build.'], ['Pricing Calculator', 'A free web page of AWS that adds up the prices.'], ['Tag', 'A label on a thing, such as `project=chaicart`.'], ['FinOps', 'The team looks at the costs together, all the time, not once a year.'], ['Lock-in', 'It is hard to leave a provider, because you use its special services.'], ['Azure, Google Cloud', 'The clouds of Microsoft and Google.']],
    explain: [
      ['The shop in the cloud', ['Visitors reach the **load balancer** in two public subnets.', 'It sends them to **two or more servers** of the scaling group.', 'They ask the private **database**.', 'Pictures and backups are in **S3**, with a copy in a second region.', 'People and servers get rights from **IAM**. **CloudWatch** calls when something is wrong.']],
      ['Six questions for each plan', ['Can we run and change it easily?', 'Is it safe?', 'Does it survive the loss of one part?', 'Is it fast enough?', 'Is it worth its price?', 'Does it waste energy?', 'These are the six pillars of the Well-Architected Framework, in simple words.']],
      ['Same ideas, other names', ['Server: **EC2**, Azure Virtual Machines, Google Compute Engine.', 'Files: **S3**, Azure Blob Storage, Google Cloud Storage.', 'Network: **VPC**, Azure Virtual Network, Google VPC.', 'Database: **RDS**, Azure Database for PostgreSQL, Google Cloud SQL.', 'Functions: **Lambda**, Azure Functions, Google Cloud Run functions.', 'Kubernetes: **EKS**, Azure AKS, Google GKE.', 'Rights: **IAM**, Microsoft Entra ID with Azure RBAC, Google Cloud IAM.']],
      ['Three differences to know', ['In Google Cloud a VPC reaches over all regions, and a subnet over all zones of a region. In AWS a VPC is in one region, and a subnet in one zone.', 'Azure puts everything into **resource groups**. Delete the group, and all in it is gone. This is handy for practice.', 'Which one to learn? Look at job offers near you. Learn **one** well. The second one is much easier.']],
      ['How to pay less', ['Delete what nobody uses. This is always the biggest step.', 'Take the smallest size that is enough. Measure, then change.', 'Switch off test machines at night.', 'Fixed use for one or three years gets a lower price (Savings Plans).', '**Spot** servers are much cheaper, but AWS can take them back with two minutes of warning.', 'Put a tag on everything, so that you see which project costs what.']],
      ['**What it costs: read this first**', ['The calculation in this lesson is free, and so is the Pricing Calculator. No account is needed.', 'Free offers of Azure and Google also have limits and end dates. Read their pages on the day.', '**Free local way:** everything here runs against Moto.', 'In a real account, `leftovers.sh` helps, but it does not know every service. Look also at **Billing**, and at each region that you used.']]
    ],
    analogy: 'The three clouds are like **three railway companies**. The trains have other colours and the tickets other names. But who can read one timetable will soon read the others. And with all three you pay for a seat that you booked and forgot.',
    diagram: { title: 'The shop in two zones', type: 'layers', items: [['Load balancer', 'Public, zones a and b'], ['Shop servers', 'Two to four, stateless'], ['Database', 'Private, with backups'], ['S3', 'Pictures and backups, copy in a second region'], ['IAM, CloudWatch, budget', 'Rights, alarms and costs']] },
    commandIntro: START + 'For this lesson, first leave some things lying around: run `./network.sh`, start a server as in lesson 5, reserve an address with `aws ec2 allocate-address`, and make a bucket.',
    commands: [
      c('Write down the prices', make('costs.py', F.S7_COSTS), [['HOURS = 730', 'The average month'], ['PARTS', 'Name, number, price per hour'], ['0 x NAT gateway', 'We do not have one. Write 1 to see the difference']], QUIET),
      c('Calculate one month', 'python3 costs.py', [['Together', 'Without disks, traffic and taxes. A real bill is a little higher']], 'Server t3.micro          2 x 0.0104 =  15.18\nLoad balancer            1 x 0.0225 =  16.42\nPublic IPv4 address      4 x 0.0050 =  14.60\nDatabase db.t4g.micro    1 x 0.0160 =  11.68\nNAT gateway              0 x 0.0450 =   0.00\nTogether per month                          57.89 dollars'),
      c('What does one NAT gateway change?', "sed 's/\"NAT gateway\", 0/\"NAT gateway\", 1/' costs.py | python3 - | tail -n 1", [['python3 -', 'Reads the program from the pipe']], 'Together per month                          90.74 dollars'),
      c('Write the search for forgotten things', make('leftovers.sh', F.S7_LEFT), [['show()', 'Asks one question, and prints only if something is there'], ['xargs', 'Puts all ids into one line'], ['exit "$FOUND"', 'Ends with 1 if something is left. So a pipeline can use it']], QUIET),
      c('Run it', 'chmod +x leftovers.sh && ./leftovers.sh', [['leftovers.sh', 'Only reads. It deletes nothing']], 'Servers: i-0595682ff07bbde6e\nDisks: vol-047d9ee458e24782a\nFixed addresses: 203.0.113.20\nBuckets: chaicart-asha-test', { fails: true, sample: true, check: true, note: IDS }),
      c('Delete the server, and wait', "aws ec2 describe-instances --query 'Reservations[].Instances[].InstanceId' --output text | xargs aws ec2 terminate-instances --query 'length(TerminatingInstances)' --instance-ids\naws ec2 wait instance-terminated --filters Name=instance-state-name,Values=shutting-down,terminated", [['xargs', 'Puts the ids at the end of the next command']], '1', { note: '**Dangerous in a real account: this deletes all servers of the region.** Look at the list first.' }),
      c('Give back the address', "aws ec2 release-address --allocation-id \"$(aws ec2 describe-addresses --query 'Addresses[0].AllocationId' --output text)\"", [['release-address', 'A fixed address costs money, used or not']], QUIET),
      c('Delete the bucket', "aws s3 rb \"s3://$(aws s3api list-buckets --query 'Buckets[0].Name' --output text)\" --force", [['rb --force', 'With all files in it']], 'remove_bucket: chaicart-asha-test'),
      c('Look again', './leftovers.sh', [['0', 'The exit code is now 0']], 'Nothing is left in this region.'),
      c('Look in the second region too', 'AWS_REGION=ap-southeast-1 ./leftovers.sh', [['AWS_REGION=', 'Only for this one command. Forgotten regions are the classic mistake']], 'Nothing is left in this region.')
    ],
    errors: [
      ['The bill has costs, but the list is empty', 'They are in another region, or in a service that the script does not know.', 'Open **Billing**, then **Bills**. It shows region and service.'],
      ['"DependencyViolation"', 'Another thing still needs this one.', 'Delete from the outside to the inside: group, load balancer, servers, database, network.'],
      ['The price in the calculator is much higher than expected', 'Often a NAT gateway, Multi-AZ, or a bigger default size.', 'Open each line, and read the settings.'],
      ['Costs still come one day after the clean-up', 'The bill is some hours late.', 'Look again after two days. Then the line per day must be zero.'],
      ['"We use three clouds so that we are safe"', 'Three times the knowledge, and often three times the mistakes.', 'One provider, two zones, tested backups. That is enough for a small shop.']
    ],
    task: { intro: 'Finish the cloud plan of the shop. It is also the start of your project.', steps: ['Draw the architecture on one page: zones, subnets, arrows with ports.', 'Answer each of the six questions with one sentence. Also write what is still weak.', 'Change `costs.py` to your plan. What is the most expensive part? How could you make it cheaper?', 'Calculate the same in the AWS Pricing Calculator. How big is the difference, and why?', 'Make a table with the names of your parts at Azure and Google Cloud.', 'Run `leftovers.sh` for each region that you used. The result must be empty.', '**If you opened a real account:** look at the bill two days later. Close the account if you do not need it any more.'], files: [['costs.py', F.S7_COSTS], ['leftovers.sh', F.S7_LEFT]], check: ['My drawing shows zones, subnets and ports', 'I know the price of one month', 'Nothing is left in any region'] },
    fix: { scene: 'Ravi deleted "everything". The next bill shows 32.85 dollars. He looks for the reason.', code: 'Billing, Bills, Asia Pacific (Singapore)\n  Amazon Elastic Compute Cloud\n    NatGateway-Hours      730 hours      $32.85\n\n$ aws configure get region\nap-south-1\n$ aws ec2 describe-nat-gateways --query \'NatGateways[].NatGatewayId\'\n[]', ask: 'Why does his command find nothing? Write the option that he must add.', accept: [/^(aws\s+ec2\s+describe-nat-gateways\s+(.*\s)?)?--region[ =]["']?ap-southeast-1["']?(\s.*)?$/, /^(export\s+)?AWS_REGION=ap-southeast-1(\s.*)?$/], hint: 'Read the first line of the bill, and then his region.', answer: '--region ap-southeast-1', why: 'Each command looks into one region only. The gateway is in Singapore, and he looked in Mumbai.' },
    quiz: [
      q('Which part of a VPC is in one zone in AWS?', ['The subnet', 'The route table', 'The VPC', 'The internet gateway'], 'So for two zones you need two subnets.'),
      q('What is Google Cloud Storage most like?', ['S3', 'EC2', 'RDS', 'IAM'], 'It keeps files in buckets.'),
      q('What is the best first step to save money?', ['Delete what nobody uses', 'Use three clouds', 'Take bigger servers', 'Look at the bill once a year'], 'Unused things are the easiest money.'),
      q('Which work fits Spot servers?', ['Tests that can start again', 'The only database', 'The only shop server', 'The payment page'], 'AWS can take them back after a short warning.')
    ],
    interview: [['Describe an architecture that survives the loss of one zone.', 'A load balancer in two public subnets, an Auto Scaling group over two zones, a Multi-AZ database in private subnets, and files in S3. Backups go to a second region.'], ['Compare AWS, Azure and Google Cloud.', 'They have the same basic parts with other names. Details differ, for example a Google VPC is global, and Azure works with resource groups. I would choose by the knowledge of the team, the needed services, the region and the price.'], ['How would you search for unnecessary costs?', 'Sort the bill by service and region, look for things without a tag or without use, such as old disks, snapshots, addresses, NAT gateways and load balancers. Then right-size, and set budgets.']],
    docs: [aws('wellarchitected/latest/framework/framework.html', 'The Well-Architected Framework'), doc('AWS Pricing Calculator', 'https://calculator.aws/', 'Amazon Web Services'), doc('Azure for AWS professionals', 'https://learn.microsoft.com/en-us/azure/architecture/aws-professional/', 'Microsoft'), doc('Compare AWS and Azure services to Google Cloud', 'https://docs.cloud.google.com/docs/get-started/aws-azure-gcp-service-comparison', 'Google'), aws('awsaccountbilling/latest/aboutv2/checklistforunwantedcharges.html', 'How to avoid unexpected charges')],
    videos: [vid('hI8PVJBpHTY', 'AWS vs Azure vs Google Cloud: The Ultimate Comparison 2026', 'CodeLucky', 'en'), vid('ECnqartfjIM', 'AWS vs Azure vs GCP | Which one should you learn?', 'Tech With Lucy', 'en'), vid('RYewlr71NJg', 'AWS DevOps vs Azure DevOps vs GCP // Best for DevOps Engineer? (Hindi)', 'TrainWithShubham', 'hi'), inOne],
    cards: [['S3 at Azure and Google?', 'Azure Blob Storage, and Google Cloud Storage.'], ['Name the usual forgotten things that cost money.', 'NAT gateways, load balancers, disks, snapshots, fixed addresses.'], ['Where do you look when the clean-up list is empty, but the bill is not?', 'In the other regions, and on the page Bills.'], ['What is a Spot server?', 'A cheap server that AWS can take back after a short warning.']]
  }
  );
})();
