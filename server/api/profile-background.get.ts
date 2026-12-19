import type { ProfileBackground } from '../../shared/types'

interface EquippedItems {
  response?: {
    profile_background?: { image_large?: string, movie_webm?: string, movie_mp4?: string }
  }
}

const assets = 'https://shared.akamai.steamstatic.com/community_assets/images/'

function assetUrl(path: string | undefined, pattern: RegExp) {
  return path && pattern.test(path) ? assets + path : null
}

export default defineEventHandler(async (event): Promise<ProfileBackground> => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const { steamid } = getQuery(event)
  if (typeof steamid !== 'string' || !/^\d{17}$/.test(steamid)) {
    throw createError({ statusCode: 400, message: 'SteamID64 inválido.' })
  }

  let items: EquippedItems
  try {
    items = await $fetch<EquippedItems>('https://api.steampowered.com/IPlayerService/GetProfileItemsEquipped/v1/', {
      query: { steamid }, timeout: 8000, retry: 0, redirect: 'error',
    })
  } catch {
    throw createError({ statusCode: 502, message: 'Não foi possível consultar o fundo do perfil na Steam.' })
  }

  const equipped = items.response?.profile_background
  const background = assetUrl(equipped?.image_large, /^items\/\d+\/[a-z0-9_-]+\.(?:jpg|jpeg|png|webp|gif)$/i)
  const webm = assetUrl(equipped?.movie_webm, /^items\/\d+\/[a-z0-9_-]+\.webm$/i)
  const mp4 = assetUrl(equipped?.movie_mp4, /^items\/\d+\/[a-z0-9_-]+\.mp4$/i)
  return { background, video: webm || mp4 ? { webm, mp4 } : null }
})
