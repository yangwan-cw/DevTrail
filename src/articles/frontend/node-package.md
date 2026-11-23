---
title: npm包的公共接口：从本地复用到安全发布
icon: code
---

# npm包的公共接口：从本地复用到安全发布

发布一个包的关键，不是运行 `npm publish`，而是决定消费者获得哪些文件、从哪里导入、依赖什么环境。包是交付边界，不是把整个工作目录上传。

## 一、先做一个最小可理解的包

- `money-utils/`
  - `package.json`
  - `index.cjs`
  - `README.md`
  - `LICENSE`

```js
// index.cjs
exports.formatMoney = function formatMoney(value) {
  if (!Number.isFinite(value)) throw new TypeError('金额必须是有限数字');
  return `${value.toFixed(2)}元`;
};
```

```json
{
  "name": "@your-scope/money-utils",
  "version": "1.0.0",
  "description": "金额展示工具",
  "main": "./index.cjs",
  "exports": { ".": "./index.cjs" },
  "files": ["index.cjs"],
  "license": "MIT"
}
```

这是结构示例，scope 要换成自己有权限的命名空间，许可证必须与实际授权一致。README 和许可证也要认真编写，不是填上 `MIT` 就自动消除了第三方代码授权约束。

## 二、main和exports不是同一层含义

`main` 描述传统入口，`exports` 可以明确公共入口及子路径，并限制消费者通过包名访问内部路径。

```json
{
  "exports": {
    ".": "./index.cjs",
    "./format": "./format.cjs"
  }
}
```

这样消费者可以访问约定的 `包名/format`，而不是依赖 `包名/src/internal.js`。一旦外部依赖内部目录布局，你的重构就会变成用户的破坏性升级。

`exports` 不等于操作系统访问控制；知道物理路径的代码仍可能读取文件。它是模块解析接口约定，而不是存放秘密的保险箱。

## 三、发布文件白名单为什么很重要

项目中可能有测试、构建缓存、内部文档和环境配置。`files` 白名单有助于缩小发布范围，但还要实际检查打包结果。

```bash
# 在准备好的包目录中检查，不上传
npm pack --dry-run

# 创建本地压缩包，不发布到 registry
npm pack
```

检查清单：入口是否存在、必要资源是否被带上、声明文件是否正确、README 是否解释公共 API、是否误含密钥或内部配置。不要只检查 Git 忽略规则，就断言 npm 打包一定安全。

## 四、用压缩包验证真实消费方式

在另一个干净实验项目中执行：

```bash
npm install ../money-utils/生成的包文件.tgz
```

```js
const { formatMoney } = require('@your-scope/money-utils');
console.log(formatMoney(12.5)); // 12.50元
```

这比在源目录直接相对导入更接近用户：验证的是发布文件、公共入口与依赖声明，而不仅是源码函数是否能执行。

如果构建产物引用了没有列入 `dependencies` 的包，本机可能因为开发环境碰巧存在而成功，干净项目却失败。打包后消费测试专门用来抓这类问题。

## 五、版本是兼容性沟通，不只是数字

补丁版本通常用于兼容修复，次版本用于向后兼容的新能力，主版本用于破坏性变更。返回值类型变化、默认行为变化、删除子路径，也可能是破坏性变更，不只看有没有删函数。

用测试固定承诺：合法输入怎样输出，非法输入怎样失败，是否依赖全局状态，在哪些 Node 或浏览器环境可用。版本号不能替代测试，但应准确表达承诺的变化。

## 六、发布是明确的外部写操作

真正发布前，要确认 registry、账号、scope、访问权限、认证与组织策略。`npm publish` 会改变外部状态，不应该放在读者随手运行的基础练习中。

内部应用不打算发布，可以使用 `"private": true` 阻止意外发布。令牌不应写进仓库、代码示例或构建日志；发布认证交给受控的凭据机制。

## 七、公共接口应该小而稳定

不要为了“封装完整”一次导出全部内部实现。先确定一个清晰能力，测试真实消费方式，再扩展公共 API。这样包的维护成本才会随着价值增长，而不是随着文件数量增长。
