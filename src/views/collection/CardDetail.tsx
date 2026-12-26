import { CardImage } from '../../components/CardImage'
import { LoreIcon, ShieldIcon, SwordIcon } from '../../components/icons'
import { Modal } from '../../components/Modal'
import { Stepper } from '../../components/Stepper'
import { cardTitle, inkLabel, rarityLabel, typeLabel } from '../../lib/lorcana'
import { CONDITIONS, LANGS, money, valueOf } from '../../lib/owned'
import type { Card, Lot } from '../../lib/types'
import { useCatalog } from '../../state/catalog'
import { useCollection } from '../../state/collection'
import { useSettings } from '../../state/settings'

export function CardDetail({ card, onClose }: { card: Card; onClose: () => void }) {
  const { get, lots: all, setLots, wish, toggleWish } = useCollection()
  const { settings } = useSettings()
  const { sets } = useCatalog()
  const owned = get(card.id)
  const lots = all[card.id] ?? []
  const set = sets.find((s) => s.code === card.set)
  const inks = card.inks?.length ? card.inks : [card.ink]
  const wished = wish.has(card.id)

  const updateLot = (i: number, patch: Partial<Lot>) =>
    setLots(card.id, lots.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  const addLot = (foil: boolean) =>
    setLots(card.id, [...lots, { foil, lang: settings.lang, cond: settings.cond, qty: 1 }])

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

          <p className="detail__price">
            <span>Normal <strong>{card.usd != null ? money(card.usd) : '—'}</strong></span>
            <span>Foil <strong>{card.usdFoil != null ? money(card.usdFoil) : '—'}</strong></span>
            {owned.n + owned.f > 0 && <span>Tus copias <strong>{money(valueOf(card, owned))}</strong></span>}
          </p>

          <button className={`btn btn--block ${wished ? 'btn--wish' : ''}`} onClick={() => toggleWish(card.id)}>
            {wished ? '♥ En tu lista de deseos' : '♡ Añadir a deseadas'}
          </button>

          <h3 className="form__title">Tus copias</h3>
          {!lots.length && <p className="muted small">No tienes ninguna copia.</p>}
          <ul className="lots">
            {lots.map((l, i) => (
              <li key={i} className={l.foil ? 'lot lot--foil' : 'lot'}>
                <Stepper value={l.qty} min={0} onChange={(d) => updateLot(i, { qty: l.qty + d })} />
                <div className="lot__fields">
                  <button className={`chip chip--plain ${l.foil ? 'on' : ''}`} onClick={() => updateLot(i, { foil: !l.foil })}>
                    {l.foil ? '✦ Foil' : 'Normal'}
                  </button>
                  <select className="input input--small" value={l.lang} aria-label="Idioma" onChange={(e) => updateLot(i, { lang: e.target.value })}>
                    {LANGS.map((x) => <option key={x.id} value={x.id}>{x.id} · {x.label}</option>)}
                  </select>
                  <select className="input input--small" value={l.cond} aria-label="Estado" onChange={(e) => updateLot(i, { cond: e.target.value })}>
                    {CONDITIONS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                  </select>
                </div>
              </li>
            ))}
          </ul>
          <div className="row">
            <button className="btn btn--small" onClick={() => addLot(false)}>+ Normal</button>
            <button className="btn btn--small" onClick={() => addLot(true)}>+ Foil ✦</button>
          </div>
          <p className="muted small">
            Total: {owned.n} normal{owned.n === 1 ? '' : 'es'} y {owned.f} foil. Precios orientativos de TCGplayer (USD).
          </p>
        </div>
      </div>
    </Modal>
  )
}
