import type { Game, Library } from '../../shared/types'

export type Status = 'Todos' | 'Não jogados' | 'Jogados'
export type Sort = 'Ordem padrão' | 'Nome (A–Z)' | 'Nome (Z–A)' | 'Mais jogados' | 'Menos jogados' | 'Última vez jogado'
export type Filters = { status: Status, query: string, sort: Sort, favorites: boolean }

const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const title = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' })

export function filterGames(games: Game[], filters: Filters, favorites: Set<number>) {
  const search = normalize(filters.query.trim())
  const result = games.filter(game => {
    if (filters.favorites && !favorites.has(game.id)) return false
    if (filters.status === 'Não jogados' && game.minutes !== 0) return false
    if (filters.status === 'Jogados' && !game.minutes) return false
    return !search || normalize(game.name).includes(search)
  })
  switch (filters.sort) {
    case 'Mais jogados': return result.sort((a, b) => b.minutes - a.minutes)
    case 'Menos jogados': return result.sort((a, b) => a.minutes - b.minutes)
    case 'Última vez jogado': return result.sort((a, b) => b.lastPlayed - a.lastPlayed)
    case 'Nome (A–Z)': return result.sort((a, b) => title.compare(a.name, b.name))
    case 'Nome (Z–A)': return result.sort((a, b) => title.compare(b.name, a.name))
    default: return result
  }
}

export function drawGame(games: Game[], previous?: Game) {
  const choices = previous && games.length > 1 ? games.filter(g => g.id !== previous.id) : games
  return choices[Math.floor(Math.random() * choices.length)]
}

export const storeUrl = (id: number) => `https://store.steampowered.com/app/${id}/`
export const imageUrl = (id: number, file: string) => `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${id}/${file}.jpg`
export const integer = (num: number) => num.toLocaleString('pt-BR')

export function duration(minutes: number) {
  if (!minutes) return 'Não jogado'
  if (minutes < 60) return minutes + ' min'
  return (minutes / 60).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' h'
}

function markdownText(value: string) {
  return value.replace(/[\n\r]+/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/[\\|`*_\[\]~]/g, '\\$&')
}

export function serialize(format: 'md' | 'json', profile: Library['profile'], games: Game[], filters: Filters) {
  if (format === 'json') {
    return JSON.stringify({
      profile, filters, games: games.map(game => ({ ...game, url: storeUrl(game.id) })),
    }, null, 2)
  }
  const context = [
    filters.favorites ? 'Favoritos' : 'Biblioteca', filters.status, filters.sort,
    filters.query.trim() ? 'Busca por “' + markdownText(filters.query.trim()) + '”' : '',
  ].filter(Boolean).join(' · ')
  return [
    '# Jogos de ' + markdownText(profile.name), '', context, '',
    '| Jogo | Tempo de jogo |', '| --- | ---: |',
    ...games.map(g => `| [${markdownText(g.name)}](${storeUrl(g.id)}) | ${duration(g.minutes)} |`), '',
  ].join('\n')
}
