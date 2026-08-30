---
title: Neovim-LSP、补全、诊断、Rust 与 AI
---

# Neovim-LSP、补全、诊断、Rust 与 AI

LSP 是 Neovim 变得像 IDE 的关键。错误提示、跳转定义、查找引用、重命名、格式化、悬浮文档，大多来自语言服务器。当前配置由 `mason.nvim` 安装语言服务器，`mason-lspconfig.nvim` 负责把 Mason 和 LSP 配置接起来，`nvim-lspconfig` 负责启用语言服务器，`blink.cmp` 负责把补全能力声明传给 LSP。

当前 Mason 确保安装的语言服务器有 `lua_ls`、`pyright`、`ts_ls`、`clangd`、`gopls`、`jdtls`。当前真正启用的 LSP 是 `clangd`、`gopls`、`jdtls`、`lua_ls`、`pyright`、`ts_ls`。Rust 没有交给 `mason-lspconfig` 自动启用，而是由 `rustaceanvim` 单独管理，避免同一个 Rust buffer 启动两个 `rust-analyzer`。

| 语言 | LSP |
| --- | --- |
| C / C++ | `clangd` |
| Go | `gopls` |
| Java | `jdtls` |
| Lua | `lua_ls` |
| Python | `pyright` |
| TypeScript / JavaScript | `ts_ls` |
| Rust | `rustaceanvim` 管理 `rust-analyzer` |

LSP attach 到当前文件后，这些快捷键才会生效：`gd` 跳转定义，`gD` 跳转声明，`gr` 查看引用，`gi` 跳转实现，`K` 查看悬浮文档，`<leader>rn` 重命名，`<leader>ca` 代码操作，`<leader>f` 格式化，`<leader>k` 上一个诊断，`<leader>j` 下一个诊断。

当前全局诊断显示在 `init.lua` 里配置：错误、警告、信息、提示会在符号列显示 `E`、`W`、`I`、`H`，行内虚拟文本会显示 `●` 前缀，浮窗使用圆角边框并显示来源。查看当前行具体错误使用 `<leader>.`，也就是 `Space .`。这对你在 nvim 里看错误最直接：光标放到报错行，按 `Space .` 看详细说明，用 `Space j` 和 `Space k` 在不同错误之间跳转。

补全由 `blink.cmp` 提供，配置文件是 `~/.config/nvim/lua/plugins/cmp.lua`。当前补全源是 `lsp`、`path`、`snippets`、`buffer`、`codecompanion`，片段引擎是 `LuaSnip`。`<C-j>` 打开补全并显示文档，`<C-e>` 关闭补全，`<CR>` 接受候选项，`<Tab>` 选择下一个候选项或跳到下一个 snippet 占位，`<S-Tab>` 选择上一个候选项或跳回上一个 snippet 占位，`<C-b>` 和 `<C-f>` 滚动补全文档。

Rust 增强由 `rustaceanvim` 提供，配置文件是 `~/.config/nvim/lua/plugins/rustaceanvim.lua`。当前 `rust-analyzer` 开启了 `cargo.allFeatures = true`，检查命令使用 `clippy`，并启用过程宏支持。Rust 文件中 `K` 会触发 Rust hover actions，`<leader>ca` 执行 Rust code action，`<leader>rr` 查看可运行项，`<leader>rt` 查看可测试项，`<leader>rm` 展开宏。

AI 助手由 `codecompanion.nvim` 提供，配置文件是 `~/.config/nvim/lua/plugins/codecompanion.lua`。当前 chat、inline、cmd 三种策略都使用 `deepseek` adapter，API Key 从 macOS Keychain 的 `codecompanion-deepseek-api-key` 读取并写入 `DEEPSEEK_API_KEY` 环境变量。常用快捷键是 `<leader>at` 切换对话，`<leader>af` 打开动作面板，`<leader>an` 新建对话，`<leader>aa` 询问代码，`<leader>ap` 基于当前 buffer 提问。

最常用的排查命令是 `:LspInfo`、`:Mason`、`:checkhealth`、`:Lazy`。打开一个真实项目文件后，如果没有跳转和诊断，先执行 `:LspInfo` 看 LSP 有没有 attach；如果语言服务器没装好，执行 `:Mason`；如果补全不出现，先确认文件类型正确，再看 LSP 是否 attach，最后看 `blink.cmp` 是否被 `:Lazy` 正常加载。

