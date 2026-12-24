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
| 首次安装，设置链接已过期或已使用，且尚未设置任何登录方式 | 执行 `sudo felis setup-link -new-link`，见[打开设置链接](/guide/deployment#setup-link) |
| 更换域名后 Passkey 失效 | 恢复旧域名，或使用下述应急访问，见[更换域名后无法登录](/operations/access#locked-out-after-change) |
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
5. 在 **Owner username** 中填写现有所有者的用户名（默认为 `owner`），在 **Owner email** 中填写所有者当前的邮箱。
6. 复制最后显示的登录链接，在浏览器中打开。链接 30 分钟内有效，只能使用一次。云主机上显示私有地址时，将其替换为公网 IP。

::: warning Owner email 不要留空
该字段留空会清除所有者的邮箱，之后不再收到告警邮件。
:::

按 Esc 可以随时退出，不会更改任何内容。

### 恢复后须完成的设置 {#after-recovery}

恢复会清除所有者的密码与 TOTP 认证器，Passkey 保留。登录后，在「账户」页面依次完成：

1. 在「认证器与密码」中重新配置 TOTP，并设置密码。
2. 在「Passkey 注册管理」中删除无法使用的 Passkey。账户保存有 Passkey 时，不能使用邮箱验证码登录。
3. 邮箱有变更时，在「邮箱验证」中重新验证。

## 避免再次无法登录 {#prevention}

- 同时设置 TOTP 与密码，两者均不受更换域名影响。
- 将 TOTP 密钥保存到密码管理器，避免更换手机后丢失。
- [添加一名管理员](/guide/administration#add-admin)，以便在所有者无法登录时继续管理服务器。

## 参考 {#recovery-reference}

### 其他应急操作 {#other-operations}

| 选项 | 作用 |
| --- | --- |
| Add an Operator account | 新增一个管理员账户，并显示其登录链接 |
| Halt a running server | 停止一台运行中的服务器 |
| Back up a world now (Sync) | 立即备份一个世界 |

### 命令无法运行时 {#break-glass-unavailable}

提示面板服务未运行时，先恢复服务：执行 `sudo felis status` 查看未就绪的组件，按[平台服务未运行](/operations/troubleshooting#services-down)处理后重试。

### 审计记录 {#recovery-audit}

应急操作记入审计日志：使用验证码的恢复记为 `break_glass.recovery`，使用 `OVERRIDE` 的记为 `break_glass.root_override`，新增管理员记为 `break_glass.operator_create`。使用 `OVERRIDE` 时，记录中的 `otp_skipped` 说明未使用验证码的原因。
