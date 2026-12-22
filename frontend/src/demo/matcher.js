import { CV } from './sample'

/**
 * A small keyword matcher that runs in the browser. It powers the demo and the
 * try-it section, where no documents are sent anywhere. The real scorer reads
 * meaning with a language model; this one only finds words, and the UI says so.
 */
const SKILLS = [
  ['react', 'React', /\breact(?!\s*native)(\.js)?\b/i, 3],
  ['typescript', 'TypeScript', /\btypescript\b/i, 3],
  ['javascript', 'JavaScript', /\bjavascript\b/i, 2],
  ['css', 'HTML and CSS', /\b(css|html|tailwind|sass)\b/i, 2],
  ['design-systems', 'Design systems', /\b(design[- ]systems?|storybook|component librar(y|ies))\b/i, 2],
  ['accessibility', 'Accessibility', /\b(accessib\w+|wcag|a11y|barrierefrei\w*)\b/i, 2],
  ['performance', 'Web performance', /\b(performance|core web vitals)\b/i, 1],
  ['testing', 'Automated testing', /\b(test(s|ing)?|vitest|jest|playwright|cypress)\b/i, 2],
  ['graphql', 'GraphQL', /\bgraphql\b/i, 1],
  ['rest', 'REST APIs', /\brest(ful)?\b(?= api|,|\.|$)/im, 1],
  ['git', 'Git', /\bgit\b/i, 1],
  ['cicd', 'CI/CD', /\b(ci\/?cd|continuous (integration|delivery)|github actions)\b/i, 1],
  ['figma', 'Figma', /\bfigma\b/i, 1],
  ['mentoring', 'Mentoring', /\b(mentor\w*|coach\w*)\b/i, 1],
  ['english', 'English', /\b(english|englisch\w*)\b/i, 1],
  ['arabic', 'Arabic', /\b(arabic|arabisch\w*)\b/i, 1],
  ['node', 'Node.js', /\bnode(\.?js)?\b/i, 3],
  ['nextjs', 'Next.js', /\bnext\.?js\b/i, 1],
  ['vue', 'Vue', /\bvue(\.?js)?\b/i, 3],
  ['angular', 'Angular', /\bangular\b/i, 3],
  ['python', 'Python', /\bpython\b/i, 3],
  ['java', 'Java', /\bjava\b(?!script)/i, 3],
  ['php', 'PHP', /\bphp\b/i, 3],
  ['csharp', 'C# and .NET', /(\bc#|\.net\b)/i, 3],
  ['go', 'Go', /\bgolang\b|\bGo\b(?=[,.]| and)/, 3],
  ['sql', 'SQL', /\b(sql|postgres\w*|mysql)\b/i, 2],
  ['docker', 'Docker', /\bdocker\b/i, 1],
  ['kubernetes', 'Kubernetes', /\b(kubernetes|k8s)\b/i, 2],
  ['aws', 'Cloud (AWS, Azure, GCP)', /\b(aws|azure|gcp|google cloud)\b/i, 2],
  ['terraform', 'Terraform', /\bterraform\b/i, 1],
  ['pipelines', 'Data pipelines', /\b(airflow|dbt|spark|etl)\b/i, 2],
  ['native', 'React Native or mobile', /\b(react native|swift|kotlin|flutter)\b/i, 3],
  ['management', 'Managing a team', /\b(people management|line manage\w*|team lead|teamleitung)\b/i, 2],
]

const GERMAN = /\b(german|deutsch\w*)\b/i
const STRONG_GERMAN = /\b(german|deutsch\w*)\b[^\n.]{0,40}\b(c1|c2|fluent|native|flie(ß|ss)end|verhandlungssicher\w*)|\b(c1|c2|fluent|native|flie(ß|ss)ende?s?|verhandlungssichere?s?)\b[^\n.]{0,20}\b(german|deutsch\w*)/i

const known = new Set(CV.flatMap(section => section.lines.flatMap(line => line.proves)))

/** @returns null when the text names too little to judge, otherwise { score, category, matches, gaps } */
export function matchJob(text) {
  const found = SKILLS.filter(([, , pattern]) => pattern.test(text)).map(([id, label, , weight]) => ({ id, label, weight, has: known.has(id) }))

  if (STRONG_GERMAN.test(text)) found.push({ id: 'german-c1', label: 'German at C1', weight: 2, has: false, note: 'the CV shows B1' })
  else if (GERMAN.test(text)) found.push({ id: 'german', label: 'German', weight: 1, has: true })

  if (found.length < 3) return null

  const total = found.reduce((sum, s) => sum + s.weight, 0)
  const covered = found.reduce((sum, s) => sum + (s.has ? s.weight : 0), 0)
  const score = Math.min(96, Math.round((covered / total) * 100))
  const gaps = found.filter(s => !s.has)
  return {
    score,
    category: gaps.length === 0 ? 'Meets everything asked' : score >= 90 ? 'Nearly everything asked' : score >= 70 ? 'Minor gaps' : score >= 50 ? 'Notable gaps' : 'A different job',
    matches: found.filter(s => s.has),
    gaps,
  }
}

export const evidenceFor = id => CV.flatMap(s => s.lines).find(line => line.proves.includes(id))?.text
