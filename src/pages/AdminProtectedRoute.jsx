
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const ADMIN_UID = 'a1367ad4-e505-4716-8bfa-b5c1af2446ae'

export default function AdminProtectedRoute({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!active) return

      setSession(newSession)
      setLoading(false)
    })

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return

      setSession(error ? null : data.session)
      setLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  if (loading) {
    return (
      <main style={{
        minHeight: '100vh',
        background: '#00000C',
        color: '#ffffff',
        display: 'grid',
        placeItems: 'center'
      }}>
        Verifica accesso...
      </main>
    )
  }

  if (!session || session.user.id !== ADMIN_UID) {
    return <Navigate to="/mt-punk" replace />
  }

  return children
}
