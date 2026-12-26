/**
 * Blog content: Markdown files in src/content/blog/*.md with a small front-matter block.
 *
 *   ---
 *   title: How the fit score works
 *   slug: how-the-fit-score-works      (optional, defaults to the file name)
 *   date: 2026-12-01
 *   author: The Sumud team
 *   category: Inside Sumud
 *   excerpt: One or two sentences for cards and search results.
 *   featured: true                      (optional)
 *   cover: letter                       (optional, a scene from PostCover.jsx; defaults to one for the category)
 *   points: First | Second | Third      (optional, the "In short" list at the top of the article)
 *   ---
 *
 * This module only parses metadata and headings, so the landing page can list
 * posts without shipping the Markdown renderer. Rendering lives in renderMarkdown.js,
 * which only the article page imports.
 */

const files = import.meta.glob('../content/blog/*.md', { query: '?raw', import: 'default', eager: true })

export const CATEGORIES = ['Job search', 'Cover letters', 'Inside Sumud']

const WORDS_PER_MINUTE = 220

function parseFrontMatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!match) return { data: {}, body: raw }

  const data = {}
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^(\w+):\s*(.*)$/)
    if (!pair) continue
    let value = pair[2].trim().replace(/^["']|["']$/g, '')
    if (value === 'true') value = true
    else if (value === 'false') value = false
    data[pair[1]] = value
  }
  return { data, body: match[2] }
}

export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[`*_~[\]()]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
}

function extractHeadings(body) {
  return [...body.matchAll(/^##\s+(.+)$/gm)].map(([, text]) => {
    const clean = text.replace(/[`*_]/g, '').trim()
    return { text: clean, id: slugify(clean) }
  })
}

function readingMinutes(body) {
  const words = body.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}

const posts = Object.entries(files)
  .map(([path, raw]) => {
    const { data, body } = parseFrontMatter(raw)
    const fileSlug = path.split('/').pop().replace(/\.md$/, '')
    return {
      slug: data.slug || fileSlug,
      title: data.title || fileSlug,
      date: data.date,
      author: data.author || 'The Sumud team',
      category: data.category || 'Inside Sumud',
      excerpt: data.excerpt || '',
      featured: data.featured === true,
      cover: data.cover || null,
      points: data.points ? data.points.split('|').map(point => point.trim()).filter(Boolean) : [],
      minutes: readingMinutes(body),
      headings: extractHeadings(body),
      body,
    }
  })
  // Newest first; featured breaks ties, then title, so the order is stable.
  .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.featured - a.featured || a.title.localeCompare(b.title))

export function getAllPosts() {
  return posts
}

export function getPost(slug) {
  return posts.find(post => post.slug === slug) ?? null
}

export function getFeaturedPost() {
  return posts.find(post => post.featured) ?? posts[0] ?? null
}

const fold = text => text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')

/** Posts that contain every word of the query; a match in the title or excerpt ranks above one in the text. */
export function searchPosts(list, query) {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (!words.length) return list
  const rank = post => {
    const head = fold(`${post.title} ${post.excerpt} ${post.category}`)
    if (words.every(word => head.includes(word))) return 0
    const all = `${head} ${fold(post.body)}`
    return words.every(word => all.includes(word)) ? 1 : 2
  }
  return list.map(post => [rank(post), post]).filter(([r]) => r < 2).sort(([a], [b]) => a - b).map(([, post]) => post)
}

/** Same category first, then most recent; never the post itself. */
export function getRelatedPosts(post, count = 2) {
  const others = posts.filter(p => p.slug !== post.slug)
  const same = others.filter(p => p.category === post.category)
  const rest = others.filter(p => p.category !== post.category)
  return [...same, ...rest].slice(0, count)
}

/** Older and newer neighbours in date order. */
export function getAdjacentPosts(post) {
  const index = posts.findIndex(p => p.slug === post.slug)
  return { newer: posts[index - 1] ?? null, older: posts[index + 1] ?? null }
}

export function formatDate(iso) {
  if (!iso) return ''
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}
