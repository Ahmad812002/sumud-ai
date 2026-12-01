import Button from '../../components/ui/Button'
import { Container } from '../../components/ui/Layout'

export default function NotFound() {
  return (
    <Container as="section" className="flex min-h-[64dvh] flex-col items-center justify-center py-24 text-center">
      <p className="t-label tnum">Error 404</p>
      <h1 className="t-display t-h2 mt-5 max-w-[16ch]">This page took a different road.</h1>
      <p className="t-lead mt-5 max-w-[30rem]">
        The link may be old, or the page has not been written yet. Keep going from here.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Button to="/" size="lg">Back to home</Button>
        <Button to="/app" size="lg" variant="secondary">Open the app</Button>
      </div>
    </Container>
  )
}
