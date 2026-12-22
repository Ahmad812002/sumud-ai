import { Link } from 'react-router-dom'
import Wordmark from '../ui/Wordmark'
import { Container } from '../ui/Layout'

const columns = [
  {
    title: 'Product',
    links: [
      { label: 'Try it', to: '/#try' },
      { label: 'How it works', to: '/#how-it-works' },
      { label: 'Create account', to: '/signup' },
      { label: 'Sign in', to: '/signin' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', to: '/about' },
      { label: 'Blog', to: '/blog' },
      { label: 'Contact', to: '/contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy', to: '/privacy' },
      { label: 'Terms', to: '/terms' },
      { label: 'MIT License', href: 'https://github.com/Ahmad812002/sumud-ai/blob/main/LICENSE' },
    ],
  },
]

const linkClass = 'text-[14px] text-fg-2 no-underline transition-colors hover:text-fg'

export default function SiteFooter() {
  return (
    <footer className="bg-sunken pb-10 pt-16">
      <Container>
        <div className="grid grid-cols-1 gap-12 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div className="max-w-[300px]">
            <Wordmark />
            <p className="mt-4 text-[14px] leading-relaxed text-fg-2">
              Sumud means steadfastness. Keep going when it is hard, keep applying when it is slow.
            </p>
          </div>

          {columns.map(column => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="t-label mb-4">{column.title}</h2>
              <ul className="space-y-3">
                {column.links.map(link => (
                  <li key={link.label}>
                    {link.href ? (
                      <a href={link.href} className={linkClass} target="_blank" rel="noreferrer">
                        {link.label}
                      </a>
                    ) : (
                      <Link to={link.to} className={linkClass}>
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-hairline pt-6 text-[13px] text-fg-3 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Sumud AI · Open source, MIT license</p>
          <p>Built with Palestinian pride</p>
        </div>
      </Container>
    </footer>
  )
}
