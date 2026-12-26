import type { Card, Collection, Counts, Lot, Owned } from './types'

export const LANGS = [
  { id: 'EN', label: 'Inglés' },
  { id: 'ES', label: 'Español' },
  { id: 'FR', label: 'Francés' },
  { id: 'DE', label: 'Alemán' },
  { id: 'IT', label: 'Italiano' },
  { id: 'JA', label: 'Japonés' },
  { id: 'ZH', label: 'Chino' },
] as const

export const CONDITIONS = [
  { id: 'M', label: 'Mint' },
  { id: 'NM', label: 'Casi nueva' },
  { id: 'EX', label: 'Excelente' },
  { id: 'GD', label: 'Buena' },
  { id: 'LP', label: 'Jugada' },
  { id: 'PL', label: 'Muy jugada' },
  { id: 'PO', label: 'Dañada' },
] as const

export const condLabel = (id: string) => CONDITIONS.find((c) => c.id === id)?.label ?? id
export const langLabel = (id: string) => LANGS.find((l) => l.id === id)?.label ?? id

export const EMPTY: Owned = { n: 0, f: 0 }

export function countLots(lots: Lot[] | undefined): Owned {
  const o = { n: 0, f: 0 }
  for (const l of lots ?? []) {
    if (l.foil) o.f += l.qty
    else o.n += l.qty
  }
  return o
}

export function countAll(c: Collection): Counts {
  const out: Counts = {}
  for (const [id, lots] of Object.entries(c)) {
    const o = countLots(lots)
    if (o.n || o.f) out[id] = o
  }
  return out
}

const sameKind = (a: Lot, b: Pick<Lot, 'foil' | 'lang' | 'cond'>) =>
  a.foil === b.foil && a.lang === b.lang && a.cond === b.cond

/** Une lotes iguales y quita los vacíos */
export function tidy(lots: Lot[]): Lot[] {
  const out: Lot[] = []
  for (const l of lots) {
    if (l.qty <= 0) continue
    const same = out.find((o) => sameKind(o, l))
    if (same) same.qty += l.qty
    else out.push({ ...l })
  }
  return out
}

/**
 * Suma o resta copias de un acabado. Al sumar se usa el lote con el idioma y estado
 * indicados; al restar se quita primero de ese lote y si no, del último del mismo acabado.
 */
export function changeLots(
  lots: Lot[],
  foil: boolean,
  delta: number,
  kind: Pick<Lot, 'lang' | 'cond'>,
): Lot[] {
  const next = lots.map((l) => ({ ...l }))
  const target = { foil, ...kind }
  if (delta > 0) {
    const same = next.find((l) => sameKind(l, target))
    if (same) same.qty += delta
    else next.push({ ...target, qty: delta })
    return next
  }
  let left = -delta
  const order = [
    ...next.filter((l) => sameKind(l, target)),
    ...next.filter((l) => l.foil === foil && !sameKind(l, target)).reverse(),
  ]
  for (const l of order) {
    const take = Math.min(l.qty, left)
    l.qty -= take
    left -= take
    if (!left) break
  }
  return tidy(next)
}

/** Valor estimado en dólares (precio normal o foil; si falta uno se usa el otro) */
export function valueOf(card: Card | undefined, o: Owned) {
  if (!card) return 0
  const normal = card.usd ?? card.usdFoil ?? 0
  const foil = card.usdFoil ?? card.usd ?? 0
  return o.n * normal + o.f * foil
}

const usd = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'USD' })
export const money = (n: number) => usd.format(n)

/** Convierte el formato antiguo { n, f } o el nuevo [lotes] a lotes */
export function toLots(v: unknown, lang = 'EN', cond = 'NM'): Lot[] {
  if (Array.isArray(v)) {
    return tidy(
      v.map((l: Partial<Lot>) => ({
        foil: !!l?.foil,
        lang: typeof l?.lang === 'string' ? l.lang : lang,
        cond: typeof l?.cond === 'string' ? l.cond : cond,
        qty: Math.max(0, Math.floor(Number(l?.qty) || 0)),
      })),
    )
  }
  const o = (v ?? {}) as Partial<Owned>
  const n = Math.max(0, Math.floor(Number(o.n) || 0))
  const f = Math.max(0, Math.floor(Number(o.f) || 0))
  return tidy([
    { foil: false, lang, cond, qty: n },
    { foil: true, lang, cond, qty: f },
  ])
}
