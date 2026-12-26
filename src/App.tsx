import { useEffect } from 'react'
import { CatalogStatus } from './components/CatalogStatus'
import { BoardIcon, CollectionIcon, LoreIcon } from './components/icons'
import { WinnerOverlay } from './components/WinnerOverlay'
import { go, useHash } from './lib/useHash'
import { BoardView } from './views/board/BoardView'
import { CollectionView } from './views/collection/CollectionView'
import { LoreView } from './views/LoreView'

const TABS = [
  { id: 'coleccion', label: 'Colección', Icon: CollectionIcon },
  { id: 'lore', label: 'Lore', Icon: LoreIcon },
  { id: 'tablero', label: 'Tablero', Icon: BoardIcon },
] as const

export default function App() {
  const [tab = 'coleccion', sub] = useHash()
  const current = TABS.some((t) => t.id === tab) ? tab : 'coleccion'

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [current, sub])

  return (
    <div className={`app app--${current}`}>
      {current !== 'lore' && (
        <header className="topbar">
          <span className="brand">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={26} height={26} />
            LorcaPlay
          </span>
        </header>
      )}
      <CatalogStatus />
      <main>
        {current === 'coleccion' && <CollectionView setCode={sub} />}
        {current === 'lore' && <LoreView />}
        {current === 'tablero' && <BoardView />}
      </main>
      <nav className="tabbar">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} className={current === id ? 'on' : ''} onClick={() => go(id)} aria-current={current === id ? 'page' : undefined}>
            <Icon />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <WinnerOverlay />
    </div>
  )
}
