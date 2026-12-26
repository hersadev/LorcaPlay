import { useEffect, useState } from 'react'

const read = () => decodeURIComponent(location.hash.replace(/^#\/?/, ''))

/** Navegación mínima por hash: "coleccion/1" → ['coleccion', '1'] */
export function useHash() {
  const [hash, setHash] = useState(read)
  useEffect(() => {
    const on = () => setHash(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash.split('/').filter(Boolean)
}

export const go = (path: string) => {
  location.hash = '/' + path
}
