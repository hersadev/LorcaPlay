import { useEffect } from 'react'
import { CardImage } from '../../components/CardImage'
import { LoreIcon, ShieldIcon, SwordIcon } from '../../components/icons'
import { useGame } from '../../state/game'
import type { BoardCard } from '../../state/game'

const BANISH_DELAY = 900

export function BoardCardView({ card, pid }: { card: BoardCard; pid: string }) {
  const { dispatch } = useGame()
  const left = card.willpower - card.damage
  const dying = left <= 0
  const isLocation = card.type.includes('Location')
  const canQuest = !isLocation && (card.lore ?? 0) > 0 && !card.exerted

  // Al llegar el daño a su voluntad, la carta queda desterrada (con un margen para corregir)
  useEffect(() => {
    if (!dying) return
    const t = setTimeout(() => dispatch({ type: 'banish', pid, uid: card.uid }), BANISH_DELAY)
    return () => clearTimeout(t)
  }, [dying, dispatch, pid, card.uid])

  const damage = (delta: number) => dispatch({ type: 'damage', pid, uid: card.uid, delta })
  const danger = left <= 1 ? 'crit' : left <= card.willpower / 2 ? 'warn' : ''

  return (
    <article className={`bcard ${card.exerted ? 'bcard--exerted' : ''} ${dying ? 'bcard--dying' : ''}`}>
      <button
        className="bcard__img"
        onClick={() => !isLocation && dispatch({ type: 'exert', pid, uid: card.uid })}
        aria-label={card.exerted ? 'Preparar carta' : 'Agotar carta'}
        title={isLocation ? card.name : card.exerted ? 'Agotada · toca para preparar' : 'Toca para agotar'}
      >
        <CardImage src={card.img} name={card.name} ink={card.ink} />
        {card.damage > 0 && (
          <span className="bcard__dmg" key={card.damage} aria-label={`${card.damage} de daño`}>
            {card.damage}
          </span>
        )}
        {card.exerted && <span className="bcard__tag">Agotada</span>}
        {dying && <span className="bcard__banished">Desterrada</span>}
      </button>

      <div className="bcard__body">
        <p className="bcard__name">{card.name}</p>
        {card.version && <p className="bcard__version">{card.version}</p>}
        <p className="bcard__stats">
          {card.strength != null && <span title="Fuerza"><SwordIcon /> {card.strength}</span>}
          <span className={`hp ${danger}`} title="Voluntad restante">
            <ShieldIcon /> {Math.max(0, left)}<small>/{card.willpower}</small>
          </span>
          {card.lore != null && <span title="Lore"><LoreIcon /> {card.lore}</span>}
        </p>
        <div className="hpbar" aria-hidden>
          <div className={danger} style={{ width: `${Math.max(0, (left / card.willpower) * 100)}%` }} />
        </div>

        <div className="bcard__dmgctl">
          <button onClick={() => damage(-1)} disabled={card.damage === 0} aria-label="Curar 1">−</button>
          <span>Daño</span>
          <button className="hit" onClick={() => damage(1)} disabled={dying} aria-label="Hacer 1 de daño">+1</button>
          <button className="hit" onClick={() => damage(2)} disabled={dying} aria-label="Hacer 2 de daño">+2</button>
        </div>

        <div className="bcard__actions">
          {!isLocation && (card.lore ?? 0) > 0 && (
            <button disabled={!canQuest} onClick={() => dispatch({ type: 'quest', pid, uid: card.uid })}>
              Misionar +{card.lore}
            </button>
          )}
          <button className="danger" onClick={() => dispatch({ type: 'banish', pid, uid: card.uid })}>
            Retirar
          </button>
        </div>
      </div>
    </article>
  )
}
