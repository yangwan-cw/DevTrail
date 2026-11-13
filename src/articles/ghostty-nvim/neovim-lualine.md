---
title: lualine.nvim 状态栏
---

# lualine.nvim 状态栏

前面已经配置 Neovim 基础选项和 lazy.nvim，这一章安装 **lualine.nvim**，将模式、文件、Git 信息和光标位置集中展示在编辑器底部。

它与 Starship 的职责不同：Starship 是 Shell 输入命令前的提示符，lualine 是 Neovim 编辑器内部的状态栏。两者配置文件和生效范围互不相同。

## 状态栏显示什么

lualine 将状态栏分为六个区域：

```text
左侧                                      右侧
 A | B | C                         X | Y | Z
```

本章使用以下布局：

| 区域 | 组件 | 显示内容 |
| --- | --- | --- |
| A | mode | NORMAL、INSERT、VISUAL 等编辑模式 |
| B | branch、diff、diagnostics | Git 分支、差异统计、诊断数量 |
| C | filename | 文件相对路径和修改状态 |
| X | encoding、fileformat、filetype | 编码、换行格式、文件类型 |
| Y | progress | 当前文件的阅读进度 |
| Z | location | 光标所在行、列 |

Git 信息只在合适的仓库上下文出现；诊断需要内置诊断系统中已有数据，例如后续 LSP 或 Linter 提供的结果。安装状态栏不会自动安装语言服务器，也不会自动产生代码检查结果。

## 安装前确认

本章继续使用 lazy.nvim 的目录导入方式：

```lua
-- lua/config/lazy.lua 中已有的设置
spec = {
  { import = "plugins" },
}
```

完整安装步骤见 [安装 lazy.nvim 和主题](./neovim-lazy-theme.md)。无需再次安装另一个插件管理器。

文件图标由可选依赖 `nvim-web-devicons` 提供，字体则由 Ghostty 负责绘制。本文的 `Maple Mono NF CN` 可继续使用，相关说明见 [Nerd Fonts](./nerd-fonts.md)。

## 创建插件配置

在 Shell 中打开配置文件：

```shell
mkdir -p ~/.config/nvim/lua/plugins
nvim ~/.config/nvim/lua/plugins/lualine.lua
```

写入以下完整内容：

```lua
return {
  {
    "nvim-lualine/lualine.nvim",
    dependencies = {
      "nvim-tree/nvim-web-devicons",
    },
    event = "VeryLazy",
    opts = {
      options = {
        icons_enabled = true,
        theme = "auto",
        globalstatus = true,
        component_separators = { left = "", right = "" },
        section_separators = { left = "", right = "" },
        disabled_filetypes = {
          statusline = { "lazy" },
        },
      },
      sections = {
        lualine_a = { "mode" },
        lualine_b = { "branch", "diff", "diagnostics" },
        lualine_c = {
          {
            "filename",
            path = 1,
            symbols = {
              modified = "[+]",
              readonly = "[-]",
              unnamed = "[No Name]",
            },
          },
        },
        lualine_x = { "encoding", "fileformat", "filetype" },
        lualine_y = { "progress" },
        lualine_z = { "location" },
      },
    },
    config = function(_, opts)
      vim.opt.laststatus = 3
      vim.opt.showmode = false
      require("lualine").setup(opts)
    end,
  },
}
```

这是一个返回插件规格列表的 Lua 模块。lazy.nvim 导入 `plugins` 后会读取它，不需要再在 `init.lua` 中添加 `require("plugins.lualine")`，也不需要重复执行 `require("lualine").setup()`。

如果其他文件已经声明 lualine，请合并原有配置，而不是新增第二套初始化逻辑。

## 配置项说明

| 设置 | 作用 |
| --- | --- |
| `dependencies` | 安装并加载文件图标依赖 |
| `event = "VeryLazy"` | 在 lazy.nvim 的 VeryLazy 事件阶段加载 |
| `theme = "auto"` | 尝试根据编辑器配色选择状态栏主题 |
| `globalstatus = true` | 多个分屏共用底部状态栏 |
| `laststatus = 3` | 启用 Neovim 全局状态栏，与上面的选项配套 |
| `showmode = false` | 不再重复显示底部原生模式文字，由 mode 组件负责 |
| `path = 1` | 文件名组件显示相对路径 |
| `section_separators` | 设置不同区域之间的彩色箭头 |
| `component_separators` | 设置同一区域内组件之间的分隔符 |

这里沿用全局状态栏，符合本系列本机 Neovim v0.12.6 的能力。若想每个分屏各有状态栏，应同时将 `globalstatus` 改为 `false`、`laststatus` 改为 `2`。

`showtabline = 2` 控制顶部标签页栏，与底部状态栏无关；出现顶部空条时，应检查 tabline 设置，而不是调整 lualine。

## 安装并验证

保存配置后退出并重新启动 Neovim。首次发现新插件时，lazy.nvim 会安装缺失插件；也可以在管理界面手动安装：

```vim
:Lazy
:Lazy install
```

确认 `lualine.nvim` 和 `nvim-web-devicons` 已安装，再重启验证。需要检查消息时执行：

```vim
:messages
:lua print(package.loaded["lualine"] ~= nil)
:set laststatus? showmode?
```

正常加载后，第二条应输出 `true`，并看到 `laststatus=3`、`noshowmode`。如果尚未到 VeryLazy 阶段，可以先等待管理界面完成，再返回普通文件窗口。

### 实际操作验证

1. 打开文件，观察文件名和类型。
2. 按 `i`，观察模式切换为 INSERT，再按 Esc 返回。
3. 输入一些文字但暂不保存，观察文件名后的 `[+]`。
4. 进入 Git 项目，观察分支和差异信息。
5. 执行 `:vsplit`，确认底部只有一条全局状态栏。
6. 移动光标，观察位置与进度变化。

差异统计表示当前文件相关变化，不等于整个仓库的 `git status` 列表；具体行为以组件配置和 Git 环境为准。

## 与 Desert 和编辑器主题搭配

Ghostty 的 `theme = Desert` 不会直接指定 lualine 主题。`theme = "auto"` 参考的是 **Neovim 编辑器的配色**，不是读取 Ghostty 的主题名称。

因此，终端背景保留 Desert 时，状态栏仍可以使用彩色主题。先使用 auto 查看效果；它不会保证与终端完全同色。

如需手动选择状态栏主题，可在 `options` 中修改：

```lua
theme = "gruvbox",
```

这只是替换 `theme` 字段的示例，不是单独粘贴执行的完整 Lua 文件。可用主题和截图见 [lualine 官方主题列表](https://github.com/nvim-lualine/lualine.nvim/blob/master/THEMES.md)。不要直接假定 Ghostty 主题名称也是 lualine 支持的主题名称。

上一章为 `Normal` / `NormalNC` 设置透明背景，不会自动让状态栏透明；状态栏使用自己的高亮组和配色。

## 不使用图标或箭头

如果图标缺失，先确认字体名称与 Nerd Font 字符支持。也可以关闭图标，使用纯文字：

```lua
icons_enabled = false,
component_separators = { left = "|", right = "|" },
section_separators = { left = "", right = "" },
```

将这些字段合并到 `options`，即可得到更朴素的布局。`icons_enabled = false` 不会清除自己写在其他字段中的特殊字符，因此示例同时替换了分隔符。

## 常见问题

| 现象 | 排查方法 |
| --- | --- |
| 安装了却没有状态栏 | `:Lazy` 检查加载状态，`:messages` 检查错误，确认插件规格已被导入 |
| 只有原生状态栏 | 检查 lualine 是否执行 setup，配置是否被其他文件覆盖 |
| 分屏出现多条状态栏 | 检查 `globalstatus` 和 `laststatus` 是否一致 |
| 图标显示方框 | 检查字体与图标依赖，或先关闭图标验证 |
| Git / 诊断区域为空 | 确认当前文件在仓库中、诊断系统已有数据，不是所有组件始终显示 |
| 颜色与 Ghostty 不同 | 分清终端主题、Neovim 配色和 lualine 主题 |
| 状态栏过长 | 优先移除 encoding、fileformat 等低频信息，缩短文件路径 |

可以在 Neovim 中查看实际配置：

```vim
:lua vim.print(require("lualine").get_config())
:verbose set laststatus?
```

若还未安装状态栏却已关闭 `showmode`，可以暂时用 `:set showmode` 恢复原生模式提示，等插件正常加载后再交给 lualine。

## 记录配置版本

安装成功后，在配置仓库检查：

```shell
cd ~/.config/nvim
git status --short
git diff
```

确认后将 `lua/plugins/lualine.lua` 与更新后的 `lazy-lock.json` 一起纳入版本管理。本章只编写安装教程，不自动修改本机配置或提交仓库。

## 官方文档

- [lualine.nvim](https://github.com/nvim-lualine/lualine.nvim)
- [主题与截图](https://github.com/nvim-lualine/lualine.nvim/blob/master/THEMES.md)
- [nvim-web-devicons](https://github.com/nvim-tree/nvim-web-devicons)
- [lazy.nvim 插件规格](https://lazy.folke.io/spec)
