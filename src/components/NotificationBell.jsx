import { Link } from 'react-router-dom'
import { Bell, Check } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ScrollArea } from '@/components/ui/scroll-area'

export function NotificationBell({ workspaceId, items = [], setItems }) {
  const unread = items.filter((n) => !n.read).length

  async function readOne(id) {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' }).catch(() => {})
  }

  async function readAll() {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })))
    await apiFetch(`/api/workspaces/${workspaceId}/notifications/read-all`, { method: 'POST' }).catch(() => {})
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-500 px-1 text-[10px] font-bold text-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-3 py-2 border-b border-border/40">
          <span className="text-sm font-semibold">Notifications</span>
          {unread > 0 && (
            <button onClick={readAll} className="text-xs text-indigo-500 hover:underline flex items-center gap-1">
              <Check className="h-3 w-3" /> Mark all read
            </button>
          )}
        </div>
        <ScrollArea className="max-h-80">
          {items.length === 0 && (
            <div className="px-3 py-8 text-center text-sm text-muted-foreground">You're all caught up.</div>
          )}
          {items.map((n) => {
            const inner = (
              <div className={`px-3 py-2.5 border-b border-border/20 hover:bg-foreground/5 transition-colors ${n.read ? 'opacity-60' : ''}`}>
                <div className="flex items-start gap-2">
                  {!n.read && <span className="mt-1.5 h-2 w-2 rounded-full bg-indigo-500 flex-shrink-0" />}
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{n.title}</p>
                    {n.body && <p className="text-xs text-muted-foreground line-clamp-2">{n.body}</p>}
                    <p className="text-[10px] text-muted-foreground mt-0.5">{new Date(n.created_at).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            )
            return (
              <div key={n.id} onClick={() => !n.read && readOne(n.id)}>
                {n.link ? <Link to={n.link}>{inner}</Link> : inner}
              </div>
            )
          })}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
