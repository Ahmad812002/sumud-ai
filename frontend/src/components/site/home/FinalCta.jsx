import { useNavigate } from 'react-router-dom'
import Button from '../../ui/Button'
import { Container } from '../../ui/Layout'
import OliveTree from '../../olive/OliveTree'
import { startDemo } from '../../../demo/session'

/** The same tree as on the app's home page, after a long search. */
export default function FinalCta() {
  const navigate = useNavigate()
  return (
    <section className="overflow-clip bg-sunken">
      <Container className="grid grid-cols-1 items-end gap-10 pt-20 md:pt-28 lg:grid-cols-2">
        <div className="pb-4 lg:pb-28">
          <h2 className="t-display text-[clamp(2.4rem,1.5rem+3.4vw,4.25rem)]">Every application counts. Watch them grow.</h2>
          <p className="t-lead mt-6 max-w-[30rem]">
            Each one you send becomes a sprig, each interview an olive. This is what 41 applications and 6 interviews look like.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button to="/signup" size="lg">Create your account</Button>
            <Button size="lg" variant="secondary" onClick={() => { startDemo(); navigate('/app') }}>Look around first</Button>
          </div>
        </div>
        <OliveTree sprigs={41} olives={6} className="mx-auto w-full max-w-[600px]" />
      </Container>
    </section>
  )
}
