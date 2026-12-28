import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './theme/ThemeProvider'
import MarketingLayout from './components/site/MarketingLayout'
import ErrorBoundary from './components/feedback/ErrorBoundary'
import Home from './pages/site/Home'
import NotFound from './pages/site/NotFound'

// Visitors to the marketing site never download the app, and the other way round.
const AuthLayout = lazy(() => import('./pages/auth/AuthLayout'))
const SignIn = lazy(() => import('./pages/auth/SignIn'))
const SignUp = lazy(() => import('./pages/auth/SignUp'))

const RequireSession = lazy(() => import('./auth/RequireSession'))
const AppLayout = lazy(() => import('./components/layout/AppLayout'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const JobScorer = lazy(() => import('./pages/JobScorer'))
const Applications = lazy(() => import('./pages/Applications'))
const Chat = lazy(() => import('./pages/Chat'))
const Documents = lazy(() => import('./pages/Documents'))
const Settings = lazy(() => import('./pages/Settings'))
const AppNotFound = lazy(() => import('./pages/AppNotFound'))

const About = lazy(() => import('./pages/site/About'))
const Blog = lazy(() => import('./pages/site/Blog'))
const BlogPost = lazy(() => import('./pages/site/BlogPost'))
const Contact = lazy(() => import('./pages/site/Contact'))
const Privacy = lazy(() => import('./pages/site/Privacy'))
const Terms = lazy(() => import('./pages/site/Terms'))

// Design playground: every theme, landing variant and error state. Left out of production builds.
const Lab = import.meta.env.DEV ? lazy(() => import('./pages/lab/Lab')) : null

const MOVED = { scorer: '/app/scorer', chat: '/app/chat', settings: '/app/settings', login: '/signin', register: '/signup' }

export default function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <BrowserRouter>
          <Suspense fallback={null}>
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

              <Route element={<AuthLayout />}>
                <Route path="signin" element={<SignIn />} />
                <Route path="signup" element={<SignUp />} />
              </Route>

              <Route element={<RequireSession />}>
                <Route path="app" element={<AppLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="scorer" element={<JobScorer />} />
                  <Route path="applications" element={<Applications />} />
                  <Route path="chat" element={<Chat />} />
                  <Route path="documents" element={<Documents />} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="*" element={<AppNotFound />} />
                </Route>
              </Route>

              {Lab && <Route path="lab/*" element={<Lab />} />}
              {Object.entries(MOVED).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ErrorBoundary>
    </ThemeProvider>
  )
}
