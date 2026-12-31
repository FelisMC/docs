---
title: Glossary
description: The meaning of common terms in the Felis panel and documentation.
---

# Glossary {#glossary}

## Roles {#people}

| Term | Meaning |
| --- | --- |
| Platform Owner | The person who installed Felis. Has every permission on the platform, including users, domains and platform settings. The panel calls this role **Owner**. |
| Admin | Appointed by the platform Owner. Can create servers and manage every server that is not [protected](/en/guide/servers#permissions). |
| Server owner | The account that owns a particular server and can manage it. |
| Collaborator | An account allowed to help manage a particular server, as an **Operator** or a **Manager**; see [Collaborator levels](/en/guide/collaborators#levels). |

## Addresses and pages {#addresses}

| Term | Meaning |
| --- | --- |
| Host | The Linux machine Felis is installed on, for example a cloud server. |
| Panel | The website for managing servers, at `https://console.<root domain>`, or `https://<host address>:30443` when no domain is set. Its sign-in page is titled **Team operations console** (Team operations mode, the default) or **Player console** (Community hosting). |
| Admin console | The panel address for admins and the platform Owner, `https://op.console.<root domain>`. Its sign-in page is titled **Operator console**. Without a domain, it is the same as the panel address. |
| Console | The tab on a server page that shows the log and runs game commands. |
| Root domain | The domain the platform uses, for example `example.com`. |
| Subdomain | The first part of a server address. With the subdomain `survival`, players join at `survival.example.com`. |

## Connecting and signing in {#entry}

| Term | Meaning |
| --- | --- |
| Game proxy | The program (Velocity) that players connect to first. It verifies their identity and sends them to the right server. |
| Login space | A small world where players stay while they sign in on the web or wait for a server to start. The panel sometimes labels it Limbo. |
| Lobby | An optional server in which players choose the server they want to enter. |
| Binding code | An 8-character code obtained in the game, used to sign in to the panel or link an account. Valid for 10 minutes. |
| Authentication source | A service that verifies the identity of players, such as Mojang or a third-party site like LittleSkin. |
| Autostart policy | Decides whether a stopped or hibernated server starts when a player joins. |
| Wake list | The players who can start a server by joining it. It is separate from the whitelist and does not restrict entry to a running server. |

## Servers {#servers}

| Term | Meaning |
| --- | --- |
| ID | The unique name of a server, made of lowercase letters, digits and hyphens, for example `survival`. It is used in commands and panel addresses and cannot be changed after creation. The name shown in the panel can be changed separately; see [Server settings](/en/guide/server-settings#change-settings). |
| Server software | The program a server runs, such as Paper, Fabric or Forge. It decides whether plugins or mods can be installed; see [Available server software](/en/guide/software#types). |
| Hibernation | Freezing a server while nobody is online, which frees most of its memory. It continues when a player joins. |
| Stop | Ending the server process. The world is loaded again at the next start. |
| Claim | Taking ownership of a server that has no owner. Available in Community hosting only. |
| Give up | The server owner hands the server back. The world is archived first, and the server is then removed. |
| Program | Any software that runs in a container of its own, such as an frp client, a website or a database; see [Programs](/en/guide/programs). |
| Quota | How many servers an account can own, and their total memory, CPU and storage. |

## Backups {#backups}

| Term | Meaning |
| --- | --- |
| Manual backup | A backup created with **Back up now**. |
| Automatic backup | A backup the platform creates automatically every day. |
| Task backup | A backup created by the backup step of a scheduled task. |
| Archive | The final copy of a world saved before its server is removed. Kept for 90 days by default and used to [recover a server](/en/guide/delete-server#recover). |
| Database backup | A backup of the platform's own data: accounts, server records and settings. It does not contain worlds. |
| Off-site copy | Encrypted copies synchronised to an S3-compatible bucket, used to rebuild on a new host after the original is lost. |

## Platform {#platform}

| Term | Meaning |
| --- | --- |
| Team operations mode | The default runtime mode. The panel is for admins and collaborators only, and players join the game without signing in on the web. |
| Community hosting | A runtime mode in which players sign in to the panel and create or claim their own servers within a quota. [Servers nobody joins for a long time](/en/guide/delete-server#idle-removal) are archived and released. |
| Development snapshot | A build made automatically from the latest code, for testing. |
| Whitelisted image | A container image that an admin has registered for creating servers. Most servers use server software and need no image. |
| Node | A machine that runs Felis. A single-host installation has one node; in a [multi-node deployment](/en/guide/distributed), the controller runs the platform and worker nodes run game servers. |
| k3s | The Kubernetes distribution that the installer sets up. All Felis components run in it. Everyday use does not require working with it directly. |
| Pod | The unit in which k3s runs a program. Each running Minecraft server is one Pod. |
| Watchdog | A job that checks the state of the platform every 5 minutes and sends an e-mail to the platform Owner when it finds a problem. |
