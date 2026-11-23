---
title: Node运行环境：JavaScript怎样走出浏览器
icon: code
---

# Node运行环境：JavaScript怎样走出浏览器

会写 JavaScript，不等于理解它运行在哪里。同样一句 `console.log()` 可以出现在浏览器和 Node 中，但 `document.querySelector()` 不能直接搬进 Node。原因不是语言换了，而是**宿主提供的能力不同**。

## 一、先分清语言、引擎与运行环境

JavaScript 规定变量、函数、对象、Promise 等语言行为。V8 负责执行 JavaScript，包括编译优化和垃圾回收；Node 在引擎之外接入文件、网络、进程等能力。

浏览器也能使用 V8，但还要有页面解析、布局、绘制以及 DOM 等系统。Node 不负责把 HTML 渲染成网页，它让 JavaScript 能操作当前进程及操作系统允许访问的资源。

```js
// 保存为 environment.cjs，再执行 node environment.cjs
console.log(typeof globalThis); // object
console.log(typeof document);   // undefined
console.log(process.platform);  // 当前操作系统平台
console.log(process.version);   // 当前 Node 版本
```

这里使用 `typeof document`，因为直接读取不存在的 `document` 会抛出异常。`globalThis` 统一了访问全局对象的名字，**没有统一所有宿主的 API**。

## 二、为什么前端开发也需要 Node

页面运行在浏览器，不妨碍开发工具运行在 Node。安装依赖、编译单文件组件、转换语法、生成构建产物，都可能是启动浏览器之前完成的工作。

把执行位置分开，很多疑问就容易判断：

| 代码 | 执行位置 | 能做什么 |
| --- | --- | --- |
| `webpack.config.cjs` | Node 进程 | 读取环境、解析路径、配置构建 |
| `src/main.js` 的浏览器产物 | 浏览器 | 操作页面、响应交互 |
| 发布脚本 | Node 进程 | 校验参数、处理文件、运行工具 |
| Node 服务端程序 | 服务器上的 Node 进程 | 接收请求、访问服务或文件 |

因此，在 Webpack 配置中使用 `node:path` 合理；在浏览器入口中直接读取服务器磁盘，通常就是边界判断错了。打包器不会凭空赋予浏览器操作服务器文件的权限。

## 三、异步能力不等于所有工作都交给线程池

Node 通过底层绑定与 libuv 等组件连接操作系统。网络事件、文件操作和 JavaScript 回调之间有调度关系，但不能简化成“每个异步调用都开一个线程”。

网络 I/O 通常依赖系统事件通知；部分文件系统、加密等工作使用线程池。完成后，JavaScript 回调仍要等待相应的调度时机。V8 执行 JavaScript，与操作系统处理 I/O，是不同层面的工作。

```js
// 保存为 read.cjs
const fs = require('node:fs');

console.log('开始');
fs.readFile(__filename, 'utf8', (error, text) => {
  if (error) {
    console.error(error.message);
    process.exitCode = 1;
    return;
  }
  console.log('读取完成，字符数：', text.length);
});
console.log('已提交读取任务');
```

前两条同步输出依次出现，读取完成的回调随后执行。这不是文件读取“没有耗时”，而是主执行路径没有一直等待读取结果。

相反，长时间的同步计算仍会阻塞当前 JavaScript 线程。将循环放进 `async` 函数，不会自动把循环搬到后台。

## 四、安装之后，先确认真正使用的是谁

```bash
node --version
npm --version
node -p "process.execPath"
```

第三条尤其适合排查“终端能跑，编辑器不能跑”。机器上可能同时存在多个 Node，终端和编辑器拿到的 PATH 不同，实际启动的可执行文件就不同。

版本管理工具的价值不是追新，而是让多个项目各自使用匹配的运行环境。`nvm` 与 `n` 是不同工具，Windows 上同名或类似名字的实现也不一定共享命令和安装方式。团队应明确工具、Node 版本及包管理器版本，而不是混用安装教程。

不要把某个历史版本号码当成长期默认值。先确认项目的 `engines`、锁文件和构建工具要求，再选择受支持的版本，并在本地与 CI 中对齐。

## 五、REPL用来验证，不用来代替文件环境

直接执行 `node` 会进入交互环境，可以快速验证表达式：

<pre class="devtrail-example-output" v-pre><samp>&gt; [1, 2, 3].map(number =&gt; number * 2)
[ 2, 4, 6 ]
&gt; typeof globalThis
'object'
&gt; .exit</samp></pre>

但是 REPL 与普通文件在顶层变量、模块语义等方面存在差异。验证 CommonJS 包装作用域、ESM 导入、文件路径时，应创建明确后缀的文件执行。

## 六、实际排错顺序

遇到运行异常，先问四件事：这是 Node 还是浏览器？代码是配置还是页面入口？实际启动的 Node 是哪个？当前文件按 CommonJS 还是 ESM 解释？

这比看到 `require is not defined` 就换版本更有效。下一步可以沿着 [命令行与路径](./node-cli-path.md) 和 [CommonJS机制](./node-commonjs.md) 把执行边界补齐。
