import { useMemo } from 'react'
import { CardImage } from '../../components/CardImage'
import { BackIcon } from '../../components/icons'
import { useToast } from '../../components/Toast'
import { cardTitle } from '../../lib/lorcana'
import { decodeList } from '../../lib/share'
import type { Card } from '../../lib/types'
import { go } from '../../lib/useHash'
import { useCatalog } from '../../state/catalog'
import { useCollection } from '../../state/collection'
import { useSettings } from '../../state/settings'

/** Lista que te ha compartido otra persona, cruzada con tu colección */
export function SharedView({ data }: { data: string }) {
  const list = useMemo(() => decodeList(data), [data])
  const { bySet, loading } = useCatalog()
  const { owned, wish, toggleWish } = useCollection()
  const { settings } = useSettings()
  const notify = useToast()

  const find = (set: string, num: string) => bySet.get(set)?.find((c) => c.num === num)
  const want = (list?.want ?? []).map((r) => find(r.set, r.num)).filter((c): c is Card => !!c)
  const offer = (list?.offer ?? [])
    .map((r) => ({ card: find(r.set, r.num), qty: r.qty }))
    .filter((x): x is { card: Card; qty: number } => !!x.card)

  const count = (c: Card) => (owned[c.id] ? owned[c.id].n + owned[c.id].f : 0)
  const canGive = want.filter((c) => count(c) > settings.keep)
  const interesting = offer.filter(({ card }) => wish.has(card.id) || count(card) === 0)

  const addMissingToWish = () => {
    const ids = interesting.map((x) => x.card.id).filter((id) => !wish.has(id))
    ids.forEach(toggleWish)
    notify({ text: `${ids.length} cartas añadidas a tus deseadas` })
  }

  if (!list) {
    return (
      <section className="view">
        <p className="empty">El enlace no es válido.</p>
        <button className="btn" onClick={() => go('coleccion')}>Ir a mi colección</button>
      </section>
    )
  }

  const row = (card: Card, extra: string, highlight: boolean) => (
    <li key={card.id} className={highlight ? 'match' : ''}>
      <div className="card-list__row">
        <CardImage src={card.img} name={cardTitle(card)} ink={card.ink} className="card-list__img" />
        <span className="card-list__text">
          <strong>{card.name}</strong>
          {card.version && <small>{card.version}</small>}
          <small className="muted">{card.set}#{card.num} · {extra}</small>
        </span>
      </div>
    </li>
  )

  return (
    <section className="view">
      <div className="view__head">
        <button className="icon-btn" onClick={() => go('coleccion')} aria-label="Volver">
          <BackIcon />
        </button>
        <div>
          <h1>Lista de {list.name || 'otro jugador'}</h1>
          <p className="muted small">Se resaltan las cartas que encajan con tu colección.</p>
        </div>
      </div>
      {loading && !want.length && !offer.length && <p className="empty">Cargando catálogo…</p>}

      <div className="summary summary--compact">
        <p>Puedes darle <strong>{canGive.length}</strong> de las {want.length} que busca.</p>
        <p>Ofrece <strong>{interesting.length}</strong> que te faltan o deseas.</p>
      </div>

      <h2 className="section-title">Busca ({want.length})</h2>
      <ul className="card-list">
        {want.map((c) => row(c, `tienes ${count(c)}`, count(c) > settings.keep))}
      </ul>

      <h2 className="section-title">Ofrece ({offer.length})</h2>
      {interesting.length > 0 && (
        <button className="btn" onClick={addMissingToWish}>Añadir a mis deseadas las que me interesan</button>
      )}
      <ul className="card-list">
        {offer.map(({ card, qty }) =>
          row(card, `${qty}× · tienes ${count(card)}${wish.has(card.id) ? ' · ♥ deseada' : ''}`, wish.has(card.id) || count(card) === 0),
        )}
      </ul>
    </section>
  )
}
