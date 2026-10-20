---
title: Fetch响应处理与取消
icon: code
---

# Fetch响应处理与取消

fetch 将请求结果组织为 Promise，但它不会自动替你完成状态码检查、JSON 解析、业务校验与取消。代码比 XHR 短，不代表请求生命周期里的问题消失了。

## fetch成功返回的是Response

```js
async function readRows(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const body = await response.json();
  if (!Array.isArray(body.rows)) throw new Error('rows不是数组');
  return body.rows;
}
```

404、500 通常仍会让 fetch 返回 Response，必须检查 ok/status。网络失败、取消等才会让请求 Promise 拒绝。json() 又是一步异步读取与解析，它可能独立失败；即使解析成功，业务字段仍需要校验。

fetch 在响应可用时完成，不代表整个响应体已经读取完毕。响应体是可消费内容，读取后不能直接再次用 text()/json() 重读。确实需要两个独立消费者时，可以在消费前 clone，但大型内容的缓冲成本也要考虑。

## 204与JSON接口也要区别

```js
async function readOptionalJSON(response) {
  if (!response.ok) throw new Error('HTTP ' + response.status);
  if (response.status === 204) return null;
  return await response.json();
}
```

204 无内容时直接 json() 可能失败。接口有时返回 JSON、有时返回纯文本时，应先明确 Content-Type 与接口约定，不要用“解析失败就当成功文本”掩盖服务端的错误页面。

## 发送格式与服务端解析规则对应

```js
async function createJob(name) {
  return fetch('/api/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
}
function buildSearchURL(base, keyword) {
  const url = new URL('/api/search', base);
  url.searchParams.set('keyword', keyword);
  return url;
}
```

上述 createJob 只返回响应，调用方还必须检查状态。GET/HEAD 不通过 fetch 请求体传参数，查询使用 URLSearchParams。文件上传使用 FormData，并让浏览器生成 multipart 边界。

## 取消与超时应覆盖整个等待过程

```js
async function fetchJSON(url, { timeout = 5000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.status === 204 ? null : await response.json();
  } finally {
    clearTimeout(timer);
  }
}
```

这里 await json() 保证定时器覆盖内容读取；若直接 return response.json()，finally 会更早清理计时器。abort 也不是服务端业务回滚：请求可能已经到达并执行，支付、提交等操作仍需要服务端幂等与状态查询设计。

一个已取消的 signal 不能恢复后继续用作新请求，应为新一轮创建新的 controller。用户主动取消、等待超时、网络断开要给不同的界面反馈；这个最小封装只展示取消时机，生产封装应增加原因分类和外部 signal 的协作。

## 跨域失败不是设置no-cors就能读到数据

浏览器会执行跨源访问规则。no-cors 通常得到不可读取的 opaque 响应，不是绕过服务端授权。携带凭据也不保证服务端接受，仍需正确的跨域响应配置。不要在前端硬编码秘密凭据，也不要把本机测试成功推断成生产跨域一定成功。

## 实验：响应体只能消费一次

::: sandpack#static 本地Response对象，不访问外部接口

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>响应体消费</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<button id="run" type="button">读取两次</button><output id="result"></output>
<script type="module">
async function run() {
  const response = new Response(JSON.stringify({ count: 2 }), { headers: { 'Content-Type': 'application/json' } });
  const copy = response.clone();
  const lines = ['首次：' + JSON.stringify(await response.json()), '已消费：' + response.bodyUsed];
  try { await response.json(); } catch (error) { lines.push('再次读取：' + error.name); }
  lines.push('预先克隆：' + JSON.stringify(await copy.json()));
  document.querySelector('#result').textContent = lines.join('\n');
}
document.querySelector('#run').addEventListener('click', run); run();
</script></html>
```

:::
