---
title: Snacks Dashboard 启动页
---

# Snacks Dashboard 启动页

Snacks Dashboard 在没有指定文件启动 Neovim 时展示欢迎页面，提供搜索文件、搜索文本、最近文件和插件管理等入口。它属于已经安装的 snacks.nvim，不需要额外安装一个 Dashboard 插件。

启动页负责开始工作时的导航，lualine 负责编辑时的底部状态信息，Snacks Picker 负责具体搜索，三者互相配合。

## 在现有配置中启用

打开 `~/.config/nvim/lua/plugins/snacks.lua`。保留原来的 `picker = { enabled = true }`，将下面字段加入同一个 `opts` 表中：

```lua
      dashboard = {
        enabled = true,
        preset = {
          header = "EASY NVIM\n\nGhostty · Neovim · Lua",
          keys = {
            { icon = " ", key = "f", desc = "搜索文件", action = function() Snacks.picker.files() end },
            { icon = " ", key = "g", desc = "搜索文本", action = function() Snacks.picker.grep() end },
            { icon = " ", key = "r", desc = "最近文件", action = function() Snacks.picker.recent() end },
            { icon = " ", key = "n", desc = "新建文件", action = ":ene | startinsert" },
            { icon = " ", key = "c", desc = "编辑配置", action = function() Snacks.picker.files({ cwd = vim.fn.stdpath("config"), hidden = true }) end },
            { icon = "󰒲 ", key = "L", desc = "插件管理", action = ":Lazy" },
            { icon = " ", key = "q", desc = "退出", action = ":qa" },
          },
        },
        sections = {
          { section = "header" },
          { section = "keys", gap = 1, padding = 1 },
          { section = "recent_files", title = "最近文件", icon = " ", limit = 5, indent = 2, padding = 1 },
          { section = "startup" },
        },
      },
```

这是 opts 内部的字段片段，不是独立 Lua 文件。不要再创建第二份 snacks.nvim 初始化，也不要把 preset.keys 和插件规格的 keys 混淆：前者是启动页菜单，后者是全局快捷键。

现有插件规格已使用 `lazy = false`、`priority = 1000`，可以在启动阶段初始化 Dashboard。无需再运行安装命令，保存配置后重启 Neovim即可。

## 页面内容与按键

| 区域 | 内容 |
| --- | --- |
| 标题 | EASY NVIM 及当前工具组合 |
| 操作菜单 | 常用功能入口 |
| 最近文件 | 最多展示 5 项历史文件 |
| 启动信息 | lazy.nvim 提供的加载信息 |

在启动页中直接按菜单对应的键：

| 按键 | 功能 |
| --- | --- |
| f | 搜索当前工作目录的文件 |
| g | 搜索当前工作目录中的文本 |
| r | 用 Picker 浏览最近文件 |
| n | 新建未命名缓冲区并进入插入模式 |
| c | 搜索 Neovim 配置目录中的文件 |
| 大写 L | 打开 lazy.nvim 管理界面 |
| q | 正常退出，仍会检查未保存修改 |

这些单键是 Dashboard 局部操作，不会将普通代码窗口中的 f、g 等按键改成菜单功能。最近文件记录依赖历史数据，新环境中没有记录是正常现象。

当前尚未配置会话恢复，因此没有放置“恢复会话”入口。也没有自动运行终端命令或 GitHub 查询。

## 何时显示

在 Shell 中直接运行：

```shell
nvim
```

没有打开文件的正常启动通常会显示 Dashboard。通过 `nvim example.lua` 打开指定文件时，应直接进入文件编辑，不强制跳到欢迎页。

如果使用其他插件、会话或启动命令打开了窗口，启动页是否出现也会受这些启动状态影响。Headless 模式不会自动按普通界面启动流程展示页面。

## 手动打开启动页

本机在 snacks.nvim 插件规格的顶层 keys 列表中增加：

```lua
{ "<leader>ud", function() Snacks.dashboard() end, desc = "打开启动页" },
```

普通模式依次按 **空格、u、d** 即可打开，也可以执行：

```vim
:lua Snacks.dashboard()
```

不要把这条快捷键规格加入 `dashboard.preset.keys`，它不是 Dashboard 菜单项的格式。

## 自定义标题与布局

修改 `preset.header` 可以替换欢迎文字，字符串中的 `\n` 表示换行。调整 `sections` 的顺序即可改变标题、菜单、最近文件与启动信息的排列。

图标由终端字体显示，沿用现有 Nerd Font。颜色由 Neovim 主题和 Snacks 高亮组决定，不会自动修改 Ghostty Desert 或 Starship 配色。

如果窗口较矮，可以减少菜单间隔或最近文件数量；页面内容超出可用高度时，先缩减展示内容。

## 隐藏空行波浪号并统一背景

Neovim 使用 `~` 标记缓冲区末尾之后的空行。启动页内容较少时，这些符号可能出现在左下角；编辑器主题对 EndOfBuffer 的配色还可能造成底部背景色差。

本机已在 snacks.nvim 的 `opts` 中加入以下字段，只调整 Dashboard 窗口，不改变普通文件：

```lua
styles = {
  dashboard = {
    wo = {
      fillchars = "eob: ",
      winhighlight = "Normal:SnacksDashboardNormal,NormalFloat:SnacksDashboardNormal,EndOfBuffer:SnacksDashboardNormal",
    },
  },
},
```

`eob: ` 中冒号后是一个空格，用它替代末尾空行标记；EndOfBuffer 映射到启动页背景组，使内容区与空行区保持一致。保存后重新打开 Neovim 验证。

## 验证与排错

```vim
:messages
:checkhealth snacks
:verbose nmap <Space>ud
:lua print(vim.bo.filetype)
```

Dashboard 窗口的 filetype 应为 `snacks_dashboard`。

| 问题 | 排查方向 |
| --- | --- |
| 启动后还是原生欢迎界面 | 是否保存配置、是否启用 dashboard、是否已重启 |
| 直接打开文件不显示启动页 | 属于预期行为，不强制打断文件编辑 |
| 菜单显示 Invalid item | 检查是否误把 lazy.nvim 快捷键规格放入菜单列表 |
| 搜索入口报错 | 检查 picker 是否仍启用、rg 与 fd 是否可用 |
| 没有最近文件 | 查看是否积累访问历史及 ShaDa 配置 |
| 模式或底部栏与普通编辑不同 | Dashboard 可以使用自己的窗口选项，进入文件后再检查状态栏 |

本机已启用并实际验证页面可打开、手动快捷键存在。无需重复下载 snacks.nvim；本次没有提交或推送配置。

## 官方文档

- [Snacks Dashboard](https://github.com/folke/snacks.nvim/blob/main/docs/dashboard.md)
- [Snacks Picker](./neovim-snacks-picker.md)
- [lualine.nvim 状态栏](./neovim-lualine.md)
