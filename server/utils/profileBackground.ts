/** Reads the public cover image Steam uses for a profile background. */
export async function profileBackground(id: string): Promise<string | null> {
  try {
    const html = await $fetch<string>(`https://steamcommunity.com/profiles/${id}`, {
      query: { l: 'english' },
      headers: { 'User-Agent': 'Mozilla/5.0 SteamShelf/1.0' },
      responseType: 'text',
      timeout: 7000,
      retry: 0,
      redirect: 'error',
    })

    // Animated profile backgrounds expose their still image as the video poster.
    const animated = html.match(/<div[^>]*class=["'][^"']*profile_animated_background[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1]
    const poster = animated?.match(/\bposter=["']([^"']+)["']/i)?.[1]
    const styleImage = html.match(/(?:background-image\s*:\s*url\s*\(\s*["']?)(https:\/\/[^\s"')]+)(?:["']?\s*\))/i)?.[1]
    const candidate = poster || styleImage
    if (!candidate) return null

    const url = new URL(candidate)
    if (url.protocol !== 'https:' || !/(^|\.)steamstatic\.com$|(^|\.)steamuserimages-a\.akamaihd\.net$|(^|\.)steamuserimages\.akamaihd\.net$/i.test(url.hostname)) return null
    return url.toString()
  } catch {
    // A private profile, a temporary Steam failure, or markup changes should
    // not prevent the public library from loading.
    return null
  }
}
