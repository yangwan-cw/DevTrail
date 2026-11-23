---
title: Git分支与整合：merge保留关系，rebase重建提交
icon: code
---

# Git分支与整合：merge保留关系，rebase重建提交

分支不是把项目目录完整复制一次，而是给一条发展线路保留可移动的引用。理解这一点，创建分支、合并和变基才不再只是命令顺序。

## 一、HEAD告诉你现在站在哪里

通常 HEAD 指向当前分支，分支引用指向最新提交。提交后，当前分支移动到新提交；其他分支不会因为名字相似而一起前进。

```bash
git switch -c feature/search
git branch -vv
git log --oneline --decorate -5
```

`git branch feature/search` 只创建分支，`switch -c` 创建并切换。切换前要看工作区，未提交修改可能随切换保留，也可能因为会被覆盖而阻止切换；不是每次切分支都会自动保存或清空编辑。

## 二、快进合并为什么可能没有新提交

若 main 没有产生自己的新提交，feature 只是从 main 往后走：

- 原来：A -- B(main) -- C -- D(feature)
- 之后：A -- B       -- C -- D(main, feature)

```bash
git switch main
git merge --ff-only feature/search
```

此时只需要把 main 引用移动到 D。有没有合并提交，取决于历史关系和策略，不能简单说“merge 永远产生一个新提交”。

## 三、分叉以后，merge怎样保留关系

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>      C -- D (feature)&#10;     /      \&#10;A -- B -- E -- M (main)</pre></figure>

M 的父提交表达两条历史在此汇合。Git 根据共同祖先与两侧变化尝试整合，不是把 feature 的目录无条件覆盖到 main。

```bash
git switch main
git merge feature/search
```

合并后 feature 分支引用仍然存在。是否删除它是另一个动作，与代码是否已整合不同。

## 四、冲突不是Git不知道保留“最新代码”

双方可能各自表达正确业务意图，时间更晚不代表语义更对。处理冲突应先理解两边为什么改，再形成可执行的整合结果。

```bash
git status
git diff --name-only --diff-filter=U
# 使用编辑器处理冲突，删除冲突标记并检查完整逻辑
git add <已解决的文件>
git merge --continue
```

开始合并前尽量有干净工作区。如果确实要放弃当前合并，可在确认状态后 `git merge --abort`；不要把丢弃所有本地改动作为解冲突步骤。

编译通过不等于业务整合正确。例如两个分支各自更新状态字段与接口消费，文本不冲突也可能逻辑不兼容，仍要测试。

## 五、rebase为什么会改变提交ID

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>变基前：A -- B -- E (main)&#10;              \&#10;               C -- D (feature)&#10;&#10;变基后：A -- B -- E (main) -- C' -- D' (feature)</pre></figure>

变基把选定提交的变化重新应用到新的基底，形成新的提交对象。即使最终文件内容相似，父提交关系已经变化，不能把 C 与 C' 当同一个历史对象。

```bash
# 在自己的尚未共享的 feature 分支上，先检查工作区
git switch feature/search
git rebase main
```

![merge通过合并提交连接历史，rebase在新基底上重建提交](./assets/node-webpack/git-merge-rebase.png)

变基可能逐个提交解决冲突，因此同一个文件会多次停下。解决后 `git add` 并执行 `git rebase --continue`。`--skip` 是跳过当前提交，不是“忽略冲突但保留它的全部变化”。放弃时使用 `git rebase --abort` 并复查状态。

## 六、为什么不要随意改写共享历史

别人可能已经基于旧提交继续开发。你把共享提交改成新身份再强推，会让协作者面对两套相似却不同的历史。

可以在自己未共享的功能分支整理历史，但共享分支须遵守团队规则。即使 `--force-with-lease` 比无条件强推多一层检查，也不代表它自动解决协作和保护策略问题。

## 七、远程分支、本地分支和跟踪关系

```bash
git fetch origin
git switch -c feature/search --track origin/feature/search
git branch -vv
```

这创建本地分支并建立跟踪关系。直接停在 `origin/feature/search` 的提交上，可能处于分离 HEAD，不等于已经创建可正常前进的本地分支。

删除本地功能分支可用 `git branch -d 分支名`，但它有相应的合并检查；不要随手换成 `-D` 取消保护。删除远端分支则是对服务器的另一项写操作，需要协作约定。

## 八、工作流按交付方式选择

长期 develop、release 与功能分支适合某些发布节奏；短期功能分支配合稳定主干，则强调频繁整合与自动化测试。分支数量多并不意味着更专业。

先定义主分支是否随时可发布、审查怎样进行、紧急修复如何回流、哪些分支允许改写。命令服务于这些约定，而不是反过来让团队迁就一张分支图。
