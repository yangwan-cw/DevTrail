---
title: Neovim
---

# Neovim

这一组文章记录我当前正在使用的 Neovim 配置，内容已经按照 `/Users/wangzhaobin/.config/nvim` 的最新配置重新整理，不直接照搬旧文档。旧文档里还保留过 `telescope`、`nvim-cmp` 之类说法，但当前真实配置已经改成 `snacks.nvim` 和 `blink.cmp`，所以这里以当前配置为准。

这套配置可以先理解成一个终端里的轻量 IDE：左侧有文件树，顶部有 buffer 标签，底部有状态栏，搜索由 `snacks.nvim` 提供，语法高亮由 `nvim-treesitter` 提供，LSP 负责错误提示、跳转定义、重命名和格式化，`blink.cmp` 负责补全和函数签名提示，Rust 由 `rustaceanvim` 单独增强，AI 能力由 `codecompanion.nvim` 接入。

最核心的配置目录是 `~/.config/nvim`，也就是 `/Users/wangzhaobin/.config/nvim`。入口文件是 `init.lua`，基础编辑行为放在 `lua/basic.lua`，快捷键放在 `lua/keymaps.lua`，插件按功能拆到 `lua/plugins/*.lua`。这种结构的好处是后面要改哪一块就找哪一个文件，不需要在一个超长配置里翻来翻去。

建议阅读顺序是：先看从 0 到 1 安装与配置结构，知道 Neovim、依赖、目录、`init.lua`、`lazy.nvim` 和每个插件文件怎么写；再看基础设置与快捷键，熟悉日常操作；然后看文件树与搜索，把打开文件、搜索文件、搜索内容这条链路跑通；接着看界面与编辑增强；最后看 LSP、补全、诊断、Rust 和 AI。

## 当前能力

| 能力 | 当前实现 |
| --- | --- |
| 插件管理 | `lazy.nvim` |
| 主题 | `tokyonight.nvim` |
| 文件树 | `neo-tree.nvim` |
| 文件与内容搜索 | `snacks.nvim` + `/opt/homebrew/bin/rg` |
| 语法高亮 | `nvim-treesitter` |
| LSP | `mason.nvim`、`mason-lspconfig.nvim`、`nvim-lspconfig` |
| 补全 | `blink.cmp` + `LuaSnip` |
| 顶部标签 | `bufferline.nvim` |
| 底部状态栏 | `lualine.nvim` |
| 注释 | `Comment.nvim`、`neogen` |
| Rust 增强 | `rustaceanvim` |
| AI 助手 | `codecompanion.nvim` |
