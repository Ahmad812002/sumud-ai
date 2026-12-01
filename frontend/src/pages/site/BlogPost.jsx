import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import Button from '../../components/ui/Button'
import { Container } from '../../components/ui/Layout'
import PostCover from '../../components/site/blog/PostCover'
import PostCard, { PostMeta } from '../../components/site/blog/PostCard'
import NotFound from './NotFound'
import { getAdjacentPosts, getPost, getRelatedPosts } from '../../lib/blog'
import { renderMarkdown } from '../../lib/renderMarkdown'

/** Thin bar under the nav that fills as you read. Informational, so it stays under reduced motion. */
function ReadingProgress({ targetRef }) {
  const barRef = useRef(null)

  useEffect(() => {
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const el = targetRef.current
        const bar = barRef.current
        if (!el || !bar) return
        const rect = el.getBoundingClientRect()
        const total = rect.height - window.innerHeight * 0.6
        const progress = Math.min(Math.max(-rect.top / Math.max(total, 1), 0), 1)
        bar.style.transform = `scaleX(${progress})`
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [targetRef])

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[var(--nav-h)] z-30 h-[2px]" aria-hidden="true">
      <div ref={barRef} className="h-full origin-left scale-x-0 bg-fg" />
    </div>
  )
}

/** Highlights the section currently being read. */
function useActiveHeading(ids) {
  const [active, setActive] = useState(ids[0] ?? null)

  useEffect(() => {
    const nodes = ids.map(id => document.getElementById(id)).filter(Boolean)
    if (!nodes.length) return
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      { rootMargin: '-80px 0px -65% 0px' },
    )
    nodes.forEach(node => observer.observe(node))
    return () => observer.disconnect()
  }, [ids])

  return active
}

export default function BlogPost() {
  const { slug } = useParams()
  const post = getPost(slug)
  const navigate = useNavigate()
  const articleRef = useRef(null)

  const html = useMemo(() => (post ? renderMarkdown(post.body) : ''), [post])
  const headingIds = useMemo(() => post?.headings.map(h => h.id) ?? [], [post])
  const activeId = useActiveHeading(headingIds)

  if (!post) return <NotFound />

  const related = getRelatedPosts(post)
  const { newer, older } = getAdjacentPosts(post)

  // Internal links inside Markdown (e.g. /app) should use the router, not reload the page.
  const onArticleClick = e => {
    const link = e.target.closest('a')
    const href = link?.getAttribute('href')
    if (href?.startsWith('/') && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault()
      navigate(href)
    }
  }

  return (
    <>
      <title>{`${post.title} · Sumud AI`}</title>
      <meta name="description" content={post.excerpt} />
      <ReadingProgress targetRef={articleRef} />

      <Container as="header" className="pt-12 md:pt-16">
        <Link to="/blog" className="inline-flex h-9 items-center gap-1.5 text-[14px] font-medium text-fg-2 no-underline hover:text-fg">
          <ArrowLeft size={16} aria-hidden="true" /> All posts
        </Link>

        <div className="mx-auto mt-10 max-w-[760px] text-center">
          <Link to={`/blog?category=${encodeURIComponent(post.category)}`} className="t-label no-underline hover:text-fg">
            {post.category}
          </Link>
          <h1 className="t-display mt-4 text-[clamp(2.25rem,1.5rem+3.2vw,4rem)]">{post.title}</h1>
          <p className="t-lead mx-auto mt-5 max-w-[36rem]">{post.excerpt}</p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-fg text-[14px] font-semibold text-white" aria-hidden="true">
              {post.author.replace(/^The\s+/i, '').charAt(0)}
            </span>
            <div className="text-left">
              <p className="text-[14px] font-semibold text-fg">{post.author}</p>
              <PostMeta post={post} />
            </div>
          </div>
        </div>

        <PostCover category={post.category} className="mx-auto mt-12 aspect-[16/9] max-w-[1040px] md:aspect-[21/9]" />
      </Container>

      <Container className="py-16 md:py-20">
        <div className="mx-auto grid max-w-[1040px] gap-12 lg:grid-cols-[200px_1fr]">
          {post.headings.length > 1 && (
            <nav aria-label="On this page" className="hidden lg:block">
              <div className="sticky top-[calc(var(--nav-h)+32px)]">
                <p className="t-label mb-3">On this page</p>
                <ul className="space-y-1 border-l border-hairline">
                  {post.headings.map(h => (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        aria-current={activeId === h.id ? 'location' : undefined}
                        className={`-ml-px block border-l py-1.5 pl-4 text-[13.5px] leading-snug no-underline transition-colors ${
                          activeId === h.id ? 'border-fg font-medium text-fg' : 'border-transparent text-fg-3 hover:text-fg'
                        }`}
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>
          )}

          <article
            ref={articleRef}
            onClick={onArticleClick}
            className={`prose-sumud ${post.headings.length > 1 ? '' : 'lg:col-span-2 lg:mx-auto'}`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      </Container>

      {/* Try it, then keep reading */}
      <Container className="pb-16">
        <div className="mx-auto max-w-[1040px]">
          <div className="card-sunken flex flex-col items-start justify-between gap-6 p-8 md:flex-row md:items-center md:p-10">
            <div>
              <p className="t-display t-h3">See your own fit score.</p>
              <p className="mt-1.5 text-[15px] text-fg-2">Upload your CV once, then paste any job post.</p>
            </div>
            <Button to="/app/settings" arrow>Start with your CV</Button>
          </div>

          {(newer || older) && (
            <nav aria-label="More posts" className="mt-10 grid gap-4 sm:grid-cols-2">
              {older ? (
                <Link to={`/blog/${older.slug}`} className="card group flex flex-col gap-1 p-6 no-underline">
                  <span className="flex items-center gap-1.5 text-[13px] text-fg-3"><ArrowLeft size={14} aria-hidden="true" /> Previous</span>
                  <span className="text-[16px] font-semibold text-fg group-hover:underline group-hover:underline-offset-4">{older.title}</span>
                </Link>
              ) : <span />}
              {newer && (
                <Link to={`/blog/${newer.slug}`} className="card group flex flex-col items-end gap-1 p-6 text-right no-underline">
                  <span className="flex items-center gap-1.5 text-[13px] text-fg-3">Next <ArrowRight size={14} aria-hidden="true" /></span>
                  <span className="text-[16px] font-semibold text-fg group-hover:underline group-hover:underline-offset-4">{newer.title}</span>
                </Link>
              )}
            </nav>
          )}
        </div>
      </Container>

      {related.length > 0 && (
        <section className="border-t border-hairline py-20 md:py-24">
          <Container>
            <h2 className="t-display t-h3 mb-10">Keep reading</h2>
            <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {related.map(p => (
                <li key={p.slug}>
                  <PostCard post={p} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}
    </>
  )
}
