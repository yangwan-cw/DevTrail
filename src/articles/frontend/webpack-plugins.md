---
title: Webpack插件与模式：构建生命周期中的公共任务
icon: code
---

# Webpack插件与模式：构建生命周期中的公共任务

Loader 擅长转换某类模块，插件则可以在构建生命周期中处理更广泛的任务。生成 HTML、组织输出、定义编译常量，都不适合塞进业务入口手工维护。

## 一、先解决“文件名变了，HTML忘了改”

```bash
npm install -D html-webpack-plugin@5
```

```html
<!-- index.html：不要手工引用 app.js -->
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>工程示例</title>
  </head>
  <body><div id="app"></div></body>
</html>
```

```js
// webpack.config.cjs
const path = require('node:path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { DefinePlugin } = require('webpack');

module.exports = {
  mode: 'development',
  context: __dirname,
  entry: './src/main.js',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].[contenthash:8].js',
    clean: true,
  },
  plugins: [
    new HtmlWebpackPlugin({ template: './index.html' }),
    new DefinePlugin({ __APP_NAME__: JSON.stringify('工程示例') }),
  ],
};
```

HTML 插件根据构建结果注入脚本引用。若模板还手写同一个脚本，很可能加载两次、重复执行副作用。插件解决的是生成关系，不是让你忽略模板内容。

## 二、清理旧产物为什么需要限定目录

文件名带哈希后，每次内容变化可能生成新文件。Webpack 5 可以用 `output.clean` 清理输出目录，普通清理需求不必再额外安装 CleanWebpackPlugin。

旧工程中的 CleanWebpackPlugin 则需要按其配置理解，不能不检查选项就与内置清理同时启用。无论哪种方案，`output.path` 都必须指向专用产物目录，不能指向仓库根目录或包含人工文件的共享目录。

构建清理与线上缓存保留又是两件事。部署系统可能需要保留旧 chunk 供旧 HTML 使用，不应把本地清理策略直接等同于线上立即删除策略。

## 三、DefinePlugin不是创建一个浏览器环境变量服务

```js
// src/main.js：经过上述构建才有意义
document.querySelector('#app').textContent = __APP_NAME__;
```

DefinePlugin 对指定表达式做编译期替换。字符串值需要编码成合法代码，所以使用 `JSON.stringify()`；直接写普通字符串可能被解释为代码表达式，而不是你预期的字符串常量。

构建后浏览器看到的是替换后的值，不会因为服务器后来修改了环境变量就自动变化。需要运行时配置时，应设计单独的配置加载方式。

## 四、不要把服务端秘密编进前端

```js
// 只挑选允许公开的值
new DefinePlugin({
  __PUBLIC_API_BASE__: JSON.stringify('/api'),
});
```

不要把整个 `process.env` 展开注入浏览器，也不要覆盖整个 `process` 对象来模拟 Node。产物中的值可被用户检查，压缩和混淆都不是保密机制。

## 五、mode提供一组默认策略，不是所有环境配置

`development` 倾向于开发诊断，`production` 启用相应生产优化，`none` 不启用这组模式预设。模式会影响输出组织及 `process.env.NODE_ENV` 的编译期处理，但不会替你选择 API 地址、完成部署或配置所有兼容策略。

```bash
npm exec -- webpack --mode development
npm exec -- webpack --mode production
```

两次运行后比较体积和可读性，再检查实际功能。生产压缩可能移除确定为无效的分支，但不是所有动态代码都能静态裁剪。

## 六、插件数组有顺序，但不能只凭顺序解释全部行为

不同插件注册不同钩子，影响还取决于构建阶段和插件实现。遇到资源覆盖或 HTML 注入异常，应看插件参与的任务是否重叠，而不是无限调换数组顺序。

一个可维护的配置应该能说明：这个插件解决哪个问题，输入是什么，输出改变了什么，移除后哪条验证会失败。回答不了时，它可能只是从旧项目复制来的历史负担。
