import { jsPDF as JsPDF } from 'jspdf'
import { ACCENTS } from '../lib/letterTemplates'
import { isGermanLetter } from '../lib/letter'

/*
 * Lays a letter out on A4 and draws it. layoutLetter returns plain drawing steps in
 * millimetres, used by both the preview on screen and the PDF, so the two always match.
 * This file goes to an employer, so nothing in it mentions Sumud.
 * The built-in PDF fonts cover Western European text only (cp1252).
 */
const UNSUPPORTED = /[^\n\r\t\u0020-\u007e\u00a0-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/u

/** One missing character would make the library stretch the whole line, so it becomes its base letter or a question mark. */
const printable = text => (text ?? '').normalize('NFC').replace(new RegExp(UNSUPPORTED.source, 'gu'), char => {
  const base = char.normalize('NFKD')[0]
  return UNSUPPORTED.test(base) ? '?' : base
})

export const PAGE = { width: 210, height: 297 }
const PT = 0.3528 // one point in millimetres
const TEXT = '#1c1c1c'
const QUIET = '#5c5c5c'
const SIZES = [11, 10.5, 10] // smaller steps are tried only to keep a letter on one page

const ruler = new JsPDF({ unit: 'mm', format: 'a4' })
const lineHeight = (size, spacing = 1.4) => size * PT * spacing
const linesOf = text => (text ?? '').split('\n').map(line => line.trim()).filter(Boolean)

function tint(hex, amount) {
  const mix = [1, 3, 5].map(i => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * amount))
  return `#${mix.map(n => n.toString(16).padStart(2, '0')).join('')}`
}

/** Collects drawing steps. x is always the left edge of the text, so nothing downstream has to align anything. */
function createPen(family) {
  const pages = [[]]
  const setFont = ({ size = 11, bold = false, font = family }) => {
    ruler.setFont(font, bold ? 'bold' : 'normal').setFontSize(size)
    return { size, bold, font }
  }
  const pen = {
    pages,
    wrap: (text, width, style = {}) => {
      setFont(style)
      return ruler.splitTextToSize(text, width)
    },
    widestWord(text, style) {
      setFont(style)
      return Math.max(...text.split(/\s+/).map(word => ruler.getTextWidth(word)))
    },
    text(text, x, y, { color = TEXT, align = 'left', ...style } = {}) {
      const font = setFont(style)
      const width = ruler.getTextWidth(text)
      pages.at(-1).push({ type: 'text', text, x: align === 'right' ? x - width : x, y, width, color, ...font })
    },
    /** Several lines, wrapped to `width`. Returns the y of the next line. */
    block(lines, x, y, width, { spacing, ...style } = {}) {
      for (const line of lines.flatMap(l => pen.wrap(l, width, style))) {
        pen.text(line, x, y, style)
        y += lineHeight(style.size ?? 11, spacing)
      }
      return y
    },
    box: (x, y, width, height, color) => pages.at(-1).push({ type: 'box', x, y, width, height, color }),
    newPage: () => pages.push([]),
  }
  return pen
}

/*
 * One entry per design: the type family, where the text runs, what is drawn on every
 * page, and a head that draws everything above the subject and returns the subject's y.
 */
const DESIGNS = {
  modern: {
    family: 'helvetica', left: 25, width: 160, top: 28,
    head(pen, { sender, to, date, color }) {
      let y = 30
      if (sender.name) {
        y = pen.block([sender.name], 25, y + 2, 160, { size: 23, bold: true, color, spacing: 1.15 }) - 3
      }
      const contact = [...linesOf(sender.address), sender.phone, sender.email, sender.link].filter(Boolean).join('  ·  ')
      if (contact) y = pen.block([contact], 25, y, 160, { size: 9.5, color: QUIET })
      if (sender.name || contact) {
        pen.box(25, y - 1, 160, 0.5, color)
        y += 12
      }
      pen.text(date, 185, y, { size: 10.5, color: QUIET, align: 'right' })
      return Math.max(pen.block(to, 25, y, 105, { size: 10.5 }), y + 5) + 8
    },
  },
  classic: {
    family: 'times', left: 25, width: 160, top: 28,
    head(pen, { sender, to, date, color }) {
      let y = 28
      if (sender.name) {
        pen.text(sender.name, 185, y, { size: 14, bold: true, color, align: 'right' })
        y += 6
      }
      for (const line of [...linesOf(sender.address), sender.phone, sender.email, sender.link].filter(Boolean)) {
        pen.text(line, 185, y, { size: 10.5, align: 'right' })
        y += lineHeight(10.5, 1.3)
      }
      y = pen.block(to, 25, Math.max(y + 6, 40), 100, { size: 11 }) + 4
      pen.text(date, 185, y, { size: 11, align: 'right' })
      return y + 12
    },
  },
  sidebar: {
    family: 'helvetica', left: 74, width: 116, top: 30,
    everyPage: (pen, { color }) => {
      pen.box(0, 0, 60, PAGE.height, tint(color, 0.12))
      pen.box(0, 0, 2.5, PAGE.height, color)
    },
    head(pen, { sender, to, date, color }) {
      let y = 32
      const size = [18, 16, 14, 12, 10].find(s => pen.widestWord(sender.name, { size: s, bold: true }) <= 43) ?? 9
      if (sender.name) y = pen.block([sender.name], 11, y, 43, { size, bold: true, color, spacing: 1.2 }) + 5
      for (const part of [linesOf(sender.address), linesOf(sender.phone), linesOf(sender.email), linesOf(sender.link)]) {
        if (part.length) y = pen.block(part, 11, y, 43, { size: 9 }) + 2.5
      }
      pen.text(date, 74, 32, { size: 10, color: QUIET })
      return pen.block(to, 74, 44, 116, { size: 10.5 }) + 8
    },
  },
  // DIN 5008, form B: address field 45 mm from the top, information block at 125 mm, fold marks at 105 and 210 mm.
  german: {
    family: 'helvetica', left: 25, width: 165, top: 27, signature: true,
    head(pen, { sender, to, date, color }) {
      for (const [y, length] of [[105, 5], [148.5, 7], [210, 5]]) pen.box(0, y, length, 0.2, '#a8a8a8')
      if (sender.name) pen.text(sender.name, 25, 25, { size: 16, bold: true, color })
      const sentFrom = [sender.name, ...linesOf(sender.address)].filter(Boolean).join(', ')
      if (sentFrom) pen.text(pen.wrap(sentFrom, 80, { size: 7 })[0], 25, 60, { size: 7, color: QUIET })
      const addressEnd = pen.block(to, 25, 66, 80, { size: 10.5, spacing: 1.22 })
      let y = 54
      for (const line of [...linesOf(sender.address), sender.phone, sender.email, sender.link].filter(Boolean)) {
        y = pen.block([line], 125, y, 65, { size: 9.5 })
      }
      pen.text(date, 125, Math.max(y + 3, 66), { size: 9.5 })
      return Math.max(y + 14, addressEnd + 8, 100)
    },
  },
}

const BOTTOM = PAGE.height - 22

function compose(design, content, size) {
  const { left, width, top, family, everyPage, signature } = DESIGNS[design]
  const pen = createPen(family)
  const step = lineHeight(size, 1.45)
  everyPage?.(pen, content)
  let y = DESIGNS[design].head(pen, content)

  const turn = () => {
    pen.newPage()
    everyPage?.(pen, content)
    y = top
  }

  if (content.subject) y = pen.block([content.subject], left, y, width, { size: size + 0.5, bold: true, color: content.color }) + step * 0.7

  content.paragraphs.forEach((paragraph, i) => {
    const lines = pen.wrap(paragraph, width, { size })
    const last = i === content.paragraphs.length - 1
    const gap = last && signature && lines.length > 1 ? step * 2 : 0 // room to sign
    if (last && y + lines.length * step + gap > BOTTOM && y > top) turn() // never leave the name alone on a page
    lines.forEach((line, n) => {
      if (n === 1) y += gap
      if (y > BOTTOM) turn()
      pen.text(line, left, y, { size })
      y += step
    })
    y += step * 0.55
  })
  return pen.pages
}

/**
 * @param letter { text, subject, to } with `to` as lines of text: company, person, address
 * @returns { pages: step[][], complete } complete is false when the fonts lack some of the characters
 */
export function layoutLetter({ text, subject = '', to = '' }, details, design) {
  const locale = isGermanLetter(text) ? 'de-DE' : 'en-GB'
  const content = {
    sender: Object.fromEntries(['name', 'address', 'phone', 'email', 'link'].map(key => [key, printable(details[key]).trim()])),
    to: linesOf(printable(to)),
    subject: printable(subject).trim(),
    color: (ACCENTS.find(a => a.id === details.accent) ?? ACCENTS[0]).color,
    date: new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }),
    paragraphs: printable(text).trim().split(/\n\s*\n/).map(p => p.trim()).filter(Boolean),
  }
  const tries = SIZES.map(size => () => compose(design, content, size))
  let pages = tries[0]()
  for (let i = 1; pages.length > 1 && i < tries.length; i++) {
    const smaller = tries[i]()
    if (smaller.length === 1) pages = smaller
  }
  const everything = [text, subject, to, details.name, details.address, details.phone, details.email, details.link].join('\n')
  return { pages, complete: !UNSUPPORTED.test(everything) }
}

export function downloadLetter({ pages }, company = '') {
  const doc = new JsPDF({ unit: 'mm', format: 'a4' })
  pages.forEach((steps, i) => {
    if (i) doc.addPage()
    for (const step of steps) {
      if (step.type === 'box') doc.setFillColor(step.color).rect(step.x, step.y, step.width, step.height, 'F')
      else doc.setFont(step.font, step.bold ? 'bold' : 'normal').setFontSize(step.size).setTextColor(step.color).text(step.text, step.x, step.y)
    }
  })
  const name = company.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '')
  doc.save(`Cover_letter${name ? `_${name}` : ''}.pdf`)
}
