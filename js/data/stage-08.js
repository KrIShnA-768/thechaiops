/* Stage 8: Infrastructure as Code.
   In every quiz question and every "pick" challenge, the FIRST option is the correct one. The app shuffles them.
   Text supports `code` and **bold** only.
   Terraform works against Moto, the pretend AWS of Stage 7. Ansible works on the practice server itself.
   DQ.labs (in sim-08.js) prepares the simulator for each lesson. tests.html runs the commands and compares the output. */
(function () {
  const c = (goal, cmd, parts, out, more) => Object.assign({ os: 'all', goal, cmd, parts, out }, more);
  const q = (question, o, w) => ({ q: question, o, w });
  const L = note => ({ sample: true, check: true, note }); // ids and times differ, the rest is tested
  const doc = (title, url, by) => ({ title, url, by });
  const vid = (id, title, teacher, lang) => ({ id, title, teacher, lang });
  const F = {
    S8_MAIN: `terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "6.0.0"
    }
  }
}

provider "aws" {
  region              = "ap-south-1"
  s3_use_path_style   = true
  allowed_account_ids = ["123456789012"] # the pretend account

  default_tags {
    tags = {
      project    = "chaicart"
      managed-by = "terraform"
    }
  }
}

resource "aws_s3_bucket" "images" {
  bucket = "chaicart-asha-images"
}

resource "aws_s3_bucket_versioning" "images" {
  bucket = aws_s3_bucket.images.id

  versioning_configuration {
    status = "Enabled"
  }
}
`,
    S8_LOCK: `
resource "aws_s3_bucket_public_access_block" "images" {
  bucket                  = aws_s3_bucket.images.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
`,
    S8_PROVIDER: `terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "6.0.0"
    }
  }
}

provider "aws" {
  region              = "ap-south-1"
  s3_use_path_style   = true
  allowed_account_ids = ["123456789012"] # the pretend account

  default_tags {
    tags = {
      project    = "chaicart"
      managed-by = "terraform"
    }
  }
}
`,
    S8_VARS: `variable "name" {
  type        = string
  description = "The first part of all names"
  default     = "shop"
}

variable "cidr" {
  type        = string
  description = "The address range of the network"
  default     = "10.0.0.0/16"

  validation {
    condition     = can(cidrhost(var.cidr, 0))
    error_message = "Write a range such as 10.0.0.0/16."
  }
}

variable "subnets" {
  description = "One entry for each subnet"

  type = map(object({
    number = number
    zone   = string
    public = bool
  }))

  default = {
    public-a  = { number = 1, zone = "a", public = true }
    public-b  = { number = 2, zone = "b", public = true }
    private-a = { number = 11, zone = "a", public = false }
    private-b = { number = 12, zone = "b", public = false }
  }
}
`,
    S8_NET: `data "aws_region" "here" {}

resource "aws_vpc" "shop" {
  cidr_block           = var.cidr
  enable_dns_hostnames = true

  tags = {
    Name = var.name
  }
}

resource "aws_subnet" "shop" {
  for_each = var.subnets

  vpc_id                  = aws_vpc.shop.id
  cidr_block              = cidrsubnet(var.cidr, 8, each.value.number)
  availability_zone       = "\${data.aws_region.here.region}\${each.value.zone}"
  map_public_ip_on_launch = each.value.public

  tags = {
    Name = "\${var.name}-\${each.key}"
  }
}

# The way to the internet, for the public subnets only
resource "aws_internet_gateway" "shop" {
  vpc_id = aws_vpc.shop.id
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.shop.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.shop.id
  }
}

resource "aws_route_table_association" "public" {
  for_each = { for key, subnet in var.subnets : key => subnet if subnet.public }

  subnet_id      = aws_subnet.shop[each.key].id
  route_table_id = aws_route_table.public.id
}
`,
    S8_FIRE: `# Three firewalls: the world -> web -> app -> db
locals {
  doors = {
    web = { port = 80, from = null }
    app = { port = 8000, from = "web" }
    db  = { port = 5432, from = "app" }
  }
}

resource "aws_security_group" "shop" {
  for_each = local.doors

  name        = "\${var.name}-\${each.key}"
  description = "ChaiCart \${each.key}"
  vpc_id      = aws_vpc.shop.id
}

resource "aws_vpc_security_group_ingress_rule" "shop" {
  for_each = local.doors

  security_group_id = aws_security_group.shop[each.key].id
  ip_protocol       = "tcp"
  from_port         = each.value.port
  to_port           = each.value.port

  cidr_ipv4                    = each.value.from == null ? "0.0.0.0/0" : null
  referenced_security_group_id = each.value.from == null ? null : aws_security_group.shop[each.value.from].id
}

resource "aws_vpc_security_group_egress_rule" "shop" {
  for_each = local.doors

  security_group_id = aws_security_group.shop[each.key].id
  ip_protocol       = "-1"
  cidr_ipv4         = "0.0.0.0/0"
}
`,
    S8_OUT: `output "vpc_id" {
  description = "The id of the network"
  value       = aws_vpc.shop.id
}

output "subnet_ids" {
  description = "The name and the id of each subnet"
  value       = { for key, subnet in aws_subnet.shop : key => subnet.id }
}

output "ranges" {
  value = { for key, subnet in aws_subnet.shop : key => subnet.cidr_block }
}
`,
    S8_SECRET: `resource "random_password" "db" {
  length  = 20
  special = false
}

output "db_password" {
  value     = random_password.db.result
  sensitive = true
}
`,
    S8_BACKEND: `terraform {
  backend "s3" {
    bucket         = "chaicart-asha-state"
    key            = "images/terraform.tfstate"
    region         = "ap-south-1"
    use_lockfile   = true
    use_path_style = true
  }
}
`,
    S8_IGNORE: `.terraform/
*.tfstate
*.tfstate.*
tfplan
`,
    S8_IMPORT: `import {
  to = aws_s3_bucket.menu
  id = "chaicart-asha-menu"
}

resource "aws_s3_bucket" "menu" {
  bucket = "chaicart-asha-menu"
}
`,
    S8_RAVI: `{
  "ID": "5f0d3c1e-8a52-4c07-9b1f-2f6d1f0c7a11",
  "Operation": "OperationTypeApply",
  "Info": "",
  "Who": "ravi@laptop",
  "Version": "1.17.3",
  "Created": "2026-12-27T08:10:00Z",
  "Path": "chaicart-asha-state/images/terraform.tfstate"
}
`,
    S8_MODVER: `terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = ">= 6.0"
    }
  }
}
`,
    S8_DEV: `
module "network" {
  source = "../modules/network"

  name = "dev"
  cidr = "10.1.0.0/16"
}

output "vpc_id" {
  value = module.network.vpc_id
}
`,
    S8_PROD: `
module "network" {
  source = "../modules/network"

  name = "prod"
  cidr = "10.2.0.0/16"
}

output "vpc_id" {
  value = module.network.vpc_id
}
`,
    S8_TEST: `# A pretend AWS inside the test: no account, no container, no cost
mock_provider "aws" {
  mock_data "aws_region" {
    defaults = {
      region = "ap-south-1"
    }
  }
}

run "ranges_follow_the_network" {
  command = plan

  variables {
    cidr = "10.9.0.0/16"
  }

  assert {
    condition     = aws_subnet.shop["private-a"].cidr_block == "10.9.11.0/24"
    error_message = "The subnet private-a must have the range 10.9.11.0/24."
  }
}

run "database_is_closed_to_the_world" {
  command = plan

  assert {
    condition     = aws_vpc_security_group_ingress_rule.shop["db"].cidr_ipv4 == null
    error_message = "The database must not be open to an address range."
  }

  assert {
    condition     = aws_vpc_security_group_ingress_rule.shop["db"].from_port == 5432
    error_message = "The database listens on port 5432."
  }
}

run "wrong_range_is_refused" {
  command = plan

  variables {
    cidr = "ten dot zero"
  }

  expect_failures = [var.cidr]
}
`,
    S8_FLOW: `name: terraform
on:
  pull_request:
    paths: ["platform/**"]

permissions:
  contents: read

jobs:
  check:
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    defaults:
      run:
        working-directory: platform/modules/network
    steps:
      - uses: actions/checkout@v7
      - uses: hashicorp/setup-terraform@v4
        with:
          terraform_version: 1.17.3
      - run: terraform fmt -check -recursive ../..
      - run: terraform init -backend=false
      - run: terraform validate
      - run: terraform test
`,
    S8_INI: `[shop]
shop-1 ansible_connection=local

[shop:vars]
port=8080
`,
    S8_CFG: `[defaults]
inventory = inventory.ini
interpreter_python = auto_silent
`,
    S8_BOOK: `- name: Set up the web server of the shop
  hosts: shop
  become: true

  vars:
    packages:
      - nginx
      - jq

  tasks:
    - name: Install the programs
      ansible.builtin.apt:
        name: "{{ packages }}"
        state: present
        update_cache: true
        cache_valid_time: 3600

    - name: Make the folder for the pages
      ansible.builtin.file:
        path: /srv/shop
        state: directory
        owner: www-data
        group: www-data
        mode: "0755"

    - name: Write the first page
      ansible.builtin.copy:
        content: "<h1>ChaiCart on {{ inventory_hostname }}</h1>\\n"
        dest: /srv/shop/index.html
        mode: "0644"

    - name: Start the web server, now and after each restart
      ansible.builtin.service:
        name: nginx
        state: started
        enabled: true
`,
    S8_SITE: `# {{ ansible_managed }}
server {
    listen {{ web_port }};
    server_name _;
    root {{ web_root }};

    location = /health {
        return 200 "ok from {{ inventory_hostname }}\\n";
    }
}
`,
    S8_DEFAULTS: `web_port: 8080
web_root: /srv/shop
web_title: ChaiCart
`,
    S8_TASKS: `- name: Install nginx
  ansible.builtin.apt:
    name: nginx
    state: present
    update_cache: true
    cache_valid_time: 3600

- name: Make the folder for the pages
  ansible.builtin.file:
    path: "{{ web_root }}"
    state: directory
    mode: "0755"

- name: Write the page
  ansible.builtin.copy:
    content: "<h1>{{ web_title }}</h1>\\n"
    dest: "{{ web_root }}/index.html"
    mode: "0644"

- name: Write the settings of the site
  ansible.builtin.template:
    src: shop.conf.j2
    dest: /etc/nginx/conf.d/shop.conf
    mode: "0644"
  notify: Reload nginx

- name: Start nginx, now and after each restart
  ansible.builtin.service:
    name: nginx
    state: started
    enabled: true
`,
    S8_HANDLERS: `- name: Reload nginx
  ansible.builtin.service:
    name: nginx
    state: reloaded
`,
    S8_PLAY2: `- name: Set up the web servers
  hosts: shop
  become: true
  roles:
    - web

  tasks:
    - name: Give the shop its database password
      ansible.builtin.copy:
        content: "DB_PASSWORD={{ vault_db_password }}\\n"
        dest: /etc/chaicart.env
        owner: root
        mode: "0600"
      no_log: true

    - name: Bring new settings into use now
      ansible.builtin.meta: flush_handlers

    - name: Ask the shop if it is healthy
      ansible.builtin.uri:
        url: "http://127.0.0.1:{{ web_port }}/health"
        status_code: 200
`,
    S8_VAULT: `vault_db_password: practice-only-123
`,
    S8_MOVED: `moved {
  from = aws_s3_bucket.images
  to   = aws_s3_bucket.pictures
}

moved {
  from = aws_s3_bucket_versioning.images
  to   = aws_s3_bucket_versioning.pictures
}

moved {
  from = aws_s3_bucket_public_access_block.images
  to   = aws_s3_bucket_public_access_block.pictures
}
`
  };

  Object.assign(DQ.stageFiles, F);
  const make = (name, text) => 'cat > ' + name + " <<'EOF'\n" + text + 'EOF', more = (name, text) => 'cat >> ' + name + " <<'EOF'\n" + text + 'EOF';
  const START = 'Work on your practice server. Start with `./cloud.sh` and `export AWS_PROFILE=local` from Stage 7. Then everything goes to the pretend AWS on your computer, and costs nothing. ';
  const ALL = 'terraform plan | grep -E \'^  #|^Plan\'';
  const NOTFREE = ['We tested the lessons in the simulator of this app. With your own Moto container, small details of the output can differ.'];

  DQ.lessons.push(
  {
    id: '8-1', stage: 8, minutes: 55, title: 'Terraform: write down what you want',
    goal: 'Describe a bucket in a file, and let Terraform create, change and delete it.',
    why: ['The server that shows the pictures of ChaiCart is broken. Who made it? Ravi, one year ago, by clicking. Which settings? **Nobody remembers.** The team needs three days to build it again.', 'With **Infrastructure as Code** the settings are in a file in Git. The file says what exists, and who changed it, and why. Building it again is one command.'],
    terms: [['Infrastructure', 'Everything on which your program runs: networks, servers, storage, databases.'], ['Infrastructure as Code (IaC)', 'You describe the infrastructure in text files, and a program builds it.'], ['Terraform', 'A program that reads such files and makes the cloud look like them.'], ['HCL', 'The language of these files. The name means HashiCorp Configuration Language.'], ['Provider', 'A plugin that knows one service, such as AWS.'], ['Resource', 'One thing that Terraform makes, such as a bucket.'], ['Plan', 'A list of what Terraform would change. It changes nothing.'], ['Apply', 'Carry out the plan.'], ['State', 'The notebook of Terraform: which real thing belongs to which part of your file.']],
    explain: [
      ['Say what, not how', ['In Stage 7 you wrote scripts: "make a bucket, then switch on versions". Run such a script twice, and it fails, because the bucket already exists.', 'In Terraform you write the **goal**: "there is a bucket with versions". Terraform looks at what exists, and does only what is missing.', 'The first way is called **imperative**, the second **declarative**.']],
      ['Four commands, always the same', ['`terraform init` downloads the providers. Once for each folder.', '`terraform plan` shows what would change. **Read it every time.**', '`terraform apply` shows the plan again, asks, and does it.', '`terraform destroy` deletes everything that this folder made.']],
      ['How to read a plan', ['`+` create, `~` change in place, `-` destroy.', '`-/+` means **destroy and create again**. For a database this means: the data is gone. Stop and think when you see it.', '`(known after apply)` means that AWS gives this value later, for example an id.', 'The last line counts: `Plan: 2 to add, 0 to change, 0 to destroy.`']],
      ['How a block is built', ['`resource "aws_s3_bucket" "images"` has two names. The first is the **type**. The second is **your name** for it, only used inside your files.', '`bucket = aws_s3_bucket.images.id` takes a value from another block. So Terraform also knows the order: first the bucket, then its settings.']],
      ['Terraform or OpenTofu?', ['Since 2023 Terraform has the licence **BUSL**. You may read the code and use it for free, also at work. But you may not build a competing product with it.', 'So a group of companies made **OpenTofu**, a free open source twin. The command is `tofu` in place of `terraform`. The files in these lessons are written for both.']],
      ['**What it costs: read this first**', ['Terraform and OpenTofu are free programs. **The things that they make in a real cloud can cost money.** One `apply` can create a hundred things in a minute.', 'The free local way: this stage uses the pretend AWS **Moto** from Stage 7. You need no account.', 'Two safety belts are in our file: the profile `local`, and `allowed_account_ids`. With it Terraform refuses to work in any other account.', 'In a real account, always finish practice with `terraform destroy`.'].concat(NOTFREE)]
    ],
    analogy: 'A script is like **telling a cook each movement**. Terraform is like **ordering from the menu**. You say "one tea, no sugar". The kitchen looks at what is already on your table, and brings only what is missing.',
    diagram: { title: 'From your file to the cloud', type: 'flow', items: [['main.tf', 'What you want'], ['plan', 'What is different?'], ['apply', 'Make the change'], ['Cloud', 'The real bucket'], ['State', 'Remember the ids']] },
    commandIntro: START + 'In a real account, a small bucket like this costs nearly nothing, but nearly nothing is not nothing.',
    commands: [
      c('Add the key of HashiCorp', 'wget -qO - https://apt.releases.hashicorp.com/gpg | sudo gpg --dearmor -o /usr/share/keyrings/hashicorp-archive-keyring.gpg', [['wget -qO -', 'Download, and print to the pipe'], ['gpg --dearmor', 'Changes the text key into the form that `apt` reads'], ['/usr/share/keyrings/', 'With this key `apt` checks that the packages are genuine']], '(no message means it worked)'),
      c('Add their list of packages', 'echo "deb [signed-by=/usr/share/keyrings/hashicorp-archive-keyring.gpg] https://apt.releases.hashicorp.com $(lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/hashicorp.list', [['signed-by', 'Only this key counts for this list'], ['$(lsb_release -cs)', 'The name of your Ubuntu, for example `noble`'], ['tee', 'Writes the line to the file, with the rights of `sudo`']], 'deb [signed-by=/usr/share/keyrings/hashicorp-archive-keyring.gpg] https://apt.releases.hashicorp.com noble main'),
      c('Install Terraform', 'sudo apt update && sudo apt install -y terraform', [['apt update', 'Reads the new list'], ['terraform', 'One single program']], '...\nThe following NEW packages will be installed:\n  terraform\nUnpacking terraform (1.17.3-1) ...\nSetting up terraform (1.17.3-1) ...', { sample: true, note: 'Your output is longer. For Windows and Mac, see the installation page below.' }),
      c('Look at the version', 'terraform version', [['version', 'You need 1.10 or newer for this stage']], 'Terraform v1.17.3\non linux_amd64', { sample: true, note: 'Your numbers can be newer.' }),
      c('Make a folder for this part of the shop', 'mkdir -p infra && cd infra', [['One folder', 'Terraform reads all `.tf` files in it as one plan']], '(no message means it worked)', { note: 'Do this in `~/shop`, your repository.' }),
      c('Write what you want', make('main.tf', F.S8_MAIN), [['required_providers', 'Which plugins, and which versions. `6.0.0` means exactly this one, because newer ones do not work with our pretend cloud. In a real project you often see `~> 6.0`: 6.x, but not 7'], ['provider "aws"', 'The settings of the plugin'], ['allowed_account_ids', '**Safety belt.** The number of the pretend account'], ['s3_use_path_style', 'Needed for a pretend AWS without its own bucket addresses'], ['default_tags', 'These labels go on everything'], ['resource', 'Two resources: the bucket, and its versioning']], '(no message means it worked)', { note: 'Bucket names are unique in the world. In a real account write your own name for `asha`.' }),
      c('Download the plugin', 'terraform init', [['init', 'Makes the folder `.terraform` and the file `.terraform.lock.hcl`'], ['.terraform.lock.hcl', 'The exact versions. **This file goes into Git**, the folder does not']], 'Initializing the backend...\nInitializing provider plugins...\n- Finding hashicorp/aws versions matching "6.0.0"...\n- Installing hashicorp/aws v6.0.0...\n- Installed hashicorp/aws v6.0.0 (signed by HashiCorp)\nTerraform has created a lock file .terraform.lock.hcl to record the provider\nselections it made above. Include this file in your version control repository\nso that Terraform can guarantee to make the same selections by default when\nyou run "terraform init" in the future.\n\nTerraform has been successfully initialized!\n\nYou may now begin working with Terraform. Try running "terraform plan" to see\nany changes that are required for your infrastructure. All Terraform commands\nshould now work.\n\nIf you ever set or change modules or backend configuration for Terraform,\nrerun this command to reinitialize your working directory. If you forget, other\ncommands will detect it and remind you to do so if necessary.', { sample: true, check: true, note: 'The download has some hundred megabytes.' }),
      c('Tidy up the file, and check it', 'terraform fmt && terraform validate', [['fmt', 'Puts the lines in order. It prints the names of files that it changed'], ['validate', 'Finds wrong names and missing values, without the cloud']], 'Success! The configuration is valid.'),
      c('What would happen?', 'terraform plan', [['plan', 'Changes nothing. You can run it as often as you like']], 'Terraform used the selected providers to generate the following execution plan. Resource actions are indicated with the following symbols:\n  + create\n\nTerraform will perform the following actions:\n\n  # aws_s3_bucket.images will be created\n  + resource "aws_s3_bucket" "images" {\n      + arn                         = (known after apply)\n      + bucket                      = "chaicart-asha-images"\n      + bucket_domain_name          = (known after apply)\n      + bucket_regional_domain_name = (known after apply)\n      + force_destroy               = false\n      + hosted_zone_id              = (known after apply)\n      + id                          = (known after apply)\n      + region                      = (known after apply)\n      + tags_all                    = {\n          + "managed-by" = "terraform"\n          + "project"    = "chaicart"\n        }\n    }\n\n  # aws_s3_bucket_versioning.images will be created\n  + resource "aws_s3_bucket_versioning" "images" {\n      + bucket = (known after apply)\n      + id     = (known after apply)\n\n      + versioning_configuration {\n          + mfa_delete = (known after apply)\n          + status     = "Enabled"\n        }\n    }\n\nPlan: 2 to add, 0 to change, 0 to destroy.\n\n─────────────────────────────────────────────────────────────────────────────\n\nNote: You didn\'t use the -out option to save this plan, so Terraform can\'t guarantee to take exactly these actions if you run "terraform apply" now.', { note: 'Newer providers show a few more lines. The last line is the important one.' }),
      c('Do it', 'terraform apply', [['apply', 'Shows the plan again, and waits'], ['yes', 'Only the full word `yes` starts it']], '...\nPlan: 2 to add, 0 to change, 0 to destroy.\n\nDo you want to perform these actions?\n  Terraform will perform the actions described above.\n  Only \'yes\' will be accepted to approve.\n\n  Enter a value: \n\naws_s3_bucket.images: Creating...\naws_s3_bucket.images: Creation complete after 0s [id=chaicart-asha-images]\naws_s3_bucket_versioning.images: Creating...\naws_s3_bucket_versioning.images: Creation complete after 0s [id=chaicart-asha-images]\n\nApply complete! Resources: 2 added, 0 changed, 0 destroyed.', { sample: true, note: 'Shortened. In the simulator, the answer `yes` is given for you.' }),
      c('Ask AWS if it is true', 'aws s3api get-bucket-versioning --bucket chaicart-asha-images', [['get-bucket-versioning', 'The normal AWS command. The bucket is a normal bucket']], '{\n    "Status": "Enabled"\n}'),
      c('Plan again', 'terraform plan', [['No changes', 'The cloud looks like the file. This is what you want to see']], 'aws_s3_bucket.images: Refreshing state... [id=chaicart-asha-images]\naws_s3_bucket_versioning.images: Refreshing state... [id=chaicart-asha-images]\n\nNo changes. Your infrastructure matches the configuration.\n\nTerraform has compared your real infrastructure against your configuration and found no differences, so no changes are needed.'),
      c('Add one more wish', more('main.tf', F.S8_LOCK), [['cat >>', 'Adds to the end of the file'], ['public_access_block', 'Nobody can open this bucket to the world by mistake']], '(no message means it worked)'),
      c('Only the short form of the plan', ALL, [['grep -E', 'Shows only the headings and the count'], ['1 to add', 'The two old resources stay as they are']], '  # aws_s3_bucket_public_access_block.images will be created\nPlan: 1 to add, 0 to change, 0 to destroy.'),
      c('Carry it out without the question', 'terraform apply -auto-approve', [['-auto-approve', 'Does not ask. Good for practice and pipelines. **By hand in production: never**']], '...\naws_s3_bucket_public_access_block.images: Creation complete after 0s [id=chaicart-asha-images]\n\nApply complete! Resources: 1 added, 0 changed, 0 destroyed.', { sample: true, note: 'Shortened.' }),
      c('Delete all of it', 'terraform destroy -auto-approve', [['destroy', 'Only things in the state of this folder. Other buckets stay']], '...\naws_s3_bucket_public_access_block.images: Destroying... [id=chaicart-asha-images]\naws_s3_bucket_public_access_block.images: Destruction complete after 0s\naws_s3_bucket_versioning.images: Destroying... [id=chaicart-asha-images]\naws_s3_bucket_versioning.images: Destruction complete after 0s\naws_s3_bucket.images: Destroying... [id=chaicart-asha-images]\naws_s3_bucket.images: Destruction complete after 0s\n\nDestroy complete! Resources: 3 destroyed.', { sample: true, note: 'Shortened.' })
    ],
    errors: [
      ['"Inconsistent dependency lock file" or "no version is selected"', 'You did not run `init`, or you added a provider.', 'Run `terraform init`.'],
      ['"No valid credential sources found"', 'No profile is chosen in this terminal.', '`export AWS_PROFILE=local`.'],
      ['"lookup 123456789012.127.0.0.1: no such host"', 'The plugin for AWS is too new for the pretend cloud. It asks an address that does not exist on your computer.', 'Write `version = "6.0.0"` in `main.tf`, then run `terraform init -upgrade`.'],
      ['"AWS account ID not allowed"', 'The safety belt works: you are in another account.', 'Stop. Check `echo $AWS_PROFILE` and `aws sts get-caller-identity`.'],
      ['"BucketAlreadyExists"', 'Somebody in the world has this name.', 'Choose another name.'],
      ['"An argument named ... is not expected here"', 'A typing mistake, or the argument belongs to another resource.', 'Read the page of the resource in the documentation of the provider.'],
      ['The plan shows `-/+` or "must be replaced"', 'This property cannot be changed in place.', 'Read which line has "forces replacement". Think about the data before you say yes.']
    ],
    task: { intro: 'Give the shop its first bucket as code.', steps: ['Save `main.tf` below in the folder `infra`. Change the name of the bucket.', 'Run `init`, `fmt`, `validate`, `plan`, `apply`. Before `apply`, say in one sentence what will happen.', 'Add the label `owner` with your name to `default_tags`. Read the plan. Is it `~` or `-/+`?', 'Now change the **name of the bucket** in the file, and only plan. What does the sign say? Change it back.', 'Run `terraform destroy`, and then `terraform apply` again. How long did it take to get everything back?', 'Put `main.tf` and `.terraform.lock.hcl` into Git.'], files: [['main.tf', F.S8_MAIN + F.S8_LOCK]], check: ['I read the plan before each apply', 'I can explain `+`, `~`, `-` and `-/+`', 'A second plan says "No changes"'] },
    fix: { scene: 'Meena wants a longer name for the bucket. It holds 40,000 pictures. She runs a plan.', code: '$ terraform plan\n  # aws_s3_bucket.images must be replaced\n-/+ resource "aws_s3_bucket" "images" {\n      ~ bucket = "chaicart-images" -> "chaicart-shop-images" # forces replacement\n      ~ id     = "chaicart-images" -> (known after apply)\n    }\n\nPlan: 1 to add, 0 to change, 1 to destroy.', ask: 'What should Meena do?', pick: ['Not apply. First make a second bucket and copy the pictures', 'Apply, because Terraform copies the pictures', 'Apply with `-auto-approve`, so that it is faster', 'Delete the state file, and apply'], hint: 'Read the last line. What happens to the old bucket?', answer: 'Stop, and move the data first', why: 'A bucket cannot be renamed. `-/+` means delete and make new. Terraform moves no data. The safe way: add a new bucket, copy, switch the shop over, and remove the old one last.' },
    quiz: [
      q('What does `terraform plan` change in the cloud?', ['Nothing', 'Only small things', 'Everything in the file', 'Only tags'], 'It compares and shows. Only `apply` changes things.'),
      q('What does `-/+` in a plan mean?', ['Destroy, and create again', 'Change in place', 'Add a second one', 'No change'], 'Data inside the old thing is lost.'),
      q('You run `apply` twice without a change in the file. What happens the second time?', ['Nothing, all is as described', 'A second bucket appears', 'An error, because the bucket exists', 'The bucket is deleted'], 'Terraform goes to a goal. The goal is already reached.'),
      q('Which file belongs in Git?', ['`.terraform.lock.hcl`', '`.terraform/`', '`terraform.tfstate`', '`tfplan`'], 'The lock file makes sure that all people use the same versions.')
    ],
    interview: [['What is Infrastructure as Code, and why use it?', 'The infrastructure is described in text files and built by a tool. So it can be reviewed, repeated and restored, and Git shows who changed what. In my learning project I could delete everything and build it again with one command.'], ['What is the difference between declarative and imperative?', 'Imperative describes the steps. Declarative describes the goal, and the tool finds the steps. Terraform is declarative.'], ['What are the main steps in the work with Terraform?', '`init`, `plan`, review of the plan, `apply`. In a team the plan is part of the pull request.']],
    docs: [doc('What is Terraform?', 'https://developer.hashicorp.com/terraform/intro', 'HashiCorp'), doc('Install Terraform', 'https://developer.hashicorp.com/terraform/install', 'HashiCorp'), doc('Get started on AWS', 'https://developer.hashicorp.com/terraform/tutorials/aws-get-started', 'HashiCorp'), doc('The command plan', 'https://developer.hashicorp.com/terraform/cli/commands/plan', 'HashiCorp'), doc('OpenTofu: introduction', 'https://opentofu.org/docs/intro/', 'OpenTofu')],
    videos: [vid('l5k1ai_GBDE', 'Terraform explained in 15 mins | Terraform Tutorial for Beginners', 'TechWorld with Nana', 'en'), vid('7xngnjfIlK4', 'Complete Terraform Course - From BEGINNER to PRO! (Learn Infrastructure as Code)', 'DevOps Directive', 'en'), vid('SLB_c_ayRMo', 'Terraform Course - Automate your AWS cloud infrastructure', 'freeCodeCamp.org', 'en'), vid('S9mohJI_R34', 'Terraform In One Shot | 3 Live DevOps Projects with Notes (Hindi)', 'TrainWithShubham', 'hi')],
    cards: [['Infrastructure as Code in one sentence?', 'You describe your infrastructure in files, and a tool builds it.'], ['plan or apply?', '`plan` only shows. `apply` changes the cloud.'], ['What does "forces replacement" mean?', 'The thing is deleted and made new. Its data is lost.'], ['What is OpenTofu?', 'The open source twin of Terraform. Its command is `tofu`.']]
  },
  {
    id: '8-2', stage: 8, minutes: 60, title: 'A whole network: variables, loops and outputs',
    goal: 'Describe a network with four subnets and three firewalls, without writing anything twice.',
    why: ['In Stage 7 your script for the network had more than 40 lines, and ran only once without mistakes. Now the shop needs the same network for tests, with other addresses.', 'With **variables** and **loops** the network is one description. New addresses are one changed line, and Terraform finds the right order alone.'],
    terms: [['Variable', 'A value that comes from outside, such as the address range. In the file: `var.cidr`.'], ['Output', 'A value that Terraform shows at the end, such as the id of the network.'], ['Local', 'A name for a value inside your files. In the file: `local.doors`.'], ['Data source', 'Reads something that already exists. It creates nothing.'], ['for_each', 'Makes one resource for each entry of a list with names.'], ['Map', 'A list in which each entry has a name, such as `web = 80`.'], ['Validation', 'A rule that a value must follow. Otherwise Terraform stops.'], ['Dependency', 'One thing needs another one first. A subnet needs its network.']],
    explain: [
      ['Files are only drawers', ['Terraform reads **all** `.tf` files in the folder together. The names are for people.', 'Many teams use: `main.tf` for the provider, `variables.tf`, `outputs.tf`, and one file for each topic.']],
      ['Where the value of a variable comes from', ['`default` in the file is used when nobody gives a value.', 'A file `terraform.tfvars` is read automatically. Other files need `-var-file=test.tfvars`.', '`-var cidr=10.5.0.0/16` on the command line is the strongest.', '`export TF_VAR_cidr=...` also works, and is good in pipelines.', 'No value and no `default`? Then Terraform asks.']],
      ['One block, four subnets', ['`for_each = var.subnets` repeats the block for each entry of the map.', '`each.key` is the name, such as `private-a`. `each.value.number` is one of its values.', 'The results have addresses with names: `aws_subnet.shop["private-a"]`.', 'There is also `count`, which gives numbers: 0, 1, 2. **Be careful:** delete the first one, and all others move up and are built again. With names this does not happen.']],
      ['Terraform finds the order', ['The subnet says `vpc_id = aws_vpc.shop.id`. So the network comes first. This is a **dependency**.', 'Things without a dependency are made at the same time. `terraform graph` prints all connections.', 'Only when no value connects two things, you write `depends_on`. You need it rarely.']],
      ['Two surprises with firewalls', ['When Terraform makes a security group, it removes the rule "all may go out" that AWS adds. So we write this rule ourselves.', 'We use one resource for each rule. A rule that somebody adds **by hand** does not appear in the plan then. Terraform only looks at what it knows.']],
      ['**What it costs: read this first**', ['In AWS, a network, subnets, route tables, an internet gateway and security groups are free. **Not free:** NAT gateways, load balancers, servers, and every public IPv4 address.', 'Our files make none of these. And we use the free local way, Moto, so nothing can cost money.', 'Before you copy a file from the internet, search it for `aws_nat_gateway`, `aws_lb`, `aws_eip`, `aws_db_instance` and `aws_instance`.']]
    ],
    analogy: 'This is a **stencil for painting letters**. The shape is cut once. Colour and wall are the variables. You paint the name of the shop on four doors, and every letter looks the same.',
    diagram: { title: 'What needs what', type: 'layers', items: [['aws_vpc.shop', 'First: the network'], ['aws_subnet.shop[...]', 'Four subnets, at the same time'], ['aws_security_group.shop[...]', 'web, app and db'], ['Rules and routes', 'Last: they need the others']] },
    commandIntro: START + 'All parts of this network are free in a real account too.',
    commands: [
      c('Make the folder', 'mkdir -p network && cd network', [['network', 'Its own folder has its own state']], '(no message means it worked)'),
      c('The provider', make('main.tf', F.S8_PROVIDER), [['The same as in lesson 1', 'Only without the bucket']], '(no message means it worked)'),
      c('The variables', make('variables.tf', F.S8_VARS), [['type', 'What is allowed: `string`, `number`, `bool`, `list(...)`, `map(...)`'], ['validation', '`cidrhost` can only calculate with a real range. `can` makes true or false of it'], ['object({...})', 'Each subnet has a number, a zone, and public yes or no']], '(no message means it worked)'),
      c('Network, subnets, routes', make('network.tf', F.S8_NET), [['data "aws_region"', 'Reads the region of the provider'], ['cidrsubnet(range, 8, 11)', 'Cuts a piece out: 16 + 8 = `/24`, piece number 11'], ['${...}', 'Puts a value into a text'], ['{ for ... if subnet.public }', 'A new map, only with the public ones']], '(no message means it worked)'),
      c('Three firewalls', make('firewall.tf', F.S8_FIRE), [['locals', 'A small table: who opens which port, and for whom'], ['a ? b : c', 'If `a` is true then `b`, otherwise `c`'], ['null', 'Leave this argument out'], ['"-1"', 'All protocols']], '(no message means it worked)'),
      c('What we want to know at the end', make('outputs.tf', F.S8_OUT), [['output', 'People and other programs can read these values']], '(no message means it worked)'),
      c('Get ready, and check', 'terraform init >/dev/null && terraform fmt && terraform validate', [['>/dev/null', 'We know this long text already']], 'Success! The configuration is valid.'),
      c('Try a function', "echo 'cidrsubnet(var.cidr, 8, 11)' | terraform console", [['terraform console', 'Calculates one expression. Good for trying things out']], '"10.0.11.0/24"'),
      c('Which subnets are public?', "echo '[for name, s in var.subnets : name if s.public]' | terraform console", [['[for ... if ...]', 'A new list']], '[\n  "public-a",\n  "public-b",\n]'),
      c('Plan, and keep the plan', "terraform plan -out=tfplan | grep -E '^  #|^Plan'", [['-out=tfplan', 'Saves exactly this plan in a file'], ['18 to add', 'Our four files make 18 things']], '  # aws_internet_gateway.shop will be created\n  # aws_route_table.public will be created\n  # aws_route_table_association.public["public-a"] will be created\n  # aws_route_table_association.public["public-b"] will be created\n  # aws_security_group.shop["app"] will be created\n  # aws_security_group.shop["db"] will be created\n  # aws_security_group.shop["web"] will be created\n  # aws_subnet.shop["private-a"] will be created\n  # aws_subnet.shop["private-b"] will be created\n  # aws_subnet.shop["public-a"] will be created\n  # aws_subnet.shop["public-b"] will be created\n  # aws_vpc.shop will be created\n  # aws_vpc_security_group_egress_rule.shop["app"] will be created\n  # aws_vpc_security_group_egress_rule.shop["db"] will be created\n  # aws_vpc_security_group_egress_rule.shop["web"] will be created\n  # aws_vpc_security_group_ingress_rule.shop["app"] will be created\n  # aws_vpc_security_group_ingress_rule.shop["db"] will be created\n  # aws_vpc_security_group_ingress_rule.shop["web"] will be created\nPlan: 18 to add, 0 to change, 0 to destroy.'),
      c('Carry out exactly this plan', 'terraform apply tfplan', [['tfplan', 'Does not ask again. If the state changed since then, Terraform refuses. It does not notice a change that somebody made by hand']], '...\naws_route_table_association.public["public-b"]: Creating...\naws_route_table_association.public["public-b"]: Creation complete after 0s [id=rtbassoc-0a642010af9bf0099]\n\nApply complete! Resources: 18 added, 0 changed, 0 destroyed.\n\nOutputs:\n\nranges = {\n  "private-a" = "10.0.11.0/24"\n  "private-b" = "10.0.12.0/24"\n  "public-a"  = "10.0.1.0/24"\n  "public-b"  = "10.0.2.0/24"\n}\nsubnet_ids = {\n  "private-a" = "subnet-0ac5a70870cebd00f"\n  "private-b" = "subnet-0931a192094ff7edb"\n  "public-a"  = "subnet-03341bc71ed383448"\n  "public-b"  = "subnet-02086a39a7a63dbc9"\n}\nvpc_id = "vpc-092ef722c5607c486"', { sample: true, note: 'Shortened. Your ids are different.' }),
      c('Read one value for a script', 'terraform output -raw vpc_id', [['-raw', 'Only the value, without quotation marks'], ['-json', 'All values for programs, for example for `jq`']], 'vpc-092ef722c5607c486', L('Your id is different.')),
      c('A wrong value', 'terraform plan -var cidr=hello | tail -n 14', [['-var', 'Gives a value on the command line'], ['Invalid value', 'Our own rule stops it before anything happens']], '╷\n│ Error: Invalid value for variable\n│ \n│   on variables.tf line 7:\n│    7: variable "cidr" {\n│     ├────────────────\n│     │ var.cidr is "hello"\n│ \n│ Write a range such as 10.0.0.0/16.\n│ \n│ This was checked by the validation rule at variables.tf:12,3-13.\n╵', { sample: true, note: 'The error comes in red. With a pipe, you see it below the other text.' }),
      c('Another name for everything', "terraform plan -var name=test | grep -E 'must be|^Plan'", [['must be replaced', 'The name of a security group cannot change. So its rules are made new too']], '  # aws_security_group.shop["app"] must be replaced\n  # aws_security_group.shop["db"] must be replaced\n  # aws_security_group.shop["web"] must be replaced\n  # aws_vpc_security_group_egress_rule.shop["app"] must be replaced\n  # aws_vpc_security_group_egress_rule.shop["db"] must be replaced\n  # aws_vpc_security_group_egress_rule.shop["web"] must be replaced\n  # aws_vpc_security_group_ingress_rule.shop["app"] must be replaced\n  # aws_vpc_security_group_ingress_rule.shop["db"] must be replaced\n  # aws_vpc_security_group_ingress_rule.shop["web"] must be replaced\nPlan: 9 to add, 5 to change, 9 to destroy.'),
      c('The list of what exists', 'terraform state list', [['["private-a"]', 'The name from the map']], 'aws_internet_gateway.shop\naws_route_table.public\naws_route_table_association.public["public-a"]\naws_route_table_association.public["public-b"]\naws_security_group.shop["app"]\naws_security_group.shop["db"]\naws_security_group.shop["web"]\naws_subnet.shop["private-a"]\naws_subnet.shop["private-b"]\naws_subnet.shop["public-a"]\naws_subnet.shop["public-b"]\naws_vpc.shop\naws_vpc_security_group_egress_rule.shop["app"]\naws_vpc_security_group_egress_rule.shop["db"]\naws_vpc_security_group_egress_rule.shop["web"]\naws_vpc_security_group_ingress_rule.shop["app"]\naws_vpc_security_group_ingress_rule.shop["db"]\naws_vpc_security_group_ingress_rule.shop["web"]')
    ],
    errors: [
      ['"Reference to undeclared input variable"', 'You use `var.x`, but no block `variable "x"` exists.', 'Add the block, or correct the name.'],
      ['"The given for_each argument value is unsuitable"', 'It is a list. `for_each` needs a map or a set.', 'Write `toset([...])` around the list.'],
      ['"for_each map includes keys derived from resource attributes that cannot be determined until apply"', 'The names depend on an id that does not exist yet.', 'Use names that you write yourself as keys. Put the ids into the values.'],
      ['"No value for required variable"', 'No default, and nobody gave a value.', 'Use `-var`, or write `terraform.tfvars`.'],
      ['"Cycle: ..."', 'A needs B, and B needs A.', 'Take a part out. For firewalls: make the rules their own resources, as here.'],
      ['"Saved plan is stale"', 'Something changed after you saved the plan.', 'Plan again, and read it again.']
    ],
    task: { intro: 'Build the network, and then grow it without copying a block.', steps: ['Save the five files below in the folder `network`, and apply them.', 'Add the zone c: two lines in `variables.tf`, `public-c` with the number 3 and `private-c` with 13. How many things does the plan add? Why three?', 'Add a firewall `cache` with port 6379 that only `app` may reach. It is one line.', 'Write a file `test.tfvars` with `name = "test"` and `cidr = "10.5.0.0/16"`. Plan with `-var-file=test.tfvars`, but do **not** apply. Why would this destroy your first network? Lesson 4 has the answer.', 'Compare with `network.sh` from Stage 7. Write three differences in your notes.', 'Clean up with `terraform destroy`.'], files: [['main.tf', F.S8_PROVIDER], ['variables.tf', F.S8_VARS], ['network.tf', F.S8_NET], ['firewall.tf', F.S8_FIRE], ['outputs.tf', F.S8_OUT]], check: ['A new subnet is one line for me', 'I can say where the value of a variable comes from', 'The database is only open for `app`'] },
    fix: { scene: 'Ravi wants a bucket for each team. Terraform refuses.', code: 'variable "teams" {\n  type    = list(string)\n  default = ["menu", "orders", "delivery"]\n}\n\nresource "aws_s3_bucket" "team" {\n  for_each = var.teams\n  bucket   = "chaicart-${each.key}"\n}\n\n$ terraform plan\n│ Error: Invalid for_each argument\n│ The given "for_each" argument value is unsuitable: the "for_each" argument must\n│ be a map, or set of strings, and you have provided a value of type list of string.', ask: 'Write the corrected line that begins with `for_each`.', accept: [/^for_each\s*=\s*toset\(\s*var\.teams\s*\)$/], hint: 'One function makes a set out of a list.', answer: 'for_each = toset(var.teams)', why: 'In a set, each name appears once and has no number. So Terraform can use the names as addresses, such as `aws_s3_bucket.team["menu"]`.' },
    quiz: [
      q('Why is `for_each` with names often better than `count`?', ['Removing one entry does not move the others', 'It is faster', 'It costs less', '`count` is no longer allowed'], 'With numbers, all later entries get a new number, and may be built again.'),
      q('What does a `data` block do?', ['It reads something that exists', 'It creates a database', 'It deletes old data', 'It saves the state'], 'A data source only reads.'),
      q('How does Terraform know that the network comes before the subnet?', ['The subnet uses the id of the network', 'By the order of the lines', 'By the alphabet', 'You must number the blocks'], 'A used value is a dependency.'),
      q('Which value wins for the same variable?', ['`-var` on the command line', '`default` in the file', '`terraform.tfvars`', '`TF_VAR_...`'], 'The command line is the strongest.')
    ],
    interview: [['What is the difference between a variable, a local and an output?', 'A variable comes from outside. A local is a name for a calculated value inside. An output gives a value to people, scripts or other modules.'], ['When do you use count, and when for_each?', '`count` for "zero or one" or for truly equal things. `for_each` when each thing has its own name, because a removed entry does not disturb the others.'], ['How does Terraform decide the order of the work?', 'It builds a graph from the references between the blocks. Things without a connection are made in parallel. `depends_on` is only for hidden dependencies.']],
    docs: [doc('Variables', 'https://developer.hashicorp.com/terraform/language/values/variables', 'HashiCorp'), doc('The block variable, with validation', 'https://developer.hashicorp.com/terraform/language/block/variable', 'HashiCorp'), doc('for_each', 'https://developer.hashicorp.com/terraform/language/meta-arguments/for_each', 'HashiCorp'), doc('The function cidrsubnet', 'https://developer.hashicorp.com/terraform/language/functions/cidrsubnet', 'HashiCorp')],
    videos: [vid('V-2yC39BONc', '5/30 - Terraform Variables in AWS - Input vs Output vs Local Variables', 'Tech Tutorials with Piyush', 'en'), vid('B6l2UbCsH94', 'How to Use Terraform Variables & .tfvars Files | Practical Examples', 'Spacelift', 'en'), vid('-rkIwOR0Td8', 'EP-06 Terraform for_each meta argument| terraform अब हिंदिमे', 'Sushant Jadhav — Cloud & AI', 'hi'), vid('iE7-9fqsrTU', 'Terraform Output Variables in Hindi', 'S3CloudHub', 'hi')],
    cards: [['`each.key` and `each.value`?', 'The name and the content of the current entry in `for_each`.'], ['What does `terraform plan -out=tfplan` give you?', 'A saved plan. `apply tfplan` does exactly this, and nothing else.'], ['How do you try a function?', '`echo \'...\' | terraform console`'], ['variable, local, output?', 'From outside, inside, to the outside.']]
  },
  {
    id: '8-3', stage: 8, minutes: 60, title: 'State: the memory of Terraform',
    goal: 'Keep the state safe and shared, and repair the difference between file and reality.',
    why: ['Meena and Ravi both work with Terraform, each on their own laptop. Meena makes a bucket. Ravi runs `apply`, and his Terraform knows nothing about it. It wants to make the bucket a second time.', 'The memory of Terraform is the **state**. A team needs **one** state, in a safe place, with a lock for the door. And because passwords stand in it in plain text, it must not go to GitHub.'],
    terms: [['State', 'A JSON file that connects the names in your files with the real ids.'], ['Backend', 'The place where the state is kept, for example a bucket.'], ['Lock', 'A sign "somebody is working". Others must wait.'], ['Drift', 'Reality is no longer like the file, because somebody changed something by hand.'], ['Import', 'Take an existing thing into the state.'], ['Sensitive', 'A value that Terraform hides on the screen, **but not in the state**.']],
    explain: [
      ['What is in the state?', ['For each resource: the address in your file, the real id, and all values.', '**All values also means passwords, in plain text.** `sensitive = true` only hides them on the screen.', 'So: never put `terraform.tfstate` into Git, and let only few people read the bucket.']],
      ['One state for the team', ['The backend `s3` keeps the state in a bucket. Switch on **versions** for this bucket. Then you can get yesterday\'s state back.', '`use_lockfile = true` writes a small file with the ending `.tflock` during the work. A second person gets an error, and waits.', 'Old instructions use a DynamoDB table for the lock. This way is **deprecated**: it still works, but do not use it for new things.', 'The bucket for the state is made first, by hand or in another folder. Terraform cannot keep its memory in a thing that it does not have yet.']],
      ['When the lock stays', ['If a laptop dies in the middle, the lock stays. The error shows who, and since when.', '**Ask this person first.** Only when nobody works any more: `terraform force-unlock ID`.']],
      ['Drift: somebody clicked', ['`plan` first looks at reality. If a person changed something in the browser, the plan wants to change it **back**.', 'Then decide: `apply` puts it back, or you write the change into the file.', '`plan -detailed-exitcode` ends with 0 for no change, 1 for an error, and **2 for changes**. A pipeline can run it every night and report drift.']],
      ['Take in, rename, let go', ['`import { to = ... id = ... }` takes an existing thing into the state. It is not built again.', '`moved { from = ... to = ... }` says "this has a new name now". Without it Terraform would delete the thing and make it new.', '`terraform state rm` lets go: the thing lives on, but Terraform forgets it.', 'Never edit the state file by hand.']],
      ['**What it costs: read this first**', ['A state is only some kilobytes. In a real S3 bucket this costs nearly nothing, but it is not zero. Old versions are counted too.', 'The free local way is the pretend AWS, as here. **But it forgets everything when the container stops, also your state.** This is good for practice, and never for real things.', 'HCP Terraform, GitLab and others also store states. Look at their price pages before you choose one.']]
    ],
    analogy: 'The state is the **guest book of a hotel**. It says which guest has which room. Without it, the hotel is full of people, but nobody knows who they are. There is only one book, and only one person writes in it at a time.',
    diagram: { title: 'One state, two people', type: 'board', items: [['Meena', ['terraform apply', 'takes the lock', 'writes the state', 'gives the lock back']], ['Bucket', ['terraform.tfstate', 'terraform.tfstate.tflock', 'old versions']], ['Ravi', ['terraform plan', '"locked by meena"', 'waits, and tries again']]] },
    commandIntro: START + ' We go on in the folder `infra` of lesson 1. You deleted the bucket at the end of that lesson, and a new pretend cloud is empty. So first run `terraform apply` there once.',
    commands: [
      c('What does Terraform know?', 'terraform state list', [['state list', 'The addresses of all things in the state']], 'aws_s3_bucket.images\naws_s3_bucket_public_access_block.images\naws_s3_bucket_versioning.images'),
      c('Look at one of them', 'terraform state show aws_s3_bucket_versioning.images', [['state show', 'All values of one thing']], '# aws_s3_bucket_versioning.images:\nresource "aws_s3_bucket_versioning" "images" {\n    bucket = "chaicart-asha-images"\n    id     = "chaicart-asha-images"\n\n    versioning_configuration {\n        mfa_delete = ""\n        status     = "Enabled"\n    }\n}'),
      c('Let Terraform make a password', make('secret.tf', F.S8_SECRET), [['random_password', 'A provider that only makes random values'], ['sensitive = true', 'Do not show it on the screen']], '(no message means it worked)'),
      c('Create it', 'terraform init >/dev/null && terraform apply -auto-approve', [['init', 'Needed again, because `random` is a new provider']], '...\nApply complete! Resources: 1 added, 0 changed, 0 destroyed.\n\nOutputs:\n\ndb_password = <sensitive>', { sample: true, note: 'Shortened. The password is hidden.' }),
      c('Now look into the state', "grep -c '\"result\"' terraform.tfstate", [['grep -c', 'Counts the lines. Leave out `-c`, and **you see the password in plain text**']], '1', { note: 'Try it without `-c` in the simulator.' }),
      c('Keep it out of Git', make('.gitignore', F.S8_IGNORE), [['*.tfstate', 'The state, with its secrets'], ['.terraform/', 'The downloaded plugins'], ['tfplan', 'A saved plan has secrets too']], '(no message means it worked)'),
      c('Make a bucket for the state', 'aws s3 mb s3://chaicart-asha-state\naws s3api put-bucket-versioning --bucket chaicart-asha-state --versioning-configuration Status=Enabled', [['Not with this folder', 'The state cannot live in a thing that it describes itself'], ['versioning', 'Old states stay. This has saved many teams']], 'make_bucket: chaicart-asha-state'),
      c('Tell Terraform about it', make('backend.tf', F.S8_BACKEND), [['backend "s3"', 'The state lives in S3'], ['key', 'The path in the bucket. Another path for each folder'], ['use_lockfile', 'The lock is a small file next to the state']], '(no message means it worked)', { note: 'No variables are allowed in this block.' }),
      c('Move the state there', 'terraform init -migrate-state', [['-migrate-state', 'Copies the old state to the new place. It asks first']], 'Initializing the backend...\nDo you want to copy existing state to the new backend?\n...\n  Enter a value: yes\n\nSuccessfully configured the backend "s3"! Terraform will automatically\nuse this backend unless the backend configuration changes.\n...', { sample: true, note: 'Shortened. The simulator answers `yes` for you.' }),
      c('Is it there?', 'aws s3 ls s3://chaicart-asha-state --recursive', [['--recursive', 'Also in "folders"']], '2026-12-27 17:45:32       3057 images/terraform.tfstate', L('Date and size are different.')),
      c('Ravi is working at the same time', make('ravi.json', F.S8_RAVI) + '\naws s3 cp ravi.json s3://chaicart-asha-state/images/terraform.tfstate.tflock', [['.tflock', 'We play Ravi: this is what his lock looks like']], 'upload: ./ravi.json to s3://chaicart-asha-state/images/terraform.tfstate.tflock'),
      c('Now you try', 'terraform plan', [['Error acquiring the state lock', 'Good! Two people at once would destroy the state'], ['Who, Created', 'Ask this person'], ['ID', 'You need it for the next command']], '╷\n│ Error: Error acquiring the state lock\n│ \n│ Error message: operation error S3: PutObject, https response error StatusCode: 412, api error PreconditionFailed: At least one of the pre-conditions you specified did not hold\n│ Lock Info:\n│   ID:        5f0d3c1e-8a52-4c07-9b1f-2f6d1f0c7a11\n│   Path:      chaicart-asha-state/images/terraform.tfstate\n│   Operation: OperationTypeApply\n│   Who:       ravi@laptop\n│   Version:   1.17.3\n│   Created:   2026-12-27T08:10:00Z\n│   Info:\n│ \n│ Terraform acquires a state lock to protect the state from being written\n│ by multiple users at the same time. Please resolve the issue above and try\n│ again. For most commands, you can disable locking with the "-lock=false"\n│ flag, but this is not recommended.\n╵', { fails: true }),
      c('Ravi has gone home. Remove his lock', 'terraform force-unlock -force 5f0d3c1e-8a52-4c07-9b1f-2f6d1f0c7a11', [['force-unlock', '**Only after you asked.** Never as a habit'], ['-force', 'Without the question']], 'Terraform state has been successfully unlocked!\n\nThe state has been unlocked, and Terraform commands should now be able to\nobtain a new lock on the remote state.'),
      c('Somebody clicks: versions off', 'aws s3api put-bucket-versioning --bucket chaicart-asha-images --versioning-configuration Status=Suspended', [['Suspended', 'A change past Terraform. This is drift']], '(no message means it worked)'),
      c('Terraform sees it', "terraform plan -detailed-exitcode > drift.txt; echo \"code $?\"; grep -E '~ status|^Plan' drift.txt", [['-detailed-exitcode', '0 no change, 1 error, 2 changes'], ['"Suspended" -> "Enabled"', 'From reality back to the file']], 'code 2\n          ~ status = "Suspended" -> "Enabled"\nPlan: 0 to add, 1 to change, 0 to destroy.'),
      c('Put it back', 'terraform apply -auto-approve', [['apply', 'Reality is like the file again']], '...\nApply complete! Resources: 0 added, 1 changed, 0 destroyed.\n\nOutputs:\n\ndb_password = <sensitive>', { sample: true, note: 'Shortened.' }),
      c('An old bucket, made by hand', 'aws s3 mb s3://chaicart-asha-menu\n' + make('import.tf', F.S8_IMPORT), [['import', 'Take the bucket with this id'], ['to', 'And give it this address'], ['resource', 'You also write how it should be']], 'make_bucket: chaicart-asha-menu'),
      c('What would the import do?', ALL, [['1 to import', 'It is not built again'], ['1 to change', 'Our labels come on it']], '  # aws_s3_bucket.menu will be updated in-place\n  # (imported from "chaicart-asha-menu")\nPlan: 1 to import, 0 to add, 1 to change, 0 to destroy.'),
      c('Do it', 'terraform apply -auto-approve', [['1 imported', 'From now on the old bucket is in the code']], '...\nApply complete! Resources: 1 imported, 0 added, 1 changed, 0 destroyed.\n\nOutputs:\n\ndb_password = <sensitive>', { sample: true, note: 'Shortened. After this you can delete the block `import`.' })
    ],
    errors: [
      ['"Error acquiring the state lock"', 'Somebody is working, or a run was interrupted.', 'Ask the person under `Who`. Then wait, or use `force-unlock`.'],
      ['"Backend initialization required"', 'You changed the block `backend`.', '`terraform init -migrate-state` takes the old state along.'],
      ['`init` for the backend talks to the real Amazon', 'Your version does not read the address from the profile.', 'Stop. `export AWS_ENDPOINT_URL_S3=http://127.0.0.1:5000`, and try again.'],
      ['Terraform wants to make everything new', 'It does not find the state: wrong folder, wrong `key`, or the state is lost.', 'Do not apply. Check the backend, and look at the old versions in the bucket.'],
      ['The state is in Git', 'Somebody ran `git add .` without a `.gitignore`.', 'The secrets in it are known now. **Change all of them.** Then remove the file from Git.'],
      ['The same change comes back in each plan', 'Another program or person changes it again and again.', 'Find out who. For values that belong to others: `lifecycle { ignore_changes = [...] }`.']
    ],
    task: { intro: 'Make the state ready for a team.', steps: ['Look for your password in `terraform.tfstate`. How many people should read this file?', 'Move the state into a bucket with versions, and switch the lock on.', 'Make the lock of Ravi, read the error, and write down who, when and which ID.', 'Change something with an `aws` command, and find it with `plan`. Repair it twice: once with `apply`, once by changing the file.', 'Rename `images` to `pictures` in all blocks. Read the plan. Then add `moved.tf`, and read it again. What is different?', 'Write a rule for your team in three sentences: who applies, from where, and what to do with a lock.'], files: [['backend.tf', F.S8_BACKEND], ['.gitignore', F.S8_IGNORE], ['moved.tf', F.S8_MOVED]], check: ['The state is not in Git', 'I know what to do with a lock', 'I can take a bucket that was made by hand into the code'] },
    fix: { scene: 'Ravi gives the bucket a better name in the file, from `images` to `pictures`. He changes nothing else.', code: '$ terraform plan | grep -E \'^  #|^Plan\'\n  # aws_s3_bucket.images will be destroyed\n  # (because aws_s3_bucket.images is not in configuration)\n  # aws_s3_bucket.pictures will be created\nPlan: 1 to add, 0 to change, 1 to destroy.\n\n$ cat > moved.tf <<\'EOF\'\nmoved {\n  from = aws_s3_bucket.images\n  to   = ???\n}\nEOF', ask: 'The bucket must stay! What goes in the place of `???`', accept: [/^aws_s3_bucket\.pictures$/, /^to\s*=\s*aws_s3_bucket\.pictures$/], hint: 'It is an address, as in `terraform state list`: type, dot, name.', answer: 'aws_s3_bucket.pictures', why: 'The block tells Terraform that it is the same thing with a new name. The plan then says "has moved to", with 0 to add and 0 to destroy.' },
    quiz: [
      q('A value has `sensitive = true`. Where is it still readable?', ['In the state', 'Nowhere', 'On the screen in the plan', 'In the lock file'], 'It is only hidden on the screen. The state has it in plain text.'),
      q('What is drift?', ['Reality differs from the file', 'A slow network', 'An old Terraform version', 'A deleted state'], 'Mostly, somebody changed something by hand.'),
      q('You see a state lock of a colleague. What comes first?', ['Ask the colleague', '`force-unlock`', 'Delete the state', 'Use `-lock=false`'], 'If the work is still running, you would destroy the state.'),
      q('Why does the bucket for the state need versions?', ['To get an older state back', 'To make it faster', 'To save money', 'Terraform cannot read it without them'], 'A damaged state is then a small problem.')
    ],
    interview: [['What is the Terraform state, and how do you store it in a team?', 'It connects the code with the real things. In a team it is in a remote backend, for example S3, with encryption, versions, few readers, and a lock. It never goes into Git, because it holds secrets.'], ['How do you handle drift?', 'A regular `plan -detailed-exitcode` finds it. Then we decide: put it back with `apply`, or take the change into the code. And we find out why somebody had to do it by hand.'], ['How do you bring existing infrastructure into Terraform?', 'With `import` blocks: address, id, and a matching resource. I plan until the plan shows an import and no unwanted changes, and only then apply.']],
    docs: [doc('State', 'https://developer.hashicorp.com/terraform/language/state', 'HashiCorp'), doc('State locking', 'https://developer.hashicorp.com/terraform/language/state/locking', 'HashiCorp'), doc('The backend s3', 'https://developer.hashicorp.com/terraform/language/backend/s3', 'HashiCorp'), doc('The block import', 'https://developer.hashicorp.com/terraform/language/block/import', 'HashiCorp'), doc('The block moved', 'https://developer.hashicorp.com/terraform/language/block/moved', 'HashiCorp'), doc('OpenTofu: encrypt the state', 'https://opentofu.org/docs/language/state/encryption/', 'OpenTofu')],
    videos: [vid('YsEdrl9O5os', '4/30 - Terraform State file management with AWS S3 | Remote Backend', 'Tech Tutorials with Piyush', 'en'), vid('D1Zhx3IcMHw', 'Configure S3 State Locking and Migrate Local Terraform State to Remote Backend', 'Tech With Helen', 'en'), vid('kqJIKjkJ1Lo', 'Terraform States and Variables Explained - Day 2 [Hindi]', 'TrainWithShubham', 'hi')],
    cards: [['Why does the state not belong in Git?', 'It has passwords in plain text, and two people would overwrite each other.'], ['What does exit code 2 of `plan -detailed-exitcode` mean?', 'There are changes.'], ['Which block renames without deleting?', '`moved`, with `from` and `to`.'], ['When do you use `force-unlock`?', 'Only when you are sure that nobody is working any more.']]
  },
  {
    id: '8-4', stage: 8, minutes: 60, title: 'Modules, tests and a pipeline',
    goal: 'Turn the network into a tested module, and use it for a test shop and for the real shop.',
    why: ['The shop needs a second network, only for tests. Ravi copies the folder. Three weeks later, he repairs a firewall in one copy, and forgets the other. The test shop is safe, and the real shop is open.', 'A **module** is one description that is used many times. A repair in the module reaches both. And a **test** proves it before it reaches anybody.'],
    terms: [['Module', 'A folder with `.tf` files that another folder uses.'], ['Root module', 'The folder in which you run the command.'], ['Environment', 'One complete copy of the shop, such as `dev` for tests and `prod` for customers.'], ['Mock', 'A pretend part in a test. It answers, but does nothing.'], ['Assert', 'A claim in a test. If it is false, the test fails.'], ['Linter', 'A program that looks for typical mistakes in the text.'], ['Policy check', 'A program that looks for dangerous settings, such as a public database.']],
    explain: [
      ['A module is a function', ['The **variables** are what goes in. The **outputs** are what comes out.', '`module.network.vpc_id` reads an output. Other values inside a module cannot be read from outside.', 'A module has no `provider` block. It gets the provider from the folder that uses it.']],
      ['One folder for each environment', ['`dev/` and `prod/` are small folders. Each has **its own state**. So a mistake in `dev` cannot destroy `prod`.', 'In companies, `dev` and `prod` are often in two different AWS accounts.', 'Terraform also has **workspaces**: several states for one folder. They are easy to mix up, so many teams prefer folders for `prod`.']],
      ['Modules of other people', ['The Terraform Registry has thousands of modules. Always write a fixed `version`, and read what a module creates. Some create expensive things.', 'From Git: `source = "git::https://...//network?ref=v1.2.0"`. The `ref` keeps the version.']],
      ['Tests in four floors', ['`fmt -check` and `validate`: seconds, free.', '**tflint** finds mistakes that `validate` does not see. **Trivy** finds dangerous settings. Both are free programs.', '`terraform test` with a `mock_provider`: checks your own logic without any cloud.', '`terraform test` with a real cloud builds things and deletes them. **This can cost money.**']],
      ['The way of a change in a team', ['1. A branch and a pull request.', '2. The pipeline runs `fmt`, `validate`, the tests, and a `plan`. The plan stands in the pull request, and a colleague reads it.', '3. After the merge the pipeline applies **the saved plan**. For `prod` a person must agree.', 'The pipeline gets its rights with **OIDC**, as in Stage 7, lesson 2. No AWS key is stored in GitHub.']],
      ['**What it costs: read this first**', ['Every environment is a **full copy, also on the bill**. Make `dev` smaller, and destroy it in the evening.', 'Our network has only free parts, and we use the free local way, Moto. The tests here use a mock, and need no cloud at all.', 'GitHub Actions is free for public repositories. For private ones there is a free amount each month.']]
    ],
    analogy: 'A module is a **cake tin**. The tin gives the shape, and you choose the dough. Two cakes have the same shape, and still one can be chocolate. If the tin has a dent, you repair the tin, and not every cake.',
    diagram: { title: 'One module, two shops', type: 'board', items: [['modules/network', ['variables.tf: what goes in', 'network.tf, firewall.tf', 'outputs.tf: what comes out', 'tests/']], ['dev/', ['name = "dev"', '10.1.0.0/16', 'its own state']], ['prod/', ['name = "prod"', '10.2.0.0/16', 'its own state']]] },
    commandIntro: 'Start in the main folder of your repository, `cd ~/shop`. The files of lesson 2 lie there in the folder `network`. ' + START,
    commands: [
      c('Make the folders, and move the files', 'mkdir -p platform/modules/network/tests platform/dev platform/prod\ncp network/{variables,network,firewall,outputs}.tf platform/modules/network/\ncd platform', [['modules/network', 'The description, once'], ['dev, prod', 'Two places that use it'], ['{a,b}.tf', 'Bash writes the names out. The provider stays behind']], '(no message means it worked)'),
      c('The module says what it needs', make('modules/network/versions.tf', F.S8_MODVER), [['>= 6.0', 'A module says only the lowest version'], ['No provider block', 'It comes from the folder that uses the module']], '(no message means it worked)'),
      c('The test shop', make('dev/main.tf', F.S8_PROVIDER + F.S8_DEV), [['module "network"', 'Use the module, with your name for it'], ['source', 'Where it is. `../` is a folder on your disk'], ['name, cidr', 'The variables of the module']], '(no message means it worked)'),
      c('The real shop', make('prod/main.tf', F.S8_PROVIDER + F.S8_PROD), [['10.2.0.0/16', 'Other addresses. So the two can be connected later']], '(no message means it worked)'),
      c('Get dev ready', 'terraform -chdir=dev init', [['-chdir=dev', 'Work in this folder, without `cd`'], ['Initializing modules', 'Terraform found the module']], 'Initializing the backend...\nInitializing modules...\n- network in ../modules/network\nInitializing provider plugins...\n...\nTerraform has been successfully initialized!\n...', { sample: true, note: 'Shortened. Run `init` again when you add a module.' }),
      c('Build the test shop', 'terraform -chdir=dev apply -auto-approve', [['18 added', 'All from 4 lines']], '...\nApply complete! Resources: 18 added, 0 changed, 0 destroyed.\n\nOutputs:\n\nvpc_id = "vpc-092ef722c5607c486"', { sample: true, note: 'Shortened. Your id is different.' }),
      c('The addresses have a longer name now', 'terraform -chdir=dev state list | head -n 4', [['module.network.', 'First the module, then the resource']], 'module.network.aws_internet_gateway.shop\nmodule.network.aws_route_table.public\nmodule.network.aws_route_table_association.public["public-a"]\nmodule.network.aws_route_table_association.public["public-b"]'),
      c('Is prod safe from this?', "terraform -chdir=prod init >/dev/null; terraform -chdir=prod plan | grep '^Plan'", [['18 to add', '`prod` has its own state, and nothing exists there yet']], 'Plan: 18 to add, 0 to change, 0 to destroy.'),
      c('Write tests for the module', make('modules/network/tests/network.tftest.hcl', F.S8_TEST), [['mock_provider', 'A pretend AWS inside the test'], ['run', 'One test'], ['assert', 'What must be true'], ['expect_failures', 'This test passes when the rule **refuses** the value']], '(no message means it worked)'),
      c('Run them', 'terraform -chdir=modules/network init >/dev/null; terraform -chdir=modules/network test', [['test', 'Finds all files that end in `.tftest.hcl`']], 'tests/network.tftest.hcl... in progress\n  run "ranges_follow_the_network"... pass\n  run "database_is_closed_to_the_world"... pass\n  run "wrong_range_is_refused"... pass\ntests/network.tftest.hcl... tearing down\ntests/network.tftest.hcl... pass\n\nSuccess! 3 passed, 0 failed.'),
      c('Somebody makes a mistake', "sed -i 's/port = 5432/port = 5433/' modules/network/firewall.tf\nterraform -chdir=modules/network test", [['5433', 'A typing mistake. The database would be unreachable'], ['fail', 'The test finds it before any customer']], 'tests/network.tftest.hcl... in progress\n  run "ranges_follow_the_network"... pass\n  run "database_is_closed_to_the_world"... fail\n╷\n│ Error: Test assertion failed\n│ \n│   on tests/network.tftest.hcl line 32, in run "database_is_closed_to_the_world":\n│   32:     condition     = aws_vpc_security_group_ingress_rule.shop["db"].from_port == 5432\n│ \n│ The database listens on port 5432.\n╵\n  run "wrong_range_is_refused"... pass\ntests/network.tftest.hcl... tearing down\ntests/network.tftest.hcl... fail\n\nFailure! 2 passed, 1 failed.', { fails: true }),
      c('Repair it', "sed -i 's/port = 5433/port = 5432/' modules/network/firewall.tf\nterraform -chdir=modules/network test | tail -n 1", [['tail -n 1', 'Only the result']], 'Success! 3 passed, 0 failed.'),
      c('Let GitHub run this for each pull request', 'mkdir -p ../.github/workflows\n' + make('../.github/workflows/terraform.yml', F.S8_FLOW), [['paths', 'Only when files in `platform` change'], ['setup-terraform', 'Installs Terraform on the runner'], ['-backend=false', 'No state and no cloud needed for these checks']], '(no message means it worked)'),
      c('Clean up', 'terraform -chdir=dev destroy -auto-approve', [['dev', 'Only this environment']], '...\nDestroy complete! Resources: 18 destroyed.', { sample: true, note: 'Shortened.' })
    ],
    errors: [
      ['"Module not installed"', 'You added a module, or changed `source`.', 'Run `terraform init` again.'],
      ['"Unsupported argument" in a `module` block', 'The module has no variable with this name.', 'Look into its `variables.tf`.'],
      ['"Unsupported attribute" for `module.network.x`', 'The module has no output `x`.', 'Add a block `output "x"` to the module.'],
      ['A change in the module changes `prod` at once', 'Both use the same folder.', 'Apply `dev` first. For more safety, use versions from Git with `ref`.'],
      ['After moving files into a module, everything is new', 'The addresses have changed.', 'Write `moved` blocks: from `aws_vpc.shop` to `module.network.aws_vpc.shop`.'],
      ['The pipeline is green, but the apply fails', 'Mocks do not know the limits of AWS, such as names that are taken.', 'Also run a `plan` against the real account, and apply in `dev` first.']
    ],
    task: { intro: 'Build the module of your project. You will hand it in at the end of this stage.', steps: ['Make the folders `modules/network`, `dev` and `prod` from the files below and from lesson 2.', 'Apply `dev`. Plan `prod`, but do not apply it.', 'Write a fourth test: only `web` may be open to the whole internet. `app` must have no `cidr_ipv4`.', 'Break the module in three ways, and check that a test notices each one.', 'Write a `README.md` for the module: what it makes, its variables, its outputs, an example, and what it costs in a real account.', 'Copy the list of ignored files first: `cp ../infra/.gitignore .` in the folder `platform`. Check with `git status` that no `.tfstate` and no `.terraform` is in the list. Then push to GitHub, and open a pull request. The workflow must become green.'], files: [['modules/network/versions.tf', F.S8_MODVER], ['dev/main.tf', F.S8_PROVIDER + F.S8_DEV], ['prod/main.tf', F.S8_PROVIDER + F.S8_PROD], ['modules/network/tests/network.tftest.hcl', F.S8_TEST], ['.github/workflows/terraform.yml', F.S8_FLOW]], check: ['`dev` and `prod` have separate states', 'My tests run without any cloud', 'A mistake in the module makes the pipeline red'] },
    fix: { scene: 'Priya wants to show the ids of the subnets in `dev`. The module has the output `subnet_ids`, as in lesson 2.', code: '# dev/main.tf\noutput "subnets" {\n  value = module.network.aws_subnet.shop\n}\n\n$ terraform -chdir=dev plan\n│ Error: Unsupported attribute\n│\n│   on main.tf line 33, in output "subnets":\n│   33:   value = module.network.aws_subnet.shop\n│\n│ This object does not have an attribute named "aws_subnet".', ask: 'Write the corrected line that begins with `value`.', accept: [/^value\s*=\s*module\.network\.subnet_ids$/], hint: 'From outside, you see only the outputs of a module.', answer: 'value = module.network.subnet_ids', why: 'A module hides its inside. This is good: you can rebuild the inside, and nobody outside notices, as long as the outputs stay the same.' },
    quiz: [
      q('Why do `dev` and `prod` have separate states?', ['A mistake in one cannot destroy the other', 'It is faster to type', 'Terraform allows only 18 things in a state', 'A state may have only one region'], 'Each command sees only the things in its own state.'),
      q('What can you read from outside a module?', ['Only its outputs', 'All its resources', 'Only its variables', 'Nothing'], 'The outputs are the public side of the module.'),
      q('What does a `mock_provider` do?', ['It answers like a cloud, but creates nothing', 'It makes a cheaper cloud', 'It copies the real account', 'It encrypts the state'], 'So the tests are quick, and cost nothing.'),
      q('Why do you give a module from the internet a fixed version?', ['So that it does not change by surprise', 'Because it is free then', 'So that it runs faster', 'Terraform cannot download it otherwise'], 'A new version can delete or replace things.')
    ],
    interview: [['How do you structure Terraform for several environments?', 'Shared modules, and a small folder with its own state for each environment, often in separate accounts. The differences are only variables.'], ['How do you test infrastructure code?', 'From quick to slow: `fmt` and `validate`, a linter and a security scanner, `terraform test` with mocks, and then a plan that a colleague reviews. In my learning project the tests run in GitHub Actions.'], ['What does a safe pipeline for Terraform look like?', 'A plan in the pull request, a review, then the apply of exactly this saved plan, with an approval for production. The rights come through OIDC, and only one run at a time.']],
    docs: [doc('Modules', 'https://developer.hashicorp.com/terraform/language/modules', 'HashiCorp'), doc('Change a module without rebuilding', 'https://developer.hashicorp.com/terraform/language/modules/develop/refactoring', 'HashiCorp'), doc('Tests', 'https://developer.hashicorp.com/terraform/language/tests', 'HashiCorp'), doc('tflint', 'https://github.com/terraform-linters/tflint', 'terraform-linters'), doc('GitHub: OIDC with AWS', 'https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws', 'GitHub')],
    videos: [vid('0uxcZEFjizo', 'Terraform Modules Explained with Real AWS Example | Complete Tutorial for Beginners', 'CodeCraft Academy', 'en'), vid('IUH7q2RtOrs', 'Terraform AWS Modules Tutorial', 'LetMeTechYou', 'en'), vid('EzSQDzcbfIQ', 'Terraform Zero to Hero with AWS Project || Hands-On Demo in Hindi | Part 5', 'Tech Mahato', 'hi')],
    cards: [['What is a Terraform module?', 'A folder with `.tf` files that others use, with variables in and outputs out.'], ['How do you read an output of a module?', '`module.NAME.OUTPUT`'], ['Which command runs the tests?', '`terraform test`, for files that end in `.tftest.hcl`.'], ['What should a pipeline apply?', 'Exactly the saved plan that was reviewed.']]
  },
  {
    id: '8-5', stage: 8, minutes: 55, title: 'Ansible: set up the inside of a server',
    goal: 'Write a playbook that sets up a web server, and that you can run again without harm.',
    why: ['Terraform makes a server. But the new server is empty: no Nginx, no page, no user. In the past, Asha signed in and typed 14 commands. On the third server she forgot number 9.', '**Ansible** does this work from a list. The same list works for one server or for a hundred, and it is also the written answer to "how was this server set up?"'],
    terms: [['Ansible', 'A program that sets up servers from a list. It works through SSH.'], ['Control node', 'The computer on which you start Ansible.'], ['Managed node', 'A server that Ansible sets up. It needs only SSH and Python.'], ['Inventory', 'The list of your servers, in groups.'], ['Module', 'A tool of Ansible for one kind of work, such as `apt` or `copy`. **Not the same as a Terraform module.**'], ['Task', 'One step: a name, and one module.'], ['Playbook', 'A YAML file with tasks for a group of servers.'], ['Idempotent', 'You can run it many times, and the result is always the same.'], ['Facts', 'What Ansible finds out about a server, such as the version of Ubuntu.']],
    explain: [
      ['Terraform or Ansible?', ['**Terraform** makes the house: network, servers, databases.', '**Ansible** arranges the rooms: programs, files, services, users.', 'Many teams use both. With containers, there is less to do inside a server, but the servers under the containers still need care.']],
      ['No program on the server', ['Ansible signs in with SSH, copies a small Python program, runs it, and removes it.', 'So you need no agent, and no open port except SSH.', 'In this lesson, the managed server is your practice server itself: `ansible_connection=local`. For others you write their address and user.']],
      ['ok or changed?', ['Each task first looks: is it already so? Then it says `ok`, and does nothing.', 'If not, it makes the change and says `changed`.', 'Run a good playbook twice, and the second time says **`changed=0`**. This is the best test of a playbook.', '`command` and `shell` cannot know this, and always say `changed`. Use a real module where there is one.']],
      ['The parts of a playbook', ['`hosts`: for which group. `become: true`: work with `sudo`.', '`vars`: values. `{{ packages }}` puts a value in. Two braces at the **beginning** of a value need quotation marks around it.', '`tasks`: from top to bottom. If one fails, this server stops there.', '`ansible.builtin.apt` is the full name of the module `apt`. The full name is clearer.']],
      ['Look first', ['`--syntax-check` finds mistakes in the text.', '`--check` pretends. `--diff` shows the lines that would change.', '`--check` cannot know everything: if a folder is missing now, a later step that needs it fails in the pretend run.', '`--limit shop-1` works on one server first. Do this before you do a hundred.']],
      ['What it costs, and the free local way', ['Ansible is free and open source. There is also a paid product, the Red Hat Ansible Automation Platform, which you do not need.', 'Everything here runs on your own practice server. No cloud is used, so nothing can cost money.', 'Ubuntu 24.04 has a somewhat older Ansible in its packages. It is good for everything in these lessons.']]
    ],
    analogy: 'A playbook is the **checklist of a hotel room**. Bed made? Yes, go on. Towels? Missing, so bring two. The cleaner uses the same list in each room, every day, and does only what is missing.',
    diagram: { title: 'One list, many servers', type: 'flow', items: [['You', 'ansible-playbook site.yml'], ['Inventory', 'Group shop: which servers?'], ['SSH', 'No agent needed'], ['Servers', 'ok or changed'], ['Recap', 'changed=0 is good']] },
    commandIntro: 'These commands run on your practice server, and set up this same server. They need no cloud and cost nothing.',
    commands: [
      c('Install Ansible', 'sudo apt update && sudo apt install -y ansible', [['ansible', 'Only on the control node']], '...\nUnpacking ansible (9.2.0+dfsg-0ubuntu5) ...\nSetting up ansible (9.2.0+dfsg-0ubuntu5) ...', { sample: true, note: 'Your output is much longer.' }),
      c('Make a folder', 'mkdir -p servers && cd servers', [['servers', 'Inventory and playbooks go into Git, like code']], '(no message means it worked)'),
      c('The list of the servers', make('inventory.ini', F.S8_INI), [['[shop]', 'The name of a group'], ['shop-1', 'Your name for the server'], ['ansible_connection=local', 'This is the computer itself. For others: `ansible_host=192.168.56.20 ansible_user=vagrant`'], ['[shop:vars]', 'Values for the whole group']], '(no message means it worked)'),
      c('The settings', make('ansible.cfg', F.S8_CFG), [['inventory', 'So you need not write `-i inventory.ini` each time']], '(no message means it worked)'),
      c('Show the groups', 'ansible-inventory --graph', [['--graph', 'As a tree'], ['--list', 'As JSON, with all values']], '@all:\n  |--@ungrouped:\n  |--@shop:\n  |  |--shop-1'),
      c('Can Ansible reach them?', 'ansible shop -m ping', [['shop', 'The group, or a server, or `all`'], ['-m ping', 'Signs in and starts Python. It is not the `ping` of the network']], 'shop-1 | SUCCESS => {\n    "changed": false,\n    "ping": "pong"\n}'),
      c('One quick question to all', "ansible shop -a 'hostname'", [['-a', 'The command. Without `-m`, Ansible uses the module `command`']], 'shop-1 | CHANGED | rc=0 >>\nchaicart'),
      c('Facts', 'ansible shop -m setup -a "filter=ansible_distribution*"', [['setup', 'Finds out hundreds of things about the server'], ['filter', 'Only these']], 'shop-1 | SUCCESS => {\n    "ansible_facts": {\n        "ansible_distribution": "Ubuntu",\n        "ansible_distribution_major_version": "24",\n        "ansible_distribution_release": "noble",\n        "ansible_distribution_version": "24.04"\n    },\n    "changed": false\n}', { sample: true, check: true, note: 'The real answer has some more lines.' }),
      c('Write the playbook', make('site.yml', F.S8_BOOK), [['apt', 'These programs are installed'], ['file', 'This folder exists'], ['copy', 'This file has this content'], ['service', 'This service runs, now and after a restart'], ['mode: "0755"', '**With quotation marks**, otherwise YAML makes another number of it']], '(no message means it worked)'),
      c('Is the text right?', 'ansible-playbook site.yml --syntax-check', [['--syntax-check', 'Only reads']], 'playbook: site.yml'),
      c('Run it', 'ansible-playbook site.yml', [['TASK', 'One line for each server'], ['PLAY RECAP', 'The count at the end']], 'PLAY [Set up the web server of the shop] **************************************\n\nTASK [Gathering Facts] ********************************************************\nok: [shop-1]\n\nTASK [Install the programs] ***************************************************\nchanged: [shop-1]\n\nTASK [Make the folder for the pages] ******************************************\nchanged: [shop-1]\n\nTASK [Write the first page] ***************************************************\nchanged: [shop-1]\n\nTASK [Start the web server, now and after each restart] ***********************\nok: [shop-1]\n\nPLAY RECAP ********************************************************************\nshop-1                     : ok=5    changed=3    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0'),
      c('Run it again', 'ansible-playbook site.yml | tail -n 1', [['changed=0', 'Everything was already right. The playbook is idempotent']], 'shop-1                     : ok=5    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0'),
      c('Somebody breaks the page', 'echo broken | sudo tee /srv/shop/index.html', [['tee', 'A change past Ansible, by hand']], 'broken'),
      c('What is different?', 'ansible-playbook site.yml --check --diff', [['--check', 'Pretends, and changes nothing'], ['-broken', 'This line would go'], ['+<h1>', 'And this one would come']], 'PLAY [Set up the web server of the shop] **************************************\n\nTASK [Gathering Facts] ********************************************************\nok: [shop-1]\n\nTASK [Install the programs] ***************************************************\nok: [shop-1]\n\nTASK [Make the folder for the pages] ******************************************\nok: [shop-1]\n\nTASK [Write the first page] ***************************************************\n--- before: /srv/shop/index.html\n+++ after: /srv/shop/index.html\n@@ -1 +1 @@\n-broken\n+<h1>ChaiCart on shop-1</h1>\n\nchanged: [shop-1]\n\nTASK [Start the web server, now and after each restart] ***********************\nok: [shop-1]\n\nPLAY RECAP ********************************************************************\nshop-1                     : ok=5    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0'),
      c('Repair it', 'ansible-playbook site.yml | tail -n 1', [['changed=1', 'Only the one wrong thing was repaired']], 'shop-1                     : ok=5    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0')
    ],
    errors: [
      ['"UNREACHABLE! ... Permission denied (publickey)"', 'Your key is not on this server, or the user is wrong.', 'First make `ssh user@server` work, as in Stage 1. Then Ansible works too.'],
      ['"Could not open lock file ... are you root?"', 'The task needs `sudo`.', 'Write `become: true`, or use `-b` on the command line.'],
      ['"Missing sudo password"', '`sudo` on the server asks for a password.', 'Add `-K`. Ansible then asks you once.'],
      ['"did not find expected \'-\' indicator"', 'The spaces at the beginning are not right.', 'Look at the line in the message, and the one above. Use two spaces, never tabs.'],
      ['"couldn\'t resolve module/action"', 'A typing mistake in the name of the module.', '`ansible-doc -l` lists all modules.'],
      ['"provided hosts list is empty"', 'Ansible does not find your inventory.', 'Run it in the folder with `ansible.cfg`, or use `-i inventory.ini`.']
    ],
    task: { intro: 'Set up a web server from a list.', steps: ['Write the three files below, and run the playbook twice. The second time must say `changed=0`.', 'Stop Nginx by hand, and run it again. Which task repairs it?', 'Add a task that makes the user `chai` with the shell `/bin/bash`. The module is `ansible.builtin.user`.', 'Replace the list of two programs with a loop, or give the list one more name. Which is shorter?', 'Find a task from your old scripts in Stage 1 or 2, and write it with Ansible modules, without `shell`.', '**Optional, still free:** start a second machine with Vagrant, add it to the group with its address, and run the playbook for both.'], files: [['inventory.ini', F.S8_INI], ['ansible.cfg', F.S8_CFG], ['site.yml', F.S8_BOOK]], check: ['The second run says changed=0', 'I can explain "idempotent"', 'I know what `--check --diff` shows'] },
    fix: { scene: 'Asha writes a task for the settings file. Ansible does not even start.', code: '- name: Write the address\n  ansible.builtin.copy:\n    dest: /etc/shop.conf\n    content: {{ shop_address }}\n\nERROR! We were unable to read either as JSON nor YAML\nSyntax Error while loading YAML.\n  found unacceptable key (unhashable type: \'AnsibleMapping\')', ask: 'Write the corrected line that begins with `content`.', accept: [/^content:\s*"\{\{\s*shop_address\s*\}\}"$/, /^content:\s*'\{\{\s*shop_address\s*\}\}'$/], hint: 'In YAML, a `{` at the beginning starts a map.', answer: 'content: "{{ shop_address }}"', why: 'The quotation marks tell YAML: this is a text. Only then Ansible looks inside, and puts the value in.' },
    quiz: [
      q('What does "idempotent" mean?', ['Running it again gives the same result', 'It runs only once', 'It runs on all servers at once', 'It needs no password'], 'A second run finds nothing to do.'),
      q('What must be on a managed server?', ['SSH and Python', 'The Ansible program', 'Docker', 'Terraform'], 'Ansible has no agent.'),
      q('Which tool is made for creating the network and the servers in the cloud?', ['Terraform', 'Ansible', 'Nginx', 'Git'], 'Ansible can also do some of it, but its strength is the inside of servers.'),
      q('What do you see with `--check --diff`?', ['What would change, without changing it', 'Only syntax mistakes', 'The passwords', 'The speed of the servers'], 'It is the `plan` of Ansible, but not as exact.')
    ],
    interview: [['What is the difference between Terraform and Ansible?', 'Terraform creates infrastructure and remembers it in a state. Ansible sets up what is inside servers, step by step, without a state: it looks at the server each time. They are often used together.'], ['What does idempotent mean, and why is it important?', 'Running it again does not change a correct system. So I can run the playbook at any time, for example to repair a change that somebody made by hand.'], ['How does Ansible connect to servers?', 'With SSH, without an agent. It copies small Python programs, runs them, and removes them. The inventory says which servers belong to which group.']],
    docs: [doc('Getting started with Ansible', 'https://docs.ansible.com/projects/ansible/latest/getting_started/index.html', 'Ansible'), doc('Install Ansible', 'https://docs.ansible.com/projects/ansible/latest/installation_guide/intro_installation.html', 'Ansible'), doc('Inventories', 'https://docs.ansible.com/projects/ansible/latest/inventory_guide/intro_inventory.html', 'Ansible'), doc('Playbooks', 'https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_intro.html', 'Ansible'), doc('All built-in modules', 'https://docs.ansible.com/projects/ansible/latest/collections/ansible/builtin/index.html', 'Ansible')],
    videos: [vid('1id6ERvfozo', 'What is Ansible | Ansible Playbook explained | Ansible Tutorial for Beginners', 'TechWorld with Nana', 'en'), vid('3RiVKs8GHYQ', 'Getting started with Ansible 01 - Introduction', 'Learn Linux TV', 'en'), vid('E_WnI9EGFOo', 'Ansible Playbook Tutorial for Beginners | Step-by-Step Guide with Examples', 'cloudhubpk', 'en'), vid('y2TSR7p3N0M', 'Master ANSIBLE Course in One Video [HINDI] | MPrashant', 'M Prashant', 'hi')],
    cards: [['What is an inventory?', 'The list of your servers, in groups.'], ['What is the best test for a playbook?', 'Run it twice. The second time must say `changed=0`.'], ['What does `become: true` do?', 'The tasks run with `sudo`.'], ['Terraform or Ansible?', 'Terraform builds the house, Ansible arranges the rooms.']]
  },
  {
    id: '8-6', stage: 8, minutes: 60, title: 'Roles, templates and secrets',
    goal: 'Make a reusable role with a template and a handler, keep a password encrypted, and choose the right tool.',
    why: ['The playbook grows to 300 lines. A second team wants only the web server part. And the database password must come from somewhere, but not from a readable file in Git.', '**Roles** cut the work into parts that others can use. **Vault** locks the secret, so the locked file may lie in Git.'],
    terms: [['Role', 'A folder with a fixed form: tasks, templates, handlers and default values for one job.'], ['Template', 'A file with gaps. Ansible fills in the values. The ending is `.j2`.'], ['Jinja', 'The language for these gaps: `{{ web_port }}`.'], ['Handler', 'A task that runs only when another task changed something.'], ['Ansible Vault', 'Encrypts files with a password.'], ['Packer', 'A program that makes ready images of servers.'], ['Immutable server', 'A server that is never changed. For a new version you start a new one.']],
    explain: [
      ['The folders of a role', ['`tasks/main.yml` is the work. `handlers/main.yml` has the handlers.', '`templates/` and `files/` have the files for the server.', '`defaults/main.yml` has the values that others may change. They are the **weakest**: values from the inventory, the playbook or `-e` win.', 'Ansible finds a role by its name in the folder `roles/`.']],
      ['Reload only when needed', ['The task "write the settings" has `notify: Reload nginx`. Only when it says `changed`, the handler runs.', 'Handlers run at the **end** of the play, and each only once, also when three tasks call it.', 'We ask the shop for its health in the same play. So we write `meta: flush_handlers`, which means "run them now".', 'If a task fails before that, the handler does not run. The next time the file is already right, and nobody reloads. `--force-handlers` helps against this.']],
      ['Secrets with Vault', ['`ansible-vault encrypt` changes the file into a locked text with AES-256. This text may go into Git. **The password for it must not.**', '`group_vars/shop/` is read automatically for all servers of the group `shop`.', 'Names with `vault_` at the beginning show where a value comes from.', '`no_log: true` hides the task, so the password does not appear on the screen or in the log of the pipeline.']],
      ['Terraform and Ansible together', ['1. Terraform makes the servers, and gives their addresses with `output -json`.', '2. A small script makes an inventory of it. Or Ansible asks the cloud itself, with a **dynamic inventory** that finds servers by their labels.', '3. Ansible sets them up.', 'Do not start Ansible from inside Terraform with a `provisioner`. HashiCorp calls provisioners a last resort.']],
      ['Repair or replace?', ['Servers that are changed again and again become different, each in its own way. People call them **snowflakes**.', 'The other way: **Packer** starts a server, runs your playbook once, and saves an image. New servers start from this image, ready in a minute, and are never changed. Containers follow the same idea.']],
      ['The other names that you will hear', ['**CloudFormation**: the tool of AWS itself. Only for AWS, and AWS keeps the state for you.', '**AWS CDK**: you write TypeScript or Python, and it makes CloudFormation of it.', '**Pulumi**: like Terraform, but in a normal programming language.', '**Chef** and **Puppet**: older relatives of Ansible, mostly with an agent.', 'Learn one tool of each kind well. The ideas are the same everywhere.']],
      ['What it costs, and the free local way', ['Ansible, Vault and roles are free, and all commands here run on your own server.', 'Ansible Vault is **not** HashiCorp Vault. The second one is a server for secrets, with its own licence.', 'Building images with Packer in a real AWS account starts a server for some minutes, and stores a disk image. **Both cost money.** You do not need it for this lesson.']]
    ],
    analogy: 'A role is a **box of a furniture shop**: all parts and one plan. A template is the **letter with a gap for the name**. A handler is the colleague who presses the bell: only when something new is on the table, and only once.',
    diagram: { title: 'From role to running shop', type: 'flow', items: [['shop.yml', 'Uses the role web'], ['Template', 'Port and name go in'], ['Changed?', 'Then call the handler'], ['Handler', 'Reload nginx, once'], ['Check', 'Is /health fine?']] },
    commandIntro: 'We go on in the folder `servers` of lesson 5. No cloud, no costs.',
    commands: [
      c('Make the folders of a role', 'ansible-galaxy role init roles/web', [['ansible-galaxy', 'Also downloads roles of other people'], ['roles/web', 'The role has the name `web`']], '- Role roles/web was created successfully'),
      c('The values that others may change', make('roles/web/defaults/main.yml', F.S8_DEFAULTS), [['web_port', 'Begins with the name of the role, so it does not collide with others']], '(no message means it worked)'),
      c('The work', make('roles/web/tasks/main.yml', F.S8_TASKS), [['template', 'Fills the gaps and writes the file'], ['notify', 'Calls this handler, but only after a change']], '(no message means it worked)'),
      c('The handler', make('roles/web/handlers/main.yml', F.S8_HANDLERS), [['The name', 'Must be exactly the same as after `notify`'], ['reloaded', 'New settings, and nobody loses the connection']], '(no message means it worked)'),
      c('The template', make('roles/web/templates/shop.conf.j2', F.S8_SITE), [['{{ web_port }}', 'Here the value goes in'], ['ansible_managed', 'A note for people: do not change this file by hand']], '(no message means it worked)'),
      c('A password file', 'echo practice-password > .vault-pass\nchmod 600 .vault-pass\necho .vault-pass >> .gitignore', [['.vault-pass', 'The key for all secrets. **Never in Git**'], ['chmod 600', 'Only you can read it']], '(no message means it worked)', { note: 'For real work, use a long random password from your password manager.' }),
      c('Tell Ansible where it is', 'echo "vault_password_file = .vault-pass" >> ansible.cfg', [['>>', 'Adds a line. The settings have only one part, `[defaults]`']], '(no message means it worked)'),
      c('Write the secret, and lock it', 'mkdir -p group_vars/shop\necho "vault_db_password: practice-only-123" > group_vars/shop/vault.yml\nansible-vault encrypt group_vars/shop/vault.yml', [['group_vars/shop', 'For all servers of the group `shop`'], ['encrypt', 'Replaces the file by its locked form']], 'Encryption successful'),
      c('What does Git see?', 'head -n 1 group_vars/shop/vault.yml\ncat group_vars/shop/vault.yml | grep -c practice', [['$ANSIBLE_VAULT', 'So Ansible knows that the file is locked'], ['0', 'The secret is nowhere in it']], '$ANSIBLE_VAULT;1.1;AES256\n0', { fails: true, note: '`grep` found nothing, and so it ends with code 1. Here this is good news.' }),
      c('What do you see?', 'ansible-vault view group_vars/shop/vault.yml', [['view', 'Shows it. `ansible-vault edit` opens it in an editor']], 'vault_db_password: practice-only-123'),
      c('The playbook', make('shop.yml', F.S8_PLAY2), [['roles', 'Run first, before `tasks`'], ['no_log', 'Do not show this task'], ['flush_handlers', 'Run the called handlers now'], ['uri', 'Opens an address, and checks the answer']], '(no message means it worked)'),
      c('Run it', 'ansible-playbook shop.yml', [['web : ...', 'The tasks of the role'], ['RUNNING HANDLER', 'Because the settings were new']], 'PLAY [Set up the web servers] *************************************************\n\nTASK [Gathering Facts] ********************************************************\nok: [shop-1]\n\nTASK [web : Install nginx] ****************************************************\nchanged: [shop-1]\n\nTASK [web : Make the folder for the pages] ************************************\nchanged: [shop-1]\n\nTASK [web : Write the page] ***************************************************\nchanged: [shop-1]\n\nTASK [web : Write the settings of the site] ***********************************\nchanged: [shop-1]\n\nTASK [web : Start nginx, now and after each restart] **************************\nok: [shop-1]\n\nTASK [Give the shop its database password] ************************************\nchanged: [shop-1]\n\nRUNNING HANDLER [web : Reload nginx] ******************************************\nchanged: [shop-1]\n\nTASK [Ask the shop if it is healthy] ******************************************\nok: [shop-1]\n\nPLAY RECAP ********************************************************************\nshop-1                     : ok=9    changed=6    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0', { note: 'If you did lesson 5 on this server, the first two tasks say `ok`, and you see `changed=4`.' }),
      c('Ask the shop yourself', 'curl -s http://127.0.0.1:8080/health', [['8080', 'The value from `defaults`']], 'ok from shop-1'),
      c('Another port, only for this run', 'ansible-playbook shop.yml -e web_port=9090 --check --diff | grep -E "^[-+] "', [['-e', 'Extra value. It is the strongest of all'], ['grep', 'Only the lines that would change']], '-    listen 8080;\n+    listen 9090;'),
      c('Nothing to do, no handler', 'ansible-playbook shop.yml | grep -E "HANDLER|ok="', [['No HANDLER', 'Nothing changed, so nobody rings the bell']], 'shop-1                     : ok=8    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0')
    ],
    errors: [
      ['"the role \'web\' was not found"', 'The folder is not at `roles/web`, next to the playbook.', 'Check with `ls roles/web/tasks/main.yml`.'],
      ['"Attempting to decrypt but no vault secrets found"', 'Ansible does not know the password.', 'Add `vault_password_file` to `ansible.cfg`, or use `--ask-vault-pass`.'],
      ['"Decryption failed (no vault secrets were found that could decrypt)"', 'The password is wrong.', 'Without the right one, the file is lost. So keep the password in a password manager.'],
      ['"The requested handler ... was not found"', 'The names after `notify` and in the handler are different.', 'Copy the name. Capital letters count too.'],
      ['"AnsibleUndefinedVariable: \'web_prot\' is undefined"', 'A typing mistake in the template.', 'Compare with `defaults/main.yml`.'],
      ['The file is right, but the old settings are still in use', 'An earlier run stopped before the handler.', '`sudo systemctl reload nginx` once by hand, and use `--force-handlers` in future.']
    ],
    task: { intro: 'Make the role for your project, and connect both halves of this stage.', steps: ['Build the role from the files below, and run the playbook twice.', 'Change `web_title`, and look: does the handler run? Change `web_port`, and look again. Why is it different?', 'Add a line to the template that appears only when `web_debug` is true: `{% if web_debug %}`. Give it a default.', 'Change the locked password, run the playbook, and check `/etc/chaicart.env` with `sudo`. It must not appear in the output.', 'Search all your files in Git for the word `practice-only`. The result must be empty.', 'Write half a page: which parts of ChaiCart belong to Terraform, which to Ansible, and which to Docker?'], files: [['shop.yml', F.S8_PLAY2], ['roles/web/tasks/main.yml', F.S8_TASKS], ['roles/web/defaults/main.yml', F.S8_DEFAULTS], ['roles/web/handlers/main.yml', F.S8_HANDLERS], ['roles/web/templates/shop.conf.j2', F.S8_SITE]], check: ['The handler runs only after a change', 'My secret is locked, and the password for it is not in Git', 'I can say when I would use Terraform, Ansible or Packer'] },
    fix: { scene: 'Asha changes the port in the template. The file on the server is new, but Nginx still answers on the old port.', code: '# tasks/main.yml\n- name: Write the settings of the site\n  ansible.builtin.template:\n    src: shop.conf.j2\n    dest: /etc/nginx/conf.d/shop.conf\n\n# handlers/main.yml\n- name: Reload nginx\n  ansible.builtin.service:\n    name: nginx\n    state: reloaded\n\n$ ansible-playbook shop.yml | grep -E "HANDLER|settings|changed"\nTASK [web : Write the settings of the site] ***********\nchanged: [shop-1]', ask: 'One line is missing in the task. Write it.', accept: [/^notify:\s*["']?Reload nginx["']?$/, /^notify:\s*\[\s*["']?Reload nginx["']?\s*\]$/], hint: 'Who calls the handler? Use its exact name.', answer: 'notify: Reload nginx', why: 'Handlers sleep until a changed task calls them. Without `notify` the new file lies on the disk, and Nginx keeps the old settings in its memory.' },
    quiz: [
      q('When does a handler run?', ['When a task that calls it has changed something', 'In each run', 'Before all tasks', 'Only when there is an error'], 'And only once, normally at the end of the play.'),
      q('What may lie in Git?', ['The file that is locked with Ansible Vault', 'The password for the vault', 'The readable password of the database', 'The Terraform state'], 'The locked text is useless without the password.'),
      q('Two places set `web_port`: `defaults` of the role, and `-e` on the command line. Who wins?', ['`-e`', '`defaults`', 'The higher number', 'Ansible stops'], 'Extra values are the strongest, role defaults the weakest.'),
      q('What is the idea of an immutable server?', ['Replace it in place of changing it', 'Never restart it', 'Forbid updates', 'Give it no network'], 'All servers come from the same image, so they stay equal.')
    ],
    interview: [['What is a role in Ansible?', 'A reusable part with a fixed folder form: tasks, handlers, templates, files and default values. A playbook combines roles, and gives them other values for each environment.'], ['How do you handle secrets in Ansible?', 'Encrypted with Ansible Vault, or read from a secret service at run time. The vault password is outside Git, and tasks with secrets have `no_log: true`.'], ['Would you update servers or replace them?', 'If possible, replace: build an image with Packer or a container, test it, and start new servers from it. For servers that must stay, such as some databases, I use idempotent playbooks.']],
    docs: [doc('Roles', 'https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_reuse_roles.html', 'Ansible'), doc('Handlers', 'https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_handlers.html', 'Ansible'), doc('Templates', 'https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_templating.html', 'Ansible'), doc('Ansible Vault', 'https://docs.ansible.com/projects/ansible/latest/vault_guide/index.html', 'Ansible'), doc('What is Packer?', 'https://developer.hashicorp.com/packer/docs/intro', 'HashiCorp'), doc('AWS CloudFormation', 'https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/Welcome.html', 'Amazon Web Services'), doc('Pulumi', 'https://www.pulumi.com/docs/', 'Pulumi')],
    videos: [vid('JFweg2dUvqM', 'Ansible 101 - Episode 6 - Ansible Vault and Roles', 'Jeff Geerling', 'en'), vid('Bl1Iab8B1L8', 'Ansible Handlers Tutorial | Ansible Notify And Handler', 'Thetips4you', 'en'), vid('dMYTzRweUPU', 'Ansible Crash Course for Beginners', 'Telusko', 'en'), vid('y2TSR7p3N0M', 'Master ANSIBLE Course in One Video [HINDI] | MPrashant', 'M Prashant', 'hi')],
    cards: [['When does a handler run?', 'Only when a task with `notify` changed something. Once, at the end.'], ['What does Ansible Vault do?', 'It encrypts files, so that they may lie in Git. The password may not.'], ['Which values are the weakest in a role?', 'Those in `defaults/main.yml`.'], ['What does Packer make?', 'A ready image, from which new servers start.']]
  }
  );
})();
