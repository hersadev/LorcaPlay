import type { Card, LorcanaSet } from './types'

const API = 'https://api.lorcast.com/v0'

interface ApiSet {
  id: string
  code: string
  name: string
  released_at: string
}

interface ApiCard {
  id: string
  name: string
  version: string | null
  collector_number: string
  ink: string | null
  inks: string[] | null
  cost: number | null
  type: string[] | null
  rarity: string | null
  strength: number | null
  willpower: number | null
  lore: number | null
  inkwell: boolean
  text: string | null
  keywords: string[] | null
  prices?: { usd?: string | null; usd_foil?: string | null }
  image_uris?: { digital?: { normal?: string } }
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(API + path)
  if (!res.ok) throw new Error(`Lorcast respondió ${res.status}`)
  return res.json() as Promise<T>
}

const slim = (c: ApiCard, set: string): Card => ({
  id: c.id,
  name: c.name,
  version: c.version,
  set,
  num: c.collector_number,
  ink: c.ink,
  inks: c.inks,
  cost: c.cost,
  type: c.type ?? [],
  rarity: c.rarity ?? 'Common',
  strength: c.strength,
  willpower: c.willpower,
  lore: c.lore,
  inkwell: c.inkwell,
  text: c.text,
  img: c.image_uris?.digital?.normal ?? null,
  keywords: c.keywords ?? [],
  usd: price(c.prices?.usd),
  usdFoil: price(c.prices?.usd_foil),
})

function price(v: string | null | undefined) {
  const n = v == null ? NaN : Number(v)
  return Number.isFinite(n) ? n : null
}

export async function fetchSets(): Promise<LorcanaSet[]> {
  const { results } = await getJson<{ results: ApiSet[] }>('/sets')
  return results.map((s) => ({ id: s.id, code: s.code, name: s.name, released: s.released_at }))
}

export async function fetchSetCards(code: string): Promise<Card[]> {
  const cards = await getJson<ApiCard[]>(`/sets/${encodeURIComponent(code)}/cards`)
  return cards.map((c) => slim(c, code))
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Descarga el catálogo completo, respetando una pausa entre peticiones */
export async function fetchCatalog(onProgress?: (done: number, total: number) => void) {
  const sets = await fetchSets()
  const cards: Card[] = []
  for (const [i, set] of sets.entries()) {
    cards.push(...(await fetchSetCards(set.code)))
    onProgress?.(i + 1, sets.length)
    await wait(100)
  }
  return { sets, cards }
}
