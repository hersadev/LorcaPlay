import { useMemo, useState } from 'react'
import { CardImage } from '../../components/CardImage'
import { LoreIcon, ShieldIcon, SwordIcon } from '../../components/icons'
import { Modal } from '../../components/Modal'
import { canBeOnBoard, cardTitle, INKS, normalize } from '../../lib/lorcana'
import type { Card } from '../../lib/types'
import { useStored } from '../../lib/useStored'
import { useCatalog } from '../../state/catalog'
import { useCollection } from '../../state/collection'
import { keywordValues, useGame } from '../../state/game'
import type { Player } from '../../state/game'

const LIMIT = 50

export function CardPicker({ player, onClose }: { player: Player; onClose: () => void }) {
  const { cards, loading } = useCatalog()
  const { owned } = useCollection()
  const { dispatch } = useGame()
  const [q, setQ] = useState('')
  const [ink, setInk] = useState<string | null>(null)
  const [mine, setMine] = useStored('lorcaplay.picker.mine', false)
  const [custom, setCustom] = useState(false)

  // Una entrada por personaje/versión (las reimpresiones y encantadas son la misma carta en juego)
  const playable = useMemo(() => {
    const seen = new Map<string, Card>()
    for (const c of cards) {
      if (!canBeOnBoard(c)) continue
      const key = normalize(cardTitle(c))
      const prev = seen.get(key)
      if (!prev || (!prev.img && c.img)) seen.set(key, c)
    }
    return [...seen.values()].sort((a, b) => cardTitle(a).localeCompare(cardTitle(b)))
  }, [cards])

  // Títulos de cartas que tenemos (en cualquier edición)
  const ownedTitles = useMemo(() => {
    const s = new Set<string>()
    for (const c of cards) if (owned[c.id]) s.add(normalize(cardTitle(c)))
    return s
  }, [cards, owned])

  const results = useMemo(() => {
    const words = normalize(q.trim()).split(/\s+/).filter(Boolean)
    return playable.filter((c) => {
      if (ink && c.ink !== ink && !c.inks?.includes(ink)) return false
      const title = normalize(cardTitle(c))
      if (mine && !ownedTitles.has(title)) return false
      return words.every((w) => title.includes(w))
    })
  }, [playable, q, ink, mine, ownedTitles])

  const inkLeft = player.inkwell - player.inkUsed

  const play = (c: Card) => {
    dispatch({
      type: 'play',
      pid: player.id,
      cost: c.cost,
      card: {
        cardId: c.id,
        name: c.name,
        version: c.version,
        img: c.img,
        type: c.type,
        ink: c.ink,
        willpower: c.willpower ?? 1,
        strength: c.strength,
        lore: c.lore,
        keywords: c.keywords,
        ...keywordValues(c.text),
      },
    })
    onClose()
  }

  if (custom) return <CustomCard player={player} onBack={() => setCustom(false)} onDone={onClose} />

  return (
    <Modal title={`Jugar carta · ${player.name}`} onClose={onClose} className="modal--tall">
      <div className="picker">
        {player.inkwell > 0 && (
          <p className="muted small">Tinta disponible: {inkLeft} de {player.inkwell}. Al jugar una carta se paga su coste.</p>
        )}
        <input
          className="input"
          type="search"
          autoFocus
          placeholder="Busca un personaje o localización"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="chips">
          {INKS.map((i) => (
            <button
              key={i.id}
              className={`chip chip--dot ${ink === i.id ? 'on' : ''}`}
              style={{ '--ink': i.color } as React.CSSProperties}
              onClick={() => setInk(ink === i.id ? null : i.id)}
              aria-label={i.label}
              title={i.label}
            >
              <i />
            </button>
          ))}
          <label className="check check--inline">
            <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />
            Solo mi colección
          </label>
        </div>

        {!cards.length && (
          <p className="empty">{loading ? 'Descargando catálogo…' : 'No hay catálogo disponible sin conexión.'}</p>
        )}

        <ul className="picker__list">
          {results.slice(0, LIMIT).map((c) => (
            <li key={c.id}>
              <button onClick={() => play(c)}>
                <CardImage src={c.img} name={cardTitle(c)} ink={c.ink} className="picker__img" />
                <span className="picker__text">
                  <strong>{c.name}</strong>
                  {c.version && <small>{c.version}</small>}
                  <span className="picker__stats">
                    {c.cost != null && (
                      <span className={`cost ${player.inkwell > 0 && c.cost > inkLeft ? 'cost--short' : ''}`}>{c.cost}</span>
                    )}
                    {c.strength != null && <span><SwordIcon /> {c.strength}</span>}
                    <span><ShieldIcon /> {c.willpower}</span>
                    {c.lore != null && <span><LoreIcon /> {c.lore}</span>}
                    {c.type.includes('Location') && <span className="muted">Localización</span>}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {results.length > LIMIT && <p className="muted small center">Mostrando {LIMIT} de {results.length}. Afina la búsqueda.</p>}
        {cards.length > 0 && !results.length && <p className="empty">Sin resultados.</p>}

        <button className="btn btn--block" onClick={() => setCustom(true)}>
          Añadir carta manualmente
        </button>
      </div>
    </Modal>
  )
}

function CustomCard({ player, onBack, onDone }: { player: Player; onBack: () => void; onDone: () => void }) {
  const { dispatch } = useGame()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<'Character' | 'Location'>('Character')
  const [willpower, setWillpower] = useState(3)
  const [strength, setStrength] = useState(2)
  const [lore, setLore] = useState(1)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    dispatch({
      type: 'play',
      pid: player.id,
      card: {
        cardId: null,
        name: name.trim() || (kind === 'Location' ? 'Localización' : 'Personaje'),
        version: null,
        img: null,
        type: [kind],
        ink: player.ink,
        willpower: Math.max(1, willpower),
        strength: kind === 'Location' ? null : strength,
        lore,
        keywords: [],
        challenger: 0,
        resist: 0,
      },
    })
    onDone()
  }

  const num = (v: number, set: (n: number) => void, label: string) => (
    <label>
      {label}
      <input className="input" type="number" inputMode="numeric" min={0} max={20} value={v} onChange={(e) => set(Number(e.target.value))} />
    </label>
  )

  return (
    <Modal title="Carta manual" onClose={onDone}>
      <form className="form" onSubmit={submit}>
        <label>
          Nombre
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="p. ej. Stitch" autoFocus />
        </label>
        <div className="segmented">
          <button type="button" className={kind === 'Character' ? 'on' : ''} onClick={() => setKind('Character')}>Personaje</button>
          <button type="button" className={kind === 'Location' ? 'on' : ''} onClick={() => setKind('Location')}>Localización</button>
        </div>
        <div className="form__row">
          {num(willpower, setWillpower, 'Voluntad')}
          {kind === 'Character' && num(strength, setStrength, 'Fuerza')}
          {num(lore, setLore, 'Lore')}
        </div>
        <div className="row">
          <button type="button" className="btn" onClick={onBack}>Volver</button>
          <button type="submit" className="btn btn--primary">Poner en juego</button>
        </div>
      </form>
    </Modal>
  )
}
