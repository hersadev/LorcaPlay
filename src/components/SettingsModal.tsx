import { CONDITIONS, LANGS } from '../lib/owned'
import { useCatalog } from '../state/catalog'
import { useSettings } from '../state/settings'
import { Modal } from './Modal'

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { settings, update } = useSettings()
  const { refresh, loading, updatedAt } = useCatalog()
  const vibrationSupported = 'vibrate' in navigator
  const wakeSupported = 'wakeLock' in navigator

  return (
    <Modal title="Ajustes" onClose={onClose}>
      <div className="form">
        <h3 className="form__title">Partida</h3>
        <label className="check">
          <input type="checkbox" checked={settings.vibrate} onChange={(e) => update({ vibrate: e.target.checked })} />
          Vibrar al tocar contadores y al desterrar
          {!vibrationSupported && <small className="muted"> (no disponible en este dispositivo)</small>}
        </label>
        <label className="check">
          <input type="checkbox" checked={settings.wakeLock} onChange={(e) => update({ wakeLock: e.target.checked })} />
          Mantener la pantalla encendida en Lore y Tablero
          {!wakeSupported && <small className="muted"> (no disponible en este navegador)</small>}
        </label>

        <h3 className="form__title">Colección</h3>
        <div className="form__row">
          <label>
            Idioma de las copias nuevas
            <select className="input" value={settings.lang} onChange={(e) => update({ lang: e.target.value })}>
              {LANGS.map((l) => (
                <option key={l.id} value={l.id}>{l.label}</option>
              ))}
            </select>
          </label>
          <label>
            Estado de las copias nuevas
            <select className="input" value={settings.cond} onChange={(e) => update({ cond: e.target.value })}>
              {CONDITIONS.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Copias que conservas de cada carta
          <div className="segmented">
            {[1, 2, 3, 4].map((n) => (
              <button key={n} type="button" className={settings.keep === n ? 'on' : ''} onClick={() => update({ keep: n })}>
                {n}
              </button>
            ))}
          </div>
          <small className="muted">Las que pasen de este número aparecen en tu lista de cambios.</small>
        </label>
        <label>
          Tu nombre en las listas compartidas
          <input className="input" value={settings.name} maxLength={30} placeholder="Opcional" onChange={(e) => update({ name: e.target.value })} />
        </label>

        <h3 className="form__title">Datos</h3>
        <p className="muted small">
          Catálogo de Lorcast{updatedAt ? `, actualizado el ${new Date(updatedAt).toLocaleDateString('es-ES')}` : ''}.{' '}
          <button className="link-btn" onClick={refresh} disabled={loading}>Actualizar ahora</button>
        </p>
        <p className="muted small">LorcaPlay {__APP_VERSION__}</p>
      </div>
    </Modal>
  )
}
