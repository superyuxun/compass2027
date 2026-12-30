// A small key/value store.
// - On the live site: Netlify Blobs, encrypted, because preview deploys share
//   the same Blobs but must never be able to read real data.
// - Everywhere else: plain memory.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { mayUseRealData } from './access.js'

const memory = new Map()

const memoryStore = {
  async get(key) { return memory.get(key) ?? null },
  async set(key, value) { memory.set(key, value) },
}

function encryptionKey() {
  return createHash('sha256').update(`store.${process.env.SESSION_SECRET}`).digest()
}

export function encrypt(value) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv)
  const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64')
}

export function decrypt(text) {
  const bytes = Buffer.from(text, 'base64')
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), bytes.subarray(0, 12))
  decipher.setAuthTag(bytes.subarray(12, 28))
  return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8'))
}

export async function openStore(context) {
  if (!mayUseRealData(context)) return memoryStore
  const { getStore } = await import('@netlify/blobs')
  const blobs = getStore({ name: 'board', consistency: 'strong' })
  // If Blobs is down, fall back to memory rather than taking the board down.
  return {
    async get(key) {
      try {
        const text = await blobs.get(key)
        return text ? decrypt(text) : null
      } catch (error) {
        console.error('Could not read from Blobs:', error.message)
        return memoryStore.get(key)
      }
    },
    async set(key, value) {
      await memoryStore.set(key, value)
      try {
        await blobs.set(key, encrypt(value))
      } catch (error) {
        console.error('Could not write to Blobs:', error.message)
      }
    },
  }
}
