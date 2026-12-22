import { startSession } from '../services/session'
import { readStored, writeStored } from '../lib/store'
import { sampleApplications } from './sample'

/** Opens the app with sample data. It lasts for this tab and never talks to the server. */
export function startDemo() {
  startSession({ user_id: 'demo', email: 'lina@example.com', demo: true }, false)
  if (!readStored('applications', null)?.length) writeStored('applications', sampleApplications())
}
