import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useToast } from './Toast'

const CHECK_EVERY = 60 * 60 * 1000

/** Avisa cuando hay una versión nueva de la app y deja actualizar al momento */
export function UpdatePrompt() {
  const notify = useToast()
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return
      setInterval(() => {
        if (navigator.onLine) void reg.update()
      }, CHECK_EVERY)
    },
  })

  useEffect(() => {
    if (!offlineReady) return
    notify({ text: 'LorcaPlay ya funciona sin conexión' })
    setOfflineReady(false)
  }, [offlineReady, notify, setOfflineReady])

  if (!needRefresh) return null
  return (
    <div className="update-bar" role="alert">
      <span>Hay una versión nueva de LorcaPlay.</span>
      <button className="btn btn--small btn--primary" onClick={() => void updateServiceWorker(true)}>
        Actualizar
      </button>
      <button className="btn btn--small" onClick={() => setNeedRefresh(false)}>
        Luego
      </button>
    </div>
  )
}
