import { useMemo, useState } from 'react'
import { CardImage } from '../../components/CardImage'
import { BackIcon } from '../../components/icons'
import { useToast } from '../../components/Toast'
import { cardTitle } from '../../lib/lorcana'
import { money } from '../../lib/owned'
import { shareOrCopy, shareUrl } from '../../lib/share'
import type { Card } from '../../lib/types'
import { go } from '../../lib/useHash'
import { useCatalog } from '../../state/catalog'
import { useCollection } from '../../state/collection'
import { useSettings } from '../../state/settings'
import { CardDetail } from '../collection/CardDetail'

type Tab = 'want' | 'offer'

export function ListsView() {
  const { byId, cards } = useCatalog()
  const { owned, wish } = useCollection()
  const { settings } = useSettings()
  const notify = useToast()
  const [tab, setTab] = useState<Tab>('want')
  const [open, setOpen] = useState<Card | null>(null)

  const want = useMemo(
    () => [...wish].map((id) => byId.get(id)).filter((c): c is Card => !!c),
    [wish, byId],
  )
  // Cartas de las que tienes más copias de las que quieres conservar
  const offer = useMemo(
    () =>
      cards
        .map((c) => {
          const o = owned[c.id]
          return { card: c, qty: o ? o.n + o.f - settings.keep : 0 }
        })
        .filter((x) => x.qty > 0),
    [cards, owned, settings.keep],
  )

  const asText = () => {
    const lines = [`LorcaPlay · ${settings.name || 'Mi lista'}`]
    if (want.length) lines.push('', 'Busco:', ...want.map((c) => `- ${cardTitle(c)} (${c.set}#${c.num})`))
    if (offer.length)
      lines.push('', 'Ofrezco:', ...offer.map(({ card, qty }) => `- ${qty}× ${cardTitle(card)} (${card.set}#${card.num})`))
    return lines.join('\n')
  }

  const share = async (withLink: boolean) => {
    const url = withLink
      ? shareUrl({
          name: settings.name,
          want: want.map((c) => ({ set: c.set, num: c.num })),
          offer: offer.map(({ card, qty }) => ({ set: card.set, num: card.num, qty })),
        })
      : undefined
    const r = await shareOrCopy('Mi lista de Lorcana', withLink ? `Mis cartas de Lorcana para cambiar (${settings.name || 'LorcaPlay'})` : asText(), url)
    if (r === 'copied') notify({ text: 'Copiado al portapapeles' })
    if (r === 'failed') notify({ text: 'No se pudo compartir' })
  }

  const list = tab === 'want' ? want.map((card) => ({ card, qty: 0 })) : offer

  return (
    <section className="view">
      <div className="view__head">
        <button className="icon-btn" onClick={() => go('coleccion')} aria-label="Volver">
          <BackIcon />
        </button>
        <div>
          <h1>Deseos y cambios</h1>
          <p className="muted small">Ofreces las copias que pasan de {settings.keep} (cámbialo en Ajustes).</p>
        </div>
      </div>

      <div className="segmented">
        <button className={tab === 'want' ? 'on' : ''} onClick={() => setTab('want')}>Busco · {want.length}</button>
        <button className={tab === 'offer' ? 'on' : ''} onClick={() => setTab('offer')}>
          Ofrezco · {offer.reduce((s, x) => s + x.qty, 0)}
        </button>
      </div>

      <div className="row">
        <button className="btn btn--primary" onClick={() => void share(true)} disabled={!want.length && !offer.length}>
          Compartir enlace
        </button>
        <button className="btn" onClick={() => void share(false)} disabled={!want.length && !offer.length}>
          Compartir como texto
        </button>
      </div>

      {!list.length && (
        <p className="empty">
          {tab === 'want'
            ? 'Aún no tienes cartas deseadas. Abre una carta de tu colección y pulsa «Añadir a deseadas».'
            : `No tienes cartas con más de ${settings.keep} copias.`}
        </p>
      )}
      <ul className="card-list">
        {list.map(({ card, qty }) => {
          const o = owned[card.id]
          return (
            <li key={card.id}>
              <button onClick={() => setOpen(card)}>
                <CardImage src={card.img} name={cardTitle(card)} ink={card.ink} className="card-list__img" />
                <span className="card-list__text">
                  <strong>{card.name}</strong>
                  {card.version && <small>{card.version}</small>}
                  <small className="muted">
                    {card.set}#{card.num}
                    {card.usd != null && ` · ${money(card.usd)}`}
                    {tab === 'want' && ` · tienes ${o ? o.n + o.f : 0}`}
                  </small>
                </span>
                {tab === 'offer' && <span className="card-list__qty">×{qty}</span>}
              </button>
            </li>
          )
        })}
      </ul>
      {open && <CardDetail card={open} onClose={() => setOpen(null)} />}
    </section>
  )
}
