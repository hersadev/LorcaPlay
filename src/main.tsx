import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { ToastProvider } from './components/Toast'
import './index.css'
import { CatalogProvider } from './state/catalog'
import { CollectionProvider } from './state/collection'
import { GameProvider } from './state/game'
import { SettingsProvider } from './state/settings'

// Pide al navegador que no borre los datos guardados (colección y partida)
void navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <CatalogProvider>
        <CollectionProvider>
          <GameProvider>
            <ToastProvider>
              <App />
            </ToastProvider>
          </GameProvider>
        </CollectionProvider>
      </CatalogProvider>
    </SettingsProvider>
  </StrictMode>,
)
