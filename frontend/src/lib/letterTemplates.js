/** Designs and colours for the letter PDF. The drawing itself is in utils/letterPdf.js, which loads only when needed. */
export const TEMPLATES = [
  { id: 'modern', name: 'Modern', note: 'Your name leads, details on one line' },
  { id: 'classic', name: 'Classic', note: 'Serif type, for traditional companies' },
  { id: 'sidebar', name: 'Sidebar', note: 'Your details in a tinted column' },
  { id: 'german', name: 'German', note: 'Set out to DIN 5008, fits a window envelope' },
]

export const ACCENTS = [
  { id: 'ink', name: 'Ink', color: '#1d2521' },
  { id: 'olive', name: 'Olive', color: '#3d5229' },
  { id: 'blue', name: 'Blue', color: '#1f4e79' },
  { id: 'wine', name: 'Wine', color: '#7a2233' },
]

/** Kept once per account and used for every letter. `template` stays null until someone picks one. */
export const NO_DETAILS = { name: '', email: '', phone: '', address: '', link: '', template: null, accent: 'olive' }

/** German letters start in the German layout; an explicit choice always wins. */
export const templateFor = (details, german) => details.template ?? (german ? 'german' : 'modern')
