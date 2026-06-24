import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { LogoIcon } from '../components/Logo'

type Mode = 'login' | 'signup'

export default function Auth() {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError('')
    if (mode === 'signup') {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) setError(error.message)
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    }
    setLoading(false)
  }

  function switchMode(m: Mode) { setMode(m); setError('') }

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
        <div className="auth-tabs">
          <button className={`auth-tab${mode === 'login' ? ' active' : ''}`} onClick={() => switchMode('login')}>Sign in</button>
          <button className={`auth-tab${mode === 'signup' ? ' active' : ''}`} onClick={() => switchMode('signup')}>Create account</button>
        </div>

        <div className="auth-heading">{mode === 'login' ? 'Welcome back' : 'Get started'}</div>
        <div className="auth-sub">{mode === 'login' ? 'Access your personal health OS.' : 'Start tracking your lifestyle today.'}</div>

        {error && <div className="status-msg error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label className="label">Email address</label>
            <div className="input-icon-wrap">
              <span className="input-icon">@</span>
              <input type="email" required placeholder="name@domain.com" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label className="label">Password</label>
            <div className="input-icon-wrap">
              <span className="input-icon">🔒</span>
              <input type="password" required minLength={6} placeholder="min. 6 characters" value={password} onChange={e => setPassword(e.target.value)} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-full" style={{ marginTop: 8 }} disabled={loading}>
            {loading
              ? <><span className="spinner" /> {mode === 'login' ? 'Signing in…' : 'Creating account…'}</>
              : mode === 'login' ? 'Continue to Trackly' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  )
}
