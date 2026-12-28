import Button from './Button'
import Dialog from './Dialog'
import { Spinner } from '../app/AppPage'

/** For actions that can't be undone. The button repeats the action, never "OK". */
export default function ConfirmDialog({ title, body, action, busy = false, onConfirm, onClose }) {
  return (
    <Dialog title={title} onClose={busy ? () => {} : onClose} width="440px">
      <div className="px-6 pb-6 pt-2">
        <p className="text-[15px] leading-relaxed text-fg-2">{body}</p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy} aria-busy={busy}>
            {busy && <Spinner />} {action}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
