---
title: Snacks Picker 搜索与导航
---

# Snacks Picker 搜索与导航

Snacks Picker 是 `snacks.nvim` 中的搜索选择器，用于模糊查找文件、搜索文本、切换缓冲区以及查询帮助与快捷键。它不是单独名为 Snacks Picker 的仓库，安装的是 `folke/snacks.nvim`，本章只启用其中的 picker 功能。

## 与现有工具的分工

| 工具 | 用途 |
| --- | --- |
| Neo-tree | 左侧项目目录树，按层级浏览 |
| Oil | 编辑目录条目，批量整理文件名 |
| Snacks Picker | 输入关键词，快速找到目标并跳转 |
| Shell 中的 fzf | 在终端命令行中筛选列表 |

Picker 使用自己的匹配与界面，不需要启动外部 fzf。文件和文本搜索会用到系统工具，本机已安装 `fd`、`ripgrep`。

## 安装与配置

检查工具是否可用：

```shell
fd --version
rg --version
```

在 `~/.config/nvim/lua/plugins/snacks.lua` 写入以下配置，由现有 lazy.nvim 的 plugins 导入自动读取：

```lua
return {
  {
    "folke/snacks.nvim",
    url = "git@github-personal:folke/snacks.nvim.git",
    priority = 1000,
    lazy = false,
    dependencies = { "nvim-tree/nvim-web-devicons" },
    opts = {
      picker = { enabled = true },
    },
    keys = {
      { "<leader>ff", function() Snacks.picker.files() end, desc = "搜索文件" },
      { "<leader>fg", function() Snacks.picker.grep() end, desc = "搜索项目文本" },
      { "<leader>fb", function() Snacks.picker.buffers() end, desc = "切换缓冲区" },
      { "<leader>fr", function() Snacks.picker.recent() end, desc = "最近文件" },
      { "<leader>fw", function() Snacks.picker.grep_word() end, desc = "搜索光标下的词" },
      { "<leader>fh", function() Snacks.picker.help() end, desc = "搜索帮助" },
      { "<leader>fk", function() Snacks.picker.keymaps() end, desc = "搜索快捷键" },
      { "<leader>fp", function() Snacks.picker() end, desc = "选择搜索来源" },
    },
  },
}
```

`url` 使用本机个人 SSH 别名，是为绕过此前 GitHub HTTPS 超时。其他机器没有 `github-personal` 时，删除 url 字段使用默认地址，或者先配置自己的 SSH 身份。

`priority = 1000` 与 `lazy = false` 让 Snacks 按官方方式尽早初始化。这里只启用 `picker`，不会自动启用 dashboard、explorer、terminal 等其他功能，也不会替换已有 Neo-tree。

保存后重启 Neovim，在 `:Lazy` 中确认安装，需要时执行 `:Lazy install`。如果已有 Snacks 配置，应合并 opts 和 keys，不要重复初始化。

## 搜索快捷键

普通模式下依次按下各键，Leader 是空格：

| 快捷键 | 功能 |
| --- | --- |
| 空格、f、f | 按文件名搜索当前工作目录中的文件 |
| 空格、f、g | 实时搜索当前工作目录中的文本内容 |
| 空格、f、b | 选择已经打开的缓冲区 |
| 空格、f、r | 最近访问的文件 |
| 空格、f、w | 搜索光标下的词 |
| 空格、f、h | 搜索 Neovim 帮助 |
| 空格、f、k | 查询已定义快捷键 |
| 空格、f、p | 查看并选择 Picker 来源 |

保留空格 f e 给 Neo-tree、空格 f o 给 Oil。快捷键需要在普通模式触发，不是在插入模式中输入这些字母。

## 文件搜索与文本搜索

文件搜索匹配路径和名称。例如查找 `lua/config/options.lua`，可以输入 `options` 或路径片段。

文本搜索查找文件内容。例如输入 `mapleader`，结果包含匹配文件和行号，确认后跳到对应位置。两者解决的问题不同，不要把文件名输入框当作全文搜索框。

默认范围以当前工作目录为基础，并非自动保证是 Git 根目录。用 `:pwd` 查看范围；需要时先用 `:cd /path/to/project` 切换。默认忽略规则可能过滤隐藏文件、Git 忽略文件，导致结果少于磁盘上的全部文件。

临时指定范围或包含隐藏文件，可以在 Neovim 中调用：

```vim
:lua Snacks.picker.files({ cwd = vim.fn.stdpath("config"), hidden = true })
:lua Snacks.picker.grep({ cwd = vim.fn.stdpath("config") })
```

若确实需要包含忽略项，可向相应来源传 `ignored = true`，大型项目中可能明显增加结果数量。不要默认扫描 node_modules、构建产物等所有目录。

## 搜索窗口中的操作

通常打开后焦点位于输入框，输入关键字即可更新结果。Enter 确认选中项，Ctrl + N / P 或方向键切换结果；按 Esc 可能先回到普通模式，再按 Esc 关闭。具体键位以 Picker 当前提示和内置帮助为准。

结果列表与预览区用于先查看再跳转，选择缓冲区只是切换当前文件，不会自动保存修改。文件打开模式和部分附加操作可从界面帮助中查询，避免与终端拦截的按键混淆。

Picker 支持模糊匹配；实时 grep 的搜索词还会传给文本搜索工具，正则行为与普通文件名匹配不同。复杂查询方式参考 [官方 Picker 文档](https://github.com/folke/snacks.nvim/blob/main/docs/picker.md)。

## 最近文件、缓冲区和帮助

buffers 只列出当前实例已打开的缓冲区；recent 来自历史记录，重启后的记录持久化也受 Neovim ShaDa 设置影响；help 用于查询帮助标签，而不是搜索整个互联网。

keymaps 展示映射，便于回顾已配置快捷键，不等同于 which-key 的按键前缀实时提示。语言符号等来源还需要相应 LSP 能力，本章暂不将它们作为已配置功能。

## 验证与排错

```vim
:Lazy
:checkhealth snacks
:messages
:verbose nmap <Space>ff
:lua print(vim.fn.executable("rg"), vim.fn.executable("fd"))
```

| 现象 | 排查方向 |
| --- | --- |
| Snacks 为 nil | 检查插件是否安装、导入以及初始化错误 |
| 快捷键没反应 | 当前模式、Leader 和映射覆盖 |
| 文件结果为空 | 当前工作目录、过滤规则以及 fd / rg 是否可用 |
| grep 找不到内容 | 是否选择了正确范围，内容是否在被忽略文件中 |
| 图标方框 | 检查终端 Nerd Font，而不是反复安装搜索插件 |
| 预览没有语法色彩 | 预览高亮能力与 Tree-sitter 等环境有关，不代表搜索失效 |

本机已完成安装，并在 Neovim 配置目录实际运行文件搜索，确认返回文件结果与快捷键有效。配置和 `lazy-lock.json` 可以一起纳入 Easy-Nvim 仓库；本次未自动提交或推送。

## 官方文档

- [snacks.nvim](https://github.com/folke/snacks.nvim)
- [Picker 配置与来源](https://github.com/folke/snacks.nvim/blob/main/docs/picker.md)
- [Neo-tree](./neovim-neo-tree.md)
- [Oil](./neovim-oil.md)
