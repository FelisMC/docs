import { withBase } from 'vitepress'

/** 已移至其他页面的章节：原页面 → 新页面 → 章节标识。 */
const movedSections: Record<string, Record<string, string[]>> = {
  '/guide/servers': {
    '/guide/create-server': ['create-server', 'self-service', 'images-versions', 'claim'],
    '/guide/server-power': ['power', 'start', 'stop', 'idle', 'hibernate', 'restart', 'force-stop', 'emergency-stop', 'recovery', 'crash-restart', 'resume-after-host-restart', 'autostart'],
    '/guide/server-settings': ['edit-server', 'startup-settings', 'extra-ports', 'notifications', 'forwarding-mode'],
    '/guide/server-resources': ['disk-quota', 'resource-usage', 'quotas'],
    '/guide/console': ['console', 'console-commands', 'stopped-logs'],
    '/guide/server-players': ['players', 'access-lists', 'luckperms'],
    '/guide/plugins': ['extensions'],
    '/guide/files': ['files'],
    '/guide/game-settings': ['server-properties'],
    '/guide/import-world': ['import-world'],
    '/guide/schedules': ['schedules'],
    '/guide/server-backups': ['server-backups'],
    '/guide/delete-server': ['retire'],
  },
  '/guide/players': {
    '/guide/join-problems': ['join-refusals'],
    '/guide/account': ['account-linking', 'link-existing', 'account-settings', 'panel-appearance', 'account-migration'],
    '/guide/player-entry': ['auth-sources', 'add-auth-source', 'auth-identities', 'entry-policy', 'single-server', 'customize-login-lobby', 'space-settings', 'space-content', 'blacklist'],
  },
  '/guide/administration': {
    '/guide/images': ['images', 'build-pipeline', 'submissions', 'submit-modpack', 'review'],
    '/guide/platform-settings': ['platform-settings', 'runtime-mode', 'wake-policy', 'default-language', 'mail-relay', 'heartbeat', 'retention', 'access-security', 'api-keys', 'branding', 'audit-log', 'audit-browse', 'audit-export'],
  },
  '/operations/access': {
    '/operations/owner-recovery': ['break-glass'],
  },
  '/operations/backup': {
    '/operations/offsite': ['offsite', 'offsite-configure', 'offsite-status', 'offsite-key', 'take-over', 'offsite-disable', 'rebuild', 'rebuild-steps', 'rebuild-checks'],
  },
}

export function openMovedSection() {
  const { pathname, hash } = window.location
  const path = `/${pathname.slice(import.meta.env.BASE_URL.length)}`.replace(/\.html$/, '')
  const language = path.startsWith('/en/') ? '/en' : ''
  const pages = Object.entries(movedSections[path.slice(language.length)] ?? {})
  const target = pages.find(([, ids]) => ids.includes(hash.slice(1)))?.[0]
  if (target) window.location.replace(withBase(language + target) + hash)
}
