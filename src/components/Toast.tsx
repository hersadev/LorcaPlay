import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

interface ToastData {
  id: number
  text: string
  action?: { label: string; run: () => void }
  ms?: number
}

const Ctx = createContext<((t: Omit<ToastData, 'id'>) => void) | null>(null)

let seq = 0

/** Mensajes breves en la parte inferior, con una acción opcional (p. ej. Deshacer) */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastData | null>(null)
  const notify = useCallback((t: Omit<ToastData, 'id'>) => setToast({ ...t, id: ++seq }), [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), toast.ms ?? (toast.action ? 4500 : 2500))
    return () => clearTimeout(t)
  }, [toast])

  const value = useMemo(() => notify, [notify])
  return (
    <Ctx.Provider value={value}>
      {children}
      {toast && (
        <div className="toast" role="status" key={toast.id}>
          <span>{toast.text}</span>
          {toast.action && (
            <button
              className="link-btn"
              onClick={() => {
                toast.action?.run()
                setToast(null)
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </Ctx.Provider>
  )
}

export function useToast() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useToast fuera de ToastProvider')
  return ctx
}
