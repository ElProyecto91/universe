// src/lib/preguntaDelDia.ts
// ============================================================
// Semitua — Pregunta del día
// Una pregunta de reflexión distinta cada día, elegida por la fecha del dispositivo: sin IA, sin red, sin cuenta y sin guardar nada. Las
// preguntas abren la reflexión; ninguna predice ni diagnostica. Para escribir la respuesta se enlaza al Diario espiritual que ya existe
// (/diario). Módulo puro (sin React ni red): lo prueba Node.
// ============================================================

export const RUTA_PREGUNTA = '/pregunta-del-dia'

/** Preguntas para pensar. Nunca predicen ni diagnostican: abren la reflexión. Cada una es una clave del diccionario. */
export const PREGUNTAS: readonly string[] = [
  '¿Qué pequeña cosa de hoy te gustaría recordar dentro de un año?',
  '¿Qué has hecho hoy que habría sorprendido a quien eras hace cinco años?',
  '¿Qué necesitas soltar esta semana?',
  '¿Con quién te sentiste tú de verdad hoy?',
  '¿Qué te dio energía hoy y qué te la quitó?',
  '¿Qué agradeces hoy que ayer no habías notado?',
  '¿Qué conversación estás evitando y qué te haría falta para tenerla?',
  '¿Qué le dirías hoy a alguien que quieres si estuviera en tu situación?',
  '¿Qué parte de tu cuerpo necesita atención hoy y qué puedes darle?',
  '¿Qué has aprendido últimamente sobre ti?',
  '¿En qué momento del día te sentiste más en calma?',
  '¿Qué pequeña cosa podrías hacer mañana para cuidarte?',
  '¿Qué te gustaría cambiar de tu rutina de las mañanas?',
  '¿Qué has dejado pendiente que sigue pesándote?',
  '¿Qué costumbre o tradición te hace sentir en casa?',
  '¿A quién echas de menos y qué le dirías?',
  '¿Qué límite te gustaría poner y todavía no has puesto?',
  '¿Cuándo fue la última vez que hiciste algo solo por placer?',
  '¿Qué sería suficiente para ti hoy?',
  '¿Qué miedo te acompaña estos días y qué haría falta para mirarlo de frente?',
  '¿Qué te hizo reír últimamente?',
  '¿Qué decisión estás posponiendo y qué información te falta?',
  '¿Qué lugar te devuelve la calma y cuándo podrías ir?',
  '¿Qué valor tuyo has vivido hoy?',
  '¿Qué podrías perdonarte hoy?',
  '¿Qué historia te cuentas sobre ti que quizá ya no necesitas?',
  '¿Qué te gustaría empezar y qué lo frena?',
  '¿Qué has hecho hoy que te enorgullece, por pequeño que sea?',
  '¿Qué momento de hoy te gustaría repetir?',
  '¿Qué relación te nutre y cómo puedes cuidarla?',
  '¿Qué te pide tu cuerpo cuando estás cansado y cuánto lo escuchas?',
  '¿Qué ha cambiado en ti desde la última luna nueva?',
  '¿Qué quieres sembrar en las próximas semanas?',
  '¿Qué has cosechado de lo que sembraste hace tiempo?',
  '¿Qué silencio necesitas hoy?',
  '¿Qué te gustaría que los demás supieran de ti?',
  '¿Qué rutina pequeña te hace bien y cuál podrías añadir?',
  '¿Qué pasaría si hoy no tuvieras que demostrar nada a nadie?',
  '¿Qué sueño o idea vuelve a ti una y otra vez?',
  '¿Qué cosa buena te ha pasado esta semana y casi pasa desapercibida?',
]

const dos = (n: number) => String(n).padStart(2, '0')

/** AAAA-MM-DD del día civil local */
export const fechaLocal = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`

/** ¿Es una fecha AAAA-MM-DD que existe de verdad? */
export function fechaValida(iso: unknown): iso is string {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const [a, m, d] = iso.split('-').map(Number)
  const f = new Date(Date.UTC(a, m - 1, d))
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d
}

/** Número de día civil de una fecha AAAA-MM-DD (sin husos ni horario de verano) */
function numeroDeDia(iso: string): number {
  const [a, m, d] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(a, m - 1, d) / 86_400_000)
}

/** Índice de la pregunta de un día: cambia cada día, salen todas en orden y nunca la misma dos días seguidos */
export function indicePregunta(iso: string): number {
  return ((numeroDeDia(iso) % PREGUNTAS.length) + PREGUNTAS.length) % PREGUNTAS.length
}

export const preguntaDelDia = (iso: string): string => PREGUNTAS[indicePregunta(iso)]

/** La pregunta siguiente (o anterior) a la que se muestra, para «Otra pregunta». Da la vuelta al llegar al final de la lista. */
export function preguntaVecina(actual: string, paso: 1 | -1 = 1): string {
  const i = PREGUNTAS.indexOf(actual)
  const base = i < 0 ? 0 : i
  return PREGUNTAS[(base + paso + PREGUNTAS.length) % PREGUNTAS.length]
}

export const TEXTO_NOTA = 'Estas preguntas son un espacio para pensar, no una terapia ni un test. No hay respuestas correctas, y puedes dejar en blanco las que no te apetezca contestar.'
