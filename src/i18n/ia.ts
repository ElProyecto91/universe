// src/i18n/ia.ts
// ============================================================
// Semitua — La IA responde en el idioma de la persona
//
// Los prompts del proyecto están escritos en español y empiezan con la misma instrucción de
// formato. Para otro idioma se sustituye esa línea por su equivalente (que además fija el idioma
// de la respuesta). En español el prompt NO cambia ni un carácter, así que la caché compartida
// del servidor, que se indexa por el texto del prompt, sigue valiendo.
// ============================================================

import type { IdiomaCodigo, IdiomaExtranjero } from './idiomas'

export const PREFIJO_PROMPT_ES = 'Escribe en español, en prosa, sin listas, sin asteriscos, sin markdown.'

const INSTRUCCION: Record<IdiomaExtranjero, string> = {
  en: 'Write in English, in flowing prose, with no lists, no asterisks and no markdown. The instructions below are in Spanish, but your whole reply must be in English; use the names customary in English for cards, signs, planets, runes and symbols.',
  pt: 'Escreve em português europeu, em prosa corrida, sem listas, sem asteriscos e sem markdown. As instruções abaixo estão em espanhol, mas toda a tua resposta deve ser em português; usa os nomes habituais em português para cartas, signos, planetas, runas e símbolos.',
  fr: 'Écris en français, en prose, sans listes, sans astérisques et sans markdown. Les instructions ci-dessous sont en espagnol, mais toute ta réponse doit être en français ; utilise les noms usuels en français pour les cartes, les signes, les planètes, les runes et les symboles.',
  it: 'Scrivi in italiano, in prosa, senza elenchi, senza asterischi e senza markdown. Le istruzioni qui sotto sono in spagnolo, ma tutta la tua risposta deve essere in italiano; usa i nomi consueti in italiano per carte, segni, pianeti, rune e simboli.',
  de: 'Schreibe auf Deutsch, in Fließtext, ohne Listen, ohne Sternchen und ohne Markdown. Die folgenden Anweisungen sind auf Spanisch, aber deine gesamte Antwort muss auf Deutsch sein; verwende für Karten, Zeichen, Planeten, Runen und Symbole die im Deutschen üblichen Namen.',
}

// Cómo se dice «en <idioma>» dentro de un prompt escrito en español
const EN_IDIOMA: Record<IdiomaExtranjero, string> = { en: 'inglés', pt: 'portugués', fr: 'francés', it: 'italiano', de: 'alemán' }

/**
 * Prompt listo para enviar: en español no cambia; en otro idioma lleva la instrucción de idioma
 * al principio y cualquier «en español» del resto («Responde SOLO con texto en español…») pasa a
 * nombrar el idioma elegido, para que el prompt no se contradiga.
 */
export function adaptarPrompt(prompt: string, idioma: IdiomaCodigo): string {
  if (idioma === 'es') return prompt
  const resto = (prompt.startsWith(PREFIJO_PROMPT_ES) ? prompt.slice(PREFIJO_PROMPT_ES.length).replace(/^\n/, '') : prompt)
    .replace(/\b(en) español\b/gi, `$1 ${EN_IDIOMA[idioma]}`)
  return `${INSTRUCCION[idioma]}\n${resto}`
}

/** El alemán, el francés o el portugués necesitan más palabras que el español para decir lo mismo. */
export function factorTokens(idioma: IdiomaCodigo): number {
  return idioma === 'es' ? 1 : 1.3
}
