import mongoose from 'mongoose'
import { defaultSchemaOptions } from '../lib/db.js'

const userSchema = new mongoose.Schema(
  {
    full_name: { type: String, trim: true, default: '' },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true },
    avatar_url: { type: String, default: null },
  },
  {
    ...defaultSchemaOptions,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString()
        delete ret._id
        delete ret.__v
        delete ret.password_hash
        return ret
      },
    },
  }
)

export const User = mongoose.model('User', userSchema)
