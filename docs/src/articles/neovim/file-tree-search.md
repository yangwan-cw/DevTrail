---
title: Neovim-文件树与搜索
---

# Neovim-文件树与搜索

文件树由 `neo-tree.nvim` 提供，配置文件是 `~/.config/nvim/lua/plugins/neo-tree.lua`。当前配置会在启动 Neovim 时自动显示左侧文件树，并且启用 Git 状态、诊断信息、当前文件跟随定位、隐藏文件显示、`.gitignore` 文件显示和 libuv 文件监听。

常用入口是 `<leader>e`，实际按法是 `Space e`。它执行的是 `:Neotree toggle filesystem reveal=true`，作用是切换文件树并定位当前文件。文件树宽度当前设置为 30，打开 Neovim 后会自动执行 `Neotree show filesystem reveal left`。

文件树里常用操作可以先记这几个：`a` 新建文件或目录，`d` 删除，`r` 重命名，`yy` 复制，`p` 粘贴，`R` 刷新，`s` 分屏打开。因为不同版本的 neo-tree 默认键位可能略有变化，真正不确定时可以在 neo-tree 窗口里按 `?` 查看帮助。

搜索由 `snacks.nvim` 的 picker 提供，配置文件是 `~/.config/nvim/lua/plugins/snacks.lua`。当前搜索内容显式使用 `/opt/homebrew/bin/rg`，也就是 Homebrew 安装的 `ripgrep`。如果 `<leader>fg` 没有结果或报找不到 `rg`，优先检查 `rg --version` 和 `/opt/homebrew/bin/rg` 是否存在。

| 快捷键 | 作用 |
| --- | --- |
| `<leader>ff` | 搜索当前工作目录下的文件 |
| `<leader>fg` | 搜索当前工作目录下的内容 |
| `<leader>fs` | 搜索当前文件内容 |
| `<leader>fb` | 搜索已打开的 buffer |
| `<leader>gf` | 搜索 Git 跟踪文件 |
| `<leader>fr` | 搜索最近文件 |
| `<leader>fh` | 搜索帮助文档 |

使用时可以这样理解：想找文件就按 `Space f f`，想搜项目里的文字就按 `Space f g`，想在当前大文件里找函数或变量就按 `Space f s`，想只在 Git 管理的文件里找就按 `Space g f`。

如果搜索打开了但结果不对，先在 Neovim 里执行 `:pwd` 看当前工作目录是不是项目根目录。`snacks.picker.files({ cwd = vim.fn.getcwd(), hidden = true, ignored = true })` 会从当前工作目录开始搜，所以工作目录错了，搜索范围也会错。

文件树适合浏览项目结构，搜索适合快速跳转。日常开发里更高效的习惯是：大概知道文件位置时用文件树，知道文件名或内容关键字时直接用 `snacks` 搜索。

