import { withMermaid } from 'vitepress-plugin-mermaid'
import { boostDocument, renderForSearch, tokenize } from './search.mts'
import { sidebar } from './sidebar.mts'

export default withMermaid({
  title: 'Felis 文档',
  titleTemplate: ':title · Felis 文档',
  description: 'Felis 文档：安装 Felis，创建和管理 Minecraft Java 版服务器，以及维护平台。',
  lang: 'zh-CN',
  locales: {
    root: { label: '简体中文', lang: 'zh-CN' },
    en: {
      label: 'English',
      lang: 'en',
      title: 'Felis Docs',
      titleTemplate: ':title · Felis Docs',
      description: 'Felis documentation: install Felis, create and manage Minecraft: Java Edition servers, and maintain the platform.',
      themeConfig: {
        nav: [
          { text: 'Website', link: 'https://felismc.com/', target: '_self' },
          { text: 'Quick start', link: '/en/guide/quick-start' },
          { text: 'Troubleshooting', link: '/en/operations/troubleshooting' },
          { text: 'Reference', link: '/en/reference/cli', activeMatch: '^/en/reference/' },
        ],
        sidebar: sidebar('en'),
        outline: { level: [2, 3], label: 'On this page' },
        docFooter: { prev: 'Previous page', next: 'Next page' },
        editLink: {
          pattern: 'https://github.com/FelisMC/docs/edit/main/docs/:path',
          text: 'Edit this page on GitHub',
        },
        lastUpdated: { text: 'Last updated', formatOptions: { dateStyle: 'medium' } },
        sidebarMenuLabel: 'Menu',
        returnToTopLabel: 'Back to top',
        langMenuLabel: 'Change language',
        skipToContentLabel: 'Skip to content',
        darkModeSwitchLabel: 'Theme',
        lightModeSwitchTitle: 'Switch to light theme',
        darkModeSwitchTitle: 'Switch to dark theme',
        notFound: {
          title: 'Page not found',
          quote: 'The page you are looking for does not exist.',
          linkLabel: 'Go to the home page',
          linkText: 'Back to documentation',
        },
        footer: { copyright: 'FelisMC · Built with VitePress' },
      },
    },
  },
  base: process.env.DOCS_BASE || '/',
  appearance: true,
  lastUpdated: true,
  markdown: {
    theme: { light: 'github-light-high-contrast', dark: 'github-dark-default' },
    config(md) {
      const fence = md.renderer.rules.fence!
      md.renderer.rules.fence = (...args) => fence(...args).replace(
        'title="Copy Code"',
        `title="${args[3].localeIndex === 'en' ? 'Copy code' : '复制代码'}"`,
      )
    },
  },
  mermaid: {
    theme: 'neutral',
    sequence: { useMaxWidth: false, wrap: true },
  },
  head: [
    ['link', { rel: 'icon', href: '/favicon.ico', sizes: 'any' }],
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
    ['link', { rel: 'icon', href: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' }],
    ['link', { rel: 'icon', href: '/favicon-16x16.png', type: 'image/png', sizes: '16x16' }],
    ['link', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' }],
    ['link', { rel: 'mask-icon', href: '/safari-pinned-tab.svg', color: '#65a26c' }],
    ['meta', { name: 'theme-color', content: '#ffffff', media: '(prefers-color-scheme: light)' }],
    ['meta', { name: 'theme-color', content: '#161619', media: '(prefers-color-scheme: dark)' }],
  ],
  vite: {
    optimizeDeps: {
      exclude: ['@nolebase/vitepress-plugin-enhanced-readabilities/client', 'vitepress', '@nolebase/ui'],
    },
    ssr: {
      noExternal: [
        '@nolebase/vitepress-plugin-enhanced-readabilities',
        '@nolebase/vitepress-plugin-highlight-targeted-heading',
        '@nolebase/ui',
      ],
    },
  },
  themeConfig: {
    logo: { src: '/felis-app.svg', alt: 'Felis' },
    nav: [
      { text: '官网', link: 'https://felismc.com/', target: '_self' },
      { text: '快速开始', link: '/guide/quick-start' },
      { text: '故障排查', link: '/operations/troubleshooting' },
      { text: '参考', link: '/reference/cli', activeMatch: '^/reference/' },
    ],
    sidebar: sidebar('zh'),
    socialLinks: [{ icon: 'github', link: 'https://github.com/FelisMC/docs' }],
    search: {
      provider: 'local',
      options: {
        _render: renderForSearch,
        miniSearch: { options: { tokenize }, searchOptions: { boostDocument } },
        locales: {
          en: {
            translations: {
              button: { buttonText: 'Search docs', buttonAriaLabel: 'Search docs' },
              modal: {
                displayDetails: 'Display detailed list',
                resetButtonTitle: 'Reset search',
                backButtonTitle: 'Close search',
                noResultsText: 'No results found',
                footer: { selectText: 'Select', navigateText: 'Navigate', closeText: 'Close' },
              },
            },
          },
        },
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: {
            displayDetails: '显示详细列表',
            resetButtonTitle: '清除搜索',
            backButtonTitle: '关闭搜索',
            noResultsText: '没有找到相关内容',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
          },
        },
      },
    },
    outline: { level: [2, 3], label: '本页内容' },
    docFooter: { prev: '上一页', next: '下一页' },
    editLink: {
      pattern: 'https://github.com/FelisMC/docs/edit/main/docs/:path',
      text: '在 GitHub 上编辑此页',
    },
    lastUpdated: { text: '最后更新', formatOptions: { dateStyle: 'medium' } },
    sidebarMenuLabel: '目录',
    returnToTopLabel: '回到顶部',
    langMenuLabel: '切换语言',
    skipToContentLabel: '跳至正文',
    darkModeSwitchLabel: '主题',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    notFound: {
      title: '页面不存在',
      quote: '你访问的页面不存在或已移动。',
      linkLabel: '返回文档首页',
      linkText: '返回文档',
    },
    footer: {
      copyright: 'FelisMC · 使用 VitePress 构建',
    },
  },
})
