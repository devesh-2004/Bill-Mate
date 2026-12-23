import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { apiFetch } from '@/lib/api'

export default function DashboardRedirectPage() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (loading) return
    if (!user) {
      navigate('/login', { replace: true })
      return
    }

    apiFetch('/api/workspaces')
      .then((res) => {
        const list = res.workspaces || []
        if (list.length > 0) {
          const slug = list[0].slug || list[0].id
          navigate(`/dashboard/${slug}`, { replace: true })
        } else {
          navigate('/onboarding', { replace: true })
        }
      })
      .catch(() => {
        navigate('/onboarding', { replace: true })
      })
  }, [user, loading, navigate])

  return (
    <div className="min-h-screen flex items-center justify-center text-muted-foreground">
      <Loader2 className="h-6 w-6 animate-spin" />
    </div>
  )
}
