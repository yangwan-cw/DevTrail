---
title: Desert
---

# Desert

这套终端环境选择 **Desert** 作为 Ghostty 的颜色主题。主题以个人阅读舒适度为准，本文保留 Desert，并搭配前面配置好的 Starship 彩色提示符。

字体决定字符和图标的形状，Ghostty 主题决定终端的默认颜色，Starship 则控制提示符的内容、分段及配色。

## 主题预览

![Desert 主题配色预览](https://raw.githubusercontent.com/mbadolato/iTerm2-Color-Schemes/master/screenshots/desert.png)

图片来源：[iTerm2 Color Schemes 主题图库](https://iterm2colorschemes.com/)。这张图用于展示 Desert 的终端配色，并非本文 Ghostty 窗口的实际截图；字体、透明度及 Starship 提示符配置会影响最终观感。

## 查看与启用主题

Ghostty 内置了多种主题，可以通过命令预览：

```shell
ghostty +list-themes
```

如果只需要输出主题名称列表：

```shell
ghostty +list-themes --plain
```

确认列表中包含 `Desert` 后，打开 Ghostty 配置：

```shell
nvim ~/.config/ghostty/config.ghostty
```

将已有的 `theme` 设置为：

```ini
theme = Desert
```

使用内置主题无需额外下载主题文件。这里修改的是配置项，不能直接当作 Shell 命令执行。

## 与当前窗口配置搭配

本文使用以下外观设置：

```ini
theme = Desert
background-opacity = 0.95
background-blur-radius = 20
macos-titlebar-style = transparent
window-padding-x = 10
window-padding-y = 8
```

| 配置 | 用途 |
| --- | --- |
| `theme = Desert` | 选择终端颜色主题 |
| `background-opacity = 0.95` | 设置背景透明度，1 表示不透明 |
| `background-blur-radius = 20` | 设置背景模糊半径，实际效果受平台和透明度影响 |
| `macos-titlebar-style = transparent` | 使用透明风格的 macOS 标题栏 |
| `window-padding-x / y` | 设置内容与窗口边缘的水平 / 垂直留白 |

透明背景会混入桌面背景颜色，所以同一主题在不同桌面上看起来可能略有不同。

## 保存后如何生效

保存后按 **Cmd + Shift + ,** 重新加载配置。部分外观选项可能需要新建窗口或重启应用。

也可以先检查配置是否有效：

```shell
ghostty +validate-config
```

如果配色不符合预期，检查是否还有显式的 `background`、`foreground` 等颜色设置覆盖主题，以及其他配置文件是否覆盖了当前设置。配置路径和加载顺序见 [Ghostty 的安装](./ghostty-install.md)。

## Starship 是否需要一起修改

不需要。当前 [Starship 连续色带](./starship.md#我的连续色带配置) 使用独立的十六进制颜色，可以继续搭配 Desert。

Ghostty 切换主题时，不会自动替换 `starship.toml` 中写死的背景色、文字色和箭头颜色。以后调整提示符配色时，应同时检查连接箭头的前景色和背景色，保证各区块连续衔接。

## Neovim 的主题

Ghostty 的 Desert 主题不会自动设置 Neovim 的语法高亮。Neovim 的主题需要单独选择，不必因为终端使用 Desert 就安装某个特定主题插件。

后续可以在 Neovim 配置中单独确定编辑器配色，再根据实际显示效果调整。

## 相关文档

- [Ghostty 官方配置项参考](https://ghostty.org/docs/config/reference)
- [Ghostty 的安装与配置](./ghostty-install.md)
- [Starship 提示符配置](./starship.md)
- [Nerd Fonts 字体与图标](./nerd-fonts.md)
