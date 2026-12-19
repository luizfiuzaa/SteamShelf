export function parseProfile(input: string) {
  const value = input.trim()
  if (/^\d{17}$/.test(value)) return { id: value }
  const match = value.match(/^(?:https?:\/\/)?steamcommunity\.com\/(profiles|id)\/([\w-]{2,64})\/?(?:[?#].*)?$/i)
  if (!match) return null
  const [, type, slug] = match
  if (type?.toLowerCase() === 'id') return { slug: slug! }
  return /^\d{17}$/.test(slug!) ? { id: slug! } : null
}
