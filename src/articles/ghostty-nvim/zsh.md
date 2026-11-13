---
title: Zsh
---

# Zsh

Ghostty 提供终端窗口，Zsh 则负责解析命令、管理环境变量和执行 Shell 脚本。这一部分记录 Zsh 的基础使用与配置。

## 查看当前 Shell

```shell
# 查看当前进程的名称
ps -p $$ -o comm=

# 查看用户配置的默认登录 Shell
echo "$SHELL"

# 查看 Zsh 版本
zsh --version
```

`$SHELL` 表示默认登录 Shell，不一定等于当前正在运行的 Shell，因此可以结合进程信息判断。

## 配置文件

日常交互配置通常写在 `~/.zshrc` 中，例如命令别名、快捷键和补全设置。若设置了 `ZDOTDIR`，对应路径为 `$ZDOTDIR/.zshrc`。

以下以默认路径为例，创建并编辑配置：

```shell
touch ~/.zshrc
open -e ~/.zshrc
```

添加一个简单的命令别名：

```shell
# 输入 ll 时执行 ls -lah
alias ll='ls -lah'
```

保存后，在当前 Zsh 中重新加载：

```shell
source ~/.zshrc
```

## 安装 Neovim

在 macOS 中使用 Homebrew 安装：

```shell
brew install neovim
nvim --version
```

安装的包名是 `neovim`，启动命令是 `nvim`。版本以本机 `nvim --version` 的输出为准。安装方式参考 [Neovim 官方安装文档](https://neovim.io/doc/install/)。

打开或创建文件：

```shell
nvim ~/.zshrc
```

进入编辑器后按 `i` 开始输入，编辑完成后按 `Esc`，输入 `:wq` 并回车即可保存退出；输入 `:q!` 可以放弃修改并退出。

## 在 Zsh 中设置默认编辑器

将下面内容加入 `~/.zshrc`，放在语法高亮插件的加载语句之前：

```shell
# 让遵循 EDITOR / VISUAL 环境变量的工具使用 Neovim
export EDITOR=nvim
export VISUAL=nvim

# 输入 v 快速打开 Neovim
alias v='nvim'
```

保存后在终端执行：

```shell
source ~/.zshrc

# 检查默认编辑器
echo "$EDITOR"
echo "$VISUAL"

# 使用别名打开 Zsh 配置
v ~/.zshrc
```

这部分是 Zsh 中与 Neovim 相关的环境变量和别名。Neovim 自身的选项、快捷键和插件配置使用单独的配置文件：macOS 默认是 `~/.config/nvim/init.lua`；若设置了 `XDG_CONFIG_HOME`，则为 `$XDG_CONFIG_HOME/nvim/init.lua`。路径说明见 [Neovim 启动与配置文档](https://neovim.io/doc/user/starting/)。

## 常用插件

| 功能 | 插件 | 解决什么问题 | 项目地址 |
| --- | --- | --- | --- |
| 自动建议 | zsh-autosuggestions | 根据历史命令，自动提供灰色的输入建议 | [GitHub](https://github.com/zsh-users/zsh-autosuggestions) |
| 语法高亮 | zsh-syntax-highlighting | 通过不同颜色区分有效命令、无效命令和参数 | [GitHub](https://github.com/zsh-users/zsh-syntax-highlighting) |
| 补全增强 | zsh-completions | 增加第三方命令的补全定义 | [GitHub](https://github.com/zsh-users/zsh-completions) |

自动建议用于提示可能要输入的命令；语法高亮帮助识别已经输入的内容；补全增强则为按 Tab 补全提供更多命令定义。

## 安装与启用插件

下面使用 Homebrew 安装，并直接在 Zsh 中加载插件。

### 安装自动建议

在终端执行：

```shell
brew install zsh-autosuggestions
```

安装后还需要在 `.zshrc` 中加载插件。配置见下方完整示例。启用后，输入曾经执行过的命令前缀，会出现灰色建议；使用默认 Emacs 键位时，按右方向键可以接受建议。

安装说明：[zsh-autosuggestions](https://github.com/zsh-users/zsh-autosuggestions/blob/master/INSTALL.md)。

### 安装语法高亮

在终端执行：

```shell
brew install zsh-syntax-highlighting
```

加载后，输入命令时会出现语法着色。需要将它放在 `.zshrc` 的末尾，在补全初始化及其他插件、快捷键配置之后加载。

安装说明：[zsh-syntax-highlighting](https://github.com/zsh-users/zsh-syntax-highlighting/blob/master/INSTALL.md)。

### 安装补全增强并完成配置

在终端执行：

```shell
brew install zsh-completions
```

这个插件提供补全定义，需要先将目录加入 `fpath`，再运行 `compinit` 初始化补全。它与前两个插件的加载方式不同。

打开 `~/.zshrc`，将下面的配置加入文件。若已有 `compinit` 或相同插件加载语句，请合并已有配置，避免重复加载。

```shell
# 自动获取 Homebrew 路径，兼容 Apple Silicon 与 Intel Mac
ZSH_BREW_PREFIX="$(brew --prefix)"

# 补全目录必须在 compinit 之前加入
fpath=("$ZSH_BREW_PREFIX/share/zsh-completions" $fpath)
autoload -Uz compinit
compinit

# 自动建议
source "$ZSH_BREW_PREFIX/share/zsh-autosuggestions/zsh-autosuggestions.zsh"

# 其他插件、快捷键等配置放在语法高亮之前

# 语法高亮：放在 .zshrc 末尾加载
source "$ZSH_BREW_PREFIX/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh"
```

保存后新开一个终端窗口，让配置在新的 Zsh 会话中生效。若使用了 `ZDOTDIR`，请编辑该目录下的 `.zshrc`。

安装说明：[zsh-completions](https://github.com/zsh-users/zsh-completions)。

### 验证效果

- 自动建议：先执行一次 `echo hello`，再输入 `echo h`，观察是否出现剩余内容的灰色建议。
- 语法高亮：分别输入 `echo` 和一个不存在的命令名称，观察颜色变化。
- 补全增强：输入插件支持且本机已安装的第三方命令，再按 Tab，检查参数补全是否出现。

## 官方文档

- [Zsh 官网](https://www.zsh.org/)
- [Zsh 官方手册](https://zsh.sourceforge.io/Doc/Release/)
