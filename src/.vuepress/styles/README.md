# 样式维护

所有样式由 `index.scss` 引入；调整页面时优先修改对应文件。

| 文件 | 职责 |
| --- | --- |
| config.scss | 全站主题配置 |
| palette.scss | Hope 主题色板扩展 |
| content.scss | 通用正文规则，不放页面专属布局 |
| home.scss | 首页首屏、按钮、栏目卡片和响应式布局 |
| about.scss | 关于页布局、个人信息与故事 |
| project.scss | 项目实战分类与作品展示 |
| life.scss | 生活、相册页面样式预留 |
| _work-cards.scss | 关于页与项目页共用的作品卡片 mixin |
| nav.scss / sidebar.scss | 顶部导航和侧边栏外观 |
| layout-full.scss | 桌面正文间距、目录位置与工具栏占位宽度 |
| toc.scss | 文章目录外观 |
| toc-toolbar.scss | 目录工具栏外观、面板与交互状态 |
| ai-floating.scss | AI 浮动按钮与面板 |
| footer.scss | 全站页脚 |

页面专属规则使用页面类名限定作用域。公共组件放在共用模块中，避免复制到各页面。响应式与深色模式规则跟随其所属模块。正文默认字号由主题管理，不重复设置。
