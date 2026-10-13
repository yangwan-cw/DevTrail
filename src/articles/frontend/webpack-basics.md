---
title: Webpack基础：从入口到依赖图和构建产物
icon: code
---

# Webpack基础：从入口到依赖图和构建产物

浏览器已经支持 ES 模块，为什么还需要构建？因为工程还要处理单文件组件、样式预处理、资源命名、兼容转换和产物组织。模块规范解决依赖表达，构建工具解决交付转换，二者不是替代关系。

本文及后续示例以 **Webpack 5** 为基线，配置使用 `.cjs`，避免项目 `type` 改变配置文件的解释方式。

## 一、先完成一个只有两个模块的构建

在新的实验目录中初始化并安装本地工具：

```bash
npm init -y
npm install -D webpack@5 webpack-cli@6
```

```js
// src/math.js
export const total = (price, count) => price * count;
```

```js
// src/main.js
import { total } from './math.js';
document.body.textContent = `总价：${total(12, 3)}元`;
```

```js
// webpack.config.cjs
const path = require('node:path');

module.exports = {
  mode: 'development',
  context: __dirname,
  entry: './src/main.js',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'app.js',
  },
};
```

```bash
npm exec -- webpack --config webpack.config.cjs
```

生成的 `dist/app.js` 是构建产物。临时写一个 HTML 引用它可以验证页面；后面再用 HTML 插件自动处理引用，避免手改哈希文件名。

## 二、为什么入口不等于全部源码

Webpack 从入口发现导入，再递归建立依赖关系。`src` 目录里存在的文件，不一定就会被打包；没有连接到当前依赖图的普通文件，通常不会因为放在那里就成为产物。

一个模块也不必对应一个输出文件。许多模块可以合入一个 chunk，动态导入可能产生其他 chunk，图片又可能单独输出为 asset。**模块、chunk、asset 是三个观察层次。**

![从入口发现模块依赖，再形成代码分块并输出资源](./assets/node-webpack/dependency-graph.png)

## 三、构建过程可以怎样理解

1. 读取配置，明确入口、目标和解析规则。
2. 根据依赖请求定位模块文件。
3. 对匹配资源应用转换，继续发现转换结果中的依赖。
4. 组织模块与 chunk，生成运行时代码及各类输出资源。
5. 插件在相应阶段参与检查、生成和调整。

这是概念模型，不是承诺内部所有步骤只执行一次、严格串行。增量构建会利用缓存，插件也可能引入额外过程。

## 四、context、entry和output.path各控制什么

`context` 为入口等相对配置提供基础目录，`output.path` 是产物写入的绝对目录，`filename` 是该目录内的输出命名规则。

当配置从项目根目录移进 `config/`，`__dirname` 变成配置所在目录。如果继续 `path.resolve(__dirname, 'src')`，就会错误地寻找 `config/src`。解决方法是明确项目根目录，而不是多试几个 `../`。

```js
// config/webpack.config.cjs 中的定位示意
const path = require('node:path');
const root = path.resolve(__dirname, '..');
module.exports = {
  context: root,
  entry: './src/main.js',
  output: { path: path.resolve(root, 'dist') },
};
```

## 五、resolve解决查找，不解决语法转换

```js
// 配置字段示意，合入上面的完整配置
const path = require('node:path');
const resolve = {
  extensions: ['.js', '.json', '.vue'],
  alias: { '@': path.resolve(__dirname, 'src') },
};
```

给 `.vue` 加后缀补全，只意味着省略后缀时可以尝试寻找该文件，不意味着已经安装了解析 Vue 文件的工具。别名同理，它不会自动同步到编辑器、测试环境或 Node 原生模块解析中。

## 六、读报错要沿依赖链找源头

`Module not found` 优先检查请求与解析路径；`You may need an appropriate loader` 优先检查资源类型及规则；构建成功但图片 404，则去看输出文件与浏览器请求 URL。

报错中的 `@ ./src/main.js ...` 是依赖链线索，未必指向真正写错的那一行。先找最早的具体错误，不要只盯最后的 “compiled with errors”。

## 七、打包和转译不能画等号

Webpack 会理解和组织模块，但不会因为打包成功就自动让业务语法兼容全部旧浏览器。语法转换交给 Babel 等工具，运行时能力还要另行判断。接下来按 [Loader链](./webpack-loaders.md)、[资源模块](./webpack-assets.md)、[Babel与Vue](./webpack-babel-vue.md) 继续建立完整模型。
