import { useCallback, useEffect, useState } from 'react'
import { useOutletContext, useParams } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TrendingUp, TrendingDown, Wallet, Paperclip } from 'lucide-react'
import { ExpenseManager } from '@/components/ExpenseManager'
import { DeleteButton } from '@/components/DeleteButton'
import { apiFetch, resolveApiUrl } from '@/lib/api'

export default function ExpensesPage() {
  const { workspaceSlug } = useParams()
  const { workspace } = useOutletContext()
  const [data, setData] = useState(null)

  const load = useCallback(async () => {
    const res = await apiFetch(`/api/workspaces/${workspaceSlug}/expenses`)
    setData(res)
  }, [workspaceSlug])

  useEffect(() => {
    load()
  }, [load])

  const handleDelete = async (id) => {
    await apiFetch(`/api/workspaces/${workspaceSlug}/expenses/${id}`, { method: 'DELETE' })
    await load()
  }

  if (!data) return null

  const { expenses, categories, totalRevenue } = data
  const canManage = workspace.role !== 'member'
  const totalExpenses = expenses.reduce((a, e) => a + Number(e.amount || 0), 0)
  const profit = totalRevenue - totalExpenses
  const fmt = (n) => n.toLocaleString(undefined, { style: 'currency', currency: 'USD' })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Expenses</h1>
          <p className="text-muted-foreground text-sm mt-1">Track spending and net profit.</p>
        </div>
        {canManage && <ExpenseManager workspaceSlug={workspaceSlug} categories={categories} onCreated={load} />}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-background/60 backdrop-blur-xl border-border/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Revenue (Paid)</CardTitle>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-500">{fmt(totalRevenue)}</div>
          </CardContent>
        </Card>
        <Card className="bg-background/60 backdrop-blur-xl border-border/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Expenses</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{fmt(totalExpenses)}</div>
          </CardContent>
        </Card>
        <Card className="bg-background/60 backdrop-blur-xl border-border/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Net Profit</CardTitle>
            <Wallet className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${profit >= 0 ? 'text-indigo-500' : 'text-red-500'}`}>{fmt(profit)}</div>
          </CardContent>
        </Card>
      </div>

      <div className="rounded-md border border-border/40 bg-background/60 backdrop-blur-xl">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              {canManage && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((e) => (
              <TableRow key={e.id}>
                <TableCell>{new Date(e.expense_date).toLocaleDateString()}</TableCell>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <span>{e.description}</span>
                    {e.receipt_url && (
                      <Button variant="ghost" size="icon" className="h-6 w-6" asChild title="View receipt">
                        <a href={resolveApiUrl(e.receipt_url)} target="_blank" rel="noreferrer">
                          <Paperclip className="h-3.5 w-3.5 text-indigo-500" />
                        </a>
                      </Button>
                    )}
                  </div>
                </TableCell>
                <TableCell>{e.vendor || '—'}</TableCell>
                <TableCell>
                  {e.expense_categories ? (
                    <Badge
                      variant="secondary"
                      style={{ backgroundColor: `${e.expense_categories.color}22`, color: e.expense_categories.color }}
                    >
                      {e.expense_categories.name}
                    </Badge>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell className="capitalize">{e.status}</TableCell>
                <TableCell className="text-right font-medium text-red-500">-{fmt(Number(e.amount))}</TableCell>
                {canManage && (
                  <TableCell className="text-right">
                    <DeleteButton id={e.id} onDelete={handleDelete} />
                  </TableCell>
                )}
              </TableRow>
            ))}
            {expenses.length === 0 && (
              <TableRow>
                <TableCell colSpan={canManage ? 7 : 6} className="h-24 text-center">
                  No expenses recorded.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
