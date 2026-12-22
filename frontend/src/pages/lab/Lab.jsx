import { Link, Route, Routes } from 'react-router-dom'
import MarketingLayout from '../../components/site/MarketingLayout'
import ErrorBoundary from '../../components/feedback/ErrorBoundary'
import { Container } from '../../components/ui/Layout'
import ThemePicker from '../../components/ui/ThemePicker'
import Button from '../../components/ui/Button'
import OliveTree from '../../components/olive/OliveTree'
import ScoreRing from '../../components/ui/ScoreRing'
import { scoreTone } from '../../lib/score'
import ClassicHome from './classic/ClassicHome'
import LetterHome from './LetterHome'
import Errors from './Errors'

const PAGES = [
  ['/', 'Landing: Grove', 'The one that is live. Olive branch, try-it section, annotated letter.'],
  ['/lab/letter', 'Landing: The letter', 'The page opens as a letter to the reader.'],
  ['/lab/classic', 'Landing: Before', 'The page as it was, in the new colours.'],
  ['/lab/errors', 'Every error', 'What people see for each thing that can go wrong.'],
]

function Index() {
  return (
    <Container className="py-16">
      <h1 className="t-display t-h2">Design lab</h1>
      <p className="t-lead mt-4 max-w-[36rem]">Only exists while developing. Switch the theme here and open any page to compare.</p>

      <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {PAGES.map(([to, name, note]) => (
          <li key={to}>
            <Link to={to} className="job-card h-full !p-5 no-underline">
              <span className="block text-[16px] font-semibold text-fg">{name}</span>
              <span className="mt-1 block text-[14.5px] text-fg-2">{note}</span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="t-display t-h3 mb-5 mt-16">Themes</h2>
      <ThemePicker />

      <h2 className="t-display t-h3 mb-5 mt-16">The tree as a search goes on</h2>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[[0, 0], [4, 1], [15, 3], [41, 6]].map(([sent, interviews]) => (
          <li key={sent} className="card p-4 text-center text-[14px] text-fg-2">
            <OliveTree sprigs={sent} olives={interviews} className="w-full" />
            <p className="mt-2">{sent} sent, {interviews} interviews</p>
          </li>
        ))}
      </ul>

      <h2 className="t-display t-h3 mb-5 mt-16">Buttons and scores</h2>
      <div className="flex flex-wrap items-center gap-3">
        {['primary', 'secondary', 'ghost', 'danger'].map(variant => <Button key={variant} variant={variant}>{variant}</Button>)}
        <Button disabled>disabled</Button>
        {[92, 74, 58, 31].map(score => <ScoreRing key={score} score={score} active size={72} tone={scoreTone(score)} />)}
      </div>
    </Container>
  )
}

export default function Lab() {
  return (
    <Routes>
      <Route element={<MarketingLayout />}>
        <Route index element={<Index />} />
        <Route path="classic" element={<ClassicHome />} />
        <Route path="letter" element={<LetterHome />} />
        <Route path="errors" element={<Container className="max-w-[900px] py-16"><h1 className="t-display t-h2 mb-12">Every error</h1><ErrorBoundary><Errors /></ErrorBoundary></Container>} />
      </Route>
    </Routes>
  )
}
