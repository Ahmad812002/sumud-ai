import { lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './theme/ThemeProvider'
import MarketingLayout from './components/site/MarketingLayout'
import AppLayout from './components/layout/AppLayout'
import Home from './pages/site/Home'
import NotFound from './pages/site/NotFound'

// App pages load on demand, so visitors to the marketing site never download
// the scorer, chat or PDF code.
const Dashboard = lazy(() => import('./pages/Dashboard'))
const JobScorer = lazy(() => import('./pages/JobScorer'))
const Chat = lazy(() => import('./pages/Chat'))
const Settings = lazy(() => import('./pages/Settings'))

// Secondary marketing pages also split out; the Markdown renderer ships only with BlogPost.
const About = lazy(() => import('./pages/site/About'))
const Blog = lazy(() => import('./pages/site/Blog'))
const BlogPost = lazy(() => import('./pages/site/BlogPost'))
const Contact = lazy(() => import('./pages/site/Contact'))
const Privacy = lazy(() => import('./pages/site/Privacy'))
const Terms = lazy(() => import('./pages/site/Terms'))

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MarketingLayout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="blog" element={<Blog />} />
            <Route path="blog/:slug" element={<BlogPost />} />
            <Route path="contact" element={<Contact />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="terms" element={<Terms />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="app" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="scorer" element={<JobScorer />} />
            <Route path="chat" element={<Chat />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Old app URLs from before the site existed keep working. */}
          <Route path="scorer" element={<Navigate to="/app/scorer" replace />} />
          <Route path="chat" element={<Navigate to="/app/chat" replace />} />
          <Route path="settings" element={<Navigate to="/app/settings" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
