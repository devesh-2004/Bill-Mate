import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { apiFetch } from '@/lib/api'

export default function ClientForm({ client, workspaceSlug }) {
  const navigate = useNavigate()
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsPending(true)
    setError('')
    setFieldErrors({})

    const fd = new FormData(e.currentTarget)
    const payload = {
      name: fd.get('name'),
      email: fd.get('email'),
      phone: fd.get('phone'),
      address: fd.get('address'),
    }

    try {
      if (client?.id) {
        await apiFetch(`/api/workspaces/${workspaceSlug}/clients/${client.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
      } else {
        await apiFetch(`/api/workspaces/${workspaceSlug}/clients`, {
          method: 'POST',
          body: JSON.stringify(payload),
        })
      }
      navigate(`/dashboard/${workspaceSlug}/clients`)
    } catch (err) {
      setError(err.message)
      if (err.data?.errors) setFieldErrors(err.data.errors)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>{client?.id ? 'Edit Client' : 'Add New Client'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" defaultValue={client?.name || ''} required />
            {fieldErrors.name && <p className="text-red-500 text-sm">{fieldErrors.name[0]}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" defaultValue={client?.email || ''} />
              {fieldErrors.email && <p className="text-red-500 text-sm">{fieldErrors.email[0]}</p>}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" defaultValue={client?.phone || ''} />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="address">Address</Label>
            <Textarea id="address" name="address" defaultValue={client?.address || ''} />
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : 'Save Client'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
