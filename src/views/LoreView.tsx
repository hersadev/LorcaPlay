import { useState } from 'react'
import { LoreIcon, UndoIcon } from '../components/icons'
import { Modal } from '../components/Modal'
import { buzz } from '../lib/haptics'
import { INKS, inkColor } from '../lib/lorcana'
import { useStored } from '../lib/useStored'
import { useGame } from '../state/game'
import type { Player } from '../state/game'
import { HistoryModal } from './HistoryModal'

export function LoreView() {
  const { game, dispatch, canUndo } = useGame()
  const [settings, setSettings] = useState(false)
  const [history, setHistory] = useState(false)
  // Modo mesa: el jugador de arriba se gira para jugar cara a cara con el móvil en medio
  const [tabletop, setTabletop] = useStored('lorcaplay.tabletop', true)
  const flip = tabletop && game.players.length === 2

  return (
    <section className={`lore-view players-${game.players.length}`}>
      {game.players.map((p, i) => (
        <PlayerPanel key={p.id} player={p} goal={game.goal} flipped={flip && i === 0} />
      ))}
      <div className="lore-view__bar">
        <button className="icon-btn icon-btn--small" onClick={() => dispatch({ type: 'undo' })} disabled={!canUndo} aria-label="Deshacer">
          <UndoIcon />
        </button>
        <button className="btn btn--small" onClick={() => setSettings(true)}>
          Partida · {game.goal}
        </button>
        <button className="btn btn--small" onClick={() => setHistory(true)}>
          Historial{game.history.length ? ` · ${game.history.length}` : ''}
        </button>
        <button
          className="btn btn--small"
          onClick={() => confirm('¿Empezar una partida nueva? Se pondrá el lore a 0 y se vaciará el tablero.') && dispatch({ type: 'newGame' })}
        >
          Nueva partida
        </button>
      </div>

      {settings && (
        <Modal title="Ajustes de partida" onClose={() => setSettings(false)}>
          <div className="form">
            <label>
              Jugadores
              <div className="segmented">
                {[2, 3, 4].map((n) => (
                  <button
                    key={n}
                    className={game.players.length === n ? 'on' : ''}
                    onClick={() => dispatch({ type: 'players', count: n })}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </label>
            <label>
              Lore para ganar
              <input
                className="input"
                type="number"
                inputMode="numeric"
                min={1}
                value={game.goal}
                onChange={(e) => dispatch({ type: 'goal', goal: Number(e.target.value) || 1 })}
              />
            </label>
            {game.players.length === 2 && (
              <label className="check">
                <input type="checkbox" checked={tabletop} onChange={(e) => setTabletop(e.target.checked)} />
                Modo mesa (girar al jugador de arriba)
              </label>
            )}
            {game.players.map((p, i) => (
              <fieldset key={p.id} className="player-edit">
                <div className="player-edit__head">
                  <input
                    className="input"
                    value={p.name}
                    maxLength={20}
                    aria-label="Nombre del jugador"
                    onChange={(e) => dispatch({ type: 'rename', pid: p.id, name: e.target.value })}
                  />
                  <label className="check check--inline">
                    <input type="radio" name="first" checked={game.turn === i} onChange={() => dispatch({ type: 'setTurn', pid: p.id })} />
                    Tiene el turno
                  </label>
                </div>
                <span className="muted small">Tinta principal</span>
                <InkPicker value={p.ink} onPick={(ink) => dispatch({ type: 'ink', pid: p.id, ink })} />
                <span className="muted small">Segunda tinta (opcional)</span>
                <InkPicker value={p.ink2} exclude={p.ink} onPick={(ink) => dispatch({ type: 'ink', pid: p.id, ink, slot: 2 })} />
              </fieldset>
            ))}
          </div>
        </Modal>
      )}
      {history && <HistoryModal onClose={() => setHistory(false)} />}
    </section>
  )
}

function InkPicker({ value, exclude, onPick }: { value: string | null; exclude?: string; onPick: (ink: string) => void }) {
  return (
    <div className="chips">
      {INKS.filter((i) => i.id !== exclude).map((ink) => (
        <button
          key={ink.id}
          className={`chip chip--dot ${value === ink.id ? 'on' : ''}`}
          style={{ '--ink': ink.color } as React.CSSProperties}
          onClick={() => onPick(ink.id)}
          aria-label={ink.label}
          aria-pressed={value === ink.id}
          title={ink.label}
        >
          <i />
        </button>
      ))}
    </div>
  )
}

function PlayerPanel({ player, goal, flipped }: { player: Player; goal: number; flipped: boolean }) {
  const { dispatch } = useGame()
  const lore = (delta: number) => {
    buzz()
    dispatch({ type: 'lore', pid: player.id, delta })
  }
  const near = player.lore >= goal - 3 && player.lore < goal

  return (
    <div
      className={`panel ${flipped ? 'panel--flipped' : ''} ${near ? 'panel--near' : ''}`}
      style={{ '--ink': inkColor(player.ink) } as React.CSSProperties}
    >
      <button className="panel__tap panel__tap--minus" onClick={() => lore(-1)} aria-label={`Quitar lore a ${player.name}`} />
      <button className="panel__tap panel__tap--plus" onClick={() => lore(1)} aria-label={`Añadir lore a ${player.name}`} />
      <div className="panel__content">
        <p className="panel__name">
          {player.name}
          {player.ink2 && <i className="panel__ink2" style={{ background: inkColor(player.ink2) }} aria-hidden />}
        </p>
        <p className="panel__lore" aria-live="polite">
          <LoreIcon className="panel__gem" />
          {player.lore}
        </p>
        <div className="panel__track" aria-hidden>
          <div style={{ width: `${Math.min(100, (player.lore / goal) * 100)}%` }} />
        </div>
        <p className="panel__hint">{near ? `¡A ${goal - player.lore} del objetivo!` : `Objetivo ${goal}`}</p>
        <div className="panel__quick">
          <button onClick={() => lore(-1)}>−1</button>
          <button onClick={() => lore(1)}>+1</button>
          <button onClick={() => lore(2)}>+2</button>
          <button onClick={() => lore(3)}>+3</button>
        </div>
      </div>
    </div>
  )
}
