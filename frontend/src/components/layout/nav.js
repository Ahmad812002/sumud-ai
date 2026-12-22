import { Briefcase, FileText, House, MessageSquare, ScanSearch, Settings } from 'lucide-react'

export const APP_NAV = [
  { path: '/app', label: 'Home', icon: House, end: true, tab: true },
  { path: '/app/scorer', label: 'Score a job', short: 'Score', icon: ScanSearch, tab: true },
  { path: '/app/applications', label: 'Applications', short: 'Jobs', icon: Briefcase, tab: true },
  { path: '/app/chat', label: 'Chat', icon: MessageSquare, tab: true },
  { path: '/app/documents', label: 'Documents', short: 'Files', icon: FileText, tab: true },
  { path: '/app/settings', label: 'Settings', icon: Settings },
]
