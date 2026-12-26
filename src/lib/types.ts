export type Ink = 'Amber' | 'Amethyst' | 'Emerald' | 'Ruby' | 'Sapphire' | 'Steel'

export interface LorcanaSet {
  id: string
  code: string
  name: string
  released: string
}

/** Versión reducida de una carta de la API de Lorcast */
export interface Card {
  id: string
  name: string
  version: string | null
  set: string
  num: string
  ink: string | null
  inks: string[] | null
  cost: number | null
  type: string[]
  rarity: string
  strength: number | null
  willpower: number | null
  lore: number | null
  inkwell: boolean
  text: string | null
  img: string | null
  keywords: string[]
  usd: number | null
  usdFoil: number | null
}

export interface Catalog {
  sets: LorcanaSet[]
  cards: Card[]
  updatedAt: number
}

/** Un grupo de copias iguales de una carta (mismo acabado, idioma y estado) */
export interface Lot {
  foil: boolean
  lang: string
  cond: string
  qty: number
}

/** Colección guardada: lotes de copias por id de carta */
export type Collection = Record<string, Lot[]>

/** Recuento de copias de una carta */
export interface Owned {
  n: number // normal
  f: number // foil
}

export type Counts = Record<string, Owned>
