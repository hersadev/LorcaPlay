import { useMemo } from 'react'
import { Modal } from '../components/Modal'
import { inkColor, inkLabel } from '../lib/lorcana'
import { useGame } from '../state/game'
import type { Match } from '../state/game'

const minutes = (m: Match) => Math.max(1, Math.round((m.endedAt - m.startedAt) / 60000))

const deckLabel = (p: Match['players'][number]) => [p.ink, p.ink2].filter(Boolean).map(inkLabel).join(' / ')

function InkDots({ ink, ink2 }: { ink: string; ink2: string | null }) {
  return (
    <span className="ink-dots" aria-hidden>
      <i style={{ background: inkColor(ink) }} />
      {ink2 && <i style={{ background: inkColor(ink2) }} />}
    </span>
  )
}

export function HistoryModal({ onClose }: { onClose: () => void }) {
  const { game, dispatch } = useGame()
  const { history } = game

  // Estadísticas por jugador (por nombre) y por combinación de tintas
  const stats = useMemo(() => {
    const byName = new Map<string, { games: number; wins: number }>()
    const byDeck = new Map<string, { label: string; ink: string; ink2: string | null; games: number; wins: number }>()
    for (const m of history) {
      m.players.forEach((p, i) => {
        const won = i === m.winner
        const n = byName.get(p.name) ?? { games: 0, wins: 0 }
        byName.set(p.name, { games: n.games + 1, wins: n.wins + (won ? 1 : 0) })
        const key = [p.ink, p.ink2].filter(Boolean).sort().join('+')
        const d = byDeck.get(key) ?? { label: deckLabel(p), ink: p.ink, ink2: p.ink2, games: 0, wins: 0 }
        byDeck.set(key, { ...d, games: d.games + 1, wins: d.wins + (won ? 1 : 0) })
      })
    }
    const sort = <T extends { wins: number; games: number }>(a: T, b: T) => b.wins - a.wins || b.games - a.games
    return {
      players: [...byName.entries()].map(([name, s]) => ({ name, ...s })).sort(sort),
      decks: [...byDeck.values()].sort(sort),
      avgTurns: history.length ? Math.round(history.reduce((s, m) => s + m.turns, 0) / history.length) : 0,
      avgMinutes: history.length ? Math.round(history.reduce((s, m) => s + minutes(m), 0) / history.length) : 0,
    }
  }, [history])

  const pct = (w: number, g: number) => `${Math.round((w / g) * 100)}%`

  return (
    <Modal title="Historial de partidas" onClose={onClose}>
      {!history.length ? (
        <p className="empty">Aún no hay partidas terminadas. Se guardan solas cuando alguien gana.</p>
      ) : (
        <div className="history">
          <div className="summary summary--compact">
            <p><strong>{history.length}</strong> partidas</p>
            <p><strong>{stats.avgTurns}</strong> turnos de media</p>
            <p><strong>{stats.avgMinutes}</strong> min de media</p>
          </div>

          <h3 className="form__title">Jugadores</h3>
          <table className="stats-table">
            <thead><tr><th>Jugador</th><th>Partidas</th><th>Victorias</th><th>%</th></tr></thead>
            <tbody>
              {stats.players.map((p) => (
                <tr key={p.name}><td>{p.name}</td><td>{p.games}</td><td>{p.wins}</td><td>{pct(p.wins, p.games)}</td></tr>
              ))}
            </tbody>
          </table>

          <h3 className="form__title">Tintas</h3>
          <table className="stats-table">
            <thead><tr><th>Mazo</th><th>Partidas</th><th>Victorias</th><th>%</th></tr></thead>
            <tbody>
              {stats.decks.map((d) => (
                <tr key={d.label}>
                  <td><InkDots ink={d.ink} ink2={d.ink2} /> {d.label}</td><td>{d.games}</td><td>{d.wins}</td><td>{pct(d.wins, d.games)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className="form__title">Partidas</h3>
          <ul className="matches">
            {history.map((m) => (
              <li key={m.id}>
                <div className="matches__head">
                  <span>{new Date(m.endedAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                  <span className="muted small">{m.turns} turnos · {minutes(m)} min</span>
                  <button className="link-btn small" onClick={() => dispatch({ type: 'deleteMatch', id: m.id })}>Borrar</button>
                </div>
                {m.players.map((p, i) => (
                  <p key={i} className={i === m.winner ? 'matches__winner' : ''}>
                    <InkDots ink={p.ink} ink2={p.ink2} /> {p.name} <strong>{p.lore}</strong>
                    {i === m.winner && ' 🏆'}
                  </p>
                ))}
              </li>
            ))}
          </ul>
          <button
            className="btn btn--block"
            onClick={() => confirm('¿Borrar todo el historial de partidas?') && dispatch({ type: 'clearHistory' })}
          >
            Borrar historial
          </button>
        </div>
      )}
    </Modal>
  )
}
