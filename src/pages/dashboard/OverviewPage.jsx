import { useEffect, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { Plus, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import DashboardStats from '@/components/DashboardStats'
import { RevenueChart } from '@/components/RevenueChart'
import { ProfitLossChart } from '@/components/ProfitLossChart'
import { AIInsights } from '@/components/AIInsights'
import { apiFetch } from '@/lib/api'

export default function OverviewPage() {
  const { workspaceSlug } = useParams()
  const { refreshTick } = useOutletContext()
  const [data, setData] = useState(null)

  useEffect(() => {
    let active = true
    apiFetch(`/api/workspaces/${workspaceSlug}/overview`).then((res) => {
      if (active) setData(res)
    })
    return () => {
      active = false
    }
  }, [workspaceSlug, refreshTick])

  const basePath = `/dashboard/${workspaceSlug}`

  if (!data) {
    return (
      <div className="space-y-8 pb-10">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
            Overview
          </h1>
          <p className="text-muted-foreground mt-1 text-lg">Here is what's happening with your finances today.</p>
        </div>
        <div className="flex gap-3">
          <Button
            asChild
            variant="secondary"
            className="bg-background/50 backdrop-blur-md border border-border/50 hover:bg-background/80 transition-all"
          >
            <Link to={`${basePath}/clients/new`}>
              <Plus className="mr-2 h-4 w-4" />
              Add Client
            </Link>
          </Button>
          <Button
            asChild
            className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-[0_0_20px_rgba(79,70,229,0.4)] transition-all border-none"
          >
            <Link to={`${basePath}/invoices/new`}>
              <FileText className="mr-2 h-4 w-4" />
              New Invoice
            </Link>
          </Button>
        </div>
      </div>

      <DashboardStats stats={data.stats} />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        <div className="md:col-span-1 lg:col-span-4 h-full">
          <RevenueChart data={data.revenueData} />
        </div>
        <div className="md:col-span-1 lg:col-span-3 h-full">
          <ProfitLossChart data={data.revenueData} />
        </div>
      </div>

      <div className="grid gap-6 grid-cols-1">
        <AIInsights workspaceSlug={workspaceSlug} revenueData={data.revenueData} stats={data.stats} />
      </div>
    </div>
  )
}
