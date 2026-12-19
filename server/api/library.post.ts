import type { Library } from '../../shared/types'
import { parseProfile } from '../utils/profile'
import { profileBackground } from '../utils/profileBackground'
import { steamError } from '../utils/steamError'

interface SteamGame {
  appid: number
  name?: string
  playtime_forever?: number
  rtime_last_played?: number
}
interface Player { steamid: string, personaname: string, avatarfull: string }

function fail(statusCode: number, message: string): never {
  throw createError({ statusCode, message })
}

async function steam<T>(method: string, key: string, query: Record<string, string | number>) {
  let data: { response?: T }
  try {
    data = await $fetch<{ response: T }>(`https://api.steampowered.com/${method}/`, {
      query, headers: { 'x-webapi-key': key }, timeout: 10000, retry: 0, redirect: 'error',
    })
  } catch (error) {
    fail(...steamError(error))
  }
  if (!data?.response) fail(502, 'A Steam retornou uma resposta inesperada. Tente novamente em instantes.')
  return data.response
}

export default defineEventHandler(async (event): Promise<Library> => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  if (getRequestHeader(event, 'content-type')?.split(';')[0] !== 'application/json') {
    fail(415, 'Envie os dados em JSON.')
  }
  const body = await readBody<{ profile?: unknown, key?: unknown }>(event)
  const config = useRuntimeConfig(event)
  const input = body?.profile ?? config.steamProfile
  const profile = typeof input === 'string' && parseProfile(input)
  if (!profile) fail(400, 'Informe um SteamID64 de 17 dígitos ou o link completo do perfil da Steam.')
  const key = config.steamApiKey.trim() || (typeof body?.key === 'string' && body.key.trim())
  if (!key || !/^[a-f0-9]{32}$/i.test(key)) fail(400, 'A chave Web API da Steam deve ter 32 caracteres hexadecimais.')

  let id = profile.id
  if (profile.slug) {
    const result = await steam<{ steamid?: string }>('ISteamUser/ResolveVanityURL/v1', key, { vanityurl: profile.slug })
    id = result.steamid
  }
  if (!id) fail(404, 'Perfil não encontrado. Confira o link da Steam.')

  const [summary, owned, background] = await Promise.all([
    steam<{ players: Player[] }>('ISteamUser/GetPlayerSummaries/v2', key, { steamids: id }),
    steam<{ game_count?: number, games?: SteamGame[] }>('IPlayerService/GetOwnedGames/v1', key, {
      steamid: id, include_appinfo: 1, include_played_free_games: 1,
    }),
    profileBackground(id),
  ])
  const player = summary.players?.[0]
  if (!player) fail(404, 'A Steam não encontrou esse perfil. Confira o SteamID64.')
  if (!owned.games && owned.game_count !== 0) {
    fail(403, 'Biblioteca indisponível. Confira se o perfil e os detalhes dos jogos estão públicos na Steam.')
  }
  if (owned.games?.some(game => typeof game.playtime_forever !== 'number')) {
    fail(403, 'A Steam ocultou o tempo de jogo. Torne as horas jogadas públicas para usar os filtros.')
  }
  return {
    profile: { id: player.steamid, name: player.personaname, avatar: player.avatarfull, background },
    games: (owned.games ?? []).map(game => ({
      id: game.appid, name: game.name || `App ${game.appid}`,
      minutes: game.playtime_forever!, lastPlayed: game.rtime_last_played || 0,
    })),
  }
})
