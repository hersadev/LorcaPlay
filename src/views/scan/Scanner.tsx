import { useCallback, useEffect, useRef, useState } from 'react'
import { CardImage } from '../../components/CardImage'
import { Modal } from '../../components/Modal'
import { BUZZ, buzz } from '../../lib/haptics'
import { cardTitle } from '../../lib/lorcana'
import { getOcr, parseCollectorLine, releaseOcr } from '../../lib/ocr'
import { langLabel } from '../../lib/owned'
import type { Card } from '../../lib/types'
import { useStored } from '../../lib/useStored'
import { useCatalog } from '../../state/catalog'
import { useCollection } from '../../state/collection'
import { useSettings } from '../../state/settings'

/** Zona del vídeo (en proporción) donde debe quedar la línea de colección */
const GUIDE = { x: 0.06, y: 0.42, w: 0.88, h: 0.16 }
const EVERY_MS = 900

interface Hit {
  card: Card
  lang: string
}

type CamState = 'starting' | 'on' | 'denied' | 'unsupported'

export function Scanner({ onClose, defaultSet }: { onClose: () => void; defaultSet?: string }) {
  const { bySet, sets } = useCatalog()
  const { change, get } = useCollection()
  const { settings } = useSettings()
  const video = useRef<HTMLVideoElement>(null)
  const [cam, setCam] = useState<CamState>(() => ('mediaDevices' in navigator ? 'starting' : 'unsupported'))
  const [ocr, setOcr] = useState<'loading' | 'ready' | 'error'>('loading')
  const [hit, setHit] = useState<Hit | null>(null)
  const [reading, setReading] = useState('')
  const [auto, setAuto] = useStored('lorcaplay.scan.auto', false)
  const [added, setAdded] = useState<{ key: number; card: Card; foil: boolean; lang: string }[]>([])
  const [manualSet, setManualSet] = useState(defaultSet ?? '1')
  const [manualNum, setManualNum] = useState('')
  const last = useRef({ key: '', seen: 0, misses: 0 })

  const find = useCallback(
    (set: string, num: string) => bySet.get(set)?.find((c) => c.num === num) ?? null,
    [bySet],
  )

  const add = useCallback(
    (h: Hit, foil: boolean) => {
      change(h.card.id, foil ? 'f' : 'n', 1, h.lang)
      buzz(BUZZ.hit)
      setAdded((prev) => [{ key: Date.now(), card: h.card, foil, lang: h.lang }, ...prev].slice(0, 30))
    },
    [change],
  )

  // Cámara trasera
  useEffect(() => {
    if (!('mediaDevices' in navigator)) return
    let stream: MediaStream | null = null
    let stopped = false
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop())
        stream = s
        if (video.current) {
          video.current.srcObject = s
          void video.current.play()
        }
        setCam('on')
      })
      .catch(() => setCam('denied'))
    return () => {
      stopped = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  // Motor de reconocimiento
  useEffect(() => {
    if (cam !== 'on') return
    getOcr().then(
      () => setOcr('ready'),
      () => setOcr('error'),
    )
  }, [cam])

  useEffect(() => () => void releaseOcr(), [])

  // Bucle de lectura
  useEffect(() => {
    if (cam !== 'on' || ocr !== 'ready') return
    let busy = false
    const canvas = document.createElement('canvas')
    const tick = async () => {
      const v = video.current
      if (busy || !v || !v.videoWidth) return
      busy = true
      try {
        const crop = cropGuide(v, canvas)
        if (!crop) return
        const worker = await getOcr()
        const { data } = await worker.recognize(canvas)
        setReading(data.text.trim().replace(/\s+/g, ' ').slice(0, 40))
        const info = parseCollectorLine(data.text)
        const card = info && find(info.set, info.num)
        const l = last.current
        if (!info || !card) {
          // Dos lecturas fallidas seguidas = la carta ha salido del encuadre
          if (++l.misses >= 2) l.seen = 0
          return
        }
        l.misses = 0
        // Se exige la misma lectura dos veces seguidas para evitar falsos positivos
        l.seen = l.key === card.id ? l.seen + 1 : 1
        l.key = card.id
        if (l.seen < 2) return
        const h = { card, lang: info.lang ?? settings.lang }
        setHit(h)
        if (auto && l.seen === 2) add(h, false)
      } catch {
        /* lectura fallida: se reintenta en el siguiente ciclo */
      } finally {
        busy = false
      }
    }
    const t = setInterval(() => void tick(), EVERY_MS)
    return () => clearInterval(t)
  }, [cam, ocr, find, auto, add, settings.lang])

  const manual = () => {
    const card = find(manualSet, String(Number(manualNum)))
    setHit(card ? { card, lang: settings.lang } : null)
    if (!card) setReading(`No hay carta ${manualNum} en la expansión ${manualSet}`)
  }

  return (
    <Modal title="Escanear cartas" onClose={onClose} className="modal--tall">
      <div className="scanner">
        <div className="scanner__view">
          <video ref={video} playsInline muted />
          {cam === 'on' && (
            <div
              className="scanner__guide"
              style={{ left: `${GUIDE.x * 100}%`, top: `${GUIDE.y * 100}%`, width: `${GUIDE.w * 100}%`, height: `${GUIDE.h * 100}%` }}
            >
              <span>Encaja aquí la línea «12/204 • EN • 1»</span>
            </div>
          )}
          {cam !== 'on' && (
            <p className="scanner__msg">
              {cam === 'starting' && 'Abriendo la cámara…'}
              {cam === 'denied' && 'No hay permiso para usar la cámara. Puedes añadir cartas por número abajo.'}
              {cam === 'unsupported' && 'Este navegador no permite usar la cámara. Añade las cartas por número abajo.'}
            </p>
          )}
          {cam === 'on' && ocr !== 'ready' && (
            <p className="scanner__status">
              {ocr === 'loading' ? 'Preparando el reconocimiento de texto…' : 'No se pudo cargar el reconocimiento (¿sin conexión la primera vez?).'}
            </p>
          )}
          {cam === 'on' && ocr === 'ready' && reading && <p className="scanner__status">Leído: {reading}</p>}
        </div>

        <label className="check">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
          Añadir automáticamente cada carta detectada (normal)
        </label>

        {hit && (
          <div className="scanner__hit">
            <CardImage src={hit.card.img} name={cardTitle(hit.card)} ink={hit.card.ink} className="scanner__img" />
            <div>
              <strong>{hit.card.name}</strong>
              {hit.card.version && <small className="muted">{hit.card.version}</small>}
              <small className="muted">
                {hit.card.set} · #{hit.card.num} · {langLabel(hit.lang)} · tienes {get(hit.card.id).n + get(hit.card.id).f}
              </small>
              <div className="row">
                <button className="btn btn--small btn--primary" onClick={() => add(hit, false)}>+ Normal</button>
                <button className="btn btn--small" onClick={() => add(hit, true)}>+ Foil ✦</button>
              </div>
            </div>
          </div>
        )}

        <form
          className="scanner__manual"
          onSubmit={(e) => {
            e.preventDefault()
            manual()
          }}
        >
          <select className="input" value={manualSet} onChange={(e) => setManualSet(e.target.value)} aria-label="Expansión">
            {[...sets].reverse().filter((s) => bySet.get(s.code)?.length).map((s) => (
              <option key={s.code} value={s.code}>{s.code} · {s.name}</option>
            ))}
          </select>
          <input className="input" inputMode="numeric" placeholder="Nº" value={manualNum} onChange={(e) => setManualNum(e.target.value)} aria-label="Número de colección" />
          <button className="btn" type="submit">Buscar</button>
        </form>

        {added.length > 0 && (
          <div>
            <h3 className="form__title">Añadidas ahora ({added.length})</h3>
            <ul className="scanner__added">
              {added.map((a) => (
                <li key={a.key}>
                  {a.foil ? '✦ ' : ''}{cardTitle(a.card)} <small className="muted">· {a.card.set}#{a.card.num} · {a.lang}</small>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  )
}

/** Copia al lienzo la zona guía del vídeo (teniendo en cuenta object-fit: cover) en escala de grises */
function cropGuide(v: HTMLVideoElement, canvas: HTMLCanvasElement) {
  const rect = v.getBoundingClientRect()
  const scale = Math.max(rect.width / v.videoWidth, rect.height / v.videoHeight)
  const offX = (v.videoWidth * scale - rect.width) / 2
  const offY = (v.videoHeight * scale - rect.height) / 2
  const sx = (GUIDE.x * rect.width + offX) / scale
  const sy = (GUIDE.y * rect.height + offY) / scale
  const sw = (GUIDE.w * rect.width) / scale
  const sh = (GUIDE.h * rect.height) / scale
  if (sw < 10 || sh < 5) return false
  const target = Math.min(1400, Math.max(800, sw * 2))
  canvas.width = Math.round(target)
  canvas.height = Math.round((sh / sw) * target)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return false
  ctx.filter = 'grayscale(1) contrast(1.6)'
  ctx.drawImage(v, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
  return true
}
