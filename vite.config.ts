import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Los diccionarios de idioma son JSON grandes: como cadena + JSON.parse pesan menos y se leen antes
  json: { stringify: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Semitua · Tarot, astrología y práctica espiritual',
        short_name: 'Semitua',
        description: 'Tarot, astrología, numerología y oráculos para tu reflexión personal, con la ayuda de la IA.',
        lang: 'es',
        theme_color: '#0d0015',
        background_color: '#0d0015',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/universo',
        // Al mantener pulsado el icono de la app (Android): tres accesos directos a lo que cambia cada día
        shortcuts: [
          { name: 'Tu cielo de hoy', short_name: 'Hoy', description: 'La Luna, Mercurio y tu carta de hoy', url: '/hoy', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'Carta del día', short_name: 'Carta del día', url: '/tarot-diario', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'Tarot Sí o No', short_name: 'Sí o No', url: '/tarot-si-o-no', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] },
        ],
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            // Con margen de seguridad: Android recorta el icono en círculo y cortaría el nombre
            src: '/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Toma control inmediato sin esperar a que el usuario cierre pestañas
        skipWaiting: true,
        clientsClaim: true,
        // Avisos push (recordatorio diario): public/push-sw.js se carga dentro de este mismo service worker
        importScripts: ['push-sw.js'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        // Solo el esqueleto de la app se precarga. Las páginas (un trozo de JS cada una) se guardan
        // al visitarlas (ver runtimeCaching): precargarlas todas costaría ~1,3 MB por visitante nuevo
        globPatterns: ['**/*.{css,html,ico,woff2}', 'assets/index-*.js', 'icon-192.png'],
        // Los iconos grandes los descarga el navegador al instalar la app; precargarlos en el
        // service worker solo encarece la primera visita (más de medio megabyte)
        globIgnores: ['**/*.jpg', '**/*.jpeg', '**/*.webp', '**/icon-512.png', '**/icon-maskable-512.png'],
        runtimeCaching: [
          {
            // Los trozos llevan el hash en el nombre: nunca cambian, así que se sirven de caché
            urlPattern: ({ url }: { url: URL }) => url.pathname.startsWith('/assets/') && url.pathname.endsWith('.js'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'paginas-js',
              expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'supabase-cache',
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
            },
          },
        ],
      },
    }),
  ],
})
