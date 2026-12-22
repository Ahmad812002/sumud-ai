import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import OliveBranch from '../../components/olive/OliveBranch'
import Button from '../../components/ui/Button'
import { startDemo } from '../../demo/session'

const CURVE = [[700, 860], [470, 640], [470, 330], [120, 50]]

/**
 * Form on the left, an olive branch on the right. `grown` (0..1) is how much of
 * the branch is out: on sign-up it follows the form as it is filled in.
 * `focusTitle` moves focus to the heading when the page swaps the form for a next step.
 */
export default function AuthPage({ title, intro, grown, focusTitle = false, demoPrompt = 'Not ready to hand over your CV?', children, footer }) {
  const navigate = useNavigate()
  const titleRef = useRef(null)

  useEffect(() => {
    if (focusTitle) titleRef.current.focus()
  }, [focusTitle])

  return (
    <div className="mx-auto grid grid-cols-1 w-full max-w-[1240px] flex-1 items-center gap-10 px-[var(--gutter)] lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <div className="relative z-10 w-full max-w-[420px] justify-self-center py-8 lg:justify-self-start">
        <h1 ref={titleRef} tabIndex={-1} className="t-display outline-none text-[clamp(2.1rem,1.7rem+1.6vw,2.9rem)]">{title}</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-fg-2 [overflow-wrap:anywhere]">{intro}</p>
        <div className="mt-8">{children}</div>
        <p className="mt-7 text-[15px] text-fg-2">{footer}</p>
        <div className="mt-7 border-t border-hairline pt-6">
          <p className="text-[14.5px] text-fg-2">{demoPrompt}</p>
          <Button variant="secondary" className="mt-3" onClick={() => { startDemo(); navigate('/app') }}>
            Look around with sample data
          </Button>
        </div>
      </div>
      <div className="pointer-events-none relative hidden h-full min-h-[560px] lg:block">
        <OliveBranch
          viewBox="0 0 620 700"
          curve={CURVE}
          grown={grown}
          twigs={17}
          size={66}
          reach={190}
          thick={15}
          olives={5}
          seed={23}
          className="absolute inset-0 h-full w-full"
        />
      </div>
    </div>
  )
}
