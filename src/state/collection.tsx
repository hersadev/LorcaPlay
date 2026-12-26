import { createContext, useCallback, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'
import { useStored } from '../lib/useStored'
import type { Collection, Owned } from '../lib/types'

const KEY = 'lorcaplay.collection.v1'
const EMPTY: Owned = { n: 0, f: 0 }

interface CollectionState {
  owned: Collection
  get: (id: string) => Owned
  change: (id: string, kind: keyof Owned, delta: number) => void
  replace: (data: Collection) => void
}

const Ctx = createContext<CollectionState | null>(null)

export function CollectionProvider({ children }: { children: ReactNode }) {
  const [owned, setOwned] = useStored<Collection>(KEY, {})

  const change = useCallback(
    (id: string, kind: keyof Owned, delta: number) =>
      setOwned((prev) => {
        const cur = prev[id] ?? EMPTY
        const next = { ...cur, [kind]: Math.max(0, cur[kind] + delta) }
        const copy = { ...prev }
        if (next.n === 0 && next.f === 0) delete copy[id]
        else copy[id] = next
        return copy
      }),
    [setOwned],
  )

  const value = useMemo<CollectionState>(
    () => ({
      owned,
      get: (id) => owned[id] ?? EMPTY,
      change,
      replace: setOwned,
    }),
    [owned, change, setOwned],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useCollection() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useCollection fuera de CollectionProvider')
  return ctx
}

/** Valida un JSON importado: { [cardId]: { n, f } } */
export function parseBackup(text: string): Collection {
  const raw = JSON.parse(text) as unknown
  const data = (raw && typeof raw === 'object' && 'collection' in raw
    ? (raw as { collection: unknown }).collection
    : raw) as Record<string, unknown>
  if (!data || typeof data !== 'object') throw new Error('Formato no válido')
  const out: Collection = {}
  for (const [id, v] of Object.entries(data)) {
    const o = v as Partial<Owned>
    const n = Math.max(0, Math.floor(Number(o?.n) || 0))
    const f = Math.max(0, Math.floor(Number(o?.f) || 0))
    if (n || f) out[id] = { n, f }
  }
  return out
}
