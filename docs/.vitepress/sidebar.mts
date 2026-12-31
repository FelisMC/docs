import type { DefaultTheme } from 'vitepress/theme'

type Language = 'zh' | 'en'
type Label = Record<Language, string>
type Group = { text: Label; collapsed: boolean; pages: [link: string, zh: string, en: string][] }

const groups: Group[] = [
  {
    text: { zh: '入门', en: 'Getting started' },
    collapsed: false,
    pages: [
      ['/', '简介', 'Introduction'],
      ['/guide/quick-start', '快速开始', 'Quick start'],
      ['/guide/requirements', '环境要求', 'Requirements'],
      ['/guide/deployment', '安装', 'Installation'],
      ['/guide/faq', '常见问题', 'FAQ'],
    ],
  },
  {
    text: { zh: '服务器', en: 'Servers' },
    collapsed: false,
    pages: [
      ['/guide/servers', '服务器概览', 'Server overview'],
      ['/guide/create-server', '创建服务器', 'Creating a server'],
      ['/guide/server-power', '启动、停止与休眠', 'Starting, stopping and hibernation'],
      ['/guide/console', '控制台与日志', 'Console and logs'],
      ['/guide/server-backups', '备份与恢复', 'Backups and restore'],
      ['/guide/schedules', '计划任务', 'Scheduled tasks'],
      ['/guide/server-settings', '服务器设置', 'Server settings'],
      ['/guide/server-resources', '性能与资源', 'Performance and resources'],
      ['/guide/collaborators', '协作者', 'Collaborators'],
      ['/guide/delete-server', '删除与找回', 'Deleting and recovering'],
      ['/guide/programs', '程序与 frp', 'Programs and frp'],
    ],
  },
  {
    text: { zh: '插件、世界与玩家', en: 'Plugins, worlds and players' },
    collapsed: false,
    pages: [
      ['/guide/software', '服务端软件', 'Server software'],
      ['/guide/plugins', '插件与模组', 'Plugins and mods'],
      ['/guide/files', '文件管理', 'File manager'],
      ['/guide/game-settings', 'server.properties', 'server.properties'],
      ['/guide/import-world', '导入世界', 'Importing a world'],
      ['/guide/server-players', '白名单、OP 与封禁', 'Whitelist, operators and bans'],
    ],
  },
  {
    text: { zh: '连接与登录', en: 'Connecting and signing in' },
    collapsed: false,
    pages: [
      ['/guide/players', '连接服务器', 'Connecting to a server'],
      ['/guide/player-entry', '玩家进入与认证源', 'Player entry and authentication'],
      ['/operations/access', '域名与 HTTPS', 'Domains and HTTPS'],
      ['/guide/account', '面板账户', 'Panel accounts'],
      ['/guide/mcp', 'AI 工具（MCP）', 'AI tools (MCP)'],
    ],
  },
  {
    text: { zh: '平台管理', en: 'Platform administration' },
    collapsed: false,
    pages: [
      ['/guide/administration', '用户、角色与配额', 'Users, roles and quotas'],
      ['/guide/platform-settings', '平台设置', 'Platform settings'],
      ['/guide/images', '镜像与整合包投稿', 'Images and modpack submissions'],
      ['/guide/distributed', '多机部署与高可用', 'Multi-node and high availability'],
      ['/guide/nano', 'Felis-nano', 'Felis-nano'],
    ],
  },
  {
    text: { zh: '运维', en: 'Operations' },
    collapsed: false,
    pages: [
      ['/operations/', '运维概览', 'Operations overview'],
      ['/operations/upgrade', '升级', 'Upgrading'],
      ['/operations/backup', '平台备份', 'Platform backups'],
      ['/operations/offsite', '异地副本与换机', 'Off-site copies and moving hosts'],
      ['/operations/storage', '存储与磁盘', 'Storage and disks'],
      ['/operations/monitoring', '监控与告警', 'Monitoring and alerts'],
      ['/operations/owner-recovery', '恢复所有者登录', 'Recovering Owner access'],
      ['/operations/uninstall', '卸载与重装', 'Uninstall and reinstall'],
    ],
  },
  {
    text: { zh: '故障排查', en: 'Troubleshooting' },
    collapsed: false,
    pages: [
      ['/guide/join-problems', '无法连接服务器', 'Cannot connect to a server'],
      ['/guide/server-problems', '服务器无法启动', 'Server does not start'],
      ['/operations/troubleshooting', '安装与平台故障', 'Installation and platform'],
    ],
  },
  {
    text: { zh: '参考', en: 'Reference' },
    collapsed: true,
    pages: [
      ['/reference/cli', '命令行', 'Command line'],
      ['/reference/configuration', '配置', 'Configuration'],
      ['/reference/api', 'API', 'API'],
      ['/reference/architecture', '系统架构', 'Architecture'],
      ['/reference/plugins', '服务端插件', 'Server plugins'],
      ['/reference/lobby', '大厅镜像', 'Lobby image'],
      ['/reference/limbo', '登录空间镜像', 'Login space image'],
      ['/reference/limitations', '已知限制', 'Known limitations'],
      ['/guide/glossary', '术语表', 'Glossary'],
      ['/reference/license', '开源协议', 'License'],
    ],
  },
  {
    text: { zh: '开发', en: 'Development' },
    collapsed: true,
    pages: [
      ['/guide/building', '从源码构建', 'Building from source'],
      ['/reference/contributing', '贡献指南', 'Contributing'],
      ['/reference/sequence-diagrams', '时序图', 'Sequence diagrams'],
    ],
  },
]

const prefix: Label = { zh: '', en: '/en' }

export function sidebar(language: Language): DefaultTheme.SidebarItem[] {
  return groups.map(({ text, collapsed, pages }) => ({
    text: text[language],
    collapsed,
    items: pages.map(([link, zh, en]) => ({
      text: { zh, en }[language],
      link: prefix[language] + link,
    })),
  }))
}
