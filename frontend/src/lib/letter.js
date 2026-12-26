/** Stands in for the person's name until they fill in their details. */
export const NAME_LINE = '[Your name]'

const FRAMES = {
  english: { greeting: 'Dear Hiring Team,', signOff: 'Kind regards,' },
  // No comma after a German sign-off.
  Sie: { greeting: 'Sehr geehrte Damen und Herren,', signOff: 'Mit freundlichen Grüßen' },
  du: { greeting: 'Hallo zusammen,', signOff: 'Viele Grüße' },
}

const paragraphs = parts => parts.flat().filter(part => typeof part === 'string').map(part => part.trim()).filter(Boolean)

/**
 * Turns the answer of POST /cover_letter into the text of the letter. The AI writes the
 * paragraphs; the greeting and the sign-off are added here, to match the language of the job post.
 * Returns '' when the answer holds no text, so a letter is never just a greeting.
 */
export function buildLetter({ opening, body, closing, language, address } = {}, name = '') {
  const text = paragraphs([opening, body, closing])
  if (!text.length) return ''
  const { greeting, signOff } = language === 'German' ? FRAMES[address === 'du' ? 'du' : 'Sie'] : FRAMES.english
  return [greeting, ...text, `${signOff}\n${name.trim() || NAME_LINE}`].join('\n\n')
}

export const isGermanLetter = text => /sehr geehrte|hallo zusammen|grüße/i.test(text)

// The same words as cover_letter_logic.py, so both sides agree on the language of a post.
const GERMAN_WORDS = new Set(['die', 'der', 'das', 'und', 'für', 'sie', 'wir', 'mit', 'von', 'auf', 'suchen', 'stelle', 'kenntnisse', 'erfahrung'])
export const isGermanPost = text => new Set((text ?? '').toLowerCase().match(/[\p{L}\d]+/gu)?.filter(word => GERMAN_WORDS.has(word))).size >= 3

export const defaultSubject = (title, german) =>
  german ? (title ? `Bewerbung als ${title}` : 'Bewerbung') : title ? `Application for ${title}` : 'Application'
