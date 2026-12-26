import { CardImage } from '../../components/CardImage'
import { useGame } from '../../state/game'
import type { Player } from '../../state/game'

export function DiscardPile({ player }: { player: Player }) {
  const { dispatch } = useGame()
  if (!player.discard.length) return null
  return (
    <details className="discard">
      <summary>Descarte ({player.discard.length})</summary>
      <ul>
        {player.discard.map((c) => (
          <li key={c.uid}>
            <CardImage src={c.img} name={c.name} ink={c.ink} className="discard__img" />
            <span>
              {c.name}
              {c.version && <small className="muted"> · {c.version}</small>}
            </span>
            <button className="btn btn--small" onClick={() => dispatch({ type: 'restore', pid: player.id, uid: c.uid })}>
              Devolver
            </button>
          </li>
        ))}
      </ul>
      <button className="link-btn" onClick={() => dispatch({ type: 'clearDiscard', pid: player.id })}>
        Vaciar descarte
      </button>
    </details>
  )
}
