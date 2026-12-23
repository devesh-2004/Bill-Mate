import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import InvoiceView from '@/components/InvoiceView'
import { ActivityTimeline } from '@/components/ActivityTimeline'
import { apiFetch } from '@/lib/api'

export default function InvoiceDetailPage() {
  const { workspaceSlug, id } = useParams()
  const { workspace, refreshTick } = useOutletContext()
  const [data, setData] = useState(null)
  const [notFound, setNotFound] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/workspaces/${workspaceSlug}/invoices/${id}`)
      setData(res)
    } catch {
      setNotFound(true)
    }
  }, [workspaceSlug, id])

  useEffect(() => {
    load()
  }, [load, refreshTick])

  if (notFound) return <div className="py-12 text-center text-muted-foreground">Invoice not found.</div>
  if (!data) return null

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link to={`/dashboard/${workspaceSlug}/invoices`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Invoice Details</h1>
          <p className="text-sm text-muted-foreground">{data.invoice.invoice_number}</p>
        </div>
      </div>

      <InvoiceView invoice={data.invoice} workspaceSlug={workspaceSlug} workspaceName={workspace?.name} onReload={load} />

      <Card className="border-border/40 bg-background/60 backdrop-blur-xl">
        <CardHeader>
          <CardTitle>Activity Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityTimeline logs={data.activityLogs} />
        </CardContent>
      </Card>
    </div>
  )
}
