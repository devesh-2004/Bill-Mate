import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const notificationSchema = new mongoose.Schema(
  {
    workspace_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    type: { type: String, default: 'info' },
    title: { type: String, required: true },
    body: { type: String, default: null },
    link: { type: String, default: null },
    entity_type: { type: String, default: null },
    entity_id: { type: String, default: null },
    read: { type: Boolean, default: false },
    read_at: { type: Date, default: null },
  },
  defaultSchemaOptions
)

notificationSchema.index({ workspace_id: 1, user_id: 1, read: 1, created_at: -1 })

export const Notification = mongoose.model('Notification', notificationSchema)
