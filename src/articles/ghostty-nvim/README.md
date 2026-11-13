---
title: Ghostty + Nvim 配置-概述
---

# Ghostty + Nvim 配置：概述
今年，由于工作上有出差的计划，我决定购买一台 MacBook 作为日常开发和移动办公设备。
在实际使用一段时间后，我逐渐喜欢上了 macOS。除了简洁、统一的界面设计和流畅的交互体验，更吸引我的是它基于 Unix 的系统架构。对于开发者而言，这意味着可以在拥有优秀桌面体验的同时，使用熟悉的 Shell、命令行工具以及 Unix 开发环境。
随着使用的深入，我开始尝试将更多开发工作转移到终端，希望构建一套简洁、高效、可定制，轻量的开发环境。

经过自己的一段时间了解，我最终选择了 Ghostty + Neovim 的组合：

**Ghostty**：一款高性能、跨平台的终端模拟器，提供 GPU 加速渲染、原生系统体验以及丰富的自定义配置。

**Neovim**：一款高度可扩展的终端文本编辑器，通过插件、LSP 和快捷键配置，可以构建完整的代码编辑环境。

所以编写此文用于记录从 0 到 1 的安装，欣赏安装过程，

## Ghostty 和 Nvim 分别负责什么

### 文档
- [Ghostty 官方文档](https://ghostty.org/docs)
- [Neovim 官方帮助](https://neovim.io/doc/)

### Ghostty：终端模拟器

Ghostty 是一款开源、跨平台的终端模拟器（Terminal Emulator），主要面向 macOS 和 Linux，注重运行性能、原生系统体验以及可定制性。 首先需要理解什么是终端模拟器。 在早期计算机系统中，用户通常通过物理终端与计算机交互。随着图形操作系统的发展，物理终端逐渐被软件取代。终端模拟器就是用软件提供类似的交互界面，让用户能够通过文本命令与操作系统进行交互。 不过，终端模拟器本身并不负责解释和执行 Shell 命令。
以 macOS 为例，当我们打开 Ghostty 时，它通常会启动一个 Shell，例如 Zsh。用户输入的命令由 Shell 负责解析，再由操作系统执行对应的程序。

例如：

```shell
cd ~/Projects
ls -la
git status
```
Ghostty 主要负责显示命令及程序的输出，并处理键盘输入、字体渲染、颜色显示和窗口交互等工作。

**Ghostty 的核心能力：**

1. 终端渲染：通过 GPU 加速渲染终端内容，提高大量文本输出时的显示性能。

2. 窗口管理：支持多个终端标签页、窗口和分屏，便于同时处理不同任务。

3. 字体配置：支持自定义字体、字号及字体特性，改善代码与特殊符号的显示效果。

4. 主题与外观：支持自定义颜色主题、背景透明度、窗口边距和光标样式。

5. 快捷键管理：允许自定义终端操作的快捷键，提高日常使用效率。

6. 跨平台支持：支持 macOS 和 Linux，并尽可能利用不同平台的原生能力。

Ghostty 的设计理念是提供一个快速、稳定且符合操作系统使用习惯的终端环境。 需要注意，Ghostty 不是 Shell，也不是代码编辑器。它提供的是运行 Shell 和终端应用程序的环境。

### Neovim：高度可定制的文本编辑器

Neovim（通常简称 Nvim）是一款开源文本编辑器，基于 Vim 发展而来，目标是改善 Vim 的扩展能力、现代化接口以及开发体验。 与 VS Code、IntelliJ IDEA 等图形化编辑器不同，Neovim 可以直接运行在终端中，通过键盘操作完成代码编辑。 Neovim 最具代表性的特点是模式化编辑（Modal Editing）。
传统编辑器通常以输入文本为主要交互方式，而 Neovim 将不同的操作划分为多个模式。

**Neovim 的核心能力：**
1. 高效文本编辑：通过模式化编辑和组合命令完成复杂的文本操作。

2. 语法解析与高亮：可通过 Tree-sitter 等工具实现更准确的代码语法高亮。

3. 语言服务器支持：通过 LSP（Language Server Protocol）实现代码补全、定义跳转、引用查找以及错误诊断。

4. 插件扩展：通过插件管理器安装文件搜索、项目导航、Git 集成、自动补全等功能。

5. 窗口与缓冲区管理：支持在编辑器内部打开多个文件、分屏和标签页。

6. 配置与自动化：通过 Lua 编写配置，定制快捷键、编辑行为和插件功能。

7. 外部工具集成：可以结合 Git、编译器、调试器、代码格式化工具及其他命令行程序完成开发任务。



##  我期望能够解决什么问题
1. 足够简洁：减少不必要的界面元素和功能干扰，让开发环境专注于代码和实际工作。
2. 美观统一：统一终端、编辑器、字体、配色和状态栏，形成简洁、协调的视觉体验。在没有这个计划之前，我主要编码工具为 IDEA 家族，但是 IDEA 家族为每一款语言都设计了编码， 反复切换非常的累。
3. 快捷键舒适： 建立统一、符合操作习惯的快捷键体系，减少复杂组合键和记忆成本。与第二个原因一致
4. 去除鼠标：尽可能通过键盘完成文件搜索、代码编辑、窗口切换、终端操作和项目管理。
5. 能同时开启多个项目：能够同时打开多个项目，并在项目、终端和编辑器之间快速切换。
6. 启动足够的快：缩短终端和编辑器的启动时间，避免过多插件影响性能，确保操作流畅。
7. 提供 Git 操作： 不用多说
8. 开发能力完整： Go，Rust，Java，前端三板斧，C++，C，Python，Lua，




## 值得一说
虽然本文以 Ghostty + Neovim 为主题，但在实际搭建过程中，仅依靠这两个工具还不足以构成完整的终端开发环境。因此，本文将以 Ghostty 和 Neovim 为两大核心板块，围绕终端环境与代码编辑器展开配置。其他工具则根据实际需求逐步引入，作为整个开发环境的补充，而不单独构成主要内容。
最终目标是通过合理的工具组合，搭建一套简洁、美观、快速、易于维护的 macOS 终端开发环境。


## 规划

接下来将围绕终端环境和 Neovim 编辑器两部分展开配置。下面列出计划使用的工具及其职责，实际搭建时按需要逐步引入。

### 终端环境（Ghostty 生态）

| 分类 | 技术 / 工具 | 解决什么问题 |
| --- | --- | --- |
| 终端模拟器 | Ghostty | 提供 GPU 加速的终端环境，管理窗口、标签页、分屏及终端渲染 |
| Shell | Zsh | 负责命令解析、环境变量、命令历史及 Shell 脚本执行 |
| 提示符美化 | Starship | 显示 Git 分支、项目路径、语言版本、执行耗时等信息 |
| 终端字体 | [Nerd Fonts](./nerd-fonts.md) | 提供开发字体及图标字符，解决终端图标显示问题 |
| 颜色主题 | [Desert](./desert.md) | 设置 Ghostty 的终端配色，搭配独立配置的 Starship 提示符 |
| 终端增强 | [终端增强工具](./terminal-tools.md) | 搜索与导航、文件查看、Git 操作、会话管理及系统监控 |

### 编辑器（Neovim 生态）

本次更新的是后续搭建的工具规划，不代表这些插件已经安装。采用 Neovim + Lua + lazy.nvim 自行组织配置，按需求逐项接入插件。

#### 新旧方案差异

| 调整 | 旧版 | 新版 | 说明 |
| --- | --- | --- | --- |
| 移除配置发行版 | LazyVim | 自行配置 Neovim | 不使用配套发行版，通过 Lua 和 lazy.nvim 逐项组织插件 |
| 新增 | 未单列文件侧边栏 | neo-tree.nvim | 补充项目目录树，与底部状态栏和 oil.nvim 区分 |
| 新增 | 未单列通用 UI 工具 | snacks.nvim | 集中提供多种界面与效率功能 |
| 替换 | telescope.nvim | Snacks Picker | 文件和文本搜索改用 snacks.nvim 的 Picker，不是另一个独立插件 |
| 新增 | Mason 集成未单列 | mason-lspconfig.nvim | 明确语言工具安装与 LSP 配置的衔接 |
| 替换 | LuaSnip | Neovim 原生 Snippet | 先使用基础片段能力，复杂片段需求再评估 |
| 主题候选 | 待选 | Catppuccin / Tokyo Night / Nord | 仅为 Neovim 候选，不改变 Ghostty 使用 Desert 的选择 |
| 不再单列 | toggleterm.nvim | snacks.nvim 的终端功能 | 终端入口归入通用效率工具 |
| 不再单列 | project.nvim | 项目导航需求归入 Snacks Picker 等工作流 | 不视为完全等价替代，具体根目录与项目识别规则后续配置 |
| 暂不纳入 | nvim-autopairs、Comment.nvim、bufferline.nvim | 未列入新版清单 | 不表示已卸载或功能完全被替代，按后续需求决定 |
| 保留 | 编辑、LSP、补全、格式化、Git、调试、会话等主体工具 | 沿用原有主体方案 | 分类名称与描述作了整理 |

#### 新版规划

| 分类 | 推荐技术 / 插件 | 解决什么问题 | 官网 / GitHub |
| --- | --- | --- | --- |
| 编辑器 | Neovim | 提供模式化编辑、缓冲区、窗口和 Lua 扩展能力 | [官网 / 文档](https://neovim.io/) |
| 配置语言 | Lua | 管理配置、插件、快捷键和自动化逻辑 | [官网 / 文档](https://www.lua.org/) |
| 插件管理 | lazy.nvim | 插件安装、更新、依赖管理和延迟加载 | [GitHub](https://github.com/folke/lazy.nvim) |
| 主题 | Catppuccin / Tokyo Night / Nord | 候选配色，统一编辑器界面及代码高亮颜色 | [主题参考](https://github.com/catppuccin/nvim) |
| UI 与效率工具 | snacks.nvim | 提供文件搜索、通知、终端、仪表盘等功能 | [GitHub](https://github.com/folke/snacks.nvim) |
| 启动页 | [Snacks Dashboard](./neovim-dashboard.md) | 无文件启动时展示欢迎页、常用操作、最近文件等入口；已启用 | [GitHub](https://github.com/folke/snacks.nvim/blob/main/docs/dashboard.md) |
| 状态栏 | lualine.nvim | 显示模式、文件、Git 分支和诊断信息 | [GitHub](https://github.com/nvim-lualine/lualine.nvim) |
| 图标 | nvim-web-devicons | 显示文件类型及界面图标 | [GitHub](https://github.com/nvim-tree/nvim-web-devicons) |
| 文件侧边栏 | [neo-tree.nvim](./neovim-neo-tree.md) | 以树形侧边栏浏览项目目录，并展示文件、缓冲区和 Git 状态 | [GitHub](https://github.com/nvim-neo-tree/neo-tree.nvim) |
| 文件浏览 | [oil.nvim](./neovim-oil.md) | 以编辑文本的方式管理文件和目录 | [GitHub](https://github.com/stevearc/oil.nvim) |
| 文件及文本搜索 | [Snacks Picker](./neovim-snacks-picker.md) | 快速查找文件、文本、缓冲区和项目符号 | [GitHub](https://github.com/folke/snacks.nvim) |
| 快速跳转 | [flash.nvim](./neovim-flash.md) | 使用少量按键完成屏幕内快速跳转 | [GitHub](https://github.com/folke/flash.nvim) |
| 快捷键提示 | which-key.nvim | 自动展示可用快捷键 | [GitHub](https://github.com/folke/which-key.nvim) |
| 语法解析 | nvim-treesitter | 语法树解析、代码高亮和结构识别 | [GitHub](https://github.com/nvim-treesitter/nvim-treesitter) |
| 语言服务 | nvim-lspconfig | 配置语言服务器，提供诊断、跳转等能力 | [GitHub](https://github.com/neovim/nvim-lspconfig) |
| 语言工具管理 | mason.nvim | 安装 LSP、Formatter、Linter 和 DAP 工具 | [GitHub](https://github.com/mason-org/mason.nvim) |
| LSP 安装集成 | mason-lspconfig.nvim | 连接 Mason 和 Neovim LSP 配置 | [GitHub](https://github.com/mason-org/mason-lspconfig.nvim) |
| 智能补全 | blink.cmp | 提供补全引擎和候选菜单 | [GitHub](https://github.com/Saghen/blink.cmp) |
| 代码片段 | Neovim 原生 Snippet | 提供基础代码片段展开和占位符跳转 | [官网 / 文档](https://neovim.io/doc/user/lua.html) |
| 代码格式化 | conform.nvim | 集成 gofmt、Prettier、StyLua 等格式化工具 | [GitHub](https://github.com/stevearc/conform.nvim) |
| 代码检查 | nvim-lint | 集成外部静态检查工具 | [GitHub](https://github.com/mfussenegger/nvim-lint) |
| Git 状态 | gitsigns.nvim | 在编辑器中显示代码修改及差异 | [GitHub](https://github.com/lewis6991/gitsigns.nvim) |
| Git 交互 | Lazygit | 可视化管理提交、分支、暂存和冲突 | [GitHub](https://github.com/jesseduffield/lazygit) |
| 诊断列表 | trouble.nvim | 集中展示代码错误、警告、引用和定义 | [GitHub](https://github.com/folke/trouble.nvim) |
| 调试框架 | nvim-dap | 支持断点、单步调试和变量检查 | [GitHub](https://github.com/mfussenegger/nvim-dap) |
| 调试界面 | nvim-dap-ui | 提供变量、调用栈、断点等调试面板 | [GitHub](https://github.com/rcarriga/nvim-dap-ui) |
| 会话恢复 | persistence.nvim | 保存和恢复项目编辑会话 | [GitHub](https://github.com/folke/persistence.nvim) |

主题栏中的链接指向 Catppuccin；其他候选可分别查阅 [Tokyo Night](https://github.com/folke/tokyonight.nvim) 和 [Nord](https://github.com/shaunsingh/nord.nvim)。

语言服务、补全菜单和代码片段分别由不同部分配合完成；Mason 负责工具安装，不等于已完成每门语言的配置。格式化器、Linter、调试适配器和运行时也需要按语言准备。

文件侧边栏、文件编辑和搜索是不同入口：neo-tree.nvim 用于树形目录导航，oil.nvim 用于像编辑文本一样管理目录，Snacks Picker 用于快速搜索，lualine.nvim 则是底部状态栏。neo-tree.nvim 已按对应章节完成本机安装与配置。

#### 旧版规划（保留对照）

| 分类 | 技术 / 插件 | 解决什么问题 |
| --- | --- | --- |
| 编辑器 | Neovim | 提供模式化编辑、缓冲区、窗口、Lua 配置和扩展能力 |
| 配置基础 | Lua | 用于组织 Neovim 配置、快捷键及插件逻辑 |
| 插件管理 | lazy.nvim | 管理插件安装、更新及依赖关系，通过延迟加载减少启动开销 |
| 基础配置方案 | LazyVim | 提供现成的现代化 Neovim 配置体系，减少初始搭建成本 |
| 主题美化 | 待选 | 按阅读习惯单独配置 Neovim 的颜色、语法高亮及插件界面 |
| 状态栏 | lualine.nvim | 显示文件、模式、Git 分支、诊断等信息 |
| 图标支持 | nvim-web-devicons | 为文件类型及插件界面提供图标 |
| 文件浏览 | oil.nvim | 以可编辑缓冲区的方式管理文件和目录 |
| 文件搜索 | telescope.nvim | 搜索文件、代码、缓冲区、Git 提交及符号 |
| 快速跳转 | flash.nvim | 通过少量按键快速跳转至屏幕中的目标位置 |
| 快捷键提示 | which-key.nvim | 展示可用快捷键，降低快捷键记忆成本 |
| 语法解析 | nvim-treesitter | 提供基于语法树的高亮与代码结构识别 |
| LSP 配置 | nvim-lspconfig | 配置语言服务器，支持代码导航、诊断等功能 |
| LSP 工具管理 | mason.nvim | 安装和管理语言服务器、格式化器及调试工具 |
| 代码补全 | blink.cmp | 提供代码补全、候选菜单、片段补全等能力 |
| 代码片段 | LuaSnip | 支持代码模板、占位符及快速插入常用代码 |
| 代码格式化 | conform.nvim | 集成外部格式化工具，统一代码格式 |
| 代码检查 | nvim-lint | 集成外部 Linter，提供代码质量与错误检查 |
| Git 状态 | gitsigns.nvim | 在编辑区显示代码新增、修改、删除及差异信息 |
| Git 管理 | Lazygit | 在编辑器工作流中完成可视化 Git 操作 |
| 自动括号 | nvim-autopairs | 自动补全括号、引号等配对字符 |
| 注释管理 | Comment.nvim | 快速注释、取消注释代码 |
| 缓冲区管理 | bufferline.nvim | 展示和切换已打开的文件缓冲区 |
| 问题列表 | trouble.nvim | 集中展示诊断、引用、定义及 Quickfix 信息 |
| 调试框架 | nvim-dap | 通过调试适配器协议支持断点、单步执行及变量查看 |
| 调试界面 | nvim-dap-ui | 为调试器提供变量、调用栈及断点等可视化面板 |
| 终端集成 | toggleterm.nvim | 在编辑器内打开和管理浮动或分屏终端 |
| 多项目管理 | project.nvim | 辅助识别项目根目录及切换项目 |
| 会话恢复 | persistence.nvim | 保存和恢复项目的编辑会话 |

当前方案只使用 lazy.nvim 管理插件，不采用 LazyVim 配置发行版。旧版表中的 LazyVim 仅保留为历史对照，不属于当前安装规划。实际安装与配置另行记录。
