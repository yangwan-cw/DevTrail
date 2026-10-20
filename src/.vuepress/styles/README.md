# 样式维护

`index.scss` 是 VuePress 自动加载的样式入口，负责按顺序组合各模块。`config.scss` 是 Hope 自动读取的配置入口，通过 `@forward` 导出 `tokens/_theme.scss` 中的主题变量。这两个入口保留在当前目录。

## 模块目录

| 目录 | 职责 |
| --- | --- |
| `tokens/` | Sass 主题变量，不输出页面选择器 |
| `base/` | 通用正文排版 |
| `layout/` | Hope 布局覆盖：导航、侧边栏、正文空间、目录和页脚 |
| `components/` | GitHub 链接、自适应导航、作品卡片、相册、目录工具栏及 AI 面板 |
| `pages/` | 首页、关于页、项目页的专属布局 |

模块使用 `_名称.scss`，通过 `@use` 引入。页面只能组合组件，不把页面专属规则放入基础层。响应式、深色模式及减少动态效果规则跟随所属模块。第三方主题的 `.vp-*`、`.theme-container`、`#toc` 等选择器只在需要适配时保留原名。

## 命名约定

- 自定义类使用 `devtrail-` 前缀，组件内部使用 `block__element--modifier`。现有组件的独立子块允许使用 `devtrail-work-grid`、`devtrail-work-card` 等明确名称。
- 页面外层使用 `devtrail-*-page`；关于页内部使用 `devtrail-about__*`，相册使用 `devtrail-photo-album__*`。
- 关于页与项目页共享的作品卡片使用 `devtrail-work-*`，不要再使用关于页专属命名。由调用方在页面容器上提供 `--devtrail-work-accent`、`--devtrail-work-muted`、`--devtrail-work-border` 三个变量。
- 自定义 CSS 变量同样使用 `--devtrail-` 前缀；主题提供的 `--vp-*` 和布局变量保留原名。
- `is-*` 仅作为组件状态，必须与组件类组合使用。动态拼接的类也属于有效引用，不能仅凭全文搜索没有完整字符串就删除。
- 改类名时同步修改 Markdown、Vue/TypeScript 渲染代码、DOM 查询与 frontmatter 选择器。例如相册 `photoSwipe` 与预览图片类名必须一致。

## 修改与验证

先通过 `index.scss` 查找所属模块，保持入口顺序以免改变覆盖关系。`_work-cards.scss` 只导出 mixin，由关于页和项目页分别提供作用域。

执行 `pnpm docs:build` 验证。对纯重构还应比较编译后的选择器与声明，并检查首页、关于页、项目页、相册及文档页的桌面和移动布局；不要通过更改主题自带类名来解决命名问题。
