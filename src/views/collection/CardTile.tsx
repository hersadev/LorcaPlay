import { memo } from 'react'
import { CardImage } from '../../components/CardImage'
import { cardTitle } from '../../lib/lorcana'
import type { Card, Owned } from '../../lib/types'

interface Props {
  card: Card
  owned: Owned
  showSet?: boolean
  wished?: boolean
  onOpen: (card: Card) => void
  onChange: (id: string, kind: keyof Owned, delta: number) => void
}

export const CardTile = memo(function CardTile({ card, owned, showSet, wished, onOpen, onChange }: Props) {
  const count = owned.n + owned.f
  return (
    <article className={`tile ${count ? 'tile--owned' : 'tile--missing'}`}>
      <button className="tile__img" onClick={() => onOpen(card)} aria-label={`Ver ${cardTitle(card)}`}>
        <CardImage src={card.img} name={cardTitle(card)} ink={card.ink} />
        {wished && <span className="tile__wish" aria-label="Deseada">♥</span>}
        {count > 0 && (
          <span className="tile__badge">
            ×{count}
            {owned.f > 0 && <small> ✦{owned.f}</small>}
          </span>
        )}
      </button>
      <div className="tile__meta">
        <span className="tile__num">
          {showSet ? `${card.set}·` : '#'}
          {card.num}
        </span>
        <span className="tile__name" title={cardTitle(card)}>{card.name}</span>
      </div>
      <div className="tile__ctrl">
        <button onClick={() => onChange(card.id, 'n', -1)} disabled={owned.n === 0} aria-label="Quitar copia">
          −
        </button>
        <output>{owned.n}</output>
        <button onClick={() => onChange(card.id, 'n', 1)} aria-label="Añadir copia">
          +
        </button>
      </div>
    </article>
  )
})
