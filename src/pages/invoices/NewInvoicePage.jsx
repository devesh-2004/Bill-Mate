import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import InvoiceForm from '@/components/InvoiceForm'
import { apiFetch } from '@/lib/api'

export default function NewInvoicePage() {
  const { workspaceSlug } = useParams()
  const [clients, setClients] = useState(null)

  useEffect(() => {
    apiFetch(`/api/workspaces/${workspaceSlug}/clients`).then((res) => {
      const sorted = (res.clients || []).slice().sort((a, b) => a.name.localeCompare(b.name))
      setClients(sorted)
    })
  }, [workspaceSlug])

  if (!clients) return null

  return (
    <div className="pb-10">
      <InvoiceForm clients={clients} workspaceSlug={workspaceSlug} />
    </div>
  )
}
