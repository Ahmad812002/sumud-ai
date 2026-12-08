import Button from '../../ui/Button'
import Reveal from '../../ui/Reveal'
import { Container } from '../../ui/Layout'
import PostCard from '../blog/PostCard'
import { getAllPosts } from '../../../lib/blog'

export default function BlogTeaser() {
  const posts = getAllPosts().slice(0, 3)
  if (!posts.length) return null

  return (
    <section className="border-t border-hairline py-24 md:py-32">
      <Container>
        <div className="mb-14 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[640px]">
            <p className="t-label mb-4">From the blog</p>
            <h2 className="t-display t-h2">Notes on applying, and on building Sumud.</h2>
          </div>
          <Button to="/blog" variant="secondary" arrow>
            All posts
          </Button>
        </div>
        <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, i) => (
            <Reveal as="li" key={post.slug} delay={i * 60}>
              <PostCard post={post} />
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  )
}
