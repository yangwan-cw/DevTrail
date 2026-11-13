---
title: Nvim 的基础配置
---

# Nvim 的基础配置

Neovim 继承了 Vim 的编辑模型、选项体系与部分兼容行为。它的默认设置既考虑通用场景，也受到历史习惯和终端环境的影响，并不一定符合从图形化 IDE 转过来的使用习惯。与此同时，Neovim 也一直在改进默认值，不能把所有不符合个人习惯的行为都理解为历史缺陷。

这一章的目标，是在不依赖插件的前提下，把基础行为调整到自己理解、能够维护的状态。每项配置都说明作用与取舍，而不是直接套用一份不知道为什么存在的配置清单。

## 配置放在哪里

延续 [Neovim 与 Lua](./neovim-lua.md) 的目录结构：

```text
~/.config/nvim/
├── init.lua
└── lua/
    └── config/
        ├── options.lua
        ├── keymaps.lua
        └── appearance.lua
```

`options.lua` 管理选项，`keymaps.lua` 管理快捷键，`appearance.lua` 处理背景等外观。目录名称是组织约定，需要在入口中显式加载。

```lua
-- init.lua
vim.g.mapleader = " "
vim.g.maplocalleader = " "

require("config.options")
require("config.keymaps")
require("config.appearance")
```

已有配置时应按模块合并，不要重复声明同一组设置。以下配置都是 Lua 代码，写入对应文件，不是在 Zsh 中执行。

## 我当前使用的基础配置

下面保留我实际采用的配置写法，集中放入 `lua/config/options.lua`，由 `init.lua` 中的 `require("config.options")` 加载。它与后文逐项讲解的示例存在个人取舍差异，例如当前使用 **2 空格缩进、关闭搜索结果持续高亮、8 行滚动留白**，请不要将两套选项不加区分地重复粘贴。

```lua
-- utf8
vim.g.encoding = "UTF-8"
vim.o.fileencoding = 'utf-8'
-- jkhl 移动时光标周围保留8行
vim.o.scrolloff = 8
vim.o.sidescrolloff = 8
-- 使用相对行号
vim.wo.number = true
vim.wo.relativenumber = true
-- 高亮所在行
vim.wo.cursorline = true
-- 显示左侧图标指示列
vim.wo.signcolumn = "yes"
-- 右侧参考线，超过表示代码太长了，考虑换行
vim.wo.colorcolumn = "80"
-- 缩进2个空格等于一个Tab
vim.o.tabstop = 2
vim.bo.tabstop = 2
vim.o.softtabstop = 2
vim.o.shiftround = true
-- >> << 时移动长度 进入 normal 模式，:> 
vim.o.shiftwidth = 2
vim.bo.shiftwidth = 2
-- 空格替代tab
vim.o.expandtab = true
vim.bo.expandtab = true
-- 新行对齐当前行，用于按下enter 时是否自动对齐上一行的缩进
vim.o.autoindent = true
vim.bo.autoindent = true
vim.o.smartindent = true
-- 搜索大小写不敏感，除非包含大写
vim.o.ignorecase = true
vim.o.smartcase = true
-- 搜索不要高亮
vim.o.hlsearch = false
-- 边输入边搜索
vim.o.incsearch = true
-- 命令行高为2，提供足够的显示空间
vim.o.cmdheight = 2
-- 文件被外部程序修改后，Neovim 是否自动重新读取文件。
vim.o.autoread = true
vim.bo.autoread = true
-- 禁止折行超过窗口时，不进行自动换行
vim.wo.wrap = false
-- 光标在行首尾时<Left><Right>可以跳到下一行
vim.o.whichwrap = '<,>,[,]'
-- 允许未保存的切换到另一个buffer，而不强制保存
vim.o.hidden = true
-- 在 Neovim 的所有常用模式中启用鼠标操作。总而言之，能用鼠标操作 nvim
vim.o.mouse = "a"
-- 禁止创建备份文件
vim.o.backup = false
vim.o.writebackup = false
vim.o.swapfile = false
-- 将 Neovim 的部分空闲触发操作的等待时间设置为 300 毫秒（0.3 秒）。Neovim 有些操作不需要每次按键都立即执行，而是等待你暂时停止输入后再触发。
vim.o.updatetime = 300
-- 设置 timeoutlen 为等待键盘快捷键连击时间500毫秒，可根据需要设置
vim.o.timeoutlen = 500
-- split window 从下边和右边出现
vim.o.splitbelow = true
vim.o.splitright = true
-- 当 Neovim 弹出代码补全菜单时，只展示候选项，不自动选中或插入第一个候选项。
vim.g.completeopt = "menu,menuone,noselect,noinsert"
-- 样式
vim.o.background = "dark"
vim.o.termguicolors = true
vim.opt.termguicolors = true
-- 不可见字符的显示，这里只把空格显示为一个点
vim.o.list = true
vim.o.listchars = "space:·"
-- 补全增强
vim.o.wildmenu = true
-- Dont' pass messages to |ins-completin menu|
vim.o.shortmess = vim.o.shortmess .. 'c'
-- 补全最多显示10行
vim.o.pumheight = 10
-- 永远显示 tabline
vim.o.showtabline = 2
-- 使用增强状态栏插件后不再需要 vim 的模式提示
vim.o.showmode = false
```

### 配置作用与取舍

| 分类 | 当前选择 | 说明 |
| --- | --- | --- |
| 编码 | UTF-8 | 文件写入编码设为 UTF-8；内部编码见下方修正说明 |
| 滚动留白 | 上下 8 行、左右 8 列 | `sidescrolloff` 的单位是列，不是行；靠近文件边界时无法始终保留足量上下文 |
| 行号与标记 | 绝对 + 相对行号、固定 signcolumn | 方便相对移动，并预留诊断、Git 等标记的位置，不会自动产生这些标记 |
| 参考线 | 第 80 列 | 只是视觉参考，不会强制折行或格式化 |
| 缩进 | 2 空格、空格替代 Tab | 作为基础规则；语言、EditorConfig 或格式化器仍可覆盖 |
| 搜索 | 忽略大小写，大写词敏感；关闭持续高亮 | `incsearch` 仍允许输入搜索词时预览匹配 |
| 命令区 | 高度 2 | 提供更多消息空间，也会占用底部编辑区域 |
| 外部修改 | autoread | 文件未有本地修改等条件满足、且触发检查时可重读，并非持续监听所有磁盘变化 |
| 换行与鼠标 | 不折行、支持鼠标、左右键跨行 | `whichwrap` 这里主要配置方向键，不等于让 `h/l` 跨行 |
| 备份与恢复 | 关闭 backup、writebackup、swapfile | 属于个人取舍，减少备份和交换文件，也减少这些机制提供的恢复保障 |
| 等待时间 | updatetime 300、timeoutlen 500 | 单位毫秒；前者关联 CursorHold 等行为，不是通用刷新率，后者是映射连击等待时间 |
| 分屏 | 下方与右侧 | 决定新分屏的默认位置 |
| 外观 | 深色背景、真彩色、显示空格点 | `background` 不是主题选择，也不会自动沿用 Desert 背景 |
| 补全与提示 | 菜单最多 10 行、减少部分消息 | 原生补全选项与后续补全插件的配置需要区分 |
| 顶部与模式提示 | 始终显示 tabline、关闭 showmode | tabline 是标签页栏；未安装状态栏插件时关闭模式提示也会少一个模式指示入口 |

### 两处需要修正的选项写法

上面的代码保留了原始写法，但下面两行设置的是全局变量，不是同名编辑器选项：

```lua
vim.g.encoding = "UTF-8"
vim.g.completeopt = "menu,menuone,noselect,noinsert"
```

Neovim 内部固定使用 UTF-8，通常无需设置内部 `encoding`。文件写入编码可以保留 `vim.o.fileencoding = "utf-8"`。若要设置原生补全行为，应将 `vim.g.completeopt` 改成：

```lua
vim.opt.completeopt = { "menu", "menuone", "noselect", "noinsert" }
```

这不会自动安装补全引擎，也不保证后续插件完全沿用原生菜单行为。可以在 Neovim 中执行 `:set completeopt?` 查看真正生效的值。

### 可以合并的重复设置

`vim.o`、`vim.bo`、`vim.wo` 涉及不同作用域：全局或全局 / 局部选项、当前缓冲区选项、当前窗口选项。这里的若干重复赋值可以按需求整理为 `vim.opt` 写法，例如：

```lua
vim.opt.tabstop = 2
vim.opt.shiftwidth = 2
vim.opt.expandtab = true
vim.opt.autoindent = true
vim.opt.autoread = true
vim.opt.termguicolors = true
```

`vim.o.termguicolors` 与 `vim.opt.termguicolors` 不必同时设置。窗口局部选项也需要注意后续窗口和插件可能有自己的覆盖行为。

接下来的内容逐项解释基础配置思路，数值是教学示例；实际使用以本节记录的个人选择为准。

## 编辑行为：行号、缩进和移动

将以下内容写入 `lua/config/options.lua`：

```lua
local opt = vim.opt

-- 当前行显示绝对行号，其余行显示与光标的距离
opt.number = true
opt.relativenumber = true

-- 基础缩进使用 4 个空格
opt.expandtab = true
opt.tabstop = 4
opt.shiftwidth = 4
opt.softtabstop = 4
opt.smartindent = true

-- 高亮当前行，尽量保留光标上下的可见上下文
opt.cursorline = true
opt.scrolloff = 6

-- 长行不在屏幕内自动折行，便于观察代码结构
opt.wrap = false

-- 分屏时，新窗口默认出现在右侧或下方
opt.splitright = true
opt.splitbelow = true
```

| 配置 | 为什么调整 | 需要知道的取舍 |
| --- | --- | --- |
| 相对行号 | 方便结合 `5j`、`3k` 等移动命令 | 不习惯时可以关闭 `relativenumber` |
| 空格缩进 | 建立明确的基础缩进规则 | Go、Makefile 等应遵守各语言与项目规范 |
| 光标行高亮 | 快速定位当前编辑位置 | 最终颜色由编辑器主题决定 |
| 关闭折行 | 避免长代码行在视觉上分裂 | 长行需要横向滚动，写文章时也可以开启折行 |
| 分屏方向 | 新面板的位置更容易预期 | 这是个人习惯，不是原有行为错误 |

缩进选项不能代替格式化器。文件类型配置、EditorConfig 和后续格式化工具可能覆盖局部缩进设置，遇到差异时使用 `:verbose setlocal shiftwidth?` 查看来源。

## 搜索：输入方便，结果可控

继续加入 `options.lua`：

```lua
-- 默认忽略大小写，搜索词包含大写字母时改为区分大小写
vim.opt.ignorecase = true
vim.opt.smartcase = true

-- 输入搜索词时预览匹配，并保留匹配高亮
vim.opt.incsearch = true
vim.opt.hlsearch = true
```

在 `keymaps.lua` 中加入清除高亮的入口：

```lua
vim.keymap.set("n", "<leader>h", "<cmd>nohlsearch<CR>", {
  desc = "清除搜索高亮",
})
```

这里依次按空格、`h` 即可清除当前搜索高亮，不会删除搜索词，也不会永久关闭 `hlsearch`。

## 光标：不同模式有不同形状

在 `options.lua` 中设置：

```lua
vim.opt.guicursor = "n-v-c:block,i-ci-ve:ver25,r-cr:hor20,o:hor50"
```

普通模式使用方块，插入模式使用竖线，替换模式使用下划线，帮助区分当前按键会执行操作还是输入文本。

终端中的光标形状需要终端支持。Ghostty 的 `cursor-style` 是终端默认光标，Neovim 运行时会根据自己的模式请求切换光标，两者不冲突。

## 背景：让 Neovim 与 Ghostty Desert 衔接

终端主题和编辑器主题是两套设置。Ghostty 使用 Desert 时，终端背景为深灰色；Neovim 的默认配色可能使用另一种深色背景，因而出现明显的内外色差。

先确认 Ghostty 自身的留白配置。如果已经设置为 0，仍有颜色差异，应继续检查编辑器背景，而不是反复减少边距：

```ini
# Ghostty 配置，不是 Lua
window-padding-x = 0
window-padding-y = 0
```

如果希望编辑区沿用终端背景，将下面代码写入 `lua/config/appearance.lua`：

```lua
local function use_terminal_background()
  vim.api.nvim_set_hl(0, "Normal", { bg = "NONE" })
  vim.api.nvim_set_hl(0, "NormalNC", { bg = "NONE" })
end

-- 切换编辑器配色后重新应用
local group = vim.api.nvim_create_augroup("UserTerminalBackground", { clear = true })
vim.api.nvim_create_autocmd("ColorScheme", {
  group = group,
  callback = use_terminal_background,
})

use_terminal_background()
```

`Normal` 对应普通编辑区域，`NormalNC` 对应非活动窗口。`bg = "NONE"` 清除显式背景，让终端背景显露出来；它不是将 Ghostty 的 Desert 主题安装到 Neovim。

`nvim_set_hl` 会替换对应高亮组的定义，此处选择让普通文字也使用默认前景色。主题若依赖这些组的特定前景与样式，需要结合主题设置进一步调整。浮动窗口、状态栏和其他插件有各自的高亮组，不会全部跟着改变。

自动命令用于在后续执行 `:colorscheme` 时重新处理背景。只在启动时设置一次，可能被后来加载的主题覆盖。

## 全局隐藏末尾空行标记

`~` 表示缓冲区末尾后的空行，会出现在普通编辑窗口和部分插件视图中。只修改 Dashboard 不会改变其他窗口，可在 `appearance.lua` 中加入：

```lua
vim.opt.fillchars:append({ eob = " " })
```

若空行区域还有背景差异，应检查 `EndOfBuffer` 以及插件专用组，例如 `NeoTreeNormal`、`NeoTreeNormalNC`、`NeoTreeEndOfBuffer`。本机已统一清除这些区域的显式背景，并保留原有文字高亮，在 ColorScheme 与 VimEnter 后重新应用。浮动窗口、选择行、状态栏和参考线仍可有独立背景，不应将所有高亮一律清空。

## 剪贴板：按需要与系统互通

如果希望普通复制、删除和粘贴操作使用系统剪贴板，可在 `options.lua` 加入：

```lua
vim.opt.clipboard = "unnamedplus"
```

这也会让删除操作影响系统剪贴板，不只是复制。若不希望如此，可以保留默认行为，需要时显式使用 `"+y` 复制和 `"+p` 粘贴。

剪贴板访问依赖可用 provider。macOS 中可以通过 `:checkhealth` 检查相关状态。此项为可选设置，不必为了“基础配置完整”强行开启。

## 保存与退出：建立少量明确的快捷键

在 `keymaps.lua` 中集中维护：

```lua
local map = vim.keymap.set

map("n", "<leader>w", "<cmd>write<CR>", { desc = "保存文件" })
map("n", "<leader>h", "<cmd>nohlsearch<CR>", { desc = "清除搜索高亮" })
map("n", "<leader>sv", "<cmd>vsplit<CR>", { desc = "左右分屏" })
map("n", "<leader>sh", "<cmd>split<CR>", { desc = "上下分屏" })

map("n", "<C-h>", "<C-w>h", { desc = "左侧窗口" })
map("n", "<C-j>", "<C-w>j", { desc = "下方窗口" })
map("n", "<C-k>", "<C-w>k", { desc = "上方窗口" })
map("n", "<C-l>", "<C-w>l", { desc = "右侧窗口" })
```

这里只增加常用入口，保存失败时仍保留原有错误提示。退出继续使用 `:q`，有未保存修改时先处理提示，不把强制丢弃操作绑定为随手就能触发的快捷键。

## 不必顺手关闭的功能

交换文件、持久撤销、备份和鼠标经常出现在配置清单中，但并不需要一律禁用。交换文件有恢复用途，鼠标可以辅助拖动分屏；是否关闭应由实际需求决定。

也不要仅为了缩短快捷键等待时间就随意减小所有超时设置，或为避免环境警告关闭检查。先确认问题来源，再调整对应选项。

## 如何验证

保存后重启 Neovim，检查行号、缩进、分屏方向、模式光标和背景。下面的命令在 Neovim 内执行：

```vim
:set number? relativenumber? wrap?
:verbose setlocal shiftwidth?
:verbose nmap <Space>w
:highlight Normal
:messages
:checkhealth
```

要判断问题是否来自个人配置，可以退出后在 Shell 执行 `nvim --clean` 对比。完整的路径确认、加载排查与耗时检查见 [Neovim 与 Lua](./neovim-lua.md#配置验证与排错)。

## 参考文档

- [Neovim 默认行为](https://neovim.io/doc/user/vim_diff/)
- [选项参考](https://neovim.io/doc/user/options/)
- [Lua 配置指南](https://neovim.io/doc/user/lua-guide.html)
- [高亮 API](https://neovim.io/doc/user/api/#nvim_set_hl())
