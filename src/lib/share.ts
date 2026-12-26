import type { Card } from './types'

/** Lista compartible: cartas por expansión y número, para que el enlace sea corto */
export interface SharedList {
  name: string
  want: { set: string; num: string }[]
  offer: { set: string; num: string; qty: number }[]
}

const ref = (c: Pick<Card, 'set' | 'num'>) => `${c.set}-${c.num}`

function toBase64Url(text: string) {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(data: string) {
  const bin = atob(data.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

export function encodeList(l: SharedList) {
  return toBase64Url(
    JSON.stringify({
      v: 1,
      n: l.name,
      w: l.want.map(ref).join(','),
      o: l.offer.map((c) => (c.qty > 1 ? `${ref(c)}x${c.qty}` : ref(c))).join(','),
    }),
  )
}

const parseRef = (s: string) => {
  const m = s.match(/^(.+)-([^-x]+)(?:x(\d+))?$/)
  return m ? { set: m[1], num: m[2], qty: Number(m[3] ?? 1) } : null
}

export function decodeList(data: string): SharedList | null {
  try {
    const raw = JSON.parse(fromBase64Url(data)) as { n?: string; w?: string; o?: string }
    const list = (s?: string) => (s ? s.split(',').map(parseRef).filter((x) => x != null) : [])
    return {
      name: typeof raw.n === 'string' ? raw.n.slice(0, 30) : '',
      want: list(raw.w).map(({ set, num }) => ({ set, num })),
      offer: list(raw.o),
    }
  } catch {
    return null
  }
}

export const shareUrl = (l: SharedList) =>
  `${location.origin}${import.meta.env.BASE_URL}#/compartir/${encodeList(l)}`

/** Comparte con el menú del sistema o, si no hay, copia al portapapeles */
export async function shareOrCopy(title: string, text: string, url?: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url })
      return 'shared'
    }
    await navigator.clipboard.writeText(url ? `${text}\n${url}` : text)
    return 'copied'
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'shared'
    try {
      await navigator.clipboard.writeText(url ? `${text}\n${url}` : text)
      return 'copied'
    } catch {
      return 'failed'
    }
  }
}
