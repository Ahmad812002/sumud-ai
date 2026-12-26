/** Hands a text file to the browser's downloads. */
export function saveFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Job titles come from pasted posts, and a cell that starts with one of these would run as a formula.
const cell = value => {
  const text = String(value ?? '')
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`
}

/**
 * Excel splits on a comma or a semicolon depending on the region: where decimals use a comma, it expects
 * semicolons. The byte order mark tells it the text is UTF-8, so umlauts survive.
 */
export function toCsv(rows) {
  const separator = (1.5).toLocaleString(navigator.language).includes(',') ? ';' : ','
  return `\uFEFF${rows.map(row => row.map(cell).join(separator)).join('\r\n')}\r\n`
}

const escapeIcs = text => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')
const icsTime = date => date.toISOString().replace(/[-:]|\.\d{3}/g, '')

/** A one-hour calendar entry with a reminder the day before. */
export function toIcs({ id, title, start, link }) {
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sumud AI//Applications//EN', 'BEGIN:VEVENT',
    `UID:${id}@sumud`, `DTSTAMP:${icsTime(new Date())}`,
    `DTSTART:${icsTime(start)}`, `DTEND:${icsTime(new Date(start.getTime() + 3_600_000))}`,
    `SUMMARY:${escapeIcs(title)}`, ...(link ? [`URL:${link}`] : []),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P1D', `DESCRIPTION:${escapeIcs(title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ]
  // Lines longer than 75 bytes must be folded; 60 characters leaves room for umlauts.
  return `${lines.map(line => line.match(/.{1,60}/gu).join('\r\n ')).join('\r\n')}\r\n`
}
