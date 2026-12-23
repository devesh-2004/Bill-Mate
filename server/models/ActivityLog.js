import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const activityLogSchema = new mongoose.Schema(
  {
    workspace_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    entity_type: { type: String, required: true },
    entity_id: { type: String, required: true },
    action: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  defaultSchemaOptions
)

activityLogSchema.index({ workspace_id: 1, created_at: -1 })

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema)
