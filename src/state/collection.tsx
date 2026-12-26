import { createContext, useCallback, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'
import { changeLots, countAll, EMPTY, tidy, toLots } from '../lib/owned'
import { useStored } from '../lib/useStored'
import type { Collection, Counts, Lot, Owned } from '../lib/types'
import { useSettings } from './settings'

const KEY = 'lorcaplay.collection.v2'
const OLD_KEY = 'lorcaplay.collection.v1'
const WISH_KEY = 'lorcaplay.wishlist.v1'

interface CollectionState {
  /** Lotes de copias (idioma, estado, foil) por carta */
  lots: Collection
  /** Recuento normal/foil por carta (solo las que tenemos) */
  owned: Counts
  get: (id: string) => Owned
  change: (id: string, kind: keyof Owned, delta: number, lang?: string) => void
  setLots: (id: string, lots: Lot[]) => void
  replace: (data: Collection) => void
  wish: Set<string>
  toggleWish: (id: string) => void
  replaceWish: (ids: string[]) => void
}

const Ctx = createContext<CollectionState | null>(null)

/** Lee la colección; convierte la del formato v1 ({ n, f }) si existe */
function loadInitial(): Collection {
  try {
    const old = localStorage.getItem(OLD_KEY)
    if (old) {
      const data = JSON.parse(old) as Record<string, unknown>
      const out: Collection = {}
      for (const [id, v] of Object.entries(data)) {
        const lots = toLots(v)
        if (lots.length) out[id] = lots
      }
      localStorage.removeItem(OLD_KEY)
      return out
    }
  } catch {
    /* formato antiguo ilegible: se ignora */
  }
  return {}
}

export function CollectionProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings()
  const [lots, setAll] = useStored<Collection>(KEY, loadInitial)
  const [wishList, setWishList] = useStored<string[]>(WISH_KEY, [])

  const setLots = useCallback(
    (id: string, next: Lot[]) =>
      setAll((prev) => {
        const copy = { ...prev }
        const clean = tidy(next)
        if (clean.length) copy[id] = clean
        else delete copy[id]
        return copy
      }),
    [setAll],
  )

  const change = useCallback(
    (id: string, kind: keyof Owned, delta: number, lang?: string) =>
      setAll((prev) => {
        const next = changeLots(prev[id] ?? [], kind === 'f', delta, {
          lang: lang ?? settings.lang,
          cond: settings.cond,
        })
        const copy = { ...prev }
        if (next.length) copy[id] = next
        else delete copy[id]
        return copy
      }),
    [setAll, settings.lang, settings.cond],
  )

  const owned = useMemo(() => countAll(lots), [lots])
  const wish = useMemo(() => new Set(wishList), [wishList])

  const toggleWish = useCallback(
    (id: string) => setWishList((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    [setWishList],
  )

  const value = useMemo<CollectionState>(
    () => ({
      lots,
      owned,
      get: (id) => owned[id] ?? EMPTY,
      change,
      setLots,
      replace: setAll,
      wish,
      toggleWish,
      replaceWish: setWishList,
    }),
    [lots, owned, change, setLots, setAll, wish, toggleWish, setWishList],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useCollection() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useCollection fuera de CollectionProvider')
  return ctx
}

/** Valida un JSON importado (formatos v1 y v2) */
export function parseBackup(text: string): { collection: Collection; wishlist: string[] | null } {
  const raw = JSON.parse(text) as unknown
  if (!raw || typeof raw !== 'object') throw new Error('Formato no válido')
  const wrapped = 'collection' in raw
  const data = (wrapped ? (raw as { collection: unknown }).collection : raw) as Record<string, unknown>
  if (!data || typeof data !== 'object') throw new Error('Formato no válido')
  const collection: Collection = {}
  for (const [id, v] of Object.entries(data)) {
    const lots = toLots(v)
    if (lots.length) collection[id] = lots
  }
  const w = wrapped ? (raw as { wishlist?: unknown }).wishlist : null
  const wishlist = Array.isArray(w) ? w.filter((x): x is string => typeof x === 'string') : null
  return { collection, wishlist }
}
