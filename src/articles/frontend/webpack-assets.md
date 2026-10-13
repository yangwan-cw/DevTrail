---
title: 资源模块：图片URL、内联阈值与部署路径
icon: code
---

# 资源模块：图片URL、内联阈值与部署路径

图片问题常有两个阶段：构建器能不能识别文件，浏览器能不能请求到文件。第一阶段成功，第二阶段仍可能 404。

## 一、导入图片得到的通常是URL

```js
// src/main.js
import logoUrl from './logo.png';
const image = new Image();
image.alt = '项目标志';
image.src = logoUrl;
document.body.append(image);
```

```js
// Webpack 5 的 module.rules 片段
const imageRule = {
  test: /\.(png|jpe?g|gif|svg)$/i,
  type: 'asset/resource',
  generator: { filename: 'images/[name].[contenthash:8][ext]' },
};
```

这里导入值不是磁盘文件对象，而是构建器生成的资源地址。资源会被输出，引用也会随命名结果更新，所以不必在业务代码手写哈希名。

## 二、四种常见类型解决不同问题

| 类型 | 导入结果的用途 | 是否通常单独输出文件 |
| --- | --- | --- |
| `asset/resource` | 使用资源 URL | 是 |
| `asset/inline` | 使用 data URL | 否 |
| `asset/source` | 使用原始文本内容 | 否 |
| `asset` | 按阈值在外部资源与内联间选择 | 取决于大小 |

Webpack 5 内置这套能力，不要未经判断就同时叠加旧 `file-loader`、`url-loader` 规则，否则可能重复处理。

## 三、内联省一次请求，也会增加其他成本

```js
const imageRule = {
  test: /\.(png|jpe?g|gif|svg)$/i,
  type: 'asset',
  parser: { dataUrlCondition: { maxSize: 4 * 1024 } },
  generator: { filename: 'images/[name].[contenthash:8][ext]' },
};
```

阈值是字节数。小资源可能适合内联，但不是越大越好：编码可能增加体积，资源随引用它的产物下载，也可能失去独立缓存和按需请求机会。

大图强制内联后，“请求数量减少”与“首屏更快”不能画等号。应同时观察主包大小、传输压缩、缓存命中和实际加载时机。

## 四、output.path与publicPath要分开

```js
const path = require('node:path');
const output = {
  path: path.resolve(__dirname, 'dist'),
  filename: 'js/[name].[contenthash:8].js',
  publicPath: '/shop/',
};
```

`output.path` 是构建机器的磁盘目录；`publicPath` 参与浏览器资源 URL 的组织。这里要求部署时服务器把 `/shop/` 对应到这组产物，不能只改一个配置就假定服务器路由已经变化。

子路径部署、CDN、异步 chunk 都需要检查。开发首页能加载，不代表进入深层路由再刷新时相对资源路径仍正确。

## 五、内容哈希为什么能帮助缓存

固定 `logo.png` 被长期缓存时，新图片可能仍被旧缓存覆盖。内容变化带来新 URL，可以把更新与缓存策略衔接起来。

`[name]` 表达源名称，`[ext]` 表达扩展名，`[contenthash]` 用于内容相关命名。不要把某个历史默认散列算法、固定字符数当成不可变化的机制；更不要把短哈希当作密码学安全承诺。

产物文件名并不能独自完成缓存策略。HTML 更新策略、缓存响应头和部署原子性同样重要；用户仍打开旧 HTML 时，旧 chunk 若立即被清理，也可能加载失败。

## 六、静态字符串为什么不一定进入依赖图

```js
// 构建器明确看到依赖
const logo = new URL('./logo.png', import.meta.url);
document.querySelector('img').src = logo.href;
```

而运行时随意拼出的字符串 `'/images/' + fileName` 不一定能让构建器知道该输出哪些文件。要么使用可分析的导入关系，要么把这类资源放进约定的公开静态目录，并承担它的复制与路径管理责任。

HTML 内的普通图片路径也不一定被当前 Webpack 配置转换，不能因为安装了 HTML 插件就假定所有 HTML 属性都会自动进入资源图。

## 七、404按这条链排查

先看产物目录是否有文件，再看页面实际请求 URL，随后检查部署映射和服务器响应。Network 中 200 但图片仍坏，可能拿到的是 HTML 回退页面；应检查 Content-Type 与响应内容，而不只是状态码。
