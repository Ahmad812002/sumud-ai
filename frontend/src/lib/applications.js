import { useMemo } from 'react'
import { useStored } from './store'

export const STATUSES = [
  { id: 'saved', label: 'Saved', empty: 'Jobs you want to apply to' },
  { id: 'applied', label: 'Applied', empty: 'Sent, waiting to hear back' },
  { id: 'interview', label: 'Interview', empty: 'Conversations in progress' },
  { id: 'offer', label: 'Offer', empty: 'The good ones' },
  { id: 'closed', label: 'Closed', empty: 'Finished, for any reason' },
]
export const statusLabel = id => STATUSES.find(s => s.id === id)?.label ?? id

export const FOLLOW_UP_DAYS = 10
const DAY = 86_400_000
const NONE = []

export const daysSince = iso => Math.floor((Date.now() - new Date(iso).getTime()) / DAY)

export function ago(iso) {
  const days = daysSince(iso)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 14) return `${days} days ago`
  if (days < 60) return `${Math.round(days / 7)} weeks ago`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Applied a while ago, no answer, and not followed up since. */
export const needsFollowUp = app =>
  app.status === 'applied' && daysSince(app.followedUpAt ?? app.appliedAt) >= FOLLOW_UP_DAYS

/** The interview as a Date while it is still ahead (or was in the last hour), otherwise null. */
export function nextInterview(app) {
  if (app.status !== 'interview' || !app.interviewOn) return null
  const when = new Date(app.interviewOn)
  return when.getTime() > Date.now() - 3_600_000 ? when : null // an unreadable date compares as false
}

export function dayAndTime(date) {
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  const days = Math.round((new Date(date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DAY)
  if (days === 0) return `today at ${time}`
  if (days === 1) return `tomorrow at ${time}`
  return `${date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} at ${time}`
}

/** The first line of a job post is nearly always the title, sometimes "Title at Company". */
export function guessJob(text) {
  const line = text.split('\n').map(l => l.trim()).find(Boolean) ?? ''
  const [, title, company] = line.match(/^(.{3,70}?)\s+(?:at|bei|@|[|·–—-])\s+(.{2,50})$/) ?? []
  if (title) return { title: title.trim(), company: company.replace(/[.,;]$/, '').trim() }
  return { title: line.length <= 80 ? line : '', company: '' }
}

export function moveTo(app, status) {
  if (app.status === status) return app
  const now = new Date().toISOString()
  const sent = status !== 'saved' && status !== 'closed'
  return {
    ...app,
    status,
    movedAt: now,
    appliedAt: app.appliedAt ?? (sent ? now : null),
    // Reached once, kept for good: closing an application doesn't undo the interview.
    interviewAt: app.interviewAt ?? (status === 'interview' || status === 'offer' ? now : null),
  }
}

export function useApplications() {
  const [list, setList] = useStored('applications', NONE)

  return useMemo(
    () => ({
      applications: list,
      sent: list.filter(app => app.appliedAt).length,
      interviews: list.filter(app => app.interviewAt).length,
      followUps: list.filter(needsFollowUp),
      /** Adds a job and returns { app, saved }; saved is false when the browser refused to store it. */
      add(fields) {
        const now = new Date().toISOString()
        const app = {
          id: crypto.randomUUID(), title: '', company: '', url: '', notes: '', status: 'saved',
          createdAt: now, movedAt: now, appliedAt: null, interviewAt: null, ...fields,
        }
        return { app, saved: setList(all => [app, ...all]) }
      },
      update: (id, changes) => setList(all => all.map(app => (app.id === id ? { ...app, ...changes } : app))),
      move: (id, status) => setList(all => all.map(app => (app.id === id ? moveTo(app, status) : app))),
      remove: id => setList(all => all.filter(app => app.id !== id)),
      restore: app => setList(all => (all.some(a => a.id === app.id) ? all : [app, ...all])),
    }),
    [list, setList],
  )
}

/* ---------- Past scores ---------- */

const MAX_SCORES = 20

export function useScores() {
  const [scores, setScores] = useStored('scores', NONE)
  return useMemo(
    () => ({
      scores,
      /** Older scores make room, except those that saved applications still link to (`keep`). */
      addScore: (score, keep = []) => setScores(all => [score, ...all].filter((s, i) => i < MAX_SCORES || keep.includes(s.id))),
      updateScore: (id, changes) => setScores(all => all.map(s => (s.id === id ? { ...s, ...changes } : s))),
      removeScore: id => setScores(all => all.filter(s => s.id !== id)),
    }),
    [scores, setScores],
  )
}
