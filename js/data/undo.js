/* Undo and uninstall: how to remove everything that the lessons create or install.
   One entry: id, title, lessons (where it was made), where ('server' | 'laptop' | 'web'), made (what is there now),
   steps [text, command?], note (a warning, shown before the steps).
   Text supports `code` and **bold** only. The lesson pages show the entries that name them. */
(function () {
  const e = (id, where, title, lessons, made, steps, note) => ({ id, where, title, lessons, made, steps, note });
  DQ.undo = [
    { id: 'all', title: 'The quick way: delete the whole practice server', text: 'Almost everything in this course lives inside your practice server. Delete the server, and all of it is gone in one step: programs, files, containers, databases, timed jobs. Choose the kind that you made in Stage 1.', items: [
      e('save', 'server', 'First: save what you want to keep', [], 'Your work in `~/shop`, for example scripts, notes and projects.', [
        ['Go into the server and look at what is there.', 'ls -la ~ ~/shop'],
        ['Is your repository on GitHub? Send the last commits there.', 'cd ~/shop\ngit status\ngit push'],
        ['Not on GitHub? Pack the folder into one file.', 'cd ~\ntar -czf shop-keep.tar.gz shop'],
        ['Vagrant: bring the file to your laptop. The folder `/vagrant` inside the server is the folder `chaicart-server` on your laptop.', 'cp ~/shop-keep.tar.gz /vagrant/'],
        ['WSL: bring the file to your Windows user folder. Write your own Windows name in place of `YOUR-NAME`.', 'cp ~/shop-keep.tar.gz /mnt/c/Users/YOUR-NAME/'],
        ['Multipass: type `exit` first, then run this in the terminal of your Mac.', 'multipass transfer chaicart:shop-keep.tar.gz .'],
        ['Open the file on your laptop once. Only then go on.']]),
      e('vagrant-box', 'laptop', 'Vagrant and VirtualBox: delete the server', ['1-1'], 'A virtual machine, a downloaded box, and the folder `chaicart-server`.', [
        ['Type `exit` until you are back on your own computer. Go to the folder with your `Vagrantfile`.', 'cd chaicart-server'],
        ['Delete the server and its snapshots. Answer `y`.', 'vagrant destroy'],
        ['The box, the downloaded template, is still there. See it, and delete it. `--all` means: every version that you downloaded.', 'vagrant box list\nvagrant box remove bento/ubuntu-24.04 --all'],
        ['Check that no other machine is left.', 'vagrant global-status --prune'],
        ['Delete the folder `chaicart-server` in your file manager. Do you want to build the server again later? Then keep its two files, they are tiny.']], 'This deletes the server for good. Save your work first.'),
      e('wsl', 'laptop', 'WSL on Windows: delete the Linux', ['1-1'], 'A complete Ubuntu inside Windows, with its own disk.', [
        ['Open PowerShell and look at the list.', 'wsl --list --verbose'],
        ['Delete the one from this course. Use exactly the name from the list.', 'wsl --unregister Ubuntu-24.04'],
        ['Look at the list again. The name must be gone.', 'wsl --list --verbose'],
        ['Open **Settings**, **Apps**, **Installed apps**. Is there an app called Ubuntu 24.04? Choose **Uninstall**.'],
        ['Only if nothing else needs WSL: remove WSL itself too. **Docker Desktop needs WSL.** Do you have it? Then skip this step and the next one. The list must be empty first.', 'wsl --list --verbose\nwsl --uninstall'],
        ['Do you want Windows exactly as before? Open the Start menu, type **Turn Windows features on or off**, and open it. Take the tick away from **Virtual Machine Platform**, and restart. Docker Desktop, Multipass and other programs with virtual machines need this tick.']], '`--unregister` deletes **everything** in this Linux at once, without asking. Did you use the same Ubuntu for other things too? Then do not do this. Take the single steps below.'),
      e('multipass', 'laptop', 'Multipass on a Mac: delete the server', ['1-1'], 'A small virtual machine called `chaicart`.', [
        ['See your machines.', 'multipass list'],
        ['Delete the one from this course. Does it ask? Answer `y`.', 'multipass delete chaicart'],
        ['Look again. The name is gone, or it has the word "Deleted". Both are fine.', 'multipass list'],
        ['Does it say "Deleted"? Then the disk is still there, and `multipass recover chaicart` brings it back. This command frees the space. It removes **all** machines marked "Deleted".', 'multipass purge'],
        ['Nothing else needs Multipass? Remove the program too.', 'sudo sh "/Library/Application Support/com.canonical.multipass/uninstall.sh"']], 'This deletes the server for good. Save your work first.')] },

    { id: 'laptop', title: 'Programs and files on your own laptop', text: 'These things are outside of the practice server. Deleting the server does not remove them.', items: [
      e('folder', 'laptop', 'The folder chaicart from Stage 0', ['0-2', '0-3', '0-5', '0-6'], 'A folder `chaicart` with small text files, and `releases` in it.', [
        ['Close VS Code and every terminal that is in the folder. Open a new terminal. It starts in your user folder, where you made `chaicart`.'],
        ['Windows: look inside first.', 'Get-ChildItem chaicart -Recurse'],
        ['Windows: nothing there that you need? Delete it.', 'Remove-Item chaicart -Recurse'],
        ['Mac or Linux: look inside first.', 'ls -laR chaicart'],
        ['Mac or Linux: nothing there that you need? Delete it.', 'rm -r chaicart']], 'These commands do not use the bin. What is deleted is gone.'),
      e('vscode', 'laptop', 'Uninstall VS Code', ['0-3'], 'The program, plus your settings and extensions.', [
        ['Windows: open **Settings**, **Apps**, **Installed apps**. Find Microsoft Visual Studio Code and choose **Uninstall**.'],
        ['Mac: open **Finder**, **Applications**. Move Visual Studio Code to the bin.'],
        ['Did you have VS Code before this course? Then stop here. The folders below also hold your **old** settings, extensions and unsaved files.'],
        ['VS Code was only for this course? Delete your settings and extensions too. Windows, in PowerShell. "Cannot find path" only means that this folder is not there.', 'Remove-Item -Recurse -Force "$env:APPDATA\\Code"\nRemove-Item -Recurse -Force "$env:USERPROFILE\\.vscode"\nRemove-Item -Recurse -Force "$env:USERPROFILE\\.vscode-shared"'],
        ['The same on a Mac:', 'rm -rf ~/Library/Application\\ Support/Code ~/.vscode ~/.vscode-shared']], 'Many people keep VS Code. It is useful for much more than this course.'),
      e('hosts', 'laptop', 'The line in the hosts file of your laptop', ['2-3'], 'One line with `chaicart.test` that you added by hand.', [
        ['Windows: open Notepad **as administrator**. Open the file `C:\\Windows\\System32\\drivers\\etc\\hosts`. Choose "All files", or you do not see it.'],
        ['Mac or Linux: open the file with nano.', 'sudo nano /etc/hosts'],
        ['Delete only the line with `chaicart.test`. Leave all the others. Save the file.'],
        ['Check it. An error such as "could not find host" is what you want.', 'ping chaicart.test']], 'Change only your own line. The computer needs the others.'),
      e('vagrant-app', 'laptop', 'Uninstall Vagrant', ['1-1'], 'The program, and a folder `.vagrant.d` with boxes.', [
        ['First delete the server, as described above. Without Vagrant this is much harder.'],
        ['Windows: open **Settings**, **Apps**, **Installed apps**. Find Vagrant and choose **Uninstall**. Restart if it asks.'],
        ['Windows: delete the data folder of Vagrant.', 'Remove-Item -Recurse -Force "$env:USERPROFILE\\.vagrant.d"'],
        ['Mac: remove the program.', 'sudo rm -rf /opt/vagrant /usr/local/bin/vagrant\nsudo pkgutil --forget com.vagrant.vagrant'],
        ['Mac: delete the data folder of Vagrant.', 'rm -rf ~/.vagrant.d']], 'Do you use Vagrant for other projects? Then keep it, and delete only the server and the box.'),
      e('virtualbox', 'laptop', 'Uninstall VirtualBox', ['1-1'], 'The program. Old machines may still be in the folder `VirtualBox VMs`.', [
        ['Open VirtualBox. The list on the left should be empty. Is something there that you do not know? Ask yourself first who made it.'],
        ['Windows: open **Settings**, **Apps**, **Installed apps**. Find Oracle VirtualBox and choose **Uninstall**.'],
        ['Mac: open the `.dmg` file that you downloaded, and double-click the uninstall icon. Is the file gone? Download it again from the official page.'],
        ['Look for a folder `VirtualBox VMs` in your user folder. Delete it only if you need none of the machines in it.'],
        ['Delete the installer files in your Downloads folder.']])] },

    { id: 'linux', title: 'Single steps: Linux, network and web servers', text: 'Do you want to keep the server, and remove only some things? Then use the parts below. Run the commands **inside the practice server**. If your user is not called `vagrant`, use your own name.', items: [
      e('users', 'server', 'Practice users and the group', ['1-4', '1-5'], 'The users `priya` and `tester`, and the group `shopteam`.', [
        ['Give the orders file back to yourself.', 'sudo chown "$USER:$USER" ~/shop/orders.csv'],
        ['Delete the users with their home folders. A message about a missing "mail spool" is normal.', 'sudo userdel -r priya\nsudo userdel -r tester'],
        ['Delete the group.', 'sudo groupdel shopteam'],
        ['Check. This must print nothing.', "grep -E 'priya|tester|shopteam' /etc/passwd /etc/group"]], 'Did you skip one of them? Then "does not exist" is a normal answer.'),
      e('service', 'server', 'The services chaicart and chaicart@', ['1-7', '2-7'], 'Unit files in `/etc/systemd/system`, and two folders `app-8001` and `app-8002`.', [
        ['Stop the services, and do not start them at boot any more.', 'sudo systemctl disable --now chaicart\nsudo systemctl disable --now chaicart@8001 chaicart@8002'],
        ['Delete the unit files, and tell systemd.', 'sudo rm -f /etc/systemd/system/chaicart.service /etc/systemd/system/chaicart@.service\nsudo systemctl daemon-reload'],
        ['Delete the two practice folders.', 'cd ~/shop\nrm -rf app-8001 app-8002 chaicart@.service'],
        ['Check. The list must be empty.', "systemctl list-units --all 'chaicart*'"]]),
      e('small-tools', 'server', 'Small programs from apt', ['1-8', '2-1', '4-3', '4-6', '4-7', '6-3', '7-8'], '`tree`, `ipcalc`, `shellcheck`, `jq`, `python3-venv`, `make` and `zip`.', [
        ['Remove the ones that you do not need. Read the list before you answer `y`.', 'sudo apt purge tree ipcalc shellcheck jq python3-venv make zip'],
        ['Remove what was installed only for them. Read this list too.', 'sudo apt autoremove']], 'They are tiny and harmless. Later stages use `jq`, `python3-venv` and `make`, so remove them only at the very end.'),
      e('ssh-key', 'server', 'The SSH key', ['1-11', '3-5'], 'Two files in `~/.ssh`, and one line in `authorized_keys`.', [
        ['Is the key on GitHub? Then first delete it there. See "Things on the internet" below.'],
        ['Look at the end of the key. It must say `chaicart practice`, or be the one that you made for this course.', 'cat ~/.ssh/id_ed25519.pub'],
        ['Take the key out of the list of allowed keys.', "sed -i '/chaicart practice$/d' ~/.ssh/authorized_keys"],
        ['Delete both files of the key.', 'rm ~/.ssh/id_ed25519 ~/.ssh/id_ed25519.pub'],
        ['Forget the servers that you visited.', 'ssh-keygen -R localhost\nssh-keygen -R github.com']], 'A deleted key never comes back. Do you use it to log in somewhere else? Then keep it.'),
      e('ssh-server', 'server', 'The SSH server (only with WSL)', ['1-11'], 'The program `openssh-server`, if you installed it yourself in the lesson.', [
        ['Stop it first. Removing the program alone leaves it running until the next restart.', 'sudo systemctl disable --now ssh ssh.socket'],
        ['Remove it. The command `ssh`, with which you visit other servers, stays.', 'sudo apt purge openssh-server'],
        ['Check. Both lines must say "inactive".', 'systemctl is-active ssh ssh.socket']], '**Not with Vagrant, Multipass or a rented server.** There SSH is the door through which you come in. Without it you are locked out.'),
      e('cron', 'server', 'Timed jobs (cron)', ['1-12', '4-7', '14-3', '15-9'], 'Lines in your crontab that start scripts again and again.', [
        ['See your jobs.', 'crontab -l'],
        ['Open the list. Delete the lines with `backup.sh`, `healthcheck.py`, `bin/health` and `drift.py`. Save.', 'crontab -e'],
        ['Is every line from this course? Then you can delete the whole list in one step.', 'crontab -r'],
        ['Delete the log files and backups that the jobs wrote.', 'rm -f ~/health.log\nrm -rf ~/backup ~/shop/backup /tmp/restore']], 'Do this **before** you delete the scripts. Else cron tries to start them, and fails, every few minutes.'),
      e('server-hosts', 'server', 'The name chaicart.test on the server', ['2-3'], 'One line in `/etc/hosts` of the server.', [
        ['Delete the line. A copy of the old file stays as `/etc/hosts.bak`.', "sudo sed -i.bak '/chaicart\\.test/d' /etc/hosts"],
        ['Check. This must print nothing.', 'getent hosts chaicart.test']]),
      e('ufw', 'server', 'The firewall', ['2-5', '11-6'], 'Rules for ports, and a firewall that is switched on.', [
        ['See the rules.', 'sudo ufw status numbered'],
        ['Switch it off and delete all rules. It keeps a copy of the old ones.', 'sudo ufw reset'],
        ['Check. It must say "inactive".', 'sudo ufw status']], 'Only for a practice server. A server that people can reach from the internet should keep its firewall.'),
      e('nginx', 'server', 'Nginx, its pages and the certificate', ['2-6', '2-7', '2-8', '6-8', '8-5', '8-6', '13-7'], 'The program, site settings, `/var/www/chaicart`, `/srv/shop`, and a practice certificate.', [
        ['Only the ChaiCart sites, and keep Nginx? Delete the settings and load it again.', 'sudo rm -f /etc/nginx/sites-enabled/chaicart /etc/nginx/sites-available/chaicart\nsudo rm -f /etc/nginx/conf.d/shop.conf /etc/nginx/conf.d/live.conf\nsudo nginx -t && sudo systemctl reload nginx'],
        ['Or remove the whole program with its settings.', 'sudo systemctl disable --now nginx\nsudo apt purge nginx nginx-common'],
        ['Delete the pages.', 'sudo rm -rf /var/www/chaicart /srv/shop'],
        ['Delete the practice certificate and its key.', 'sudo rm -f /etc/ssl/certs/chaicart.crt /etc/ssl/private/chaicart.key']]),
      e('apache', 'server', 'Apache', ['2-9'], 'A second web server on port 8081.', [
        ['Stop it.', 'sudo systemctl disable --now apache2'],
        ['Remove the program with its settings.', 'sudo apt purge apache2 apache2-bin apache2-data apache2-utils'],
        ['Is a folder left? Delete it.', 'sudo rm -rf /etc/apache2']]),
      e('postgres', 'server', 'PostgreSQL and the databases', ['2-10', '2-11'], 'The databases `shop` and `shop_test`, and the roles `reporter` and your own.', [
        ['Delete the two practice databases.', 'dropdb --if-exists shop_test\ndropdb --if-exists shop'],
        ['Delete the roles.', 'sudo -u postgres dropuser --if-exists reporter\nsudo -u postgres dropuser --if-exists "$USER"'],
        ['Do you also want to remove the program? Look at the list, then answer `y`. It asks if it may delete the data. Choose **Yes** only if no other database is in there.', "sudo apt purge 'postgresql*'"],
        ['Delete the backup files of the lessons.', 'rm -f ~/shop/shop-backup.sql']], 'A deleted database is gone. `psql -l` shows you all of them first.'),
      e('redis', 'server', 'Redis', ['2-12'], 'A cache that runs in the background.', [
        ['Stop it.', 'sudo systemctl disable --now redis-server'],
        ['Remove it with its data.', 'sudo apt purge redis-server redis-tools']])] },

    { id: 'git', title: 'Single steps: Git and scripts', text: 'Run these inside the practice server.', items: [
      e('git', 'server', 'Git settings and repositories', ['3-1', '3-2', '3-3', '3-4', '3-7'], 'Your name in the Git settings, and a hidden folder `.git` in `~/shop`.', [
        ['See your settings.', 'git config --global --list'],
        ['Delete the ones from the lesson.', 'git config --global --unset user.name\ngit config --global --unset user.email\ngit config --global --unset init.defaultBranch'],
        ['Do you want the files, but no Git history? Delete only the hidden folder.', 'cd ~/shop\nrm -rf .git']], 'Deleting `.git` deletes the whole history. First check that everything is on GitHub: `git status` and `git log origin/main..main` must show nothing open.'),
      e('gh', 'server', 'The program gh, and copies of the repository', ['3-5', '3-6', '6-2', '6-3'], 'You are signed in to GitHub on the server, and there are some extra folders.', [
        ['Sign out. This deletes the saved key of `gh` from the server.', 'gh auth logout'],
        ['Remove the program.', 'sudo apt purge gh'],
        ['Delete the second copy of the repository, the practice remote and other leftovers.', 'rm -rf ~/chaicart-copy ~/chaicart.git ~/protect-main.json /tmp/pkg'],
        ['On the GitHub page: open **Settings**, **Applications**, **Authorized OAuth Apps**. Choose GitHub CLI and **Revoke**.']]),
      e('venv', 'server', 'Python packages', ['4-7', '15-1'], 'A folder `.venv` with all packages in it. Nothing was installed outside of it.', [
        ['Leave the environment, if the prompt starts with `(.venv)`.', 'deactivate'],
        ['Delete the folder. That uninstalls all its packages at once.', 'rm -rf ~/shop/.venv ~/shop/forecast/.venv'],
        ['Delete the downloads that pip keeps.', 'rm -rf ~/.cache/pip']], 'You can build it again at any time from `requirements.txt`.'),
      e('shop', 'server', 'All practice files', ['1-1', '1-2', '1-10', '4-1', '4-2', '4-4', '4-5', '13-2', '13-3', '13-4'], 'The folder `~/shop` and some small folders next to it.', [
        ['Do you only want fresh practice files? Run the setup again. It writes menu, orders and log new, and leaves your other files. With WSL or Multipass the file is `~/setup.sh`.', 'bash /vagrant/setup.sh'],
        ['Do you want to delete all? Look first, and save what you need.', 'ls -la ~ ~/shop'],
        ['Then delete the folders.', 'cd ~\nrm -rf shop your-name fresh\nrm -f bigfile']], 'First do the steps for cron, services and Docker. They use files in this folder.')] },

    { id: 'docker', title: 'Single steps: Docker', text: 'Run these inside the practice server. Containers, images and volumes are three different things, and each one must be deleted.', items: [
      e('containers', 'server', 'Containers, volumes and networks of the lessons', ['5-1', '5-2', '5-3', '5-4', '5-5', '5-6', '5-7', '5-8', '6-5', '6-7', '6-8', '6-9', '10-1', '10-2', '10-3', '10-4', '10-5', '10-6', '10-7', '10-8', '10-9', '13-1', '13-5'], 'The Compose shop with its database and monitoring, and single containers such as `web`, `api`, `db` and `registry`.', [
        ['Stop the shop from the Compose file. `-v` also deletes its database.', 'cd ~/shop\ndocker compose down -v --remove-orphans'],
        ['See what is left, also stopped ones.', 'docker ps -a'],
        ['Delete the single containers from the lessons. "No such container" is fine.', 'docker rm -f web api db shop registry jenkins demo try'],
        ['Delete the volumes and the network.', 'docker volume rm shop-data jenkins-home\ndocker network rm shop-net'],
        ['Check. Only things that you know should be left.', 'docker ps -a\ndocker volume ls\ndocker network ls']], 'A deleted volume means deleted data.'),
      e('images', 'server', 'Images: free the disk space', ['5-3', '5-4', '5-8', '6-5', '6-7', '9-3', '11-5', '14-5', '15-6'], 'Often several GB of images and build cache.', [
        ['See what needs the space.', 'docker system df\ndocker image ls'],
        ['Delete single images by name.', 'docker rmi chaicart:1.0 chaicart:1.1'],
        ['Is Docker here only for this course? Delete all images, networks and build cache that no container uses.', 'docker system prune -a'],
        ['Delete all volumes that no container uses.', 'docker volume prune -a']], '`docker volume prune -a` deletes the data of **every** project that is not running now. Read `docker volume ls` first.'),
      e('docker-app', 'server', 'Uninstall Docker', ['5-1'], 'The program, the group `docker`, and a big folder in `/var/lib`.', [
        ['First delete the cluster of Stage 9, if you made one.', 'k3d cluster delete chai'],
        ['Take yourself out of the group.', 'sudo gpasswd -d "$USER" docker'],
        ['Remove the programs.', 'sudo apt purge docker.io docker-buildx docker-compose-v2 containerd runc\nsudo apt autoremove'],
        ['Delete all images, containers and volumes that are left.', 'sudo rm -rf /var/lib/docker /var/lib/containerd ~/.docker'],
        ['Log out and in again. This command must not be found any more.', 'docker --version']], 'This deletes the data of **all** containers on this server.')] },

    { id: 'cloud', title: 'Single steps: cloud, Terraform and Ansible', text: 'The lessons use a pretend cloud in a container. It cannot cost money. Only a real account can.', items: [
      e('terraform', 'server', 'Terraform', ['8-1', '8-2', '8-3', '8-4'], 'The program, a package list from HashiCorp, and the project folders `infra`, `network` and `platform` with state files.', [
        ['Is the pretend cloud already gone? Then there is nothing to destroy. Go on with "Delete the project folders".'],
        ['Tell Terraform to use the pretend cloud.', 'export AWS_PROFILE=local'],
        ['Delete what the first project built. Read the list, then answer `yes`. "No changes" or "0 destroyed" is fine too.', 'cd ~/shop/infra\nterraform destroy'],
        ['The same for the network.', 'cd ~/shop/network\nterraform destroy'],
        ['The same for the project with the module. Did you also build `prod`? Then do it there too.', 'cd ~/shop/platform/dev\nterraform destroy'],
        ['The bucket with the state file was made by hand, so Terraform does not delete it. In the pretend cloud it goes away with the container. In a real account, empty it and delete it on the S3 page.'],
        ['Delete the project folders, and the pipeline for them.', 'cd ~/shop\nrm -rf infra network platform\nrm -f .github/workflows/terraform.yml'],
        ['Remove the program and its package list.', 'sudo apt purge terraform\nsudo rm -f /etc/apt/sources.list.d/hashicorp.list /usr/share/keyrings/hashicorp-archive-keyring.gpg\nsudo apt update'],
        ['Delete the downloads of Terraform.', 'rm -rf ~/.terraform.d']], '**Real account?** Never delete the folder before `terraform destroy`. Without the state file, Terraform does not know any more what it built, and you pay for it.'),
      e('aws-local', 'server', 'The pretend AWS and the program aws', ['7-1', '7-2', '7-3', '7-4', '7-5', '7-6', '7-7', '7-8', '7-9', '7-10', '15-10'], 'The container `cloud`, a profile `local` in `~/.aws`, and the program `aws`.', [
        ['Delete the pretend cloud. Everything that you built in it is gone with it.', 'docker rm -f cloud\ndocker rmi motoserver/moto:5.2.7'],
        ['Forget the profile in this terminal.', 'unset AWS_PROFILE'],
        ['See your profiles.', 'cat ~/.aws/config'],
        ['Is `local` the only one? Delete the folder.', 'rm -r ~/.aws'],
        ['Do you have other profiles too? Open both files, and delete only the parts `[profile local]` and `[local]`.', 'nano ~/.aws/config ~/.aws/credentials'],
        ['Remove the program.', 'sudo snap remove --purge aws-cli']], 'The folder `~/.aws` can also hold the keys of a real account. Look before you delete.'),
      e('ansible', 'server', 'Ansible and what the playbooks made', ['8-5', '8-6'], 'The program, the folder `servers`, and files that the playbooks wrote.', [
        ['Delete the files that the playbooks wrote.', 'sudo rm -rf /srv/shop\nsudo rm -f /etc/nginx/conf.d/shop.conf /etc/chaicart.env /etc/shop.conf'],
        ['Is Nginx still there? Load it again. Or remove it, see above.', 'sudo nginx -t && sudo systemctl reload nginx'],
        ['Delete the project folder. The password file for the vault is in it.', 'rm -rf ~/shop/servers ~/.ansible'],
        ['Remove the program.', 'sudo apt purge ansible ansible-core\nsudo apt autoremove']], 'Ansible has no "undo". Removing a task from a playbook does not remove its result from the server.')] },

    { id: 'k8s', title: 'Single steps: Kubernetes, security and AI', text: 'Run these inside the practice server.', items: [
      e('k3d', 'server', 'The cluster, kubectl, k3d and helm', ['9-1', '9-2', '9-3', '9-4', '9-5', '9-6', '9-7', '9-8', '9-9', '9-10', '9-11', '13-6', '15-8'], 'The cluster `chai` with all its pods, and three programs in `/usr/local/bin`.', [
        ['Do you only need the computer for something else? Stop the cluster. `k3d cluster start chai` brings it back.', 'k3d cluster stop chai'],
        ['Delete the cluster with everything in it, also Argo CD, databases and secrets.', 'k3d cluster delete chai'],
        ['Check. The list must be empty.', 'k3d cluster list'],
        ['Delete the images of k3d. They need about 500 MB.', 'docker rmi rancher/k3s:v1.37.4-k3s1 ghcr.io/k3d-io/k3d-proxy:5.9.0 ghcr.io/k3d-io/k3d-tools:5.9.0'],
        ['Delete the three programs.', 'sudo rm -f /usr/local/bin/k3d /usr/local/bin/kubectl /usr/local/bin/helm'],
        ['Delete their settings and downloads.', 'rm -rf ~/.kube ~/.config/k3d ~/.config/helm ~/.cache/helm ~/.local/share/helm'],
        ['Delete the files that you downloaded. The folder `k8s` and the file `k3d.yaml` stay. They are your own work.', 'cd ~/shop\nrm -rf k3d kubectl kubectl.sha256 helm-v4.3.3-linux-amd64.tar.gz linux-amd64']], 'Do you use another cluster, for example at work? Then keep `~/.kube`. Its addresses and keys are in there.'),
      e('security', 'server', 'Security tools, SSH rules and fail2ban', ['11-2', '11-3', '11-6'], 'A Git hook, a safe called `bao`, stricter SSH rules, and `fail2ban`.', [
        ['Switch off the Git hook.', 'cd ~/shop\ngit config --unset core.hooksPath'],
        ['Delete the safe.', 'docker rm -f bao'],
        ['Take back the SSH rules. The test must print nothing before SSH loads them.', 'sudo rm -f /etc/ssh/sshd_config.d/10-chaicart.conf\nsudo sshd -t && sudo systemctl reload ssh'],
        ['Remove fail2ban with its settings.', 'sudo systemctl disable --now fail2ban\nsudo apt purge fail2ban\nsudo rm -rf /etc/fail2ban'],
        ['Open a **second** terminal, and check that you can still log in. Close the first one only after that.']], 'Only for a practice server. On a real server these rules protect you.'),
      e('ollama', 'server', 'The AI model', ['12-1', '12-2', '12-3', '12-4', '12-5', '12-6'], 'The container `ollama`, and a volume with models. Together several GB.', [
        ['Delete the container.', 'docker rm -f ollama'],
        ['Delete the models. This frees the most space.', 'docker volume rm ollama'],
        ['Delete the image.', 'docker rmi ollama/ollama:0.40.26'],
        ['Look how much space you have now.', 'df -h /']])] },

    { id: 'go', title: 'Single steps: Go', text: 'Run these inside the practice server.', items: [
      e('go', 'server', 'Go', ['14-1', '14-2', '14-3', '14-4', '14-5'], 'The folder `/usr/local/go`, one line in `~/.profile`, and small projects.', [
        ['Delete the timed job with `bin/health` first.', 'crontab -e'],
        ['Empty the storage of Go, as long as the program is still there.', 'go clean -cache -modcache'],
        ['Delete Go.', 'sudo rm -rf /usr/local/go'],
        ['Delete the line in your profile.', "sed -i '\\|/usr/local/go/bin|d' ~/.profile"],
        ['Delete the projects and the finished program.', 'rm -rf ~/health ~/menu ~/try ~/go\nrm -f ~/bin/health ~/health.log'],
        ['Log out and in again. This command must not be found any more.', 'go version']])] },

    { id: 'mlops', title: 'Single steps: MLOps', text: 'Run these inside the practice server.', items: [
      e('mlops', 'server', 'The sales forecast', ['15-1', '15-2', '15-3', '15-4', '15-5', '15-6', '15-7', '15-8', '15-9', '15-10'], 'The folder `forecast` with packages, data versions and the lab book, and `~/dvcstore`.', [
        ['Stop MLflow, if it still runs: press Ctrl+C in its terminal.'],
        ['Delete the timed job with `drift.py`.', 'crontab -e'],
        ['Is the model on your cluster? Delete it there.', 'kubectl delete deployment,service forecast'],
        ['Delete the container and the images.', 'docker rm -f forecast\ndocker rmi forecast:1.0 forecast:1.1'],
        ['Leave the Python environment, if the prompt starts with `(.venv)`.', 'deactivate'],
        ['Delete the project with all packages, and the storage of DVC.', 'rm -rf ~/shop/forecast ~/dvcstore /tmp/model'],
        ['Was the project in Git? Save the change. The old versions stay in the history.', 'cd ~/shop\ngit add -A\ngit commit -m "Remove the forecast project"']], 'Do you want to show this project in your portfolio? Then push it to GitHub first, and delete only the copy on the server.')] },

    { id: 'web', title: 'Things on the internet', text: 'Deleting your server or your laptop files does not delete these.', items: [
      e('github', 'web', 'GitHub: key, repository and images', ['3-5', '6-1', '6-2', '6-5', '6-6', '13-2'], 'An SSH key, your repository with its pipelines and secrets, and images.', [
        ['The key: click your picture, then **Settings**, **SSH and GPG keys**. Find the key from this course and choose **Delete**.'],
        ['The repository: open it, then **Settings**, **General**. At the bottom is the **Danger Zone**. Choose **Delete this repository** and follow the questions. Its pipelines, rules and secrets go with it.'],
        ['The images: open your profile, **Packages**, the image, **Package settings**. Choose **Delete this package**.'],
        ['Do you only want fewer e-mails from pipelines? Then delete nothing. Open **Settings**, **Notifications**, **Actions**.']], 'Your repository is the proof of your work for a job. Think twice before you delete it. You can also make it private.'),
      e('dockerhub', 'web', 'Docker Hub', ['5-1', '5-8'], 'Only if you made a free account and pushed an image.', [
        ['Sign out on the server.', 'docker logout'],
        ['On the Docker Hub page, open your repository, then its **Settings**, and delete it.']]),
      e('aws-real', 'web', 'A real AWS account', ['7-1', '7-10', '15-10'], 'Only if you opened one. The course does not need it.', [
        ['Sign in, and look at **Billing and Cost Management**. What costs money now?'],
        ['Delete what you built, in the order of Stage 7, lesson 10. Run `leftovers.sh` for **each** region that you used. The result must be empty.'],
        ['Look at the bill again after two days. Nothing new may appear.'],
        ['Delete access keys that you do not need: **IAM**, **Users**, your user, **Security credentials**.'],
        ['You do not need the account any more? Sign in as the root user, open **Account**, and choose **Close account**.']], '**This can cost money.** Closing the account does not cancel the bill for what you already used. You can open it again for 90 days.')] },

    { id: 'app', title: 'This website', text: 'ChaiOps installs nothing. It only saves your progress in this browser.', items: [
      e('progress', 'laptop', 'Delete your progress in ChaiOps', [], 'Lessons done, flashcards, notes, resume and portfolio texts.', [
        ['Do you want to keep a copy? Open **Settings** in ChaiOps and export your progress to a file.'],
        ['In **Settings**, use the button that deletes the progress.'],
        ['Delete files that you saved from here, for example PDFs in your Downloads folder.']], 'There is no copy on a server. Without the file, the progress cannot come back.')] }
  ];
  // [title, address, date when it was opened and read]
  DQ.undoLinks = [
    ['VS Code: uninstall', 'https://code.visualstudio.com/docs/setup/uninstall'],
    ['Vagrant: uninstall', 'https://developer.hashicorp.com/vagrant/docs/installation/uninstallation'],
    ['VirtualBox: installation and removal', 'https://www.virtualbox.org/manual/topics/installation.html'],
    ['WSL: basic commands', 'https://learn.microsoft.com/en-us/windows/wsl/basic-commands'],
    ['Multipass: documentation', 'https://canonical.com/multipass/docs/'],
    ['Docker Engine on Ubuntu: uninstall', 'https://docs.docker.com/engine/install/ubuntu/'],
    ['Go: manage and uninstall', 'https://go.dev/doc/manage-install'],
    ['GitHub: delete a repository', 'https://docs.github.com/en/repositories/creating-and-managing-repositories/deleting-a-repository'],
    ['AWS: close an account', 'https://docs.aws.amazon.com/accounts/latest/reference/manage-acct-closing.html']
  ];
  DQ.undoWhere = { server: 'In the practice server', laptop: 'On your own computer', web: 'On the internet' };
  DQ.undoFor = id => DQ.undo.flatMap(g => g.items).filter(x => x.lessons.includes(id));
})();
