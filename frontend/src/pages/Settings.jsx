import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, LogOut, Trash2 } from 'lucide-react'
import AppPage, { Spinner } from '../components/app/AppPage'
import PreferencesForm from '../components/app/PreferencesForm'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import ThemePicker from '../components/ui/ThemePicker'
import { useToast } from '../components/app/toast-context'
import { useSession } from '../auth/useSession'
import { useSignOut } from '../auth/useSignOut'
import { describeError } from '../services/errors'
import { clearStored, exportStored } from '../lib/store'

function Section({ title, body, children }) {
  return (
    <section className="grid grid-cols-1 gap-5 border-t border-hairline py-9 first-of-type:border-0 first-of-type:pt-0 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12">
      <div>
        <h2 className="t-display t-h3">{title}</h2>
        {body && <p className="mt-2 text-[14.5px] leading-relaxed text-fg-2">{body}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

export default function Settings() {
  const { toast } = useToast()
  const navigate = useNavigate()
  const session = useSession()
  const signOut = useSignOut()
  const [busy, setBusy] = useState(false)
  const [clearing, setClearing] = useState(false)

  const signOutEverywhere = async () => {
    setBusy(true)
    try {
      await signOut(true)
    } catch (error) {
      setBusy(false)
      toast({ tone: 'error', title: 'Couldn’t sign out your other devices', description: describeError(error).description })
    }
  }

  const download = () => {
    const file = new Blob([JSON.stringify(exportStored(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(file)
    Object.assign(document.createElement('a'), { href: url, download: 'sumud-data.json' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const clear = () => {
    clearStored()
    setClearing(false)
    toast({ tone: 'success', title: 'Cleared from this browser' })
  }

  return (
    <AppPage title="Settings" width="max-w-[1040px]">
      <Section title="Job preferences" body="Every score weighs the job against these.">
        <PreferencesForm />
      </Section>

      <Section title="Theme" body="Saved in this browser. Switch any time from the palette button.">
        <ThemePicker />
      </Section>

      <Section title="Account">
        {session?.demo ? (
          <>
            <p className="text-[15.5px] leading-relaxed text-fg-2">You’re in the demo, so there’s no account yet. Yours starts empty.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button onClick={() => navigate('/signup')}>Create an account</Button>
              <Button variant="secondary" onClick={() => signOut()}>Leave the demo</Button>
            </div>
          </>
        ) : (
          <>
            <p className="break-words text-[15.5px] text-fg-2">Signed in as <span className="font-semibold text-fg">{session?.email}</span></p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => signOut()}><LogOut aria-hidden="true" /> Sign out</Button>
              <Button variant="ghost" onClick={signOutEverywhere} disabled={busy} aria-busy={busy}>
                {busy && <Spinner />} Sign out on all devices
              </Button>
            </div>
          </>
        )}
      </Section>

      <Section title="Data in this browser" body="Applications, past scores, letters and chat live only here for now. Another device won’t show them.">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={download}><Download aria-hidden="true" /> Download a copy</Button>
          <Button variant="ghost" className="text-brand-red" onClick={() => setClearing(true)}><Trash2 aria-hidden="true" /> Clear it</Button>
        </div>
      </Section>

      {clearing && (
        <ConfirmDialog
          title="Clear data from this browser?"
          body="This removes your applications, past scores, letters and chat. They aren’t stored anywhere else, so they can’t be brought back. Your documents and account stay."
          action="Clear data"
          onConfirm={clear}
          onClose={() => setClearing(false)}
        />
      )}
    </AppPage>
  )
}
