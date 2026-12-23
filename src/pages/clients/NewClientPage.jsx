import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import ClientForm from '@/components/ClientForm'

export default function NewClientPage() {
  const { workspaceSlug } = useParams()
  const basePath = `/dashboard/${workspaceSlug}`

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link to={`${basePath}/clients`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">Add Client</h1>
      </div>
      <ClientForm workspaceSlug={workspaceSlug} />
    </div>
  )
}
