import { createContext, useContext, useEffect, useReducer } from 'react'
import type { Dispatch, ReactNode } from 'react'
import { DEFAULT_GOAL, INKS } from '../lib/lorcana'

const KEY = 'lorcaplay.game.v1'

export interface BoardCard {
  uid: string
  cardId: string | null // null = carta personalizada
  name: string
  version: string | null
  img: string | null
  type: string[]
  ink: string | null
  willpower: number
  strength: number | null
  lore: number | null
  damage: number
  exerted: boolean
}

export type NewBoardCard = Omit<BoardCard, 'uid' | 'damage' | 'exerted'>

export interface Player {
  id: string
  name: string
  ink: string
  lore: number
  board: BoardCard[]
  discard: BoardCard[]
}

export interface Game {
  players: Player[]
  goal: number
  /** Ganador ya anunciado (para no repetir el aviso) */
  winnerAck: string | null
}

export type Action =
  | { type: 'lore'; pid: string; delta: number }
  | { type: 'rename'; pid: string; name: string }
  | { type: 'ink'; pid: string; ink: string }
  | { type: 'players'; count: number }
  | { type: 'goal'; goal: number }
  | { type: 'newGame' }
  | { type: 'play'; pid: string; card: NewBoardCard }
  | { type: 'damage'; pid: string; uid: string; delta: number }
  | { type: 'exert'; pid: string; uid: string }
  | { type: 'quest'; pid: string; uid: string }
  | { type: 'banish'; pid: string; uid: string }
  | { type: 'restore'; pid: string; uid: string }
  | { type: 'clearDiscard'; pid: string }
  | { type: 'startTurn'; pid: string }
  | { type: 'ackWinner'; pid: string }

const uid = () => Math.random().toString(36).slice(2, 10)

const newPlayer = (i: number): Player => ({
  id: uid(),
  name: `Jugador ${i + 1}`,
  ink: INKS[[3, 4, 2, 0][i] ?? i].id,
  lore: 0,
  board: [],
  discard: [],
})

const initial = (): Game => ({
  players: [newPlayer(0), newPlayer(1)],
  goal: DEFAULT_GOAL,
  winnerAck: null,
})

/** Lore que da cada localización al empezar el turno */
export const locationLore = (p: Player) =>
  p.board.filter((c) => c.type.includes('Location')).reduce((s, c) => s + (c.lore ?? 0), 0)

export const winnerOf = (g: Game) => g.players.find((p) => p.lore >= g.goal) ?? null

function updatePlayer(g: Game, pid: string, fn: (p: Player) => Player): Game {
  return { ...g, players: g.players.map((p) => (p.id === pid ? fn(p) : p)) }
}

const mapCard = (p: Player, id: string, fn: (c: BoardCard) => BoardCard): Player => ({
  ...p,
  board: p.board.map((c) => (c.uid === id ? fn(c) : c)),
})

function reducer(g: Game, a: Action): Game {
  switch (a.type) {
    case 'lore': {
      const next = updatePlayer(g, a.pid, (p) => ({ ...p, lore: Math.max(0, p.lore + a.delta) }))
      // Si el ganador baja del objetivo, se podrá volver a anunciar
      const w = winnerOf(next)
      return w ? next : { ...next, winnerAck: null }
    }
    case 'rename':
      return updatePlayer(g, a.pid, (p) => ({ ...p, name: a.name }))
    case 'ink':
      return updatePlayer(g, a.pid, (p) => ({ ...p, ink: a.ink }))
    case 'players': {
      const count = Math.min(4, Math.max(2, a.count))
      const players = g.players.slice(0, count)
      while (players.length < count) players.push(newPlayer(players.length))
      return { ...g, players }
    }
    case 'goal':
      return { ...g, goal: Math.max(1, a.goal), winnerAck: null }
    case 'newGame':
      return {
        ...g,
        winnerAck: null,
        players: g.players.map((p) => ({ ...p, lore: 0, board: [], discard: [] })),
      }
    case 'play':
      return updatePlayer(g, a.pid, (p) => ({
        ...p,
        board: [...p.board, { ...a.card, uid: uid(), damage: 0, exerted: false }],
      }))
    case 'damage':
      return updatePlayer(g, a.pid, (p) =>
        mapCard(p, a.uid, (c) => ({ ...c, damage: Math.max(0, c.damage + a.delta) })),
      )
    case 'exert':
      return updatePlayer(g, a.pid, (p) => mapCard(p, a.uid, (c) => ({ ...c, exerted: !c.exerted })))
    case 'quest': {
      const p = g.players.find((x) => x.id === a.pid)
      const card = p?.board.find((c) => c.uid === a.uid)
      if (!card || card.exerted) return g
      return updatePlayer(g, a.pid, (pl) => ({
        ...mapCard(pl, a.uid, (c) => ({ ...c, exerted: true })),
        lore: pl.lore + (card.lore ?? 0),
      }))
    }
    case 'banish':
      return updatePlayer(g, a.pid, (p) => {
        const card = p.board.find((c) => c.uid === a.uid)
        if (!card) return p
        return {
          ...p,
          board: p.board.filter((c) => c.uid !== a.uid),
          discard: [{ ...card, exerted: false }, ...p.discard],
        }
      })
    case 'restore':
      return updatePlayer(g, a.pid, (p) => {
        const card = p.discard.find((c) => c.uid === a.uid)
        if (!card) return p
        return {
          ...p,
          discard: p.discard.filter((c) => c.uid !== a.uid),
          board: [...p.board, { ...card, damage: 0, exerted: false }],
        }
      })
    case 'clearDiscard':
      return updatePlayer(g, a.pid, (p) => ({ ...p, discard: [] }))
    case 'startTurn':
      return updatePlayer(g, a.pid, (p) => ({
        ...p,
        lore: p.lore + locationLore(p),
        board: p.board.map((c) => ({ ...c, exerted: false })),
      }))
    case 'ackWinner':
      return { ...g, winnerAck: a.pid }
  }
}

function load(): Game {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Game
  } catch {
    /* partida corrupta: se empieza otra */
  }
  return initial()
}

const Ctx = createContext<{ game: Game; dispatch: Dispatch<Action> } | null>(null)

export function GameProvider({ children }: { children: ReactNode }) {
  const [game, dispatch] = useReducer(reducer, undefined, load)
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(game)), [game])
  return <Ctx.Provider value={{ game, dispatch }}>{children}</Ctx.Provider>
}

export function useGame() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useGame fuera de GameProvider')
  return ctx
}
