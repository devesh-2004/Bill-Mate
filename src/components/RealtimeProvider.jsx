import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { resolveApiUrl } from '@/lib/api'

const toastedIds = new Set()

function showToast(n, onOpen) {
  if (toastedIds.has(n.id)) return
  toastedIds.add(n.id)
  toast.custom(
    (id) => (
      <div
        onClick={() => {
          onOpen(n.link)
          toast.dismiss(id)
        }}
        className="flex w-[340px] max-w-[88vw] cursor-pointer items-start gap-3 rounded-2xl border border-border/50 bg-popover/95 px-4 py-3 shadow-lg backdrop-blur"
      >
        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{n.title}</p>
          {n.body && <p className="line-clamp-2 text-xs text-muted-foreground">{n.body}</p>}
        </div>
      </div>
    ),
    { duration: 5000 }
  )
}

export function RealtimeProvider({ workspaceSlug, onInvoiceChange, onNotification }) {
  const navigate = useNavigate()

  useEffect(() => {
    if (!workspaceSlug) return

    const source = new EventSource(resolveApiUrl(`/api/workspaces/${workspaceSlug}/events`), {
      withCredentials: true,
    })

    source.addEventListener('invoice', () => {
      if (onInvoiceChange) onInvoiceChange()
    })

    source.addEventListener('notification', (event) => {
      try {
        const n = JSON.parse(event.data)
        if (onNotification) onNotification(n)
        showToast(n, (link) => {
          if (link) navigate(link)
        })
      } catch {
        // Ignore malformed SSE data
      }
    })

    return () => {
      source.close()
    }
  }, [workspaceSlug, onInvoiceChange, onNotification, navigate])

  return null
}
