import test from 'node:test'
import assert from 'node:assert/strict'
import { steamError } from '../server/utils/steamError.ts'

test('distingue falhas de rede do servidor dos erros enviados pela Steam', () => {
  for (const code of ['EACCES', 'EPERM', 'ENOTFOUND', 'EAI_AGAIN']) {
    const [status, message] = steamError({ cause: { cause: { code } } })
    assert.equal(status, 503)
    assert.match(message, ['ENOTFOUND', 'EAI_AGAIN'].includes(code) ? /DNS/ : /permissão/)
  }
  assert.equal(steamError({ cause: { name: 'TimeoutError' } })[0], 504)
  assert.equal(steamError({ cause: { code: 'UND_ERR_CONNECT_TIMEOUT' } })[0], 504)
  for (const status of [401, 403]) assert.equal(steamError({ status })[0], 401)
  assert.equal(steamError({ status: 429 })[0], 429)
  assert.equal(steamError({ status: 503 })[0], 502)
})

test('a mensagem pública não inclui informações da requisição', () => {
  const [status, message] = steamError(new Error('chave-secreta'))
  assert.equal(status, 502)
  assert.doesNotMatch(message, /chave-secreta/)
})
