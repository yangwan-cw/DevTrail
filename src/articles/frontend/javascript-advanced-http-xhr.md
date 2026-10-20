---
title: HTTP语义与XHR请求生命周期
icon: code
---

# HTTP语义与XHR请求生命周期

页面拿到响应却仍显示失败，或者接口返回 404 却没有进入 onerror，这些问题往往来自混淆三件事：通信是否完成、HTTP 是否成功、业务是否成功。一个可靠的请求工具必须分别处理。

## Ajax不是某个固定格式

传统页面可以由服务端返回完整 HTML；页面也可以保持当前文档，只请求部分数据并更新 DOM。Ajax 描述后一类异步交互方式，不要求数据必须是 XML，也不等于只能使用 XMLHttpRequest。两种页面组织方式可以结合，不是互斥阵营。

HTTP 描述请求与响应语义。常见请求包含方法、目标、首部和可选内容；响应包含状态码、首部和可选内容。不要把某一种 HTTP 版本的文本报文外观当成所有版本的物理传输格式，也不要将所有 HTTP 版本都概括成基于 TCP。

## 方法、首部与内容要一致

GET 用于获取资源表示，不应用来触发删除等副作用；POST 用于提交处理。幂等描述重复执行的预期效果，不是每次状态码或返回文本相同。接口语义还需要服务端正确实现。

| 数据位置 | 浏览器侧写法 | 常见约定 |
| --- | --- | --- |
| URL查询 | URLSearchParams | 筛选、分页 |
| 表单编码 | URLSearchParams作为内容 | application/x-www-form-urlencoded |
| JSON内容 | JSON.stringify | application/json |
| 文件与表单混合 | FormData | multipart/form-data，边界由浏览器生成 |

Accept 描述期待的响应类型，Content-Type 描述当前消息内容类型，不能混用。查询值必须编码，避免关键词中的 &、空格等被误解析为参数结构。

## XHR的完成事件不等于HTTP成功

readyState 从 UNSENT、OPENED、HEADERS_RECEIVED、LOADING 走到 DONE。DONE 只说明操作结束；load 表示请求层面完成，也可能拿到 404/500。onerror 针对网络等失败，不替你判断 HTTP 状态。

![请求完成后依次检查传输结果、HTTP状态和业务协议，三层失败不能互相替代](./assets/javascript-advanced/request-layers.png)

```js
function requestText(url, { timeout = 5000 } = {}) {
  const xhr = new XMLHttpRequest();
  const promise = new Promise((resolve, reject) => {
    xhr.open('GET', url, true);
    xhr.timeout = timeout;
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.responseText);
      else reject(new Error('HTTP ' + xhr.status));
    };
    xhr.onerror = () => reject(new Error('网络请求失败'));
    xhr.ontimeout = () => reject(new Error('请求超时'));
    xhr.onabort = () => reject(new Error('请求已取消'));
    xhr.send();
  });
  return { promise, cancel: () => xhr.abort() };
}
```

返回 promise 和 cancel 两个入口，不将取消能力埋在业务回调中。Promise 只能落定一次，但 XHR 的 loadend 适合统一清理进度状态。同步 XHR 会阻塞页面，不应作为等待结果的快捷方式。

responseType='json' 时使用 response 读取结构化结果，不要再次对对象 JSON.parse。非法 JSON 可能得到 null，需要按接口契约检查；如果需要区分空值与解析错误，可按文本读取并显式解析。204 没有内容，也不应强行当成 JSON 对象。

## 业务成功码只能来自接口协议

```js
function validateBody(body) {
  if (!body || body.code !== 0) {
    throw new Error(body?.message ?? '响应结构或业务状态不符合约定');
  }
  return body.data;
}
```

这段代码假定当前系统约定 code=0。别的接口可能用字符串、其他数值甚至没有业务码，不能拿一个通用判断覆盖所有系统。HTTP 200 与“业务操作成功”本来就是不同层，错误日志要记录各自证据。

## 上传需要区分请求内容与进度

```js
function upload(file) {
  const xhr = new XMLHttpRequest();
  xhr.open('POST', '/api/files');
  xhr.upload.onprogress = event => {
    if (event.lengthComputable) console.log(event.loaded / event.total);
  };
  const body = new FormData();
  body.append('file', file);
  xhr.send(body);
}
```

这是上传配置片段，实际调用仍要接入前面的成功、失败、超时和取消处理。不要手动写 multipart 的 Content-Type，浏览器需要同时生成 boundary。客户端校验文件类型与大小是体验优化，服务端仍必须重新验证。

## 实验：把三层结果分开

::: sandpack#static 响应判定，不发送真实请求

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>响应分层</title><style>body{margin:16px;font:16px/1.6 sans-serif}select{font:inherit;max-width:100%}output{display:block;white-space:pre-wrap}</style>
<select id="mode" aria-label="响应场景"><option value="ok">200与业务成功</option><option value="business">200与业务失败</option><option value="http">404</option><option value="network">网络失败</option></select><output id="result"></output>
<script type="module">
function check() {
  const mode = document.querySelector('#mode').value;
  const status = mode === 'http' ? 404 : 200;
  const body = { code: mode === 'business' ? 1002 : 0, data: ['A'] };
  let text;
  if (mode === 'network') text = '传输失败：没有可用HTTP响应';
  else if (status < 200 || status >= 300) text = 'HTTP失败：' + status;
  else if (body.code !== 0) text = '业务失败：' + body.code;
  else text = '业务成功：' + JSON.stringify(body.data);
  document.querySelector('#result').textContent = text;
}
document.querySelector('#mode').addEventListener('change', check); check();
</script></html>
```

:::
