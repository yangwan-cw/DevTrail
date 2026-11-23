---
title: Ghostty 的安装
---

# Ghostty 的安装

本文以 macOS 为例，先安装 Ghostty，再了解常用命令与配置方式，为后续搭建终端开发环境做准备。

## 本文使用的版本

本文使用 **Ghostty 1.3.1（stable）**，运行环境为 macOS。后续配置与操作以这个版本为基础，方便读者对照自己的环境。

执行以下命令可以查看版本和构建信息：

```shell
ghostty +version
```

本文环境的部分输出如下：

<pre class="devtrail-example-output" v-pre><samp>Ghostty 1.3.1

Version
  - version: 1.3.1
  - channel: stable</samp></pre>

## 从官网安装

1. 打开 [Ghostty 下载页面](https://ghostty.org/download)，下载 macOS 的 `.dmg` 安装包。
2. 双击打开安装包，将 **Ghostty.app** 拖入 **Applications（应用程序）** 文件夹。
3. 从启动台或应用程序文件夹打开 Ghostty。

也可以在现有终端中启动：

```shell
open -a Ghostty
```

安装步骤参考 [官方安装文档](https://ghostty.org/docs/install/binary)。

## 使用 Homebrew 安装

如果已经安装 [Homebrew](https://brew.sh/)，可以直接执行：

```shell
brew install --cask ghostty
open -a Ghostty
```

这里使用 `--cask`，因为安装的是 macOS 图形应用。该 Cask 由社区维护，使用官方发布的安装包，与官网下载安装是两种可选方式。

后续可以通过 Homebrew 查看和更新应用：

```shell
# 查看应用信息
brew info --cask ghostty

# 更新软件包索引并升级 Ghostty
brew update
brew upgrade --cask ghostty
```

## 常用命令

以下命令按本文使用的 Ghostty 1.3.1 整理，可以在终端中执行。除了日常查询，也包含字体排查、SSH 缓存和诊断工具。

| 命令 | 用途 |
| --- | --- |
| `ghostty +version` | 查看版本、发布通道及构建信息 |
| `ghostty +help` | 查看命令行帮助与可用的 CLI 动作 |
| `ghostty +list-fonts` | 列出可用字体 |
| `ghostty +list-keybinds` | 查看快捷键绑定 |
| `ghostty +list-themes` | 浏览内置主题 |
| `ghostty +list-colors` | 查看可用的命名颜色 |
| `ghostty +list-actions` | 列出可用于快捷键配置的动作，与 CLI 动作不同 |
| `ghostty +ssh-cache` | 列出 SSH terminfo 安装缓存，也支持通过参数管理缓存 |
| `ghostty +edit-config` | 打开配置文件进行编辑 |
| `ghostty +show-config` | 查看当前配置输出 |
| `ghostty +validate-config` | 检查配置是否有效 |
| `ghostty +show-face --string="你好"` | 查询给定字符使用的字体，辅助排查字体回退问题 |
| `ghostty +crash-report` | 列出已有的崩溃报告 |
| `ghostty +boo` | 在终端中播放 Ghostty 动画彩蛋 |
| `ghostty +new-window` | 新建窗口动作；本文的 macOS 版本提示不支持此动作 |
| `ghostty +show-config --default --docs` | 查看默认配置及配置项说明 |
| `open -a Ghostty` | 在 macOS 中启动应用 |
| `open -na Ghostty.app` | 在 macOS 中启动新的应用实例 |

可以给具体动作加上 `--help` 查看参数，例如：

```shell
ghostty +show-face --help
ghostty +ssh-cache --help
ghostty +validate-config --help
```

其中，`+show-face` 需要指定字符或码点；`+new-window` 虽然出现在动作列表中，但是否可用取决于平台。上述说明已对照本机 1.3.1 的命令帮助。

配置说明较长时，可以分页阅读：

```shell
ghostty +show-config --default --docs | less
```

在 `less` 中按 `/` 搜索，按 `q` 退出。默认配置的命令说明见 [官方配置文档](https://ghostty.org/docs/config)。其他命令以安装版本的 `ghostty --help` 为准。

### 提示 ghostty 命令不存在怎么办

如果能够打开应用，但终端提示 `command not found: ghostty`，可以先使用应用内的完整路径：

```shell
/Applications/Ghostty.app/Contents/MacOS/ghostty --version
```

这个路径假设应用安装在 `/Applications`。需要在其他终端中长期使用该命令时，可以将下面一行加入 `~/.zshrc`：

```shell
export PATH="/Applications/Ghostty.app/Contents/MacOS:$PATH"
```

保存后执行 `source ~/.zshrc`，再运行 `ghostty --version` 验证。

## 配置文件路径

根据 [官方配置路径说明](https://ghostty.org/docs/config#file-location)，新版配置文件名为 `config.ghostty`，1.2.3 之前使用 `config`；当前文档仍列出旧文件名的加载路径。

| 位置 | 新版文件路径 |
| --- | --- |
| 通用 XDG 路径 | `$XDG_CONFIG_HOME/ghostty/config.ghostty` |
| 未设置 XDG_CONFIG_HOME 时 | `~/.config/ghostty/config.ghostty` |
| macOS 专用路径 | `~/Library/Application Support/com.mitchellh.ghostty/config.ghostty` |

旧文件名对应同一目录下的 `config`。Ghostty 先加载 XDG 位置，再加载 macOS 专用位置；多个文件中存在冲突设置时，后加载的值覆盖前面的值。建议集中维护一份配置，避免修改后被另一份配置覆盖。

### 为什么安装后没有配置文件

安装好 Ghostty 后，没有在 `~/.config/ghostty/` 中找到配置文件，并不代表安装失败。Ghostty 可以在没有用户配置文件的情况下使用内置默认设置运行；安装应用也不意味着这个目录下已经有配置文件。

另外，macOS 还支持上面列出的专用配置路径。如果通用目录下没有文件，可以先检查 `~/Library/Application Support/com.mitchellh.ghostty/`，确认是否已有配置。

### 手动创建配置文件

为了开始保存自己的字体、配色、窗口边距等设置，需要有一份配置文件。本文统一使用 `~/.config/ghostty/config.ghostty`；如果这个位置还没有文件，就执行下面这一步：

```shell
mkdir -p ~/.config/ghostty
touch ~/.config/ghostty/config.ghostty
open -e ~/.config/ghostty/config.ghostty
```

这三条命令分别用于：

1. `mkdir -p`：创建配置目录，目录已存在时也可以执行。
2. `touch`：文件不存在时创建空文件，已存在时保留原有内容。
3. `open -e`：使用 macOS 的文本编辑打开文件，随后就可以写入配置。

空配置文件不会改变 Ghostty 的默认行为。下一节会介绍如何在其中填写配置。

如果使用的是旧版本，请将上述文件名改为 `config`。

## 配置文件格式

官方文档：[Ghostty 配置项参考](https://ghostty.org/docs/config/reference)，可查阅全部配置项、可用值及具体说明。

Ghostty 使用自己的纯文本配置格式，每行通常是一个 `key = value`，例如：

```ini
# 字号
font-size = 14

# 窗口内容与边缘之间的留白
window-padding-x = 12
window-padding-y = 12

# 背景和文字颜色
background = 1e1e2e
foreground = cdd6f4
```

这些内容写入 Ghostty 配置文件，不是在 Shell 中执行的命令。这里的代码高亮仅用于展示，文件本身不需要添加 INI 分组。

常用语法规则：

- 配置项名称区分大小写，使用官方定义的小写名称。
- 等号两侧的空格可省略，空行会被忽略。
- `#` 表示注释，注释需要独占一行，不能接在配置值后面。
- 字符串可以使用双引号，例如 `font-family = "JetBrains Mono"`。
- 空值表示恢复默认行为，例如 `font-family =`。
- `keybind` 等允许多次指定的配置项可以重复书写；不要假设所有重复配置项都会累加。

需要选择主题或字体时，先运行 `ghostty +list-themes` 或 `ghostty +list-fonts`，再把对应名称写入配置：

```ini
font-family = "JetBrains Mono"
font-size = 14
```

## 修改后如何生效

保存配置后，在 macOS 中按 **Command + Shift + ,（逗号）** 重新加载配置。部分选项只对新建终端生效，或需要重新启动应用，具体以对应配置项说明为准。

如果修改没有生效，先检查文件位置、配置项拼写，以及 macOS 专用目录中是否存在覆盖同名设置的另一份配置。

## 常用快捷键

以下快捷键已对照本文环境中 Ghostty 1.3.1 的实际绑定整理。macOS 中 `Cmd` 表示 Command，`Alt` 表示 Option。

| 快捷键 | 功能 |
| --- | --- |
| **Cmd + Shift + P** | 打开 / 关闭命令面板，搜索并执行 Ghostty 操作 |
| **Cmd + T** | 新建标签页 |
| **Cmd + D** | 左右分屏，在右侧新建面板 |
| **Cmd + Shift + D** | 上下分屏，在下方新建面板 |
| **Cmd + W** | 关闭当前分屏；没有其他分屏时关闭当前标签页 |
| **Cmd + Shift + [ / ]** | 切换上一个 / 下一个标签页 |
| **Cmd + [ / ]** | 切换上一个 / 下一个分屏 |
| **Cmd + F** | 打开终端内容搜索并高亮匹配结果 |
| **Cmd + + / - / 0** | 增大 / 减小 / 重置字号 |
| **Cmd + Shift + ,** | 重新加载配置 |
| **Cmd + Shift + Enter** | 放大当前分屏 / 还原分屏布局 |
| **Cmd + Alt + 方向键** | 跳转到对应方向的分屏 |
| **Cmd + Ctrl + 方向键** | 调整分屏大小 |

注意，`Cmd + [ / ]` 用于切换分屏；切换标签页需要加上 `Shift`。这里的分屏放大是在终端窗口内部放大面板。

可以通过下面的命令查看本机实际绑定，自定义 `keybind` 后以实际输出为准：

```shell
ghostty +list-keybinds
```

## 我的 Ghostty 配置

下面是我在 macOS、Ghostty 1.3.1 环境下使用的配置，读取自 `~/.config/ghostty/config.ghostty`。

```ini
# --- Typography ---
font-family = "Maple Mono NF CN"
font-size = 14
adjust-cell-height = 2

# --- Theme and Colors ---
theme = Desert

# --- Window and Appearance ---
background-opacity = 0.95
background-blur-radius = 20
macos-titlebar-style = transparent
window-padding-x = 10
window-padding-y = 8
window-save-state = always
window-theme = auto

# --- Cursor ---
cursor-style = bar
cursor-style-blink = false
cursor-opacity = 0.8

# --- Mouse ---
mouse-hide-while-typing = true
copy-on-select = clipboard

# --- quick open terminal
quick-terminal-position = top
quick-terminal-screen = mouse
quick-terminal-autohide = true
quick-terminal-animation-duration = 0.15
keybind = global:cmd+enter=toggle_quick_terminal

# --- Security ---
clipboard-paste-protection = true
clipboard-paste-bracketed-safe = true

# --- Shell Integration ---
shell-integration = zsh

# --- Claude 专属优化 ---
initial-window = true
quit-after-last-window-closed = true
notify-on-command-finish = unfocused

# --- Performance ---
scrollback-limit = 25000000

# --- 基础分屏（左右添加屏幕）---
keybind = cmd+d=new_split:right
keybind = cmd+shift+enter=toggle_split_zoom
keybind = cmd+shift+f=toggle_split_zoom
```

### 配置说明

这份配置主要调整字体、窗口外观、快速终端和分屏操作。字体使用 `Maple Mono NF CN`，使用前需要先安装对应字体，可以通过 `ghostty +list-fonts` 确认名称。

| 配置部分 | 当前设置 |
| --- | --- |
| 字体 | Maple Mono NF CN，字号 14，增加单元格高度 |
| 主题与外观 | Desert 主题，背景透明度 0.95，背景模糊半径 20，透明标题栏 |
| 窗口留白 | 水平方向 10，垂直方向 8 |
| 光标 | 竖线光标，关闭闪烁，透明度 0.8 |
| 鼠标与复制 | 输入时隐藏鼠标，选中文字后复制到系统剪贴板 |
| 快速终端 | 从顶部出现，跟随鼠标所在屏幕，失去焦点自动隐藏 |
| Shell 集成 | 使用 Zsh 集成 |
| 退出行为 | 关闭最后一个窗口后退出应用 |
| 命令通知 | 应用未聚焦时通知命令完成 |
| 回滚缓冲区 | 上限为 25000000 字节，约 25 MB，并非行数 |

配置中的“Claude 专属优化”是个人分组注释，其中的选项属于 Ghostty 通用配置，并不只针对 Claude。

### 快捷键说明

| 快捷键 | 功能 |
| --- | --- |
| Command + Enter | 全局显示或隐藏快速终端 |
| Command + D | 在当前面板右侧新建分屏 |
| Command + Shift + Enter | 切换当前分屏的放大状态 |
| Command + Shift + F | 同样切换当前分屏的放大状态 |

快速终端使用以下绑定：

```ini
keybind = global:cmd+enter=toggle_quick_terminal
```

这里的回车键名称应写成 `enter`，写成 `return` 会在本文使用的版本中触发 `error.InvalidFormat`。`global:` 表示 Ghostty 不在前台时也可以触发；macOS 需要为 Ghostty 开启辅助功能权限。

修改完成后，可以先检查配置：

```shell
ghostty +validate-config
```

再按 **Command + Shift + ,** 重新加载。配置项的详细含义和平台限制以 [官方配置项参考](https://ghostty.org/docs/config/reference) 为准。
