import mongoose from 'mongoose'

let connectionPromise = null

export function isValidId(id) {
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id)
}

export async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection
  if (mongoose.connection.readyState === 2 && connectionPromise) return connectionPromise

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/billmate'
  connectionPromise = mongoose.connect(uri).then((m) => {
    console.log(`Connected to MongoDB: ${m.connection.name}`)
    return m.connection
  }).catch((err) => {
    connectionPromise = null
    throw err
  })

  return connectionPromise
}

export const defaultSchemaOptions = {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  toJSON: {
    virtuals: true,
    transform: (_doc, ret) => {
      ret.id = ret._id.toString()
      delete ret._id
      delete ret.__v
      return ret
    },
  },
  toObject: {
    virtuals: true,
    transform: (_doc, ret) => {
      ret.id = ret._id.toString()
      delete ret._id
      delete ret.__v
      return ret
    },
  },
}
