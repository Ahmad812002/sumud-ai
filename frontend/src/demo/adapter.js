import { evidenceFor, matchJob } from './matcher'
import { CV, PERSON } from './sample'

/** Stands in for the backend in the demo workspace: same paths, same shapes, same error codes. */

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

let documents = [
  { id: 'cv', name: 'Lina_Haddad_CV.pdf', type: 'cv', pieces: 9 },
  { id: 'letter', name: 'Cover_letter_2025.docx', type: 'document', pieces: 6 },
  { id: 'project', name: 'Checkout_rebuild.md', type: 'document', pieces: 14 },
]
let preferences = 'Berlin or remote, full-time, product teams that care about quality. No agencies.'

const problem = (status, code, detail) => ({ status, data: { code, detail } })

function score({ job_description: text }) {
  const result = matchJob(text)
  if (!result) {
    return problem(422, 'INVALID_INPUT', 'The demo only recognises common tech skills, and found too few in this text. Try one of the sample posts.')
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
      profile_chunks: CV.flatMap(s => s.lines).map(line => ({ document: line.text, distance: 0.4, metadata: { source: documents[0]?.name } })),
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
      opening: `Dear ${company ?? 'hiring'} team,\n\nLast year I ${lower(proof[0] ?? 'shipped a product end to end')}. Your post describes the same kind of work, which is why I am writing.`,
      middle: `Three things from the past four years match what you ask for. I ${lower(proof[1] ?? 'built interfaces people rely on')}. I ${lower(proof[2] ?? 'worked closely with designers')}. And I ${lower(proof[3] ?? 'kept quality high under pressure')}.`,
      soft_skills: 'I like working next to designers rather than after them, and I write things down so the next person has an easier time.',
      closing: `I would be glad to walk you through that work in a call. I am based in ${PERSON.place} and can start within four weeks.\n\nKind regards,\n${PERSON.name}`,
    },
  }
}

async function cvFile() {
  if (!documents.some(d => d.type === 'cv')) return problem(404, 'DOCUMENT_NOT_FOUND', 'You have not uploaded a CV yet')
  const { default: JsPDF } = await import('jspdf')
  const doc = new JsPDF({ unit: 'mm', format: 'a4' })
  let y = 30
  const line = (text, size, style, gap) => {
    doc.setFont('helvetica', style).setFontSize(size)
    doc.text(text, 22, y)
    y += gap
  }
  line(PERSON.name, 24, 'bold', 8)
  line(`${PERSON.role}, ${PERSON.place}`, 12, 'normal', 16)
  for (const section of CV) {
    line(section.heading, 13, 'bold', 8)
    section.lines.forEach(l => line(l.text, 11, 'normal', 7))
    y += 6
  }
  line('Sample CV. Lina is not a real person.', 9, 'italic', 0)
  return { status: 200, data: doc.output('blob') }
}

function add(file, type) {
  if (documents.some(d => d.name === file.name)) return problem(409, 'DUPLICATE_DOCUMENT', `${file.name} is already in your documents`)
  const entry = { id: crypto.randomUUID(), name: file.name, type, pieces: Math.max(1, Math.round(file.size / 4000)) }
  documents = [entry, ...documents.filter(d => type !== 'cv' || d.type !== 'cv')]
  return { status: 201, data: { id: entry.id, file_name: file.name, chunks_stored: entry.pieces, message: 'Document ingested successfully' } }
}

const routes = {
  'post /scorer': [1600, score],
  'post /cover_letter': [1800, letter],
  'get /get_preferences': [250, () => ({ status: 200, data: { preferences } })],
  'post /upsert_preferences': [400, body => ((preferences = body.preferences), { status: 200, data: { status: 'success', preferences } })],
  'get /documents': [300, () => ({ status: 200, data: documents })],
  'get /cv_file': [300, cvFile],
  'post /ingest_document': [1000, body => add(body.get('file'), 'document')],
  'post /upload_cv': [1000, body => add(body.get('file'), 'cv')],
  'post /signout': [0, () => ({ status: 204, data: null })],
}

export async function demoAdapter(config) {
  const [delay, handler] = config.url.startsWith('/documents/')
    ? [300, () => ((documents = documents.filter(d => d.id !== config.url.split('/').pop())), { status: 204, data: null })]
    : routes[`${config.method} ${config.url}`]
  await wait(delay)
  config.signal?.throwIfAborted()
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
  const response = { headers: {}, config, ...(await handler(body)) }
  if (response.status >= 400) throw Object.assign(new Error('Demo error'), { response, config })
  return response
}
