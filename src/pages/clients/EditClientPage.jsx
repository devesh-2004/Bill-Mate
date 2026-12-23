import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import ClientForm from '@/components/ClientForm'
import { apiFetch } from '@/lib/api'

export default function EditClientPage() {
  const { workspaceSlug, id } = useParams()
  const [client, setClient] = useState(null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    apiFetch(`/api/workspaces/${workspaceSlug}/clients/${id}`)
      .then((res) => setClient(res.client))
      .catch(() => setNotFound(true))
  }, [workspaceSlug, id])

  const basePath = `/dashboard/${workspaceSlug}`

  if (notFound) return <div className="py-12 text-center text-muted-foreground">Client not found.</div>
  if (!client) return null

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link to={`${basePath}/clients`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">Edit Client</h1>
      </div>
      <ClientForm client={client} workspaceSlug={workspaceSlug} />
    </div>
  )
}
