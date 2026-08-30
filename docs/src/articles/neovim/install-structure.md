---
title: Neovim-从0到1安装与配置结构
---

# Neovim-从0到1安装与配置结构

这一篇从空配置开始讲，目标不是只知道“我现在有一套配置”，而是知道这套配置为什么放在这里、每个文件怎么创建、每个插件怎么交给 `lazy.nvim` 安装，以及启动以后怎么一步一步验证。本文以你当前真实配置为准，配置目录是 `/Users/wangzhaobin/.config/nvim`，也就是 `~/.config/nvim`。

## 先确认当前配置目录

Neovim 启动时会读取配置目录。你当前使用的是 XDG 风格目录：

```bash
/Users/wangzhaobin/.config/nvim
```

在终端里可以这样进入：

```bash
cd ~/.config/nvim
```

当前真实结构是：

```text
~/.config/nvim/
├── README.md
├── README.nmd
├── init.lua
├── lazy-lock.json
├── test.c
└── lua/
    ├── basic.lua
    ├── keymaps.lua
    └── plugins/
        ├── init.lua
        ├── autopairs.lua
        ├── bufferline.lua
        ├── cmp.lua
        ├── codecompanion.lua
        ├── comment.lua
        ├── dashboard.lua
        ├── indent-blankline.lua
        ├── lsp.lua
        ├── lualine.lua
        ├── mason-lspconfig.lua
        ├── mason.lua
        ├── neo-tree.lua
        ├── neogen.lua
        ├── rustaceanvim.lua
        ├── snacks.lua
        ├── tokyonight.lua
        └── treesitter.lua
```

如果你想从 0 开始搭建，第一步就是创建这个目录和内部结构：

```bash
mkdir -p ~/.config/nvim/lua/plugins
cd ~/.config/nvim
touch init.lua lua/basic.lua lua/keymaps.lua lua/plugins/init.lua
```

## 安装基础软件

在 macOS 上，建议先准备 Homebrew，再安装 Neovim、Git、ripgrep、Node.js 和常用语言工具链。

```bash
brew install neovim git ripgrep node
```

这些依赖分别解决不同问题：`neovim` 是编辑器本体，`git` 用来拉取插件，`ripgrep` 给全文搜索使用，`node` 经常被前端 LSP、部分工具和插件依赖。

如果你要写 C/C++，还需要 `clangd` 或 Xcode Command Line Tools：

```bash
xcode-select --install
brew install llvm
```

如果你要写 Go、Python、Java、Rust，需要分别准备对应语言环境。你当前配置会接入 `gopls`、`pyright`、`jdtls`、`rust-analyzer` 等语言服务，后面 LSP 文章会单独展开。

安装后先检查：

```bash
nvim --version
git --version
rg --version
node --version
```

## init.lua 是总入口

`~/.config/nvim/init.lua` 是 Neovim 的入口文件。可以把它理解成“总开关”：先配置全局诊断显示，再引导 `lazy.nvim`，最后加载基础配置、快捷键和插件入口。

当前 `init.lua` 的核心内容是：

```lua
vim.diagnostic.config({
  underline = true,
  update_in_insert = true,
  severity_sort = true,
  signs = {
    text = {
      [vim.diagnostic.severity.ERROR] = "E",
      [vim.diagnostic.severity.WARN]  = "W",
      [vim.diagnostic.severity.INFO]  = "I",
      [vim.diagnostic.severity.HINT]  = "H",
    },
  },
  virtual_text = {
    spacing = 2,
    source = "if_many",
    prefix = "●",
  },
  float = {
    border = "rounded",
    max_width = 80,
    source = true,
  },
})

local lazypath = vim.fn.stdpath("data") .. "/lazy/lazy.nvim"
if not vim.loop.fs_stat(lazypath) then
  vim.fn.system({
    "git",
    "clone",
    "--filter=blob:none",
    "https://github.com/folke/lazy.nvim.git",
    "--branch=stable",
    lazypath,
  })
end
vim.opt.rtp:prepend(lazypath)

require("basic")
require("keymaps")
require("plugins.init")
```

这里最重要的是最后三行。`require("basic")` 会加载 `lua/basic.lua`，`require("keymaps")` 会加载 `lua/keymaps.lua`，`require("plugins.init")` 会加载 `lua/plugins/init.lua`。Lua 模块名和文件路径的关系是：`require("plugins.neo-tree")` 对应 `lua/plugins/neo-tree.lua`。

`lazy.nvim` 不需要你提前手动下载。第一次启动 Neovim 时，`init.lua` 会检查本地是否存在 `lazy.nvim`，如果不存在就自动用 `git clone` 拉下来。常见安装位置是：

```bash
~/.local/share/nvim/lazy/lazy.nvim
```

## basic.lua 写基础编辑行为

`~/.config/nvim/lua/basic.lua` 只放编辑器基础行为，不放插件配置。

```lua
local opt = vim.opt

opt.number = true
opt.relativenumber = true
opt.hidden = true
opt.tabstop = 4
opt.shiftwidth = 4
opt.expandtab = true
opt.smartindent = true
opt.wrap = false
opt.termguicolors = true
opt.cursorline = true
opt.signcolumn = "yes"
opt.clipboard = "unnamedplus"
opt.splitright = true
opt.splitbelow = true
```

这些设置的含义是：显示行号和相对行号，允许未保存 buffer 被隐藏，Tab 宽度为 4，缩进宽度为 4，Tab 转空格，开启智能缩进，不自动折行，开启真彩色，高亮当前行，始终显示符号列，尽量接入系统剪贴板，分屏默认往右和往下打开。

## keymaps.lua 写全局快捷键

`~/.config/nvim/lua/keymaps.lua` 只放通用快捷键，和具体插件强绑定的快捷键可以放到对应插件文件里。

```lua
vim.g.mapleader = " "
vim.g.maplocalleader = " "

local map = vim.keymap.set
local opts = { noremap = true, silent = true }

local function show_line_diagnostic()
  local line = vim.api.nvim_win_get_cursor(0)[1] - 1
  local diagnostics = vim.diagnostic.get(0, { lnum = line })

  if #diagnostics == 0 then
    vim.notify("当前行没有诊断", vim.log.levels.INFO)
    return
  end

  vim.diagnostic.open_float(nil, {
    scope = "cursor",
    focus = false,
    border = "rounded",
  })
end

map("n", "<leader>w", ":w<CR>", opts)
map("n", "<leader>q", ":q<CR>", opts)
map("n", "<leader>Q", ":qa!<CR>", opts)
map("n", "<C-h>", "<C-w>h", opts)
map("n", "<C-j>", "<C-w>j", opts)
map("n", "<C-k>", "<C-w>k", opts)
map("n", "<C-l>", "<C-w>l", opts)
map("n", "<A-Left>", ":vertical resize -2<CR>", opts)
map("n", "<A-Right>", ":vertical resize +2<CR>", opts)
map("n", "<A-Up>", ":resize +2<CR>", opts)
map("n", "<A-Down>", ":resize -2<CR>", opts)
map("n", "<leader>h", ":nohlsearch<CR>", opts)
map("n", "<leader>.", show_line_diagnostic, opts)
```

这里 `<leader>` 是空格，所以 `<leader>w` 实际按法是 `Space w`。当前查看错误详情是 `Space .`，文件树切换才是 `Space e`，不要把这两个混在一起。

## plugins/init.lua 注册插件

`~/.config/nvim/lua/plugins/init.lua` 是插件总入口。插件真正怎么安装，不是通过手动 clone 每个仓库，而是把插件仓库名写进 lazy 配置，启动 Neovim 后由 `lazy.nvim` 自动安装。

当前插件入口是：

```lua
require("lazy").setup({
  require("plugins.tokyonight"),
  require("plugins.neo-tree"),
  require("plugins.lualine"),
  require("plugins.bufferline"),
  require("plugins.snacks"),
  require("plugins.treesitter"),
  require("plugins.mason"),
  require("plugins.dashboard"),
  require("plugins.mason-lspconfig"),
  require("plugins.lsp"),
  require("plugins.cmp"),
  require("plugins.indent-blankline"),
  require("plugins.autopairs"),
  require("plugins.comment"),
  require("plugins.neogen"),
  require("plugins.rustaceanvim"),
  require("plugins.codecompanion"),
})
```

每一行 `require("plugins.xxx")` 都对应一个 `lua/plugins/xxx.lua` 文件。如果某个插件文件写好了，但这里没有注册，它就不会被 `lazy.nvim` 管理，也不会生效。

## 安装主题 tokyonight

创建 `~/.config/nvim/lua/plugins/tokyonight.lua`：

```lua
return {
  "folke/tokyonight.nvim",
  lazy = false,
  priority = 1000,
  config = function()
    require("tokyonight").setup({
      transparent = true,
      styles = {
        sidebars = "transparent",
        floats = "transparent",
      },
    })
    vim.cmd("colorscheme tokyonight")
  end,
}
```

`"folke/tokyonight.nvim"` 是插件仓库名，`lazy = false` 表示启动时加载，`priority = 1000` 表示优先加载主题，`vim.cmd("colorscheme tokyonight")` 才是真正启用主题。

## 安装文件树 neo-tree

创建 `~/.config/nvim/lua/plugins/neo-tree.lua`：

```lua
return {
  "nvim-neo-tree/neo-tree.nvim",
  branch = "v3.x",
  dependencies = {
    "nvim-lua/plenary.nvim",
    "nvim-tree/nvim-web-devicons",
    "MunifTanjim/nui.nvim",
  },
  lazy = false,
  keys = {
    {
      "<leader>e",
      "<cmd>Neotree toggle filesystem reveal=true<CR>",
      desc = "切换文件树（neo-tree）",
    },
  },
  config = function()
    require("neo-tree").setup({
      close_if_last_window = true,
      popup_border_style = "rounded",
      enable_git_status = true,
      enable_diagnostics = true,
      filesystem = {
        bind_to_cwd = true,
        follow_current_file = {
          enabled = true,
        },
        filtered_items = {
          visible = true,
          hide_dotfiles = false,
          hide_gitignored = false,
        },
        use_libuv_file_watcher = true,
      },
      window = {
        width = 30,
        mappings = {
          ["<space>"] = "none",
        },
      },
    })

    vim.api.nvim_create_autocmd("VimEnter", {
      callback = function()
        vim.schedule(function()
          vim.cmd("Neotree show filesystem reveal left")
        end)
      end,
    })
  end,
}
```

`dependencies` 是依赖插件，`lazy.nvim` 会一起安装。`<leader>e` 用来切换文件树，`VimEnter` 自动命令会在启动后显示左侧文件树。

## 安装状态栏 lualine

创建 `~/.config/nvim/lua/plugins/lualine.lua`：

```lua
return {
  "nvim-lualine/lualine.nvim",
  dependencies = { "nvim-tree/nvim-web-devicons" },
  config = function()
    require("lualine").setup({
      options = {
        icons_enabled = true,
        theme = "auto",
        component_separators = { left = "│", right = "│" },
        section_separators = { left = "", right = "" },
      },
      sections = {
        lualine_a = { "mode" },
        lualine_b = { "branch", "diff", "diagnostics" },
        lualine_c = { "filename" },
        lualine_x = { "encoding", "fileformat", "filetype" },
        lualine_y = { "progress" },
        lualine_z = { "location" },
      },
    })
  end,
}
```

它会在底部显示模式、Git 分支、diff、诊断、文件名、编码、文件类型、进度和光标位置。

## 安装顶部标签 bufferline

创建 `~/.config/nvim/lua/plugins/bufferline.lua`：

```lua
return {
  "akinsho/bufferline.nvim",
  version = "*",
  dependencies = { "nvim-tree/nvim-web-devicons" },
  config = function()
    require("bufferline").setup({
      options = {
        mode = "buffers",
        separator_style = "thin",
        always_show_bufferline = true,
        show_buffer_close_icons = true,
        show_close_icon = false,
        color_icons = true,
        diagnostics = "nvim_lsp",
      },
    })

    local map = vim.keymap.set
    local opts = { noremap = true, silent = true }
    map("n", "<Tab>", "<cmd>BufferLineCycleNext<CR>", opts)
    map("n", "<S-Tab>", "<cmd>BufferLineCyclePrev<CR>", opts)
    map("n", "<leader>bd", "<cmd>BufferLinePickClose<CR>", opts)
    map("n", "<leader>bo", "<cmd>BufferLineCloseOthers<CR>", opts)
    map("n", "<leader>br", "<cmd>BufferLineCloseRight<CR>", opts)
    map("n", "<leader>bl", "<cmd>BufferLineCloseLeft<CR>", opts)
  end,
}
```

bufferline 展示的是 buffer，不是传统 Vim tab。可以简单理解成“打开过的文件标签”。

## 安装搜索 snacks.nvim

创建 `~/.config/nvim/lua/plugins/snacks.lua`：

```lua
return {
  {
    "folke/snacks.nvim",
    keys = {
      { "<leader>ff", function() Snacks.picker.files({ cwd = vim.fn.getcwd(), hidden = true, ignored = true }) end, desc = "搜索文件" },
      { "<leader>fg", function() Snacks.picker.grep({ cwd = vim.fn.getcwd(), hidden = true, ignored = true }) end, desc = "搜索内容" },
      { "<leader>fs", function() Snacks.picker.lines() end, desc = "搜索当前文件内容" },
      { "<leader>fb", function() Snacks.picker.buffers() end, desc = "搜索缓冲区" },
      { "<leader>gf", function() Snacks.picker.git_files({ cwd = vim.fn.getcwd() }) end, desc = "Git 文件" },
      { "<leader>fr", function() Snacks.picker.recent() end, desc = "最近文件" },
      { "<leader>fh", function() Snacks.picker.help() end, desc = "帮助文档" },
    },
    opts = {
      picker = {
        enabled = true,
        grep = {
          cmd = "/opt/homebrew/bin/rg",
        },
      },
      input = { enabled = true },
      notifier = { enabled = true },
    },
  },
}
```

当前不是 `telescope`，而是 `snacks.nvim`。全文搜索依赖 `/opt/homebrew/bin/rg`，所以 `ripgrep` 没装好时，`Space f g` 会出问题。

## 安装 Treesitter

创建 `~/.config/nvim/lua/plugins/treesitter.lua`：

```lua
return {
  "nvim-treesitter/nvim-treesitter",
  branch = "master",
  build = ":TSUpdate",
  event = { "BufReadPost", "BufNewFile" },
  config = function()
    require("nvim-treesitter").setup({
      ensure_installed = { "c", "go", "java", "lua", "python", "rust", "typescript", "javascript" },
      sync_install = false,
      auto_install = false,
      highlight = {
        enable = true,
      },
      indent = {
        enable = true,
      },
    })
  end,
}
```

Treesitter 负责更好的语法高亮和缩进分析。首次安装 parser 可能需要编译器，所以 macOS 上最好提前装好 Xcode Command Line Tools。

## 安装 Mason 与 LSP

创建 `~/.config/nvim/lua/plugins/mason.lua`：

```lua
return {
  {
    "williamboman/mason.nvim",
    build = ":MasonUpdate",
    config = function()
      require("mason").setup()
    end,
  },
}
```

创建 `~/.config/nvim/lua/plugins/mason-lspconfig.lua`：

```lua
return {
  {
    "williamboman/mason-lspconfig.nvim",
    dependencies = {
      "williamboman/mason.nvim",
      "neovim/nvim-lspconfig",
    },
    config = function()
      require("mason-lspconfig").setup({
        ensure_installed = {
          "lua_ls",
          "pyright",
          "ts_ls",
          "clangd",
          "gopls",
          "jdtls",
        },
        automatic_enable = {
          exclude = { "rust_analyzer" },
        },
      })
    end,
  },
}
```

创建 `~/.config/nvim/lua/plugins/lsp.lua`。这里负责真正启用语言服务器，并设置跳转定义、引用、重命名、格式化和诊断跳转等快捷键。

```lua
return {
  {
    "neovim/nvim-lspconfig",
    dependencies = {
      "williamboman/mason.nvim",
      "williamboman/mason-lspconfig.nvim",
      "saghen/blink.cmp",
    },
    config = function()
      local capabilities = vim.lsp.protocol.make_client_capabilities()
      local ok, blink = pcall(require, "blink.cmp")
      if ok then
        capabilities = blink.get_lsp_capabilities(capabilities)
      end

      vim.api.nvim_create_autocmd("LspAttach", {
        callback = function(args)
          local buf = args.buf
          local map = function(mode, lhs, rhs, desc)
            vim.keymap.set(mode, lhs, rhs, { buffer = buf, silent = true, noremap = true, desc = desc })
          end
          map("n", "gd", vim.lsp.buf.definition, "LSP: Go to definition")
          map("n", "gD", vim.lsp.buf.declaration, "LSP: Go to declaration")
          map("n", "gr", vim.lsp.buf.references, "LSP: References")
          map("n", "gi", vim.lsp.buf.implementation, "LSP: Implementation")
          map("n", "K", vim.lsp.buf.hover, "LSP: Hover doc")
          map("n", "<leader>rn", vim.lsp.buf.rename, "LSP: Rename")
          map("n", "<leader>ca", vim.lsp.buf.code_action, "LSP: Code action")
          map("n", "<leader>f", function()
            vim.lsp.buf.format({ async = true })
          end, "LSP: Format")
          map("n", "<leader>k", vim.diagnostic.goto_prev, "LSP: Prev diagnostic")
          map("n", "<leader>j", vim.diagnostic.goto_next, "LSP: Next diagnostic")
        end,
      })

      vim.lsp.config("*", {
        capabilities = capabilities,
      })

      vim.lsp.config("clangd", {
        cmd = { "clangd", "--offset-encoding=utf-8" },
      })

      vim.lsp.config("lua_ls", {
        settings = {
          Lua = {
            diagnostics = { globals = { "vim" } },
          },
        },
      })

      vim.lsp.config("jdtls", {
        cmd = { "/opt/homebrew/bin/jdtls" },
        cmd_env = {
          JAVA_HOME = "/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home",
          PATH = vim.env.PATH,
        },
      })

      vim.lsp.enable({ "clangd", "gopls", "jdtls", "lua_ls", "pyright", "ts_ls" })
    end,
  },
}
```

这里要注意两点：Rust 的 `rust_analyzer` 被排除了，因为后面用 `rustaceanvim` 单独管理；Java 的 `jdtls` 使用 `/opt/homebrew/bin/jdtls`，并且单独指定 Java 21 作为 LSP 运行环境。

## 安装补全 blink.cmp

创建 `~/.config/nvim/lua/plugins/cmp.lua`：

```lua
return {
  {
    "saghen/blink.cmp",
    lazy = false,
    version = "1.*",
    dependencies = {
      "L3MON4D3/LuaSnip",
    },
    opts = {
      snippets = {
        preset = "luasnip",
      },
      keymap = {
        preset = "enter",
        ["<C-j>"] = { "show", "show_documentation", "hide_documentation" },
        ["<C-e>"] = { "hide", "fallback" },
        ["<CR>"] = { "accept", "fallback" },
        ["<Tab>"] = { "select_next", "snippet_forward", "fallback" },
        ["<S-Tab>"] = { "select_prev", "snippet_backward", "fallback" },
        ["<C-b>"] = { "scroll_documentation_up", "fallback" },
        ["<C-f>"] = { "scroll_documentation_down", "fallback" },
      },
      sources = {
        default = { "lsp", "path", "snippets", "buffer", "codecompanion" },
      },
      signature = {
        enabled = true,
      },
    },
  },
}
```

当前不是 `nvim-cmp`，而是 `blink.cmp`。它负责补全菜单、函数签名提示、文档窗口和 snippet 跳转。

## 安装常用编辑增强

缩进线文件 `~/.config/nvim/lua/plugins/indent-blankline.lua`：

```lua
return {
  {
    "lukas-reineke/indent-blankline.nvim",
    main = "ibl",
    event = { "BufReadPost", "BufNewFile" },
    config = function()
      require("ibl").setup({
        indent = {
          char = "│",
          tab_char = "│",
        },
        scope = {
          enabled = true,
          show_start = true,
          show_end = false,
        },
        exclude = {
          filetypes = { "help", "dashboard", "lazy", "mason", "neo-tree" },
        },
      })
    end,
  },
}
```

自动括号文件 `~/.config/nvim/lua/plugins/autopairs.lua`：

```lua
return {
  {
    "windwp/nvim-autopairs",
    event = "InsertEnter",
    config = function()
      require("nvim-autopairs").setup({})
    end,
  },
}
```

普通注释文件 `~/.config/nvim/lua/plugins/comment.lua`：

```lua
return {
  {
    "numToStr/Comment.nvim",
    event = { "BufReadPost", "BufNewFile" },
    config = function()
      require("Comment").setup({
        toggler = {
          line = "<leader>/",
          block = "<leader>?",
        },
        opleader = {
          line = "<leader>/",
          block = "<leader>?",
        },
      })
    end,
  },
}
```

文档注释文件 `~/.config/nvim/lua/plugins/neogen.lua`：

```lua
return {
  {
    "danymat/neogen",
    dependencies = {
      "nvim-treesitter/nvim-treesitter",
    },
    keys = {
      {
        "<leader>cg",
        function()
          require("neogen").generate()
        end,
        desc = "生成注释",
      },
    },
    config = function()
      require("neogen").setup({})
    end,
  },
}
```

## 安装 Rust 增强

创建 `~/.config/nvim/lua/plugins/rustaceanvim.lua`：

```lua
return {
  {
    "mrcjkb/rustaceanvim",
    version = "^6",
    lazy = false,
    init = function()
      vim.g.rustaceanvim = {
        server = {
          default_settings = {
            ["rust-analyzer"] = {
              cargo = {
                allFeatures = true,
              },
              check = {
                command = "clippy",
              },
              procMacro = {
                enable = true,
              },
            },
          },
        },
      }
    end,
  },
}
```

它让 Rust 文件拥有更好的 hover actions、code action、runnables、testables 和宏展开能力。Rust 语言服务器不要再让 `mason-lspconfig` 自动启用，否则可能出现一个 Rust buffer 启两个 LSP 的情况。

## 安装 AI 助手 CodeCompanion

创建 `~/.config/nvim/lua/plugins/codecompanion.lua`：

```lua
return {
  {
    "olimorris/codecompanion.nvim",
    event = "VeryLazy",
    dependencies = {
      "nvim-lua/plenary.nvim",
      "nvim-treesitter/nvim-treesitter",
    },
    keys = {
      { "<leader>at", "<cmd>CodeCompanionChat Toggle<CR>", desc = "CodeCompanion: 切换对话" },
      { "<leader>af", "<cmd>CodeCompanionActions<CR>", desc = "CodeCompanion: 动作面板" },
      { "<leader>an", "<cmd>CodeCompanionChat<CR>", desc = "CodeCompanion: 新建对话" },
      { "<leader>aa", "<cmd>CodeCompanion<CR>", desc = "CodeCompanion: 询问代码" },
      { "<leader>ap", "<cmd>CodeCompanionCmd /buffer<CR>", desc = "CodeCompanion: 基于当前 buffer 提问" },
    },
  },
}
```

你当前配置里 CodeCompanion 使用 `deepseek` adapter，并从 macOS Keychain 读取 `codecompanion-deepseek-api-key`。这块属于 AI 功能，基础编辑不依赖它；如果 Keychain 里没有 key，只会影响 AI 对话，不影响文件树、搜索、LSP 和补全。

## 第一次启动和安装插件

文件都写好以后，直接启动：

```bash
nvim
```

第一次启动时会发生几件事：`init.lua` 自动安装 `lazy.nvim`，`lazy.nvim` 根据 `lua/plugins/init.lua` 里的插件列表下载插件，部分插件会执行 build，比如 Treesitter 的 `:TSUpdate`、Mason 的 `:MasonUpdate`。

进入 Neovim 后可以执行：

```vim
:Lazy
```

这里能看到插件安装状态。想同步插件可以执行：

```vim
:Lazy sync
```

想检查 LSP 工具可以执行：

```vim
:Mason
```

想看整体健康状态可以执行：

```vim
:checkhealth
```

## 最小验证顺序

先验证 Neovim 入口是否正常：执行 `nvim`，没有 Lua 报错就说明 `init.lua`、`basic.lua`、`keymaps.lua` 和插件入口至少能被加载。

再验证插件管理：执行 `:Lazy`，能看到插件列表说明 `lazy.nvim` 正常。

再验证文件树：启动后左侧应该自动出现文件树，或者按 `Space e` 切换。

再验证搜索：按 `Space f f` 搜文件，按 `Space f g` 搜项目内容。如果内容搜索失败，优先检查 `/opt/homebrew/bin/rg`。

再验证 LSP：打开一个 Lua、Go、Java、Python、TypeScript、C/C++ 文件，执行 `:LspInfo`，看是否有对应 server attach。

最后验证诊断和补全：故意写一个错误，按 `Space .` 看当前行诊断，输入代码前缀看 `blink.cmp` 是否弹出补全。

## 新增插件的固定流程

以后新增插件可以固定按这个流程来：先在 `lua/plugins/` 下创建一个插件文件，例如 `xxx.lua`；再在这个文件里返回 lazy.nvim 插件规格；然后到 `lua/plugins/init.lua` 增加 `require("plugins.xxx")`；最后重启 Neovim 或执行 `:Lazy sync`。

例如新增一个插件的最小模板：

```lua
return {
  {
    "author/plugin.nvim",
    event = { "BufReadPost", "BufNewFile" },
    config = function()
      require("plugin").setup({})
    end,
  },
}
```

只要理解了这个流程，Neovim 配置就不再是一堆神秘 Lua 文件，而是一个非常清晰的加载链路：`init.lua` 负责启动，`basic.lua` 负责基础行为，`keymaps.lua` 负责全局快捷键，`plugins/init.lua` 负责注册插件，每个 `plugins/*.lua` 负责一个具体功能。
