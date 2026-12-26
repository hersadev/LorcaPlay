import { createContext, useContext, useEffect, useReducer } from 'react'
import type { Dispatch, ReactNode } from 'react'
import { DEFAULT_GOAL, INKS } from '../lib/lorcana'

const KEY = 'lorcaplay.game.v1'
const MAX_UNDO = 40
const MAX_LOG = 80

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
  /** Tinta seca: recién jugada, no puede misionar ni desafiar este turno */
  drying: boolean
  keywords: string[]
  /** Desafiante +N */
  challenger: number
  /** Resistir +N */
  resist: number
}

export type NewBoardCard = Omit<BoardCard, 'uid' | 'damage' | 'exerted' | 'drying'>

export interface Player {
  id: string
  name: string
  ink: string
  ink2: string | null
  lore: number
  /** Cartas en el tintero y cuántas se han usado este turno */
  inkwell: number
  inkUsed: number
  board: BoardCard[]
  discard: BoardCard[]
}

export interface LogEntry {
  id: string
  t: number
  text: string
}

export interface Match {
  id: string
  startedAt: number
  endedAt: number
  turns: number
  goal: number
  winner: number // índice en players
  players: { name: string; ink: string; ink2: string | null; lore: number }[]
}

export interface Game {
  id: string
  players: Player[]
  goal: number
  /** Ganador ya anunciado (para no repetir el aviso) */
  winnerAck: string | null
  /** Índice del jugador con el turno */
  turn: number
  turnNumber: number
  startedAt: number
  log: LogEntry[]
  history: Match[]
}

export type Action =
  | { type: 'lore'; pid: string; delta: number }
  | { type: 'rename'; pid: string; name: string }
  | { type: 'ink'; pid: string; ink: string; slot?: 1 | 2 }
  | { type: 'players'; count: number }
  | { type: 'goal'; goal: number }
  | { type: 'newGame' }
  | { type: 'play'; pid: string; card: NewBoardCard; cost?: number | null }
  | { type: 'damage'; pid: string; uid: string; delta: number }
  | { type: 'exert'; pid: string; uid: string }
  | { type: 'dry'; pid: string; uid: string }
  | { type: 'quest'; pid: string; uid: string }
  | { type: 'challenge'; pid: string; uid: string; tpid: string; tuid: string }
  | { type: 'banish'; pid: string; uid: string }
  | { type: 'restore'; pid: string; uid: string }
  | { type: 'clearDiscard'; pid: string }
  | { type: 'passTurn' }
  | { type: 'setTurn'; pid: string }
  | { type: 'inkwell'; pid: string; delta: number }
  | { type: 'inkUsed'; pid: string; delta: number }
  | { type: 'ackWinner'; pid: string }
  | { type: 'clearHistory' }
  | { type: 'deleteMatch'; id: string }
  | { type: 'undo' }

const uid = () => Math.random().toString(36).slice(2, 10)

const newPlayer = (i: number): Player => ({
  id: uid(),
  name: `Jugador ${i + 1}`,
  ink: INKS[[3, 4, 2, 0][i] ?? i].id,
  ink2: null,
  lore: 0,
  inkwell: 0,
  inkUsed: 0,
  board: [],
  discard: [],
})

const initial = (): Game => ({
  id: uid(),
  players: [newPlayer(0), newPlayer(1)],
  goal: DEFAULT_GOAL,
  winnerAck: null,
  turn: 0,
  turnNumber: 1,
  startedAt: Date.now(),
  log: [],
  history: [],
})

/** Lore que da cada localización al empezar el turno */
export const locationLore = (p: Player) =>
  p.board.filter((c) => c.type.includes('Location')).reduce((s, c) => s + (c.lore ?? 0), 0)

export const winnerOf = (g: Game) => g.players.find((p) => p.lore >= g.goal) ?? null

export const isLocation = (c: BoardCard) => c.type.includes('Location')
export const has = (c: BoardCard, kw: string) => c.keywords.includes(kw)

/** Lee Desafiante +N / Resistir +N del texto de la carta */
export function keywordValues(text: string | null) {
  const n = (re: RegExp) => Number(text?.match(re)?.[1] ?? 0)
  return { challenger: n(/Challenger \+(\d+)/), resist: n(/Resist \+(\d+)/) }
}

/** Puede desafiar: personaje preparado y sin tinta fresca (salvo Prisa) */
export const canChallenge = (c: BoardCard) =>
  !isLocation(c) && !c.exerted && (!c.drying || has(c, 'Rush')) && (c.strength ?? 0) + c.challenger >= 0

export const canQuest = (c: BoardCard) =>
  !isLocation(c) && !c.exerted && !c.drying && (c.lore ?? 0) > 0 && !has(c, 'Reckless')

/** Daño que se harían atacante y defensor en un desafío */
export function challengeOutcome(att: BoardCard, def: BoardCard) {
  const toDef = Math.max(0, (att.strength ?? 0) + att.challenger - def.resist)
  const toAtt = isLocation(def) ? 0 : Math.max(0, (def.strength ?? 0) - att.resist)
  return {
    toDef,
    toAtt,
    defBanished: def.damage + toDef >= def.willpower,
    attBanished: att.damage + toAtt >= att.willpower,
  }
}

/** Objetivos válidos según las reglas básicas (agotados, localizaciones, Evasivo, Guardaespaldas) */
export function validTargets(att: BoardCard, opponents: Player[]) {
  return opponents.map((p) => {
    const chars = p.board.filter(
      (c) => !isLocation(c) && c.exerted && (!has(c, 'Evasive') || has(att, 'Evasive')),
    )
    const guards = chars.filter((c) => has(c, 'Bodyguard'))
    const locations = p.board.filter(isLocation)
    return { player: p, targets: [...(guards.length ? guards : chars), ...locations] }
  })
}

function updatePlayer(g: Game, pid: string, fn: (p: Player) => Player): Game {
  return { ...g, players: g.players.map((p) => (p.id === pid ? fn(p) : p)) }
}

const mapCard = (p: Player, id: string, fn: (c: BoardCard) => BoardCard): Player => ({
  ...p,
  board: p.board.map((c) => (c.uid === id ? fn(c) : c)),
})

const sendToDiscard = (p: Player, id: string): Player => {
  const card = p.board.find((c) => c.uid === id)
  if (!card) return p
  return {
    ...p,
    board: p.board.filter((c) => c.uid !== id),
    discard: [{ ...card, exerted: false }, ...p.discard],
  }
}

const log = (g: Game, text: string): Game => ({
  ...g,
  log: [{ id: uid(), t: Date.now(), text }, ...g.log].slice(0, MAX_LOG),
})

const player = (g: Game, pid: string) => g.players.find((p) => p.id === pid)
const cardOf = (g: Game, pid: string, id: string) => player(g, pid)?.board.find((c) => c.uid === id)

/** Prepara al jugador para su turno: endereza, seca la tinta, recupera tinta y gana lore de localizaciones */
function beginTurn(p: Player): Player {
  return {
    ...p,
    lore: p.lore + locationLore(p),
    inkUsed: 0,
    board: p.board.map((c) => ({ ...c, exerted: false, drying: false })),
  }
}

function apply(g: Game, a: Action): Game {
  switch (a.type) {
    case 'lore': {
      const next = updatePlayer(g, a.pid, (p) => ({ ...p, lore: Math.max(0, p.lore + a.delta) }))
      return winnerOf(next) ? next : { ...next, winnerAck: null }
    }
    case 'rename':
      return updatePlayer(g, a.pid, (p) => ({ ...p, name: a.name }))
    case 'ink':
      return updatePlayer(g, a.pid, (p) =>
        a.slot === 2 ? { ...p, ink2: p.ink2 === a.ink || p.ink === a.ink ? null : a.ink } : { ...p, ink: a.ink, ink2: p.ink2 === a.ink ? null : p.ink2 },
      )
    case 'players': {
      const count = Math.min(4, Math.max(2, a.count))
      const players = g.players.slice(0, count)
      while (players.length < count) players.push(newPlayer(players.length))
      return { ...g, players, turn: g.turn % count }
    }
    case 'goal':
      return { ...g, goal: Math.max(1, a.goal), winnerAck: null }
    case 'newGame':
      return {
        ...g,
        id: uid(),
        winnerAck: null,
        turn: 0,
        turnNumber: 1,
        startedAt: Date.now(),
        log: [],
        players: g.players.map((p) => ({ ...p, lore: 0, inkwell: 0, inkUsed: 0, board: [], discard: [] })),
      }
    case 'play': {
      const next = updatePlayer(g, a.pid, (p) => {
        const spend = Math.min(a.cost ?? 0, Math.max(0, p.inkwell - p.inkUsed))
        return {
          ...p,
          inkUsed: p.inkUsed + spend,
          board: [...p.board, { ...a.card, uid: uid(), damage: 0, exerted: false, drying: true }],
        }
      })
      return log(next, `${player(g, a.pid)?.name} juega ${a.card.name}`)
    }
    case 'damage': {
      const card = cardOf(g, a.pid, a.uid)
      if (!card) return g
      const damage = Math.max(0, card.damage + a.delta)
      const next = updatePlayer(g, a.pid, (p) => mapCard(p, a.uid, (c) => ({ ...c, damage })))
      // Al igualar su voluntad, la carta queda desterrada
      if (damage < card.willpower) return next
      return log(updatePlayer(next, a.pid, (p) => sendToDiscard(p, a.uid)), `${card.name} desterrado por daño`)
    }
    case 'exert':
      return updatePlayer(g, a.pid, (p) => mapCard(p, a.uid, (c) => ({ ...c, exerted: !c.exerted })))
    case 'dry':
      return updatePlayer(g, a.pid, (p) => mapCard(p, a.uid, (c) => ({ ...c, drying: !c.drying })))
    case 'quest': {
      const card = cardOf(g, a.pid, a.uid)
      if (!card || !canQuest(card)) return g
      const next = updatePlayer(g, a.pid, (pl) => ({
        ...mapCard(pl, a.uid, (c) => ({ ...c, exerted: true })),
        lore: pl.lore + (card.lore ?? 0),
      }))
      return log(next, `${card.name} misiona: +${card.lore} lore`)
    }
    case 'challenge': {
      const att = cardOf(g, a.pid, a.uid)
      const def = cardOf(g, a.tpid, a.tuid)
      if (!att || !def || a.pid === a.tpid) return g
      const r = challengeOutcome(att, def)
      let next = updatePlayer(g, a.pid, (p) =>
        mapCard(p, a.uid, (c) => ({ ...c, exerted: true, damage: c.damage + r.toAtt })),
      )
      next = updatePlayer(next, a.tpid, (p) => mapCard(p, a.tuid, (c) => ({ ...c, damage: c.damage + r.toDef })))
      if (r.defBanished) next = updatePlayer(next, a.tpid, (p) => sendToDiscard(p, a.tuid))
      if (r.attBanished) next = updatePlayer(next, a.pid, (p) => sendToDiscard(p, a.uid))
      const end = [r.defBanished && `${def.name} desterrado`, r.attBanished && `${att.name} desterrado`]
        .filter(Boolean)
        .join(', ')
      return log(next, `${att.name} desafía a ${def.name} (${r.toDef}/${r.toAtt} daño)${end ? ` · ${end}` : ''}`)
    }
    case 'banish': {
      const card = cardOf(g, a.pid, a.uid)
      if (!card) return g
      const next = updatePlayer(g, a.pid, (p) => sendToDiscard(p, a.uid))
      return log(next, `${card.name} va al descarte`)
    }
    case 'restore': {
      const card = player(g, a.pid)?.discard.find((c) => c.uid === a.uid)
      if (!card) return g
      const next = updatePlayer(g, a.pid, (p) => ({
        ...p,
        discard: p.discard.filter((c) => c.uid !== a.uid),
        board: [...p.board, { ...card, damage: 0, exerted: false }],
      }))
      return log(next, `${card.name} vuelve al juego`)
    }
    case 'clearDiscard':
      return updatePlayer(g, a.pid, (p) => ({ ...p, discard: [] }))
    case 'passTurn': {
      const turn = (g.turn + 1) % g.players.length
      const p = g.players[turn]
      const gain = locationLore(p)
      const next = updatePlayer({ ...g, turn, turnNumber: g.turnNumber + 1 }, p.id, beginTurn)
      return log(next, `Turno ${g.turnNumber + 1}: ${p.name}${gain ? ` (+${gain} lore de localizaciones)` : ''}`)
    }
    case 'setTurn': {
      const i = g.players.findIndex((p) => p.id === a.pid)
      return i < 0 ? g : { ...g, turn: i }
    }
    case 'inkwell':
      return updatePlayer(g, a.pid, (p) => {
        const inkwell = Math.max(0, p.inkwell + a.delta)
        return { ...p, inkwell, inkUsed: Math.min(p.inkUsed, inkwell) }
      })
    case 'inkUsed':
      return updatePlayer(g, a.pid, (p) => ({
        ...p,
        inkUsed: Math.min(p.inkwell, Math.max(0, p.inkUsed + a.delta)),
      }))
    case 'ackWinner':
      return { ...g, winnerAck: a.pid }
    case 'clearHistory':
      return { ...g, history: [] }
    case 'deleteMatch':
      return { ...g, history: g.history.filter((m) => m.id !== a.id) }
    case 'undo':
      return g
  }
}

/** Guarda la partida en el historial al haber ganador (y la quita si se corrige el lore) */
function record(g: Game): Game {
  const w = winnerOf(g)
  const saved = g.history.some((m) => m.id === g.id)
  if (w && !saved) {
    const match: Match = {
      id: g.id,
      startedAt: g.startedAt,
      endedAt: Date.now(),
      turns: g.turnNumber,
      goal: g.goal,
      winner: g.players.indexOf(w),
      players: g.players.map((p) => ({ name: p.name, ink: p.ink, ink2: p.ink2, lore: p.lore })),
    }
    return { ...g, history: [match, ...g.history] }
  }
  if (!w && saved) return { ...g, history: g.history.filter((m) => m.id !== g.id) }
  return g
}

interface State {
  game: Game
  past: Game[]
}

/** Acciones que no se guardan para deshacer */
const NO_UNDO = new Set<Action['type']>(['rename', 'ackWinner', 'undo'])

function reducer(s: State, a: Action): State {
  if (a.type === 'undo') {
    const [prev, ...past] = s.past
    // El historial de partidas no se deshace salvo la partida en curso
    return prev ? { game: record({ ...prev, history: s.game.history }), past } : s
  }
  const game = record(apply(s.game, a))
  if (game === s.game) return s
  return { game, past: NO_UNDO.has(a.type) ? s.past : [s.game, ...s.past].slice(0, MAX_UNDO) }
}

const CARD_DEFAULTS: Pick<BoardCard, 'drying' | 'keywords' | 'challenger' | 'resist'> = {
  drying: false,
  keywords: [],
  challenger: 0,
  resist: 0,
}

/** Completa partidas guardadas con versiones anteriores */
function migrate(raw: Partial<Game>): Game {
  const base = initial()
  const fill = (c: Partial<BoardCard>) => ({ ...CARD_DEFAULTS, ...c }) as BoardCard
  const players = (raw.players ?? base.players).map((p) => ({
    ...newPlayer(0),
    ...p,
    board: (p.board ?? []).map(fill),
    discard: (p.discard ?? []).map(fill),
  }))
  return { ...base, ...raw, players, turn: Math.min(raw.turn ?? 0, players.length - 1) } as Game
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { game: migrate(JSON.parse(raw) as Partial<Game>), past: [] }
  } catch {
    /* partida corrupta: se empieza otra */
  }
  return { game: initial(), past: [] }
}

const Ctx = createContext<{ game: Game; dispatch: Dispatch<Action>; canUndo: boolean } | null>(null)

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(state.game)), [state.game])
  return (
    <Ctx.Provider value={{ game: state.game, dispatch, canUndo: state.past.length > 0 }}>{children}</Ctx.Provider>
  )
}

export function useGame() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useGame fuera de GameProvider')
  return ctx
}
