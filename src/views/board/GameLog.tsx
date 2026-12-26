import type { LogEntry } from '../../state/game'

export function GameLog({ log }: { log: LogEntry[] }) {
  if (!log.length) return null
  return (
    <details className="discard game-log">
      <summary>Registro de la partida ({log.length})</summary>
      <ol>
        {log.map((e) => (
          <li key={e.id}>
            <time className="muted">{new Date(e.t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</time>
            {e.text}
          </li>
        ))}
      </ol>
    </details>
  )
}
