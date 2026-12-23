import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const disputeSchema = new mongoose.Schema(
  {
    workspace_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    invoice_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', required: true },
    client_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    reason: { type: String, required: true },
    details: { type: String, default: null },
    status: { type: String, enum: ['open', 'under_review', 'resolved', 'rejected'], default: 'open' },
    resolution_note: { type: String, default: null },
    resolved_at: { type: Date, default: null },
  },
  defaultSchemaOptions
)

export const Dispute = mongoose.model('Dispute', disputeSchema)
