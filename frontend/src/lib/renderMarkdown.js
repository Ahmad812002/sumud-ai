import { Marked } from 'marked'
import { slugify } from './blog'

/**
 * Markdown → HTML for blog posts. Posts are written by the team and live in
 * the repo, so the HTML is trusted; never pass user input through this.
 *
 * - h2 get stable ids so the table of contents can link to them
 * - external links open in a new tab
 */
const marked = new Marked({
  gfm: true,
  renderer: {
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens)
      const id = slugify(html.replace(/<[^>]+>/g, ''))
      return depth === 2 ? `<h2 id="${id}">${html}</h2>\n` : `<h${depth}>${html}</h${depth}>\n`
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
