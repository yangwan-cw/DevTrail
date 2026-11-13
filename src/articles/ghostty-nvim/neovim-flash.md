---
title: flash.nvim 快速跳转
---

# flash.nvim 快速跳转

flash.nvim 通过搜索匹配和字母标签，让光标快速到达屏幕中的目标位置。它解决的是“已经看到位置，如何快速过去”，与 Snacks Picker 的项目文件和文本搜索互补。

## 安装与配置

创建 `~/.config/nvim/lua/plugins/flash.lua`，沿用 lazy.nvim 的插件目录导入：

```lua
return {
  {
    "folke/flash.nvim",
    url = "git@github-personal:folke/flash.nvim.git",
    event = "VeryLazy",
    opts = {
      modes = {
        search = { enabled = false },
        char = { enabled = false },
      },
    },
    keys = {
      {
        "s",
        mode = { "n", "x", "o" },
        function() require("flash").jump() end,
        desc = "Flash 快速跳转",
      },
      {
        "<leader>js",
        mode = { "n", "x", "o" },
        function() require("flash").treesitter() end,
        desc = "Flash 语法结构选择",
      },
    },
  },
}
```

保存后重新启动 Neovim，在 `:Lazy` 中检查插件状态，需要时执行 `:Lazy install`。`url` 使用本机已验证的个人 SSH 别名；其他机器可以删除这一字段，使用默认 HTTPS 地址。

Flash 的基础跳转不要求安装 Tree-sitter 解析器。语法结构选择则需要对应语言的解析器支持，不能仅安装 Flash 就认为所有语言结构选择均已就绪。

## 快捷键与原有行为

| 按键 | 本章配置 |
| --- | --- |
| `s` | 启动 Flash 搜索标签跳转，支持普通、可视和操作符等待模式 |
| 空格、j、s | 按语法结构选择，支持普通、可视和操作符等待模式 |
| `/`、`?` | 保留原来的搜索，不自动启用 Flash 标签 |
| `f`、`t`、`F`、`T` | 保留原生字符移动，不启用 Flash 增强模式 |
| `S` | 保留原有行为，本章没有绑定官方示例中的大写 S |

`s` 会覆盖普通模式原有的“删除光标处字符并进入插入模式”，可使用 `cl` 完成相似操作。可视模式的 s 也被覆盖，需要修改选区时使用 `c`。若希望保留 s，可把插件规格中的 s 改为自己喜欢且未冲突的按键，例如 `<leader>jj`。

关闭 char 模式是为了先熟悉基本跳转，再决定是否扩展字符移动。Remote Flash 等高级映射暂未启用。

## 如何跳到目标

在普通模式按 `s`，输入目标中容易识别的字符或短词。Flash 会为匹配位置显示字母标签，按目标旁的标签即可跳转。

例如屏幕上有多个 `require`：先按 s，再输入 `req`，观察标签，按想去的位置对应的字母。标签随匹配情况变化，不是固定记忆某个位置永远对应某个键。

可以继续输入字符缩小匹配范围，或者使用界面显示的标签确认位置。按 Esc 取消。默认跳转会记录跳转位置，之后可以尝试用 Ctrl + O 返回之前的跳转位置。

本配置没有开启自动单匹配跳转；搜索时的匹配与大小写行为也应结合当前 ignorecase / smartcase 设置理解。

## 选择与操作符配合

先按 `v` 进入可视模式，再按 s 跳转，可以扩展选区。`d`、`y`、`c` 等操作符等待模式中也能使用 s，但它们可能实际删除、复制或修改跨越的文本。

刚开始先在临时文件中练习普通跳转，再练习带操作符的组合。不要将一次跨行操作误认为仅移动光标。

## 语法结构选择

空格 j s 调用 `require("flash").treesitter()`，根据光标所在位置的语法节点显示标签，用来选择表达式、语句或函数等结构。

它依赖当前文件存在可用 Tree-sitter 解析器。本阶段尚未完成各语言解析器配置，出现无结构可选时，先检查解析器，而不是反复重装 Flash。不同语言的节点和范围由解析器决定。

## 与其他插件的分工

- Neo-tree：查看项目目录结构。
- Oil：编辑文件名和目录条目。
- Snacks Picker：跨文件搜索与选择。
- Flash：当前可见文本中的快速定位与结构选择。

在目录编辑器等特殊缓冲区中，局部映射可能覆盖全局 s。需要检查实际键位时，在对应窗口执行 `:verbose nmap s`，不要只在普通代码窗口检查。

## 验证与排错

```vim
:Lazy
:messages
:verbose nmap s
:verbose xmap s
:lua print(type(require("flash").jump))
```

打开有多行文字的文件，在普通模式按 s，输入屏幕中存在的单词，确认匹配标签出现，再按标签跳转。无界面加载检查只能验证模块与映射，不代替这一步实际交互体验。

| 现象 | 排查方向 |
| --- | --- |
| 按 s 还是替换字符 | 插件是否加载、键位是否被其他映射覆盖 |
| 没有匹配标签 | 输入内容是否在可搜索窗口中、匹配是否过多或目标窗口被排除 |
| 空格 j s 没有结构 | 当前文件类型与 Tree-sitter 解析器是否可用 |
| 标签颜色不清楚 | 检查主题中的 FlashLabel、FlashMatch、FlashCurrent 高亮组 |
| 下载失败 | 检查网络与个人 SSH 别名，不修改公司密钥 |

配置文件和更新后的 `lazy-lock.json` 可一起纳入 Easy-Nvim 仓库；本次未自动提交或推送。

## 官方文档

- [flash.nvim 安装、配置与示例](https://github.com/folke/flash.nvim)
- [Snacks Picker](./neovim-snacks-picker.md)
