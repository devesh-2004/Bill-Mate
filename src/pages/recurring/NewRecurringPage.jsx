import { useEffect, useState } from 'react'
import { Navigate, useOutletContext, useParams } from 'react-router-dom'
import RecurringForm from '@/components/RecurringForm'
import { apiFetch } from '@/lib/api'

export default function NewRecurringPage() {
  const { workspaceSlug } = useParams()
  const { workspace } = useOutletContext()
  const [clients, setClients] = useState(null)

  useEffect(() => {
    apiFetch(`/api/workspaces/${workspaceSlug}/clients`).then((res) => {
      const sorted = (res.clients || []).slice().sort((a, b) => a.name.localeCompare(b.name))
      setClients(sorted)
    })
  }, [workspaceSlug])

  if (workspace.role === 'member') {
    return <Navigate to={`/dashboard/${workspaceSlug}/recurring`} replace />
  }
  if (!clients) return null

  return <RecurringForm clients={clients} workspaceSlug={workspaceSlug} />
}
