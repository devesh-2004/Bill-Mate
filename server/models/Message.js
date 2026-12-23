import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const messageSchema = new mongoose.Schema(
  {
    workspace_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    client_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    invoice_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', default: null },
    dispute_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Dispute', default: null },
    sender_type: { type: String, enum: ['client', 'workspace'], required: true },
    sender_user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    body: { type: String, required: true },
    read_at: { type: Date, default: null },
  },
  defaultSchemaOptions
)

messageSchema.index({ workspace_id: 1, client_id: 1, created_at: 1 })

export const Message = mongoose.model('Message', messageSchema)
