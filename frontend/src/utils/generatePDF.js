import JsPDF from 'jspdf'

/*
 * A plain A4 letter: this file goes to an employer, so nothing in it mentions Sumud.
 * The built-in PDF fonts cover Western European text only (cp1252).
 */
const UNSUPPORTED = /[^\n\r\t\u0020-\u007e\u00a0-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/u

const MARGIN = 25
const LINE = 6
const BOTTOM = 297 - MARGIN

export function downloadLetter(text, company = '') {
  const doc = new JsPDF({ unit: 'mm', format: 'a4' })
  const width = doc.internal.pageSize.getWidth() - MARGIN * 2
  let y = MARGIN + 5

  doc.setFont('helvetica', 'normal').setFontSize(11)
  const locale = /sehr geehrte|mit freundlichen grüßen/i.test(text) ? 'de-DE' : 'en-GB'
  const date = new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
  doc.text(date, MARGIN + width, y, { align: 'right' })
  y += LINE * 2.5

  for (const paragraph of text.trim().split(/\n\s*\n/)) {
    for (const line of doc.splitTextToSize(paragraph.trim(), width)) {
      if (y > BOTTOM) {
        doc.addPage()
        y = MARGIN
      }
      doc.text(line, MARGIN, y)
      y += LINE
    }
    y += LINE * 0.7
  }

  const name = company.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '')
  doc.save(`Cover_letter${name ? `_${name}` : ''}.pdf`)
  return { complete: !UNSUPPORTED.test(text) }
}
