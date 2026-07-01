import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import DailyLog from './pages/DailyLog'
import ViewData from './pages/ViewData'
import Settings from './pages/Settings'
import { LogoIcon } from './components/Logo'
import { ToastProvider } from './components/Toast'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const isConfigured =
  supabaseUrl && supabaseKey &&
  !supabaseUrl.includes('your_supabase') &&
  !supabaseKey.includes('your_supabase')

function SetupScreen() {
  return (
    <div className="auth-wrap">
      <div className="auth-logo-row">
        <LogoIcon size={36} />
        <div>
          <div className="auth-logo-name">trackly.</div>
          <div className="auth-logo-sub">Lifestyle OS</div>
        </div>
      </div>
      <div className="auth-card">
        <div className="auth-heading">Setup required</div>
        <div className="auth-sub" style={{ marginBottom: 20 }}>Add your Supabase credentials to get started.</div>
        <pre style={{ background: 'var(--surface-2)', padding: '12px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, overflow: 'auto', marginBottom: 16, border: '1px solid var(--border)', color: 'var(--accent)' }}>
{`VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...`}
        </pre>
        <p style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.7 }}>
          Paste these in <code style={{ background: 'var(--surface-2)', padding: '1px 6px', borderRadius: 4, color: 'var(--primary)' }}>.env.local</code>, run the SQL in <code style={{ background: 'var(--surface-2)', padding: '1px 6px', borderRadius: 4, color: 'var(--primary)' }}>supabase_schema.sql</code>, then restart.
        </p>
      </div>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isConfigured) { setLoading(false); return }
    let unsubscribe = () => {}
    import('./lib/supabase').then(({ supabase }) => {
      supabase.auth.getSession().then(({ data }) => {
        setSession(data.session)
        setLoading(false)
      })
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
      unsubscribe = () => subscription.unsubscribe()
    })
    return () => unsubscribe()
  }, [])

  if (!isConfigured) return <ToastProvider><SetupScreen /></ToastProvider>

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} />
      </div>
    )
  }

  if (!session) return <ToastProvider><Auth /></ToastProvider>

  return (
    <ToastProvider>
      <BrowserRouter>
        <div className="app">
          <nav className="nav">
            <NavLink to="/dashboard" className="nav-logo" style={{ textDecoration: 'none' }}>
              <LogoIcon size={26} />
              <div>
                <div className="nav-logo-text">trackly.</div>
                <span className="nav-logo-sub">Lifestyle OS</span>
              </div>
            </NavLink>
            <NavLink to="/dashboard" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>📈 Dashboard</NavLink>
            <NavLink to="/log" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>📝 Log</NavLink>
            <NavLink to="/data" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>📊 Data</NavLink>
            <NavLink to="/settings" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>⚙️ Settings</NavLink>
            <SignOutButton />
          </nav>

          <main className="main">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/log" element={<DailyLog />} />
              <Route path="/data" element={<ViewData />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </ToastProvider>
  )
}

function SignOutButton() {
  async function signOut() {
    const { supabase } = await import('./lib/supabase')
    await supabase.auth.signOut()
  }
  return (
    <button className="nav-link nav-signout" onClick={signOut}>Sign out</button>
  )
}
