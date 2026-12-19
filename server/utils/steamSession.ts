import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { Buffer } from 'node:buffer'

interface SteamSession {
  id: string
  key: string
}

export function validSessionSecret(secret: string) {
  return /^[a-f0-9]{64}$/i.test(secret)
}

function parseSession(value: string): SteamSession | null {
  const match = /^(\d{17}):([a-f0-9]{32})$/i.exec(value)
  return match ? { id: match[1]!, key: match[2]! } : null
}

export function encryptSession(session: SteamSession, secret: string) {
  if (!validSessionSecret(secret)) throw new Error('Invalid Steam session encryption secret')
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(secret, 'hex'), nonce, { authTagLength: 16 })
  const ciphertext = Buffer.concat([cipher.update(`${session.id}:${session.key}`, 'utf8'), cipher.final()])
  return ['v1', nonce.toString('base64url'), ciphertext.toString('base64url'), cipher.getAuthTag().toString('base64url')].join('.')
}

export function readSession(cookie: string, secret: string): (SteamSession & { legacy: boolean }) | null {
  if (!validSessionSecret(secret)) return null
  // Upgrade cookies written by the previous release on the next request.
  const legacy = parseSession(cookie)
  if (legacy) return { ...legacy, legacy: true }

  const parts = /^v1\.([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{67})\.([A-Za-z0-9_-]{22})$/.exec(cookie)
  if (!parts) return null
  try {
    const [, nonce, ciphertext, tag] = parts
    const decipher = createDecipheriv('aes-256-gcm', Buffer.from(secret, 'hex'), Buffer.from(nonce!, 'base64url'), { authTagLength: 16 })
    decipher.setAuthTag(Buffer.from(tag!, 'base64url'))
    const plaintext = Buffer.concat([decipher.update(Buffer.from(ciphertext!, 'base64url')), decipher.final()]).toString('utf8')
    const session = parseSession(plaintext)
    return session ? { ...session, legacy: false } : null
  } catch {
    return null
  }
}
