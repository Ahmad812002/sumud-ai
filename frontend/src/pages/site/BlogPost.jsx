import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, ChevronDown, Link2 } from 'lucide-react'
import Button from '../../components/ui/Button'
import { Container } from '../../components/ui/Layout'
import PostCover from '../../components/site/blog/PostCover'
import PostCard, { PostMeta } from '../../components/site/blog/PostCard'
import NotFound from './NotFound'
import TableOfContents from '../../components/site/TableOfContents'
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

function CopyLink() {
  const [state, setState] = useState('idle') // idle | copied | failed
  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), 2500)
    return () => clearTimeout(timer)
  }, [state])
  const copy = () => navigator.clipboard.writeText(location.origin + location.pathname).then(() => setState('copied'), () => setState('failed'))
  return (
    <button type="button" onClick={copy} className="btn btn-secondary btn-sm">
      <span className="inline-flex items-center gap-2">
        {state === 'copied' ? <Check size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
        <span aria-live="polite">{state === 'copied' ? 'Link copied' : state === 'failed' ? 'Copy it from the address bar' : 'Copy link'}</span>
      </span>
    </button>
  )
}

/** What the reader can do next, matched to what they just read about. */
const NEXT_STEPS = {
  'Cover letters': ['Write your next letter from what you’ve done.', 'Add your CV, paste a job post, and edit the draft until it sounds like you.', 'Write a letter'],
  'Job search': ['See which jobs are worth your evening.', 'Add your CV once, then paste any post you’re thinking about.', 'Score a job'],
  'Inside Sumud': ['See your own fit score.', 'Add your CV once, then paste any job post.', 'Start with your CV'],
}

export default function BlogPost() {
  const { slug } = useParams()
  const post = getPost(slug)
  const navigate = useNavigate()
  const articleRef = useRef(null)

  const html = useMemo(() => (post ? renderMarkdown(post.body) : ''), [post])

  if (!post) return <NotFound />

  const related = getRelatedPosts(post)
  const { newer, older } = getAdjacentPosts(post)
  const [nextTitle, nextBody, nextAction] = NEXT_STEPS[post.category] ?? NEXT_STEPS['Inside Sumud']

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
            <span className="grid h-9 w-9 place-items-center rounded-full bg-fg text-[14px] font-semibold text-bg" aria-hidden="true">
              {post.author.replace(/^The\s+/i, '').charAt(0)}
            </span>
            <div className="text-left">
              <p className="text-[14px] font-semibold text-fg">{post.author}</p>
              <PostMeta post={post} />
            </div>
          </div>
          <div className="mt-6 flex justify-center"><CopyLink key={post.slug} /></div>
        </div>

        <PostCover post={post} className="mx-auto mt-12 aspect-[16/9] max-w-[1040px] md:aspect-[21/9]" />
      </Container>

      <Container className="py-16 md:py-20">
        <div className="mx-auto grid grid-cols-1 max-w-[1040px] gap-12 lg:grid-cols-[200px_1fr]">
          {post.headings.length > 1 && (
            <TableOfContents headings={post.headings} className="hidden lg:block" />
          )}

          <div className={`min-w-0 max-w-[68ch] ${post.headings.length > 1 ? '' : 'lg:col-span-2 lg:mx-auto'}`}>
            {post.points.length > 0 && (
              <section aria-labelledby="in-short" className="card-sunken mb-10 p-6 md:p-7">
                <h2 id="in-short" className="text-[15px] font-semibold text-fg">In short</h2>
                <ul className="mt-3 space-y-2.5">
                  {post.points.map(point => (
                    <li key={point} className="flex gap-3 text-[16px] leading-snug text-fg-2">
                      <Check size={17} className="mt-0.5 shrink-0 text-brand-green" aria-hidden="true" /> {point}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {post.headings.length > 1 && (
              <details className="group mb-10 border-y border-hairline lg:hidden">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between py-3 text-[15px] font-semibold text-fg [&::-webkit-details-marker]:hidden">
                  On this page <ChevronDown size={18} className="text-fg-3 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <ul className="pb-4">
                  {post.headings.map(h => <li key={h.id}><a href={`#${h.id}`} className="block py-2 text-[15px] text-fg-2 no-underline hover:text-fg">{h.text}</a></li>)}
                </ul>
              </details>
            )}
            <article ref={articleRef} onClick={onArticleClick} className="prose-sumud" dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        </div>
      </Container>

      {/* Try it, then keep reading */}
      <Container className="pb-16">
        <div className="mx-auto max-w-[1040px]">
          <div className="card-sunken flex flex-col items-start justify-between gap-6 p-8 md:flex-row md:items-center md:p-10">
            <div>
              <p className="t-display t-h3">{nextTitle}</p>
              <p className="mt-1.5 text-[15px] text-fg-2">{nextBody}</p>
            </div>
            <Button to="/signup" arrow>{nextAction}</Button>
          </div>

          {(newer || older) && (
            <nav aria-label="More posts" className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            <ul className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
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
