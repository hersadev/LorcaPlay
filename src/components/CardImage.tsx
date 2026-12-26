import { useState } from 'react'
import { inkColor, smallImg } from '../lib/lorcana'

interface Props {
  src: string | null
  name: string
  ink?: string | null
  size?: 'small' | 'normal'
  className?: string
}

/** Imagen de carta con un sustituto si no hay imagen o no carga (p. ej. sin conexión) */
export function CardImage({ src, name, ink, size = 'small', className = '' }: Props) {
  const [failed, setFailed] = useState(false)
  const url = size === 'small' ? smallImg(src) : src
  if (!url || failed) {
    return (
      <div className={`card-img card-img--fallback ${className}`} style={{ '--ink': inkColor(ink) } as React.CSSProperties}>
        <span>{name}</span>
      </div>
    )
  }
  return (
    <img
      className={`card-img ${className}`}
      src={url}
      alt={name}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}
