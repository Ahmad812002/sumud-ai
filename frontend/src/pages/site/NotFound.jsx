import Button from '../../components/ui/Button'
import { Container } from '../../components/ui/Layout'
import OliveBranch from '../../components/olive/OliveBranch'

export default function NotFound() {
  return (
    <Container as="section" className="flex min-h-[64dvh] flex-col items-center justify-center py-24 text-center">
      <title>Page not found · Sumud AI</title>
      <OliveBranch
        viewBox="0 0 320 130"
        curve={[[20, 96], [110, 60], [200, 84], [300, 46]]}
        twigs={5}
        size={34}
        reach={58}
        thick={5}
        olives={0}
        seed={8}
        className="w-[240px]"
      />
      <h1 className="t-display t-h2 mt-8 max-w-[18ch]">This page isn’t here</h1>
      <p className="t-lead mt-5 max-w-[30rem]">
        The link may be old or mistyped.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Button to="/" size="lg">Back to home</Button>
        <Button to="/app" size="lg" variant="secondary">Open the app</Button>
      </div>
    </Container>
  )
}
