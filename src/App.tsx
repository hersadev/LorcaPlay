import { useEffect, useState } from 'react'
import { CatalogStatus } from './components/CatalogStatus'
import { BoardIcon, CollectionIcon, GearIcon, LoreIcon } from './components/icons'
import { SettingsModal } from './components/SettingsModal'
import { UpdatePrompt } from './components/UpdatePrompt'
import { WinnerOverlay } from './components/WinnerOverlay'
import { setHaptics } from './lib/haptics'
import { go, useHash } from './lib/useHash'
import { useWakeLock } from './lib/useWakeLock'
import { useSettings } from './state/settings'
import { BoardView } from './views/board/BoardView'
import { CollectionView } from './views/collection/CollectionView'
import { ListsView } from './views/lists/ListsView'
import { SharedView } from './views/lists/SharedView'
import { LoreView } from './views/LoreView'

const TABS = [
  { id: 'coleccion', label: 'Colección', Icon: CollectionIcon },
  { id: 'lore', label: 'Lore', Icon: LoreIcon },
  { id: 'tablero', label: 'Tablero', Icon: BoardIcon },
] as const

/** Rutas que cuelgan de la pestaña Colección */
const COLLECTION_ROUTES = new Set(['coleccion', 'listas', 'compartir'])

export default function App() {
  const [route = 'coleccion', sub] = useHash()
  const { settings } = useSettings()
  const [showSettings, setShowSettings] = useState(false)
  const tab = COLLECTION_ROUTES.has(route) ? 'coleccion' : TABS.some((t) => t.id === route) ? route : 'coleccion'
  const playing = tab === 'lore' || tab === 'tablero'

  useWakeLock(playing && settings.wakeLock)
  useEffect(() => setHaptics(settings.vibrate), [settings.vibrate])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route, sub])

  return (
    <div className={`app app--${tab}`}>
      {tab !== 'lore' && (
        <header className="topbar">
          <span className="brand">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={26} height={26} />
            LorcaPlay
          </span>
          <button className="icon-btn icon-btn--ghost" onClick={() => setShowSettings(true)} aria-label="Ajustes">
            <GearIcon />
          </button>
        </header>
      )}
      <UpdatePrompt />
      <CatalogStatus />
      <main>
        {route === 'listas' && <ListsView />}
        {route === 'compartir' && sub && <SharedView data={sub} />}
        {tab === 'coleccion' && !['listas', 'compartir'].includes(route) && <CollectionView setCode={sub} />}
        {tab === 'lore' && <LoreView />}
        {tab === 'tablero' && <BoardView />}
      </main>
      <nav className="tabbar">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined}>
            <Icon />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <WinnerOverlay />
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  )
}
