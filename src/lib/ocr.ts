import type { Worker } from 'tesseract.js'
import { LANGS } from './owned'

export interface CollectorInfo {
  num: string
  total: string
  lang: string | null
  set: string
}

const LANG_IDS = new Set<string>(LANGS.map((l) => l.id))

/**
 * Busca la línea de colección impresa abajo a la izquierda de la carta, p. ej. «12/204 • EN • 1».
 * El reconocimiento confunde a veces el punto separador, así que se admite cualquier signo entre campos.
 */
export function parseCollectorLine(raw: string): CollectorInfo | null {
  const text = raw.toUpperCase().replace(/[|\\]/g, '/')
  const m = text.match(/(\d{1,3})\s*\/\s*(\d{1,3})[^A-Z0-9]{0,6}([A-Z]{2})[^A-Z0-9]{0,6}([A-Z]{0,2}\d{1,2})\b/)
  if (m) return info(m[1], m[2], m[3], m[4])

  // La barra se lee a menudo como «1»: «11204 EN 1» = 1/204. Solo se acepta con un idioma conocido detrás.
  const langs = [...LANG_IDS].join('|')
  const m2 = text.match(new RegExp(`(\\d{4,6})[^A-Z0-9]{0,3}(${langs})[^A-Z0-9]{0,6}([A-Z]{0,2}\\d{1,2})\\b`))
  if (!m2) return null
  const digits = m2[1]
  const head = digits.slice(0, -3)
  const num = head.length > 1 && head.endsWith('1') ? head.slice(0, -1) : head
  return Number(num) > 0 ? info(num, digits.slice(-3), m2[2], m2[3]) : null
}

const info = (num: string, total: string, lang: string, set: string): CollectorInfo => ({
  num: String(Number(num)),
  total,
  lang: LANG_IDS.has(lang) ? lang : null,
  set: set.replace(/^0+(?=\d)/, ''),
})

let workerPromise: Promise<Worker> | null = null

/** Carga el motor de reconocimiento solo cuando hace falta (se descarga una vez y queda en caché) */
export function getOcr() {
  workerPromise ??= (async () => {
    const { createWorker, PSM } = await import('tesseract.js')
    const worker = await createWorker('eng', 1)
    await worker.setParameters({
      tessedit_char_whitelist: '0123456789/•·.-ABCDEFGHIJKLMNOPQRSTUVWXYZ ',
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    })
    return worker
  })().catch((e: unknown) => {
    workerPromise = null
    throw e
  })
  return workerPromise
}

export async function releaseOcr() {
  const p = workerPromise
  workerPromise = null
  if (p) await (await p).terminate().catch(() => undefined)
}
