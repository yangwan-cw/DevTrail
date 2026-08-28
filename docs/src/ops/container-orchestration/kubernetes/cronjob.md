---
title: K8s-cronjob
---

## cronJob

### 是什么

CronJob 是 Kubernetes 里用来跑定时任务的资源，按 Cron 表达式在指定时间触发，每次触发会创建一个 Job，由 Job 再创建 Pod 执行任务。适合备份、报表、清理等周期任务。

### 常见字段

- schedule：Cron 表达式，如 `0 * * * *` 表示每小时整点。  
- jobTemplate：每次触发时创建的 Job 的模板（即要跑的 Pod 模板）。  
- concurrencyPolicy：允不允许上次未跑完时再次触发（Allow/Forbid/Replace）。  
- successfulJobsHistoryLimit / failedJobsHistoryLimit：保留多少条成功/失败 Job 历史。

### 如何使用

1. 创建 CronJob：
   1. `apiVersion: batch/v1 kind: CronJob metadata:  name: daily-backup spec:  schedule: "0 2 * * *"  jobTemplate:    spec:      template:        spec:          restartPolicy: OnFailure          containers:          - name: backup            image: busybox            command: ["/bin/sh", "-c", "echo backup; exit 0"]  successfulJobsHistoryLimit: 3  failedJobsHistoryLimit: 3`
2. 常用命令：
   1. `kubectl apply -f cronjob.yaml kubectl get cronjob kubectl get jobs kubectl logs job/<job-name>`
