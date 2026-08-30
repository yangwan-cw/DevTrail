---
title: Neovim-基础设置与快捷键
---

# Neovim-基础设置与快捷键

基础编辑行为放在 `~/.config/nvim/lua/basic.lua`。当前配置开启了绝对行号和相对行号，缩进宽度统一为 4，使用空格代替 Tab，开启智能缩进，关闭自动换行，开启真彩色、当前行高亮和固定符号列，同时让分屏默认向右、向下打开。

几个最容易影响手感的设置是：`number` 显示当前行号，`relativenumber` 方便用 Vim motion 跳行，`expandtab` 把 Tab 转成空格，`shiftwidth = 4` 控制缩进宽度，`wrap = false` 避免长行自动折行，`clipboard = "unnamedplus"` 让 Neovim 尽量和系统剪贴板互通。

当前基础配置：

```lua
local opt = vim.opt

opt.number = true
opt.relativenumber = true
opt.hidden = true
opt.tabstop = 4
opt.shiftwidth = 4
opt.expandtab = true
opt.smartindent = true
opt.wrap = false
opt.termguicolors = true
opt.cursorline = true
opt.signcolumn = "yes"
opt.clipboard = "unnamedplus"
opt.splitright = true
opt.splitbelow = true
```

快捷键放在 `~/.config/nvim/lua/keymaps.lua`，当前 `<leader>` 是空格。也就是说文档里写 `<leader>w`，实际按法就是 `Space w`。

| 快捷键 | 作用 |
| --- | --- |
| `<leader>w` | 保存当前文件 |
| `<leader>q` | 退出当前窗口 |
| `<leader>Q` | 强制退出全部窗口 |
| `<C-h>` | 切到左侧窗口 |
| `<C-j>` | 切到下方窗口 |
| `<C-k>` | 切到上方窗口 |
| `<C-l>` | 切到右侧窗口 |
| `<A-Left>` | 当前窗口变窄 |
| `<A-Right>` | 当前窗口变宽 |
| `<A-Up>` | 当前窗口变高 |
| `<A-Down>` | 当前窗口变矮 |
| `<leader>h` | 清除搜索高亮 |
| `<leader>.` | 查看当前行诊断浮窗 |

这里要特别注意：当前配置里查看当前行错误详情是 `<leader>.`，不是旧文档里写过的 `<leader>e`。`<leader>e` 现在属于 `neo-tree` 文件树切换。写代码时如果某一行有报错，把光标放到这一行，按 `Space .` 就能打开诊断浮窗。

`hidden = true` 的意义也很实用：它允许在当前文件未保存时切换到其他 buffer，避免频繁遇到 `E37: No write since last change` 这类提示。它不是帮你自动保存，而是让 buffer 可以暂时隐藏。

