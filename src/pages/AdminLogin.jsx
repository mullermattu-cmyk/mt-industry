
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import './AdminLogin.css'

const ADMIN_UID = 'a1367ad4-e505-4716-8bfa-b5c1af2446ae'

export default function AdminLogin() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()

    setError('')
    setLoading(true)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) {
        setError('Email o password non corretti.')
        return
      }

      if (data.user?.id !== ADMIN_UID) {
        await supabase.auth.signOut()
        setError('Non sei autorizzato ad accedere a quest’area.')
        return
      }

      navigate('/mt-punk/dashboard', { replace: true })

    } catch {
      setError('Errore di connessione. Riprova tra poco.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="admin-login">
      <form className="admin-login-box" onSubmit={handleLogin}>
        <p className="admin-eyebrow">MT INDUSTRY</p>

        <h1>Private Access</h1>

        <p className="admin-subtitle">
          Area amministrativa riservata
        </p>

        <label htmlFor="admin-email">Email</label>
        <input
          id="admin-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email amministratore"
          autoComplete="username"
          required
        />

        <label htmlFor="admin-password">Password</label>
        <input
          id="admin-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          autoComplete="current-password"
          required
        />

        {error && (
          <p role="alert" style={{ color: '#d98b8b', fontSize: '13px' }}>
            {error}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? 'ACCESSO IN CORSO...' : 'ACCEDI'}
        </button>

        <p className="admin-footer">
          MT INDUSTRY · PRIVATE AREA
        </p>
      </form>
    </main>
  )
}
