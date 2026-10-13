---
title: WebStorage与缓存边界
icon: code
---

# WebStorage与缓存边界

刷新后表单草稿丢失、页面偏好需要重复设置，这类状态不能只放在内存中。WebStorage 提供浏览器端键值存储，但“能保存”不等于“永远存在”，更不等于它可以充当可信数据库。

## local与session的差别在生命周期

localStorage 通常在同源文档间共享并跨页面会话保留。sessionStorage 还按顶层浏览上下文划分，在同一标签页内导航和刷新时通常保留，关闭该页面会话后不再延续。由 opener 打开的页面可能获得初始副本，随后各自变化，因此不能用“只要新开页面就一定为空”解释所有情况。

源由协议、主机与端口共同决定。localhost 的不同端口也不是同源。隐私模式、用户清理、浏览器策略与配额都可能影响存储，所以不要承诺数据永久存在。

| 状态 | 较合适的位置 |
| --- | --- |
| 当前组件的临时输入 | 内存 |
| 当前页面会话里的步骤草稿 | sessionStorage |
| 用户允许保留的轻量偏好 | localStorage |
| 必须可靠保存、多人共享的业务数据 | 服务端及明确的持久化方案 |

## 存入对象前先确定数据协议

Storage 的键和值都是字符串。直接 setItem('user', object) 得到的通常是 `[object Object]`，不是对象的结构。JSON 序列化适合约定好的数据，不适合任意对象图。

```js
const key = 'devtrail:preferences:v1';
localStorage.setItem(key, JSON.stringify({ theme: 'light', pageSize: 20 }));
const raw = localStorage.getItem(key); // 不存在时是 null
const data = raw === null ? null : JSON.parse(raw);
```

JSON.parse 只证明语法合法，不保证 pageSize 是有效正整数。用户可改存储，旧版本也可能留下旧结构。读取之后应检查字段和版本，而不是直接信任历史数据。

## 一个有失败返回的轻量封装

```js
function createCache(storage, prefix) {
  return {
    set(key, value) {
      try {
        const text = JSON.stringify(value);
        if (text === undefined) throw new TypeError('值不可序列化');
        storage.setItem(prefix + key, text);
        return { ok: true };
      } catch (error) { return { ok: false, error }; }
    },
    get(key) {
      try {
        const raw = storage.getItem(prefix + key);
        if (raw === null) return { ok: true, found: false };
        return { ok: true, found: true, value: JSON.parse(raw) };
      } catch (error) { return { ok: false, error }; }
    },
    remove(key) { storage.removeItem(prefix + key); },
  };
}
```

封装区分“没有值”和“读取失败”，避免把损坏数据也当正常缓存命中。storage 对象自身的获取也可能被策略阻止，创建封装的调用方仍应处理不可用情况。remove 同样可能失败，应在需要的业务边界捕获。

不要在公共工具中随意 clear()：它清理整个当前存储区，可能删除同源其他模块的数据。命名空间解决键冲突，版本字段解决结构演进，它们不是可有可无的前缀装饰。

## 缓存不自带过期与同步事务

```js
const record = { value: ['A'], expiresAt: Date.now() + 60_000 };
// 读取时检查 expiresAt，再决定使用还是删除；Storage 不会自动帮你过期。
```

过期策略依赖本地时钟，不能用于严格的权限裁决。localStorage 的读改写也不构成跨标签页事务，两个页面可能覆盖彼此更新。storage 事件可通知其他符合条件的文档发生变化，但不是替当前写入页面自动完成状态更新。

## 性能和安全必须一起考虑

WebStorage API 是同步的，不适合每次键盘输入都序列化大对象。草稿保存可防抖，但在离开时如何处理未写入的最后一段内容需要明确。配额和写入异常要有提示或降级。

同源脚本可读取相关存储；发生脚本注入时，敏感数据可能被读取。不要把存储值当成可信 HTML，也不要让本地记录决定用户有没有权限。浏览器缓存是便捷状态，不是安全边界。

## 实验：序列化与结构校验

::: sandpack#static 读取缓存前先验证

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>缓存校验</title><style>body{margin:16px;font:16px/1.6 sans-serif}textarea{box-sizing:border-box;width:100%;min-height:90px;font:inherit}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<label>缓存文本<textarea id="value">{"pageSize":20}</textarea></label><button id="read" type="button">读取</button><output id="result"></output>
<script type="module">
function read() {
  const output = document.querySelector('#result');
  try {
    const data = JSON.parse(document.querySelector('#value').value);
    if (!data || !Number.isInteger(data.pageSize) || data.pageSize < 1 || data.pageSize > 100) throw new Error('pageSize必须是1到100的整数');
    output.textContent = '可用配置：每页' + data.pageSize + '条';
  } catch (error) { output.textContent = '缓存不可用：' + error.message; }
}
document.querySelector('#read').addEventListener('click', read); read();
</script></html>
```

:::

实验不写入浏览器存储，专门观察解析与业务校验的区别，避免改变当前站点的偏好配置。
