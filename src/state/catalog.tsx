import { del, get, set } from 'idb-keyval'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { fetchCatalog } from '../lib/api'
import type { Card, Catalog, LorcanaSet } from '../lib/types'

// v2: añade palabras clave y precios
const KEY = 'lorcaplay.catalog.v2'
const MAX_AGE = 1000 * 60 * 60 * 24 * 3 // se refresca cada 3 días

interface CatalogState {
  sets: LorcanaSet[]
  cards: Card[]
  byId: Map<string, Card>
  bySet: Map<string, Card[]>
  updatedAt: number | null
  loading: boolean
  progress: number // 0..1
  error: string | null
  refresh: () => void
}

const Ctx = createContext<CatalogState | null>(null)

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [loading, setLoading] = useState(true)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const busy = useRef(false)

  const download = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    setLoading(true)
    setError(null)
    setProgress(0)
    try {
      const data = await fetchCatalog((done, total) => setProgress(done / total))
      const next: Catalog = { ...data, updatedAt: Date.now() }
      setCatalog(next)
      await set(KEY, next)
    } catch (e) {
      setError(
        navigator.onLine
          ? `No se pudo descargar el catálogo (${(e as Error).message}).`
          : 'Sin conexión: no se pudo actualizar el catálogo.',
      )
    } finally {
      busy.current = false
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void del('lorcaplay.catalog.v1').catch(() => undefined)
    get<Catalog>(KEY)
      .catch(() => undefined)
      .then((cached) => {
        if (cancelled) return
        if (cached) setCatalog(cached)
        if (!cached || Date.now() - cached.updatedAt > MAX_AGE) void download()
        else setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [download])

  const value = useMemo<CatalogState>(() => {
    const cards = catalog?.cards ?? []
    const byId = new Map(cards.map((c) => [c.id, c]))
    const bySet = new Map<string, Card[]>()
    for (const c of cards) {
      const list = bySet.get(c.set)
      if (list) list.push(c)
      else bySet.set(c.set, [c])
    }
    return {
      sets: catalog?.sets ?? [],
      cards,
      byId,
      bySet,
      updatedAt: catalog?.updatedAt ?? null,
      loading,
      progress,
      error,
      refresh: () => void download(),
    }
  }, [catalog, loading, progress, error, download])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useCatalog() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useCatalog fuera de CatalogProvider')
  return ctx
}
