---
title: K8s-亲和力
---

# 亲和力

### 是什么

亲和力让 Pod 更倾向（或必须）被调度到满足某些条件的节点上，或与某些 Pod 在同一个/不同节点（或拓扑域）内。

### 常见类型

- 节点亲和（nodeAffinity）：按节点标签选择节点，如“必须或优先在带 `disk=ssd` 的节点上”。  
- Pod 亲和（podAffinity）：与某类 Pod 在同一节点或同一拓扑域（如同一可用区）。  
- Pod 反亲和（podAntiAffinity）：与某类 Pod 不要在同一节点/同一域，用于打散或隔离（如把同一 Deployment 的副本分散到不同节点）。

### 与污点/容忍的区别

- 污点与容忍：节点“拒绝”或“放行”，是能不能调度上去。  
- 亲和力：表达偏好或硬性条件，是更想/必须调度到哪类节点或和谁在一起。

### 如何使用

1. 节点亲和（必须调度到带某标签的节点）：
   1. `spec:  affinity:    nodeAffinity:      requiredDuringSchedulingIgnoredDuringExecution:        nodeSelectorTerms:        - matchExpressions:          - key: disk            operator: In            values:            - ssd`
2. 节点亲和（优先，不强制）：
   1. `spec:  affinity:    nodeAffinity:      preferredDuringSchedulingIgnoredDuringExecution:      - weight: 100        preference:          matchExpressions:          - key: disk            operator: In            values:            - ssd`
3. Pod 反亲和（尽量不和同标签 Pod 同节点）：
   1. `spec:  affinity:    podAntiAffinity:      preferredDuringSchedulingIgnoredDuringExecution:      - weight: 100        podAffinityTerm:          labelSelector:            matchLabels:              app: nginx          topologyKey: kubernetes.io/hostname`
4. 先给节点打标签：
   1. `kubectl label nodes node1 disk=ssd kubectl get nodes --show-labels`
