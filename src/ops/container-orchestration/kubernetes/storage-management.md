---
title: K8s-存储管理
---

## PV 与 PVC

### 是什么

- PV（PersistentVolume）：集群里的一块持久存储，由管理员预置或由 StorageClass 动态创建，可以是云盘、NFS、本地盘等。  
- PVC（PersistentVolumeClaim）：用户对持久存储的申请，声明需要多大容量、什么访问模式等；不关心具体是哪块盘。  
- 关系：集群把 PVC 与某个 PV 绑定后，Pod 通过引用 PVC 使用这块存储；绑定后即固定用该 PV，直到解除或删除。

### 一句话

PVC = “我要一块盘”；PV = “实际的那块盘”；绑定后 Pod 用 PVC 即用该 PV。

### 如何使用

静态供给：先建 PV，再建 PVC（不写或写匹配的 storageClassName），集群会自动绑定。

```Bash
# 创建 PV（YAML 里写 capacity、accessModes、后端如 nfs/hostPath/云盘）
kubectl apply -f pv.yaml

# 创建 PVC
kubectl apply -f pvc.yaml

# 查看绑定
kubectl get pv
kubectl get pvc
```

在 Pod 里用 PVC：

```yaml
spec:
  containers:
  - name: app
    volumeMounts:
    - name: data
      mountPath: /data
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: my-pvc
```

## StorageClass

### 是什么

StorageClass 是“存储类”，描述如何按需创建 PV（用哪种后端、什么参数）。用户创建 PVC 时指定 `storageClassName`，集群里的 Provisioner 会按该 StorageClass 自动创建一块 PV 并绑定到该 PVC，称为动态供给。  

不指定或指定为 `""` 时，需管理员预先创建 PV（静态供给）。

### 作用

- 用户只需声明“要 10Gi、某 StorageClass”，不必手写 PV；  
- 不同 StorageClass 可对应不同存储后端或策略（如 SSD、加密、不同副本数）。

### 如何使用

1. 查看集群已有的 StorageClass：
   1. `kubectl get storageclass`
2. 创建 PVC 时指定 storageClassName（动态供给）：
   1. `apiVersion: v1 kind: PersistentVolumeClaim metadata:  name: my-pvc spec:  storageClassName: standard  accessModes:  - ReadWriteOnce  resources:    requests:      storage: 10Gi`
3. 若不想用默认 StorageClass：在 PVC 里写 `storageClassName: ""`，则不会动态创建，需预先创建 PV。
