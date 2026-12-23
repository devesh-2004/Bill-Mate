import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const aiReportSchema = new mongoose.Schema(
  {
    workspace_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    report_type: { type: String, required: true },
    content: { type: mongoose.Schema.Types.Mixed, required: true },
    generated_at: { type: Date, default: Date.now },
  },
  defaultSchemaOptions
)

export const AIReport = mongoose.model('AIReport', aiReportSchema)
