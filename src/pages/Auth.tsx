import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import { supabase } from '../lib/supabase'
import { registrarEvento, registrarEventoYEsperar } from '../hooks/useAnalytics'
import SelectorIdioma from '../components/SelectorIdioma'

const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8980A]'
const CAMPO =
  'mt-2 w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-3.5 text-base text-white outline-none transition focus:border-[#C8980A]'

type ErrorAuth = { message?: string; code?: string; status?: number } | null

// Un fallo de acceso nunca se enseña tal cual (llega en inglés y con detalles técnicos):
// se traduce a una frase para la persona. Supabase informa del motivo en `code`.
function textoDeError(error: NonNullable<ErrorAuth>, registro: boolean): string {
  const codigo = error.code ?? ''
  const mensaje = error.message ?? ''
  if (error.status === 429 || /rate_limit/.test(codigo)) {
    return 'Has hecho varios intentos seguidos. Espera unos minutos e inténtalo de nuevo.'
  }
  if (error.status === 0 || /failed to fetch|network|retryable/i.test(mensaje + codigo)) {
    return 'No hemos podido conectar. Revisa tu conexión e inténtalo de nuevo.'
  }
  if (registro) {
    if (codigo === 'weak_password' || /password/i.test(mensaje)) {
      return 'Elige otra contraseña: más larga o menos común.'
    }
    if (codigo === 'email_address_invalid' || /invalid.*email|email.*invalid/i.test(mensaje)) {
      return 'Ese email no parece válido. Revísalo.'
    }
    return 'No hemos podido crear tu cuenta. Revisa los datos e inténtalo de nuevo.'
  }
  if (codigo === 'email_not_confirmed') {
    return 'Aún no has confirmado tu email. Revisa tu bandeja de entrada.'
  }
  return 'Email o contraseña incorrectos.'
}

function Flecha() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  )
}

function Ojo({ tachado }: { tachado: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {tachado && <path d="M4 4l16 16" />}
    </svg>
  )
}

export default function Auth() {
  const [modo, setModo] = useState<'login' | 'registro'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [verPassword, setVerPassword] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [cargandoGoogle, setCargandoGoogle] = useState(false)
  const [mensaje, setMensaje] = useState('')

  const cambiarModo = (nuevo: 'login' | 'registro') => {
    setModo(nuevo)
    setMensaje('')
  }

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault()
    if (cargando) return
    const correo = email.trim()
    if (!correo || !password) {
      setMensaje('Escribe tu email y tu contraseña.')
      return
    }
    setCargando(true)
    setMensaje('')

    try {
      if (modo === 'registro') {
        const { error } = await supabase.auth.signUp({ email: correo, password })
        if (!error) void registrarEvento({ evento: 'registro_enviado', detalle: 'email' })
        setMensaje(error ? textoDeError(error, true) : 'Revisa tu email para confirmar tu cuenta.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: correo, password })
        if (error) {
          setMensaje(textoDeError(error, false))
        } else {
          await registrarEventoYEsperar({ evento: 'sesion_iniciada', detalle: 'email' })
          window.location.href = '/universo'
        }
      }
    } catch {
      setMensaje('No hemos podido conectar. Revisa tu conexión e inténtalo de nuevo.')
    }
    setCargando(false)
  }

  const loginConGoogle = async () => {
    if (cargandoGoogle) return
    setCargandoGoogle(true)
    setMensaje('')
    void registrarEvento({ evento: 'registro_enviado', detalle: 'google' })
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      })
      // Sin error el navegador ya está yendo a Google: el botón se queda bloqueado hasta que cambie de página
      if (error) {
        setMensaje('No hemos podido conectar con Google. Inténtalo de nuevo.')
        setCargandoGoogle(false)
      }
    } catch {
      setMensaje('No hemos podido conectar con Google. Inténtalo de nuevo.')
      setCargandoGoogle(false)
    }
  }

  const registro = modo === 'registro'

  return (
    <main className="relative isolate min-h-screen overflow-x-clip bg-[#0d0015] text-white md:grid md:grid-cols-2">

      {/* Foto: una banda arriba en el móvil, la mitad izquierda en escritorio */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-[72vh] md:relative md:inset-auto md:z-0 md:col-start-1 md:row-start-1 md:h-auto md:min-h-screen"
      >
        <img
          src="/portada/cielo-720.webp"
          srcSet="/portada/cielo-720.webp 720w, /portada/cielo-1280.webp 1280w"
          sizes="(min-width: 768px) 50vw, 100vw"
          width={1280}
          height={1707}
          alt=""
          decoding="async"
          className="h-full w-full object-cover object-[25%_30%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d0015]/60 via-[#0d0015]/20 to-[#0d0015] md:bg-gradient-to-t md:from-[#0d0015]/90 md:via-transparent md:to-[#0d0015]/40" />
      </div>

      {/* Solo escritorio: nombre y lema sobre la foto */}
      <div aria-hidden="true" className="relative z-10 hidden items-end p-12 md:col-start-1 md:row-start-1 md:flex">
        <div className="max-w-sm">
          <p className="font-display text-sm font-medium uppercase tracking-[0.4em] text-white">Semitua</p>
          <p className="mt-4 text-balance font-display text-4xl font-medium italic leading-[1.15] text-white">
            Mira hacia arriba, escucha hacia dentro.
          </p>
        </div>
      </div>

      {/* Formulario */}
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-md flex-col px-6 pb-10 pt-[max(1.25rem,env(safe-area-inset-top))] md:col-start-2 md:row-start-1 md:justify-center md:pb-16 md:pt-16">

        <header className="flex items-center justify-between md:absolute md:inset-x-6 md:top-5">
          <Link to="/" className={`text-sm text-white ${FOCO}`}>← Volver</Link>
          <SelectorIdioma compacto />
        </header>

        <div className="mt-16 md:mt-0">
          <p aria-hidden="true" className="font-display text-xs font-medium uppercase tracking-[0.4em] text-white md:hidden">Semitua</p>
          <h1 className="mt-4 text-balance font-display text-[clamp(2.25rem,10vw,3rem)] font-medium italic leading-[1.08] text-white [text-shadow:0_2px_28px_rgba(13,0,21,0.95)] md:mt-0">
            {registro ? 'Crea tu universo' : 'Accede a tu universo'}
          </h1>
        </div>

        <div className="mt-8 rounded-3xl border border-white/15 bg-[#0d0015] p-5">

          <button
            type="button"
            onClick={loginConGoogle}
            disabled={cargandoGoogle}
            className={`flex w-full items-center justify-center gap-3 rounded-2xl bg-white px-4 py-4 text-base font-medium text-gray-800 transition hover:bg-gray-100 disabled:opacity-70 ${FOCO}`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continuar con Google
          </button>

          <div className="my-5 flex items-center gap-3" aria-hidden="true">
            <div className="h-px flex-1 bg-white/15" />
            <span className="text-xs text-white/50">o con email</span>
            <div className="h-px flex-1 bg-white/15" />
          </div>

          <div role="tablist" className="flex border-b border-white/15">
            {([['login', 'Entrar'], ['registro', 'Registrarse']] as const).map(([id, texto]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={modo === id}
                onClick={() => cambiarModo(id)}
                className={`-mb-px flex-1 border-b-2 py-3 text-sm font-medium transition ${FOCO} ${
                  modo === id ? 'border-[#C8980A] text-white' : 'border-transparent text-white/50 hover:text-white'
                }`}
              >
                {texto}
              </button>
            ))}
          </div>

          <form onSubmit={handleAuth} noValidate className="mt-5 flex flex-col gap-4">
            <div>
              <label htmlFor="auth-email" className="block text-xs tracking-wide text-purple-300">Tu email</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={e => setEmail(e.target.value)}
                className={CAMPO}
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs tracking-wide text-purple-300">Contraseña</label>
              <div className="relative">
                <input
                  id="auth-password"
                  name="password"
                  type={verPassword ? 'text' : 'password'}
                  autoComplete={registro ? 'new-password' : 'current-password'}
                  autoCapitalize="none"
                  spellCheck={false}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={`${CAMPO} pr-14`}
                />
                <button
                  type="button"
                  onClick={() => setVerPassword(v => !v)}
                  aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={verPassword}
                  className={`absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-white/50 transition hover:text-white ${FOCO}`}
                >
                  <Ojo tachado={verPassword} />
                </button>
              </div>
            </div>

            <div role="status" aria-live="polite">
              {mensaje && (
                <p className="rounded-2xl border border-purple-500/50 bg-[#0d0015] px-4 py-3 text-sm leading-relaxed text-purple-300">
                  {mensaje}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={cargando}
              className={`inline-flex w-full items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-4 text-base font-medium tracking-wide text-white transition hover:brightness-110 disabled:opacity-70 ${FOCO}`}
            >
              <span>{cargando ? 'Cargando...' : registro ? 'Crear cuenta' : 'Entrar'}</span>
              <Flecha />
            </button>
          </form>
        </div>

        <Link
          to="/onboarding"
          className={`mt-8 self-center text-sm text-purple-300 underline decoration-[#C8980A]/60 underline-offset-[6px] transition hover:text-white ${FOCO}`}
        >
          Continuar sin cuenta →
        </Link>

      </div>
    </main>
  )
}
