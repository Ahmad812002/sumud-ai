import { useMemo } from 'react'
import Field from '../ui/Field'
import { ACCENTS, TEMPLATES } from '../../lib/letterTemplates'

const FONTS = { helvetica: 'Helvetica, Arial, "Liberation Sans", sans-serif', times: 'Times, "Times New Roman", "Liberation Serif", serif' }
const PT = 0.3528

/** Draws the same steps as the PDF. textLength keeps every line as wide as it will be on paper, whatever font is installed. */
function Sheet({ steps, label }) {
  return (
    <svg viewBox="0 0 210 297" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className="letter-sheet">
      <rect width="210" height="297" fill="#fff" />
      {steps.map((step, i) => (step.type === 'box' ? (
        <rect key={i} x={step.x} y={step.y} width={step.width} height={step.height} fill={step.color} />
      ) : (
        <text
          key={i} x={step.x} y={step.y} fill={step.color} fontSize={step.size * PT} fontWeight={step.bold ? 700 : 400}
          fontFamily={FONTS[step.font]} textLength={step.width || undefined} lengthAdjust="spacingAndGlyphs"
        >
          {step.text}
        </text>
      )))}
    </svg>
  )
}

const SAMPLE = {
  text: `${'Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore. '.repeat(3)}\n\n${'Ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo. '.repeat(4)}\n\nKind regards,\nA. Name`,
  subject: 'Application',
  to: 'Company\nStreet 1\n10115 City',
}
const SAMPLE_SENDER = { name: 'A. Name', address: 'Street 1\n10115 City', phone: '030 123456', email: 'name@example.com', link: '' }

function TemplatePicker({ kit, value, accent, onChange }) {
  const samples = useMemo(
    () => TEMPLATES.map(({ id }) => kit.layoutLetter(SAMPLE, { ...SAMPLE_SENDER, accent }, id).pages[0]),
    [kit, accent],
  )
  return (
    <fieldset>
      <legend className="text-[14.5px] font-semibold text-fg">Design</legend>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TEMPLATES.map((template, i) => (
          <label key={template.id} className="theme-option p-2">
            <input type="radio" name="letter-template" className="sr-only" checked={value === template.id} onChange={() => onChange(template.id)} />
            <Sheet steps={samples[i]} />
            <span className="mt-2 block px-1 text-[14px] font-semibold text-fg">{template.name}</span>
            <span className="block px-1 pb-1 text-[13px] leading-snug text-fg-3">{template.note}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Everything about how the letter looks. Changes save as they are made. */
export default function LetterDesign({ kit, layout, template, details, onDetails, to, onTo, subject, onSubject }) {
  const own = key => ({ className: 'field h-12 px-4', value: details[key], onChange: e => onDetails({ [key]: e.target.value }) })
  const pages = layout.pages.length

  return (
    <div className="mt-5 space-y-8">
      <TemplatePicker kit={kit} value={template} accent={details.accent} onChange={id => onDetails({ template: id })} />

      <fieldset>
        <legend className="text-[14.5px] font-semibold text-fg">Colour</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {ACCENTS.map(({ id, name, color }) => (
            <label key={id} className="pill inline-flex cursor-pointer items-center gap-2 has-checked:text-fg has-checked:shadow-[inset_0_0_0_2px_var(--accent)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
              <input type="radio" name="letter-accent" className="sr-only" checked={details.accent === id} onChange={() => onDetails({ accent: id })} />
              <span className="h-3.5 w-3.5 rounded-full shadow-[0_0_0_1.5px_var(--surface)]" style={{ background: color }} aria-hidden="true" />
              {name}
            </label>
          ))}
        </div>
      </fieldset>

      <section aria-label="Preview">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[14.5px] font-semibold text-fg">Preview</h3>
          <p role="status" className="text-[13.5px] text-fg-3">{pages === 1 ? 'Fits on one page' : `${pages} pages. One is easier to read.`}</p>
        </div>
        {!layout.complete && (
          <p className="mt-3 rounded-[var(--r-sm)] bg-accent-soft px-4 py-3 text-[14px] leading-snug text-fg">
            The PDF can’t show some of these characters, so they were replaced. Copy the text into your own document to keep them.
          </p>
        )}
        <div className="mt-3 space-y-4 rounded-[var(--r-md)] bg-sunken p-3 sm:p-6">
          {layout.pages.map((steps, i) => <Sheet key={i} steps={steps} label={`Page ${i + 1} of ${pages}. The text is the same as in the Text tab.`} />)}
        </div>
      </section>

      <fieldset>
        <legend className="text-[14.5px] font-semibold text-fg">Your details</legend>
        <p className="mt-1 text-[13.5px] text-fg-3">Used for every letter and kept in this browser only. Leave out what you don’t want to show.</p>
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Name">{field => <input {...field} {...own('name')} autoComplete="name" />}</Field>
          <Field label="Phone">{field => <input {...field} {...own('phone')} type="tel" autoComplete="tel" />}</Field>
          <Field label="Email">{field => <input {...field} {...own('email')} type="email" autoComplete="email" />}</Field>
          <Field label="Website or LinkedIn">{field => <input {...field} {...own('link')} />}</Field>
          <Field label="Address" className="sm:col-span-2">
            {field => <textarea {...field} {...own('address')} rows={2} placeholder={'Street and number\nPostcode and city'} className="field resize-none px-4 py-3 leading-relaxed" />}
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-[14.5px] font-semibold text-fg">This letter</legend>
        <div className="mt-4 space-y-5">
          <Field label="Subject">{field => <input {...field} className="field h-12 px-4" value={subject} onChange={e => onSubject(e.target.value)} />}</Field>
          <Field label="Sent to" hint="Company, contact person and address, one per line.">
            {field => <textarea {...field} rows={4} className="field resize-y px-4 py-3 leading-relaxed" value={to} onChange={e => onTo(e.target.value)} />}
          </Field>
        </div>
      </fieldset>
    </div>
  )
}
