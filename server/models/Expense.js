import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const expenseSchema = new mongoose.Schema(
  {
    workspace_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    category_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ExpenseCategory', default: null },
    vendor: { type: String, default: null },
    description: { type: String, required: true },
    amount: { type: Number, required: true, min: 0, default: 0 },
    currency: { type: String, default: 'USD' },
    expense_date: { type: String, required: true },
    receipt_url: { type: String, default: null },
    receipt_file_id: { type: mongoose.Schema.Types.ObjectId, default: null },
    status: { type: String, enum: ['recorded', 'reimbursed', 'pending'], default: 'recorded' },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  defaultSchemaOptions
)

expenseSchema.index({ workspace_id: 1, expense_date: -1 })

export const Expense = mongoose.model('Expense', expenseSchema)
