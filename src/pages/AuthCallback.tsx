// src/pages/AuthCallback.tsx
import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { registrarEventoYEsperar } from '../hooks/useAnalytics'

export default function AuthCallback() {
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        void registrarEventoYEsperar({ evento: 'sesion_iniciada', detalle: 'google' }).then(() => { window.location.href = '/universo' })
        return
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        subscription.unsubscribe()
        void registrarEventoYEsperar({ evento: 'sesion_iniciada', detalle: 'google' }).then(() => { window.location.href = '/universo' })
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#0d0015',
      color: 'white',
      fontSize: 14,
    }}>
      Iniciando sesión...
    </div>
  )
}