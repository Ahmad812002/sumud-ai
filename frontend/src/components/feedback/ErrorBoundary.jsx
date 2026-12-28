import { Component } from 'react'
import Button from '../ui/Button'

// After a deploy, an open tab asks for page files that no longer exist.
const isStaleBuild = error => /dynamically imported module|Importing a module script failed|Loading chunk/i.test(error?.message ?? '')

/** Catches a crash in one page, so the navigation around it keeps working. Give it a `key` that changes per route. */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Page crashed', error, info.componentStack)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const stale = isStaleBuild(error)

    return (
      <section role="alert" className="mx-auto flex min-h-[60dvh] max-w-[480px] flex-col items-center justify-center px-6 py-16 text-center">
        <h1 className="t-display text-[30px] leading-tight">{stale ? 'This page couldn’t load' : 'This page ran into a problem'}</h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-fg-2">
          {stale
            ? 'Sumud was updated while this tab was open, or your connection dropped. Reload to continue.'
            : 'Your documents are safe. Reloading usually fixes it.'}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button onClick={() => window.location.reload()}>Reload the page</Button>
          {!stale && <Button href="/contact" variant="secondary">Tell us about it</Button>}
        </div>
      </section>
    )
  }
}
