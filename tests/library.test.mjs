import test from 'node:test'
import assert from 'node:assert/strict'
import { parseProfile } from '../server/utils/profile.ts'
import { drawGame, filterGames, serialize } from '../app/utils/library.ts'

const games = [
  { id: 3, name: 'Café', minutes: 0, lastPlayed: 0 },
  { id: 1, name: 'Alpha', minutes: 1, lastPlayed: 10 },
  { id: 2, name: 'Beta | [beta]', minutes: 0, lastPlayed: 0 },
]
const filters = { query: '', status: 'Não jogados', sort: 'Nome (A–Z)', favorites: false }
const profile = { id: 'demo', name: 'Tester', avatar: '' }

test('SteamID64, URLs de perfil e entradas inválidas', () => {
  const id = '76561198000000000'
  assert.deepEqual(parseProfile(id), { id })
  assert.deepEqual(parseProfile('https://steamcommunity.com/profiles/' + id + '/'), { id })
  assert.deepEqual(parseProfile('steamcommunity.com/id/um-perfil/?l=portuguese'), { slug: 'um-perfil' })
  for (const input of ['https://example.org/id/test', 'abc', '123', 'steamcommunity.com/profiles/abc']) {
    assert.equal(parseProfile(input), null)
  }
})

test('zero minutos, busca sem acento, favoritos e ordenação sem alterar a biblioteca', () => {
  const favorite = new Set([3])
  const select = changes => filterGames(games, { ...filters, ...changes }, favorite).map(g => g.id)
  assert.deepEqual(select({}), [2, 3])
  assert.deepEqual(select({ query: ' CAFE ' }), [3])
  assert.deepEqual(select({ favorites: true }), [3])
  assert.deepEqual(select({ status: 'Jogados' }), [1])
  assert.deepEqual(games.map(g => g.id), [3, 1, 2])
})

test('o sorteio usa o filtro e só repete se não houver alternativa', () => {
  const result = filterGames(games, filters, new Set())
  assert.equal(drawGame(result, games[0]), games[2])
  assert.equal(drawGame([games[0]], games[0]), games[0])
  assert.equal(drawGame([]), undefined)
})

test('os dois arquivos contêm os mesmos jogos na ordem escolhida', () => {
  const result = filterGames(games, filters, new Set())
  const json = JSON.parse(serialize('json', profile, result, filters))
  assert.deepEqual(json.games.map(g => g.id), [2, 3])
  const md = serialize('md', profile, result, filters)
  assert.ok(md.includes('Beta \\| \\[beta\\]'))
  assert.ok(md.indexOf('/app/2/') < md.indexOf('/app/3/'))
  assert.ok(!md.includes('Alpha'))
})
