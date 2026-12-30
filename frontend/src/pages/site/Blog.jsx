import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import Reveal from '../../components/ui/Reveal'
import { Container } from '../../components/ui/Layout'
import PostCard from '../../components/site/blog/PostCard'
import { CATEGORIES, getAllPosts, getFeaturedPost, searchPosts } from '../../lib/blog'

const chipBase =
  'inline-flex h-9 items-center rounded-full px-4 text-[14px] font-medium no-underline transition-colors'

export default function Blog() {
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const active = CATEGORIES.includes(params.get('category')) ? params.get('category') : null

  const all = getAllPosts()
  // Only offer categories that have posts; an empty filter is a dead end.
  const categories = CATEGORIES.filter(c => all.some(p => p.category === c))
  const featured = getFeaturedPost()
  // The featured post gets the big slot on the unfiltered view; filtering shows a plain grid.
  const browsing = !active && !query.trim()
  const inCategory = active ? all.filter(p => p.category === active) : all
  const posts = browsing ? all.filter(p => p !== featured) : searchPosts(inCategory, query)

  // Typing replaces the history entry, so Back leaves the blog instead of undoing letters.
  const search = text => {
    setQuery(text)
    setParams(old => {
      const next = new URLSearchParams(old)
      if (text) next.set('q', text)
      else next.delete('q')
      return next
    }, { replace: true, preventScrollReset: true })
  }
  const linkTo = category => {
    const next = new URLSearchParams({ ...(category && { category }), ...(query && { q: query }) }).toString()
    return next ? `/blog?${next}` : '/blog'
  }

  return (
    <>
      <title>Blog · Sumud AI</title>
      <meta name="description" content="Notes on job searching, cover letters, and how Sumud is built." />

      <Container as="header" className="pb-12 pt-16 md:pb-16 md:pt-24">
        <Reveal>
          <h1 className="t-display t-hero max-w-[16ch]">Notes on applying, and on building Sumud.</h1>
        </Reveal>

        <Reveal delay={80}>
          <div className="mt-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Categories" className="flex flex-wrap gap-2">
            {[null, ...categories].map(category => {
              const selected = category === active
              return (
                <Link
                  key={category ?? 'all'}
                  to={linkTo(category)}
                  aria-current={selected ? 'page' : undefined}
                  className={`${chipBase} ${
                    selected ? 'bg-fg text-bg' : 'bg-sunken text-fg-2 hover:bg-hairline hover:text-fg'
                  }`}
                >
                  {category ?? 'All posts'}
                </Link>
              )
            })}
          </nav>
          <div className="relative w-full lg:w-[280px]">
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
            <input
              type="text"
              enterKeyHint="search"
              aria-label="Search the blog"
              placeholder="Search the blog"
              value={query}
              onChange={e => search(e.target.value)}
              className="h-11 w-full rounded-full bg-surface pl-11 pr-11 text-[16px] text-fg shadow-[inset_0_0_0_1px_var(--hairline-strong)] placeholder:text-fg-3"
            />
            {query && (
              <button type="button" onClick={() => search('')} aria-label="Clear search" className="absolute right-0 top-0 grid h-11 w-11 place-items-center rounded-full text-fg-2 hover:text-fg">
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          </div>
          <p role="status" className={query.trim() ? 'mt-5 text-[14.5px] text-fg-2' : 'sr-only'}>
            {query.trim() && `${posts.length} ${posts.length === 1 ? 'post' : 'posts'} for “${query.trim()}”${active ? ` in ${active}` : ''}`}
          </p>
        </Reveal>
      </Container>

      <Container className="pb-24 md:pb-32">
        {browsing && featured && (
          <Reveal className="border-b border-hairline pb-16 md:pb-20">
            <PostCard post={featured} layout="wide" headingLevel="h2" />
          </Reveal>
        )}

        {posts.length > 0 ? (
          <ul className={`grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 ${browsing ? 'pt-16 md:pt-20' : ''}`}>
            {posts.map((post, i) => (
              <Reveal as="li" key={post.slug} delay={(i % 3) * 60}>
                <PostCard post={post} headingLevel={browsing ? 'h3' : 'h2'} />
              </Reveal>
            ))}
          </ul>
        ) : (
          <div className="card-sunken px-6 py-16 text-center">
            <p className="t-display t-h3">No posts found</p>
            <p className="mt-2 text-[15px] text-fg-2">Try a shorter word{active ? ', or search every category' : ''}.</p>
            <Link onClick={() => setQuery('')} to="/blog" className="btn btn-secondary mt-6">
              <span>See all posts</span>
            </Link>
          </div>
        )}
      </Container>
    </>
  )
}
