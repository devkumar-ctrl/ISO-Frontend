import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LayoutDashboard, FileText, AlertTriangle, BarChart3, ListChecks, Kanban, FolderOpen, Settings, LogOut, Menu, X, Shield } from 'lucide-react'
import { useState } from 'react'
import { itcLogoUrl } from '../lib/brandAssets.js'

const menuItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/assessment', icon: ListChecks, label: 'Assessment' },
  { path: '/policies', icon: FileText, label: 'Policies' },
  { path: '/risk-register', icon: AlertTriangle, label: 'Risks' },
  { path: '/gap-analysis', icon: BarChart3, label: 'Gap Analysis' },
  { path: '/soa', icon: ListChecks, label: 'SoA' },
  { path: '/tasks', icon: Kanban, label: 'Tasks' },
  { path: '/evidence', icon: FolderOpen, label: 'Evidence' },
  { path: '/settings', icon: Settings, label: 'Settings' },
]

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [logoError, setLogoError] = useState(false)

  return (
    <div className="min-h-screen flex bg-dark-950">
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-dark-800/80 backdrop-blur-xl border-r border-white/5 transform transition-transform lg:relative lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-white/5">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white border border-gray-200 rounded-xl flex items-center justify-center overflow-hidden shadow-sm">
                {!logoError ? (
                  <img
                    src={itcLogoUrl}
                    alt="ITC"
                    className="w-full h-full object-contain p-1"
                    onError={() => setLogoError(true)}
                  />
                ) : (
                  <Shield className="w-5 h-5 text-primary" />
                )}
              </div>
              <div><h1 className="font-bold text-white">ITC ISMS</h1><p className="text-xs text-zinc-500">ISO 27001</p></div>
            </div>
          </div>
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {menuItems.map((item) => (
              <NavLink key={item.path} to={item.path} className={({isActive}) => `flex items-center space-x-3 px-4 py-3 rounded-xl ${isActive ? 'bg-primary/10 text-primary-light' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}>
                <item.icon className="w-5 h-5" /><span className="font-medium">{item.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="p-4 border-t border-white/5">
            <div className="px-4 pb-3 text-xs text-zinc-500 space-x-2">
              <NavLink to="/privacy-policy" className="hover:text-zinc-300">Privacy</NavLink>
              <span>|</span>
              <NavLink to="/cookie-policy" className="hover:text-zinc-300">Cookies</NavLink>
            </div>
            <button onClick={() => { logout(); navigate('/login'); }} className="flex items-center space-x-3 w-full px-4 py-3 rounded-xl text-zinc-400 hover:text-danger hover:bg-danger/10">
              <LogOut className="w-5 h-5" /><span className="font-medium">Logout</span>
            </button>
          </div>
        </div>
      </aside>
      {open && <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setOpen(false)} />}
      <main className="flex-1 flex flex-col min-h-screen">
        <header className="bg-dark-800/50 backdrop-blur-xl border-b border-white/5 px-6 py-4 flex items-center justify-between sticky top-0 z-30">
          <button onClick={() => setOpen(!open)} className="lg:hidden p-2 rounded-lg hover:bg-white/5 text-zinc-400">{open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}</button>
          <div className="ml-auto flex items-center space-x-4">
            <div className="flex items-center space-x-3 bg-dark-700/50 px-4 py-2 rounded-xl border border-white/5">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary-light rounded-lg flex items-center justify-center"><span className="text-white text-sm">{user?.email?.[0]?.toUpperCase() || 'U'}</span></div>
              <div className="hidden sm:block"><p className="text-sm text-white">{user?.email}</p></div>
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </main>
    </div>
  )
}