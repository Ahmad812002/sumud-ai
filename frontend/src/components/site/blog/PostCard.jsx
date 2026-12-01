import { Link } from 'react-router-dom'
import PostCover from './PostCover'
import { formatDate } from '../../../lib/blog'

export function PostMeta({ post, className = '' }) {
  return (
    <p className={`text-[13px] text-fg-3 ${className}`}>
      <time dateTime={post.date}>{formatDate(post.date)}</time>
      <span aria-hidden="true"> · </span>
      {post.minutes} min read
    </p>
  )
}

/**
 * One link per card (the title), stretched over the whole card with ::after,
 * so screen readers hear one clear link instead of three.
 * layout: 'stack' (grid) | 'wide' (featured, side by side on desktop)
 */
export default function PostCard({ post, layout = 'stack', headingLevel: Heading = 'h3' }) {
  const wide = layout === 'wide'

  return (
    <article className={`group relative ${wide ? 'grid items-center gap-8 md:grid-cols-[1.25fr_1fr] md:gap-12' : 'flex flex-col'}`}>
      <PostCover category={post.category} className={wide ? 'aspect-[16/10]' : 'aspect-[16/10]'} />
      <div className={wide ? '' : 'mt-5'}>
        <p className="t-label">{post.category}</p>
        <Heading className={`t-display mt-2 text-fg ${wide ? 't-h2' : 'text-[22px] leading-tight tracking-[-0.025em]'}`}>
          <Link
            to={`/blog/${post.slug}`}
            className="no-underline after:absolute after:inset-0 after:content-[''] group-hover:underline group-hover:decoration-[1.5px] group-hover:underline-offset-4"
          >
            {post.title}
          </Link>
        </Heading>
        <p className={`mt-3 leading-relaxed text-fg-2 ${wide ? 't-lead' : 'text-[15px]'}`}>{post.excerpt}</p>
        <PostMeta post={post} className="mt-4" />
      </div>
    </article>
  )
}
