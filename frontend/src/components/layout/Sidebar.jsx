import { Link, NavLink } from 'react-router-dom'
import { ArrowLeft, Briefcase, LayoutDashboard, MessageSquare, Settings } from 'lucide-react'

const navItems = [
  { path: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { path: '/app/scorer', label: 'Job Scorer', icon: Briefcase },
  { path: '/app/chat', label: 'Chat', icon: MessageSquare },
  { path: '/app/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <Link className="brand" to="/app">
        <div className="brand-copy">
          <span className="brand-name">SUMUD AI</span>
          <span className="brand-tag">Career / 001</span>
        </div>
      </Link>
      <p className="nav-label">Workspace</p>
      {/* Used many times a day, so active state switches instantly with no animation. */}
      <nav className="nav-stack" aria-label="Workspace">
        {navItems.map(({ path, label, icon: Icon, end }) => (
          <NavLink
            key={path}
            to={path}
            end={end}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-foot">
        <Link to="/" className="nav-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to site</span>
        </Link>
      </div>
    </aside>
  )
}
