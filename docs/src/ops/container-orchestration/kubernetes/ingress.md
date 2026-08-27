---
title: K8s-Ingress
---

### 是什么

Ingress 是 Kubernetes 里用来定义 HTTP/HTTPS（七层，L7） 路由规则的一种资源。它本身不转发流量，只描述“哪个域名、哪个路径”应该转发到哪个 Service；真正按这些规则转发请求的是 Ingress Controller（如 Nginx Ingress、Traefik）。

### 解决什么问题

Ingress 解决的是集群外部访问多个服务的统一入口和路由问题：  

- 不用为每个应用单独暴露一个 LoadBalancer 或 NodePort，只需一个对外入口（一个 LB 或一个域名）。  
- 通过域名 + 路径把外部请求分到不同的 Service（如 `a.example.com` → 前端，`a.example.com/api` → 后端），并可做 TLS 终止、虚拟主机等。

流量路径：用户 → Ingress Controller（按 Ingress 规则）→ Service → Pod。

### 如何使用

1. 确保已安装 Ingress Controller（如 Nginx Ingress）：
   1. `kubectl get pods -n ingress-nginx`
2. 创建后端 Service 和 Deployment（若还没有），再写 Ingress 规则：
   1. `apiVersion: networking.k8s.io/v1 kind: Ingress metadata:  name: my-ingress spec:  ingressClassName: nginx  rules:  - host: app.example.com    http:      paths:      - path: /        pathType: Prefix        backend:          service:            name: frontend            port:              number: 80  - host: api.example.com    http:      paths:      - path: /        pathType: Prefix        backend:          service:            name: backend            port:              number: 8080`
3. 应用并查看：
   1. `kubectl apply -f ingress.yaml kubectl get ingress kubectl describe ingress my-ingress`
