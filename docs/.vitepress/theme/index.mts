import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import {
  InjectionKey,
  LayoutMode,
  NolebaseEnhancedReadabilitiesMenu,
  NolebaseEnhancedReadabilitiesScreenMenu,
} from '@nolebase/vitepress-plugin-enhanced-readabilities/client'
import { NolebaseHighlightTargetedHeading } from '@nolebase/vitepress-plugin-highlight-targeted-heading/client'
import { openMovedSection } from './movedSections'
import { applyReadingDefaults } from './readingDefaults'
import '@nolebase/vitepress-plugin-enhanced-readabilities/client/style.css'
import '@nolebase/vitepress-plugin-highlight-targeted-heading/client/style.css'
import './style.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.provide(InjectionKey, {
      // 布局动画在每次打开页面时也会播放，期间站点标题与搜索框重叠。
      layoutSwitch: {
        defaultMode: LayoutMode.FullWidth,
        disableAnimation: true,
        contentLayoutMaxWidth: { disableAnimation: true },
        pageLayoutMaxWidth: { disableAnimation: true },
      },
    })
    if (import.meta.env.SSR) return
    applyReadingDefaults()
    openMovedSection()
  },
  Layout: () => h(DefaultTheme.Layout, null, {
    'nav-bar-content-after': () => h(NolebaseEnhancedReadabilitiesMenu),
    'nav-screen-content-after': () => h(NolebaseEnhancedReadabilitiesScreenMenu),
    'layout-top': () => h(NolebaseHighlightTargetedHeading),
  }),
} satisfies Theme
