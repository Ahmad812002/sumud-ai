import Button from '../components/ui/Button'

export default function AppNotFound() {
  return (
    <section className="mx-auto flex min-h-[60dvh] max-w-[440px] flex-col items-center justify-center px-6 text-center">
      <title>Page not found · Sumud AI</title>
      <h1 className="t-display text-[30px]">There’s nothing at this address</h1>
      <p className="mt-3 text-[15.5px] leading-relaxed text-fg-2">The link may be old or mistyped. Your data is where you left it.</p>
      <Button to="/app" className="mt-7">Go to Home</Button>
    </section>
  )
}
