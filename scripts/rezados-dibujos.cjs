// Genera las cinco ilustraciones propias (520x650) de las regiones de rezados. Necesita Playwright e ImageMagick.
// Uso: node scripts/rezados-dibujos.cjs <carpeta> y después: convert <carpeta>/<region>.png -quality 82 public/rezados/<region>-dibujo.webp
const { chromium } = require('playwright')
const W = 520, H = 650

// azar con semilla: la imagen sale siempre igual
const azar = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646

function estrellas(r, n, alto) {
  return Array.from({ length: n }, () =>
    `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * alto).toFixed(1)}" r="${(0.4 + r() * 1.2).toFixed(2)}" fill="#f6e3c5" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`).join('')
}
function colinas(r, y, amp, color) {
  let d = `M0 ${H} L0 ${y}`
  for (let x = 0; x < W; x += 104) d += ` Q ${x + 52} ${y - amp + r() * amp * 2} ${x + 104} ${y + (r() - 0.5) * amp}`
  return `<path d="${d} L${W} ${H} Z" fill="${color}"/>`
}
// sillares de piedra dentro de un rectángulo
function piedra(r, x, y, w, h, base, alto = 14) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${base}"/>`
  for (let fy = y; fy < y + h; fy += alto) {
    let fx = x
    while (fx < x + w) {
      const an = Math.min(14 + r() * 24, x + w - fx)
      const al = Math.min(alto, y + h - fy)
      s += `<rect x="${fx.toFixed(1)}" y="${fy}" width="${an.toFixed(1)}" height="${al}" rx="3" fill="${r() > 0.5 ? '#fff' : '#000'}" opacity="${(0.04 + r() * 0.12).toFixed(2)}" stroke="#1a0d0a" stroke-width="1.2"/>`
      fx += an
    }
  }
  return s
}
const hierba = (r, y, color, n = 170) => Array.from({ length: n }, () => {
  const x = r() * W, b = y + r() * (H - y), h = 5 + r() * 12
  return `<path d="M${x.toFixed(1)} ${b.toFixed(1)} q ${(r() * 6 - 3).toFixed(1)} ${(-h / 2).toFixed(1)} ${(r() * 10 - 5).toFixed(1)} ${(-h).toFixed(1)}" stroke="${color}" stroke-width="1.3" fill="none" opacity="${(0.3 + r() * 0.5).toFixed(2)}"/>`
}).join('')

function lienzo(r, cielo, luna, contenido) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="c" x1="0" y1="0" x2="0" y2="1">${cielo.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>
    <radialGradient id="h"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".55"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></radialGradient>
    <radialGradient id="v" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
    <filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="7"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .16"/></feComponentTransfer></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#c)"/>
  ${estrellas(r, 110, 300)}
  <circle cx="${luna[0]}" cy="${luna[1]}" r="120" fill="url(#h)"/>
  <circle cx="${luna[0]}" cy="${luna[1]}" r="${luna[2]}" fill="#f8e6c2"/>
  ${contenido}
  <rect width="${W}" height="${H}" filter="url(#g)" style="mix-blend-mode:overlay"/>
  <rect width="${W}" height="${H}" fill="url(#v)"/>
</svg>`
}

const CIELO = [[0, '#140a1f'], [0.45, '#3a1a3c'], [0.7, '#8a3f3a'], [0.82, '#d2804a']]

const escenas = {
  asturias() {
    const r = azar(11)
    let tablas = ''
    for (let x = 132; x < 388; x += 16) tablas += `<rect x="${x}" y="272" width="16" height="128" fill="${r() > 0.5 ? '#6b3b22' : '#5a301c'}" stroke="#24120b" stroke-width="1.5"/>`
    let tejas = ''
    for (let i = 0; i < 9; i++) {
      const y = 190 + i * 10, m = 58 + i * 15
      tejas += `<path d="M${260 - m} ${y + 8} H${260 + m}" stroke="#3b150d" stroke-width="2" opacity=".8"/>`
      for (let x = 260 - m; x < 260 + m; x += 11) tejas += `<path d="M${x} ${y} v8" stroke="#3b150d" stroke-width="1.2" opacity=".55"/>`
    }
    const pie = x => `<path d="M${x - 15} 525 L${x - 9} 428 H${x + 9} L${x + 15} 525 Z" fill="#8b7a6c" stroke="#24150f" stroke-width="2"/><ellipse cx="${x}" cy="424" rx="28" ry="9" fill="#a08d7c" stroke="#24150f" stroke-width="2"/><rect x="${x - 10}" y="401" width="20" height="17" fill="#5a301c" stroke="#24120b"/>`
    return lienzo(r, CIELO, [414, 108, 26], `
      ${colinas(r, 400, 70, '#3c2440')}${colinas(r, 455, 40, '#2a1a26')}${colinas(r, 505, 14, '#1d130f')}
      ${[170, 222, 298, 350].map(pie).join('')}
      <rect x="120" y="398" width="280" height="14" fill="#4a2717" stroke="#1f100a" stroke-width="2"/>
      ${tablas}
      <rect x="230" y="300" width="56" height="98" fill="#31180d" stroke="#1a0c06" stroke-width="3"/>
      <circle cx="276" cy="352" r="3" fill="#d9a45b"/>
      <rect x="152" y="318" width="42" height="36" fill="#f0b25c" stroke="#24120b" stroke-width="3"/><path d="M173 318 v36 M152 336 h42" stroke="#24120b" stroke-width="2.5"/>
      <rect x="126" y="268" width="268" height="12" fill="#3f2113"/>
      <path d="M202 186 H318 L456 280 H64 Z" fill="#8f3f27" stroke="#2a0f09" stroke-width="3" stroke-linejoin="round"/>
      ${tejas}
      <circle cx="260" cy="176" r="9" fill="#a08d7c"/><path d="M260 168 v-26 M250 152 h20" stroke="#a08d7c" stroke-width="5"/>
      ${hierba(r, 515, '#9a8a54')}`)
  },
  galicia() {
    const r = azar(23)
    const escalon = (y, m) => piedra(r, 260 - m, y, m * 2, 30, '#8d8078', 15)
    return lienzo(r, [[0, '#0f1026'], [0.5, '#2d2550'], [0.75, '#7a4a55'], [0.86, '#c98457']], [128, 130, 30], `
      ${colinas(r, 430, 60, '#33284a')}${colinas(r, 480, 36, '#241c30')}
      <g fill="#120d18">${[[52, 470, 1], [92, 485, .8], [452, 465, 1.1], [486, 488, .75]].map(([x, y, k]) => `<path d="M${x} ${y} l${-24 * k} 0 q ${8 * k} ${-90 * k} ${24 * k} ${-128 * k} q ${16 * k} ${38 * k} ${24 * k} ${128 * k} z"/>`).join('')}</g>
      ${colinas(r, 530, 10, '#18120f')}
      ${escalon(512, 118)}${escalon(482, 88)}${escalon(452, 60)}
      ${piedra(r, 236, 420, 48, 34, '#9a8c82', 17)}
      <path d="M247 420 L251 196 H269 L273 420 Z" fill="#a89a8e" stroke="#2a201c" stroke-width="2"/>
      <path d="M249 196 q 11 -10 22 0 l 8 -22 h -38 Z" fill="#b5a79a" stroke="#2a201c" stroke-width="2"/>
      <rect x="236" y="164" width="48" height="12" fill="#a89a8e" stroke="#2a201c" stroke-width="2"/>
      <path d="M250 164 V118 H214 V98 H250 V60 H270 V98 H306 V118 H270 V164 Z" fill="#b5a79a" stroke="#2a201c" stroke-width="2.5" stroke-linejoin="round"/>
      <g fill="#6f625a"><circle cx="260" cy="100" r="6"/><path d="M231 108 h58 l-4 6 h-50 Z M256 112 h8 l3 40 h-14 Z"/></g>
      <path d="M257 210 h6 l3 190 h-12 Z" fill="#000" opacity=".12"/>
      ${hierba(r, 540, '#8f9a63')}`)
  },
  portugal() {
    const r = azar(37)
    let azulejos = ''
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
      const x = 212 + i * 24, y = 300 + j * 24
      azulejos += `<rect x="${x}" y="${y}" width="24" height="24" fill="#e8ddc8" stroke="#9c927f" stroke-width=".8"/><path d="M${x + 12} ${y + 3} L${x + 21} ${y + 12} L${x + 12} ${y + 21} L${x + 3} ${y + 12} Z" fill="none" stroke="#2f5590" stroke-width="1.4" opacity=".75"/>`
    }
    const vela = (x, y) => `<circle cx="${x}" cy="${y - 8}" r="30" fill="url(#h)"/><rect x="${x - 6}" y="${y}" width="12" height="26" rx="2" fill="#f1e5cf"/><path d="M${x} ${y - 17} q 8 10 0 16 q -8 -6 0 -16 Z" fill="#ffc45e"/>`
    return lienzo(r, CIELO, [420, 138, 24], `
      ${colinas(r, 440, 55, '#3a2238')}${colinas(r, 500, 30, '#261621')}${colinas(r, 540, 8, '#1b110d')}
      <g fill="#14100d"><path d="M70 560 V310 h14 V560 Z"/><ellipse cx="77" cy="300" rx="62" ry="34"/><ellipse cx="45" cy="318" rx="40" ry="22"/><ellipse cx="112" cy="322" rx="38" ry="20"/></g>
      ${piedra(r, 176, 232, 168, 318, '#8a7564', 26)}
      <path d="M166 232 Q260 108 354 232 Z" fill="#9c8572" stroke="#22160f" stroke-width="3"/>
      <rect x="166" y="228" width="188" height="14" fill="#a68f7b" stroke="#22160f" stroke-width="2"/>
      <path d="M260 164 V104 M240 126 h40" stroke="#c9b49c" stroke-width="10" stroke-linecap="square"/>
      <path d="M202 436 V308 Q260 232 318 308 V436 Z" fill="#2b1a12" stroke="#c2a98f" stroke-width="7"/>
      <clipPath id="n"><path d="M208 432 V310 Q260 242 312 310 V432 Z"/></clipPath>
      <g clip-path="url(#n)">${azulejos}<path d="M208 280 h104 v22 h-104 Z" fill="#e8ddc8"/>
        <path d="M260 280 v96 M236 308 h48" stroke="#2f5590" stroke-width="9"/><path d="M222 420 q 18 -46 38 -8 q 20 -38 38 8" fill="none" stroke="#c8652f" stroke-width="7"/></g>
      <rect x="190" y="434" width="140" height="16" fill="#b29a84" stroke="#22160f" stroke-width="2"/>
      ${vela(218, 410)}${vela(302, 410)}
      <rect x="232" y="478" width="56" height="34" rx="4" fill="#3a271b" stroke="#c2a98f" stroke-width="3"/><rect x="248" y="486" width="24" height="5" fill="#0d0805"/>
      ${hierba(r, 545, '#a39152')}
      ${Array.from({ length: 40 }, () => `<circle cx="${(100 + r() * 320).toFixed(1)}" cy="${(548 + r() * 40).toFixed(1)}" r="${(1.5 + r() * 2.5).toFixed(1)}" fill="${r() > 0.5 ? '#e4c06a' : '#d98ca0'}" opacity=".8"/>`).join('')}`)
  },
  chile() {
    const r = azar(41)
    const tablas = (x, y, w, h, c) => {
      let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="#26140d" stroke-width="2.5"/>`
      for (let ty = y + 9; ty < y + h; ty += 9) s += `<path d="M${x} ${ty} h${w}" stroke="#26140d" stroke-width="1" opacity=".55"/>`
      return s
    }
    const vent = (x, y, w, h) => `<path d="M${x} ${y + h} V${y + w / 2} a${w / 2} ${w / 2} 0 0 1 ${w} 0 V${y + h} Z" fill="#f0b25c" stroke="#2a1710" stroke-width="3"/>`
    let ondas = ''
    for (let i = 0; i < 60; i++) ondas += `<path d="M${(r() * W).toFixed(1)} ${(548 + r() * 95).toFixed(1)} h${(10 + r() * 34).toFixed(1)}" stroke="#e8a468" stroke-width="1.4" opacity="${(0.12 + r() * 0.35).toFixed(2)}"/>`
    return lienzo(r, [[0, '#0d1428'], [0.45, '#27345a'], [0.7, '#80506a'], [0.82, '#e09060']], [96, 110, 24], `
      ${colinas(r, 420, 44, '#2f2c4c')}${colinas(r, 462, 26, '#1e2130')}
      <rect y="534" width="520" height="116" fill="#1a1c2e"/>${ondas}
      <path d="M0 510 Q130 496 260 502 T520 508 V544 Q390 534 260 540 T0 546 Z" fill="#15150f"/>
      ${tablas(116, 368, 288, 138, '#9a5a3a')}
      <path d="M96 372 L260 280 L424 372 Z" fill="#5d3628" stroke="#26140d" stroke-width="3" stroke-linejoin="round"/>
      ${tablas(226, 224, 68, 92, '#a8673f')}
      <path d="M216 228 L260 184 L304 228 Z" fill="#5d3628" stroke="#26140d" stroke-width="3"/>
      ${tablas(238, 142, 44, 50, '#b27247')}
      <path d="M230 146 L260 74 L290 146 Z" fill="#4c2c22" stroke="#26140d" stroke-width="3"/>
      <path d="M260 78 V38 M248 52 h24" stroke="#e8d3b4" stroke-width="5"/>
      ${vent(249, 156, 22, 28)}${vent(247, 242, 26, 40)}
      <rect x="128" y="420" width="264" height="10" fill="#7c452c" stroke="#26140d" stroke-width="2"/>
      ${[136, 188, 240, 292, 344].map((x, i) => `<path d="M${x} 506 V456 a20 24 0 0 1 40 0 V506 Z" fill="${i === 2 ? '#f0b25c' : '#2b1710'}" stroke="#e8d3b4" stroke-width="4"/>`).join('')}
      <path d="M260 436 V506" stroke="#2a1710" stroke-width="3"/>
      ${[140, 196, 302, 358].map(x => vent(x, 380, 22, 32)).join('')}
      ${hierba(r, 512, '#8d9560', 90).replace(/M([\d.]+) ([\d.]+)/g, (m, x, y) => `M${x} ${Math.min(+y, 534)}`)}`)
  },
  escocia() {
    const r = azar(53)
    let paja = ''
    for (let i = 0; i < 520; i++) {
      const x = 70 + r() * 380, y = 300 + r() * 112
      paja += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${((x - 260) / 26 + r() * 4 - 2).toFixed(1)} ${(7 + r() * 12).toFixed(1)}" stroke="${['#c79a52', '#8f6a34', '#dcb46c'][Math.floor(r() * 3)]}" stroke-width="1.6" opacity=".75"/>`
    }
    const contorno = 'M76 420 Q70 316 180 300 H340 Q450 316 444 420 Z'
    const pesas = Array.from({ length: 11 }, (_, i) => {
      const x = 96 + i * 33
      return `<path d="M${x} 330 Q${x + 3} 372 ${x} 420" stroke="#3b2a18" stroke-width="2" fill="none"/><ellipse cx="${x}" cy="${418 + r() * 6}" rx="11" ry="8" fill="#8e8780" stroke="#241c17" stroke-width="2"/>`
    }).join('')
    const humo = Array.from({ length: 9 }, (_, i) => `<circle cx="${(196 + i * 13 + r() * 14).toFixed(1)}" cy="${(280 - i * 24).toFixed(1)}" r="${(12 + i * 4.5).toFixed(1)}" fill="#cdbfc4" opacity="${(0.2 - i * 0.018).toFixed(3)}"/>`).join('')
    return lienzo(r, [[0, '#0e1420'], [0.45, '#2b3148'], [0.68, '#6e5668'], [0.8, '#c4845c']], [402, 122, 28], `
      <path d="M0 436 L70 360 L140 420 L232 318 L330 424 L420 350 L520 430 V650 H0 Z" fill="#2c2c44"/>
      <rect y="432" width="520" height="62" fill="#3d3a55"/>
      ${Array.from({ length: 34 }, () => `<path d="M${(r() * W).toFixed(1)} ${(440 + r() * 48).toFixed(1)} h${(14 + r() * 30).toFixed(1)}" stroke="#e8a878" stroke-width="1.3" opacity=".3"/>`).join('')}
      ${colinas(r, 492, 14, '#20231a')}
      ${humo}
      ${piedra(r, 88, 404, 344, 108, '#7d746c', 27)}
      <clipPath id="t"><path d="${contorno}"/></clipPath>
      <path d="${contorno}" fill="#a57c3f" stroke="#33220f" stroke-width="3"/>
      <g clip-path="url(#t)">${paja}</g>
      ${pesas}
      <rect x="196" y="286" width="26" height="22" fill="#6f665e" stroke="#241c17" stroke-width="2"/>
      <rect x="228" y="436" width="54" height="76" fill="#24140d" stroke="#b8a896" stroke-width="5"/>
      <rect x="134" y="442" width="40" height="34" fill="#f0b25c" stroke="#b8a896" stroke-width="5"/><path d="M154 442 v34" stroke="#3a2416" stroke-width="3"/>
      <rect x="344" y="442" width="40" height="34" fill="#f0b25c" stroke="#b8a896" stroke-width="5"/><path d="M364 442 v34" stroke="#3a2416" stroke-width="3"/>
      ${colinas(r, 534, 12, '#171a10')}
      ${hierba(r, 540, '#a89a58', 260)}`)
  },
}

;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: W, height: H } })
  for (const [id, f] of Object.entries(escenas)) {
    await p.setContent(`<body style="margin:0">${f()}</body>`)
    await p.screenshot({ path: `${process.argv[2]}/${id}.png` })
  }
  await b.close()
})()
