---
title: 前端-HTML进阶
icon: code
---

# 前端-HTML进阶

本文适合已掌握标签、属性、文档结构和常用元素的读者。基础语法请先阅读 [HTML 基础](./html.md)。

写页面几年之后，HTML 往往成为最容易被跳过的一层：标签交给组件库生成，表单交给框架管理，页面能运行，就认为结构没有问题。

但浏览器不会直接执行组件源码。它最终接收的是 HTML 和 DOM，并按照自己的解析规则、内容模型、属性规则和默认行为处理它们。理解这些规则，才能解释服务端渲染不一致、表单漏字段、按钮意外提交、脚本时序错误等实际问题。


下面的 HTML 示例需要放入示例文档运行；脚本放在相关元素之后。文中的代码块只展示代码，不会直接在文章页面执行。

## HTML 是一份有行为约定的文档

**HTML（HyperText Markup Language，超文本标记语言）**使用标签表达内容的含义和结构。“超文本”表示内容可以通过超链接连接到其他页面或资源。

一个标签不只是告诉浏览器“这里有一个东西”，还可能声明它承担什么角色、允许包含什么内容、怎样参与交互和数据提交。例如，链接用于导航，按钮用于触发操作，表单用于收集和提交数据。

```html
<a href="/orders/123">查看订单</a>
<button type="button">取消订单</button>
```

这两个元素都能响应点击，但浏览器为它们提供的默认行为不同。链接支持打开新标签页、复制链接地址等导航操作；按钮表达的是操作意图。选择标签，就是选择一套浏览器已经实现的行为。

参考：[链接元素](https://html.spec.whatwg.org/dev/text-level-semantics.html#the-a-element)、[按钮元素](https://html.spec.whatwg.org/dev/form-elements.html#the-button-element)。

## 文档入口：先确定浏览器在解析什么

### 一份基本文档

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="订单查询与处理工作台">
    <title>订单工作台</title>
    <script src="/app.js" defer></script>
  </head>
  <body>
    <main>
      <h1>订单工作台</h1>
      <p>查看和处理当前订单。</p>
    </main>
  </body>
</html>
```

`head` 放置文档元数据及相关资源声明，`body` 承载文档主体。`lang` 声明内容语言，帮助语音朗读、翻译等功能选择合适的处理方式；它不会替你转换字符编码。

### DOCTYPE 不是 HTML 版本开关

`<!DOCTYPE html>` 是文档类型声明，不是普通元素，也不是“启用 HTML5 功能”的指令。浏览器会根据文档声明等条件决定采用标准模式还是兼容旧页面的模式。

新文档使用这条简短声明，不需要附带版本号或 DTD 地址。标准模式、有限怪异模式、怪异模式解决的是历史兼容问题，不是三个不同的 HTML 语言版本。

参考：[DOCTYPE](https://html.spec.whatwg.org/dev/syntax.html#the-doctype)。

### 文件后缀不是解析规则

访问网页时，HTTP 响应中的媒体类型是判断内容处理方式的重要依据。`.html` 是常用命名约定；它不能单独保证响应会作为 HTML 处理。

`text/html` 使用 HTML 解析规则；`application/xhtml+xml` 使用 XML 规则。把标签写成 `<div />`，不会让一个 `text/html` 文档自动进入 XML 模式。

如果页面显示成源码，先检查响应的 `Content-Type`，而不是只检查文件后缀。

参考：[HTML 语法的适用范围](https://html.spec.whatwg.org/dev/syntax.html)、[媒体类型识别](https://mimesniff.spec.whatwg.org/#determining-the-computed-mime-type-of-a-resource)。

## 源码不是 DOM：浏览器会修复结构

### 解析是“分词 + 建树”

浏览器读取 HTML 时，先将字符流转换为标签、文本等 token，再根据当前解析状态构建 DOM。它不是简单地按标签的缩进生成父子关系。

HTML 为许多错误输入规定了恢复规则，因此“没有报错”不等于“结构符合规范”。

```html
<p>订单说明<div>审批记录</div></p>
```

`p` 不允许包含这个 `div`。解析器会提前结束段落；末尾的 `</p>` 在这里还可能产生一个空段落。实际 DOM 的核心结构相当于：

```html
<p>订单说明</p>
<div>审批记录</div>
<p></p>
```

检查这种问题，需要在开发者工具的 Elements 面板看实际 DOM，而不是只看模板源码。

参考：[HTML 树构建规则](https://html.spec.whatwg.org/multipage/parsing.html#tree-construction)、[段落的内容模型](https://html.spec.whatwg.org/dev/grouping-content.html#the-p-element)。

### 服务端渲染为什么容易暴露这个问题

服务端返回的 HTML 会先经过浏览器解析，客户端框架随后再接管页面。如果框架期待的是源码中的结构，而浏览器已经修复了结构，就可能出现 hydration 不一致。

例如，源字符串中的 `<table><tr>...</tr></table>` 可以被解析成包含 `tbody` 的 DOM。通过 DOM API 直接插入节点，则不一定经过同一套 HTML 字符串解析流程。

因此，排查 hydration 时要对照三份结构：服务端输出、浏览器解析后的 DOM、客户端期待的节点树。重点检查段落嵌套、表格结构、交互元素嵌套等位置。

这里的 hydration 分析是对解析规则的工程推论；具体报错行为取决于框架。参考：[表格解析状态](https://html.spec.whatwg.org/multipage/parsing.html#parsing-main-intable)。

### 空元素与“自闭合”不是同一件事

`img`、`input`、`meta`、`br` 等是空元素，不允许包含子内容，也不需要结束标签。HTML 中普通元素末尾的 `/` 不会让它自动闭合：

```html
<!-- 正确：空元素 -->
<img src="/logo.png" alt="公司名称">

<!-- 错误：div不是空元素 -->
<div />
<span>这段内容可能进入前面的div</span>
```

框架模板和 JSX 可以有自己的语法规则，不应直接把那些规则套用到浏览器接收的 HTML 字符串上。

参考：[元素与起止标签](https://html.spec.whatwg.org/dev/syntax.html#elements-2)。

## 属性：字符串并不总是表示字符串含义

### 布尔属性只看是否存在

```html
<button disabled>提交</button>
<button disabled="false">提交</button>
```

两个按钮都会被禁用。`disabled` 是布尔属性，存在就表示开启；字符串 `false` 不是关闭指令，甚至不是符合规范的布尔属性值写法。

在原生 DOM 中应这样修改：

```javascript
button.disabled = false;
// 或者：button.removeAttribute("disabled");
```

类似规则适用于 `checked`、`required`、`multiple` 等布尔属性。

### 不是所有 true / false 属性都是布尔属性

`contenteditable`、`draggable` 是枚举属性，需要按照各自定义的关键字解释；`aria-*` 属性又遵循自己的语义。不能统一按“出现即 true”处理。

```html
<div contenteditable="false">不可编辑的说明</div>
<button type="button" aria-disabled="true">审批</button>
```

`aria-disabled="true"` 用于传达禁用状态，不会自动阻止按钮被点击。实际禁用行为与状态表达需要分别处理。

参考：[布尔与枚举属性](https://html.spec.whatwg.org/dev/common-microsyntaxes.html)、[ARIA disabled](https://www.w3.org/TR/wai-aria-1.2/#aria-disabled)。

### Attribute 和 Property：初始配置与当前状态

```html
<input id="customer" name="customer" value="张三">
```

```javascript
const input = document.querySelector("#customer");
input.value = "李四";

input.getAttribute("value"); // "张三"
input.defaultValue;          // "张三"
input.value;                 // "李四"
```

`getAttribute()` 读取内容属性，返回字符串或 `null`；DOM property 可以表达当前状态。输入框的 `value` 属性提供初始值，`value` property 反映当前输入值，`defaultValue` 则反映默认值。

更深入的一点是：输入框维护“值是否已被修改”的状态。在尚未被修改时，调整 `value` 内容属性可能同步影响当前值；被用户或脚本修改之后，二者不会总是同步。表单重置也会参与这个状态变化。

所以不要用 `getAttribute("value")` 收集用户当前输入，也不要把某一个属性的同步行为推广到所有属性。

参考：[input 的值与 dirty value flag](https://html.spec.whatwg.org/multipage/input.html#the-input-element)。

### 动手观察：输入与重置后，哪个值发生变化

```html
<form id="profile-form">
  <label for="nickname">昵称</label>
  <input id="nickname" name="nickname" value="初始昵称">
  <button type="reset">重置</button>
</form>
<pre id="value-log"></pre>

<script>
  const profileForm = document.querySelector("#profile-form");
  const nickname = document.querySelector("#nickname");
  const valueLog = document.querySelector("#value-log");

  function showValues() {
    valueLog.textContent = JSON.stringify({
      attribute: nickname.getAttribute("value"),
      defaultValue: nickname.defaultValue,
      currentValue: nickname.value,
    }, null, 2);
  }

  nickname.addEventListener("input", showValues);
  profileForm.addEventListener("reset", () => {
    // reset事件先发生，控件的默认重置动作随后才完成。
    queueMicrotask(showValues);
  });
  showValues();
</script>
```

输入新昵称，只有 `currentValue` 跟随变化；点击“重置”，当前值恢复成默认值。这个结果可以直接验证前面的属性与状态区别。

## 表单：浏览器自带的数据提交协议

### 有 id 不代表会提交

```html
<form id="order-form" action="/orders" method="post">
  <label for="customer">客户名称</label>
  <input id="customer" name="customer" required>
  <button type="submit" name="action" value="create">创建订单</button>
</form>
```

`id` 用于元素标识，`label` 的 `for` 引用它；`name` 才是表单提交时的字段名称。

浏览器构造表单数据时，不是把所有输入框照单全收：没有有效 `name` 的普通输入控件、禁用控件、未选中的复选框等，通常不会成为数据条目。

```javascript
const form = document.querySelector("#order-form");
const data = new FormData(form);
console.log([...data.entries()]);
```

同名字段可以产生多个条目。`Object.fromEntries(data)` 会丢失同名字段的多个值；需要保留重复字段时使用 `data.getAll("字段名")`。

### readonly 和 disabled 的区别

| 属性 | 用户能否编辑 | 是否参与提交 | 原生约束校验 |
| --- | --- | --- | --- |
| `disabled` | 不能操作 | 不参与 | 不参与 |
| `readonly` | 不能编辑 | 有 `name` 时通常参与 | 对支持只读的输入控件不参与 |

`readonly` 不是所有控件都支持。例如 `select` 没有原生只读状态，不能靠加一个 `readonly` 属性实现。

### 提交按钮也是提交数据的一部分

用户点击提交按钮时，那个按钮是本次提交的 submitter。它的 `name` 和 `value` 可以区分“保存草稿”与“正式提交”，还可以通过 `formaction`、`formmethod` 覆盖本次提交配置。

但单独执行 `new FormData(form)` 不会凭空知道用户选择了哪个提交按钮。在提交事件中可以显式传入：

```javascript
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = event.submitter
    ? new FormData(form, event.submitter)
    : new FormData(form);
  console.log([...data.entries()]);
});
```

参考：[表单数据条目的构造规则](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#constructing-the-entry-list)、[只读属性](https://html.spec.whatwg.org/dev/input.html#attr-input-readonly)、[FormData 构造器](https://xhr.spec.whatwg.org/#dom-formdata)。

### submit() 与 requestSubmit() 不等价

`form.submit()` 直接发起提交，跳过交互式约束校验，也不触发 `submit` 事件；`form.requestSubmit()` 会执行校验，并在校验通过时触发提交事件。需要保留某个提交按钮的语义，可以调用 `form.requestSubmit(button)`。

普通表单里的按钮应明确写 `type="button"` 或 `type="submit"`。遗漏 `type` 很容易让“添加一行”“打开弹窗”变成表单提交操作。

还有一个不常见的陷阱：控件命名为 `submit`，可能遮蔽表单的同名方法。字段命名也需要避开 DOM API 名称。

原生 `required`、`min`、`max` 等校验适合提供交互反馈，服务端仍需独立验证数据。

参考：[表单提交 API](https://html.spec.whatwg.org/multipage/forms.html#the-form-element)。

### 实战：保存草稿和正式提交共用一个表单

这个示例使用原生校验和提交按钮语义，不向真实接口发送请求，结果直接展示在页面上：

```html
<form id="approval-form">
  <p>
    <label for="approval-title">审批标题</label>
    <input id="approval-title" name="title" required maxlength="80">
  </p>
  <fieldset>
    <legend>通知方式</legend>
    <label><input type="checkbox" name="channels" value="email">邮箱</label>
    <label><input type="checkbox" name="channels" value="sms">短信</label>
  </fieldset>
  <p>
    <label for="approval-no">单据编号</label>
    <input id="approval-no" name="documentNo" value="AP-1001" readonly>
  </p>
  <button type="submit" name="action" value="draft" formnovalidate>
    保存草稿
  </button>
  <button type="submit" name="action" value="submit">正式提交</button>
  <button type="button" id="submit-by-code">通过代码提交</button>
</form>
<pre id="approval-result" aria-live="polite"></pre>

<script>
  const approvalForm = document.querySelector("#approval-form");
  const approvalResult = document.querySelector("#approval-result");
  const finalSubmit = approvalForm.querySelector('[value="submit"]');

  approvalForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = event.submitter
      ? new FormData(approvalForm, event.submitter)
      : new FormData(approvalForm);
    const payload = {
      title: data.get("title"),
      documentNo: data.get("documentNo"),
      channels: data.getAll("channels"),
      action: data.get("action"),
    };
    approvalResult.textContent = JSON.stringify(payload, null, 2);
  });

  document.querySelector("#submit-by-code").addEventListener("click", () => {
    approvalForm.requestSubmit(finalSubmit);
  });
</script>
```

标题留空时，保存草稿仍可进入提交事件，正式提交会被原生校验阻止。勾选两种通知方式，`channels` 保留两个值；只读编号仍参与提交。

接入真实接口时，把展示逻辑换成请求逻辑。先构造 `FormData`，再禁用控件，避免被禁用的字段从数据中消失。服务端仍要独立检查操作权限。

## meta：文档元数据有明确的能力边界

### charset 要在浏览器需要它之前出现

```html
<meta charset="utf-8">
```

规范要求基于 `meta` 的字符编码声明完整出现在文档的前 1024 个字节内。工程上将它放在 `head` 开头，并保证源文件、响应头和实际字节编码一致。

编码识别涉及 BOM、HTTP `Content-Type` 中的 charset 和文档内声明。不要认为末尾补一条 `meta` 就能覆盖所有外部编码信息。排查乱码时同时检查响应头和原始响应字节。

### name 与 http-equiv 不是随便起名的配置项

| 写法 | 作用 | 常见误区 |
| --- | --- | --- |
| `name="description"` | 文档摘要 | 不保证搜索引擎使用，也不是排名开关 |
| `name="viewport"` | 声明视口相关设置 | 不应随意关闭用户缩放能力 |
| `name="referrer"` | 设置文档默认来源信息策略 | 不等于跨域许可 |
| `http-equiv="Content-Security-Policy"` | 声明支持的内容安全策略 | 能力不等同于响应头 |

```html
<meta name="referrer" content="strict-origin-when-cross-origin">
```

`http-equiv` 只有规范定义的处理方式，并不意味着它可以生成任意 HTTP 响应头。需要控制缓存、CORS 等网络行为时，应在服务器响应头层面配置。

参考：[meta 与编码声明](https://html.spec.whatwg.org/dev/semantics.html#the-meta-element)、[viewport 元数据](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport)、[来源信息策略](https://w3c.github.io/webappsec-referrer-policy/#referrer-policy-delivery-meta)。

### meta 中的 CSP 为什么不能替代响应头

```html
<meta http-equiv="Content-Security-Policy"
      content="script-src 'self'; object-src 'none'; base-uri 'self'">
```

该策略在浏览器处理到这条声明后生效，不会追溯保护之前已经处理的内容。`frame-ancestors`、`sandbox`、`report-uri` 等指令不通过 `meta` 生效，也不能用它交付 Report-Only 策略。

因此，生产环境优先在 HTTP 响应头交付 CSP。允许哪些脚本来源、是否存在内联脚本，还需要结合实际构建产物设计，不能直接复制示例作为最终配置。

参考：[CSP 的 meta 交付限制](https://w3c.github.io/webappsec-csp/#meta-element)。

## 语义：把浏览器已经提供的能力用起来

### 链接负责导航，按钮负责操作

```html
<a href="/orders">返回订单列表</a>
<button type="button">刷新订单</button>
```

用 `div` 加点击事件实现按钮，意味着你需要补齐键盘激活、焦点、角色、禁用状态等行为。只添加 `role="button"` 不会自动获得原生按钮的全部行为。

### 可见提示不一定是控件名称

```html
<label for="email">通知邮箱</label>
<input id="email" name="email" type="email"
       aria-describedby="email-help">
<p id="email-help">用于接收审批结果。</p>
```

`label` 给控件提供名称，`aria-describedby` 关联补充说明。`placeholder` 不能代替持久的标签，用户输入后它会消失，也不能提供同等的标签交互。

### 结构标签表达内容职责

`main` 表示页面的主要内容，`nav` 表示主要导航区域，`article` 表示可独立理解或复用的内容，`section` 表示主题分组，`div` 则是没有特定语义的通用容器。

标题层级按内容层次安排，而不是为了让标题看起来符合某种尺寸。通常为页面提供一个清晰的主标题，再用下级标题组织章节。

参考：[页面结构元素](https://html.spec.whatwg.org/dev/sections.html)、[label](https://html.spec.whatwg.org/dev/forms.html#the-label-element)、[ARIA 原生语义使用原则](https://www.w3.org/TR/using-aria/#rule1)。

### 表格要让行与列的关系可识别

```html
<table>
  <caption>待处理订单</caption>
  <thead>
    <tr>
      <th scope="col">订单号</th>
      <th scope="col">客户</th>
      <th scope="col">状态</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">OD-1001</th>
      <td>张三</td>
      <td>待审批</td>
    </tr>
  </tbody>
</table>
```

`caption` 表达整张表的主题，`scope` 表达表头与行列的关联。复杂跨行、跨列表头，还需要进一步设计关联关系。

参考：[表格与表头关联](https://html.spec.whatwg.org/dev/tables.html)。

## 原生交互：折叠说明和确认弹窗

### details / summary：不写脚本也能展开

```html
<details>
  <summary>查看审批规则</summary>
  <p>金额超过一万元时，需要部门负责人审批。</p>
</details>
```

需要默认展开时加 `open`，不是 `open="false"`。这是披露更多内容的控件，不是所有菜单和选项卡的通用替代品。

### dialog：区分打开与模态打开

这个示例在确认后展示结果，不会真的删除订单：

```html
<button type="button" id="open-confirm">删除订单</button>
<dialog id="confirm-dialog" aria-labelledby="confirm-title">
  <form method="dialog">
    <h2 id="confirm-title">确认删除？</h2>
    <p>确认后将执行订单删除操作。</p>
    <button type="submit" value="cancel" autofocus>取消</button>
    <button type="submit" value="confirm">确认</button>
  </form>
</dialog>
<p id="confirm-result" aria-live="polite"></p>

<script>
  const confirmDialog = document.querySelector("#confirm-dialog");
  const confirmResult = document.querySelector("#confirm-result");

  document.querySelector("#open-confirm").addEventListener("click", () => {
    confirmDialog.returnValue = "cancel";
    confirmDialog.showModal();
  });

  confirmDialog.addEventListener("close", () => {
    confirmResult.textContent = confirmDialog.returnValue === "confirm"
      ? "用户已确认，可在此接入删除请求。"
      : "操作已取消。";
  });
</script>
```

`method="dialog"` 用提交关闭弹窗，并把按钮值写入 `returnValue`，不会执行普通网络提交。`show()` 打开非模态弹窗，`showModal()` 打开模态弹窗并限制背景交互；直接写 `open` 不等同于模态打开。

每次打开前将结果初始化为 `cancel`，避免沿用上次确认结果。

参考：[原生交互元素](https://html.spec.whatwg.org/dev/interactive-elements.html)。

## 脚本加载：下载顺序不是执行顺序

下面的规则针对浏览器解析文档时遇到的脚本；动态创建的脚本需要另外分析。

| 写法 | 下载与解析 | 执行时机 | 多个脚本的顺序 |
| --- | --- | --- | --- |
| 外部经典脚本，无 `async` / `defer` | 获取和执行会阻塞解析 | 获取完成后执行 | 按解析遇到的顺序 |
| 外部经典脚本，`defer` | 下载可以与解析并行 | 文档解析后执行 | 按文档顺序 |
| 外部经典脚本，`async` | 下载可以与解析并行 | 就绪后执行，可能打断解析 | 不保证文档顺序 |
| `type="module"`，无 `async` | 获取模块及依赖，可与解析并行 | 文档解析后开始求值 | 存在异步依赖时不能简化成“所有工作依次完成” |

模块脚本不需要再加 `defer`；跨来源模块获取需要满足 CORS。经典脚本同时写 `async` 与 `defer` 时，支持 `async` 的浏览器按 `async` 处理。

```html
<script src="/vendor.js" defer></script>
<script src="/app.js" defer></script>
```

如果 `app.js` 依赖前面的全局变量，把它们改成 `async` 就可能产生偶发错误。

可以用两份脚本观察依赖关系。`vendor.js`：

```javascript
window.formatOrderId = (id) => `订单编号：${id}`;
```

`app.js`：

```javascript
const output = document.querySelector("#order-id");
output.textContent = window.formatOrderId("OD-1001");
```

页面主体放置 `<p id="order-id"></p>`。使用 `defer` 时先定义函数，再调用；改成 `async` 就不能保证这个顺序。真实项目优先用模块导入表达依赖。

参考：[script 的处理模型](https://html.spec.whatwg.org/dev/scripting.html#the-script-element)。

### DOMContentLoaded 不代表应用全部就绪

`DOMContentLoaded` 表示文档解析完成，并且相关延后脚本已按规则执行；它不等待所有图片和异步业务请求。`load` 也不等于“应用数据加载完成”。

延迟加载的图片不会因为你监听了 `load` 就全部提前加载。业务就绪应由应用自己的状态或 Promise 表达。

脚本可能在 `DOMContentLoaded` 已发生后才被动态加载，因此初始化常用下面的写法：

```javascript
function initialize() {
  // 绑定事件或初始化当前页面。
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialize, { once: true });
} else {
  initialize();
}
```

参考：[文档解析结束与事件调度](https://html.spec.whatwg.org/multipage/document-lifecycle.html#the-end)。

## 地址解析：相对路径依赖文档的基准地址

假设当前文档地址为 `https://example.com/docs/html/`，没有 `base` 元素：

| 引用 | 解析结果 |
| --- | --- |
| `./img.png` | `https://example.com/docs/html/img.png` |
| `../img.png` | `https://example.com/docs/img.png` |
| `/img.png` | `https://example.com/img.png` |
| `https://cdn.example.com/img.png` | 使用给定的完整地址 |

相对路径不是相对于 JavaScript 文件所在目录，也不是相对于 Vue 组件源文件目录。构建工具可能先转换资源引用，浏览器最终仍按它实际拿到的 URL 解析。

`<base href="/app/">` 可以改变文档的基准 URL，影响链接、图片等相对地址，包括一些原本看似只在当前页面跳转的片段链接。

排查时可以直接对照内容属性和解析后的地址：

```javascript
document.baseURI;
link.getAttribute("href"); // 原始引用
link.href;                 // 解析后的完整地址
```

参考：[base 元素](https://html.spec.whatwg.org/dev/semantics.html#the-base-element)、[URL 解析](https://url.spec.whatwg.org/#url-parsing)。

## 图片与 iframe：资源声明也在定义行为

### img 的三个不同问题

`alt` 描述图片在当前语境中表达的内容。装饰图片可使用 `alt=""`；有信息含义的图片应提供合适替代文本，而不是重复文件名。

`loading="lazy"` 声明延迟加载意图，不是“立刻下载但稍后显示”。关键内容图片不应不加区分地延迟获取。

`decoding="async"` 是解码提示；它不等于异步请求，也不保证下载完成时图片已经完成解码。需要协调图像解码时可以使用 `image.decode()`，并处理其失败。

参考：[图片元素与解码](https://html.spec.whatwg.org/dev/embedded-content.html#the-img-element)。

### iframe 是独立文档，不是普通容器

```html
<iframe src="https://reports.example.net/view"
        title="订单分析报表"
        sandbox="allow-scripts"
        referrerpolicy="no-referrer"></iframe>
```

iframe 拥有自己的文档和导航环境。`sandbox` 先施加限制，再通过关键字恢复特定能力；`allow-same-origin` 不会把外部页面变成父页面的同源页面，只是保留其原本的来源身份。

嵌入内容与父页面同源时，同时开放 `allow-scripts` 和 `allow-same-origin` 可能让内容移除沙箱限制，因此不能把这组配置视为默认安全配置。

父子页面通过 `postMessage` 通信时，接收方要核对 `event.origin`，必要时还要核对 `event.source` 与数据格式。`iframe` 的 `allow`、`sandbox`、同源限制解决的是不同层面的问题。

参考：[iframe 与沙箱](https://html.spec.whatwg.org/dev/iframe-embed-object.html#the-iframe-element)、[跨文档消息](https://html.spec.whatwg.org/dev/web-messaging.html)。

### 父页面接收消息时做三层检查

接收代码需要给 iframe 添加 `id="report-frame"`，并按实际报表域名配置来源：

```javascript
const reportFrame = document.querySelector("#report-frame");
const reportOrigin = "https://reports.example.net";

window.addEventListener("message", (event) => {
  if (event.origin !== reportOrigin) return;
  if (event.source !== reportFrame.contentWindow) return;

  const data = event.data;
  if (data === null || typeof data !== "object") return;
  if (data.type !== "report-selected") return;
  if (typeof data.reportId !== "string") return;

  console.log("选中的报表：", data.reportId);
});
```

分别检查消息来源、目标窗口和协议字段。前面的 `sandbox="allow-scripts"` 使用不透明来源，其消息来源不会匹配真实报表域名。此示例需要单独评估来源策略，例如可信且与父页面跨源的报表可以保留真实来源身份；不能无条件给同源不可信内容同时开放脚本和来源权限。

## 文本、安全与模板：内容在哪种上下文里被解释

### 需要显示文字时，优先写 textContent

```javascript
const message = document.querySelector("#message");
message.textContent = userInput;
```

`textContent` 写入文本；`innerHTML` 将字符串解释成 HTML。把用户输入放进后者，可能创建事件属性、资源请求等可执行行为。

HTML 文本、属性值、URL、脚本内容是不同上下文，不能指望一次统一替换字符就安全覆盖所有位置。框架是否自动转义、是否使用了绕过转义的 API，需要分别确认。

参考：[DOM 文本写入](https://dom.spec.whatwg.org/#dom-node-textcontent)、[HTML 动态标记插入](https://html.spec.whatwg.org/dev/dynamic-markup-insertion.html)。

### script 中放 JSON 也有结束标签问题

```html
<script type="application/json" id="initial-data">
{"message":"欢迎使用"}
</script>
```

这个类型使内容成为数据块，但 HTML 解析器仍会识别脚本结束标签。服务端直接拼接包含 `</script>` 的字符串，可能提前结束数据块。

应使用适合嵌入 HTML 的序列化方式，例如把 JSON 字符串中的 `<` 序列化为 `\u003C`，并由客户端读取文本后调用 `JSON.parse()`。单独使用普通 `JSON.stringify()` 不会自动解决 HTML 结束标签问题。

参考：[script 内容限制](https://html.spec.whatwg.org/dev/scripting.html#restrictions-for-contents-of-script-elements)。

### template 的内容存放在片段里

```html
<template id="order-row">
  <li>
    <a data-order-link></a>
    <span data-order-status></span>
  </li>
</template>
<ul id="orders"></ul>
```

```javascript
const template = document.querySelector("#order-row");
const orderList = document.querySelector("#orders");
const orders = [
  { id: "OD-1001", status: "待审批" },
  { id: "OD-1002", status: "已完成" },
];
const fragment = document.createDocumentFragment();

for (const order of orders) {
  const row = template.content.cloneNode(true);
  const link = row.querySelector("[data-order-link]");
  link.textContent = order.id;
  link.href = `/orders/${encodeURIComponent(order.id)}`;
  row.querySelector("[data-order-status]").textContent = order.status;
  fragment.append(row);
}

orderList.replaceChildren(fragment);
```

`template` 的内容由 `DocumentFragment` 承载，不是普通元素的直接子节点结构。访问它应使用 `template.content`，插入片段时其中的节点会被移到目标位置。

示例使用文本赋值和固定前缀的 URL，不将订单字段拼接成 HTML。模板行不使用固定 `id`，避免克隆后出现重复 ID。

参考：[template 元素](https://html.spec.whatwg.org/dev/scripting.html#the-template-element)。

## SEO：让搜索引擎发现和理解页面

**SEO（Search Engine Optimization，搜索引擎优化）**关注页面能否被发现、抓取、理解并呈现在搜索结果中。HTML 层面的工作是准确表达内容与导航，提供适当的文档信息，并避免意外阻止索引。

下面结合技术文章页面讲解，搜索行为以 Google 官方文档为参考；不同搜索引擎可能有不同规则。写好标签不保证收录或排名，也不能代替有价值的正文。

### title、description 与正文标题各有作用

```html
<head>
  <meta charset="utf-8">
  <title>HTML 表单：name、label 与提交按钮 - DevTrail</title>
  <meta name="description"
        content="通过代码理解 HTML 表单的字段命名、标签关联与提交行为，并练习原生校验。">
</head>
```

`title` 应准确、简洁地概括当前页，不要让所有页面都叫“首页”，也不要重复堆砌关键词。`description` 是页面摘要，Google 可能采用它，也可能从正文生成与查询更相关的摘要。

正文仍需一个清晰的主标题，以及按内容关系组织的章节：

```html
<main>
  <article>
    <h1>HTML 表单：name、label 与提交按钮</h1>
    <p>这一篇用一个留言表单解释字段如何提交。</p>
    <section>
      <h2>字段为什么需要 name</h2>
      <p>name 是提交数据时的字段名称。</p>
    </section>
    <section>
      <h2>label 如何关联输入框</h2>
      <p>label 的 for 对应控件的 id。</p>
    </section>
  </article>
</main>
```

搜索结果标题不保证逐字使用 `title`。正文标题与文档标题应表达一致的主题，语义元素帮助组织内容，不是“换成 article 就提高排名”的开关。

参考：[搜索结果标题](https://developers.google.com/search/docs/appearance/title-link)、[摘要与 description](https://developers.google.com/search/docs/appearance/snippet)。

### 可抓取链接需要真实的目标地址

```html
<!-- 导航目标明确，链接文字说明内容 -->
<a href="/articles/frontend/html">阅读 HTML 基础语法</a>

<!-- 不能作为发现目标页面的可靠链接 -->
<span onclick="openArticle()">点击这里</span>
```

Google 通常从带 `href` 的 `a` 元素发现页面。前端路由也应最终输出真实链接，而不是只依赖点击事件。锚文本应说明目标内容，不能把站内所有链接都写成“点击这里”。

参考：[可抓取链接与锚文本](https://developers.google.com/search/docs/crawling-indexing/links-crawlable)。

### 图片既需要地址，也需要有意义的替代文本

```html
<figure>
  <img src="/images/html-form-submission.png"
       alt="表单按控件 name 收集数据，并将提交按钮的值加入本次提交">
  <figcaption>表单字段与提交数据的关系。</figcaption>
</figure>
```

让图片位于相关正文附近，提供描述性文件名和合适的 `alt`。不要把 `alt` 写成关键词列表，也不要期望它替代页面正文。

参考：[图片搜索最佳实践](https://developers.google.com/search/docs/appearance/google-images)。

### canonical 表达重复内容的首选地址

相同文章可能因为跟踪参数等原因有多个访问地址。可以在 `head` 中声明希望作为规范版本的 URL：

```html
<link rel="canonical" href="https://example.com/articles/frontend/html">
```

这里使用实际可访问的完整地址。规范链接是规范化信号，不是强制指令，也不是跳转。不同内容页面不应全部指向首页；内部链接、站点地图和规范地址应保持一致。

参考：[规范 URL 的指定方式](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)。

### robots 控制索引，不能保护私密数据

对不希望出现在搜索结果中的页面，可使用：

```html
<meta name="robots" content="noindex">
```

搜索引擎需要抓取页面才能看到这条声明。如果又在 `robots.txt` 中禁止抓取，就不能依赖页面里的 `noindex` 被读取。`noindex` 也不等于权限控制，敏感页面仍应要求认证与授权。

公开内容页不要误加 `noindex`；上线时尤其要检查测试环境配置是否被带入生产。`meta keywords` 不是 Google 的排名优化手段。

参考：[robots 元信息](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag)、[Google 支持的 meta](https://developers.google.com/search/docs/crawling-indexing/special-tags)。

### 结构化数据：用 JSON-LD 补充内容类型

对于真实的技术文章，可以用 `Article` 数据表达标题、作者、日期和图片等信息：

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "HTML 表单：name、label 与提交按钮",
  "author": {
    "@type": "Person",
    "name": "张三",
    "url": "https://example.com/authors/zhangsan"
  },
  "datePublished": "2026-10-14T09:00:00+08:00",
  "dateModified": "2026-10-14T09:00:00+08:00",
  "image": "https://example.com/images/html-form-submission.png"
}
</script>
```

示例中的作者、日期和资源地址要替换成真实内容，并与读者能看到的页面一致。结构化数据帮助搜索引擎理解页面，但不保证获得富媒体结果。

动态生成这段 JSON 时，还需遵守前文关于脚本数据块的安全序列化规则。

参考：[Article 结构化数据](https://developers.google.com/search/docs/appearance/structured-data/article)。

### 单页应用：检查抓取后实际可见的内容

Google 能处理许多 JavaScript 页面，但渲染是流程中的额外阶段。关键正文只有等待脚本和接口执行后才出现时，还需要考虑资源能否访问、脚本是否报错及实际渲染结果。

对于公开文章或产品详情，可以用服务端渲染或静态生成，在初始 HTML 中提供正文、标题和链接。不能把初始空页面认定为一定无法收录，也不能把浏览器里能显示认定为一定能被搜索引擎正确处理。

```html
<!-- 公开内容页的初始响应尽量就有主题和正文 -->
<main>
  <h1>HTML 基础语法</h1>
  <p>一个普通元素通常由开始标签、内容和结束标签组成。</p>
  <a href="/articles/frontend/html-advanced">继续阅读 HTML 进阶</a>
</main>
```

真实不存在的页面应返回合适的 HTTP 状态，不要所有错误地址都返回空内容和 `200`。站点地图可以帮助发现 URL，但提交地图不保证收录。

参考：[JavaScript SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)、[站点地图](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview)。

### 上线前怎么检查

- 对照初始 HTML 和渲染后的 DOM，确认标题、正文、链接及文档信息存在。
- 检查公开页面是否被错误设置为 `noindex`，规范链接是否指向正确页面。
- 检查链接与资源返回状态，避免无效地址和误导性错误页面。
- 用 Google Search Console 的 URL 检查功能确认实际抓取与索引情况。
- 用富媒体搜索结果测试检查结构化数据，而不是只检查 JSON 是否符合语法。

这部分优化的是发现和理解页面的条件。内容质量、网站整体情况等因素仍然会影响最终搜索表现。

## 项目里如何检查 HTML

检查代码时，应同时看源文档、浏览器 DOM 和用户实际操作结果：

- 标签含义是否匹配操作：导航用链接，动作使用按钮。
- 内容模型是否允许当前嵌套，服务端输出与客户端期待是否一致。
- 按钮的类型是否明确，表单字段是否有正确的 `name`。
- 禁用、只读、当前值与默认值是否按原生规则处理。
- 编码、标题、语言和文档策略是否明确，响应头是否与文档声明一致。
- 脚本依赖是否依赖不受保证的执行顺序。
- 动态内容是否进入了正确的文本、URL 或 HTML 上下文。

使用 [Nu HTML Checker](https://validator.w3.org/nu/) 检查内容模型和标记错误，再用开发者工具与键盘操作验证真实行为。校验器可以发现结构问题，但不能证明业务交互正确，也不能代替安全检查。

HTML 的能力不取决于标签写了多少，而取决于是否准确使用了浏览器的原生协议，并清楚哪些行为仍需由应用自己负责。
