import type { Card } from './types'

export const INKS = [
  { id: 'Amber', label: 'Ámbar', color: '#f2b233' },
  { id: 'Amethyst', label: 'Amatista', color: '#9a4fc4' },
  { id: 'Emerald', label: 'Esmeralda', color: '#2f9e5c' },
  { id: 'Ruby', label: 'Rubí', color: '#d23a4a' },
  { id: 'Sapphire', label: 'Zafiro', color: '#2a86d1' },
  { id: 'Steel', label: 'Acero', color: '#8d9aa6' },
] as const

export const inkColor = (ink: string | null | undefined) =>
  INKS.find((i) => i.id === ink)?.color ?? '#6c6a86'

export const inkLabel = (ink: string | null | undefined) =>
  INKS.find((i) => i.id === ink)?.label ?? ink ?? '—'

const RARITIES: Record<string, string> = {
  Common: 'Común',
  Uncommon: 'Infrecuente',
  Rare: 'Rara',
  Super_rare: 'Súper rara',
  Legendary: 'Legendaria',
  Enchanted: 'Encantada',
  Epic: 'Épica',
  Iconic: 'Icónica',
  Promo: 'Promo',
}

export const rarityLabel = (r: string) => RARITIES[r] ?? r.replace(/_/g, ' ')

const TYPES: Record<string, string> = {
  Character: 'Personaje',
  Action: 'Acción',
  Song: 'Canción',
  Item: 'Objeto',
  Location: 'Localización',
}

export const typeLabel = (types: string[]) => types.map((t) => TYPES[t] ?? t).join(' · ')

export const cardTitle = (c: Pick<Card, 'name' | 'version'>) =>
  c.version ? `${c.name} – ${c.version}` : c.name

/** Las cartas que pueden recibir daño en el tablero */
export const canBeOnBoard = (c: Card) =>
  c.willpower != null && (c.type.includes('Character') || c.type.includes('Location'))

export const smallImg = (url: string | null) => url?.replace('/normal/', '/small/') ?? null

/** Ordena por número de colección ("12", "12a", "P1"...) */
export const byNumber = (a: Card, b: Card) =>
  a.num.localeCompare(b.num, undefined, { numeric: true })

export const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export const DEFAULT_GOAL = 20
