---
title: 终端增强工具
---

# 终端增强工具

在 Ghostty、Zsh、字体和提示符搭建完成后，可以按需要引入这些配套工具。它们大多是独立的命令行程序，用于增强终端开发体验，而不是 Ghostty 插件。

## 工具清单

| 分类 | 工具 | 解决什么问题 |
| --- | --- | --- |
| 模糊搜索 | fzf | 快速搜索历史命令、文件、目录和其他列表内容 |
| 智能目录跳转 | zoxide | 记录常用目录，实现快速目录切换 |
| 文件列表 | eza | 替代传统 ls，支持图标、Git 状态及树形展示 |
| 文件查看 | bat | 替代 cat，增加语法高亮、行号及 Git 差异提示 |
| 文本搜索 | ripgrep | 在大型项目中快速搜索代码和文本 |
| 文件查找 | fd | 根据文件名称快速查找文件和目录 |
| Git 可视化 | Lazygit | 在终端中交互式完成 Git 提交、分支切换和冲突处理 |
| Git 差异美化 | delta | 改善 Git Diff 的颜色、代码高亮与可读性 |
| 会话管理 | Zellij（暂不安装） | 先使用 Ghostty 原生分屏与标签页 |
| 系统信息 | Fastfetch | 快速查看系统、硬件与运行环境信息 |
| 性能监控 | btop | 可视化监控 CPU、内存、磁盘及进程状态 |
| 配置管理 | GNU Stow | 统一管理和迁移 Ghostty、Zsh 等配置文件 |

## 安装范围与命令

本文安装除 Zellij 外的其余 11 个工具。macOS 使用 Homebrew：

```shell
brew install fzf zoxide eza bat ripgrep fd lazygit git-delta fastfetch btop stow
```

注意：delta 的包名为 `git-delta`，命令为 `delta`；GNU Stow 的包名和命令均为 `stow`；ripgrep 的命令为 `rg`。

```shell
brew list --versions fzf zoxide eza bat ripgrep fd lazygit git-delta fastfetch btop stow
```

## 本次安装结果

本机已安装并验证以下版本：

| 工具 | 版本 |
| --- | --- |
| fzf | 0.74.5 |
| zoxide | 0.10.0 |
| eza | 0.23.5 |
| bat | 0.26.1 |
| ripgrep | 15.2.0 |
| fd | 10.5.0 |
| Lazygit | 0.66.2 |
| delta | 0.20.1 |
| Fastfetch | 2.70.0 |
| btop | 1.4.7 |
| GNU Stow | 2.4.1 |

已在本机 `.zshrc` 启用 fzf、zoxide 和 `ll` / `lt` 别名。Zellij 暂不安装；delta 的全局 Git 设置和 Stow 的真实配置迁移保留为按需操作。

若命令版本与表格不同，执行 `type -a rg`、`type -a fd` 检查 PATH 优先级。本机存在应用自带的 rg 和 mise 管理的 fd；可使用 `/opt/homebrew/bin/rg --version` 等完整路径核对 Homebrew 版本。

## fzf：模糊搜索

fzf 从输入列表中交互式筛选，本身并不是文件内容搜索引擎。方向键选择、Enter 确认，Esc 取消。

```shell
# 在文件列表中筛选
fd --type f | fzf

# 带文件内容预览
fd --type f | fzf --preview 'bat --color=always --style=numbers --line-range=:200 {}'
```

在 `~/.zshrc` 中启用快捷键，放在语法高亮加载之前：

```shell
source <(fzf --zsh)
```

启用后，新开终端使用：

| 快捷键 | 功能 |
| --- | --- |
| Ctrl + R | 模糊搜索 Shell 历史命令 |
| Ctrl + T | 选择文件并将路径插入当前命令行 |
| Alt + C | 选择目录并进入；macOS 需要终端正确发送 Alt 键 |

历史搜索依赖 Zsh 已记录的历史；跨会话历史是否保存取决于 Zsh 的历史配置。

项目文档：[fzf](https://github.com/junegunn/fzf)。

## zoxide：智能目录跳转

在 `.zshrc` 中加入，放在语法高亮加载之前：

```shell
eval "$(zoxide init zsh)"
```

先正常使用 `cd` 访问几次目录，zoxide 会积累目录记录，然后可以用名称片段跳转：

```shell
cd ~/Desktop
cd ~
z Desktop

# 有多个匹配时交互选择，需要 fzf
zi

# 查看已记录的目录
zoxide query --list
```

保留原来的 `cd`，日常快速跳转使用 `z`。刚启用时没有历史记录是正常现象。

项目文档：[zoxide](https://github.com/ajeetdsouza/zoxide)。

## eza：文件列表

```shell
# 长列表、隐藏文件、图标和 Git 状态
eza -lah --icons --git

# 仅查看两层目录树
eza --tree --level=2 --icons

# 目录优先
eza -l --group-directories-first
```

图标需要字体支持。可以在 `.zshrc` 中设置独立别名，保留系统 `ls`：

```shell
alias ll='eza -lah --icons --git'
alias lt='eza --tree --level=2 --icons'
```

项目文档：[eza](https://github.com/eza-community/eza)。

## bat：阅读文件

```shell
bat package.json

# 只看指定行
bat --line-range 1:80 src/articles/ghostty-nvim/README.md

# 禁用分页，适合短输出
bat --paging=never package.json

# 查看支持的主题
bat --list-themes
```

分页阅读时按 `/` 搜索，按 `q` 退出。bat 用于阅读文件，不负责编辑文件，也不建议直接将它作为脚本中所有 `cat` 命令的替代品。

项目文档：[bat](https://github.com/sharkdp/bat)。

## ripgrep：搜索文件内容

命令名称是 `rg`：

```shell
# 搜索当前目录，通常会遵守 .gitignore
rg 'TODO'

# 忽略大小写并显示行号
rg -in 'ghostty' src

# 只搜索 Markdown
rg -g '*.md' 'Starship' src

# 将输入当作普通文本，不按正则表达式解释
rg -F '$(starship init zsh)' src

# 包含隐藏文件，同时排除 .git
rg --hidden -g '!.git' 'TODO' .
```

默认搜索模式是正则表达式。无匹配时返回非零状态，不代表程序安装失败。

项目文档：[ripgrep](https://github.com/BurntSushi/ripgrep)。

## fd：按文件名查找

```shell
# 在当前目录递归查找名称匹配的文件和目录
fd starship

# 查找 Markdown 文件
fd -e md

# 只找目录
fd --type d ghostty

# 搜索隐藏文件，同时排除 .git
fd --hidden --exclude .git zsh
```

fd 查找名称，rg 搜索内容；两者通常会遵守忽略规则。需要查找被忽略文件时，先查阅对应命令的 `--help`，再按范围放开搜索。

项目文档：[fd](https://github.com/sharkdp/fd)。

## Lazygit：Git 交互界面

进入已有 Git 仓库再启动：

```shell
cd /path/to/project
lazygit
```

常用操作以界面底部提示及 `?` 帮助为准：方向键移动，Tab 切换面板，空格通常用于暂存 / 取消暂存，`c` 发起提交，`q` 退出。提交、丢弃修改、切换分支等操作会改变仓库状态，执行前查看选中对象和确认提示。

本次安装验证只检查版本，不会自动提交或修改仓库。

项目文档：[Lazygit](https://github.com/jesseduffield/lazygit)。

## delta：Git 差异美化

安装包名称为 `git-delta`。不修改 Git 配置也能按次使用：

```shell
# 在仓库内执行
git diff | delta
git diff --cached | delta
```

如果希望 Git 默认使用 delta，可以自行执行以下配置：

```shell
git config --global core.pager delta
git config --global interactive.diffFilter 'delta --color-only'
git config --global delta.navigate true
```

这些是用户级 Git 设置，会影响其他仓库；配置前可通过 `git config --global --get core.pager` 查看原值。本文将其作为可选项，不自动覆盖已有 Git 配置。

项目文档：[delta](https://github.com/dandavison/delta)。

## Fastfetch：系统信息

```shell
fastfetch
fastfetch --help
```

展示系统、硬件和终端环境信息，例如操作系统、主机、内核、CPU、内存和终端信息。具体输出由 Fastfetch 的默认配置与本机硬件决定。

### 打开 Ghostty 自动显示

本机已将下面的内容加入 `~/.zshrc`：

```shell
# 只在 Ghostty 的交互式 Zsh 中显示系统信息
if [[ -o interactive && "${TERM_PROGRAM:-}" == "ghostty" ]] && (( $+commands[fastfetch] )); then
  fastfetch
fi
```

保存后新开一个 Ghostty 窗口即可看到系统信息。新标签页和分屏启动交互式 Zsh 时也会显示；其他终端以及非交互脚本不会触发这段配置。重新执行 `source ~/.zshrc` 也会再次显示一次。

`TERM_PROGRAM` 用于判断终端应用，`$+commands[fastfetch]` 检查命令是否可用，避免卸载工具后启动时报找不到命令。

如果以后不希望自动显示，删除或注释这段代码即可，仍可随时手动执行 `fastfetch`。

项目文档：[Fastfetch](https://github.com/fastfetch-cli/fastfetch)。

## btop：性能监控

```shell
btop
```

进入交互界面后观察 CPU、内存、磁盘与进程，按 `q` 退出。界面的菜单和帮助可查看当前快捷键。不要在不了解目标进程时执行结束进程操作。

项目文档：[btop](https://github.com/aristocratos/btop)。

## GNU Stow：管理配置文件

Stow 通过符号链接让集中存放的文件出现在目标目录中，不是简单地复制配置。先用临时示例理解目录结构：

```shell
mkdir -p /tmp/stow-demo/packages/demo/.config/demo
mkdir -p /tmp/stow-demo/target
printf 'example=true\n' > /tmp/stow-demo/packages/demo/.config/demo/config

# 先模拟，查看将执行的操作
stow --simulate --verbose --dir=/tmp/stow-demo/packages --target=/tmp/stow-demo/target demo

# 确认后创建链接
stow --verbose --dir=/tmp/stow-demo/packages --target=/tmp/stow-demo/target demo

# 查看结果
ls -la /tmp/stow-demo/target/.config

# 撤销链接，源文件仍保留
stow --delete --dir=/tmp/stow-demo/packages --target=/tmp/stow-demo/target demo
```

实际管理配置时，可以将 `.config/ghostty/config.ghostty` 等文件按原路径组织在 dotfiles 仓库中，再选择主目录作为 target。迁移前先备份并处理已存在的真实文件，避免冲突。不要直接使用 `--adopt` 处理未知冲突，它会移动已有文件。

本次只安装 Stow，不自动迁移现有 Ghostty、Zsh 或 Starship 配置。

项目文档：[GNU Stow](https://www.gnu.org/software/stow/)。

## Zsh 集成顺序

fzf 和 zoxide 需要 Shell 初始化，其他大部分工具可以直接通过命令使用。下面只展示新增片段，应合并进现有 `.zshrc`，不要覆盖整个文件：

```shell
# 放在 compinit 之后、语法高亮之前
source <(fzf --zsh)
eval "$(zoxide init zsh)"

alias ll='eza -lah --icons --git'
alias lt='eza --tree --level=2 --icons'

# 已有的 Starship 初始化和其他配置可保留
# 语法高亮插件仍放在最后加载
```

保存后新开 Ghostty 窗口。若补全提示 insecure directories，先通过 `compaudit` 定位具体目录并修正权限，不要禁用检查。
