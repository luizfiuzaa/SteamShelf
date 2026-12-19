import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { encryptSession, readSession } from '../server/utils/steamSession.ts'

const secret = randomBytes(32).toString('hex')
const session = { id: '76561198041914206', key: '0123456789abcdef0123456789abcdef' }

test('a chave e o perfil são criptografados com nonce aleatório e recuperados pelo servidor', () => {
  const cookie = encryptSession(session, secret)
  assert.ok(!cookie.includes(session.key))
  assert.ok(!cookie.includes(session.id))
  assert.notEqual(cookie, encryptSession(session, secret))
  assert.deepEqual(readSession(cookie, secret), { ...session, legacy: false })
})

test('rejeita segredo incorreto, cookie adulterado e configuração ausente', () => {
  const cookie = encryptSession(session, secret)
  const parts = cookie.split('.')
  parts[2] = (parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1)
  assert.equal(readSession(parts.join('.'), secret), null)
  assert.equal(readSession(cookie, randomBytes(32).toString('hex')), null)
  assert.equal(readSession(cookie, ''), null)
  assert.throws(() => encryptSession(session, ''))
})

test('reconhece o formato antigo para migrar ao atualizar a sessão', () => {
  const previous = `${session.id}:${session.key}`
  const migrated = readSession(previous, secret)
  assert.deepEqual(migrated, { ...session, legacy: true })
  assert.deepEqual(readSession(encryptSession(migrated, secret), secret), { ...session, legacy: false })
  assert.equal(readSession('invalid', secret), null)
})
