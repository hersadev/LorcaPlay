import { CardImage } from '../../components/CardImage'
import { LoreIcon, ShieldIcon, SwordIcon } from '../../components/icons'
import { Modal } from '../../components/Modal'
import { Stepper } from '../../components/Stepper'
import { cardTitle, inkLabel, rarityLabel, typeLabel } from '../../lib/lorcana'
import type { Card } from '../../lib/types'
import { useCatalog } from '../../state/catalog'
import { useCollection } from '../../state/collection'

export function CardDetail({ card, onClose }: { card: Card; onClose: () => void }) {
  const { get, change } = useCollection()
  const { sets } = useCatalog()
  const owned = get(card.id)
  const set = sets.find((s) => s.code === card.set)
  const inks = card.inks?.length ? card.inks : [card.ink]

  return (
    <Modal title={cardTitle(card)} onClose={onClose} className="modal--card">
      <div className="detail">
        <CardImage src={card.img} name={cardTitle(card)} ink={card.ink} size="normal" className="detail__img" />
        <div className="detail__info">
          <p className="detail__set">
            {set?.name ?? card.set} · #{card.num} · {rarityLabel(card.rarity)}
          </p>
          <p className="muted">
            {typeLabel(card.type)} · {inks.map(inkLabel).join(' / ')}
            {card.cost != null && ` · Coste ${card.cost}`}
            {!card.inkwell && ' · Sin tintero'}
          </p>
          {(card.strength != null || card.willpower != null || card.lore != null) && (
            <p className="stats">
              {card.strength != null && <span><SwordIcon /> {card.strength}</span>}
              {card.willpower != null && <span><ShieldIcon /> {card.willpower}</span>}
              {card.lore != null && <span><LoreIcon /> {card.lore}</span>}
            </p>
          )}
          {card.text && <p className="detail__text">{card.text}</p>}
          <div className="detail__owned">
            <Stepper label="Normal" value={owned.n} onChange={(d) => change(card.id, 'n', d)} />
            <Stepper label="Foil ✦" value={owned.f} onChange={(d) => change(card.id, 'f', d)} />
          </div>
        </div>
      </div>
    </Modal>
  )
}
