import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const invoiceItemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true },
    quantity: { type: Number, required: true, default: 1 },
    price: { type: Number, required: true, default: 0 },
    tax_rate: { type: Number, default: 0 },
  },
  {
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString()
        delete ret._id
        return ret
      },
    },
  }
)

const invoiceSchema = new mongoose.Schema(
  {
    workspace_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    client_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    invoice_number: { type: String, required: true },
    status: {
      type: String,
      enum: ['Draft', 'Pending', 'Paid', 'Overdue', 'Cancelled'],
      default: 'Draft',
    },
    subtotal: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    tax_rate: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    amount_paid: { type: Number, default: 0 },
    currency: { type: String, default: 'USD' },
    notes: { type: String, default: null },
    terms: { type: String, default: null },
    issue_date: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    due_date: { type: String, default: null },
    paid_at: { type: Date, default: null },
    reminder_sent_at: { type: Date, default: null },
    invoice_items: { type: [invoiceItemSchema], default: [] },
  },
  defaultSchemaOptions
)

invoiceSchema.index({ workspace_id: 1, invoice_number: 1 }, { unique: true })

export const Invoice = mongoose.model('Invoice', invoiceSchema)
