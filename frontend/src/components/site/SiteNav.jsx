import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import Wordmark from '../ui/Wordmark'
import Button from '../ui/Button'
import { Container } from '../ui/Layout'

const siteLinks = [
  { label: 'Product', to: '/#features' },
  { label: 'How it works', to: '/#how-it-works' },
  { label: 'Blog', to: '/blog' },
  { label: 'About', to: '/about' },
]

// Hash links (/#features) all share the "/" path, so only page links get an active state.
const linkFor = to => (to.includes('#') ? Link : NavLink)

export default function SiteNav() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef(null)

  // The bar gains a frosted background once content starts to slide under it.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile menu on Escape; links close it when tapped.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = e => {
      if (e.key !== 'Escape') return
      setMenuOpen(false)
      menuButtonRef.current?.focus() // focus would otherwise fall to <body> when the menu unmounts
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header className="site-nav" data-scrolled={scrolled || menuOpen}>
      <Container className="grid h-full grid-cols-[1fr_auto_1fr] items-center gap-6">
        <Wordmark className="justify-self-start" />

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {siteLinks.map(link => {
            const Item = linkFor(link.to)
            return (
              <Item key={link.to} to={link.to} className="nav-link-site">
                {link.label}
              </Item>
            )
          })}
        </nav>

        <div className="col-start-3 flex items-center gap-2 justify-self-end">
          <Button to="/app" size="sm" className="hidden sm:inline-flex">
            Open app
          </Button>
          <button
            ref={menuButtonRef}
            type="button"
            className="grid h-11 w-11 place-items-center rounded-[var(--r-md)] text-fg md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen(open => !open)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </Container>

      {menuOpen && (
        <nav id="mobile-menu" aria-label="Main" className="mobile-menu md:hidden">
          <ul className="flex flex-col">
            {siteLinks.map(link => {
              const Item = linkFor(link.to)
              return (
                <li key={link.to}>
                  <Item
                    to={link.to}
                    onClick={() => setMenuOpen(false)}
                    className="flex h-14 items-center border-b border-hairline text-[17px] font-medium text-fg no-underline"
                  >
                    {link.label}
                  </Item>
                </li>
              )
            })}
          </ul>
          <Button to="/app" size="lg" className="mt-6 w-full" onClick={() => setMenuOpen(false)}>
            Open app
          </Button>
        </nav>
      )}
    </header>
  )
}
