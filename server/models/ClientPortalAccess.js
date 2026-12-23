import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const clientPortalAccessSchema = new mongoose.Schema(
  {
    workspace_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    client_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    token_hash: { type: String, required: true, unique: true },
    email: { type: String, default: null },
    expires_at: { type: Date, default: null },
    last_used_at: { type: Date, default: null },
  },
  defaultSchemaOptions
)

export const ClientPortalAccess = mongoose.model('ClientPortalAccess', clientPortalAccessSchema)
