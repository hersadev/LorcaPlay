import { useEffect, useState } from 'react'
import { LoreIcon } from '../../components/icons'
import { inkColor } from '../../lib/lorcana'
import { useStored } from '../../lib/useStored'
import { locationLore, useGame } from '../../state/game'
import { BoardCardView } from './BoardCardView'
import { CardPicker } from './CardPicker'
import { DiscardPile } from './DiscardPile'

export function BoardView() {
  const { game, dispatch } = useGame()
  const [activeId, setActiveId] = useStored<string | null>('lorcaplay.board.player', null)
  const [picking, setPicking] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const player = game.players.find((p) => p.id === activeId) ?? game.players[0]

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(t)
  }, [toast])

  const startTurn = () => {
    const gain = locationLore(player)
    dispatch({ type: 'startTurn', pid: player.id })
    setToast(gain ? `Cartas preparadas · +${gain} lore de localizaciones` : 'Cartas preparadas')
  }

  return (
    <section className="view board-view" style={{ '--ink': inkColor(player.ink) } as React.CSSProperties}>
      <div className="player-tabs" role="tablist">
        {game.players.map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={p.id === player.id}
            className={p.id === player.id ? 'on' : ''}
            style={{ '--ink': inkColor(p.ink) } as React.CSSProperties}
            onClick={() => setActiveId(p.id)}
          >
            <span>{p.name}</span>
            <small><LoreIcon /> {p.lore}</small>
          </button>
        ))}
      </div>

      <div className="board-toolbar">
        <div className="board-lore">
          <button onClick={() => dispatch({ type: 'lore', pid: player.id, delta: -1 })} aria-label="Quitar lore">−</button>
          <span><LoreIcon /> {player.lore}<small>/{game.goal}</small></span>
          <button onClick={() => dispatch({ type: 'lore', pid: player.id, delta: 1 })} aria-label="Añadir lore">+</button>
        </div>
        <button className="btn" onClick={startTurn}>Empezar turno</button>
        <button className="btn btn--primary" onClick={() => setPicking(true)}>+ Jugar carta</button>
      </div>

      {player.board.length === 0 ? (
        <div className="empty empty--board">
          <p>No hay cartas en juego para {player.name}.</p>
          <button className="btn btn--primary" onClick={() => setPicking(true)}>Jugar una carta</button>
        </div>
      ) : (
        <div className="board">
          {player.board.map((c) => (
            <BoardCardView key={c.uid} card={c} pid={player.id} />
          ))}
        </div>
      )}

      <DiscardPile player={player} />

      {picking && <CardPicker player={player} onClose={() => setPicking(false)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </section>
  )
}
