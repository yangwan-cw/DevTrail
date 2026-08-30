---
title: Neovim-界面与编辑增强
---

# Neovim-界面与编辑增强

主题由 `tokyonight.nvim` 提供，配置文件是 `~/.config/nvim/lua/plugins/tokyonight.lua`。当前主题启动时立刻加载，优先级是 1000，并且开启透明背景，让 sidebars 和 floats 也保持透明。配置里还单独处理了 Rust macro 相关高亮，让宏显示得更清楚。

启动页由 `snacks.nvim` 的 dashboard 提供，配置文件是 `~/.config/nvim/lua/plugins/dashboard.lua`。直接执行 `nvim` 时会显示 ASCII 标题、快捷入口和启动信息；执行 `nvim 文件名` 时会直接进入文件，不会把启动页当成必须停留的页面。

顶部标签由 `bufferline.nvim` 提供，配置文件是 `~/.config/nvim/lua/plugins/bufferline.lua`。它把多个 buffer 做成类似标签栏的效果，并且会显示 LSP 诊断数量。`<Tab>` 切到下一个 buffer，`<S-Tab>` 切到上一个 buffer，`<leader>bd` 关闭当前 buffer，`<leader>bo` 关闭其他 buffer，`<leader>br` 关闭右侧 buffer，`<leader>bl` 关闭左侧 buffer，`<leader>1` 到 `<leader>9` 可以跳到对应编号的 buffer。

底部状态栏由 `lualine.nvim` 提供，配置文件是 `~/.config/nvim/lua/plugins/lualine.lua`。当前状态栏会显示模式、Git 分支、diff、诊断、文件名、编码、换行格式、文件类型、进度和光标位置。它的价值不是装饰，而是让你写代码时随时知道当前文件状态。

缩进参考线由 `indent-blankline.nvim` 提供，配置文件是 `~/.config/nvim/lua/plugins/indent-blankline.lua`。当前缩进字符是 `│`，并且开启 scope，帮助你看清代码块层级。它排除了 `help`、`dashboard`、`lazy`、`mason`、`neo-tree` 这些不适合显示缩进线的文件类型。

自动括号由 `nvim-autopairs` 提供，配置文件是 `~/.config/nvim/lua/plugins/autopairs.lua`。进入插入模式后，输入 `(`、`[`、`{`、`"`、`'` 这类左侧符号时，会自动补右侧符号，减少机械输入。

普通注释由 `Comment.nvim` 提供，配置文件是 `~/.config/nvim/lua/plugins/comment.lua`。当前 `<leader>/` 是行注释或取消行注释，`<leader>?` 是块注释或取消块注释。文档注释由 `neogen` 提供，配置文件是 `~/.config/nvim/lua/plugins/neogen.lua`，使用 `<leader>cg` 生成函数或方法的文档注释。

这些增强项不用一次背完，刚开始最常用的是 `Tab` 切文件、`Space b d` 关 buffer、`Space /` 注释、`Space c g` 生成注释。界面插件只是让信息更清楚，真正提效的还是文件跳转、错误查看和代码补全。

