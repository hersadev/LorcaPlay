import { useCatalog } from '../state/catalog'

/** Barra fina que indica la descarga del catálogo o un error */
export function CatalogStatus() {
  const { loading, progress, error, cards, refresh } = useCatalog()
  if (loading) {
    return (
      <div className="catalog-status" role="status">
        <span>{cards.length ? 'Actualizando catálogo…' : 'Descargando catálogo de cartas…'} {Math.round(progress * 100)}%</span>
        <div className="bar"><div style={{ width: `${progress * 100}%` }} /></div>
      </div>
    )
  }
  if (error) {
    return (
      <div className="catalog-status catalog-status--error" role="alert">
        <span>{error}</span>
        <button className="link-btn" onClick={refresh}>Reintentar</button>
      </div>
    )
  }
  return null
}
