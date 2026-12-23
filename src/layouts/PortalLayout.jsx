import { useEffect, useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { LogOut, Home, FileText, User, MessageSquare } from 'lucide-react'
import { portalFetch } from '@/lib/api'

export function PortalLayout() {
  const navigate = useNavigate()
  const [meta, setMeta] = useState(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    portalFetch('/api/portal/overview')
      .then((res) => setMeta(res))
      .catch(() => navigate('/portal/invalid', { replace: true }))
      .finally(() => setLoaded(true))
  }, [navigate])

  const handleSignOut = async () => {
    await portalFetch('/api/portal/signout', { method: 'POST' }).catch(() => {})
    navigate('/portal/invalid', { replace: true })
  }

  if (!loaded || !meta) return null

  const { workspace, client } = meta

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {workspace?.logo_url ? (
              <img src={workspace.logo_url} alt={workspace.name} className="h-8" />
            ) : (
              <span className="text-xl font-bold text-primary">{workspace?.name || 'Client Portal'}</span>
            )}
          </div>
          <div className="flex items-center gap-6">
            <nav className="hidden md:flex items-center gap-4 text-sm font-medium">
              <Link to="/portal/dashboard" className="text-muted-foreground hover:text-foreground flex items-center gap-2">
                <Home className="h-4 w-4" /> Overview
              </Link>
              <Link to="/portal/dashboard/invoices" className="text-muted-foreground hover:text-foreground flex items-center gap-2">
                <FileText className="h-4 w-4" /> Invoices
              </Link>
              <Link to="/portal/dashboard/messages" className="text-muted-foreground hover:text-foreground flex items-center gap-2">
                <MessageSquare className="h-4 w-4" /> Messages
              </Link>
              <Link to="/portal/dashboard/profile" className="text-muted-foreground hover:text-foreground flex items-center gap-2">
                <User className="h-4 w-4" /> Profile
              </Link>
            </nav>
            <div className="flex items-center gap-4 border-l pl-4">
              <span className="text-sm font-medium hidden sm:inline-block">{client?.name}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="text-muted-foreground hover:text-destructive flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" /> <span className="sr-only sm:not-sr-only text-sm">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="md:hidden border-b bg-background overflow-x-auto">
        <nav className="flex items-center gap-6 px-4 py-3 text-sm font-medium">
          <Link to="/portal/dashboard" className="whitespace-nowrap text-muted-foreground hover:text-foreground">
            Overview
          </Link>
          <Link to="/portal/dashboard/invoices" className="whitespace-nowrap text-muted-foreground hover:text-foreground">
            Invoices
          </Link>
          <Link to="/portal/dashboard/messages" className="whitespace-nowrap text-muted-foreground hover:text-foreground">
            Messages
          </Link>
          <Link to="/portal/dashboard/profile" className="whitespace-nowrap text-muted-foreground hover:text-foreground">
            Profile
          </Link>
        </nav>
      </div>

      <main className="flex-1 container mx-auto px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
