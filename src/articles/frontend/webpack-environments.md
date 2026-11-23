---
title: 开发与生产配置：抽取公共能力而不是复制整份工程
icon: code
---

# 开发与生产配置：抽取公共能力而不是复制整份工程

开发需要定位快、反馈快，生产需要稳定的产物与明确的部署约定。两者目标不同，但入口、解析规则和大部分资源处理仍然共享。配置拆分应表达差异，不该让同一条规则复制三次。

## 一、先用配置函数表达小规模差异

```js
// webpack.config.cjs：可单独运行的基础配置
const path = require('node:path');

module.exports = (_env, argv) => {
  const production = argv.mode === 'production';
  return {
    mode: production ? 'production' : 'development',
    context: __dirname,
    entry: './src/main.js',
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: production ? '[name].[contenthash:8].js' : '[name].js',
    },
    devtool: production ? false : 'eval-cheap-module-source-map',
  };
};
```

```bash
npm exec -- webpack --mode development
npm exec -- webpack --mode production
```

这里故意先不加入所有 Loader，确保差异本身可读。`--mode` 提供模式信息，不要把 Webpack 的 `--env` 参数、Node 进程环境变量与浏览器常量视为同一个容器。

## 二、差异增多再拆文件

- `config/`
  - `webpack.common.cjs`
  - `webpack.dev.cjs`
  - `webpack.prod.cjs`
- `src/main.js`
- `index.html`

```js
// config/webpack.common.cjs
const path = require('node:path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const root = path.resolve(__dirname, '..');

module.exports = {
  context: root,
  entry: './src/main.js',
  output: { path: path.resolve(root, 'dist') },
  resolve: { alias: { '@': path.resolve(root, 'src') } },
  plugins: [new HtmlWebpackPlugin({ template: './index.html' })],
};
```

把 `root` 明确出来，能避免移动配置后出现 `config/src` 查找错误。Loader 和资源规则可按前几篇需要加入公共配置。

## 三、对象展开为什么容易丢嵌套配置

```js
const common = { output: { path: '/project/dist', filename: 'app.js' } };
const result = { ...common, output: { filename: 'main.js' } };
console.log(result.output.path); // undefined
```

对象展开是浅层覆盖，不会递归合并。复杂的数组拼接、规则组合还会引入更多策略，因此工程常用明确的配置合并工具。

```bash
npm install -D webpack-merge@6
```

```js
// config/webpack.dev.cjs
const { merge } = require('webpack-merge');
const common = require('./webpack.common.cjs');
module.exports = merge(common, {
  mode: 'development',
  devtool: 'eval-cheap-module-source-map',
  output: { filename: '[name].js' },
  devServer: { host: '127.0.0.1', port: 8090, hot: true },
});
```

```js
// config/webpack.prod.cjs
const { merge } = require('webpack-merge');
const common = require('./webpack.common.cjs');
module.exports = merge(common, {
  mode: 'production',
  devtool: false,
  output: { filename: '[name].[contenthash:8].js', clean: true },
});
```

合并工具也不是理解业务意图的智能系统。默认数组合并可能把两条同类规则都留下，所以“公共 CSS 规则 + 生产 CSS 规则”不一定自动替换成你期望的提取链。

## 四、命令入口要明确区分

```json
{
  "scripts": {
    "dev": "webpack serve --config config/webpack.dev.cjs",
    "build": "webpack --config config/webpack.prod.cjs"
  }
}
```

开发服务器成功只证明开发链路可用。上线前还需要运行生产 build，并通过 HTTP 服务检查产物，不能直接把 devServer 当部署方式。

## 五、Source Map是诊断与发布策略

Source Map 帮助将生成代码映射回源代码，但不同选项在构建速度、列精度和源码暴露方面不同。生产设置 `false` 是本文的保守示例，不是所有项目都应禁止错误追踪映射。

需要线上诊断时，可在受控流程中生成并上传映射，再决定是否公开提供。带 `hidden` 的命名并不意味着文件本身具有访问控制；服务器能否访问仍需部署配置保证。

## 六、产物验收要覆盖运行结果

检查 HTML 引用、资源路径、图片、异步 chunk、子路径刷新与公开配置。对同一版本还应保留锁文件、工具链信息和构建日志，才能区分源码问题与环境漂移。

公共配置应稳定表达工程能力，环境配置只表达必要差异。做到这一点，再讨论构建提速和缓存才有清晰基础。
