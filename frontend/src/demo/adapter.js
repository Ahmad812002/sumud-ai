import { evidenceFor, matchJob } from './matcher'
import { CV, PERSON, daysAgo } from './sample'

/** Stands in for the backend in the demo workspace: same paths, same shapes, same error codes. */

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

const CV_FILE = 'Lina_Haddad_CV.pdf'
const row = (id, name, days, fingerprint = id) =>
  ({ id, user_id: 'demo', fingerprint, file_name: name, status: 'ready', created_at: daysAgo(days) })

// Newest first, like the server.
let documents = [
  row('project', 'Checkout_rebuild.md', 6),
  row('letter', 'Cover_letter_2025.docx', 19),
  row('cv', CV_FILE, 21),
]
let preferences = 'Berlin or remote, full-time, product teams that care about quality. No agencies.'

const problem = (status, code, detail) => ({ status, data: { code, detail } })

function score({ job_description: text }) {
  const cv = documents.find(d => d.file_name === CV_FILE)
  if (!cv) {
    return problem(422, 'NO_RELEVANT_DOCUMENTS', 'The demo scores against Lina’s sample CV, and it has been deleted. Reload the page to bring it back.')
  }
  const result = matchJob(text)
  if (!result) {
    return problem(400, 'INVALID_INPUT', 'The demo only recognises common tech skills, and found too few in this text. Try one of the sample posts.')
  }
  const { matches, gaps } = result
  return {
    status: 200,
    data: {
      fit_score: result.score,
      fit_category: result.category,
      matching_points: matches.map(m => (evidenceFor(m.id) ? `${m.label}: ${evidenceFor(m.id)}` : m.label)),
      gaps: gaps.map(g => (g.note ? `${g.label} (${g.note})` : g.label)),
      soft_skills: ['Works closely with design', 'Teaches what she learns', 'Finishes what she starts'],
      reasoning: gaps.length
        ? `The CV covers ${matches.length} of the ${matches.length + gaps.length} things this post asks for. The main one missing is ${gaps[0].label}, so address it openly in the letter.`
        : `The CV has evidence for all ${matches.length} things this post asks for.`,
      profile_chunks: CV.flatMap(s => s.lines).map((line, i) => (
        { distance: 0.3, document: line.text, metadata: { source: CV_FILE, document_id: cv.id, chunk_index: i } }
      )),
    },
  }
}

function letter({ job_description: text, matching_points: points }) {
  const done = new Set(CV[0].lines.map(line => line.text)) // experience only: those lines read as "I did this"
  const proof = [...new Set([...points.map(p => p.split(': ')[1]), ...done])].filter(p => done.has(p))
  const lower = s => s.charAt(0).toLowerCase() + s.slice(1)
  const company = text.split('\n')[0].match(/ at (.+)$/)?.[1]
  return {
    status: 200,
    data: {
      job_title: null,
      company_name: company ?? null,
      plan: [],
      language: 'English',
      address: null,
      opening: `Last year I ${lower(proof[0] ?? 'shipped a product end to end')}. Your post describes the same kind of work, which is why I am writing.`,
      body: [
        `Three things from the past four years match what you ask for. I ${lower(proof[1] ?? 'built interfaces people rely on')}. I ${lower(proof[2] ?? 'worked closely with designers')}. And I ${lower(proof[3] ?? 'kept quality high under pressure')}.`,
        'I like working next to designers rather than after them, and I write things down so the next person has an easier time.',
      ],
      closing: `I would be glad to walk you through that work in a call. I am based in ${PERSON.place} and can start within four weeks.`,
    },
  }
}

async function ingest(body) {
  const file = body.get('file')
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  const fingerprint = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('')
  if (documents.some(d => d.fingerprint === fingerprint)) {
    return problem(409, 'DUPLICATE_DOCUMENT', `${file.name} is already in your documents`)
  }
  const document = row(crypto.randomUUID(), file.name, 0, fingerprint)
  documents = [document, ...documents]
  return { status: 201, data: { document } }
}

function remove(id) {
  if (!documents.some(d => d.id === id)) return problem(404, 'DOCUMENT_NOT_FOUND', 'This document no longer exists.')
  documents = documents.filter(d => d.id !== id)
  return { status: 204, data: null }
}

const routes = {
  'post /scorer': [1600, score],
  'post /cover_letter': [1800, letter],
  'get /get_preferences': [250, () => ({ status: 200, data: { preferences } })],
  'post /upsert_preferences': [400, body => ((preferences = body.preferences), { status: 200, data: { status: 'success', preferences } })],
  'get /get_documents': [300, () => ({ status: 200, data: documents })],
  'post /ingest_document': [1000, ingest],
  'post /signout': [0, () => ({ status: 204, data: null })],
}

export async function demoAdapter(config) {
  const [delay, handler] = config.url.startsWith('/documents/')
    ? [300, () => remove(config.url.split('/').pop())]
    : routes[`${config.method} ${config.url}`]
  await wait(delay)
  config.signal?.throwIfAborted()
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
  const response = { headers: {}, config, ...(await handler(body)) }
  if (response.status >= 400) throw Object.assign(new Error('Demo error'), { response, config })
  return response
}
