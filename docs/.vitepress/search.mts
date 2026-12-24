import type { MarkdownEnv, MarkdownRenderer } from 'vitepress'

/** 将 frontmatter 的 searchWords（标题 id 对应的同义词）加入该标题的搜索索引，页面上不显示。 */
export function renderForSearch(source: string, env: MarkdownEnv, md: MarkdownRenderer): string {
  const html = md.render(source, env)
  if (env.frontmatter?.search === false) return ''
  return Object.entries<string>(env.frontmatter?.searchWords ?? {}).reduce((page, [id, words]) => {
    const heading = page.match(new RegExp(`<h(\\d) id="${id}".*?</h\\1>`, 's'))?.[0]
    if (!heading) throw new Error(`${env.relativePath}: searchWords 中的标题 #${id} 不存在`)
    return page.replace(heading, () => `${heading}<p>${words}</p>`)
  }, html)
}

/** 将中文按相邻两字切分，其余文字按空白与标点切分；VitePress 以源码形式把此函数发往浏览器，函数体不能引用外部变量。 */
export function tokenize(text: string): string[] {
  return text
    .split(/[\n\r\p{Z}\p{P}]+/u)
    .flatMap(word => word.split(/(\p{Script=Han}+)/u))
    .filter(Boolean)
    .flatMap(part => /^\p{Script=Han}{2}/u.test(part)
      ? Array.from({ length: part.length - 1 }, (_, i) => part.slice(i, i + 2))
      : part)
}

/** 使用指南的结果优先于运维与参考；与 tokenize 相同，函数体不能引用外部变量。 */
export function boostDocument(id: string): number {
  if (id.includes('/reference/')) return 0.5
  return id.includes('/operations/') ? 0.8 : 1
}
