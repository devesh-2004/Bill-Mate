import { useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet, useNavigate, useParams } from 'react-router-dom'
import { Toaster } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { apiFetch } from '@/lib/api'
import { Sidebar } from '@/components/Sidebar'
import { MobileSidebar } from '@/components/MobileSidebar'
import { ModeToggle } from '@/components/ModeToggle'
import { PageTransition } from '@/components/PageTransition'
import { RealtimeProvider } from '@/components/RealtimeProvider'
import { NotificationBell } from '@/components/NotificationBell'
import { GlobalSearch } from '@/components/GlobalSearch'
import { FlashToasts } from '@/components/FlashToasts'
import { Skeleton } from '@/components/ui/skeleton'

export function DashboardLayout() {
  const { workspaceSlug } = useParams()
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [workspaces, setWorkspaces] = useState([])
  const [currentWorkspace, setCurrentWorkspace] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshTick, setRefreshTick] = useState(0)

  const loadWorkspaceContext = useCallback(async () => {
    if (!user || !workspaceSlug) return
    setLoading(true)
    try {
      const [wsListRes, currentRes] = await Promise.all([
        apiFetch('/api/workspaces'),
        apiFetch(`/api/workspaces/${workspaceSlug}`).catch(() => null),
      ])
      const list = wsListRes.workspaces || []
      setWorkspaces(list)

      if (!currentRes?.workspace) {
        if (list.length > 0) {
          navigate(`/dashboard/${list[0].slug || list[0].id}`, { replace: true })
        } else {
          navigate('/onboarding', { replace: true })
        }
        return
      }

      setCurrentWorkspace(currentRes.workspace)
      setNotifications(currentRes.notifications || [])
    } finally {
      setLoading(false)
    }
  }, [user, workspaceSlug, navigate])

  useEffect(() => {
    if (!authLoading && user) {
      loadWorkspaceContext()
    }
  }, [authLoading, user, loadWorkspaceContext])

  const handleInvoiceChange = useCallback(() => {
    setRefreshTick((n) => n + 1)
  }, [])

  const handleNotification = useCallback((n) => {
    setNotifications((prev) => (prev.some((x) => x.id === n.id) ? prev : [n, ...prev].slice(0, 30)))
  }, [])

  if (authLoading) return null
  if (!user) return <Navigate to="/login" replace />

  return (
    <div className="relative flex min-h-screen flex-col md:flex-row bg-background dark:bg-[#0a0a0a] text-foreground overflow-hidden">
      <div className="fixed inset-0 z-0 pointer-events-none flex justify-center opacity-30 dark:opacity-40">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-500/20 blur-[120px]" />
        <div className="absolute top-[20%] right-[-10%] w-[30%] h-[50%] rounded-full bg-violet-600/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[20%] w-[40%] h-[40%] rounded-full bg-blue-500/10 blur-[120px]" />
      </div>

      {currentWorkspace && (
        <RealtimeProvider
          workspaceSlug={workspaceSlug}
          onInvoiceChange={handleInvoiceChange}
          onNotification={handleNotification}
        />
      )}
      <Toaster position="top-center" />
      <FlashToasts />

      <div className="hidden md:block w-64 flex-shrink-0 z-10 border-r border-border/40 bg-background/50 backdrop-blur-xl">
        <Sidebar workspaces={workspaces} currentWorkspaceSlug={workspaceSlug} />
      </div>

      <div className="flex-1 z-10 flex flex-col h-screen overflow-y-auto">
        <header className="flex items-center justify-between border-b border-border/40 px-4 py-3 md:hidden bg-background/80 backdrop-blur-md sticky top-0 z-20">
          <MobileSidebar workspaces={workspaces} currentWorkspaceSlug={workspaceSlug} />
          <span className="font-bold text-lg bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 to-purple-500">
            BillMate
          </span>
          <div className="flex items-center gap-1">
            {currentWorkspace && (
              <NotificationBell workspaceId={currentWorkspace.id} items={notifications} setItems={setNotifications} />
            )}
            <ModeToggle />
          </div>
        </header>

        <main className="p-4 md:p-8 flex-1 w-full max-w-7xl mx-auto">
          <div className="hidden md:flex justify-between items-center gap-2 mb-6">
            <GlobalSearch workspaceSlug={workspaceSlug} />
            <div className="flex items-center gap-2">
              {currentWorkspace && (
                <NotificationBell workspaceId={currentWorkspace.id} items={notifications} setItems={setNotifications} />
              )}
              <ModeToggle />
            </div>
          </div>

          {loading || !currentWorkspace ? (
            <div className="space-y-8 pb-10">
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full rounded-xl" />
                ))}
              </div>
              <Skeleton className="h-[360px] w-full rounded-xl" />
            </div>
          ) : (
            <PageTransition>
              <Outlet context={{ workspace: currentWorkspace, workspaceSlug, refreshTick }} />
            </PageTransition>
          )}
        </main>
      </div>
    </div>
  )
}
