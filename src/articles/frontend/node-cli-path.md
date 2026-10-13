---
title: Node命令行与路径：让脚本不依赖启动位置
icon: code
---

# Node命令行与路径：让脚本不依赖启动位置

一个脚本在自己的目录中运行正常，换到项目根目录就找不到文件，往往不是文件丢了，而是把“启动目录”误当成了“脚本目录”。

## 一、命令怎样变成程序参数

```bash
node sum.cjs 20 30
```

`process.argv` 的前两项通常是 Node 可执行文件路径、入口脚本路径，后面才是传给脚本的参数。Shell 先处理引号和空格，再把结果交给程序。

```js
// sum.cjs
const values = process.argv.slice(2);
if (values.length !== 2 || values.some(value => value.trim() === '')) {
  console.error('用法：node sum.cjs 数字1 数字2');
  process.exitCode = 1;
} else {
  const numbers = values.map(Number);
  if (!numbers.every(Number.isFinite)) {
    console.error('两个参数都必须是有限数字');
    process.exitCode = 1;
  } else {
    console.log(numbers[0] + numbers[1]);
  }
}
```

参数起初是字符串。不转换就执行 `+`，`20` 与 `30` 会拼成 `2030`。只用 `parseInt()` 又可能悄悄接受 `20px`；先验证再计算，是命令行工具应有的输入边界。

## 二、正常输出和错误输出为什么要分开

`console.log()` 写标准输出，`console.error()` 写标准错误。这样自动化系统可以只消费结果，不把诊断文本当成业务数据。

```bash
node sum.cjs 20 30 > result.txt 2> error.txt
```

程序失败还需要非零退出状态。只打印“失败”再正常退出，CI 可能继续发布。设置 `process.exitCode = 1` 允许程序在事件循环完成后以失败状态退出；不要为了省一行就随处 `process.exit()`，它可能中断尚未完成的输出或清理。

## 三、三个路径概念必须分开

| 写法 | 含义 | 是否随启动目录变化 |
| --- | --- | --- |
| `process.cwd()` | 当前进程工作目录 | 是 |
| CommonJS 的 `__dirname` | 当前模块文件所在目录 | 不随普通启动目录变化 |
| CommonJS 的 `__filename` | 当前模块文件路径 | 不随普通启动目录变化 |

```js
// inspect.cjs
const path = require('node:path');
console.log('启动目录：', process.cwd());
console.log('脚本目录：', __dirname);
console.log('资源位置：', path.resolve(__dirname, 'data', 'job.json'));
```

假设 `inspect.cjs` 位于 `/work/tools`：在 `/work` 执行 `node tools/inspect.cjs`，`cwd` 是 `/work`，脚本目录却是 `/work/tools`。

**配置文件相对谁定位，要先定义契约。** 脚本自带的模板通常相对模块文件；用户传入的文件路径通常相对用户当前工作目录。两者都合理，混在一起才是不稳定。

## 四、resolve不是路径字符串拼接

```js
const path = require('node:path');
console.log(path.posix.resolve('/work/app', 'src', '../dist'));
// /work/app/dist
console.log(path.posix.resolve('/work/app', '/tmp', 'result'));
// /tmp/result
console.log(path.posix.join('/work/app', '/tmp', 'result'));
// /work/app/tmp/result
```

`resolve` 从右向左建立绝对路径，遇到足够的绝对路径信息就不再向左补充；仍不足时使用工作目录。`join` 负责连接与规范化，不保证结果绝对。例子使用 `path.posix`，是为了让输出不随 Windows 路径规则改变。

路径规范化不等于安全验证。若路径来自用户，`../` 可能逃离预期目录；符号链接还会影响实际落点。不能以“调用过 resolve”为理由相信文件一定在指定目录内。

## 五、ESM怎样找旁边的文件

```js
// read-job.mjs；同目录放 job.json
import { readFile } from 'node:fs/promises';

try {
  const file = new URL('./job.json', import.meta.url);
  const data = JSON.parse(await readFile(file, 'utf8'));
  const id = data.jobId;
  if (!['string', 'number'].includes(typeof id) || String(id).trim() === '') {
    throw new Error('jobId 必须是非空字符串或数字');
  }
  console.log(JSON.stringify({ jobId: String(id) }));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
```

这里 `new URL()` 根据当前模块的 URL 定位，`readFile` 可接收文件 URL，因此无需手工删掉 `file://`。手工截字符串会遇到空格编码、中文和 Windows 盘符问题。

若确实需要系统路径，用 `fileURLToPath()` 转换，而不是读取 URL 的 `pathname` 冒充系统路径。

## 六、全局可用，不代表属于全局对象

CommonJS 文件中的 `require`、`module`、`exports`、`__dirname` 来自模块包装作用域，不是所有环境都有的语言关键字。顶层 `var` 也不会像浏览器经典脚本那样自然成为 `globalThis` 属性。

因此“控制台能访问”不能直接推出“是全局对象属性”。读脚本前，先确认它处于模块包装、ESM、REPL，还是浏览器经典脚本环境。
