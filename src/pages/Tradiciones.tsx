import { useMemo, useState } from 'react'
import { porRegiones } from '../lib/regiones'
import { registrarEvento } from '../hooks/useAnalytics'
import { Link } from 'react-router-dom'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import { t } from '../i18n/motor'
import SelectorIdioma from '../components/SelectorIdioma'

const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8980A]'

interface Tradicion {
  id: string
  foto: string
  nombre: string
  subtitulo: string
  descripcion: string
  ruta: string
  destacado?: boolean
  etiqueta?: string
}
interface Categoria { nombre: string; tradiciones: (Tradicion & { origen?: string; aporta?: string })[]; nota?: string }
type Agrupacion = 'categorias' | 'regiones'

/** La usa también el panel (Audiencia) para poner nombre a cada ruta. */
export const CATEGORIAS: Categoria[] = [
  {
    nombre: 'Destacado',
    tradiciones: [
      { id: 'oracle-mix', foto: '/fotos/oracle-mix.webp', nombre: 'Oracle Mix', subtitulo: 'Varias tradiciones a la vez', descripcion: 'Combina hasta 4 sistemas de sabiduría para explorar tu pregunta desde múltiples perspectivas a la vez.', ruta: '/oracle-mix', destacado: true },
      { id: 'astro-daily', foto: '/fotos/astro-daily.webp', nombre: 'Astro Daily', subtitulo: 'Tu signo solar · Cada día', descripcion: 'Mensaje astrológico diario personalizado basado en tu signo solar.', ruta: '/astro-daily', etiqueta: 'DIARIO' },
      { id: 'mirror', foto: '/fotos/mirror.webp', nombre: 'Mirror Oracle', subtitulo: 'Autoconocimiento · Reflexión profunda', descripcion: 'Preguntas que actúan como espejos para revelar tu sabiduría interior.', ruta: '/mirror', etiqueta: 'DIARIO' },
      { id: 'horoscopo', foto: '/fotos/horoscopo.webp', nombre: 'Horóscopo', subtitulo: 'Todos los signos · Cada día', descripcion: 'Horóscopo diario con amor, trabajo, salud y afirmación. Los 12 signos.', ruta: '/horoscopo', etiqueta: 'DIARIO' },
    ]
  },
  {
    nombre: 'Oráculos',
    tradiciones: [
      { id: 'tarot-diario', foto: '/fotos/tarot-diario.webp', nombre: 'Carta del Día', subtitulo: 'Tarot · Cada día', descripcion: 'Una carta del Tarot cambia cada amanecer.', ruta: '/tarot-diario', etiqueta: 'DIARIO' },
      { id: 'tarot', foto: '/portada/tarot.webp', nombre: 'Tarot', subtitulo: 'Arcanos Mayores · Lectura completa', descripcion: 'Tiradas de 1, 3 o 5 cartas con imágenes Rider-Waite reales.', ruta: '/tarot' },
      { id: 'tarot78', foto: '/fotos/tarot78.webp', nombre: 'Tarot 78 Arcanos', subtitulo: 'Mazo completo · Cruz Celta · Anual', descripcion: 'Tiradas completas con los 78 arcanos — mayores y menores.', ruta: '/tarot78' },
      { id: 'tarot-marsella', foto: '/fotos/tarot-marsella.webp', nombre: 'Tarot de Marsella', subtitulo: 'Baraja de Jean Dodal · 78 cartas', descripcion: 'Una carta o una tirada de tres con la baraja antigua de Lyon, y las 78 cartas para consultar.', ruta: '/tarot-marsella', etiqueta: 'GRATIS' },
      { id: 'runas', foto: '/portada/runas.webp', nombre: 'Runas', subtitulo: 'Tradición germánica', descripcion: 'Sistema de escritura histórico germánico. Reconstrucción moderna en adivinación.', ruta: '/runas' },
      { id: 'ogham', foto: '/fotos/ogham.webp', nombre: 'Ogham', subtitulo: 'Alfabeto irlandés · Interpretación moderna', descripcion: 'Cada letra del Ogham corresponde a un árbol y sus cualidades simbólicas.', ruta: '/ogham' },
      { id: 'iching', foto: '/portada/iching.webp', nombre: 'I Ching', subtitulo: 'El Libro de los Cambios · China', descripcion: '64 hexagramas revelan la energía del momento.', ruta: '/iching' },
      { id: 'tibetan-mo', foto: '/fotos/tibetan-mo.webp', nombre: 'Mo Tibetano', subtitulo: 'Adivinación budista · Tibet', descripcion: 'Sistema de adivinación del budismo tibetano mediante dados. 36 posibles resultados.', ruta: '/tibetan-mo' },
      { id: 'geomancia', foto: '/fotos/geomancia.webp', nombre: 'Geomancia', subtitulo: 'ʿIlm al-raml · Tradición árabe-medieval', descripcion: '16 figuras geománticas revelan la energía de tu pregunta.', ruta: '/geomancia' },
      { id: 'ifa', foto: '/fotos/ifa.webp', nombre: 'Oráculo de Ifá', subtitulo: 'Tradición yoruba · África occidental · UNESCO', descripcion: 'El sistema adivinatorio más antiguo de África. Los 16 Odù revelan la sabiduría ancestral yoruba.', ruta: '/ifa' },
      { id: 'dados', foto: '/fotos/dados.webp', nombre: 'Oracle de Dados', subtitulo: 'Cleromancia · Tradición antigua', descripcion: 'Lanza tres dados y explora el mensaje de los números.', ruta: '/dados' },
      { id: 'arcano-de-nacimiento', foto: '/fotos/arcano-de-nacimiento.webp', nombre: 'Tu Arcano de Nacimiento', subtitulo: 'Tarot · Cartas de nacimiento', descripcion: 'Suma las cifras de tu fecha de nacimiento y descubre la carta del tarot de tu personalidad y la de tu alma, con su don y su reto.', ruta: '/arcano-de-nacimiento', etiqueta: 'GRATIS' },
      { id: 'tarot-si-o-no', foto: '/fotos/tarot-si-o-no.webp', nombre: 'Tarot Sí o No', subtitulo: 'Una carta · Una decisión', descripcion: 'Saca una carta y descubre si la tradición la lee como un sí, un no o un quizá.', ruta: '/tarot-si-o-no', etiqueta: 'GRATIS' },
      { id: 'pendulo', foto: '/fotos/pendulo.webp', nombre: 'Péndulo Sí o No', subtitulo: 'Péndulo digital · Intuición', descripcion: 'Un péndulo que se balancea para responder sí, no o quizá, y te invita a notar tu reacción.', ruta: '/pendulo-si-o-no', etiqueta: 'GRATIS' },
      { id: 'monedas', foto: '/fotos/monedas.webp', nombre: 'Oracle de Monedas', subtitulo: 'Cleromancia · Decisión', descripcion: 'Tres monedas, seis patrones posibles. El azar como espejo de la energía presente.', ruta: '/monedas' },
      { id: 'bibliomancia', foto: '/fotos/bibliomancia.webp', nombre: 'Bibliomancia', subtitulo: 'Textos en dominio público', descripcion: 'Abre un texto sagrado o filosófico al azar y encuentra orientación.', ruta: '/bibliomancia' },
      { id: 'litomancia', foto: '/fotos/litomancia.webp', nombre: 'Litomancia', subtitulo: 'Oracle de piedras', descripcion: 'Tres cristales son seleccionados para ti y la IA interpreta su mensaje.', ruta: '/litomancia' },
      { id: 'omikuji', foto: '/fotos/omikuji.webp', nombre: 'Omikuji', subtitulo: 'Fortuna del día · Japón', descripcion: 'Como en los santuarios japoneses, extrae tu fortuna diaria.', ruta: '/omikuji', etiqueta: 'DIARIO' },
    ]
  },
  {
    nombre: 'Astrología y Numerología',
    tradiciones: [
      { id: 'carta-natal', foto: '/fotos/carta-natal.webp', nombre: 'Carta Natal', subtitulo: 'Astrología occidental · Tu mapa estelar', descripcion: 'Sol, Luna, Mercurio, Venus, Marte y más. Tu carta natal interpretada con IA.', ruta: '/carta-natal' },
      { id: 'test-del-elemento', foto: '/fotos/test-del-elemento.webp', nombre: 'Test del elemento', subtitulo: 'Fuego, Tierra, Aire o Agua · 8 preguntas', descripcion: 'Ocho preguntas para descubrir qué elemento predomina en ti, con sus fortalezas y lo que conviene cuidar.', ruta: '/test-del-elemento', etiqueta: 'GRATIS' },
      { id: 'calendario-astral', foto: '/fotos/calendario-astral.webp', nombre: 'Calendario Astral', subtitulo: 'Lunas · Retrógrados · Eclipses', descripcion: 'Las fechas exactas de cada fase lunar, retrogradación, eclipse y cambio de signo del Sol.', ruta: '/calendario-astral', etiqueta: 'GRATIS' },
      { id: 'calendario-lunar', foto: '/fotos/calendario-lunar.webp', nombre: 'Calendario Lunar', subtitulo: 'Fases · Signo de la Luna · Cada día', descripcion: 'El mes entero con la fase de la Luna de cada día, en qué signo está y la hora de cada cambio de signo.', ruta: '/calendario-lunar', etiqueta: 'GRATIS' },
      { id: 'mercurio-retrogrado', foto: '/fotos/mercurio-retrogrado.webp', nombre: 'Mercurio Retrógrado', subtitulo: '¿Lo está hoy? · Fechas reales', descripcion: 'Si Mercurio está retrógrado hoy, cuándo empieza y termina cada periodo y qué es en realidad.', ruta: '/mercurio-retrogrado', etiqueta: 'GRATIS' },
      { id: 'horas-planetarias', foto: '/fotos/horas-planetarias.webp', nombre: 'Horas Planetarias', subtitulo: 'El planeta de cada hora · Tu ciudad', descripcion: 'Qué planeta rige la hora actual y las 24 horas del día, con el amanecer y el atardecer de tu ciudad.', ruta: '/horas-planetarias', etiqueta: 'GRATIS' },
      { id: 'solsticios-equinoccios', foto: '/fotos/solsticios-equinoccios.webp', nombre: 'Solsticios y Equinoccios', subtitulo: 'Hora exacta · Cuenta atrás', descripcion: 'La hora exacta de cada solsticio y equinoccio, la cuenta atrás hasta el próximo y su significado tradicional.', ruta: '/solsticios-equinoccios', etiqueta: 'GRATIS' },
      { id: 'eclipses', foto: '/fotos/eclipses.webp', nombre: 'Eclipses desde tu ciudad', subtitulo: 'Solares y lunares · Hora y visibilidad', descripcion: 'Cuándo es cada eclipse de 2026 a 2031, a qué hora empieza en tu ciudad y cuánto se cubre el Sol o la Luna.', ruta: '/eclipses', etiqueta: 'GRATIS' },
      { id: 'tus-tres-grandes', foto: '/fotos/tus-tres-grandes.webp', nombre: 'Tus Tres Grandes', subtitulo: 'Sol · Luna · Ascendente', descripcion: 'Calcula tu Sol, tu Luna y tu Ascendente con tu fecha, hora y ciudad de nacimiento, y lee qué significa cada uno.', ruta: '/tus-tres-grandes', etiqueta: 'GRATIS' },
      { id: 'lilith', foto: '/fotos/lilith.webp', nombre: 'Lilith', subtitulo: 'Astrología · Luna Negra media y verdadera', descripcion: 'Calcula dónde está Lilith hoy y en tu carta, con su versión media y su versión verdadera, y descubre la historia de la figura con sus fuentes.', ruta: '/lilith', etiqueta: 'GRATIS' },
      { id: 'mi-identidad', foto: '/fotos/mi-identidad.webp', nombre: 'Mi identidad simbólica', subtitulo: 'Astrología · Tu fecha vista por varias tradiciones', descripcion: 'Sol, Luna, camino de vida, arcano, animal chino y piedra de tu mes en una sola tarjeta para compartir. Privado y sin IA.', ruta: '/mi-identidad', etiqueta: 'GRATIS' },
      { id: 'retorno-de-saturno', foto: '/fotos/retorno-de-saturno.webp', nombre: 'Tu Retorno de Saturno', subtitulo: 'Astrología · Los 29 años y más', descripcion: 'Descubre cuándo Saturno vuelve al punto donde estaba el día que naciste: fechas exactas de cada paso y qué suele pedir esa etapa.', ruta: '/retorno-de-saturno', etiqueta: 'GRATIS' },
      { id: 'retornos-planetarios', foto: '/fotos/retornos-planetarios.webp', nombre: 'Retornos planetarios', subtitulo: 'Astrología · Venus, Marte y Júpiter', descripcion: 'Descubre cuándo Venus, Marte y Júpiter vuelven al punto donde estaban el día que naciste: fechas exactas, un calendario de los próximos meses y qué suele pedir cada etapa.', ruta: '/retornos-planetarios', etiqueta: 'GRATIS' },
      { id: 'revolucion-solar', foto: '/fotos/revolucion-solar.webp', nombre: 'Revolución solar', subtitulo: 'Astrología · Tu cumpleaños astrológico', descripcion: 'La carta del instante en que el Sol vuelve a su posición natal: ascendente, casas y una lectura opcional del año que empieza.', ruta: '/revolucion-solar', etiqueta: 'GRATIS' },
      { id: 'simbolos', foto: '/fotos/simbolos.webp', nombre: 'Diccionario de símbolos', subtitulo: 'Simbolismo · Animales, objetos y formas', descripcion: 'Qué ha significado cada símbolo en las distintas culturas y qué preguntas puede abrirte hoy: la serpiente, el espejo, la espiral…', ruta: '/simbolos', etiqueta: 'GRATIS' },
      { id: 'mitologias', foto: '/fotos/mitologias.webp', nombre: 'Atlas de mitologías', subtitulo: 'Mitología · Dioses y figuras de cuatro tradiciones', descripcion: 'Quiénes son Atenea, Odín, Isis o Ganesha según sus fuentes, y una pregunta para pensar en cada uno.', ruta: '/mitologias', etiqueta: 'GRATIS' },
      { id: 'valores', foto: '/fotos/valores.webp', nombre: 'Explorador de valores', subtitulo: 'Autoconocimiento · Qué te importa de verdad', descripcion: 'Elige y ordena tus valores personales y mira dónde pueden chocar entre sí. Privado y sin IA.', ruta: '/valores', etiqueta: 'GRATIS' },
      { id: 'fortalezas', foto: '/fotos/fortalezas.webp', nombre: 'Mapa de fortalezas', subtitulo: 'Autoconocimiento · Lo que ya haces bien', descripcion: 'Valora 24 fortalezas personales y mira cuáles te describen más y cómo se reparten. Privado y sin IA.', ruta: '/fortalezas', etiqueta: 'GRATIS' },
      { id: 'pregunta-del-dia', foto: '/fotos/pregunta-del-dia.webp', nombre: 'Pregunta del día', subtitulo: 'Práctica · Una pregunta cada día', descripcion: 'Una pregunta distinta cada día para pensar con calma y, si quieres, escribirla en tu diario.', ruta: '/pregunta-del-dia', etiqueta: 'GRATIS' },
      { id: 'laboratorio-de-decisiones', foto: '/fotos/laboratorio-de-decisiones.webp', nombre: 'Laboratorio de decisiones', subtitulo: 'Práctica · Compara tus opciones', descripcion: 'Pon tus opciones y lo que te importa en una matriz sencilla y mira qué criterio inclina la balanza. Privado y sin IA.', ruta: '/laboratorio-de-decisiones', etiqueta: 'GRATIS' },
      { id: 'mapa-emocional', foto: '/fotos/mapa-emocional.webp', nombre: 'Mapa emocional', subtitulo: 'Autoconocimiento · Ponle nombre a lo que sientes', descripcion: 'Cinco familias y veinte matices de emociones, con una pregunta para pensar y un registro privado de tus últimos días.', ruta: '/mapa-emocional', etiqueta: 'GRATIS' },
      { id: 'herbario', foto: '/fotos/herbario.webp', nombre: 'Herbario tradicional', subtitulo: 'Folclore · Doce plantas y su historia', descripcion: 'Qué han contado las tradiciones de la lavanda, el romero, la ruda o el muérdago. Historia y folclore, no medicina.', ruta: '/herbario', etiqueta: 'GRATIS' },
      { id: 'academia-de-tarot', foto: '/fotos/academia-de-tarot.webp', nombre: 'Academia de tarot', subtitulo: 'Estudio · Los 22 arcanos mayores', descripcion: 'Estudia cada arcano con tarjetas y practica con preguntas cortas: imagen, número, nombre y significado. Tu avance se guarda solo en tu dispositivo.', ruta: '/academia-de-tarot', etiqueta: 'GRATIS' },
      { id: 'academia-de-runas', foto: '/fotos/academia-de-runas.webp', nombre: 'Academia de runas', subtitulo: 'Estudio · Las 24 runas del Futhark', descripcion: 'Aprende el signo, el nombre, la letra y el significado de cada runa con tarjetas y series de preguntas. Gratis y sin IA.', ruta: '/academia-de-runas', etiqueta: 'GRATIS' },
      { id: 'retos', foto: '/fotos/retos.webp', nombre: 'Retos de siete días', subtitulo: 'Práctica · Gratitud, calma e intención', descripcion: 'Tres retos cortos con una propuesta pequeña cada día y un seguimiento privado. Una forma de dar ritmo a la semana.', ruta: '/retos', etiqueta: 'GRATIS' },
      { id: 'mi-evolucion', foto: '/fotos/mi-evolucion.webp', nombre: 'Mi evolución', subtitulo: 'Práctica · Tu recorrido con fechas', descripcion: 'Un repaso privado de tus retos, academias, hábitos y emociones con una línea temporal. Cuenta lo hecho, sin notas ni comparaciones.', ruta: '/mi-evolucion', etiqueta: 'GRATIS' },
      { id: 'habitos', foto: '/fotos/habitos.webp', nombre: 'Hábitos por ciclos lunares', subtitulo: 'Práctica · De luna nueva a luna nueva', descripcion: 'Elige hasta cinco hábitos pequeños y márcalos durante un ciclo lunar con las fases reales de la Luna.', ruta: '/habitos', etiqueta: 'GRATIS' },
      { id: 'geometria-sagrada', foto: '/fotos/geometria-sagrada.webp', nombre: 'Geometría sagrada', subtitulo: 'Geometría · Figuras y sólidos platónicos', descripcion: 'Dibuja la flor de la vida y la espiral áurea paso a paso y gira los cinco sólidos platónicos. Interactivo y sin IA.', ruta: '/geometria-sagrada', etiqueta: 'GRATIS' },
      { id: 'compatibilidad-signos', foto: '/fotos/compatibilidad-signos.webp', nombre: 'Compatibilidad de Signos', subtitulo: 'Astrología · 78 parejas', descripcion: 'Aspecto, elementos y modalidades entre dos signos del zodiaco, con una lectura para reflexionar.', ruta: '/compatibilidad-signos', etiqueta: 'GRATIS' },
      { id: 'transitos', foto: '/fotos/transitos.webp', nombre: 'Tránsitos Planetarios', subtitulo: 'Luna · Retrógrados · Energía del día', descripcion: 'Qué planetas te afectan hoy y cómo trabajar con esa energía.', ruta: '/transitos', etiqueta: 'DIARIO' },
      { id: 'numerologia', foto: '/portada/numerologia.webp', nombre: 'Numerología', subtitulo: 'Tradición pitagórica · Número de vida', descripcion: 'Tu número de vida, propósito, fortalezas, desafíos y carrera.', ruta: '/numerologia' },
      { id: 'numerologia-nombre', foto: '/fotos/numerologia-nombre.webp', nombre: 'Numerología del Nombre', subtitulo: 'Expresión · Alma · Personalidad', descripcion: 'Tres números ocultos en tu nombre revelan cómo te expresas y qué anhelas.', ruta: '/numerologia-nombre' },
      { id: 'numerologia-universal', foto: '/fotos/numerologia-universal.webp', nombre: 'Numerología del Día', subtitulo: 'Año · Mes · Día Universal', descripcion: 'La energía numerológica universal de hoy y cómo interactúa con tu año personal.', ruta: '/numerologia-universal', etiqueta: 'DIARIO' },
      { id: 'camino-de-vida', foto: '/fotos/camino-de-vida.webp', nombre: 'Tu Camino de Vida', subtitulo: 'Numerología · Número de vida', descripcion: 'Suma las cifras de tu fecha de nacimiento y descubre tu número del camino de vida, con su significado, sus fortalezas y sus desafíos.', ruta: '/camino-de-vida', etiqueta: 'GRATIS' },
      { id: 'ano-personal', foto: '/fotos/ano-personal.webp', nombre: 'Año Personal', subtitulo: 'Numerología · Tu ciclo actual', descripcion: '¿En qué año personal estás? Cada año del ciclo de 9 tiene una energía única.', ruta: '/ano-personal' },
      { id: 'compatibilidad', foto: '/fotos/compatibilidad.webp', nombre: 'Compatibilidad', subtitulo: 'Numerología · Dos personas', descripcion: 'Explora la energía numerológica entre dos personas.', ruta: '/compatibilidad' },
      { id: 'horoscopo-chino', foto: '/fotos/horoscopo-chino.webp', nombre: 'Horóscopo Chino', subtitulo: 'Tu animal · Año nuevo lunar real', descripcion: 'Tu animal y tu elemento con el año nuevo lunar, y cómo se relacionan con el año en curso y el que viene.', ruta: '/horoscopo-chino', etiqueta: 'GRATIS' },
      { id: 'bazi', foto: '/fotos/bazi.webp', nombre: 'BaZi', subtitulo: 'Cuatro Pilares · China', descripcion: 'Tu energía esencial y ciclos de vida según la astrología china.', ruta: '/bazi' },
      { id: 'zi-wei', foto: '/fotos/zi-wei.webp', nombre: 'Zi Wei Dou Shu', subtitulo: 'Estrella Púrpura · China', descripcion: '12 palacios de vida. Explora el área que más te preocupa ahora.', ruta: '/zi-wei' },
      { id: 'tzolkin', foto: '/fotos/tzolkin.webp', nombre: 'Tzolkʼin', subtitulo: 'Calendario maya · Tradición viva', descripcion: 'Tu signo en el calendario sagrado maya de 260 días.', ruta: '/tzolkin' },
      { id: 'horoscopo-celtico', foto: '/fotos/horoscopo-celtico.webp', nombre: 'Horóscopo Celta', subtitulo: 'Los 13 árboles · Inspiración celta', descripcion: 'Cada fecha de nacimiento corresponde a un árbol sagrado celta.', ruta: '/horoscopo-celtico' },
    ]
  },
  {
    nombre: 'Místico',
    tradiciones: [
      { id: 'luna', foto: '/portada/luna.webp', nombre: 'Oracle Lunar', subtitulo: 'Fase lunar real · Hoy', descripcion: 'La fase lunar de hoy y su energía para tu vida.', ruta: '/luna', etiqueta: 'DIARIO' },
      { id: 'numeros-angelicales', foto: '/fotos/numeros-angelicales.webp', nombre: 'Números Angelicales', subtitulo: '111 · 444 · 1111 · Cualquier número', descripcion: 'Qué significa el número que ves una y otra vez, dígito a dígito y desde la numerología.', ruta: '/numeros-angelicales', etiqueta: 'GRATIS' },
      { id: 'enciclopedia', foto: '/fotos/enciclopedia.webp', nombre: 'Enciclopedia Espiritual', subtitulo: 'Cristales · Chakras · Runas · Ogham', descripcion: 'Qué significa cada cristal, chakra, runa y letra del Ogham, explicado desde la tradición.', ruta: '/enciclopedia', etiqueta: 'GRATIS' },
      { id: 'rueda', foto: '/fotos/rueda.webp', nombre: 'Rueda del Año', subtitulo: 'Ciclo estacional · Tradición pagana', descripcion: 'Los 8 Sabbats y la sabiduría de cada estación del año.', ruta: '/rueda' },
      { id: 'elementos', foto: '/fotos/elementos.webp', nombre: 'Oracle Elemental', subtitulo: 'Los cinco elementos', descripcion: 'Fuego, Agua, Tierra, Aire y Éter — explora desde la energía elemental.', ruta: '/elementos' },
      { id: 'chakras', foto: '/fotos/chakras.webp', nombre: 'Chakra Oracle', subtitulo: 'Sistema de chakras · Tradición hindú', descripcion: 'Explora los 7 chakras y cuál necesita atención en tu vida ahora mismo.', ruta: '/chakras' },
      { id: 'feng-shui', foto: '/fotos/feng-shui.webp', nombre: 'Feng Shui · Bagua', subtitulo: 'Mapa energético · Las 9 áreas de vida', descripcion: 'Activa las 9 áreas del mapa Bagua en tu espacio para armonizar prosperidad, amor, carrera y más.', ruta: '/feng-shui' },
      { id: 'piedra-de-nacimiento', foto: '/fotos/piedra-de-nacimiento.webp', nombre: 'Piedra, Flor y Color de Nacimiento', subtitulo: 'Tradición · Los doce meses', descripcion: 'Descubre la piedra, la flor y el color que la tradición asocia a tu mes de nacimiento, y lo que simbolizan.', ruta: '/piedra-de-nacimiento', etiqueta: 'GRATIS' },
      { id: 'cristales', foto: '/fotos/cristales.webp', nombre: 'Cristaloterapia', subtitulo: '10 cristales · Tradiciones del mundo', descripcion: 'Propiedades, usos y lectura personalizada de cristales y piedras.', ruta: '/cristales' },
      { id: 'plantas', foto: '/fotos/plantas.webp', nombre: 'Plant Oracle', subtitulo: 'Simbolismo vegetal · Tradiciones del mundo', descripcion: 'Cada planta lleva un mensaje. Explora el simbolismo de la naturaleza.', ruta: '/plantas' },
      { id: 'color', foto: '/fotos/color.webp', nombre: 'Color Oracle', subtitulo: 'Cromoterapia simbólica · Tradiciones', descripcion: '¿Qué color te atrae hoy? Explora su significado en diferentes culturas.', ruta: '/color' },
      { id: 'suenos', foto: '/fotos/suenos.webp', nombre: 'Oracle de Sueños', subtitulo: 'Psicología · Simbolismo', descripcion: 'Interpreta tus sueños con psicología jungiana y simbolismo universal.', ruta: '/suenos' },
      { id: 'animales', foto: '/fotos/animales.webp', nombre: 'Simbolismo Animal', subtitulo: 'Arquetipos · Tradiciones del mundo', descripcion: 'Explora el simbolismo de tu animal guía en diferentes culturas.', ruta: '/animales' },
      { id: 'presagios', foto: '/fotos/presagios.webp', nombre: 'Presagios y Señales', subtitulo: 'Sincronicidad · Simbolismo', descripcion: '¿Hay una señal que se repite en tu vida? Exploramos su significado.', ruta: '/presagios' },
      { id: 'sincronicidad', foto: '/fotos/sincronicidad.webp', nombre: 'Sincronicidad', subtitulo: 'Números ángel · Patrones', descripcion: '¿Ves 11:11, 333, 444? Explora el significado de los números que se repiten.', ruta: '/sincronicidad' },
      { id: 'scrying', foto: '/fotos/scrying.webp', nombre: 'Scrying', subtitulo: 'Contemplación · Visión interior', descripcion: 'Contempla la esfera de cristal y deja emerger las visiones simbólicas.', ruta: '/scrying' },
    ]
  },
  {
    nombre: 'Práctica Espiritual',
    tradiciones: [
      { id: 'meditacion', foto: '/fotos/meditacion.webp', nombre: 'Meditación', subtitulo: '5 meditaciones guiadas · Timer integrado', descripcion: 'Respiración, body scan, luna llena, chakras y gratitud con timer paso a paso.', ruta: '/meditacion' },
      { id: 'respiracion-guiada', foto: '/fotos/respiracion-guiada.webp', nombre: 'Respiración guiada', subtitulo: 'Burbuja que respira contigo · Sonido suave', descripcion: 'Caja, 4-7-8, coherente y retenciones largas, con una burbuja y un contador que te marcan el ritmo.', ruta: '/respiracion-guiada', etiqueta: 'GRATIS' },
      { id: 'rezados-canarios', foto: '/fotos/rezados-pintaderas.webp', nombre: 'Rezados y ensalmos', subtitulo: 'Tradición oral · Canarias, Asturias, Galicia y más', descripcion: 'Rezados de Canarias, Asturias, Galicia, Portugal, Chile, Escocia e Irlanda. Patrimonio y fe popular, no medicina.', ruta: '/rezados-canarios', etiqueta: 'GRATIS' },
      { id: 'rituales', foto: '/fotos/rituales.webp', nombre: 'Rituales', subtitulo: 'Paso a paso · Luna · Protección · Manifestación', descripcion: 'Guías completas para rituales de luna nueva, luna llena, protección y más.', ruta: '/rituales' },
      { id: 'afirmaciones', foto: '/fotos/afirmaciones.webp', nombre: 'Afirmaciones', subtitulo: 'Por signo · Por tema · Modo práctica', descripcion: 'Afirmaciones diarias personalizadas con contador de repeticiones.', ruta: '/afirmaciones' },
      { id: 'manifestacion', foto: '/fotos/manifestacion.webp', nombre: 'Diario de Manifestación', subtitulo: 'Gratitud · Intención · Reflexión', descripcion: 'Journaling guiado con IA conectado a la fase lunar y tu año personal.', ruta: '/manifestacion' },
      { id: 'vision-board', foto: '/fotos/vision-board.webp', nombre: 'Vision Board', subtitulo: '6 áreas de vida · IA activadora', descripcion: 'Define tus intenciones en 6 áreas y actívalas con IA y energía lunar.', ruta: '/vision-board' },
      { id: 'diario', foto: '/fotos/diario.webp', nombre: 'Diario Espiritual', subtitulo: 'Sueños · Gratitud · Sincronicidades', descripcion: 'Tu diario personal con contexto lunar y carta del día integrados.', ruta: '/diario' },
      { id: 'palmisteria', foto: '/fotos/palmisteria.webp', nombre: 'Palmistería', subtitulo: 'Lectura de mano · Tradiciones del mundo', descripcion: 'Explora las líneas y montes de tu mano con interpretación IA.', ruta: '/palmisteria' },
    ]
  },
  {
    nombre: 'Caminos Paganos',
    tradiciones: [
      { id: 'pagan', foto: '/fotos/pagan.webp', nombre: 'Caminos Paganos', subtitulo: 'Norse · Helénico · Egipcio · Celta · Eslavo · Wicca', descripcion: 'Explora preguntas desde seis grandes tradiciones espirituales del mundo.', ruta: '/pagan' },
    ]
  },
  {
    nombre: 'Autoconocimiento',
    tradiciones: [
      { id: 'arquetipo', foto: '/fotos/arquetipo.webp', nombre: 'Test de Arquetipo', subtitulo: 'Psicología jungiana · 9 arquetipos', descripcion: '5 preguntas revelan tu arquetipo dominante y tu sombra personal.', ruta: '/arquetipo' },
      { id: 'biorritmos', foto: '/fotos/biorritmos.webp', nombre: 'Biorritmos', subtitulo: 'Ciclos vitales · Físico · Emocional · Mental', descripcion: 'Tus cuatro ciclos vitales de hoy y cómo trabajar con ellos.', ruta: '/biorritmos' },
      { id: 'rueda-vida', foto: '/fotos/rueda-vida.webp', nombre: 'Rueda de la Vida', subtitulo: '8 áreas de vida · Evaluación', descripcion: 'Evaluación completa de tu vida con análisis IA y plan de acción.', ruta: '/rueda-vida' },
    ]
  },
]

const esGratis = (item: Tradicion): boolean => item.etiqueta === 'GRATIS'

/** Cuántas herramientas gratuitas hay, sin contar dos veces las que están en dos categorías. */
const TOTAL_GRATIS = new Set(CATEGORIAS.flatMap(c => c.tradiciones.filter(esGratis).map(i => i.id))).size

/** La agrupación elegida se recuerda mientras la app siga abierta, para no perderla al volver de una herramienta. */
const CLAVE_AGRUPACION = 'semitua_agrupacion'
function agrupacionGuardada(): Agrupacion {
  try {
    return sessionStorage.getItem(CLAVE_AGRUPACION) === 'regiones' ? 'regiones' : 'categorias'
  } catch {
    return 'categorias'
  }
}

/** Sin mayúsculas ni acentos, para que «meditacion» encuentre «Meditación». */
function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function irASeccion(id: string): void {
  const el = document.getElementById(id)
  if (!el) return
  const reducir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'start' })
}

function TarjetaTradicion({ item }: { item: Categoria['tradiciones'][number] }) {
  return (
    <Link
      to={item.ruta}
      className={`group flex min-h-[7.5rem] items-stretch overflow-hidden rounded-2xl border bg-[#0d0015] text-left transition ${
        item.destacado ? 'border-purple-500/50 hover:border-purple-400' : 'border-white/15 hover:border-purple-500/50'
      } ${FOCO}`}
    >
      {/* Foto a pleno alto: se recorta, no se deforma, si el texto crece */}
      <div aria-hidden="true" className="relative w-[5.5rem] max-w-[27%] flex-shrink-0 self-stretch overflow-hidden">
        <img
          src={item.foto}
          width={520}
          height={650}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06] motion-reduce:transition-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#0d0015]/60" />
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-between gap-3 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="break-words font-display text-2xl font-medium leading-tight text-white">{item.nombre}</h3>
            {item.etiqueta && (
              <span className="rounded-full border border-[#C8980A]/60 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-widest text-[#C8980A]">
                {item.etiqueta}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-purple-300">{item.subtitulo}</p>
          <p className="mt-2 text-xs leading-relaxed text-white/50">{item.descripcion}</p>
          {/* Solo al agrupar por regiones: de dónde viene, o por qué aparece aquí además de en su sitio */}
          {item.origen && (
            <p className="mt-2 text-xs text-[#C8980A]"><span>Origen:</span> <span>{item.origen}</span></p>
          )}
          {item.aporta && <p className="mt-2 text-xs text-[#C8980A]">{item.aporta}</p>}
        </div>
        <span aria-hidden="true" className="flex-shrink-0 text-xl text-purple-300">›</span>
      </div>
    </Link>
  )
}

export default function Tradiciones() {
  const [busqueda, setBusqueda] = useState('')
  const [soloGratis, setSoloGratis] = useState(false)
  const [agrupacion, setAgrupacion] = useState<Agrupacion>(agrupacionGuardada)
  const consulta = normalizar(busqueda.trim())

  const agrupar = (valor: Agrupacion) => {
    // Solo el cambio a regiones: volver a pulsar lo ya elegido no cuenta, y no se anota nada más
    if (valor === 'regiones' && agrupacion !== 'regiones') void registrarEvento({ evento: 'agrupar_regiones' })
    setAgrupacion(valor)
    try {
      sessionStorage.setItem(CLAVE_AGRUPACION, valor)
    } catch {
      // Sin almacenamiento: la elección vale solo para esta pantalla
    }
  }

  // Con el filtro, cada categoría conserva solo sus herramientas gratuitas y las que se quedan vacías desaparecen.
  const categorias = useMemo(
    () => soloGratis
      ? CATEGORIAS.map(c => ({ ...c, tradiciones: c.tradiciones.filter(esGratis) })).filter(c => c.tradiciones.length > 0)
      : CATEGORIAS,
    [soloGratis],
  )

  const secciones = useMemo<Categoria[]>(
    () => agrupacion === 'regiones' ? porRegiones(categorias.flatMap(c => c.tradiciones)) : categorias,
    [agrupacion, categorias],
  )

  // Con búsqueda se muestra una lista plana y sin repetidos (algunas herramientas están en dos categorías).
  // Se busca en el texto original y en el traducido, para que funcione en cualquier idioma.
  const resultados = useMemo(() => {
    if (!consulta) return []
    const vistos = new Set<string>()
    const salida: Tradicion[] = []
    for (const cat of categorias) {
      for (const item of cat.tradiciones) {
        if (vistos.has(item.id)) continue
        const pajar = normalizar([
          item.nombre, item.subtitulo, item.descripcion,
          t(item.nombre), t(item.subtitulo), t(item.descripcion),
        ].join(' '))
        if (pajar.includes(consulta)) { vistos.add(item.id); salida.push(item) }
      }
    }
    return salida
  }, [consulta, categorias])

  return (
    <main className="min-h-screen overflow-x-clip bg-[#0d0015] text-white">

      {/* Cabecera: la foto del cielo ocupa solo este bloque y se funde con el fondo por abajo */}
      <div className="relative isolate">
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <img
            src="/portada/cielo-720.webp"
            srcSet="/portada/cielo-720.webp 720w, /portada/cielo-1280.webp 1280w"
            sizes="100vw"
            width={1280}
            height={1707}
            alt=""
            className="h-full w-full object-cover object-[70%_25%]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0d0015]/55 via-[#0d0015]/25 to-[#0d0015]" />
        </div>

        <div className="mx-auto w-full max-w-md px-4 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))] md:max-w-3xl">
          <header className="flex items-center justify-between gap-3">
            <Link to="/universo" className={`text-sm text-white ${FOCO}`}>← Volver</Link>
            <SelectorIdioma compacto />
          </header>

          <div className="mt-12">
            <h1 className="text-balance font-display text-[clamp(2.25rem,10vw,3rem)] font-medium italic leading-[1.08] text-white [text-shadow:0_2px_28px_rgba(13,0,21,0.95)]">
              Explorar Tradiciones
            </h1>
            <p className="mt-2 text-sm text-white [text-shadow:0_1px_12px_rgba(13,0,21,0.95)]">57+ herramientas espirituales</p>
          </div>

          {/* Buscador */}
          <div className="mt-6">
            <label className="relative block">
              <span className="sr-only">Buscar una tradición</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/50">
                <circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" />
              </svg>
              <input
                type="search"
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                placeholder="Buscar una tradición"
                autoComplete="off"
                enterKeyHint="search"
                className="w-full rounded-2xl border border-white/15 bg-[#0d0015] py-3.5 pl-12 pr-4 text-base text-white outline-none transition placeholder:text-white/50 focus:border-[#C8980A]"
              />
            </label>
          </div>

          {/* Cómo se agrupa la lista */}
          <div role="group" aria-label="Agrupar por" className="mt-3 flex flex-wrap items-center gap-2">
            <span aria-hidden="true" className="text-sm text-white/50">Agrupar por</span>
            {([['categorias', 'Categorías'], ['regiones', 'Regiones']] as const).map(([valor, nombre]) => (
              <button
                key={valor}
                type="button"
                aria-pressed={agrupacion === valor}
                onClick={() => agrupar(valor)}
                className={`rounded-full border px-4 py-2 text-sm text-white transition ${FOCO} ${
                  agrupacion === valor ? 'border-[#C8980A] bg-[#C8980A]/20' : 'border-white/15 bg-[#0d0015] hover:border-[#C8980A]/60'
                }`}
              >
                {nombre}
              </button>
            ))}
          </div>
          {agrupacion === 'regiones' && (
            <p className="mt-2 text-sm text-white/50">Cada herramienta va en la región donde nace el sistema que usa, no donde se practica hoy.</p>
          )}

          {/* Filtro: deja a la vista solo las herramientas con la etiqueta GRATIS */}
          <div className="mt-3">
            <button
              type="button"
              aria-pressed={soloGratis}
              onClick={() => setSoloGratis(v => !v)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm text-white transition ${FOCO} ${
                soloGratis ? 'border-[#C8980A] bg-[#C8980A]/20' : 'border-white/15 bg-[#0d0015] hover:border-[#C8980A]/60'
              }`}
            >
              <span aria-hidden="true" className={`flex h-4 w-4 items-center justify-center rounded-full border text-[0.6rem] leading-none ${soloGratis ? 'border-[#C8980A] bg-[#C8980A] text-[#0d0015]' : 'border-white/50 text-transparent'}`}>✓</span>
              Solo las gratuitas
            </button>
            {soloGratis && (
              <p className="mt-2 text-xs text-white/50" aria-live="polite">
                {`${TOTAL_GRATIS} herramientas gratuitas, abiertas a todo el mundo.`}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md px-4 pb-[max(4rem,env(safe-area-inset-bottom))] md:max-w-3xl">

        {consulta ? (
          <section className="mt-6 flex flex-col gap-3" aria-live="polite">
            {resultados.length > 0
              ? resultados.map(item => <TarjetaTradicion key={item.id} item={item} />)
              : <p className="rounded-2xl border border-white/15 bg-[#0d0015] p-5 text-sm text-white/50">No hay tradiciones con esa búsqueda.</p>}
          </section>
        ) : (
          <>
            {/* Saltos a cada categoría */}
            <nav className="sticky top-0 z-20 -mx-4 overflow-x-auto bg-[#0d0015] px-4 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <ul className="flex gap-2">
                {secciones.map((cat, i) => (
                  <li key={cat.nombre} className="flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => irASeccion(`categoria-${i}`)}
                      className={`whitespace-nowrap rounded-full border border-white/15 px-4 py-2 text-sm text-white transition hover:border-purple-500/50 ${FOCO}`}
                    >
                      {cat.nombre}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="mt-6 flex flex-col gap-10">
              {secciones.map((cat, i) => (
                <section key={cat.nombre} id={`categoria-${i}`} className="scroll-mt-[5rem] flex flex-col gap-3">
                  <h2 className="mb-1 text-balance border-b border-[#C8980A]/40 pb-3 font-display text-[2rem] font-medium italic leading-[1.15] text-white">
                    {cat.nombre}
                  </h2>
                  {cat.nota && <p className="text-xs leading-relaxed text-white/50">{cat.nota}</p>}
                  {cat.tradiciones.map(item => <TarjetaTradicion key={item.id} item={item} />)}
                </section>
              ))}
            </div>
          </>
        )}

        <div className="mt-12 rounded-2xl border border-white/15 bg-[#0d0015] p-4 text-center">
          <p className="text-xs leading-relaxed text-white/50">Exploramos, no apropiamos. Cada tradición se presenta con su contexto cultural original.</p>
        </div>

        <div className="mt-6 text-center">
          <Link to="/disclaimer" className={`text-sm text-white/50 underline underline-offset-4 transition hover:text-white ${FOCO}`}>Aviso Legal</Link>
        </div>

      </div>
    </main>
  )
}
