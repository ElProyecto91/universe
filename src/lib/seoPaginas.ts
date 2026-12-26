// src/lib/seoPaginas.ts
// ============================================================
// Semitua — Datos de SEO de las páginas públicas (sin dependencias)
//
// Un solo sitio con el título y la descripción de cada ruta abierta a todo el mundo. Lo leen:
//  · src/lib/seo.ts, para poner el título y la descripción al navegar;
//  · scripts/prerender-seo.mjs, para escribir el HTML de cada ruta con su <title>, sus metaetiquetas
//    y el sitemap al compilar (así los robots y las vistas previas de WhatsApp no dependen de JavaScript).
// No importa nada del proyecto para que el script pueda cargarlo desde Node.
// ============================================================

export const NOMBRE_SITIO = 'Semitua'
export const TITULO_POR_DEFECTO = 'Semitua · Tarot, astrología y práctica espiritual'
export const DESCRIPCION_POR_DEFECTO =
  'Tarot, astrología, numerología, oráculos y práctica espiritual en un solo lugar. Lecturas de reflexión personal con IA, para entretenimiento y autoconocimiento.'
export const DOMINIO = 'https://semitua.com'

export interface Pagina {
  titulo: string
  descripcion: string
  /** Valores para los marcadores {0}, {1}… del título y la descripción (nombres propios de una ficha). */
  vars?: readonly string[]
}

export const PAGINAS: Record<string, Pagina> = {
  '/horoscopo': { titulo: 'Horóscopo diario', descripcion: 'Tu horóscopo de hoy según tu signo, escrito para la reflexión y el autoconocimiento.' },
  '/tarot-diario': { titulo: 'Carta del día de tarot', descripcion: 'Descubre la carta del tarot de hoy y un mensaje para reflexionar sobre tu día.' },
  '/tarot': { titulo: 'Tirada de tarot', descripcion: 'Haz una tirada de tarot y recibe una interpretación pensada para la reflexión personal.' },
  '/runas': { titulo: 'Tirada de runas', descripcion: 'Saca tus runas y recibe una interpretación inspirada en la tradición germánica.' },
  '/luna': { titulo: 'La luna de hoy', descripcion: 'La fase lunar de hoy y una guía sencilla para acompañarla.' },
  '/astro-daily': { titulo: 'Astro Daily: tu energía de hoy', descripcion: 'La energía astrológica de tu signo para hoy, con consejos de amor y trabajo.' },
  '/horoscopo-celtico': { titulo: 'Horóscopo celta de los árboles', descripcion: 'Descubre tu árbol celta y su mensaje para hoy.' },
  '/numerologia-universal': { titulo: 'Numerología: tu año universal', descripcion: 'Calcula tu número del año y descubre su significado.' },
  '/ano-personal': { titulo: 'Tu año personal en numerología', descripcion: 'Calcula tu año personal y lo que su número te invita a trabajar.' },
  '/biorritmos': { titulo: 'Biorritmos', descripcion: 'Consulta tus ciclos físico, emocional e intelectual de hoy.' },
  '/rueda': { titulo: 'Rueda del Año', descripcion: 'El ciclo de los Sabbats y la práctica estacional de cada momento del año.' },
  '/meditacion': { titulo: 'Meditación del día', descripcion: 'Una meditación breve para centrarte hoy.' },
  '/afirmaciones': { titulo: 'Afirmaciones del día', descripcion: 'Afirmaciones positivas para empezar o cerrar tu día.' },
  '/cristales': { titulo: 'Cristales y su simbolismo', descripcion: 'Explora el simbolismo de los cristales y cómo se usan en la tradición.' },
  '/color': { titulo: 'Oráculo del color', descripcion: 'Qué color te acompaña hoy y qué simboliza.' },
  '/elementos': { titulo: 'Oráculo de los elementos', descripcion: 'Tierra, agua, aire y fuego: el elemento que te acompaña hoy.' },
  '/calendario-astral': { titulo: 'Calendario astral', descripcion: 'Fases de la luna, retrogradaciones, eclipses y cambios de signo del Sol de cada año, calculados con precisión astronómica.' },
  '/hoy': { titulo: 'Tu cielo de hoy: luna, Mercurio y carta', descripcion: 'La fase de la Luna, si Mercurio está retrógrado, tu carta del tarot, tu afirmación y el número del día. Gratis, en tu navegador y distinto cada día.' },
  '/revolucion-solar': { titulo: 'Revolución solar: tu carta del cumpleaños', descripcion: 'Calcula tu revolución solar: la carta del instante exacto en que el Sol vuelve a su posición natal. Ascendente, casas, comparación con tu carta natal y lectura opcional. Gratis y en tu navegador.' },
  '/mi-identidad': { titulo: 'Mi identidad simbólica: tu tarjeta personal', descripcion: 'Con tu fecha de nacimiento: Sol, Luna, camino de vida, arcano, animal chino y piedra de tu mes en una sola tarjeta que puedes compartir. Gratis, privado y en tu navegador.' },
  '/valores': { titulo: 'Explorador de valores: qué te importa de verdad', descripcion: 'Elige, ordena y compara tus valores personales: libertad, familia, creatividad, seguridad… y mira dónde pueden chocar entre sí. Gratis, privado y en tu navegador.' },
  '/fortalezas': { titulo: 'Mapa de fortalezas: lo que ya haces bien', descripcion: 'Valora 24 fortalezas personales —curiosidad, bondad, valentía, serenidad…— y mira cuáles te describen más y cómo se reparten. Gratis, privado y en tu navegador.' },
  '/pregunta-del-dia': { titulo: 'Pregunta de reflexión del día', descripcion: 'Una pregunta distinta cada día para pensar con calma: sobre lo que sientes, lo que agradeces y lo que quieres cuidar. Gratis, sin cuenta y sin IA.' },
  '/laboratorio-de-decisiones': { titulo: 'Laboratorio de decisiones: compara tus opciones', descripcion: 'Escribe tus opciones, di qué te importa y cuánto, y mira cómo sale cada una. Una matriz sencilla para ordenar tus ideas. Gratis, privada y en tu navegador.' },
  '/mapa-emocional': { titulo: 'Mapa emocional: ponle nombre a lo que sientes', descripcion: 'Elige una emoción entre cinco familias y veinte matices —ilusión, nostalgia, ansiedad, frustración, serenidad…— y recibe una pregunta para pensar. Gratis y privado.' },
  '/academia-de-tarot': { titulo: 'Academia de tarot: aprende los 22 arcanos mayores', descripcion: 'Aprende los 22 arcanos mayores con tarjetas de estudio y preguntas de práctica: la imagen, el número, el nombre y el significado. Gratis, privado y en tu navegador.' },
  '/academia-de-runas': { titulo: 'Academia de runas: aprende las 24 runas del Futhark', descripcion: 'Aprende las 24 runas del Futhark antiguo con tarjetas de estudio y preguntas de práctica: el signo, el nombre, la letra y el significado. Gratis, privado y en tu navegador.' },
  '/mi-evolucion': { titulo: 'Mi evolución: tu recorrido en Semitua', descripcion: 'Un repaso privado de tus retos, academias, hábitos y emociones, con una línea temporal. Todo se calcula en tu dispositivo, gratis y sin cuenta.' },
  '/retos': { titulo: 'Retos de siete días: gratitud, calma e intención', descripcion: 'Tres retos cortos de siete días, con una propuesta pequeña cada jornada y un seguimiento privado en tu dispositivo. Gratis y sin cuenta.' },
  '/habitos': { titulo: 'Hábitos por ciclos lunares: de luna nueva a luna nueva', descripcion: 'Elige hasta cinco hábitos pequeños y márcalos día a día durante un ciclo lunar, con las fases reales de la Luna. Gratis, privado y en tu navegador.' },
  '/rezados-canarios': { titulo: 'Rezados canarios: santiguados de la tradición oral', descripcion: 'Rezados y santiguados recogidos en Lanzarote y Tenerife: mal de ojo, aire, sol, pomo y más, con su fuente. Patrimonio y fe popular, no medicina. Gratis.' },
  '/mercurio-retrogrado': { titulo: '¿Está Mercurio retrógrado hoy?', descripcion: 'Descubre si Mercurio está retrógrado hoy, cuándo empieza y termina cada periodo y qué es en realidad.' },
  '/respiracion-guiada': { titulo: 'Respiración guiada con burbuja: caja, 4-7-8 y coherente', descripcion: 'Ejercicios de respiración guiada con una burbuja que se expande y se contrae: respiración en caja, 4-7-8 y coherente, con sonido suave. Gratis y sin cuenta.' },
  '/horas-planetarias': { titulo: 'Horas planetarias de hoy', descripcion: 'Qué planeta rige la hora actual y cada una de las 24 horas del día, calculadas con el amanecer y el atardecer de tu ciudad.' },
  '/tarot-si-o-no': { titulo: 'Tarot Sí o No gratis', descripcion: 'Saca una carta y descubre si la tradición del tarot la lee como un sí, un no o un quizá, con una pregunta para reflexionar sobre tu decisión.' },
  '/pendulo-si-o-no': { titulo: 'Péndulo digital: sí o no', descripcion: 'Consulta el péndulo digital: se balancea para decirte sí, no o quizá, y te invita a notar cómo reaccionas ante la respuesta.' },
  '/lilith': { titulo: 'Lilith: Luna Negra media y verdadera, mito e historia', descripcion: 'Calcula tu Lilith (Luna Negra) media y verdadera con tu fecha de nacimiento y descubre qué es de verdad, de dónde viene la figura y qué puede invitarte a pensar. Con fuentes, gratis y en tu navegador.' },
  '/legal': { titulo: 'Términos, privacidad y cookies', descripcion: 'Condiciones de uso, política de privacidad y cookies de Semitua.' },
  '/disclaimer': { titulo: 'Aviso importante', descripcion: 'Semitua es una herramienta de entretenimiento y reflexión personal, no de asesoramiento.' },
}

// Rutas que no deben indexarse ni compartirse con un título propio
export const PRIVADAS = new Set(['/admin', '/perfil', '/historial', '/panel-experto', '/auth', '/auth/callback', '/onboarding'])
