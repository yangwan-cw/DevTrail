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
  ],
  "/ops/": [
    "",
    {
      text: "系统基础",
      prefix: "system-basics/",
      collapsible: true,
      expanded: true,
      children: [
        "linux",
        "network/",
        "storage-backup/",
        "permission-security/",
        "database-ops/",
      ],
    },
    {
      text: "容器与编排",
      prefix: "container-orchestration/",
      collapsible: true,
      expanded: true,
      children: [
        "docker",
        "kubernetes",
        "kubernetes-operator",
        "openshift",
      ],
    },
    {
      text: "自动化与交付",
      prefix: "automation-delivery/",
      collapsible: true,
      expanded: true,
      children: [
        "ci-cd/jenkins",
        "automation-ops/ansible",
        "infrastructure-as-code/terraform",
        "automation-ops/puppet",
        "automation-ops/chef",
        "version-control/git",
      ],
    },
    {
      text: "服务、代理与高可用",
      prefix: "service-gateway/",
      collapsible: true,
      expanded: true,
      children: [
        "nginx",
        "caddy",
        "haproxy",
        "keepalived",
        "reverse-proxy",
        "load-balancing",
        "high-availability",
        "https-tls",
        "dns",
      ],
    },
    {
      text: "可观测与排障",
      prefix: "observability-troubleshooting/",
      collapsible: true,
      expanded: true,
      children: [
        {
          text: "监控",
          prefix: "monitoring/",
          collapsible: true,
          expanded: true,
          children: [
            "",
            "prometheus",
            "zabbix",
            "nagios",
          ],
        },
        {
          text: "可视化",
          prefix: "visualization/",
          collapsible: true,
          expanded: true,
          children: [
            "",
            "grafana",
          ],
        },
        {
          text: "日志",
          prefix: "logging/",
          collapsible: true,
          expanded: true,
          children: [
            "",
            "elk-stack",
            "graylog",
          ],
        },
        {
          text: "APM",
          prefix: "apm/",
          collapsible: true,
          expanded: true,
          children: [
            "",
            "new-relic",
            "appdynamics",
          ],
        },
        "troubleshooting",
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
