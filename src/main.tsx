import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { CatalogProvider } from './state/catalog'
import { CollectionProvider } from './state/collection'
import { GameProvider } from './state/game'

// Pide al navegador que no borre los datos guardados (colección y partida)
void navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CatalogProvider>
      <CollectionProvider>
        <GameProvider>
          <App />
        </GameProvider>
      </CollectionProvider>
    </CatalogProvider>
  </StrictMode>,
)
