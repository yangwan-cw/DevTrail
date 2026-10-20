---
title: Loader转换链：样式为什么能从JavaScript导入
icon: code
---

# Loader转换链：样式为什么能从JavaScript导入

`import './main.less'` 不是浏览器突然学会了 Less，而是构建过程把这条依赖转换成浏览器能使用的资源或代码。Loader 的价值就在于连接不同资源格式。

## 一、从最小CSS链开始

```bash
npm install -D style-loader@4 css-loader@7
```

```js
// webpack.config.cjs
const path = require('node:path');
module.exports = {
  mode: 'development',
  context: __dirname,
  entry: './src/main.js',
  output: { path: path.resolve(__dirname, 'dist'), filename: 'app.js' },
  module: {
    rules: [{ test: /\.css$/i, use: ['style-loader', 'css-loader'] }],
  },
};
```

```js
// src/main.js
import './main.css';
document.body.innerHTML = '<h1>构建完成</h1>';
```

```css
/* src/main.css */
h1 { color: #087f5b; }
```

`css-loader` 处理 CSS 中的依赖等内容，并将其转为模块可消费的形式；`style-loader` 在页面运行时把样式注入文档。只配置前者，不等于样式会自动显示。

## 二、为什么数组看起来反着写

普通 Loader 转换阶段通常从右向左执行。原始 CSS 先进入 `css-loader`，再交给 `style-loader` 生成相应逻辑。不能把此规则扩大成所有 Loader 生命周期都只有一个方向，pitch 阶段有自己的顺序。

![Less经预处理和PostCSS处理，再交由css-loader与style-loader接入页面](./assets/node-webpack/loader-chain.png)

加入 Less 后，先让 Less 变成 CSS，再走后续链路：

```bash
npm install -D less less-loader postcss postcss-loader autoprefixer
```

```js
// module.rules 中的一条完整规则
const lessRule = {
  test: /\.less$/i,
  use: ['style-loader', 'css-loader', 'postcss-loader', 'less-loader'],
};
```

```js
// postcss.config.cjs
module.exports = {
  plugins: [require('autoprefixer')()],
};
```

普通处理顺序是 Less → PostCSS → css-loader → style-loader。PostCSS 本身是处理平台，具体转换来自插件；不能说“装了 postcss-loader 就会自动补全所有兼容”。

## 三、配置的目标应该是环境，而不是堆插件

Autoprefixer 根据目标环境决定需要哪些前缀。可以在项目 `package.json` 配置 Browserslist，例如：

```json
{
  "browserslist": ["last 2 Chrome versions", "last 2 Firefox versions"]
}
```

这只是一个明确目标的示例，不是每个产品都适用的浏览器支持策略。看不到前缀时，先查目标浏览器是否真的需要，而不是断言插件没有执行。加前缀也不能模拟浏览器完全没有实现的布局能力。

## 四、规则匹配错误为什么难查

一份 `.less` 文件可能同时匹配多个宽泛规则，导致重复转换；配置写在错误的对象层级，也可能根本没生效。判断顺序是：文件是否进入依赖图 → 哪些规则匹配 → 链的输入输出是否符合预期。

```js
const rule = {
  test: /\.js$/i,
  exclude: /node_modules/,
  use: { loader: 'babel-loader', options: { cacheDirectory: true } },
};
```

`test` 决定类型，`include/exclude` 决定范围，`use` 决定处理。它们都不是“向浏览器注册新文件后缀”。

## 五、开发注入和生产交付不是一回事

`style-loader` 便于开发与样式热更新；生产构建如果需要独立 CSS，通常使用提取方案。不要在同一条规则里同时放 `style-loader` 和提取 Loader，让两种交付模型打架。

```js
// 安装 mini-css-extract-plugin 后，在配置中使用
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const cssRule = {
  test: /\.css$/i,
  use: [MiniCssExtractPlugin.loader, 'css-loader'],
};
const cssPlugin = new MiniCssExtractPlugin({ filename: '[name].[contenthash:8].css' });
```

这段分别放入 `module.rules` 和 `plugins`。提取不等于压缩；是否还需要 CSS 压缩与分块，应根据最终产物检查，不靠文件后缀猜测。

## 六、Loader与Plugin的分工边界

转换某类模块内容，首先考虑 Loader；生成 HTML、参与输出资源管理、注入编译常量等跨模块任务，通常用 Plugin。它们都参与构建，但插入的位置和影响范围不同。

最实用的排查方式是问“此时输入是什么、转换后是什么、下一步期待什么”。这比背一长串 Loader 名称更能应对真实配置。
