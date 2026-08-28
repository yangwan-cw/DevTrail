---
title: K8s-污点与容忍
---

# 污点与容忍

### 污点（Taint）

- 打在节点上，表示“不欢迎某类 Pod 来我这”。  
- 效果：没有对应容忍的 Pod，不会被调度到该节点。

### 容忍（Toleration）

- 写在 Pod 上，表示“我能接受带某污点的节点”。  
- 效果：只有写了匹配的 toleration，Pod 才可能被调度到带该污点的节点。

### 典型用法

- 给 Master 节点打污点，普通业务 Pod 不会上去；只有像系统组件、DaemonSet 等写了相应容忍的才会跑在 Master 上。  
- 把“专用节点”（如 GPU、高 IO）打污点，只让声明了对应容忍的 Pod 使用。

### 如何使用

1. 给节点打污点：
   1. `kubectl taint nodes node1 key=value:NoSchedule kubectl taint nodes node1 node-role.kubernetes.io/master:NoSchedule`
2. 去掉污点：
   1. `kubectl taint nodes node1 key=value:NoSchedule-`
3. 在 Pod 里写容忍：
   1. `spec:  tolerations:  - key: "node-role.kubernetes.io/master"    operator: Exists    effect: NoSchedule  - key: "disk"    operator: Equal    value: "ssd"    effect: NoSchedule`
4. 查看节点污点：
   1. `kubectl describe node <node-name>`
