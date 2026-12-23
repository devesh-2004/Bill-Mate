import { useEffect } from 'react'
import { toast } from 'sonner'

const MESSAGES = {
  login: { title: 'Signed in', body: 'Welcome back to BillMate.' },
  welcome: { title: 'Welcome to BillMate', body: 'Your workspace is ready.' },
}

export function FlashToasts() {
  useEffect(() => {
    const key = sessionStorage.getItem('bm_flash')
    if (!key) return
    sessionStorage.removeItem('bm_flash')
    const flash = MESSAGES[key]
    if (!flash) return

    toast.custom(
      () => (
        <div className="flex w-[340px] max-w-[88vw] items-start gap-3 rounded-2xl border border-border/50 bg-popover/95 px-4 py-3 shadow-lg backdrop-blur">
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{flash.title}</p>
            <p className="line-clamp-2 text-xs text-muted-foreground">{flash.body}</p>
          </div>
        </div>
      ),
      { duration: 4000 }
    )
  }, [])

  return null
}
