import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import InvoiceForm from '@/components/InvoiceForm'
import { apiFetch } from '@/lib/api'

export default function EditInvoicePage() {
  const { workspaceSlug, id } = useParams()
  const [invoice, setInvoice] = useState(null)
  const [clients, setClients] = useState(null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    Promise.all([
      apiFetch(`/api/workspaces/${workspaceSlug}/invoices/${id}`),
      apiFetch(`/api/workspaces/${workspaceSlug}/clients`),
    ])
      .then(([invRes, clientsRes]) => {
        setInvoice(invRes.invoice)
        setClients(clientsRes.clients || [])
      })
      .catch(() => setNotFound(true))
  }, [workspaceSlug, id])

  if (notFound) return <div className="py-12 text-center text-muted-foreground">Invoice not found.</div>
  if (!invoice || !clients) return null

  return (
    <div className="pb-10">
      <InvoiceForm invoice={invoice} clients={clients} workspaceSlug={workspaceSlug} />
    </div>
  )
}
