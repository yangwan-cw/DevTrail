---
title: oil.nvim 目录编辑器
---

# oil.nvim 目录编辑器

oil.nvim 将目录显示为可编辑的缓冲区，让我们使用熟悉的插入、修改、删除和复制操作管理文件。修改目录列表后执行 `:w`，Oil 才会按操作计划修改文件系统。

它与 Neo-tree 并存：Neo-tree 提供树形浏览和项目导航，Oil 适合对当前目录进行重命名、新建和批量整理。Oil 不编辑目标文件的内容，而是编辑目录中的条目。

## 安装与配置

本系列使用 lazy.nvim。创建 `~/.config/nvim/lua/plugins/oil.lua`，写入以下完整配置：

```lua
return {
  {
    "stevearc/oil.nvim",
    lazy = false,
    dependencies = { "nvim-tree/nvim-web-devicons" },
    keys = {
      { "-", "<cmd>Oil<CR>", desc = "编辑当前文件所在目录" },
      { "<leader>fo", "<cmd>Oil --float<CR>", desc = "浮动目录编辑器" },
    },
    opts = {
      default_file_explorer = false,
      columns = { "icon" },
      skip_confirm_for_simple_edits = false,
      view_options = {
        show_hidden = true,
        is_always_hidden = function(name)
          return name == ".git"
        end,
      },
      keymaps = {
        ["<C-h>"] = false,
        ["<C-l>"] = false,
        ["<C-s>"] = false,
        ["gs"] = { "actions.select", opts = { horizontal = true } },
        ["gv"] = { "actions.select", opts = { vertical = true } },
        ["gr"] = "actions.refresh",
      },
      float = { border = "rounded" },
    },
  },
}
```

现有 `config/lazy.lua` 已导入 `plugins`，不需要在 init.lua 中再次 require 这个文件。保存后重新启动 Neovim，通过 `:Lazy` 检查安装，必要时执行 `:Lazy install`。

配置依据 [oil.nvim 官方文档](https://github.com/stevearc/oil.nvim)。插件当前要求 Neovim 0.10 或更高版本，图标复用已安装的 `nvim-web-devicons`。

## 为什么这样配置

| 配置 | 用途 |
| --- | --- |
| `lazy = false` | 按官方建议避免复杂的延迟加载问题 |
| `default_file_explorer = false` | 不抢占直接打开目录的入口，保留现有 Neo-tree 行为 |
| `columns = { "icon" }` | 显示图标，名称列由 Oil 自动提供 |
| `skip_confirm_for_simple_edits = false` | 保留简单编辑的操作确认 |
| `show_hidden = true` | 显示点文件 |
| `is_always_hidden` | 始终隐藏 `.git` 内部目录 |
| 禁用局部 Ctrl + H / L 映射 | 避免覆盖已有窗口切换习惯 |
| 禁用局部 Ctrl + S 映射 | 避免终端流控等快捷键冲突，改用 gv 分屏打开 |
| `border = "rounded"` | 浮动窗口使用圆角边框 |

没有启用自动 Git 暂存，也没有添加依赖外部回收站命令的设置。删除操作可能永久移除文件，保存前应检查确认列表。

## 打开和关闭

普通模式下使用：

| 按键 / 命令 | 功能 |
| --- | --- |
| `-` | 在当前窗口打开当前文件的父目录；Oil 内则进入上一级 |
| 空格、f、o | 浮动打开目录编辑器 |
| `:Oil` | 打开目录编辑器 |
| `:Oil /path/to/directory` | 打开指定目录 |
| `:Oil --float` | 浮动打开 |
| Ctrl + C | 关闭 Oil 视图 |

打开编辑器后不需要自动弹出 Oil，按需调用即可。Neo-tree 的空格 e / o / f e 继续保留。

## 目录内的常用操作

| 操作 | 方法 |
| --- | --- |
| 打开文件或进入目录 | 光标移到条目后按 Enter |
| 返回父目录 | `-` |
| 预览文件 | Ctrl + P |
| 左右分屏打开选中项 | `gv` |
| 上下分屏打开选中项 | `gs` |
| 新标签页打开 | Ctrl + T |
| 刷新 | `gr` |
| 切换隐藏文件可见性 | `g.`，`.git` 仍始终隐藏 |
| 查看帮助 | `g?` |
| 应用目录修改 | `:w`，检查操作列表后确认 |

`gv`、`gs` 和 `gr` 是本章自定义映射，其余以当前安装版本的 `g?` 帮助为准。它们作用于 Oil 缓冲区，不会改变普通代码缓冲区的操作。

## 新建、重命名、删除与复制

### 新建文件或目录

在 Oil 列表中按 `o` 新建一行，输入文件名，例如 `notes.md`；目录名末尾加 `/`，例如 `docs/`。按 Esc 后执行 `:w`，确认后才会创建。

### 重命名

Oil 的文件名可以像普通文本一样编辑。以将 `old.lua` 改成 `new.lua` 为例：

1. 在普通模式按 `-`，打开当前文件所在目录。
2. 用 `j` / `k` 将光标移动到 `old.lua` 这一行。
3. 按 `A`，移动到行末并进入插入模式。
4. 使用退格修改文件名，输入 `new.lua`。只修改名称，保留左侧图标和条目标识。
5. 按 `Esc` 返回普通模式。
6. 输入 `:w` 并回车，查看 Oil 生成的操作确认列表。
7. 核对来源与目标名称，按照弹窗提示确认，才会真正重命名磁盘文件。

如果名称末尾带有额外展示信息，应将光标移到名称部分再编辑，不要修改其他列。当前配置只显示图标与名称。

保存前反悔，可以在普通模式按 `u` 撤销这次文字修改。确认保存后，磁盘操作已经执行；此时若要改回，应再次重命名并保存，不要将普通文本撤销当成文件系统恢复。

这些操作应在 Oil 目录缓冲区中执行。Lazy 管理界面不可编辑，Neo-tree 文件树则使用自己的 `r` 重命名操作。

### 删除

在目标条目上按 `dd`，再执行 `:w`。确认列表中的删除目标无误后再继续。这里删除的是实际文件，Git 没有跟踪过的文件也无法依靠 Git 恢复。

### 复制

可以用 `yy` / `p` 复制条目行，并给复制出的条目修改名称，再保存确认。Oil 利用条目标识识别复制来源；跨目录操作先在临时目录练习，避免将其误认为普通文本粘贴。

保存成功后，再按 `u` 不等同于撤销已经完成的磁盘操作。保存前的编辑撤销与保存后的文件恢复是两回事。

## 使用临时目录练习

在 Shell 中准备独立目录：

```shell
mkdir -p /tmp/oil-practice
printf 'hello\n' > /tmp/oil-practice/example.txt
nvim /tmp/oil-practice/example.txt
```

按 `-` 进入目录，练习新建、重命名和复制；每次 `:w` 前阅读计划。练习对象限定在此临时目录，再将习惯应用到真实项目。

## 与 Git、语言服务的关系

Oil 修改文件后，Git 会按自己的规则识别新增、删除或重命名。右侧文件树中的 `?` 表示未跟踪文件，不是 Oil 报错。

Oil 可以与支持文件操作的 LSP 配合，但跨文件引用是否更新取决于语言服务器能力与配置。当前安装 Oil 不等于自动配置了所有语言的重命名支持，批量改名后应检查项目与 Git 差异。

```shell
git status --short
git diff
```

## 背景与状态栏

Oil 在 Neovim 内显示，沿用编辑器高亮和 lualine 状态栏。浮动窗口还可能使用单独的背景组；Ghostty 的 Desert 不会自动统一所有浮动窗口颜色。

如果出现图标方框，优先检查 Nerd Font；如果只是背景色差，再检查编辑器主题和高亮覆盖。

## GitHub 下载超时的处理

本机安装时遇到 GitHub HTTPS 443 连接超时，因此为 Oil 单独添加了下载地址：

```lua
-- 放在插件规格中，与 lazy、dependencies 同级
url = "git@github-personal:stevearc/oil.nvim.git",
```

这里的 `github-personal` 是本机已配置的个人 SSH 别名，并非通用主机名。其他机器需要先配置相应身份，或使用默认 HTTPS 地址。此设置仅影响 Oil，不修改公司 SSH 密钥或所有 GitHub 仓库的地址。

下载失败后应先退出旧 Neovim 实例，再修复并重新打开，避免旧进程继续执行安装任务。Lazy 界面是只读管理界面，出现 `E21: Cannot make changes, modifiable is off` 时，按 `q` 退出管理界面，回到真实配置文件编辑，不要强制开启 modifiable。

## 验证与排错

```vim
:Lazy
:messages
:verbose nmap -
:lua print(package.loaded["oil"] ~= nil)
```

| 现象 | 检查方向 |
| --- | --- |
| `Oil` 命令不存在 | 插件是否成功安装、规格是否导入 |
| 按减号无反应 | 当前是否普通模式、是否有其他映射覆盖 |
| 改了名称但磁盘没有变化 | 是否执行 `:w` 并确认操作 |
| 保存报错 | 目录权限、文件占用或同名目标冲突，先看 `:messages` |
| 直接打开目录没有进入 Oil | 本配置特意关闭默认目录接管，请用 `-` 或 `:Oil` |
| 窗口切换快捷键不一致 | Oil 默认存在局部映射，本配置已释放 Ctrl + H / L |

插件配置和更新后的 `lazy-lock.json` 可以一起记录到 Easy-Nvim 仓库，确认差异后再提交。

## 官方文档

- [oil.nvim](https://github.com/stevearc/oil.nvim)
- [Oil 内置帮助](https://github.com/stevearc/oil.nvim/blob/master/doc/oil.txt)
- [Neo-tree 文件侧边栏](./neovim-neo-tree.md)
