import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { portalFetch } from '@/lib/api'

export default function PortalVerifyPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token')
  const clientId = searchParams.get('client_id')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token || !clientId) return
    portalFetch('/api/portal/verify', {
      method: 'POST',
      body: JSON.stringify({ token, client_id: clientId }),
    })
      .then(() => navigate('/portal/dashboard', { replace: true }))
      .catch((err) => setError(err.message))
  }, [token, clientId, navigate])

  if (!token || !clientId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 text-center">
        <div className="max-w-md p-6 bg-destructive/10 text-destructive border border-destructive/20 rounded-lg">
          <h1 className="text-xl font-bold mb-2">Invalid Link</h1>
          <p>This portal link is missing required parameters. Please request a new link from your provider.</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 text-center">
        <div className="max-w-md p-6 bg-destructive/10 text-destructive border border-destructive/20 rounded-lg">
          <h1 className="text-xl font-bold mb-2">Access Denied</h1>
          <p>{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-muted-foreground">
      <Loader2 className="h-8 w-8 animate-spin mb-4" />
      <p>Verifying access and securely logging you in...</p>
    </div>
  )
}
