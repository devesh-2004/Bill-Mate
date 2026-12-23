import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const clientSchema = new mongoose.Schema(
  {
    workspace_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    tax_id: { type: String, default: null },
    billing_email: { type: String, default: null },
    billing_name: { type: String, default: null },
    billing_address: { type: String, default: null },
    portal_enabled: { type: Boolean, default: true },
  },
  defaultSchemaOptions
)

export const Client = mongoose.model('Client', clientSchema)
