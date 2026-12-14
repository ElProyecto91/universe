export const TRANSITOS_HOY = [
  {
    planeta: 'Luna',
    simbolo: '🌙',
    tipo: 'Tránsito diario',
    descripcion: (signo: string) => `La Luna transita por ${signo} hoy, activando emociones relacionadas con ${LUNA_EN_SIGNOS[signo] || 'la intuición y el cuidado'}.`,
    impacto: 'Emociones · Instintos · Vida doméstica',
  },
  {
    planeta: 'Mercurio',
    simbolo: '☿',
    tipo: 'Tránsito mental',
    descripcion: (signo: string) => `Mercurio en ${signo} favorece ${MERCURIO_EN_SIGNOS[signo] || 'la comunicación y el pensamiento'}. Ideas que fluyen con mayor claridad.`,
    impacto: 'Comunicación · Mente · Aprendizaje',
  },
]

export const LUNA_EN_SIGNOS: Record<string, string> = {
  Aries: 'la acción impulsiva, la valentía y los nuevos comienzos. Energía alta pero impaciente',
  Tauro: 'la estabilidad, los placeres sensoriales y la necesidad de seguridad material',
  Géminis: 'la comunicación, la curiosidad y la necesidad de variedad e información',
  Cáncer: 'el hogar, la familia y las emociones profundas. Sensibilidad al máximo',
  Leo: 'la expresión creativa, el amor propio y el deseo de ser visto y reconocido',
  Virgo: 'el análisis, el orden y la necesidad de ser útil y eficiente',
  Libra: 'las relaciones, la armonía y la necesidad de equilibrio y belleza',
  Escorpio: 'la intensidad emocional, la transformación y los deseos más profundos',
  Sagitario: 'la libertad, la filosofía y el deseo de expansión y aventura',
  Capricornio: 'la ambición, la responsabilidad y la necesidad de lograr metas concretas',
  Acuario: 'la originalidad, la comunidad y la necesidad de libertad e innovación',
  Piscis: 'la espiritualidad, la empatía y la conexión con lo invisible',
}

export const MERCURIO_EN_SIGNOS: Record<string, string> = {
  Aries: 'el pensamiento directo, rápido e impulsivo. Habla antes de pensar',
  Tauro: 'el pensamiento lento, metódico y práctico. Las ideas necesitan tiempo para madurar',
  Géminis: 'la comunicación brillante, versátil y rápida. Ideas que fluyen en todas direcciones',
  Cáncer: 'el pensamiento intuitivo y emocional. La memoria y el pasado influyen en las decisiones',
  Leo: 'la expresión dramática, creativa y carismática. Las palabras tienen fuerza y presencia',
  Virgo: 'el análisis preciso y crítico. Atención al detalle y pensamiento metódico',
  Libra: 'la diplomacia y la capacidad de ver todos los lados. Indecisión como efecto secundario',
  Escorpio: 'la investigación profunda y el pensamiento estratégico. Mente que descubre secretos',
  Sagitario: 'el pensamiento filosófico y expansivo. Las grandes ideas más que los detalles',
  Capricornio: 'la planificación estratégica y el pensamiento práctico orientado a resultados',
  Acuario: 'el pensamiento original, innovador y poco convencional. Ideas adelantadas a su tiempo',
  Piscis: 'la intuición poética y el pensamiento no lineal. Imaginación desbordante',
}

// Retrogradaciones y signo de la Luna calculados con efemérides reales (src/lib/efemerides.ts, astronomy-engine).
// Antes había una tabla fija de 2026 con fechas incorrectas y una fórmula de la Luna por ciclo medio.
// El motor se carga bajo demanda: pesa unos 23 KB comprimidos y la portada no lo necesita para pintarse.

export interface RetrogradoActivo {
  planeta: 'Mercurio' | 'Venus' | 'Marte'
  signo: string
  consejo: string
}

const CONSEJOS: Record<RetrogradoActivo['planeta'], string> = {
  Mercurio: 'Revisa contratos, evita decisiones importantes, comunica con extra cuidado.',
  Venus: 'Revisa relaciones pasadas, evita compras grandes, trabaja el amor propio.',
  Marte: 'Reorganiza proyectos, evita iniciar guerras, dirige la energía hacia dentro.',
}

/** Mercurio, Venus y Marte, los de la lista de avisos de la portada, si están retrógrados en este momento. */
export async function getRetrogradosActivos(ahora: Date = new Date()): Promise<RetrogradoActivo[]> {
  const E = await import('../efemerides')
  return (['Mercurio', 'Venus', 'Marte'] as const)
    .filter(c => E.esRetrogrado(c, ahora))
    .map(c => ({ planeta: c, signo: E.signoDe(E.longitud(c, ahora)).signo, consejo: CONSEJOS[c] }))
}

export async function getLunaEnSignoHoy(ahora: Date = new Date()): Promise<string> {
  const E = await import('../efemerides')
  return E.signoDe(E.longitud('Luna', ahora)).signo
}
