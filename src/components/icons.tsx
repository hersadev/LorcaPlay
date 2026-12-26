import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>
const base = { width: '1em', height: '1em', viewBox: '0 0 24 24', 'aria-hidden': true } as const

export const LoreIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 2 20 12 12 22 4 12Z" fill="currentColor" />
    <path d="M12 7 16 12 12 17 8 12Z" fill="rgba(0,0,0,.35)" />
  </svg>
)

export const ShieldIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 2 20 5v6c0 5.2-3.4 9.4-8 11-4.6-1.6-8-5.8-8-11V5Z" fill="currentColor" />
  </svg>
)

export const SwordIcon = (p: P) => (
  <svg {...base} {...p}>
    <path
      d="M19.5 2H22v2.5L11.8 14.7l1.4 1.4-1.4 1.4-1.8-1.8-3.3 3.3.9.9-1.4 1.4L2.6 17.7 4 16.3l.9.9 3.3-3.3-1.8-1.8 1.4-1.4 1.4 1.4Z"
      fill="currentColor"
    />
  </svg>
)

export const CollectionIcon = (p: P) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" {...p}>
    <rect x="3" y="5" width="12" height="16" rx="2" />
    <path d="M8 3h11a2 2 0 0 1 2 2v14" />
  </svg>
)

export const BoardIcon = (p: P) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" {...p}>
    <rect x="2.5" y="4" width="8" height="11" rx="1.5" />
    <rect x="13.5" y="4" width="8" height="11" rx="1.5" transform="rotate(8 17.5 9.5)" />
    <path d="M2 20h20" strokeLinecap="round" />
  </svg>
)

export const BackIcon = (p: P) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M15 5 8 12l7 7" />
  </svg>
)

export const CloseIcon = (p: P) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)

export const CameraIcon = (p: P) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" {...p}>
    <path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
)

export const UndoIcon = (p: P) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
  </svg>
)

export const InkwellIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 2c3 4.5 6 7.8 6 11.5a6 6 0 0 1-12 0C6 9.8 9 6.5 12 2Z" fill="currentColor" />
  </svg>
)

export const GearIcon = (p: P) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
  </svg>
)
