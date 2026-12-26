import { useMemo, useRef, useState } from 'react'
import { BackIcon } from '../../components/icons'
import { byNumber } from '../../lib/lorcana'
import { go } from '../../lib/useHash'
import type { Card, Collection } from '../../lib/types'
import { useCatalog } from '../../state/catalog'
import { parseBackup, useCollection } from '../../state/collection'
import { CardGrid } from './CardGrid'
import { applyFilters, EMPTY_FILTERS, Filters } from './Filters'
import type { FilterState } from './Filters'

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

function progress(cards: Card[], owned: Collection) {
  let have = 0
  let copies = 0
  for (const c of cards) {
    const o = owned[c.id]
    if (o) {
      have++
      copies += o.n + o.f
    }
  }
  return { have, total: cards.length, copies }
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
  const { sets, cards, bySet, loading, updatedAt, refresh } = useCatalog()
  const { owned } = useCollection()
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const searching = filters.q.trim() !== '' || filters.own !== 'all' || filters.ink !== null
  const results = useMemo(
    () => (searching ? applyFilters(cards, filters, owned) : []),
    [searching, cards, filters, owned],
  )
  const all = useMemo(() => progress(cards, owned), [cards, owned])
  // Sets más recientes primero; los que aún no tienen cartas se ocultan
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
      </div>

      <Filters value={filters} onChange={setFilters} placeholder="Buscar en todas las expansiones" />

      {searching ? (
        <CardGrid cards={results} showSet />
      ) : (
        <>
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
                      <small className="muted">{new Date(s.released).getFullYear()}</small>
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
      <p className="muted small center">
        Datos de cartas: Lorcast.{' '}
        {updatedAt && `Actualizado el ${new Date(updatedAt).toLocaleDateString('es-ES')}. `}
        <button className="link-btn" onClick={refresh} disabled={loading}>
          Actualizar catálogo
        </button>
      </p>
    </section>
  )
}

function SetDetail({ code }: { code: string }) {
  const { sets, bySet } = useCatalog()
  const { owned } = useCollection()
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const set = sets.find((s) => s.code === code)
  const cards = useMemo(() => [...(bySet.get(code) ?? [])].sort(byNumber), [bySet, code])
  const shown = useMemo(() => applyFilters(cards, filters, owned), [cards, filters, owned])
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
        </div>
      </div>
      <Filters value={filters} onChange={setFilters} />
      <CardGrid key={code} cards={shown} />
    </section>
  )
}

function Backup() {
  const { owned, replace } = useCollection()
  const input = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<string | null>(null)

  const exportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ app: 'LorcaPlay', version: 1, exportedAt: new Date().toISOString(), collection: owned }, null, 1)],
      { type: 'application/json' },
    )
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `lorcaplay-coleccion-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importJson = async (file: File) => {
    try {
      const data = parseBackup(await file.text())
      const n = Object.keys(data).length
      if (confirm(`Se reemplazará tu colección actual por la copia (${n} cartas distintas). ¿Continuar?`)) {
        replace(data)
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
