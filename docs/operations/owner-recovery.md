---
title: 恢复所有者登录
description: 平台所有者忘记密码、丢失 Passkey 或认证器，或更换域名后无法登录时，在主机上恢复登录。
---

# 恢复所有者登录 {#owner-recovery}

平台所有者忘记密码、丢失 Passkey 或手机认证器，或更换域名后无法登录时，可以在主机上恢复登录。服务器、世界、备份与其他账户不受影响。

其他账户无法登录时，由所有者在「用户管理」中生成登录链接，见[处理用户账户](/guide/administration#user-details)。

## 选择恢复方式 {#choose}

| 情况 | 方法 |
| --- | --- |
| 仍可使用另一种登录方式（TOTP、密码、Passkey） | 使用该方式登录，在「账户」页面更换失效的方式 |
| 首次安装，设置链接已过期或已使用，且尚未设置任何登录方式 | 执行 `sudo felis setup-link`，见[打开设置链接](/guide/deployment#setup-link) |
| 更换域名后 Passkey 失效 | 邮箱已验证且平台已配置邮件服务时，使用邮箱验证码登录；否则恢复旧域名，或使用下述应急访问，见[更换域名后无法登录](/operations/access#locked-out-after-change) |
| 邮箱已验证，平台已配置邮件服务，且所有者或任一管理员的 Minecraft 账号已在游戏内确认 | 在管理控制台的登录页选择「管理员登录」，由所有者本人或该管理员在游戏中批准，见[在游戏中批准登录](/guide/administration#operator-approval)。登录后在「账户」页面更换失效的方式 |
| 其他情况 | 使用应急访问 |

## 使用应急访问恢复 {#break-glass}

需要主机的 root 权限，且面板服务与数据库正在运行。命令行界面仅提供英文。

1. 通过 SSH 登录主机，执行：

   ```bash
   sudo felis break-glass
   ```

2. 选择第一项 **Provision or reset the Owner account**，按 Enter。
3. 在 **Admin username** 中填写所有者或任一管理员的用户名。平台向该账户已验证的邮箱发送 6 位验证码。
4. 填写验证码，10 分钟内有效。收不到邮件或未配置邮件服务时，输入大写的 `OVERRIDE` 继续。
5. 在 **Owner username** 中填写现有所有者的用户名（默认为 `owner`），**Owner email** 留空时保留当前邮箱；邮箱已无法使用，或可能被他人控制时，填写新的邮箱。
6. 按 Enter 离开控制台，复制终端中以单行显示的登录链接，在浏览器中打开。链接 30 分钟内有效，只能使用一次。云主机上显示私有地址时，将其替换为公网 IP。

在填写验证码或 `OVERRIDE` 时按 Esc，返回填写用户名的步骤；在其他步骤按 Esc 退出。控制台 30 分钟没有按键时自动关闭。

提交最后一个表单之前退出，不会更改任何内容。在写入更改期间退出或断开 SSH 连接时，更改可能已全部或部分生效：重新执行 `sudo felis break-glass`，完成所有者的重置。[新增管理员](#other-operations)时中断的，先在面板的「用户管理」中查看：账户已列出时，由所有者在其中生成登录链接；未列出时重新执行该操作。

### 恢复后须完成的设置 {#after-recovery}

恢复会清除所有者的密码与 TOTP 认证器，Passkey 保留。所有者的全部会话同时结束，API 密钥与已记住的设备同时撤销。

登录链接打开「实例初始化」页面的「登录方式」步骤。在此重新设置认证器应用（TOTP）与密码，再选择「进入控制台」，其余步骤无需更改。随后在「账户」页面依次完成：

1. 在「Passkey 注册管理」中删除无法使用的 Passkey。账户保存有适用于当前域名的 Passkey 时，不能使用邮箱验证码登录。
2. 邮箱有变更时，在「邮箱验证」中重新验证。
3. 有自动化任务使用所有者的 API 密钥时，重新创建密钥。

## 避免再次无法登录 {#prevention}

- 同时设置 TOTP 与密码，两者均不受更换域名影响。
- 将 TOTP 密钥保存到密码管理器，避免更换手机后丢失。
- [添加一名管理员](/guide/administration#add-admin)，以便在所有者无法登录时继续管理服务器。

## 参考 {#recovery-reference}

### 其他应急操作 {#other-operations}

| 选项 | 作用 |
| --- | --- |
| Add an Operator account | 新增一个管理员账户，并显示其登录链接 |
| Halt a running server | 停止一台运行中的服务器，执行前须确认。自动启动策略为「公开」或「唤醒名单」时，玩家加入会再次启动该服务器；在面板中改为「仅所有者」后，只有所有者、协作者和管理员可以启动 |
| Back up a world now (Sync) | 立即备份一个世界。计入手动备份，达到上限（默认 5 份）时删除最旧的一份 |

### 命令无法运行时 {#break-glass-unavailable}

提示 `the panel service (felis-api) is not running` 时，先恢复服务：执行 `sudo felis status` 查看未就绪的组件，按[平台服务未运行](/operations/troubleshooting#services-down)处理后重试。

### 审计记录 {#recovery-audit}

应急操作记入审计日志：使用验证码的恢复记为 `break_glass.recovery`，使用 `OVERRIDE` 的记为 `break_glass.root_override`，新增管理员记为 `break_glass.operator_create`，停止服务器记为 `break_glass.halt`。使用 `OVERRIDE` 时，记录中的 `otp_skipped` 说明未使用验证码的原因。
