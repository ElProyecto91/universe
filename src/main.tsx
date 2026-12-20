import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import ErrorBoundary from './components/ErrorBoundary'
import { prepararIdioma } from './i18n/motor'
import { iniciarActualizacionAutomatica } from './lib/actualizacion'
import { iniciarCapturaDeOrigen } from './lib/origen'

const root = document.getElementById('root')

// De dónde llega la visita. Solo queda en memoria: no se guarda nada hasta que la persona acepta las
// analíticas (ver src/lib/origen.ts)
iniciarCapturaDeOrigen(window.location.search, document.referrer, window.location.hostname)

// Versión nueva de la app instalada: se aplica sola, sin interrumpir (ver src/lib/actualizacion.ts)
iniciarActualizacionAutomatica()

if (root) {
  // Primero el idioma (espera como mucho 1,5 s al diccionario; nunca falla), después la app
  prepararIdioma().finally(() => {
    ReactDOM.createRoot(root).render(
      <React.StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </React.StrictMode>
    )
  })
} else {
  document.body.innerHTML = '<h1 style="color:white">Error: root no encontrado</h1>'
}
