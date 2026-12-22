import LegalPage from '../../components/site/LegalPage'
import { CONTACT_EMAIL, GITHUB_URL } from '../../config/site'

/*
 * Every statement here describes what the current code actually does.
 * When data handling changes, update this page in the same pull request,
 * and bump LEGAL_LAST_UPDATED in src/config/site.js.
 */

const summary = [
  'We only collect what Sumud needs to work: your account email, the documents you upload, and what you type into it.',
  'We do not sell your documents, show them to advertisers, or use them to train anything.',
  'Sumud is an early version. Accounts on the same installation share one document store for now, so please use sample files until that changes.',
  'To work, Sumud sends pieces of your documents to a small number of providers, listed below.',
  'No ads, no analytics, no tracking cookies.',
  'The code is open source, so every claim on this page can be checked.',
]

const providers = [
  ['Supabase', 'Accounts and saved preferences', 'Your email address, password and job preferences'],
  ['Chroma Cloud', 'Stores the searchable index of your documents', 'Pieces of your document text and the file names'],
  ['Nomic', 'Turns text into embeddings so it can be searched', 'Pieces of your documents, the job posts you paste and your chat questions'],
  ['Google Gemini', 'Writes scores, cover letters and chat answers', 'The relevant pieces of your documents, your preferences, the job post or question, and recent messages from the same chat'],
  ['Google Fonts', 'Serves the fonts on this website', 'Your IP address and browser details, as with any web request'],
]

const sections = [
  {
    id: 'what-we-collect',
    title: 'What we collect',
    body: (
      <>
        <p>Sumud collects only what you give it:</p>
        <ul>
          <li><strong>Account details.</strong> Your email address and password when you sign up. Passwords are handled by our authentication provider and are never stored by Sumud in plain text.</li>
          <li><strong>Documents you upload.</strong> CVs, cover letters, project write-ups, certificates and similar files, in PDF, Word, text or Markdown format.</li>
          <li><strong>Your preferences.</strong> What you tell Sumud you want from a job, such as location or working style.</li>
          <li><strong>What you type.</strong> The job posts you paste and the questions you ask in chat.</li>
        </ul>
        <p>We do not collect your location, contacts, or anything from other apps.</p>
      </>
    ),
  },
  {
    id: 'how-documents-are-processed',
    title: 'How your documents are processed',
    body: (
      <>
        <p>When you upload a document:</p>
        <ol>
          <li>The file is saved temporarily while its text is read. The temporary copy is deleted as soon as processing finishes.</li>
          <li>The text is split into small overlapping pieces, and each piece is converted into an embedding (a list of numbers that represents its meaning).</li>
          <li>The pieces and their embeddings are stored in a vector database, so Sumud can find the parts relevant to a job later.</li>
          <li>A copy of the original file is kept so it can be shown back to you, for example as your CV preview.</li>
        </ol>
        <p>
          <strong>One store for everyone, for now.</strong> This early version keeps the pieces from every account on an
          installation in the same database, and a search can find any of them. Separate storage for each account is the
          next change we are making. Until then, please upload sample files only, or run Sumud yourself.
        </p>
        <p>If you upload a file that is already stored, Sumud recognises it and does not store it again. When you upload a new CV, the previous CV and its pieces are replaced.</p>
        <p>When you score a job, ask a question or generate a letter, Sumud searches your pieces for the most relevant ones and sends only those, together with your request, to the language model.</p>
      </>
    ),
  },
  {
    id: 'who-else-processes-your-data',
    title: 'Who else processes your data',
    body: (
      <>
        <p>Sumud relies on these providers. Each receives only what it needs for its part of the work:</p>
        <div className="-mx-1 overflow-x-auto">
          <table>
            <thead>
              <tr><th scope="col">Provider</th><th scope="col">What it does</th><th scope="col">What it receives</th></tr>
            </thead>
            <tbody>
              {providers.map(([name, does, receives]) => (
                <tr key={name}><td><strong>{name}</strong></td><td>{does}</td><td>{receives}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>These providers process data under their own terms and privacy policies. We choose providers that are widely used and well documented, but we cannot control how they operate.</p>
      </>
    ),
  },
  {
    id: 'what-stays-in-your-browser',
    title: 'What stays in your browser',
    body: (
      <>
        <p>These are saved in your browser, on your device only:</p>
        <ul>
          <li><strong>Your sign-in session</strong>, so you don’t have to sign in on every visit. It goes when you sign out, or when you close the tab if you turned off “Keep me signed in”.</li>
          <li><strong>Your applications and scores</strong>, including saved letters and your notes.</li>
          <li><strong>Your theme choice.</strong></li>
          <li><strong>Your chat history</strong>, so a conversation is still there when you come back. You can clear it at any time from the chat screen.</li>
        </ul>
        <p>You can download or clear all of this under Settings. On a shared computer, clear it before you leave: signing out keeps it for your next visit.</p>
        <p>Sumud does not use cookies for tracking, and there are no analytics, advertising or social media scripts on this website or in the app.</p>
      </>
    ),
  },
  {
    id: 'what-we-never-do',
    title: 'What we never do',
    body: (
      <ul>
        <li>Sell your data, or share it with advertisers or recruiters.</li>
        <li>Use your documents to train AI models of our own.</li>
        <li>Write your document text, prompts or AI replies to our logs. Our engineering rules allow only metadata in logs, such as counts and lengths.</li>
      </ul>
    ),
  },
  {
    id: 'deleting-your-data',
    title: 'Deleting your data',
    body: (
      <>
        <p>
          You can delete your CV and any other document on the Documents page. The file and its searchable pieces are
          removed straight away. There is no button to delete a whole account yet. Until there is, email{' '}
          <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Delete my Sumud data')}`}>{CONTACT_EMAIL}</a>{' '}
          from the address you signed up with, and we will delete your account, documents, embeddings and preferences.
        </p>
        <p>Applications, scores and chat history are stored only in your browser, so you can clear them yourself in Settings.</p>
      </>
    ),
  },
  {
    id: 'running-sumud-yourself',
    title: 'Running Sumud yourself',
    body: (
      <p>
        Sumud is open source under the MIT license. If you would rather keep everything in your own hands, you can{' '}
        <a href={GITHUB_URL}>run it yourself</a> with your own API keys and storage. In that case your data goes only
        to the providers you configure, and this policy does not apply to your installation.
      </p>
    ),
  },
  {
    id: 'changes-and-contact',
    title: 'Changes and contact',
    body: (
      <>
        <p>Sumud is in active development. When the way it handles data changes, we will update this page and the date at the top.</p>
        <p>
          Questions about your data? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </>
    ),
  },
]

export default function Privacy() {
  return (
    <>
      <title>Privacy · Sumud AI</title>
      <meta name="description" content="What Sumud collects, how your documents are processed, and who else handles your data." />
      <LegalPage
        title="How Sumud handles your data."
        intro="Sumud works because you trust it with your career documents. This page explains, in plain language, exactly what happens to them."
        summary={summary}
        sections={sections}
        related={{ text: 'Also see the', link: 'Terms of use', to: '/terms' }}
      />
    </>
  )
}
