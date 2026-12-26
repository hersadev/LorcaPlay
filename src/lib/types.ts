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
}

export interface Catalog {
  sets: LorcanaSet[]
  cards: Card[]
  updatedAt: number
}

/** Copias que tenemos de una carta */
export interface Owned {
  n: number // normal
  f: number // foil
}

export type Collection = Record<string, Owned>
