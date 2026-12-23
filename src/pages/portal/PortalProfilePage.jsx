import { useEffect, useState } from 'react'
import { PortalProfileForm } from '@/components/PortalProfileForm'
import { portalFetch } from '@/lib/api'

export default function PortalProfilePage() {
  const [client, setClient] = useState(null)

  useEffect(() => {
    portalFetch('/api/portal/profile').then((res) => setClient(res.client))
  }, [])

  if (!client) return null

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tight">Profile Settings</h1>
      <PortalProfileForm initialData={client} />
    </div>
  )
}
