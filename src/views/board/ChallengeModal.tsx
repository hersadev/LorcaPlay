import { useState } from 'react'
import { CardImage } from '../../components/CardImage'
import { ShieldIcon, SwordIcon } from '../../components/icons'
import { Modal } from '../../components/Modal'
import { useToast } from '../../components/Toast'
import { BUZZ, buzz } from '../../lib/haptics'
import { inkColor } from '../../lib/lorcana'
import { challengeOutcome, isLocation, useGame, validTargets } from '../../state/game'
import type { BoardCard } from '../../state/game'

/** Elige a quién desafía `attacker` y muestra el daño que se harán */
export function ChallengeModal({ attacker, pid, onClose }: { attacker: BoardCard; pid: string; onClose: () => void }) {
  const { game, dispatch } = useGame()
  const notify = useToast()
  const [all, setAll] = useState(false)
  const opponents = game.players.filter((p) => p.id !== pid)
  const groups = all ? opponents.map((p) => ({ player: p, targets: p.board })) : validTargets(attacker, opponents)
  const total = groups.reduce((s, g) => s + g.targets.length, 0)

  const challenge = (tpid: string, target: BoardCard) => {
    const r = challengeOutcome(attacker, target)
    dispatch({ type: 'challenge', pid, uid: attacker.uid, tpid, tuid: target.uid })
    buzz(r.defBanished || r.attBanished ? BUZZ.banish : BUZZ.hit)
    const parts = [`${target.name} recibe ${r.toDef}`]
    if (!isLocation(target)) parts.push(`${attacker.name} recibe ${r.toAtt}`)
    if (r.defBanished) parts.push(`💥 ${target.name} desterrado`)
    if (r.attBanished) parts.push(`💥 ${attacker.name} desterrado`)
    notify({ text: parts.join(' · '), action: { label: 'Deshacer', run: () => dispatch({ type: 'undo' }) }, ms: 5000 })
    onClose()
  }

  return (
    <Modal title={`${attacker.name} desafía a…`} onClose={onClose}>
      <div className="challenge-modal">
        <p className="muted small">
          Solo se pueden desafiar personajes agotados o localizaciones. Se aplican Evasivo, Guardaespaldas, Desafiante y Resistir.
        </p>
        <label className="check">
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />
          Mostrar todas las cartas (para habilidades que cambian las reglas)
        </label>
        {!total && <p className="empty">No hay objetivos válidos. Agota antes al personaje rival o marca la casilla.</p>}
        {groups.map(({ player, targets }) =>
          targets.length ? (
            <div key={player.id}>
              <h3 className="form__title" style={{ color: inkColor(player.ink) }}>{player.name}</h3>
              <ul className="picker__list">
                {targets.map((t) => {
                  const r = challengeOutcome(attacker, t)
                  return (
                    <li key={t.uid}>
                      <button onClick={() => challenge(player.id, t)}>
                        <CardImage src={t.img} name={t.name} ink={t.ink} className="picker__img" />
                        <span className="picker__text">
                          <strong>{t.name}</strong>
                          <span className="picker__stats">
                            {t.strength != null && !isLocation(t) && <span><SwordIcon /> {t.strength}</span>}
                            <span><ShieldIcon /> {t.willpower - t.damage}/{t.willpower}</span>
                          </span>
                          <small className={r.defBanished ? 'good' : ''}>
                            Le haces {r.toDef}{r.defBanished ? ' · lo destierras' : ''}
                          </small>
                          {!isLocation(t) && (
                            <small className={r.attBanished ? 'bad' : 'muted'}>
                              Recibes {r.toAtt}{r.attBanished ? ' · tu personaje cae' : ''}
                            </small>
                          )}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : null,
        )}
      </div>
    </Modal>
  )
}
