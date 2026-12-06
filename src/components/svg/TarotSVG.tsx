// Imágenes del mazo Rider-Waite-Smith (1909, dominio público), servidas desde public/tarot/m/
// en WebP de 400 px de ancho. Generadas a partir de los originales de public/tarot/*.jpg.
// Antes se pedían a Wikimedia a través de wsrv.nl: fallaban y el Nueve de Bastos apuntaba
// a un fichero inexistente.

const CARTA_IMAGENES: Record<string, string> = {
  // ARCANOS MAYORES
  'El Loco':               '/tarot/m/fool.webp',
  'El Mago':               '/tarot/m/magician.webp',
  'La Sacerdotisa':        '/tarot/m/priestess.webp',
  'La Emperatriz':         '/tarot/m/empress.webp',
  'El Emperador':          '/tarot/m/emperor.webp',
  'El Sumo Sacerdote':     '/tarot/m/hierophant.webp',
  'Los Amantes':           '/tarot/m/lovers.webp',
  'El Carro':              '/tarot/m/chariot.webp',
  'La Fuerza':             '/tarot/m/strength.webp',
  'El Ermitaño':           '/tarot/m/hermit.webp',
  'La Rueda de la Fortuna':'/tarot/m/wheel.webp',
  'La Justicia':           '/tarot/m/justice.webp',
  'El Colgado':            '/tarot/m/hanged.webp',
  'La Muerte':             '/tarot/m/death.webp',
  'La Templanza':          '/tarot/m/temperance.webp',
  'El Diablo':             '/tarot/m/devil.webp',
  'La Torre':              '/tarot/m/tower.webp',
  'La Estrella':           '/tarot/m/star.webp',
  'La Luna':               '/tarot/m/moon.webp',
  'El Sol':                '/tarot/m/sun.webp',
  'El Juicio':             '/tarot/m/judgement.webp',
  'El Mundo':              '/tarot/m/world.webp',

  // BASTOS
  'As de Bastos':        '/tarot/m/Wands01.webp',
  'Dos de Bastos':       '/tarot/m/Wands02.webp',
  'Tres de Bastos':      '/tarot/m/Wands03.webp',
  'Cuatro de Bastos':    '/tarot/m/Wands04.webp',
  'Cinco de Bastos':     '/tarot/m/Wands05.webp',
  'Seis de Bastos':      '/tarot/m/Wands06.webp',
  'Siete de Bastos':     '/tarot/m/Wands07.webp',
  'Ocho de Bastos':      '/tarot/m/Wands08.webp',
  'Nueve de Bastos':     '/tarot/m/Wands09.webp',
  'Diez de Bastos':      '/tarot/m/Wands10.webp',
  'Sota de Bastos':      '/tarot/m/Wands11.webp',
  'Caballero de Bastos': '/tarot/m/Wands12.webp',
  'Reina de Bastos':     '/tarot/m/Wands13.webp',
  'Rey de Bastos':       '/tarot/m/Wands14.webp',

  // COPAS
  'As de Copas':        '/tarot/m/Cups01.webp',
  'Dos de Copas':       '/tarot/m/Cups02.webp',
  'Tres de Copas':      '/tarot/m/Cups03.webp',
  'Cuatro de Copas':    '/tarot/m/Cups04.webp',
  'Cinco de Copas':     '/tarot/m/Cups05.webp',
  'Seis de Copas':      '/tarot/m/Cups06.webp',
  'Siete de Copas':     '/tarot/m/Cups07.webp',
  'Ocho de Copas':      '/tarot/m/Cups08.webp',
  'Nueve de Copas':     '/tarot/m/Cups09.webp',
  'Diez de Copas':      '/tarot/m/Cups10.webp',
  'Sota de Copas':      '/tarot/m/Cups11.webp',
  'Caballero de Copas': '/tarot/m/Cups12.webp',
  'Reina de Copas':     '/tarot/m/Cups13.webp',
  'Rey de Copas':       '/tarot/m/Cups14.webp',

  // ESPADAS
  'As de Espadas':        '/tarot/m/Swords01.webp',
  'Dos de Espadas':       '/tarot/m/Swords02.webp',
  'Tres de Espadas':      '/tarot/m/Swords03.webp',
  'Cuatro de Espadas':    '/tarot/m/Swords04.webp',
  'Cinco de Espadas':     '/tarot/m/Swords05.webp',
  'Seis de Espadas':      '/tarot/m/Swords06.webp',
  'Siete de Espadas':     '/tarot/m/Swords07.webp',
  'Ocho de Espadas':      '/tarot/m/Swords08.webp',
  'Nueve de Espadas':     '/tarot/m/Swords09.webp',
  'Diez de Espadas':      '/tarot/m/Swords10.webp',
  'Sota de Espadas':      '/tarot/m/Swords11.webp',
  'Caballero de Espadas': '/tarot/m/Swords12.webp',
  'Reina de Espadas':     '/tarot/m/Swords13.webp',
  'Rey de Espadas':       '/tarot/m/Swords14.webp',

  // OROS
  'As de Oros':        '/tarot/m/Pents01.webp',
  'Dos de Oros':       '/tarot/m/Pents02.webp',
  'Tres de Oros':      '/tarot/m/Pents03.webp',
  'Cuatro de Oros':    '/tarot/m/Pents04.webp',
  'Cinco de Oros':     '/tarot/m/Pents05.webp',
  'Seis de Oros':      '/tarot/m/Pents06.webp',
  'Siete de Oros':     '/tarot/m/Pents07.webp',
  'Ocho de Oros':      '/tarot/m/Pents08.webp',
  'Nueve de Oros':     '/tarot/m/Pents09.webp',
  'Diez de Oros':      '/tarot/m/Pents10.webp',
  'Sota de Oros':      '/tarot/m/Pents11.webp',
  'Caballero de Oros': '/tarot/m/Pents12.webp',
  'Reina de Oros':     '/tarot/m/Pents13.webp',
  'Rey de Oros':       '/tarot/m/Pents14.webp',
}

export function getCartaSVG(nombreCarta: string): JSX.Element {
  const src = CARTA_IMAGENES[nombreCarta]

  if (src) {
    return (
      <div className="w-full h-full relative">
        <img
          src={src}
          alt={nombreCarta}
          className="w-full h-full object-cover rounded-xl"
          onError={(e) => {
            const target = e.target as HTMLImageElement
            target.onerror = null
            if (target.parentElement) {
              target.parentElement.innerHTML = `
                <div style="width:100%;height:100%;background:linear-gradient(135deg,#4c1d95,#1a0f2e);border-radius:8px;display:flex;align-items:center;justify-content:center;padding:4px;">
                  <div style="color:#c084fc;font-size:7px;text-align:center;line-height:1.4;font-family:serif;">${nombreCarta}</div>
                </div>
              `
            }
          }}
        />
      </div>
    )
  }

  return (
    <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <rect width="120" height="200" fill="#1a0f2e" rx="8"/>
      <rect x="4" y="4" width="112" height="192" fill="none" stroke="#c084fc" strokeWidth="1" rx="6"/>
      {[...Array(5)].map((_, i) => (
        <ellipse key={i} cx="60" cy="100" rx={15 + i * 12} ry={25 + i * 18} fill="none" stroke="#7c3aed" strokeWidth="0.5" opacity={0.7 - i * 0.1}/>
      ))}
      <circle cx="60" cy="100" r="3" fill="#c084fc"/>
      <text x="60" y="155" textAnchor="middle" fill="#c084fc" fontSize="7" fontFamily="serif">{nombreCarta}</text>
    </svg>
  )
}

export function getImagenCarta(nombreCarta: string): string {
  return CARTA_IMAGENES[nombreCarta] || '/tarot/m/magician.webp'
}