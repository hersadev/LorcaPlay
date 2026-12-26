import { createContext, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'
import { useStored } from '../lib/useStored'

export interface Settings {
  vibrate: boolean
  wakeLock: boolean
  /** Idioma y estado que se asignan al añadir copias rápidas */
  lang: string
  cond: string
  /** Copias de cada carta que quieres conservar; el resto se ofrece para cambiar */
  keep: number
  /** Nombre que aparece en las listas compartidas */
  name: string
}

const DEFAULTS: Settings = { vibrate: true, wakeLock: true, lang: 'EN', cond: 'NM', keep: 4, name: '' }

const Ctx = createContext<{ settings: Settings; update: (s: Partial<Settings>) => void } | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useStored<Partial<Settings>>('lorcaplay.settings.v1', {})
  const value = useMemo(
    () => ({
      settings: { ...DEFAULTS, ...stored },
      update: (s: Partial<Settings>) => setStored((prev) => ({ ...prev, ...s })),
    }),
    [stored, setStored],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSettings() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useSettings fuera de SettingsProvider')
  return ctx
}
