---
title: neo-tree.nvim 文件侧边栏
---

# neo-tree.nvim 文件侧边栏

neo-tree.nvim 用于在 Neovim 中展示树形目录，支持文件系统、缓冲区及 Git 状态等来源。本章配置左侧文件树，方便浏览项目、打开文件和管理目录。

它与 lualine 的底部状态栏不同；也与 oil.nvim 的“像编辑文本一样管理目录”不同。这里先完成目录树，不安装其他文件浏览插件。

## 安装与目录

继续使用 lazy.nvim，在 `~/.config/nvim/lua/plugins/neo-tree.lua` 中添加以下配置。`config/lazy.lua` 已导入 `plugins`，因此不用再在 init.lua 中手动 require 此文件。

```shell
nvim ~/.config/nvim/lua/plugins/neo-tree.lua
```

```lua
return {
  {
    "nvim-neo-tree/neo-tree.nvim",
    branch = "v3.x",
    lazy = false,
    dependencies = {
      "nvim-lua/plenary.nvim",
      "MunifTanjim/nui.nvim",
      "nvim-tree/nvim-web-devicons",
    },
    keys = {
      { "<leader>e", "<cmd>Neotree toggle filesystem left<CR>", desc = "显示或隐藏文件树" },
      { "<leader>o", "<cmd>Neotree focus filesystem left<CR>", desc = "聚焦文件树" },
      { "<leader>fe", "<cmd>Neotree reveal filesystem left<CR>", desc = "在文件树定位当前文件" },
    },
    opts = {
      close_if_last_window = false,
      enable_git_status = true,
      enable_diagnostics = true,
      window = {
        position = "left",
        width = 32,
        mappings = {
          ["<space>"] = "none",
        },
      },
      filesystem = {
        bind_to_cwd = true,
        follow_current_file = { enabled = true },
        use_libuv_file_watcher = true,
        filtered_items = {
          visible = false,
          hide_dotfiles = false,
          hide_gitignored = true,
          never_show = { ".git" },
        },
      },
    },
  },
}
```

保存后重启 Neovim，并在 `:Lazy` 中确认安装状态。需要时运行 `:Lazy install`。这里使用官方推荐的 `v3.x` 分支，依赖 `plenary.nvim` 与 `nui.nvim`；图标复用前面为 lualine 安装的 `nvim-web-devicons`。

`lazy = false` 让启动入口可用，Neo-tree 本身会按需加载相关功能。插件配置遵循 [官方安装与配置说明](https://github.com/nvim-neo-tree/neo-tree.nvim/tree/v3.x)。

## 当前配置的行为

| 设置 | 行为 |
| --- | --- |
| 左侧、宽度 32 | 文件树固定在左侧，占用约 32 个字符列 |
| follow_current_file | 文件树打开时跟随当前编辑文件 |
| bind_to_cwd | 将文件系统来源与当前工作目录关联，不自动保证定位 Git 根目录 |
| use_libuv_file_watcher | 监听目录变化，辅助自动刷新 |
| hide_dotfiles = false | 允许显示 `.config`、`.gitignore` 等点文件 |
| hide_gitignored = true | 默认过滤被 Git 忽略的内容 |
| never_show = { ".git" } | 不显示 Git 内部目录 |
| enable_git_status | 显示 Git 状态，前提是当前目录可获得 Git 信息 |
| enable_diagnostics | 显示已有诊断，安装文件树本身不会产生 LSP 诊断 |
| close_if_last_window = false | 只剩文件树窗口时不自动退出 |
| 空格映射设为 none | 释放文件树中的空格，避免与本系列空格 Leader 冲突 |

不会在每次启动时强制打开树，需要时通过快捷键调用。建议先在 Shell 中进入项目目录，再执行 `nvim`，使初始目录符合预期。

## 打开、关闭与定位

以下快捷键在普通模式中依次按下，空格是本系列的 Leader：

| 快捷键 | 用途 |
| --- | --- |
| 空格、e | 显示 / 隐藏左侧文件树 |
| 空格、o | 打开文件树并将焦点移入 |
| 空格、f、e | 在文件树中定位当前文件 |

也可以使用命令：

```vim
:Neotree toggle filesystem left
:Neotree focus filesystem left
:Neotree reveal filesystem left
:Neotree close
```

定位当前文件需要当前缓冲区对应实际文件。空缓冲区或帮助窗口不一定有可定位的文件路径。

## 文件树内的常用操作

先把焦点移到文件树。默认操作可通过 `?` 查询，以本机帮助和后续自定义设置为准：

| 按键 | 用途 |
| --- | --- |
| j / k | 下移 / 上移 |
| Enter | 打开文件，或展开 / 收起目录 |
| a | 新建文件，输入路径末尾 `/` 可创建目录 |
| r | 重命名选中项 |
| d | 删除选中项，操作前仔细确认提示 |
| y | 复制选中项到 Neo-tree 剪贴板 |
| x | 剪切选中项 |
| p | 粘贴到目标目录 |
| R | 刷新 |
| H | 切换过滤项可见状态，`.git` 仍受 never_show 限制 |
| ? | 查看帮助 |
| q | 关闭文件树窗口 |

Neo-tree 的文件复制剪切与系统文本剪贴板不是同一个概念。删除、重命名和移动会真实改变磁盘内容；没有额外 LSP 文件操作集成时，也不要假定重命名会自动更新所有代码引用。

编辑区和文件树之间可以使用 Neovim 内置 **Ctrl + W，再按 h / l** 切换。若已按前文配置 Ctrl + H / L，也可以使用对应映射。

## 缓冲区和 Git 状态视图

```vim
:Neotree buffers left
:Neotree git_status left
:Neotree filesystem left
```

buffers 展示编辑器加载的缓冲区；git_status 聚焦仓库变化；filesystem 回到目录树。它们是同一个插件的不同数据来源，不需要分别安装插件。

## 文件右侧的问号是什么

右侧橙色 `?` 是 Git 的未跟踪文件标记，不是插件安装失败或图标缺失。刚创建的 `lualine.lua`、`neo-tree.lua` 在尚未加入版本管理时会显示这个标记。

在配置仓库中检查：

```shell
cd ~/.config/nvim
git status --short
```

`??` 表示未跟踪。确认文件内容后，可以通过 `git add 文件路径` 加入暂存区，再按正常流程提交。不要为了消除标记而盲目提交全部修改，也不需要重新安装插件。

## Git 状态图标

| 图标 | 含义 |
| --- | --- |
| 蓝色圆点 | 文件内容已修改 |
| 橙色空心方块 | 存在尚未暂存的修改，对应默认 unstaged 图标 |
| 问号 | 未跟踪文件 |
| 带勾方块 | 已暂存 |

这些是 Git 状态标记，不是字体缺字；蓝点和空心方块可以同时出现。用 `git status --short` 可以确认实际仓库状态，不需要为了消除图标而盲目提交。

### 简化状态标记

本机后来将默认的圆点和空心方块改为文字标记，避免重复图标造成视觉干扰。在 Neo-tree 的 `opts` 内加入：

```lua
default_component_configs = {
  git_status = {
    symbols = {
      added = "A",
      modified = "M",
      deleted = "D",
      renamed = "R",
      untracked = "?",
      ignored = "",
      unstaged = "",
      staged = "+",
      conflict = "!",
    },
  },
},
```

M 表示修改、A 表示新增、D 表示删除、R 表示重命名、? 表示未跟踪、+ 表示已暂存、! 表示冲突。隐藏单独的 unstaged 方块，保留修改类型；需要精确确认暂存状态时使用 `git status --short`。这里只改变显示，不暂存或提交文件。

## 图标、背景与状态栏

图标需要 Nerd Font，本文继续使用 Ghostty 中的 `Maple Mono NF CN`。文件树背景由编辑器高亮组决定，Ghostty 的 Desert 不会直接控制 Neo-tree 的全部颜色。

此前只为 `Normal` / `NormalNC` 清除背景的代码，不一定改变 Neo-tree 的专用高亮。可以先观察默认效果，之后按需要调整 `NeoTreeNormal`、`NeoTreeNormalNC` 等组；切换配色后也要考虑重新应用。

lualine 仍保留底部全局状态栏，Neo-tree 不需要另装状态栏插件。

## 验证与排错

```vim
:Lazy
:checkhealth neo-tree
:messages
:verbose nmap <Space>e
```

| 问题 | 排查方向 |
| --- | --- |
| Neotree 不是有效命令 | 检查规格导入、插件安装和加载错误 |
| 空格 e 没反应 | 是否处于普通模式、Leader 是否提前设置、是否有其他映射覆盖 |
| 看不到某些文件 | 检查过滤规则、Git 忽略规则和当前工作目录 |
| 图标显示方框 | 检查终端字体，不要只重复安装图标插件 |
| 目录不符合预期 | 用 `:pwd` 检查当前工作目录，必要时先切换目录 |
| 文件变更未刷新 | 先按 R，检查文件监听和错误消息 |

本机已按本文配置安装，并通过实际打开文件树和快捷键检查。配置文件与更新后的 `lazy-lock.json` 可一起纳入 Easy-Nvim 仓库；本次没有自动提交或推送。

## 官方文档

- [neo-tree.nvim v3.x](https://github.com/nvim-neo-tree/neo-tree.nvim/tree/v3.x)
- [默认配置与快捷键](https://github.com/nvim-neo-tree/neo-tree.nvim/blob/v3.x/lua/neo-tree/defaults.lua)
- [lualine.nvim 状态栏](./neovim-lualine.md)
