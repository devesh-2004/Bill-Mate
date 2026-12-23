import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const workspaceMemberSchema = new mongoose.Schema(
  {
    workspace_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: {
      type: String,
      enum: ['owner', 'admin', 'accountant', 'member'],
      default: 'member',
      required: true,
    },
    joined_at: { type: Date, default: Date.now },
  },
  defaultSchemaOptions
)

workspaceMemberSchema.index({ workspace_id: 1, user_id: 1 }, { unique: true })

export const WorkspaceMember = mongoose.model('WorkspaceMember', workspaceMemberSchema)
