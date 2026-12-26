/** The app doesn't know the person's name, so new letters end with this line for them to replace. */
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
export function buildLetter({ opening, body, closing, language, address } = {}) {
  const text = paragraphs([opening, body, closing])
  if (!text.length) return ''
  const { greeting, signOff } = language === 'German' ? FRAMES[address === 'du' ? 'du' : 'Sie'] : FRAMES.english
  return [greeting, ...text, `${signOff}\n${NAME_LINE}`].join('\n\n')
}
