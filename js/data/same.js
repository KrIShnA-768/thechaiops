/* "Same job, other names": which tool or service does the same job at AWS, Azure, Google Cloud and elsewhere.
   One row: [job, what this course uses, AWS, Azure, Google Cloud, other common tools]. '-' means: no direct match, or not worth learning first.
   Shown in the lesson, and all together on the page "Study guide" (js/book.js).
   The cloud names were compared with the overview pages of Google and Microsoft on 30 December 2026. */
(function () {
  const DQ = window.DQ;
  DQ.same = {
    '1-4': [['One login for all staff', 'Users and groups on one server', 'IAM Identity Center', 'Microsoft Entra ID', 'Cloud Identity', 'Active Directory, Okta, Keycloak']],
    '1-11': [['Reach a server without an open SSH door', 'SSH with a key', 'Systems Manager Session Manager', 'Azure Bastion', 'IAP TCP forwarding', 'A VPN, Teleport']],
    '1-12': [['Start a job at a fixed time', 'cron', 'EventBridge Scheduler', 'Timer in Azure Functions', 'Cloud Scheduler', 'systemd timers, Airflow']],
    '2-3': [['DNS for your own domain', 'dig, /etc/hosts', 'Route 53', 'Azure DNS', 'Cloud DNS', 'Cloudflare']],
    '2-5': [['Firewall rules', 'ufw', 'Security groups', 'Network security groups', 'VPC firewall rules', 'nftables, pfSense']],
    '2-7': [['Share the visitors between servers', 'Nginx', 'Elastic Load Balancing', 'Load Balancer, Application Gateway', 'Cloud Load Balancing', 'HAProxy, Traefik']],
    '2-8': [['Certificates for HTTPS', 'Nginx with a certificate', 'Certificate Manager (ACM)', 'Key Vault certificates', 'Certificate Manager', "Let's Encrypt"]],
    '2-10': [['Database for tables', 'PostgreSQL', 'Amazon RDS', 'Azure Database for PostgreSQL', 'Cloud SQL', 'MySQL, MariaDB, SQL Server']],
    '2-12': [['Fast memory (cache)', 'Redis', 'ElastiCache', 'Azure Managed Redis', 'Memorystore', 'Valkey, Memcached'], ['Queue for messages', 'Redis', 'SQS, SNS', 'Service Bus, Queue Storage', 'Pub/Sub', 'RabbitMQ, Kafka']],
    '3-5': [['Home for Git repositories', 'GitHub', '-', 'Azure Repos', '-', 'GitLab, Bitbucket']],
    '5-1': [['Run a container without your own server', 'Docker on your server', 'Fargate', 'Container Apps', 'Cloud Run', 'Podman (instead of Docker)']],
    '5-8': [['Shelf for images', 'Docker Hub, GitHub', 'ECR', 'Azure Container Registry', 'Artifact Registry', 'Harbor, GitLab']],
    '6-1': [['Pipeline: build and test', 'GitHub Actions', 'CodeBuild, CodePipeline', 'Azure Pipelines', 'Cloud Build', 'GitLab CI, Jenkins']],
    '6-7': [['Bring a new version to the servers', 'GitHub Actions', 'CodeDeploy', 'Azure Pipelines', 'Cloud Deploy', 'Argo CD, Octopus Deploy']],
    '6-8': [['Switches for new functions', 'A setting in the app', 'AppConfig', 'App Configuration', 'Firebase Remote Config', 'LaunchDarkly, Unleash']],
    '7-1': [['Budget with an alarm', 'AWS Budgets', 'AWS Budgets', 'Microsoft Cost Management', 'Budgets in Cloud Billing', 'Infracost']],
    '7-2': [['Who may do what', 'AWS IAM', 'IAM', 'Entra ID with Azure RBAC', 'IAM', '-']],
    '7-3': [['Files in the cloud', 'Amazon S3', 'S3', 'Blob Storage', 'Cloud Storage', 'Ceph, MinIO']],
    '7-4': [['Your own network', 'Amazon VPC', 'VPC', 'Virtual Network', 'VPC', '-']],
    '7-5': [['Server for rent', 'Amazon EC2', 'EC2', 'Virtual Machines', 'Compute Engine', 'Hetzner, DigitalOcean']],
    '7-6': [['More servers when it is busy', 'EC2 Auto Scaling', 'EC2 Auto Scaling', 'Virtual Machine Scale Sets', 'Managed instance groups', '-']],
    '7-7': [['Database that others look after', 'Amazon RDS', 'RDS, Aurora', 'Azure Database for PostgreSQL', 'Cloud SQL', 'Neon, Supabase']],
    '7-8': [['Code without a server', 'AWS Lambda', 'Lambda', 'Azure Functions', 'Cloud Run functions', 'Cloudflare Workers']],
    '7-9': [['Backup for many services', 'Snapshots and copies', 'AWS Backup', 'Azure Backup', 'Backup and DR Service', 'Veeam, Restic']],
    '8-1': [['Write down the infrastructure', 'Terraform', 'CloudFormation, CDK', 'Bicep', 'Infrastructure Manager', 'OpenTofu, Pulumi']],
    '8-3': [['Common place for the Terraform state', 'S3', 'S3', 'Blob Storage', 'Cloud Storage', 'HCP Terraform, GitLab']],
    '8-5': [['Set up the inside of servers', 'Ansible', 'Systems Manager', 'Azure Automation', 'VM Manager', 'Puppet, Chef, Salt']],
    '9-1': [['Kubernetes that others look after', 'k3d on your computer', 'EKS', 'AKS', 'GKE', 'OpenShift, Rancher']],
    '9-9': [['A pod may use a cloud service, without a password', 'Service account', 'EKS Pod Identity', 'Entra Workload ID', 'Workload Identity Federation', '-']],
    '9-11': [['The cluster follows Git', 'Argo CD', 'Argo CD on EKS', 'Flux on AKS', 'Config Sync', 'Flux']],
    '10-2': [['Collect numbers', 'Prometheus', 'CloudWatch', 'Azure Monitor', 'Cloud Monitoring', 'Datadog, Zabbix']],
    '10-4': [['Dashboards', 'Grafana', 'CloudWatch dashboards', 'Azure Managed Grafana', 'Cloud Monitoring dashboards', 'Datadog, Kibana']],
    '10-5': [['Alarm', 'Alertmanager', 'CloudWatch alarms with SNS', 'Azure Monitor alerts', 'Cloud Monitoring alerts', 'PagerDuty, Jira Service Management']],
    '10-6': [['All logs in one place', 'Loki', 'CloudWatch Logs', 'Azure Monitor Logs', 'Cloud Logging', 'Elastic Stack (ELK), Splunk']],
    '10-7': [['Follow one request', 'OpenTelemetry, Jaeger', 'X-Ray', 'Application Insights', 'Cloud Trace', 'Grafana Tempo, Datadog']],
    '11-3': [['Safe for secrets', 'OpenBao', 'Secrets Manager', 'Key Vault', 'Secret Manager', 'HashiCorp Vault']],
    '11-5': [['Look for known holes in images', 'Trivy', 'Inspector', 'Defender for Containers', 'Artifact Analysis', 'Grype, Snyk']],
    '12-1': [['Ready-made language models', 'Ollama', 'Amazon Bedrock', 'Microsoft Foundry', 'Gemini platform (Vertex AI)', 'vLLM, LM Studio']],
    '13-4': [['Tickets and boards', 'GitHub Issues', '-', 'Azure Boards', '-', 'Jira, ServiceNow, GitLab']],
    '15-3': [['The whole way of a model', 'Free single tools', 'SageMaker AI', 'Azure Machine Learning', 'Gemini platform (Vertex AI)', 'Databricks, Kubeflow']],
    '15-5': [['Lab book for models', 'MLflow', 'MLflow on SageMaker AI', 'MLflow in Azure Machine Learning', 'Experiments in the Gemini platform', 'Weights & Biases']],
    '15-6': [['Run a small model cheaply', 'FastAPI in a container', 'Lambda, Fargate', 'Container Apps', 'Cloud Run', 'BentoML']],
    '15-9': [['See when a model gets old', 'Your own script', 'SageMaker Model Monitor', 'Monitoring in Azure Machine Learning', 'Monitoring in the Gemini platform', 'Evidently']]
  };
  DQ.sameHead = ['Job', 'In this course', 'AWS', 'Azure', 'Google Cloud', 'Also common'];
  DQ.sameLinks = [['Compare AWS and Azure services to Google Cloud', 'https://docs.cloud.google.com/docs/get-started/aws-azure-gcp-service-comparison'], ['Azure for AWS professionals', 'https://learn.microsoft.com/en-us/azure/architecture/aws-professional/']];
})();
