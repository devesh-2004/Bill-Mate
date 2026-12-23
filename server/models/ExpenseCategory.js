import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const expenseCategorySchema = new mongoose.Schema(
  {
    workspace_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    name: { type: String, required: true, trim: true },
    color: { type: String, default: '#6366f1' },
  },
  defaultSchemaOptions
)

expenseCategorySchema.index({ workspace_id: 1, name: 1 }, { unique: true })

export const ExpenseCategory = mongoose.model('ExpenseCategory', expenseCategorySchema)
