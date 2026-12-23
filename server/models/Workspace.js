import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const workspaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    logo_url: { type: String, default: null },
    currency: { type: String, default: 'USD' },
    owner_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  defaultSchemaOptions
)

export const Workspace = mongoose.model('Workspace', workspaceSchema)
