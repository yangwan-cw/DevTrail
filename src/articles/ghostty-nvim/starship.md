---
title: Starship
---

# Starship

Starship 用于定制 Shell 提示符，可以显示当前目录、Git 分支、语言版本和命令执行耗时。Ghostty 负责终端显示，Zsh 负责执行命令，Starship 则负责提示符的内容与样式。

## 安装

macOS 使用 Homebrew 安装：

```shell
brew install starship
starship --version
```

版本以本机输出为准。其他平台的安装方式见 [官方安装指南](https://starship.rs/guide/)。

## 在 Zsh 中启用

安装后还需要初始化。使用 Neovim 打开 Zsh 配置：

```shell
nvim ~/.zshrc
```

加入以下内容，保留一份初始化语句即可：

```shell
# 初始化 Starship 提示符
eval "$(starship init zsh)"
```

结合前面的 Zsh 插件配置，可以放在自动建议之后、语法高亮之前：

```shell
source /opt/homebrew/share/zsh-autosuggestions/zsh-autosuggestions.zsh

eval "$(starship init zsh)"

# 语法高亮仍放在最后
source /opt/homebrew/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh
```

上面的插件路径适用于本文的 Apple Silicon Homebrew 环境；Intel Mac 或其他安装位置请使用 `brew --prefix` 确认路径。

保存后新开一个 Ghostty 窗口即可看到提示符。也可以在当前 Zsh 中执行 `source ~/.zshrc` 重新加载。

## 配置文件

默认配置文件为 `~/.config/starship.toml`。未创建配置文件时，Starship 使用默认设置。

在终端执行以下命令创建并编辑文件：

```shell
mkdir -p ~/.config
touch ~/.config/starship.toml
nvim ~/.config/starship.toml
```

如果需要使用其他位置，在 `.zshrc` 的 Starship 初始化语句之前指定：

```shell
export STARSHIP_CONFIG="$HOME/.config/starship.toml"
eval "$(starship init zsh)"
```

## 基础配置示例

Starship 使用 TOML 格式。下面的内容写入 `starship.toml`，不要直接在终端执行：

```toml
# 每次提示符前增加空行
add_newline = true

# 只显示目录、Git 信息、命令耗时和输入提示符
format = "$directory$git_branch$git_status$cmd_duration$line_break$character"

[directory]
truncation_length = 3
truncate_to_repo = true

[git_branch]
symbol = "git:"

[cmd_duration]
# 命令执行超过 2 秒才显示耗时，单位为毫秒
min_time = 2000

[character]
success_symbol = "[❯](bold green)"
error_symbol = "[❯](bold red)"
```

保存后，下一次显示提示符时即可观察变化。Git 模块通常在 Git 仓库中显示，可以进入本地项目目录查看。

这里自定义了顶层 `format`，因此只显示列出的模块。如果希望使用默认的语言版本等模块，可以删除这行 `format`，再逐项调整。

配置语法、模块和完整选项见 [官方配置文档](https://starship.rs/config/)。

## 我的连续色带配置

下面是当前实际使用的完整配置。编辑 `~/.config/starship.toml`，用这份内容替换原有示例，不要将两份完整配置直接拼接，以免重复声明模块。

```shell
nvim ~/.config/starship.toml
```

```toml
add_newline = true

# 同一行显示全部模块；项目相关模块按需出现
format = """
[](fg:#f38ba8)\
$os$username\
[](fg:#f38ba8 bg:#89b4fa)\
$directory\
[](fg:#89b4fa bg:#a6e3a1)\
$git_branch$git_status\
$c$rust$golang$nodejs$php$python\
$conda\
[](fg:#a6e3a1 bg:#cba6f7)\
$time$battery\
[](fg:#cba6f7)\
$cmd_duration\
 $character"""

[os]
disabled = false
style = "fg:#1e1e2e bg:#f38ba8"
format = '[ $symbol]($style)'

[os.symbols]
Macos = " "

[username]
show_always = true
style_user = "fg:#1e1e2e bg:#f38ba8"
style_root = "bold fg:#1e1e2e bg:#f38ba8"
format = '[$user ]($style)'

[directory]
style = "fg:#1e1e2e bg:#89b4fa"
format = '[ $path ]($style)'
truncation_length = 3
truncate_to_repo = true

[git_branch]
symbol = " "
style = "fg:#1e1e2e bg:#a6e3a1"
format = '[ $symbol$branch ]($style)'

[git_status]
style = "fg:#1e1e2e bg:#a6e3a1"
format = '([ $all_status$ahead_behind ]($style))'

[c]
symbol = "C "
style = "fg:#1e1e2e bg:#a6e3a1"
format = '[ $symbol$version ]($style)'

[rust]
symbol = "Rust "
style = "fg:#1e1e2e bg:#a6e3a1"
format = '[ $symbol$version ]($style)'

[golang]
symbol = "Go "
style = "fg:#1e1e2e bg:#a6e3a1"
format = '[ $symbol$version ]($style)'

[nodejs]
symbol = "Node "
style = "fg:#1e1e2e bg:#a6e3a1"
format = '[ $symbol$version ]($style)'

[php]
symbol = "PHP "
style = "fg:#1e1e2e bg:#a6e3a1"
format = '[ $symbol$version ]($style)'

[python]
symbol = "Python "
style = "fg:#1e1e2e bg:#a6e3a1"
format = '[ $symbol$version( $virtualenv) ]($style)'

[conda]
ignore_base = false
symbol = "Conda "
style = "fg:#1e1e2e bg:#a6e3a1"
format = '[ $symbol$environment ]($style)'

[time]
disabled = false
time_format = "%Y-%m-%d %H:%M"
style = "fg:#1e1e2e bg:#cba6f7"
format = '[ $time ]($style)'

[cmd_duration]
min_time = 2000
style = "fg:#f9e2af"
format = '[ took $duration]($style)'

[character]
success_symbol = '[❯](bold green)'
error_symbol = '[❯](bold red)'

# 电池在所有电量区间显示
[battery]
disabled = false
format = '[ $symbol$percentage ]($style)'
full_symbol = "󰁹 "
charging_symbol = "󰂄 "
discharging_symbol = "󰁾 "

[[battery.display]]
threshold = 100
style = "fg:#1e1e2e bg:#cba6f7"
```

### 布局与显示内容

整体布局为：**系统与用户名 → 当前目录 → Git / 语言 / 环境 → 日期时间与电池 → 命令耗时 → 输入箭头**。

| 模块 | 内容与显示条件 |
| --- | --- |
| `$os` | 操作系统图标，macOS 显示 Apple 图标 |
| `$username` | 用户名，通过 `show_always = true` 始终显示 |
| `$directory` | 当前目录，最多保留 3 层路径，并按仓库根目录截断 |
| `$git_branch` | Git 分支，在 Git 仓库中显示 |
| `$git_status` | 工作区、暂存区、冲突及领先 / 落后等 Git 状态 |
| `$c`、`$rust`、`$golang`、`$nodejs`、`$php`、`$python` | 检测到对应项目且能够获取版本时，显示语言或工具版本 |
| `$conda` | 激活的 Conda 环境，`ignore_base = false` 允许显示 base 环境 |
| `$time` | 当前日期与时间，例如 `2026-10-23 14:46` |
| `$battery` | 电池状态图标及百分比 |
| `$cmd_duration` | 上一条命令超过 2 秒时显示耗时 |
| `$character` | 输入箭头，上一条命令成功时为绿色，失败时为红色 |

Git 状态中的 `!` 通常表示修改、`+` 表示暂存、`?` 表示未跟踪文件；具体符号可查阅 [官方 Git 状态模块说明](https://starship.rs/config/#git-status)。

语言模块和 Git 模块按上下文显示，并非进入任意目录都会出现。上面的布局固定保留色带连接符，因此没有项目信息时，绿色区域会收缩为一小段连接区域。

### 如何让彩色分段连续衔接

`fg:` 控制前景色，`bg:` 控制背景色。连接箭头 `` 的前景色需要匹配左侧区块，背景色需要匹配右侧区块，例如：

```toml
# 蓝色目录 → 绿色项目信息
# 这一行是 format 字符串中的片段，不是独立配置项
# [](fg:#89b4fa bg:#a6e3a1)
```

如果只指定箭头前景色，箭头周围就会露出终端底色，导致色带看起来断开。当前配置让 Git、语言和 Conda 共用绿色背景，时间和电池共用紫色背景；圆角 `` 只出现在整个提示符的最左侧。

### 日期、时间和电池

`time_format = "%Y-%m-%d %H:%M"` 表示“年-月-日 时:分”，使用本机的本地时间。时间会在提示符重新绘制时更新，并非持续跳动的时钟。

电池的 `threshold = 100` 表示所有正常电量区间都显示，而不是只在低电量时出现。充电、放电和充满时使用不同图标；没有电池或无法读取电池信息时，该模块可能不显示。相关选项见 [官方电池模块文档](https://starship.rs/config/#battery)。

### 箭头保持在同一行

顶层 `format` 中没有 `$line_break`，因此输入箭头跟在色带后面。多行字符串中每行末尾的反斜杠用于连接布局文本，不会产生实际换行。

`add_newline = true` 只在两次提示符之间增加空行。如果终端宽度不足，较长的提示符仍可能自然折行，可以通过缩短用户名、目录或减少模块来节省空间。

### 保存与验证

保存 `starship.toml` 后，在终端按一次回车即可观察新提示符。可以进入 Git 项目查看分支和状态，运行 `sleep 3` 查看耗时；字体需要支持 Nerd Font 图标，本文的 Ghostty 使用 `Maple Mono NF CN`。

```shell
# 解释当前显示的模块
starship explain

# 检查各模块耗时
starship timings
```

## 字体与图标

部分默认模块和预设使用 Nerd Font 图标。如果出现方框或缺失字符，检查 Ghostty 是否使用支持这些图标的字体。前面配置的 `Maple Mono NF CN` 可以作为字体选择，并通过 `ghostty +list-fonts` 确认名称。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `starship --version` | 查看安装版本 |
| `starship --help` | 查看命令帮助 |
| `starship explain` | 解释当前提示符中显示的模块 |
| `starship timings` | 查看各模块的执行耗时，辅助排查提示符变慢 |
| `starship preset --list` | 列出可用预设 |
| `brew upgrade starship` | 更新通过 Homebrew 安装的 Starship |

预设样式可以在 [官方预设页面](https://starship.rs/presets/) 预览。套用预设前先备份自己的 `starship.toml`，避免覆盖已有配置。

## 常见问题

### 安装后提示符没有变化

确认 `.zshrc` 中已经加入 `eval "$(starship init zsh)"`，并新开一个 Zsh 终端窗口。只执行 `brew install starship` 不会自动启用提示符。

### 提示 starship 命令不存在

执行 `command -v starship` 检查命令路径，并确认 Homebrew 的可执行目录已加入 `PATH`。先让 `starship --version` 正常输出，再检查初始化语句。

### 提示符被其他配置覆盖

检查是否同时启用了其他提示符主题，或在 Starship 初始化之后重新设置了 `PROMPT` / `PS1`。保留一套提示符配置，避免相互覆盖。

## 官方文档

- [Starship 官网](https://starship.rs/)
- [安装与 Shell 初始化](https://starship.rs/guide/)
- [配置项参考](https://starship.rs/config/)
- [预设样式](https://starship.rs/presets/)
- [GitHub 仓库](https://github.com/starship/starship)
