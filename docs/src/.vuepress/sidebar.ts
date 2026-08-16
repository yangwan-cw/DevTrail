import { sidebar } from "vuepress-theme-hope";

export const zhSidebar = sidebar({
  "/": false,
  "/about/": false,
  "/login/": false,
  "/articles/": [
    "",
    {
      text: "IDEA",
      prefix: "IDEA/",
      collapsible: true,
      expanded: true,
      children: [
        "idea-tips",
        "production-debugging",
        "close-port"
      ],
    },
    {
      text: "故障日记",
      prefix: "heisenbug/",
      collapsible: true,
      expanded: true,
      children: [
        "curl-broken",
      ],
    },
    {
      text: "3D",
      prefix: "3d/",
      collapsible: true,
      expanded: true,
      children: [
        "blender/00-入门",
        "blender/01-操作",
        "blender/02-建模操作",
        "blender/03-第一性原理",
        "blender/04-窗口",
        "blender/05-游标和原点",
        "blender/06-坐标系和轴心点",
      ],
    },
  ],
  "/roadmap/": [
    "",
  ],
  "/algorithms/": [
    "",
  ],
  "/projects/": [
    "",
    {
      text: "平台与系统",
      prefix: "platform-system/",
      collapsible: true,
      expanded: true,
      children: [
        "flowx",
      ],
    },
  ],
  "/product/": [
    "",
  ],
  "/team/": [
    "",
  ],
  "/architecture/": [
    "",
  ],
  "/database/": [
    "",
  ],
  "/middleware/": [
    "",
    {
      text: "消息队列",
      icon: "messages-square",
      prefix: "message-queue/",
      collapsible: true,
      expanded: false,
      children: [
        "rabbitmq",
        "rocketmq",
        "kafka",
      ],
    },
  ],
  "/ops/": [
    "",
    {
      text: "软件安装",
      collapsible: true,
      expanded: false,
      children: [
        "software-installation/docker-ubuntu-22-04",
        "software-installation/git-linux",
        "software-installation/jenkins-linux",
        "software-installation/mysql-linux",
        "software-installation/rabbitmq-linux",
        "software-installation/elk-linux",
        "software-installation/mise-linux",
        "software-installation/vmware-workstation-pro",
      ],
    },
    {
      text: "Linux",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/linux",
        "system-basics/linux-docker-log-disk-cleanup",
        "system-basics/linux-time-sync",
      ],
    },
    {
      text: "Docker",
      collapsible: true,
      expanded: false,
      children: [
        "container-orchestration/docker",
      ],
    },
    {
      text: "Kubernetes",
      collapsible: true,
      expanded: false,
      children: [
        "container-orchestration/kubernetes",
        "container-orchestration/kubernetes-operator",
      ],
    },
    {
      text: "OpenShift",
      collapsible: true,
      expanded: false,
      children: [
        "container-orchestration/openshift",
      ],
    },
    {
      text: "Azure",
      collapsible: true,
      expanded: false,
      children: [
        "container-orchestration/virtualization-cloud/azure",
      ],
    },
    {
      text: "VMware vSphere",
      collapsible: true,
      expanded: false,
      children: [
        "container-orchestration/virtualization-cloud/vmware-vsphere",
      ],
    },
    {
      text: "Ansible",
      collapsible: true,
      expanded: false,
      children: [
        "automation-delivery/automation-ops/ansible",
      ],
    },
    {
      text: "Jenkins",
      collapsible: true,
      expanded: false,
      children: [
        "automation-delivery/ci-cd/jenkins",
      ],
    },
    {
      text: "Terraform",
      collapsible: true,
      expanded: false,
      children: [
        "automation-delivery/infrastructure-as-code/terraform",
      ],
    },
    {
      text: "Git",
      collapsible: true,
      expanded: false,
      children: [
        "automation-delivery/version-control/git",
      ],
    },
    {
      text: "Puppet",
      collapsible: true,
      expanded: false,
      children: [
        "automation-delivery/automation-ops/puppet",
      ],
    },
    {
      text: "Chef",
      collapsible: true,
      expanded: false,
      children: [
        "automation-delivery/automation-ops/chef",
      ],
    },
    {
      text: "Nginx",
      collapsible: true,
      expanded: false,
      children: [
        "service-gateway/nginx",
        "service-gateway/reverse-proxy",
        "service-gateway/https-tls",
      ],
    },
    {
      text: "Caddy",
      collapsible: true,
      expanded: false,
      children: [
        "service-gateway/caddy",
      ],
    },
    {
      text: "HAProxy",
      collapsible: true,
      expanded: false,
      children: [
        "service-gateway/haproxy",
        "service-gateway/load-balancing",
        "service-gateway/high-availability",
      ],
    },
    {
      text: "Keepalived",
      collapsible: true,
      expanded: false,
      children: [
        "service-gateway/keepalived",
        "service-gateway/high-availability",
      ],
    },
    {
      text: "DNS",
      collapsible: true,
      expanded: false,
      children: [
        "service-gateway/dns",
      ],
    },
    {
      text: "MySQL",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/database-ops/mysql",
        "system-basics/database-ops/mysql-workbench",
      ],
    },
    {
      text: "PostgreSQL",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/database-ops/postgresql",
        "system-basics/database-ops/pgadmin",
      ],
    },
    {
      text: "Wireshark",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/network/wireshark",
      ],
    },
    {
      text: "Nmap",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/network/nmap",
      ],
    },
    {
      text: "PuTTY",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/network/putty",
      ],
    },
    {
      text: "SecureCRT",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/network/securecrt",
      ],
    },
    {
      text: "Veeam Backup",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/storage-backup/veeam-backup",
      ],
    },
    {
      text: "ACL",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/permission-security/acl",
      ],
    },
    {
      text: "Burp Suite",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/permission-security/burp-suite",
      ],
    },
    {
      text: "Fail2ban",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/permission-security/fail2ban",
      ],
    },
    {
      text: "Metasploit",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/permission-security/metasploit",
      ],
    },
    {
      text: "OpenVAS",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/permission-security/openvas",
      ],
    },
    {
      text: "Snort",
      collapsible: true,
      expanded: false,
      children: [
        "system-basics/permission-security/snort",
      ],
    },
    {
      text: "Prometheus",
      collapsible: true,
      expanded: false,
      children: [
        "observability-troubleshooting/monitoring/prometheus",
      ],
    },
    {
      text: "Zabbix",
      collapsible: true,
      expanded: false,
      children: [
        "observability-troubleshooting/monitoring/zabbix",
      ],
    },
    {
      text: "Nagios",
      collapsible: true,
      expanded: false,
      children: [
        "observability-troubleshooting/monitoring/nagios",
      ],
    },
    {
      text: "Grafana",
      collapsible: true,
      expanded: false,
      children: [
        "observability-troubleshooting/visualization/grafana",
      ],
    },
    {
      text: "ELK Stack",
      collapsible: true,
      expanded: false,
      children: [
        "observability-troubleshooting/logging/elk-stack",
      ],
    },
    {
      text: "Graylog",
      collapsible: true,
      expanded: false,
      children: [
        "observability-troubleshooting/logging/graylog",
      ],
    },
    {
      text: "New Relic",
      collapsible: true,
      expanded: false,
      children: [
        "observability-troubleshooting/apm/new-relic",
      ],
    },
    {
      text: "AppDynamics",
      collapsible: true,
      expanded: false,
      children: [
        "observability-troubleshooting/apm/appdynamics",
      ],
    },
    {
      text: "故障排查",
      collapsible: true,
      expanded: false,
      children: [
        "observability-troubleshooting/troubleshooting",
      ],
    },
  ],
});

export const enSidebar = sidebar({
  "/en/": false,
  "/en/about/": false,
  "/en/login/": false,
  "/en/articles/": [
    "",
  ],
  "/en/roadmap/": [
    "",
  ],
  "/en/algorithms/": [
    "",
  ],
  "/en/projects/": [
    "",
  ],
  "/en/product/": [
    "",
  ],
  "/en/team/": [
    "",
  ],
  "/en/architecture/": [
    "",
  ],
  "/en/database/": [
    "",
  ],
  "/en/middleware/": [
    "",
  ],
  "/en/ops/": [
    "",
  ],
});

export default zhSidebar;
