import {
  LayoutSwitchModeStorageKey,
  SpotlightToggledStorageKey,
} from '@nolebase/vitepress-plugin-enhanced-readabilities/client'

const appliedKey = 'felis-docs-reading-defaults'
const version = '1'

/** 插件会把默认值写入浏览器，默认值变更后须清除一次才会生效。 */
export function applyReadingDefaults() {
  try {
    if (localStorage.getItem(appliedKey) === version) return
    localStorage.removeItem(LayoutSwitchModeStorageKey)
    localStorage.removeItem(SpotlightToggledStorageKey)
    localStorage.setItem(appliedKey, version)
  } catch {
    // 浏览器禁用本地存储时，插件直接使用默认值。
  }
}
