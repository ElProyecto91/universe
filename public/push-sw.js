// public/push-sw.js
// ============================================================
// Semitua — Avisos push (se carga dentro del service worker de la PWA
// con workbox.importScripts, ver vite.config.ts)
// ============================================================
// Recibe el aviso diario y lo enseña; al tocarlo abre la herramienta indicada.
// Carga útil esperada (JSON): { titulo, cuerpo, ruta, tag }. Solo se enseña texto
// y solo se abren rutas de la propia web: lo demás se ignora.
// ============================================================

// Devuelve una ruta interna segura («/luna») o «/universo» si la recibida no lo es.
function rutaSegura(ruta) {
  if (typeof ruta !== 'string') return '/universo'
  if (ruta.charAt(0) !== '/' || ruta.charAt(1) === '/' || ruta.charAt(1) === '\\') return '/universo'
  if (ruta.length > 200) return '/universo'
  return ruta
}

self.addEventListener('push', function (evento) {
  var datos = {}
  try {
    datos = evento.data ? evento.data.json() : {}
  } catch (e) {
    datos = {}
  }
  var titulo = typeof datos.titulo === 'string' && datos.titulo ? datos.titulo.slice(0, 80) : 'Semitua'
  var cuerpo = typeof datos.cuerpo === 'string' ? datos.cuerpo.slice(0, 240) : ''
  var opciones = {
    body: cuerpo,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: typeof datos.tag === 'string' && datos.tag ? datos.tag.slice(0, 40) : 'semitua-diario',
    renotify: false,
    data: { ruta: rutaSegura(datos.ruta) },
  }
  // Chrome exige enseñar una notificación por cada push recibido.
  evento.waitUntil(self.registration.showNotification(titulo, opciones))
})

self.addEventListener('notificationclick', function (evento) {
  evento.notification.close()
  var ruta = rutaSegura(evento.notification.data && evento.notification.data.ruta)
  var destino = new URL(ruta, self.location.origin).href

  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (ventanas) {
      // Si la app ya está abierta, se lleva esa ventana a la herramienta.
      for (var i = 0; i < ventanas.length; i++) {
        var ventana = ventanas[i]
        if (ventana.url.indexOf(self.location.origin) === 0 && 'focus' in ventana) {
          if ('navigate' in ventana) {
            return ventana.navigate(destino).then(function (v) { return (v || ventana).focus() })
          }
          return ventana.focus()
        }
      }
      return self.clients.openWindow(destino)
    })
  )
})
