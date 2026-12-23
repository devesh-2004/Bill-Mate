import mongoose from 'mongoose'
import { Readable } from 'node:stream'

function getBucket() {
  const db = mongoose.connection.db
  if (!db) throw new Error('MongoDB is not connected yet.')
  return new mongoose.mongo.GridFSBucket(db, { bucketName: 'receipts' })
}

export async function uploadReceiptBuffer({ buffer, filename, contentType, metadata }) {
  const bucket = getBucket()
  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(filename, {
      contentType,
      metadata,
    })
    Readable.from(buffer)
      .pipe(uploadStream)
      .on('error', reject)
      .on('finish', () => resolve(uploadStream.id))
  })
}

export function openReceiptDownloadStream(fileId) {
  const bucket = getBucket()
  return bucket.openDownloadStream(new mongoose.Types.ObjectId(fileId))
}

export async function getReceiptFileInfo(fileId) {
  const bucket = getBucket()
  const files = await bucket.find({ _id: new mongoose.Types.ObjectId(fileId) }).toArray()
  return files[0] || null
}

export async function deleteReceiptFile(fileId) {
  if (!fileId) return
  const bucket = getBucket()
  try {
    await bucket.delete(new mongoose.Types.ObjectId(fileId))
  } catch {
    // Ignore if already deleted
  }
}
