import { Link } from 'react-router-dom'
import { Container } from '../ui/Layout'
import TableOfContents from './TableOfContents'
import { formatDate } from '../../lib/blog'
import { LEGAL_LAST_UPDATED } from '../../config/site'

/**
 * Shared shell for Privacy and Terms: plain header, sticky contents on desktop,
 * long-form prose. sections: [{ id, title, body: JSX }]
 */
export default function LegalPage({ label, title, intro, summary, sections, related }) {
  const headings = sections.map(({ id, title }) => ({ id, text: title }))

  return (
    <>
      <Container as="header" className="pb-12 pt-16 md:pb-16 md:pt-24">
        <p className="t-label">{label}</p>
        <h1 className="t-display t-hero mt-5 max-w-[14ch]">{title}</h1>
        <p className="t-lead mt-6 max-w-[40rem]">{intro}</p>
        <p className="mt-6 text-[13px] text-fg-3">
          Last updated <time dateTime={LEGAL_LAST_UPDATED}>{formatDate(LEGAL_LAST_UPDATED)}</time>
        </p>
      </Container>

      <Container className="pb-24 md:pb-32">
        <div className="grid gap-12 border-t border-hairline pt-12 lg:grid-cols-[220px_1fr] lg:gap-16">
          <TableOfContents headings={headings} className="hidden lg:block" />

          <div className="min-w-0">
            {summary && (
              <div className="card-sunken mb-14 max-w-[68ch] p-7 md:p-8">
                <p className="t-label mb-4">The short version</p>
                <ul className="space-y-2.5 text-[16px] leading-relaxed text-fg-2">
                  {summary.map(item => (
                    <li key={item} className="flex gap-3">
                      <span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-green" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="prose-sumud">
              {sections.map(({ id, title, body }) => (
                <section key={id} aria-labelledby={id}>
                  <h2 id={id}>{title}</h2>
                  {body}
                </section>
              ))}
            </div>

            {related && (
              <p className="mt-16 max-w-[68ch] border-t border-hairline pt-8 text-[15px] text-fg-2">
                {related.text}{' '}
                <Link to={related.to} className="font-medium text-fg underline decoration-[1.5px] underline-offset-4">
                  {related.link}
                </Link>
              </p>
            )}
          </div>
        </div>
      </Container>
    </>
  )
}
