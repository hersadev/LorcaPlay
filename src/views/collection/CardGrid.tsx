import { useCallback, useState } from 'react'
import { EMPTY } from '../../lib/owned'
import type { Card } from '../../lib/types'
import { useCollection } from '../../state/collection'
import { CardDetail } from './CardDetail'
import { CardTile } from './CardTile'

const PAGE = 120

export function CardGrid({ cards, showSet }: { cards: Card[]; showSet?: boolean }) {
  const { owned, change, wish } = useCollection()
  const [open, setOpen] = useState<Card | null>(null)
  const [limit, setLimit] = useState(PAGE)
  const onOpen = useCallback((c: Card) => setOpen(c), [])

  if (!cards.length) return <p className="empty">No hay cartas que coincidan.</p>

  return (
    <>
      <div className="grid">
        {cards.slice(0, limit).map((c) => (
          <CardTile
            key={c.id}
            card={c}
            owned={owned[c.id] ?? EMPTY}
            showSet={showSet}
            wished={wish.has(c.id)}
            onOpen={onOpen}
            onChange={change}
          />
        ))}
      </div>
      {cards.length > limit && (
        <button className="btn btn--block" onClick={() => setLimit((l) => l + PAGE)}>
          Mostrar más ({cards.length - limit} restantes)
        </button>
      )}
      {open && <CardDetail card={open} onClose={() => setOpen(null)} />}
    </>
  )
}
