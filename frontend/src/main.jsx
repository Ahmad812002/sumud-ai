import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { emailLinkTarget } from './auth/emailLink'

// Coming back from the confirmation email: clear the tokens from the address and the history before anything renders.
const target = emailLinkTarget(window.location)
if (target) window.history.replaceState(null, '', target)

createRoot(document.getElementById('root')).render(
  // removing StricMode to stop double calls, but it must be there when deploying (it catches real bugs)
    <App />
)
