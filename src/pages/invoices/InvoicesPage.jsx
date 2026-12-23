import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { Plus, Eye, Edit, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { DeleteButton } from '@/components/DeleteButton'
import { apiFetch } from '@/lib/api'

const STATUS_OPTIONS = ['All', 'Draft', 'Pending', 'Paid', 'Overdue', 'Cancelled']

const CURRENCY_SYMBOLS = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  CAD: 'C$',
  AUD: 'A$',
  JPY: '¥',
}

const STATUS_BADGE = {
  Paid: 'default',
  Overdue: 'destructive',
  Pending: 'secondary',
  Draft: 'outline',
  Cancelled: 'outline',
}

export default function InvoicesPage() {
  const { workspaceSlug } = useParams()
  const { workspace, refreshTick } = useOutletContext()
  const [searchParams, setSearchParams] = useSearchParams()

  const q = searchParams.get('q') || ''
  const activeStatus = searchParams.get('status') || 'All'

  const [invoices, setInvoices] = useState([])
  const [searchInput, setSearchInput] = useState(q)

  const loadInvoices = useCallback(async () => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (activeStatus) params.set('status', activeStatus)
    const res = await apiFetch(`/api/workspaces/${workspaceSlug}/invoices?${params.toString()}`)
    setInvoices(res.invoices || [])
  }, [workspaceSlug, q, activeStatus])

  useEffect(() => {
    loadInvoices()
  }, [loadInvoices, refreshTick])

  const handleSearch = (e) => {
    e.preventDefault()
    const next = {}
    if (searchInput.trim()) next.q = searchInput.trim()
    if (activeStatus !== 'All') next.status = activeStatus
    setSearchParams(next)
  }

  const handleDelete = async (id) => {
    await apiFetch(`/api/workspaces/${workspaceSlug}/invoices/${id}`, { method: 'DELETE' })
    await loadInvoices()
  }

  const basePath = `/dashboard/${workspaceSlug}`

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {invoices.length} invoice{invoices.length !== 1 ? 's' : ''}
            {activeStatus !== 'All' ? ` · ${activeStatus}` : ''}
          </p>
        </div>
        {workspace.role !== 'member' && (
          <Button asChild className="bg-indigo-600 hover:bg-indigo-700 text-white border-none">
            <Link to={`${basePath}/invoices/new`}>
              <Plus className="mr-2 h-4 w-4" /> Create Invoice
            </Link>
          </Button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <form onSubmit={handleSearch} className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search invoice # or client..."
            className="pl-8 bg-background/60 backdrop-blur-md"
          />
        </form>

        <div className="flex gap-1 flex-wrap">
          {STATUS_OPTIONS.map((s) => (
            <Link key={s} to={`${basePath}/invoices?${q ? `q=${encodeURIComponent(q)}&` : ''}status=${s}`}>
              <Button
                variant={activeStatus === s ? 'default' : 'ghost'}
                size="sm"
                className={
                  activeStatus === s
                    ? 'bg-indigo-600 text-white hover:bg-indigo-700 border-none text-xs px-3'
                    : 'text-muted-foreground hover:text-foreground text-xs px-3'
                }
              >
                {s}
              </Button>
            </Link>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border/40 bg-background/60 backdrop-blur-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border/40 hover:bg-transparent">
              <TableHead>Number</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((invoice) => (
              <TableRow key={invoice.id} className="border-border/40 hover:bg-foreground/5 transition-colors">
                <TableCell className="font-medium font-mono text-sm">{invoice.invoice_number}</TableCell>
                <TableCell>{invoice.clients?.name || 'Unknown'}</TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : '—'}
                </TableCell>
                <TableCell className="tabular-nums font-medium">
                  {CURRENCY_SYMBOLS[invoice.currency] || invoice.currency || '$'}
                  {Number(invoice.total).toFixed(2)}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_BADGE[invoice.status] || 'secondary'}>{invoice.status}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" asChild className="h-8 w-8">
                      <Link to={`${basePath}/invoices/${invoice.id}`}>
                        <Eye className="h-4 w-4" />
                      </Link>
                    </Button>

                    {workspace.role !== 'member' && (
                      <>
                        <Button variant="ghost" size="icon" asChild className="h-8 w-8">
                          <Link to={`${basePath}/invoices/${invoice.id}/edit`}>
                            <Edit className="h-4 w-4" />
                          </Link>
                        </Button>
                        <DeleteButton id={invoice.id} onDelete={handleDelete} />
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {invoices.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <p>No invoices found.</p>
                    {activeStatus !== 'All' && (
                      <Link to={`${basePath}/invoices`}>
                        <Button variant="ghost" size="sm">
                          Clear filters
                        </Button>
                      </Link>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
