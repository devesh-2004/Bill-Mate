import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { Plus, Edit, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DeleteButton } from '@/components/DeleteButton'
import { apiFetch } from '@/lib/api'

export default function ClientsPage() {
  const { workspaceSlug } = useParams()
  const { workspace } = useOutletContext()
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') || ''

  const [clients, setClients] = useState([])
  const [searchInput, setSearchInput] = useState(q)

  const loadClients = useCallback(async () => {
    const res = await apiFetch(`/api/workspaces/${workspaceSlug}/clients${q ? `?q=${encodeURIComponent(q)}` : ''}`)
    setClients(res.clients || [])
  }, [workspaceSlug, q])

  useEffect(() => {
    loadClients()
  }, [loadClients])

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchInput.trim()) setSearchParams({ q: searchInput.trim() })
    else setSearchParams({})
  }

  const handleDelete = async (id) => {
    await apiFetch(`/api/workspaces/${workspaceSlug}/clients/${id}`, { method: 'DELETE' })
    await loadClients()
  }

  const basePath = `/dashboard/${workspaceSlug}`

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Clients</h1>
        {workspace.role !== 'member' && (
          <Button asChild>
            <Link to={`${basePath}/clients/new`}>
              <Plus className="mr-2 h-4 w-4" /> Add Client
            </Link>
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <form onSubmit={handleSearch} className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search clients..."
            className="pl-8 bg-background/60 backdrop-blur-md"
          />
        </form>
      </div>

      <div className="rounded-md border border-border/40 bg-background/60 backdrop-blur-xl">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clients.map((client) => (
              <TableRow key={client.id}>
                <TableCell className="font-medium">
                  <Link to={`${basePath}/clients/${client.id}`} className="hover:underline text-indigo-500 dark:text-indigo-400">
                    {client.name}
                  </Link>
                </TableCell>
                <TableCell>{client.email}</TableCell>
                <TableCell>{client.phone}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    {workspace.role !== 'member' ? (
                      <>
                        <Button variant="ghost" size="icon" asChild>
                          <Link to={`${basePath}/clients/${client.id}/edit`}>
                            <Edit className="h-4 w-4" />
                          </Link>
                        </Button>
                        <DeleteButton id={client.id} onDelete={handleDelete} />
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground italic px-2 py-1">View Only</span>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {clients.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
                  No clients found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
