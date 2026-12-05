import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import ErrorBoundary from './components/ErrorBoundary'
import { prepararIdioma } from './i18n/motor'

const root = document.getElementById('root')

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
