---
title: Windows 共享存储挂载
icon: hard-drive
---

# Windows 共享存储挂载

## 适用场景与前置条件

Windows 节点通过 SMB 协议挂载共享存储，用于访问用户文件、模型文件、计算输入输出等。典型场景包括可视化节点挂载用户工作区，以及 webapp 商软访问共享目录。

| 前置项 | 说明 |
| --- | --- |
| 权限 | 以管理员身份运行 PowerShell；全局映射操作（New / Remove-SmbGlobalMapping）需要管理员权限 |
| 信息 | 存储共享路径（形如 `\\服务器IP\共享目录`）、可写账户名与密码 |
| 盘符 | 按环境约定选择，例如 `H:`（可视化工作区）、`Z:`；避免与本地磁盘或已有映射冲突 |

## 挂载命令

### 全局映射

适用于多个用户或服务需要共用映射的场景。在管理员 PowerShell 中执行：

```powershell
New-SmbGlobalMapping -Persistent $true -RemotePath '\\192.168.1.100\storage' -Credential (Get-Credential) -LocalPath 'H:'
```

回车后通过交互窗口输入共享账户名与密码。访问共享时使用提供的凭据，读写权限由共享服务器的共享权限和文件系统权限共同决定。

`-Persistent $true` 表示重启后重建映射；恢复连接仍依赖网络、共享服务与凭据可用。全局映射默认可供多个用户使用，应根据环境需要限制其访问范围。

示例为 `H:`，可按环境换成其他盘符；`\\192.168.1.100\storage` 需替换为实际共享路径。

## 验证命令

### 查看挂载状态

```powershell
Get-SmbGlobalMapping
Get-SmbMapping
net use
```

全局映射以 `Get-SmbGlobalMapping` 的输出为主要依据，正常应看到类似结果：

<pre class="devtrail-example-output" v-pre><samp>LocalPath H: / RemotePath \\192.168.1.100\storage / Status OK</samp></pre>

`Get-SmbMapping` 与 `net use` 辅助查看普通映射，列表为空不代表不存在全局映射。

### 查看磁盘状态

```powershell
Get-PSDrive -PSProvider FileSystem
Get-CimInstance Win32_LogicalDisk |
    Select-Object DeviceID, Size, FreeSpace
```

旧系统也可使用以下命令，但新系统可能没有 WMIC：

```powershell
wmic logicaldisk get name,size,freespace
```

不同映射类型与执行会话中，盘符和容量展示可能不同，应结合全局映射状态和实际读写结果判断。

### 读写测试

使用独立目录，避免覆盖业务文件：

```powershell
$testName = 'mount-test-' + [guid]::NewGuid().ToString('N')
$testDir = Join-Path 'H:\' $testName
New-Item -ItemType Directory -Path $testDir -ErrorAction Stop
Set-Location -LiteralPath $testDir

Set-Content -Path 'test.txt' -Value 'test' -Encoding UTF8 -ErrorAction Stop
Add-Content -Path 'test.txt' -Value 'append-test' -Encoding UTF8 -ErrorAction Stop
Get-ChildItem
Get-Content -Path 'test.txt'

# 记录目录名，用于 Linux 端验证
$testName
```

链路为 Windows → SMB 服务（例如 Samba）→ 共享存储。写入、追加、读取均正常，才证明当前账户具有相应权限。

### Linux ↔ Windows 双向验证

Linux 的 `/mnt/storage` 必须指向同一份共享数据，可以是客户端挂载点，也可以是 Samba 服务器对应的共享目录。

在同一个 Windows PowerShell 会话中写入：

```powershell
Set-Content -LiteralPath (Join-Path $testDir 'windows.txt') -Value 'windows-test' -Encoding UTF8 -ErrorAction Stop
```

Linux 读取，再反向创建文件。将示例目录名替换为 Windows 输出的实际 `$testName`：

```bash
share_test_dir='/mnt/storage/mount-test-实际目录名'
ls "$share_test_dir"
cat "$share_test_dir/windows.txt"
printf '%s\n' 'linux-test' > "$share_test_dir/linux.txt"
```

Windows 读取 Linux 创建的文件：

```powershell
Get-Content -LiteralPath (Join-Path $testDir 'linux.txt')
```

双向读写正常即验证通过。测试结束后返回本地目录，再清理本次测试目录：

```powershell
Set-Location $env:USERPROFILE
Remove-Item -LiteralPath $testDir -Recurse -Confirm
```

## 卸载命令

先停止使用共享目录的应用，关闭相关文件和资源管理器窗口，将终端当前目录切换到本地。

### 卸载全局映射

对应 `New-SmbGlobalMapping`，在管理员 PowerShell 中执行：

```powershell
Remove-SmbGlobalMapping -LocalPath 'H:' -Confirm
```

删除目标全局映射后，重启不应再恢复该映射；若再次出现，检查是否有启动脚本或计划任务重建它。卸载映射不会删除共享服务器上的文件。

### 卸载普通用户映射与传统方式

普通映射应在对应用户上下文中操作。以下是两种可选方式，不需要连续执行：

```powershell
Remove-SmbMapping -LocalPath 'H:' -UpdateProfile -Confirm
```

```powershell
net use H: /delete
```

`-UpdateProfile` 同时更新用户保存的映射配置。全局映射使用 `Remove-SmbGlobalMapping`，不要用普通映射命令代替。

### 一次性卸载全部全局映射

先查看清单，确认所有全局映射都需要移除：

```powershell
Get-SmbGlobalMapping
Get-SmbGlobalMapping | Remove-SmbGlobalMapping -WhatIf

# 核对预览后执行，会影响所有全局映射
Get-SmbGlobalMapping | Remove-SmbGlobalMapping -Confirm
```

此命令会影响依赖这些盘符的其他用户和服务。只需移除某个盘符时，使用带 `-LocalPath` 的单盘卸载命令。

### 卸载后验证

```powershell
Get-SmbGlobalMapping
Get-SmbMapping
net use
```

对应类型的映射列表中不再存在目标盘符，即已卸载。若资源管理器仍展示旧图标，刷新窗口后再确认。

## 常见排障

| 症状 | 可能原因 | 处理 |
| --- | --- | --- |
| 卸载提示正在使用 | Explorer 或应用持有文件句柄，终端当前目录位于共享盘 | 先离开该目录并关闭相关程序；必要时重启当前用户的资源管理器 |
| 卸载或挂载权限不足 | 未提升权限，或共享账户授权不足 | 全局操作使用管理员 PowerShell；读写失败则检查共享账户和服务器权限 |
| 挂载后看不到文件 | 共享路径错误、账户读取权限不足，或两端访问的不是同一份数据 | 核对远程路径、盘符、权限及 Linux 目录来源，执行双向文件验证 |
| 重启后盘符消失 | 未设置持久化，或网络、共享服务、凭据未就绪 | 核查全局映射配置和连接条件；需要重建时使用 `-Persistent $true` |

资源管理器重启优先使用任务管理器中的“Windows 资源管理器 → 重新启动”。也可以在当前用户的普通 PowerShell 中执行：

```powershell
# 先结束文件复制操作；此操作会重启当前用户的桌面外壳
Stop-Process -Name explorer -Force
Start-Process explorer.exe
```

重启 Explorer 只用于释放相关占用或刷新显示，不解决共享路径、网络和凭据问题。在多用户服务器上，不要从管理员会话随意结束其他用户的 Explorer。

## 参考资料

- [New-SmbGlobalMapping](https://learn.microsoft.com/en-us/powershell/module/smbshare/new-smbglobalmapping?view=windowsserver2025-ps)
- [Get-SmbGlobalMapping](https://learn.microsoft.com/en-us/powershell/module/smbshare/get-smbglobalmapping?view=windowsserver2025-ps)
- [Remove-SmbGlobalMapping](https://learn.microsoft.com/en-us/powershell/module/smbshare/remove-smbglobalmapping?view=windowsserver2025-ps)
- [Remove-SmbMapping](https://learn.microsoft.com/en-us/powershell/module/smbshare/remove-smbmapping?view=windowsserver2025-ps)
