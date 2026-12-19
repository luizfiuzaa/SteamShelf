interface EquippedItems {
  response?: {
    profile_background?: { image_large?: string }
  }
}

export default defineEventHandler(async (event) => {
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

  const image = items.response?.profile_background?.image_large
  const background = image && /^items\/\d+\/[a-z0-9_-]+\.(?:jpg|jpeg|png|webp|gif)$/i.test(image)
    ? `https://shared.akamai.steamstatic.com/community_assets/images/${image}`
    : null
  return { background }
})
