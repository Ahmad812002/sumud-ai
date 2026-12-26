/**
 * Sample data for the demo workspace and the try-it section on the landing page.
 * Lina, her employers and the job posts are invented, and the UI always says so.
 */
export const PERSON = { name: 'Lina Haddad', role: 'Frontend developer', place: 'Berlin' }

/** CV lines. `proves` lists the skills (see matcher.js) that each line is evidence for. */
export const CV = [
  {
    heading: 'Experience',
    lines: [
      { text: 'Rebuilt the checkout of a grocery delivery app in React and TypeScript', proves: ['react', 'typescript', 'javascript'] },
      { text: 'Moved 40 screens onto a shared design system with the design team', proves: ['design-systems', 'figma'] },
      { text: 'Cut product page load time from 4.1 to 1.6 seconds', proves: ['performance'] },
      { text: 'Wrote the accessibility checklist every team now uses', proves: ['accessibility'] },
      { text: 'Mentored two junior developers', proves: ['mentoring'] },
    ],
  },
  {
    heading: 'Tools',
    lines: [
      { text: 'HTML, CSS, GraphQL, REST, Git', proves: ['css', 'graphql', 'rest', 'git'] },
      { text: 'Vitest and Playwright, shipped with GitHub Actions', proves: ['testing', 'cicd'] },
    ],
  },
  {
    heading: 'Languages',
    lines: [{ text: 'Arabic (native), English (C1), German (B1)', proves: ['english', 'german', 'arabic'] }],
  },
]

export const JOB_POSTS = [
  {
    label: 'Frontend role',
    text: `Frontend Engineer at Northwind Studio
Berlin, hybrid, full-time

We're looking for someone to own our customer web app.

You bring:
- 3+ years with React and TypeScript
- A good eye for CSS and a habit of testing your work
- Experience with a design system
- Care for accessibility and performance
- Fluent English. German is a plus.

Nice to have: Next.js, Storybook, GraphQL`,
  },
  {
    label: 'Full-stack role',
    text: `Full-Stack Developer at Harbor Logistics
Hamburg, two days on site

Your profile:
- React and TypeScript on the front, Node.js on the back
- Solid SQL, ideally PostgreSQL
- You've run services with Docker and AWS
- CI/CD is second nature
- German at C1 level, English at work level
- You enjoy mentoring others`,
  },
  {
    label: 'Data role',
    text: `Data Engineer at Fieldnote
Remote within the EU

- Strong Python and SQL
- Pipelines with Airflow and dbt
- AWS and Terraform
- Kubernetes in production
- Clear written English`,
  },
]

export const daysAgo = days => new Date(Date.now() - days * 86_400_000).toISOString()

export function sampleApplications() {
  const make = (id, title, company, status, score, created, applied, interview, extra) => ({
    id, title, company, status, score, url: '', notes: '', createdAt: daysAgo(created),
    movedAt: daysAgo(interview ?? applied ?? created), appliedAt: applied === null ? null : daysAgo(applied),
    interviewAt: interview === null ? null : daysAgo(interview), ...extra,
  })
  return [
    make('d1', 'Frontend Engineer', 'Northwind Studio', 'interview', 88, 12, 11, 2, {
      interviewOn: `${daysAgo(-3).slice(0, 10)}T14:00`,
      notes: 'Second call, with the design lead. Bring the checkout story.',
    }),
    make('d2', 'UI Engineer', 'Papertrail', 'applied', 81, 15, 14, null),
    make('d3', 'React Developer', 'Kite & Co', 'applied', 76, 5, 4, null),
    make('d4', 'Full-Stack Developer', 'Harbor Logistics', 'saved', 54, 1, null, null, { notes: 'They want C1 German. Worth asking how firm that is.' }),
    make('d5', 'Design Systems Engineer', 'Mosaic Health', 'saved', 84, 0, null, null),
    make('d6', 'Web Developer', 'Atelier Nord', 'closed', 69, 33, 31, 20, { notes: 'Friendly no after the first call. They suggested applying again in spring.' }),
    make('d7', 'Frontend Developer', 'Tandem Bank', 'closed', 72, 29, 28, null),
    make('d8', 'Product Engineer', 'Loom & Leaf', 'applied', 79, 3, 2, null),
  ]
}
