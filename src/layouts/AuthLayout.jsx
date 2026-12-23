import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

export function AuthLayout() {
  const { user, loading } = useAuth()
  if (!loading && user) return <Navigate to="/dashboard" replace />

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-muted/50">
      <div className="w-full max-w-sm space-y-4">
        <Outlet />
      </div>
    </div>
  )
}
