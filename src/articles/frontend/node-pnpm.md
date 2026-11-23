---
title: pnpm与链接：节省磁盘之外的依赖边界
icon: code
---

# pnpm与链接：节省磁盘之外的依赖边界

理解 pnpm，最好分开两个问题：**包的文件怎么存，包与包的依赖怎么连接。** 前者关乎复用，后者关乎解析边界；混在一起，就容易只记住“用了硬链接”。

## 一、为什么扁平目录可能掩盖错误依赖

假设项目只声明了 A，A 又依赖 B。如果 B 被提升到根 `node_modules`，项目可能恰好能直接 `import B`。但项目没有声明 B，未来 A 的依赖变动后，代码就可能突然失效。

这类“幽灵依赖”依赖的是安装布局偶然提供的可见性。严格布局的目标不是阻止合理导入，而是让代码与声明的依赖关系一致。

## 二、先把文件复制、硬链接、符号链接分开

| 方式 | 关系 | 典型特征 |
| --- | --- | --- |
| 普通复制 | 通常是独立文件数据 | 修改一份通常不改另一份 |
| 硬链接 | 多个目录项关联同一文件实体 | 原地修改内容会被其他链接观察到 |
| 符号链接 | 链接记录目标路径 | 目标不存在时可成为悬空链接 |

硬链接通常不能跨文件系统，不应理解成“指向原文件路径的快捷方式”。删除一个目录项后，其他名字仍可能访问同一数据。

```js
// link-demo.cjs；在独立实验目录运行
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'link-demo-'));
const source = path.join(dir, 'source.txt');
const hard = path.join(dir, 'hard.txt');
const soft = path.join(dir, 'soft.txt');
try {
  fs.writeFileSync(source, 'A');
  fs.linkSync(source, hard);
  fs.symlinkSync(source, soft);
  fs.writeFileSync(hard, 'B');
  console.log(fs.readFileSync(source, 'utf8')); // B
  console.log(fs.readlinkSync(soft) === source); // true
  fs.unlinkSync(source);
  console.log(fs.readFileSync(hard, 'utf8')); // B
  console.log(fs.existsSync(soft));          // false
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
```

例子只清理自己创建的临时目录。Windows 上创建符号链接可能受权限与开发者模式影响，失败时应查看系统错误，而不是推断 JavaScript 语法有问题。

## 三、内容存储解决文件复用

pnpm 使用内容可寻址的存储，减少多个项目之间重复存放相同包文件的成本。项目仍有自己的安装结构和锁文件，不是所有项目共用一个可随意修改的全局 `node_modules`。

包文件的导入方式可能是硬链接、克隆或复制，取决于配置、版本及文件系统能力。**共享存储是核心，永远硬链接不是前提。** 硬链接也不是“目录和元数据都不占任何空间”。

不要直接修改 `node_modules` 作为长期修复：修改会丢失，链接和存储机制还会让影响范围难以判断。使用团队认可的补丁机制、升级或修正包本身。

## 四、虚拟存储与符号链接表达依赖关系

一个简化的默认安装结构可以理解为：

- `node_modules/`
  - `a -> .pnpm/a@1.0.0/node_modules/a`
  - `.pnpm/`
    - `a@1.0.0/node_modules/`
      - `a/`
      - `b -> ../../b@1.0.0/node_modules/b`
    - `b@1.0.0/node_modules/b/`

项目通过根目录链接看到 A；A 所在的依赖环境中可以看到 B。重点在于“该模块从哪里解析”，不是按视觉上的目录缩进猜加载顺序。

实际目录名可能包含 peer 依赖上下文等信息。默认隔离布局、提升配置、工作区及不同 node linker 也会改变可见范围，所以不能绝对化成“pnpm 下任何未声明包都不可能被访问”。正确工程规则仍是：用到的直接依赖要自己声明。

## 五、命令对应的维护动作

```bash
pnpm install
pnpm add dayjs
pnpm add -D webpack webpack-cli
pnpm remove dayjs
pnpm why webpack
pnpm store path
```

`store path` 查询当前使用的存储位置，不要把某台机器的固定路径写进脚本。`pnpm store prune` 是存储清理工具，不是遇到报错就执行的通用修复；清理后以后可能需要重新下载。

CI 一般使用项目约定版本及 `pnpm install --frozen-lockfile`，让声明和锁文件不一致时明确失败。不要让 CI 隐式修改依赖图后继续构建。

## 六、迁移时真正要检查什么

迁移不是只把 `npm` 三个字替换成 `pnpm`。先审查未声明依赖、peer 依赖、安装脚本策略、锁文件、CI 缓存、工作区与工具对符号链接的支持。

遇到“不再能导入 B”，先看项目是否真的声明了 B。全量提升可以让现象消失，却未必修正依赖边界。保留最小必要的兼容配置，比把严格性全部关闭更容易维护。
