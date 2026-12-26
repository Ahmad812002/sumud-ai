import { Marked } from 'marked'
import { slugify } from './blog'

/**
 * Markdown → HTML for blog posts. Posts are written by the team and live in
 * the repo, so the HTML is trusted; never pass user input through this.
 *
 * - h2 get stable ids so the table of contents can link to them
 * - external links open in a new tab
 * - tables get a wrapper that scrolls sideways on phones
 */
const marked = new Marked({
  gfm: true,
  renderer: {
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens)
      const id = slugify(html.replace(/<[^>]+>/g, ''))
      return depth === 2 ? `<h2 id="${id}">${html}</h2>\n` : `<h${depth}>${html}</h${depth}>\n`
    },
    table({ header, rows }) {
      const cells = (row, tag) => row.map(cell => `<${tag}>${this.parser.parseInline(cell.tokens)}</${tag}>`).join('')
      return `<div class="table-scroll" tabindex="0" role="region" aria-label="Table"><table><thead><tr>${cells(header, 'th')}</tr></thead><tbody>${
        rows.map(row => `<tr>${cells(row, 'td')}</tr>`).join('')}</tbody></table></div>\n`
    },
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens)
      const external = /^https?:\/\//.test(href)
      const titleAttr = title ? ` title="${title}"` : ''
      const target = external ? ' target="_blank" rel="noreferrer"' : ''
      return `<a href="${href}"${titleAttr}${target}>${text}</a>`
    },
  },
})

export function renderMarkdown(body) {
  return marked.parse(body)
}
