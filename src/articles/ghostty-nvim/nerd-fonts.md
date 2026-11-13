---
title: Nerd Fonts
---

# Nerd Fonts

Nerd Fonts 将常用开发图标加入字体，例如 Git 分支、文件类型、操作系统、电池及 Powerline 分隔符。它是一组经过图标补全的字体和相关工具，并不是单独的一款字体。

在这套环境中，Ghostty 负责用字体绘制字符，Starship 和 Neovim 插件负责输出图标字符。字体提供图标字形，颜色和布局则由各自的配置决定。

## 安装字体

### 从官网下载

1. 打开 [Nerd Fonts 下载页面](https://www.nerdfonts.com/font-downloads)。
2. 选择字体并下载，例如 JetBrainsMono Nerd Font。
3. 解压后，双击需要的 `.ttf` 或 `.otf` 文件，通过 macOS「字体册」安装。
4. 在 Ghostty 中设置对应字体名称。

### 使用 Homebrew 安装

下面以 JetBrains Mono Nerd Font 为例：

```shell
brew install --cask font-jetbrains-mono-nerd-font
```

包名与字体内部名称可能不同，安装后通过下面的命令确认 Ghostty 能识别的名称：

```shell
ghostty +list-fonts
```

安装方式参考 [Nerd Fonts 官方下载说明](https://www.nerdfonts.com/font-downloads)。

## 在 Ghostty 中启用

打开配置文件：

```shell
nvim ~/.config/ghostty/config.ghostty
```

例如使用刚安装的字体，名称以 `ghostty +list-fonts` 为准：

```ini
font-family = "JetBrainsMono Nerd Font"
font-size = 14
```

本文当前实际使用的是另一款带图标和中文支持的字体：

```ini
font-family = "Maple Mono NF CN"
font-size = 14
```

两种字体任选其一。不要将 Homebrew 包名直接当成 `font-family` 的值，也不要为了更换字体覆盖整个 Ghostty 配置文件。

保存后按 **Cmd + Shift + ,** 重载配置；若字体未更新，新建窗口或重启 Ghostty 后再检查。

## 如何确认图标正常

在终端执行：

```shell
printf 'Apple:   Git:   Battery: 󰁹  Powerline: \n'
```

也可以查看已配置的 Starship 提示符：如果系统、分支、电池图标和分隔箭头正常显示，说明这套字体能够满足当前提示符需求。

需要查询图标字符时，可以使用 [Nerd Fonts 图标速查表](https://www.nerdfonts.com/cheat-sheet)。

## 常见问题

| 现象 | 排查方向 |
| --- | --- |
| 图标显示为方框或缺失 | 检查字体是否安装、名称是否正确，以及该字体是否包含对应图标 |
| 图标正常，但色块是方形或接缝露底 | 检查 Starship 的分隔符和背景色配置，不能只归因于字体 |
| 中文与英文风格不同 | 检查中文字体覆盖范围；缺失的字符可能由其他字体回退显示 |
| Neovim 中没有文件图标 | 检查相关图标插件是否启用；仅安装字体不会自动增加编辑器图标 |

终端中的 Neovim 使用所在终端的字体；通常在 Ghostty 中选好字体即可。图形版 Neovim 客户端可能需要另外配置字体。

## 相关内容

- [Ghostty 的安装与配置](./ghostty-install.md)
- [Starship 提示符配置](./starship.md)
- [Nerd Fonts 官网](https://www.nerdfonts.com/)
- [Nerd Fonts GitHub](https://github.com/ryanoasis/nerd-fonts)
