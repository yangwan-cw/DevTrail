---
title: Neovim 与 Lua：从安装到基础配置
---

# Neovim 与 Lua：从安装到基础配置

本文核对的本机环境为 macOS、**Neovim v0.12.6**，内置 LuaJIT。

## Neovim 是什么

Neovim（Nvim）是一款从 Vim 发展而来的开源文本编辑器，保留模式化编辑的操作方式，并提供 Lua 扩展接口、内置 LSP 客户端、异步任务、终端及远程 API 等能力。

它首先是编辑器。代码补全菜单、文件浏览、语言诊断和调试等完整开发体验，需要将编辑器能力、语言工具与插件组合起来。安装 Neovim 不等于安装了所有语言的开发环境。

### 核心概念

| 概念 | 含义 |
| --- | --- |
| Buffer（缓冲区） | 编辑器中加载的文本，不一定已有磁盘文件 |
| Window（窗口） | 显示某个缓冲区的视图；多个窗口可以显示同一个缓冲区 |
| Tab page（标签页） | 一组窗口布局，并不简单等同于一个文件 |
| Mode（模式） | 决定按键是在执行编辑动作，还是输入文字 |

Ghostty 是外部终端窗口，Neovim 的窗口是编辑器内部的分屏，两者的快捷键和作用范围不同。

可在 Neovim 中执行 `:help nvim` 和 `:help windows` 进一步阅读。

## 为什么选择 Neovim

Vi、Vim 与 Neovim 有继承关系，但不是同一个程序。Vim 在 Vi 的编辑模型上增加了丰富能力，Neovim 则从 Vim 分支发展，重点改进扩展与嵌入接口。

| 对比 | Vi | Vim | Neovim |
| --- | --- | --- | --- |
| 主要定位 | 经典模式化文本编辑器 | 功能丰富的 Vi 改进版 | 注重可扩展性和集成能力的 Vim 分支 |
| 配置与扩展 | 传统命令和有限配置，取决于实现 | Vimscript、现代版本的 Vim9 script 等 | Vimscript、内置 Lua 及 API |
| 生态 | 基础编辑操作 | 成熟插件生态 | 活跃的 Lua 插件生态 |
| 本系列用途 | 理解操作来源 | 理解与 Neovim 的继承关系 | 实际搭建的编辑器 |

现代 Vim 也具备异步任务、终端和插件能力，不能将它简单理解为“只能基础编辑”。系统中的 `vi` 命令也可能指向 Vim 等实现，不能仅凭命令名判断。

选择 Neovim，主要是为了统一使用 Lua 组织配置，并接入后续规划的 LSP、补全、搜索与调试工作流。Vi 适合基础编辑或受限环境，但不符合这里搭建可扩展开发环境的目标。

关系与差异可参考 [Neovim 官方介绍](https://neovim.io/) 和内置帮助 `:help vim-differences`。

## 安装 Neovim

macOS 使用 Homebrew：

```shell
brew install neovim
nvim --version
command -v nvim
```

包名是 `neovim`，启动命令是 `nvim`。本机版本输出的开头是：

<pre class="devtrail-example-output" v-pre><samp>NVIM v0.12.6
Build type: Release
LuaJIT 2.1.1792588164</samp></pre>

输出中的 LuaJIT 表示 Neovim 已提供 Lua 执行环境。仅为了编写 Neovim 配置，不需要再单独安装 Lua 或 LuaJIT。

安装后运行 `nvim`，能够进入编辑界面并正常退出，即可完成基本验证。更新 Homebrew 安装版本使用 `brew upgrade neovim`。

安装说明：[Neovim 官方安装文档](https://neovim.io/doc/install/)。

## Neovim 的运行方式

### 启动与打开文件

下面的命令在 Shell 中执行：

```shell
# 启动空编辑器
nvim

# 打开文件；文件不存在时会创建待保存的缓冲区
nvim example.txt

# 同时打开多个文件，它们会成为缓冲区
nvim first.txt second.txt

# 不加载个人配置，用于排错
nvim --clean
```

文件只有保存后才会写入磁盘。父目录不存在时，需要先创建父目录。

### 基本模式

| 模式 | 进入方式 | 用途 |
| --- | --- | --- |
| Normal（普通） | 按 Esc 返回 | 移动、删除、复制、粘贴和组合编辑操作 |
| Insert（插入） | 普通模式按 `i` | 输入文字 |
| Visual（可视） | 普通模式按 `v` | 选择文本后操作 |
| Command-line（命令行） | 普通模式按 `:` | 保存、退出、打开文件和执行命令 |

启动后通常处于普通模式，直接按字母不一定会输入文字。先按 `i` 输入，完成后按 Esc 返回普通模式。

### 基本操作

| 操作 | 按键 / 命令 |
| --- | --- |
| 移动 | `h` 左、`j` 下、`k` 上、`l` 右，或方向键 |
| 保存 | `:w` 后回车 |
| 退出当前窗口 | `:q` 后回车，有未保存修改时会阻止退出 |
| 保存并退出当前窗口 | `:wq` 后回车 |
| 放弃修改并退出当前窗口 | `:q!` 后回车 |
| 退出全部窗口 | `:qa` 后回车 |
| 打开其他文件 | `:edit 文件路径` |
| 查看 / 切换缓冲区 | `:ls`、`:bnext`、`:bprevious` |
| 撤销 / 重做 | `u` / Ctrl + R |
| 搜索 | `/关键词` 后回车，`n` 查找下一个 |
| 打开帮助 | `:help` |

建议运行 `:Tutor`，按交互教程练习基础编辑。

## Neovim 配置文件

macOS 默认配置入口为：

`~/.config/nvim/init.lua`

若设置 `XDG_CONFIG_HOME`，通常改为 `$XDG_CONFIG_HOME/nvim/init.lua`；`NVIM_APPNAME` 也可以影响配置目录。最可靠的方式是在 Neovim 内查询实际位置：

```vim
:lua print(vim.fn.stdpath("config"))
:echo $MYVIMRC
```

第一条显示配置目录，第二条查看本次加载的用户配置入口。使用干净启动或没有入口文件时，后者可能为空。

Neovim 可以使用 `init.lua` 或 `init.vim` 作为入口，不要同时放置两者。本文统一使用 Lua。已有配置时先备份、阅读再合并，不要直接覆盖。

没有个人配置文件也能启动，此时使用默认行为。Neovim 不会因为安装成功就自动创建你的配置方案。

加载与路径说明：[官方启动文档](https://neovim.io/doc/user/starting/)。

## Lua 是什么

Lua 是一种轻量、可嵌入的脚本语言，适合宿主程序提供扩展能力。Neovim 暴露接口后，Lua 就可以用来设置选项、定义快捷键和调用插件。

先掌握下面几种语法即可：

```lua
-- 单行注释
local name = "Neovim" -- 字符串
local width = 4       -- 数字
local enabled = true  -- 布尔值
local missing = nil   -- 没有值

-- table 同时承担列表和键值映射的用途
local languages = { "Lua", "Go", "Rust" }
local options = { number = true, tabstop = 4 }

-- Lua 的列表下标通常从 1 开始
print(languages[1])
print(options.number)

local function greet(value)
  return "Hello, " .. value -- .. 用来拼接字符串
end

if enabled then
  print(greet(name))
end

for index, language in ipairs(languages) do
  print(index, language)
end
```

Lua 中只有 `false` 和 `nil` 在条件判断中视为假，`0` 和空字符串也为真。变量优先使用 `local`，减少意外的全局状态。

Lua 语法与 Neovim 提供的接口需要区分：`local`、函数、table 是 Lua；`vim.opt`、`vim.api` 是 Neovim 的宿主接口。

参考：[Lua 官方手册](https://www.lua.org/manual/5.1/) 和 [Neovim Lua 指南](https://neovim.io/doc/user/lua-guide.html)。Neovim 的 Lua 环境与随意安装的独立 Lua 最新版不一定采用相同语言版本与扩展。

## Neovim 与 Lua 的关系

Lua 在 Neovim 内执行配置；Neovim 通过全局 `vim` 对象提供编辑器接口。

| 接口 | 作用 | 示例 |
| --- | --- | --- |
| `vim.opt` | 设置编辑器选项 | `vim.opt.number = true` |
| `vim.g` | 设置全局编辑器变量 | `vim.g.mapleader = " "` |
| `vim.keymap.set` | 定义快捷键 | 绑定普通模式的保存操作 |
| `vim.cmd` | 执行 Ex 命令 | `vim.cmd("nohlsearch")` |
| `vim.fn` | 调用 Vim 函数 | `vim.fn.stdpath("config")` |
| `vim.api` | 调用编辑器 API | `vim.api.nvim_get_current_buf()` |

例如，在 Neovim 内执行下面的命令，行号会立即出现：

```vim
:lua vim.opt.number = true
```

这次交互执行只改变当前会话。想在下次启动时仍生效，需要写入配置文件。也不要在 Zsh 中直接输入 `vim.opt.number = true`，它不是 Shell 命令。

## Neovim 配置目录规划

先采用以下结构：

`~/.config/nvim/`

- `init.lua`
- `lua/`
  - `config/`
    - `options.lua`
    - `keymaps.lua`
  - `plugins/` — 后续接入插件管理器时使用，本章可不创建

`init.lua` 是入口。`lua/` 是 Neovim 查找 Lua 模块的位置，`config/` 和 `plugins/` 是本系列选择的组织约定，不是放进去就自动加载的特殊目录。

```lua
require("config.options")
```

这条语句可以加载 `lua/config/options.lua`。模块名不带 `lua/` 前缀，也不写 `.lua` 后缀。`require()` 首次执行后会缓存模块，重复调用通常不会重新执行文件。

后续插件管理器需要显式读取 `plugins/`，本章不会提前 `require` 尚未创建的插件配置。

## 编写基础配置

以下示例不依赖任何插件。若已有 `init.lua` 或 `init.vim`，请先备份并合并；首次搭建时，在 Shell 中执行：

```shell
mkdir -p ~/.config/nvim/lua/config
nvim ~/.config/nvim/init.lua
```

这里假设使用默认配置目录。如果第 5 节查到不同路径，请使用实际路径。

### init.lua：配置入口

```lua
-- Leader 必须在定义相关快捷键之前设置
vim.g.mapleader = " "
vim.g.maplocalleader = " "

require("config.options")
require("config.keymaps")
```

### lua/config/options.lua：基础选项

创建并编辑 `~/.config/nvim/lua/config/options.lua`：

```lua
local opt = vim.opt

-- 当前行显示绝对行号，其他行显示相对行号
opt.number = true
opt.relativenumber = true

-- 使用空格缩进，基础宽度为 4
opt.expandtab = true
opt.tabstop = 4
opt.shiftwidth = 4
opt.softtabstop = 4
opt.smartindent = true

-- 高亮光标所在行，移动时尽量保留上下文
opt.cursorline = true
opt.scrolloff = 6

-- 普通模式方块，插入模式竖线，替换模式下划线
opt.guicursor = "n-v-c:block,i-ci-ve:ver25,r-cr:hor20,o:hor50"

-- 搜索包含大写字母时区分大小写
opt.ignorecase = true
opt.smartcase = true
opt.hlsearch = true
opt.incsearch = true
```

缩进是基础默认设置，文件类型插件、EditorConfig 或后续格式化器可能按语言覆盖局部选项。光标形状由终端支持情况决定，与 Ghostty 自身的默认光标设置不是同一层。

### lua/config/keymaps.lua：快捷键

创建并编辑 `~/.config/nvim/lua/config/keymaps.lua`：

```lua
local map = vim.keymap.set

-- 普通模式：依次按空格、w 保存，不是同时按下
map("n", "<leader>w", "<cmd>write<CR>", { desc = "保存文件" })

-- 清除搜索高亮
map("n", "<leader>h", "<cmd>nohlsearch<CR>", { desc = "清除搜索高亮" })

-- 分屏与窗口切换
map("n", "<leader>sv", "<cmd>vsplit<CR>", { desc = "左右分屏" })
map("n", "<leader>sh", "<cmd>split<CR>", { desc = "上下分屏" })
map("n", "<C-h>", "<C-w>h", { desc = "左侧窗口" })
map("n", "<C-j>", "<C-w>j", { desc = "下方窗口" })
map("n", "<C-k>", "<C-w>k", { desc = "上方窗口" })
map("n", "<C-l>", "<C-w>l", { desc = "右侧窗口" })
```

`n` 表示普通模式，`<leader>` 在这里代表空格，`<CR>` 代表回车。`desc` 是快捷键描述，不会自行弹出提示面板。使用 `vim.keymap.set` 时默认不会递归展开映射。

### 检查是否生效

创建三个文件后，退出再正常运行 `nvim example.txt`。按 `i` 输入几行文字，按 Esc，检查行号、当前行高亮和光标变化；依次按空格、`w` 保存文件。

也可以在 Neovim 中查询：

```vim
:set number? relativenumber?
:set expandtab? tabstop? shiftwidth?
:verbose nmap <Space>w
:lua print(vim.fn.stdpath("config"))
```

先使用重启验证，不要将反复 `require()` 当成完整重载方案；缓存、插件状态和自动命令可能导致重载与干净启动的结果不同。

## 配置验证与排错

### 健康检查

在 Neovim 内执行：

```vim
:checkhealth
```

它会检查当前环境和相关功能。某些可选 provider 或未使用功能的提示，不代表编辑器不可用；根据自己实际使用的功能处理，不要为了消除全部警告盲目安装依赖。

### 查看错误与加载记录

```vim
:messages
:scriptnames
:verbose set shiftwidth?
:verbose nmap <Space>w
```

`messages` 查看消息与错误，`scriptnames` 辅助查看加载记录，`verbose` 用于定位选项或映射最后在哪里设置。

| 现象 | 优先检查 |
| --- | --- |
| 配置完全没生效 | `stdpath("config")`、`$MYVIMRC`、是否使用 `--clean` 启动 |
| `module ... not found` | 文件路径、大小写、require 名称与文件是否存在 |
| Lua 语法错误 | 报错文件与行号，括号、引号、逗号和 `end` 是否配对 |
| 快捷键没反应 | 当前模式、Leader 设置顺序，以及终端是否拦截按键 |
| 缩进与设置不一致 | 用 `:verbose setlocal shiftwidth?` 查看局部选项来源 |

可在 Shell 中启动一个干净实例，对比是否只有个人配置下出现问题：

```shell
nvim --clean
```

也可以无界面执行配置，但它不能验证字体、光标与交互体验：

```shell
nvim --headless '+lua print(vim.v.errmsg)' +qa
```

检查完整输出中的启动错误，不要仅凭进程退出码判断配置正确。

### 启动耗时

在 Shell 中执行，使用一个新的日志路径：

```shell
nvim --startuptime /tmp/nvim-startup.log
```

进入后退出，再查看日志：

```shell
less /tmp/nvim-startup.log
```

如果重复使用同一路径，日志可能追加；比较时应使用不同文件。也可以使用 `nvim --clean --startuptime /tmp/nvim-clean-startup.log` 对比基础启动耗时。日志反映启动各阶段的时间，不等于输入延迟或所有后续延迟加载功能的开销。

## 后续方向

完成这一章后，应该得到一份不依赖插件的基础配置。下一步再接入 lazy.nvim，逐项增加搜索、语言服务、补全等能力，让每次新增配置都可以单独验证。

## 参考文档

- [Neovim 官方文档](https://neovim.io/doc/)
- [安装](https://neovim.io/doc/install/)
- [启动与配置加载](https://neovim.io/doc/user/starting/)
- [Lua 配置指南](https://neovim.io/doc/user/lua-guide.html)
- [Lua 模块与执行环境](https://neovim.io/doc/user/lua/)
- [Lua 5.1 官方手册](https://www.lua.org/manual/5.1/)
