import { createContext, useContext, useState, useCallback, useRef } from 'react'

interface ToastMsg { id: number; title: string; msg: string; icon: string }

interface ToastCtx { fire: (title: string, msg: string, icon?: string) => void }
const Ctx = createContext<ToastCtx>({ fire: () => {} })

export function useToast() { return useContext(Ctx) }

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMsg[]>([])
  const [hiding, setHiding] = useState<Set<number>>(new Set())
  const counter = useRef(0)

  const dismiss = useCallback((id: number) => {
    setHiding(h => new Set([...h, id]))
    setTimeout(() => {
      setToasts(t => t.filter(x => x.id !== id))
      setHiding(h => { const s = new Set(h); s.delete(id); return s })
    }, 280)
  }, [])

  const fire = useCallback((title: string, msg: string, icon = '✅') => {
    const id = ++counter.current
    setToasts(t => [...t, { id, title, msg, icon }])
    setTimeout(() => dismiss(id), 4000)
  }, [dismiss])

  return (
    <Ctx.Provider value={{ fire }}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast${hiding.has(t.id) ? ' hiding' : ''}`} onClick={() => dismiss(t.id)}>
            <div className="toast-icon">{t.icon}</div>
            <div>
              <div className="toast-title">{t.title}</div>
              <div className="toast-msg">{t.msg}</div>
            </div>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}
