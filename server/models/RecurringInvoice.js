import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const recurringInvoiceSchema = new mongoose.Schema(
  {
    workspace_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    client_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    title: { type: String, default: null },
    frequency: { type: String, enum: ['weekly', 'monthly', 'quarterly', 'yearly'], required: true },
    interval_count: { type: Number, default: 1, min: 1 },
    status: { type: String, enum: ['active', 'paused', 'cancelled'], default: 'active' },
    line_items: { type: Array, default: [] },
    currency: { type: String, default: 'USD' },
    tax_rate: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    notes: { type: String, default: null },
    terms: { type: String, default: null },
    due_days: { type: Number, default: 14 },
    auto_send: { type: Boolean, default: false },
    start_date: { type: String, required: true },
    end_date: { type: String, default: null },
    next_run_at: { type: Date, default: Date.now },
    last_run_at: { type: Date, default: null },
    occurrences_generated: { type: Number, default: 0 },
    max_occurrences: { type: Number, default: null },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  defaultSchemaOptions
)

export const RecurringInvoice = mongoose.model('RecurringInvoice', recurringInvoiceSchema)
