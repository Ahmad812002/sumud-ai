import { Link, useSearchParams } from 'react-router-dom'
import Reveal from '../../components/ui/Reveal'
import { Container } from '../../components/ui/Layout'
import PostCard from '../../components/site/blog/PostCard'
import { CATEGORIES, getAllPosts, getFeaturedPost } from '../../lib/blog'

const chipBase =
  'inline-flex h-9 items-center rounded-full px-4 text-[14px] font-medium no-underline transition-colors'

export default function Blog() {
  const [params] = useSearchParams()
  const active = CATEGORIES.includes(params.get('category')) ? params.get('category') : null

  const all = getAllPosts()
  // Only offer categories that have posts; an empty filter is a dead end.
  const categories = CATEGORIES.filter(c => all.some(p => p.category === c))
  const featured = getFeaturedPost()
  // The featured post gets the big slot on the unfiltered view; filtering shows a plain grid.
  const posts = active ? all.filter(p => p.category === active) : all.filter(p => p !== featured)

  return (
    <>
      <title>Blog · Sumud AI</title>
      <meta name="description" content="Notes on job searching, cover letters, and how Sumud is built." />

      <Container as="header" className="pb-12 pt-16 md:pb-16 md:pt-24">
        <Reveal>
          <p className="t-label">Blog</p>
          <h1 className="t-display t-hero mt-5 max-w-[16ch]">Notes on applying, and on building Sumud.</h1>
        </Reveal>

        <Reveal delay={80}>
          <nav aria-label="Categories" className="mt-10 flex flex-wrap gap-2">
            {[null, ...categories].map(category => {
              const selected = category === active
              return (
                <Link
                  key={category ?? 'all'}
                  to={category ? `/blog?category=${encodeURIComponent(category)}` : '/blog'}
                  aria-current={selected ? 'page' : undefined}
                  className={`${chipBase} ${
                    selected ? 'bg-fg text-white' : 'bg-sunken text-fg-2 hover:bg-[rgb(12_12_13/0.08)] hover:text-fg'
                  }`}
                >
                  {category ?? 'All posts'}
                </Link>
              )
            })}
          </nav>
        </Reveal>
      </Container>

      <Container className="pb-24 md:pb-32">
        {!active && featured && (
          <Reveal className="border-b border-hairline pb-16 md:pb-20">
            <PostCard post={featured} layout="wide" headingLevel="h2" />
          </Reveal>
        )}

        {posts.length > 0 ? (
          <ul className={`grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 ${active ? '' : 'pt-16 md:pt-20'}`}>
            {posts.map((post, i) => (
              <Reveal as="li" key={post.slug} delay={(i % 3) * 60}>
                <PostCard post={post} headingLevel={active ? 'h2' : 'h3'} />
              </Reveal>
            ))}
          </ul>
        ) : (
          <div className="card-sunken px-6 py-16 text-center">
            <p className="t-display t-h3">Nothing in {active} yet.</p>
            <p className="mt-2 text-[15px] text-fg-2">We are writing it. Meanwhile, the other posts are worth a read.</p>
            <Link to="/blog" className="btn btn-secondary mt-6">
              <span>See all posts</span>
            </Link>
          </div>
        )}
      </Container>
    </>
  )
}
