---
title: 安装 lazy.nvim 和主题
---

# 安装 lazy.nvim 和主题

前两章建立了基础选项与快捷键，这一章开始接入插件管理器。我们使用 **lazy.nvim** 自行管理插件，不使用 LazyVim 配置发行版。

主题先介绍 Neovim 内置的 `desert`，再以 Tokyo Night 示范通过 lazy.nvim 安装外部主题。Ghostty 仍保留你喜欢的 Desert，不需要为安装插件管理器更换终端主题。

## lazy.nvim 负责什么

lazy.nvim 负责插件下载、更新、依赖关系、加载时机与版本锁定。它本身不提供文件浏览、补全或语言服务，这些功能通过后续插件配置。

| 名称 | 定位 |
| --- | --- |
| Neovim | 编辑器 |
| Lua | 配置与扩展语言 |
| lazy.nvim | 插件管理器 |
| LazyVim | 预先组合大量配置的发行版，本系列不采用 |

安装前在 Shell 中检查：

```shell
nvim --version
git --version
```

本系列本机 Neovim 为 v0.12.6。首次引导需要 Git 和能够访问 GitHub 的网络；具体版本要求以 [lazy.nvim 官方文档](https://lazy.folke.io/) 为准。

## 目录结构

```text
~/.config/nvim/
├── init.lua
├── lazy-lock.json          # 插件安装后生成
└── lua/
    ├── config/
    │   ├── options.lua
    │   ├── keymaps.lua
    │   ├── appearance.lua  # 如果上一章已创建则保留
    │   └── lazy.lua
    └── plugins/
        └── theme.lua
```

配置文件留在配置目录；lazy.nvim 及其管理的插件通常安装到 `stdpath("data") .. "/lazy/"`，不需要把插件源代码放进配置仓库。

## 引导安装 lazy.nvim

创建目录：

```shell
mkdir -p ~/.config/nvim/lua/config ~/.config/nvim/lua/plugins
nvim ~/.config/nvim/lua/config/lazy.lua
```

将下面内容写入 `lua/config/lazy.lua`：

```lua
local lazypath = vim.fn.stdpath("data") .. "/lazy/lazy.nvim"

if not (vim.uv or vim.loop).fs_stat(lazypath) then
  local output = vim.fn.system({
    "git",
    "clone",
    "--filter=blob:none",
    "--branch=stable",
    "https://github.com/folke/lazy.nvim.git",
    lazypath,
  })

  if vim.v.shell_error ~= 0 then
    error("安装 lazy.nvim 失败：\n" .. output)
  end
end

vim.opt.rtp:prepend(lazypath)

require("lazy").setup({
  spec = {
    { import = "plugins" },
  },
  install = { colorscheme = { "habamax" } },
  checker = { enabled = false },
})
```

引导代码先检查插件管理器是否存在，缺失时克隆 stable 分支，再加入运行时路径并导入 `lua/plugins/` 中的插件规格。

`checker.enabled = false` 关闭自动检查更新，之后手动更新即可。`install.colorscheme` 是安装过程中的备用主题，不代表最终选择。

这里使用公共仓库的 HTTPS 下载地址，不需要配置个人 GitHub SSH 密钥。

## 接入配置入口

修改现有 `init.lua`，将插件管理器放在基础选项之后加载：

```lua
vim.g.mapleader = " "
vim.g.maplocalleader = " "

require("config.options")
require("config.keymaps")

-- 如果上一章已经创建了该文件，可保留这一行
-- 提前注册 ColorScheme 自动命令
require("config.appearance")

require("config.lazy")
```

若没有 `appearance.lua`，删除对应的 require，避免 `module not found`。Leader 必须在相关映射与插件初始化之前设置。

先完成下一节的 `theme.lua`，再启动，避免导入一个还没有插件规格的目录。

## 内置主题：保留 Desert 风格

Neovim 自带名为 `desert` 的配色，可以在 Neovim 中直接试用：

```vim
:colorscheme desert
```

它与 Ghostty 中名为 Desert 的主题属于不同应用的配色实现，不保证每个颜色完全一致。Neovim 主题主要控制编辑器高亮，Ghostty 主题控制终端默认颜色。

如果暂时只想用内置主题，在 `lua/plugins/theme.lua` 中写入：

```lua
-- 当前没有外部主题插件，保留可导入的插件规格表
return {}
```

再在 `init.lua` 的 `require("config.lazy")` 后加入：

```lua
vim.cmd.colorscheme("desert")
```

这条路线仍可正常使用 lazy.nvim，只是当前主题不需要下载插件。

如果使用上一章的终端背景设置，`ColorScheme` 自动命令会清除 Normal 背景，让编辑区域沿用 Ghostty 的背景。若想看主题自身的完整背景，暂时停用相应背景覆盖。

## 外部主题：使用 Tokyo Night

为了演示一个完整插件的安装过程，这里使用 Tokyo Night。它是可选方案，不会修改 Ghostty 的 Desert 配置。

将 `lua/plugins/theme.lua` 改为：

```lua
return {
  {
    "folke/tokyonight.nvim",
    lazy = false,
    priority = 1000,
    opts = {
      style = "night",
      transparent = true,
      styles = {
        sidebars = "transparent",
        floats = "transparent",
      },
    },
    config = function(_, opts)
      require("tokyonight").setup(opts)
      vim.cmd.colorscheme("tokyonight")
    end,
  },
}
```

| 配置 | 含义 |
| --- | --- |
| `folke/tokyonight.nvim` | GitHub 插件仓库 |
| `lazy = false` | 启动时加载，避免先显示其他主题 |
| `priority = 1000` | 提高启动插件的加载优先级 |
| `opts` | 传给主题的配置 |
| `style = "night"` | 使用 night 风格 |
| `transparent = true` | 不绘制主题的主背景，沿用终端背景 |
| `config` | 插件加载后执行设置与主题启用 |

透明仅针对背景，语法高亮仍使用 Tokyo Night 颜色。如果希望完整使用主题背景，将 `transparent` 改为 `false`，移除 sidebars / floats 的透明设置，并停用上一章的背景覆盖代码。

如果选择此方案，删除内置主题方案放在 `init.lua` 末尾的 `vim.cmd.colorscheme("desert")`，否则它会在插件加载后将主题切回 Desert。一次只保留一个最终主题入口。

主题配置参考：[Tokyo Night 官方仓库](https://github.com/folke/tokyonight.nvim)。

## 首次启动与管理插件

完成文件后重新运行 `nvim`。首次启动需要下载 lazy.nvim；选择外部主题方案时，还需要下载主题插件。

进入 Neovim 执行：

```vim
:Lazy
```

打开管理界面后查看插件状态。常用命令：

| 命令 | 用途 |
| --- | --- |
| `:Lazy` | 打开插件管理界面 |
| `:Lazy install` | 安装缺失插件 |
| `:Lazy update` | 更新插件，同时更新锁文件 |
| `:Lazy sync` | 综合执行安装、清理、更新；会改变插件版本与安装状态 |
| `:Lazy restore` | 按锁文件恢复插件版本 |
| `:Lazy profile` | 查看插件加载耗时 |
| `:checkhealth lazy` | 检查管理器相关环境 |

不要将 update 或 sync 当作普通“重载配置”命令。修改主题配置后，先重启编辑器验证；有需要时再更新插件。

用法参考：[lazy.nvim 官方使用说明](https://lazy.folke.io/usage)。

## lazy-lock.json 与配置仓库

插件安装和管理过程中会生成 `lazy-lock.json`，记录插件版本信息。它应与 Lua 配置一起纳入 Easy-Nvim 仓库，方便在其他机器恢复相同版本。

在配置仓库中检查变化：

```shell
cd ~/.config/nvim
git status --short
git diff
```

确认后再选择需要提交的文件。配置仓库不需要提交整个 `~/.local/share/nvim/lazy/` 插件安装目录。

新机器仍需要先安装 Git、Neovim 并具备网络访问能力；锁文件本身不包含插件代码或系统依赖。

## 验证与排错

在 Neovim 内执行：

```vim
:Lazy
:checkhealth lazy
:messages
:lua print(vim.g.colors_name)
:lua print(vim.fn.stdpath("data"))
```

| 问题 | 检查方向 |
| --- | --- |
| `module 'config.lazy' not found` | 是否创建 `lua/config/lazy.lua`，模块名是否正确 |
| 插件规格无法加载 | `theme.lua` 是否返回 table，括号、逗号是否完整 |
| 克隆失败 | 错误输出中的 GitHub 网络、代理或 Git 问题 |
| 找不到主题 | 插件是否安装、加载；主题名称是否正确 |
| 主题闪回 Desert | 是否还在 init.lua 末尾执行内置主题命令 |
| 背景与预览不同 | 是否启用透明设置、ColorScheme 背景覆盖以及 Ghostty 透明度 |
| 更新后行为变化 | 检查插件更新记录和锁文件差异，必要时按已提交锁文件恢复 |

本章先完成一个主题和插件管理器的闭环，再接入下一项功能，避免一次安装过多插件后难以定位问题。

## 官方文档

- [lazy.nvim 安装](https://lazy.folke.io/installation)
- [插件规格](https://lazy.folke.io/spec)
- [插件管理命令](https://lazy.folke.io/usage)
- [Tokyo Night](https://github.com/folke/tokyonight.nvim)
- [Neovim 配色与语法高亮](https://neovim.io/doc/user/syntax/)
