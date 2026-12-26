import { useState } from 'react'
import { InkwellIcon, LoreIcon, UndoIcon } from '../../components/icons'
import { useToast } from '../../components/Toast'
import { BUZZ, buzz } from '../../lib/haptics'
import { inkColor } from '../../lib/lorcana'
import { useStored } from '../../lib/useStored'
import { locationLore, useGame } from '../../state/game'
import type { BoardCard } from '../../state/game'
import { BoardCardView } from './BoardCardView'
import { CardPicker } from './CardPicker'
import { ChallengeModal } from './ChallengeModal'
import { DiscardPile } from './DiscardPile'
import { GameLog } from './GameLog'

export function BoardView() {
  const { game, dispatch, canUndo } = useGame()
  const notify = useToast()
  const [activeId, setActiveId] = useStored<string | null>('lorcaplay.board.player', null)
  const [picking, setPicking] = useState(false)
  const [challenger, setChallenger] = useState<BoardCard | null>(null)
  const player = game.players.find((p) => p.id === activeId) ?? game.players[0]
  const current = game.players[game.turn]
  const inkLeft = player.inkwell - player.inkUsed

  const undo = () => dispatch({ type: 'undo' })

  const passTurn = () => {
    const next = game.players[(game.turn + 1) % game.players.length]
    const gain = locationLore(next)
    dispatch({ type: 'passTurn' })
    setActiveId(next.id)
    buzz(BUZZ.tap)
    notify({
      text: `Turno de ${next.name}: cartas preparadas${gain ? ` · +${gain} lore` : ''}`,
      action: { label: 'Deshacer', run: undo },
    })
  }

  return (
    <section className="view board-view" style={{ '--ink': inkColor(player.ink) } as React.CSSProperties}>
      <div className="turn-bar">
        <span>
          Turno {game.turnNumber} · <strong style={{ color: inkColor(current.ink) }}>{current.name}</strong>
        </span>
        <button className="icon-btn icon-btn--small" onClick={undo} disabled={!canUndo} aria-label="Deshacer">
          <UndoIcon />
        </button>
        <button className="btn btn--small btn--primary" onClick={passTurn}>
          Pasar turno
        </button>
      </div>

      <div className="player-tabs" role="tablist">
        {game.players.map((p, i) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={p.id === player.id}
            className={p.id === player.id ? 'on' : ''}
            style={{ '--ink': inkColor(p.ink) } as React.CSSProperties}
            onClick={() => setActiveId(p.id)}
          >
            <span>{i === game.turn && '▶ '}{p.name}</span>
            <small>
              <LoreIcon /> {p.lore} · <InkwellIcon /> {p.inkwell - p.inkUsed}/{p.inkwell}
            </small>
          </button>
        ))}
      </div>

      <div className="board-toolbar">
        <div className="counter" aria-label="Lore">
          <button onClick={() => { buzz(); dispatch({ type: 'lore', pid: player.id, delta: -1 }) }} aria-label="Quitar lore">−</button>
          <span className="counter__value counter__value--lore"><LoreIcon /> {player.lore}<small>/{game.goal}</small></span>
          <button onClick={() => { buzz(); dispatch({ type: 'lore', pid: player.id, delta: 1 }) }} aria-label="Añadir lore">+</button>
        </div>
        <div className="counter" aria-label="Tintero">
          <button onClick={() => dispatch({ type: 'inkwell', pid: player.id, delta: -1 })} aria-label="Quitar carta del tintero">−</button>
          <span className="counter__value counter__value--ink" title="Tinta disponible / cartas en el tintero">
            <InkwellIcon /> {inkLeft}<small>/{player.inkwell}</small>
          </span>
          <button onClick={() => { buzz(); dispatch({ type: 'inkwell', pid: player.id, delta: 1 }) }} aria-label="Añadir carta al tintero">+</button>
        </div>
        <div className="ink-spend">
          <button className="btn btn--small" onClick={() => dispatch({ type: 'inkUsed', pid: player.id, delta: 1 })} disabled={inkLeft <= 0}>
            Gastar 1
          </button>
          <button className="btn btn--small" onClick={() => dispatch({ type: 'inkUsed', pid: player.id, delta: -1 })} disabled={player.inkUsed <= 0}>
            Recuperar 1
          </button>
        </div>
        <button className="btn btn--primary btn--grow" onClick={() => setPicking(true)}>+ Jugar carta</button>
      </div>

      {player.board.length === 0 ? (
        <div className="empty empty--board">
          <p>No hay cartas en juego para {player.name}.</p>
          <button className="btn btn--primary" onClick={() => setPicking(true)}>Jugar una carta</button>
        </div>
      ) : (
        <div className="board">
          {player.board.map((c) => (
            <BoardCardView key={c.uid} card={c} pid={player.id} onChallenge={() => setChallenger(c)} />
          ))}
        </div>
      )}

      <DiscardPile player={player} />
      <GameLog log={game.log} />

      {picking && <CardPicker player={player} onClose={() => setPicking(false)} />}
      {challenger && <ChallengeModal attacker={challenger} pid={player.id} onClose={() => setChallenger(null)} />}
    </section>
  )
}
