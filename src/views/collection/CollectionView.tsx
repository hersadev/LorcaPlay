import { useMemo, useRef, useState } from 'react'
import { CardImage } from '../../components/CardImage'
import { BackIcon, CameraIcon } from '../../components/icons'
import { cardTitle } from '../../lib/lorcana'
import { money, valueOf } from '../../lib/owned'
import { go } from '../../lib/useHash'
import type { Card, Counts } from '../../lib/types'
import { useCatalog } from '../../state/catalog'
import { parseBackup, useCollection } from '../../state/collection'
import { Scanner } from '../scan/Scanner'
import { CardDetail } from './CardDetail'
import { CardGrid } from './CardGrid'
import { applyFilters, EMPTY_FILTERS, Filters, isFiltering } from './Filters'
import type { FilterState } from './Filters'

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

function progress(cards: Card[], owned: Counts) {
  let have = 0
  let copies = 0
  let value = 0
  for (const c of cards) {
    const o = owned[c.id]
    if (o) {
      have++
      copies += o.n + o.f
      value += valueOf(c, o)
    }
  }
  return { have, total: cards.length, copies, value }
}

function Progress({ have, total }: { have: number; total: number }) {
  return (
    <div className="progress">
      <div className="bar"><div style={{ width: `${pct(have, total)}%` }} /></div>
      <span>{have}/{total} · {pct(have, total)}%</span>
    </div>
  )
}

export function CollectionView({ setCode }: { setCode?: string }) {
  return setCode ? <SetDetail code={setCode} /> : <Overview />
}

function Overview() {
  const { sets, cards, bySet, loading } = useCatalog()
  const { owned, wish } = useCollection()
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const [scan, setScan] = useState(false)
  const searching = isFiltering(filters)
  const results = useMemo(
    () => (searching ? applyFilters(cards, filters, owned, wish) : []),
    [searching, cards, filters, owned, wish],
  )
  const all = useMemo(() => progress(cards, owned), [cards, owned])
  // Expansiones más recientes primero; las que aún no tienen cartas se ocultan
  const list = useMemo(
    () => [...sets].reverse().filter((s) => bySet.get(s.code)?.length),
    [sets, bySet],
  )

  return (
    <section className="view">
      <div className="summary">
        <div>
          <p className="summary__big">{all.have}</p>
          <p className="muted">cartas distintas de {all.total}</p>
        </div>
        <div>
          <p className="summary__big">{all.copies}</p>
          <p className="muted">copias en total</p>
        </div>
        <Progress have={all.have} total={all.total} />
        <p className="summary__value">
          Valor estimado <strong>{money(all.value)}</strong>
        </p>
      </div>

      <div className="quick-actions">
        <button className="btn btn--primary" onClick={() => setScan(true)}>
          <CameraIcon /> Escanear cartas
        </button>
        <button className="btn" onClick={() => go('listas')}>
          ♥ Deseos y cambios{wish.size ? ` · ${wish.size}` : ''}
        </button>
      </div>

      <Filters value={filters} onChange={setFilters} placeholder="Buscar en todas las expansiones" />

      {searching ? (
        <CardGrid cards={results} showSet />
      ) : (
        <>
          <TopCards />
          <h2 className="section-title">Expansiones</h2>
          {!list.length && loading && <p className="empty">Cargando expansiones…</p>}
          <ul className="sets">
            {list.map((s) => {
              const p = progress(bySet.get(s.code) ?? [], owned)
              return (
                <li key={s.id}>
                  <button className="set-row" onClick={() => go(`coleccion/${s.code}`)}>
                    <span className="set-row__code">{s.code}</span>
                    <span className="set-row__body">
                      <strong>{s.name}</strong>
                      <small className="muted">{p.value ? money(p.value) : new Date(s.released).getFullYear()}</small>
                      <Progress have={p.have} total={p.total} />
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <Backup />
      <p className="muted small center">Datos y precios de cartas: Lorcast / TCGplayer.</p>
      {scan && <Scanner onClose={() => setScan(false)} />}
    </section>
  )
}

/** Las cartas más valiosas que tienes */
function TopCards() {
  const { owned } = useCollection()
  const { byId } = useCatalog()
  const [open, setOpen] = useState<Card | null>(null)
  const top = useMemo(
    () =>
      Object.entries(owned)
        .map(([id, o]) => ({ card: byId.get(id), o }))
        .filter((x): x is { card: Card; o: (typeof x)['o'] } => !!x.card)
        .map((x) => ({ ...x, value: valueOf(x.card, x.o) }))
        .filter((x) => x.value > 0)
        .sort((a, b) => b.value - a.value)
        .slice(0, 10),
    [owned, byId],
  )
  if (!top.length) return null
  return (
    <div>
      <h2 className="section-title">Tus cartas más valiosas</h2>
      <ul className="top-cards">
        {top.map(({ card, o, value }) => (
          <li key={card.id}>
            <button onClick={() => setOpen(card)}>
              <CardImage src={card.img} name={cardTitle(card)} ink={card.ink} />
              <strong>{money(value)}</strong>
              <small>{card.name}{o.n + o.f > 1 ? ` ×${o.n + o.f}` : ''}</small>
            </button>
          </li>
        ))}
      </ul>
      {open && <CardDetail card={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function SetDetail({ code }: { code: string }) {
  const { sets, bySet } = useCatalog()
  const { owned, wish } = useCollection()
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const [scan, setScan] = useState(false)
  const set = sets.find((s) => s.code === code)
  const cards = useMemo(() => bySet.get(code) ?? [], [bySet, code])
  const shown = useMemo(() => applyFilters(cards, filters, owned, wish), [cards, filters, owned, wish])
  const p = progress(cards, owned)

  return (
    <section className="view">
      <div className="view__head">
        <button className="icon-btn" onClick={() => go('coleccion')} aria-label="Volver">
          <BackIcon />
        </button>
        <div>
          <h1>{set?.name ?? code}</h1>
          <Progress have={p.have} total={p.total} />
          {p.value > 0 && <p className="muted small">Valor estimado {money(p.value)}</p>}
        </div>
        <button className="icon-btn" onClick={() => setScan(true)} aria-label="Escanear cartas">
          <CameraIcon />
        </button>
      </div>
      <Filters value={filters} onChange={setFilters} />
      <CardGrid key={code} cards={shown} />
      {scan && <Scanner onClose={() => setScan(false)} defaultSet={code} />}
    </section>
  )
}

function Backup() {
  const { lots, wish, replace, replaceWish } = useCollection()
  const input = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<string | null>(null)

  const exportJson = () => {
    const data = {
      app: 'LorcaPlay',
      version: 2,
      exportedAt: new Date().toISOString(),
      collection: lots,
      wishlist: [...wish],
    }
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `lorcaplay-coleccion-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importJson = async (file: File) => {
    try {
      const { collection, wishlist } = parseBackup(await file.text())
      const n = Object.keys(collection).length
      if (confirm(`Se reemplazará tu colección actual por la copia (${n} cartas distintas). ¿Continuar?`)) {
        replace(collection)
        if (wishlist) replaceWish(wishlist)
        setMsg(`Colección importada: ${n} cartas distintas.`)
      }
    } catch {
      setMsg('El archivo no es una copia válida de LorcaPlay.')
    }
  }

  return (
    <div className="backup">
      <h2 className="section-title">Copia de seguridad</h2>
      <p className="muted small">Tu colección se guarda en este dispositivo. Exporta una copia para no perderla o pasarla a otro.</p>
      <div className="row">
        <button className="btn" onClick={exportJson}>Exportar</button>
        <button className="btn" onClick={() => input.current?.click()}>Importar</button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void importJson(f)
            e.target.value = ''
          }}
        />
      </div>
      {msg && <p className="small">{msg}</p>}
    </div>
  )
}
