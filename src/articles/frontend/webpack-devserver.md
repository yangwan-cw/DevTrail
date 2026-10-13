---
title: 开发服务器与HMR：更新模块而不是重启页面
icon: code
---

# 开发服务器与HMR：更新模块而不是重启页面

保存代码后页面变了，可能是整页刷新，也可能是热模块替换。两者体验相似，状态保留和副作用处理却完全不同。

## 一、watch、开发服务和热更新各解决什么问题

| 能力 | 解决的问题 | 不自动保证什么 |
| --- | --- | --- |
| watch | 文件变化后重新构建 | 浏览器自动拿到结果 |
| 开发服务器 | 通过 HTTP 提供资源和更新通信 | 所有业务模块都可热替换 |
| HMR | 尝试局部替换模块 | 任意状态都自动保留 |

Webpack Dev Server 通常从内存提供构建资源。磁盘 `dist` 没更新，不一定说明构建失败；先看当前页面请求来自谁。

## 二、最小服务配置

```bash
npm install -D webpack-dev-server@5
```

```js
// 合入 webpack.config.cjs；HTML插件等沿用前文配置
const path = require('node:path');
const devServer = {
  host: '127.0.0.1',
  port: 8090,
  hot: true,
  static: { directory: path.resolve(__dirname, 'public') },
};
```

```bash
npm exec -- webpack serve --config webpack.config.cjs
```

`static.directory` 是额外静态目录，不是打包输出目录的另一种写法。开发服务提供入口、产物和公开静态文件，各有来源。

手机调试需要让服务监听合适的网络接口，再检查防火墙与网络可达性。`0.0.0.0` 表示监听所有相应 IPv4 接口，不是浏览器应访问的机器地址；也不要把只用于本地的开发服务暴露到公网。

## 三、HMR的大致协作过程

源文件变化后重新编译，开发端通知浏览器有更新，浏览器运行时获取更新信息并尝试沿模块关系找到可接纳更新的边界。能接纳就替换，无法处理则可能回退刷新或报告失败。

![文件变化后编译更新，浏览器寻找接纳边界并应用或回退](./assets/node-webpack/hmr-lifecycle.png)

因此 HMR 不只是“重新下载一个 JS 文件”。页面里原来注册的监听、定时器和组件实例，也需要有合理的替换策略。

## 四、接纳依赖更新后要真正重渲染

```js
// src/label.js
export const label = '版本一';
```

```js
// src/main.js；由 Webpack 构建
import { label } from './label.js';

function render() {
  document.querySelector('#app').textContent = label;
}
render();

if (import.meta.webpackHot) {
  import.meta.webpackHot.accept('./label.js', () => {
    render();
  });
}
```

修改 `label.js` 时，回调重新使用导入值更新 DOM。已经生成的字符串和 DOM 不会因为模块值变了就自动重算，除非框架或你自己的代码完成这一层工作。

`import.meta.webpackHot` 是 Webpack 提供的接口，不是所有浏览器原生 ESM 都有的标准属性。CommonJS 工程还可能使用 `module.hot`，不要在严格 ESM 中无条件访问不存在的 `module`。

## 五、副作用必须有回收点

```js
// 一个支持自接纳的独立调试模块
const timer = setInterval(() => console.log('调试心跳'), 1000);
const onResize = () => console.log(window.innerWidth);
window.addEventListener('resize', onResize);

if (import.meta.webpackHot) {
  import.meta.webpackHot.accept();
  import.meta.webpackHot.dispose(() => {
    clearInterval(timer);
    window.removeEventListener('resize', onResize);
  });
}
```

不清理就可能每次更新多出一组副作用。HMR 暴露的问题，往往也是组件卸载、订阅清理和资源生命周期问题，不能仅靠重启服务器解决。

## 六、代理与历史路由回退不要混淆

Webpack Dev Server 5 的代理配置可以写为：

```js
const devServer = {
  proxy: [{ context: ['/api'], target: 'http://127.0.0.1:3000' }],
  historyApiFallback: true,
};
```

代理负责把匹配请求转发到后端；历史路由回退用于页面路由刷新。开启回退不代表接口已经存在，也不能把图片、脚本或接口 404 全部当成应返回首页的情况。

开发代理成功更不代表生产环境已经解决跨源。线上仍要配置真实反向代理或符合要求的跨源策略。

## 七、判断自己拿到的是哪种更新

在页面输入尚未保存的文本，修改一个接纳更新的模块，再观察文本和模块效果是否都符合预期，同时检查控制台更新日志。状态没丢只是证据之一，不是所有模块都具备热更新能力的证明。
