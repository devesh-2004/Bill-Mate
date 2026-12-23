import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { Download } from 'lucide-react'
import { DisputeDialog } from '@/components/DisputeDialog'
import { portalFetch } from '@/lib/api'

export default function PortalInvoicePage() {
  const { invoiceId } = useParams()
  const [data, setData] = useState(null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    portalFetch(`/api/portal/invoices/${invoiceId}`)
      .then(setData)
      .catch(() => setNotFound(true))
  }, [invoiceId])

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 text-muted-foreground">
        Invoice not found.
      </div>
    )
  }
  if (!data) return null

  const { invoice, canDispute, hasDispute } = data
  const currency = invoice.workspaces?.currency || invoice.currency || 'USD'
  const formatCurrency = (amount) => `${currency} ${Number(amount).toFixed(2)}`

  const handleDownloadPdf = () => {
    const doc = new jsPDF()
    doc.setFillColor(79, 70, 229)
    doc.rect(0, 0, 210, 40, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(26)
    doc.setFont('helvetica', 'bold')
    doc.text('INVOICE', 14, 25)
    doc.setFontSize(14)
    doc.text(invoice.workspaces?.name || 'Invoice', 195, 25, { align: 'right' })

    doc.setTextColor(0, 0, 0)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text(`Invoice Number: ${invoice.invoice_number}`, 14, 52)
    doc.text(`Date: ${new Date(invoice.created_at).toLocaleDateString()}`, 14, 58)
    doc.text(`Due: ${new Date(invoice.due_date).toLocaleDateString()}`, 14, 64)

    if (invoice.clients) {
      doc.setFont('helvetica', 'bold')
      doc.text('Billed To:', 130, 52)
      doc.setFont('helvetica', 'normal')
      doc.text(invoice.clients.name || '', 130, 58)
      doc.text(invoice.clients.email || '', 130, 64)
    }

    autoTable(doc, {
      head: [['Description', 'Qty', `Price (${currency})`, `Total (${currency})`]],
      body: (invoice.invoice_items || []).map((item) => [
        item.description,
        item.quantity,
        Number(item.price).toFixed(2),
        (item.quantity * item.price).toFixed(2),
      ]),
      startY: 80,
      headStyles: { fillColor: [79, 70, 229] },
    })

    const finalY = doc.lastAutoTable.finalY + 10
    doc.text(`Subtotal: ${formatCurrency(invoice.subtotal)}`, 195, finalY, { align: 'right' })
    if (invoice.tax > 0) {
      doc.text(`Tax (${invoice.tax_rate}%): ${formatCurrency(invoice.tax)}`, 195, finalY + 7, { align: 'right' })
    }
    doc.setFont('helvetica', 'bold')
    doc.text(`Total Due: ${formatCurrency(invoice.total)}`, 195, finalY + (invoice.tax > 0 ? 15 : 8), {
      align: 'right',
    })
    doc.save(`invoice_${invoice.invoice_number}.pdf`)
  }

  return (
    <div className="min-h-screen bg-muted/30 p-4 md:p-8 flex items-start justify-center">
      <Card className="max-w-3xl w-full shadow-lg">
        <CardHeader className="flex flex-row items-start justify-between border-b pb-6">
          <div>
            {invoice.workspaces?.logo_url && <img src={invoice.workspaces.logo_url} alt="Logo" className="h-12 mb-4" />}
            <CardTitle className="text-3xl text-primary">{invoice.workspaces?.name || 'Invoice'}</CardTitle>
            <div className="mt-4 text-sm text-muted-foreground">
              <p className="font-semibold text-foreground">Billed To:</p>
              <p>{invoice.clients?.name}</p>
              <p>{invoice.clients?.email}</p>
              <p className="whitespace-pre-wrap">{invoice.clients?.address}</p>
            </div>
          </div>
          <div className="text-right">
            <h1 className="text-4xl font-light text-muted-foreground mb-2">INVOICE</h1>
            <p className="font-medium">{invoice.invoice_number}</p>
            <p className="text-sm text-muted-foreground mt-4">Date: {new Date(invoice.created_at).toLocaleDateString()}</p>
            <p className="text-sm text-muted-foreground">Due: {new Date(invoice.due_date).toLocaleDateString()}</p>
            <Badge
              variant={invoice.status === 'Paid' ? 'default' : invoice.status === 'Overdue' ? 'destructive' : 'secondary'}
              className="mt-2"
            >
              {invoice.status}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-3 font-semibold">Description</th>
                <th className="pb-3 font-semibold text-right">Qty</th>
                <th className="pb-3 font-semibold text-right">Price</th>
                <th className="pb-3 font-semibold text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {invoice.invoice_items?.map((item) => (
                <tr key={item.id}>
                  <td className="py-4">{item.description}</td>
                  <td className="py-4 text-right">{item.quantity}</td>
                  <td className="py-4 text-right">{formatCurrency(item.price)}</td>
                  <td className="py-4 text-right font-medium">{formatCurrency(item.quantity * item.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end mt-8 border-t pt-6">
            <div className="w-64 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(invoice.subtotal)}</span>
              </div>
              {invoice.tax > 0 && (
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Tax ({invoice.tax_rate}%)</span>
                  <span>{formatCurrency(invoice.tax)}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>Total Due</span>
                <span>{formatCurrency(invoice.total)}</span>
              </div>
            </div>
          </div>

          <div className="mt-12 flex justify-center gap-4 border-t pt-8">
            {canDispute && <DisputeDialog invoiceId={invoice.id} existingDispute={hasDispute} />}
            <Button size="lg" className="px-8 shadow-sm" onClick={handleDownloadPdf}>
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
