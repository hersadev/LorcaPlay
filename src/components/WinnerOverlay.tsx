import { useEffect } from 'react'
import { BUZZ, buzz } from '../lib/haptics'
import { inkColor } from '../lib/lorcana'
import { useGame, winnerOf } from '../state/game'
import { LoreIcon } from './icons'

/** Aviso a pantalla completa cuando un jugador llega al lore objetivo */
export function WinnerOverlay() {
  const { game, dispatch } = useGame()
  const winner = winnerOf(game)
  const show = !!winner && game.winnerAck !== winner.id

  useEffect(() => {
    if (show) buzz(BUZZ.win)
  }, [show])

  if (!winner || !show) return null

  return (
    <div className="winner" style={{ '--ink': inkColor(winner.ink) } as React.CSSProperties} role="alertdialog" aria-label="Ganador">
      <div className="winner__rays" aria-hidden />
      <div className="winner__card">
        <LoreIcon className="winner__gem" />
        <p className="winner__kicker">¡Victoria!</p>
        <h2>{winner.name} gana</h2>
        <p>
          Ha alcanzado <strong>{winner.lore}</strong> de lore (objetivo {game.goal}).
        </p>
        <div className="winner__actions">
          <button className="btn btn--primary" onClick={() => dispatch({ type: 'newGame' })}>
            Nueva partida
          </button>
          <button className="btn" onClick={() => dispatch({ type: 'ackWinner', pid: winner.id })}>
            Seguir jugando
          </button>
        </div>
      </div>
    </div>
  )
}
