<script setup lang="ts">
import {
  ArrowDownUp, ArrowUpRight, Check, ChevronDown, Clock3, Download, FileJson,
  FileText, Gamepad2, Heart, LayoutGrid, LibraryBig, List, Moon, Search, SearchX,
  Shuffle, Sun, X, CircleDashed, RefreshCw,
} from '@lucide/vue'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '~/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '~/components/ui/dropdown-menu'
import type { Game, Library, ProfileBackground } from '~~/shared/types'
import type { Filters, Sort, Status } from '~/utils/library'

const config = useRuntimeConfig()
const baseURL = config.app.baseURL
useState('steam-setup', () => ({ hasKey: Boolean(config.steamApiKey), auto: Boolean(config.steamProfile && config.steamApiKey) }))
useHead({
  link: [{ rel: 'icon', type: 'image/svg+xml', href: baseURL + 'mark.svg' }],
  meta: [{ property: 'og:image', content: baseURL + 'sunset.webp' }],
})
const library = shallowRef<Library>()
const profile = computed(() => library.value?.profile)
const background = ref<string | null>(null)
const backgroundVideo = ref<ProfileBackground['video']>(null)
const profileInput = ref('')
const ready = ref(false)
const refreshing = ref(false)
const disconnecting = ref(false)
const refreshError = ref('')
const cacheKey = 'steamshelf:library:v1'
const refreshInterval = 5 * 60 * 1000
let refreshRequest: AbortController | undefined
let refreshTimer: ReturnType<typeof setInterval> | undefined
let lastRefresh = 0

interface CachedLibrary {
  library: Library
  input: string
  background: string | null
  backgroundVideo?: ProfileBackground['video']
}

function persist() {
  if (!library.value) return
  try {
    localStorage.setItem(cacheKey, JSON.stringify({ library: library.value, input: profileInput.value, background: background.value, backgroundVideo: backgroundVideo.value }))
  } catch { /* O navegador pode bloquear ou limitar o armazenamento local. */ }
}

const profileStyle = computed(() => background.value
  ? { '--profile-background': `url("${background.value}")` }
  : {})
watch(library, async (next, _, onCleanup) => {
  if (!next) return
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  try {
    const result = await $fetch<ProfileBackground>('/api/profile-background', {
      query: { steamid: next.profile.id }, signal: controller.signal,
    })
    if (!controller.signal.aborted) {
      background.value = result.background
      backgroundVideo.value = result.video ?? null
      persist()
    }
  } catch { /* A biblioteca continua disponível se a Steam não retornar o fundo. */ }
})
const changingProfile = ref(false)
const autoConnect = ref(true)
const favorites = ref(new Set<number>())
const avatarMissing = ref(false)
const light = ref(false)
const list = ref(false)
const statuses: Status[] = ['Todos', 'Não jogados', 'Jogados']
const sorts: Sort[] = ['Ordem padrão', 'Nome (A–Z)', 'Nome (Z–A)', 'Mais jogados', 'Menos jogados', 'Última vez jogado']
const filters = reactive<Filters>({ status: 'Todos', query: '', sort: 'Ordem padrão', favorites: false })
const selected = ref<Game>()
const drawn = ref(false)
const modalOpen = ref(false)
const limit = ref(36)
const results = computed(() => filterGames(library.value?.games ?? [], filters, favorites.value))
watch(results, () => { limit.value = 36 })
const stats = computed(() => {
  const games = library.value?.games ?? []
  return [
    { label: 'Total de jogos', icon: Gamepad2, value: games.length },
    { label: 'Não jogados', icon: CircleDashed, value: games.filter(g => !g.minutes).length },
    { label: 'Horas jogadas', icon: Clock3, value: Math.round(games.reduce((sum, game) => sum + game.minutes, 0) / 60) },
  ]
})

function clearFilters() {
  filters.query = ''
  filters.status = 'Todos'
}
function switchPage(showFavorites: boolean) {
  if (filters.favorites !== showFavorites) clearFilters()
  filters.favorites = showFavorites
}
function connect(next: Library, input = next.profile.id, cachedBackground: string | null = null, cachedVideo: ProfileBackground['video'] = null) {
  const switched = profile.value?.id !== next.profile.id
  changingProfile.value = false
  if (switched) {
    background.value = cachedBackground
    backgroundVideo.value = cachedVideo
  }
  profileInput.value = input
  library.value = next
  lastRefresh = Date.now()
  refreshError.value = ''
  avatarMissing.value = false
  persist()
  if (!switched) return
  selected.value = undefined
  modalOpen.value = false
  clearFilters()
  filters.favorites = false
  filters.sort = 'Ordem padrão'
  favorites.value = new Set()
  try {
    const ids = JSON.parse(localStorage.getItem('favorites:' + next.profile.id) || '[]')
    if (Array.isArray(ids)) favorites.value = new Set(ids)
  } catch { /* O navegador pode bloquear o armazenamento local. */ }
}
async function refresh() {
  if (!profile.value || refreshing.value || changingProfile.value || disconnecting.value) return
  const current = profile.value.id
  const controller = new AbortController()
  refreshRequest = controller
  refreshing.value = true
  refreshError.value = ''
  lastRefresh = Date.now()
  try {
    const next = await $fetch<Library>('/api/library', {
      method: 'POST', signal: controller.signal,
      body: { profile: current, reuseKey: true },
    })
    if (!controller.signal.aborted && profile.value?.id === current) connect(next, profileInput.value)
  } catch {
    if (!controller.signal.aborted) refreshError.value = 'Não foi possível atualizar. A biblioteca salva continua disponível. Confira a chave em Trocar perfil ou tente novamente.'
  } finally {
    if (refreshRequest === controller) {
      refreshing.value = false
      refreshRequest = undefined
    }
  }
}

watch(changingProfile, open => { if (open) refreshRequest?.abort() })

async function disconnect() {
  if (disconnecting.value) return
  disconnecting.value = true
  refreshRequest?.abort()
  try {
    await $fetch('/api/disconnect', { method: 'POST' })
  } catch {
    refreshError.value = 'Não foi possível desconectar. Tente novamente.'
    return
  } finally {
    disconnecting.value = false
  }
  autoConnect.value = false
  changingProfile.value = false
  library.value = undefined
  profileInput.value = ''
  background.value = null
  backgroundVideo.value = null
  refreshError.value = ''
  selected.value = undefined
  favorites.value.clear()
  try { localStorage.removeItem(cacheKey) } catch {}
}
function toggleFavorite(id: number) {
  if (!profile.value) return
  if (!favorites.value.delete(id)) favorites.value.add(id)
  try {
    localStorage.setItem('favorites:' + profile.value.id, JSON.stringify([...favorites.value]))
  } catch { /* Os favoritos continuam disponíveis nesta sessão. */ }
}
function refreshWhenVisible() {
  if (!document.hidden && Date.now() - lastRefresh >= refreshInterval) void refresh()
}

onMounted(() => {
  try { light.value = localStorage.getItem('theme') === 'light' } catch {}
  try {
    const cached: CachedLibrary | null = JSON.parse(localStorage.getItem(cacheKey) || 'null')
    if (cached && /^\d{17}$/.test(cached.library?.profile?.id) && Array.isArray(cached.library.games)) {
      connect(cached.library, cached.input || cached.library.profile.id, cached.background, cached.backgroundVideo ?? null)
      void refresh()
    }
  } catch { /* Um cache inválido será substituído na próxima consulta. */ }
  ready.value = true
  refreshTimer = setInterval(refreshWhenVisible, refreshInterval)
  document.addEventListener('visibilitychange', refreshWhenVisible)
})
onBeforeUnmount(() => {
  refreshRequest?.abort()
  clearInterval(refreshTimer)
  document.removeEventListener('visibilitychange', refreshWhenVisible)
})
watch(light, value => {
  document.documentElement.classList.toggle('light', value)
  try { localStorage.setItem('theme', value ? 'light' : 'dark') } catch {}
})

function show(game?: Game) {
  drawn.value = !game
  selected.value = game ?? drawGame(results.value, modalOpen.value ? selected.value : undefined)
  modalOpen.value = Boolean(selected.value)
}
function download(format: 'json' | 'md') {
  if (!profile.value) return
  const content = serialize(format, profile.value, results.value, filters)
  const type = format === 'json' ? 'application/json' : 'text/markdown'
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }))
  link.download = `steam-${profile.value.id}.${format}`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
</script>

<template>
  <a v-if="library" class="skip" href="#biblioteca">Ir para os jogos</a>
  <header class="top">
    <div class="wrap bar">
      <div class="brand"><img :src="baseURL + 'mark.svg'" alt="" width="36" height="32"><span>Steam<b>Shelf</b></span></div>
      <nav v-if="library" aria-label="Coleção">
        <button :aria-pressed="!filters.favorites" @click="switchPage(false)"><LibraryBig />Biblioteca</button>
        <button :aria-pressed="filters.favorites" @click="switchPage(true)"><Heart />Favoritos</button>
      </nav>
      <div class="account">
        <button v-if="profile" class="theme" :aria-label="refreshing ? 'Atualizando biblioteca' : 'Atualizar biblioteca'" title="Atualizar biblioteca" :disabled="refreshing || disconnecting" @click="refresh">
          <RefreshCw :class="{ 'animate-spin': refreshing }" />
        </button>
        <button class="theme" :aria-label="light ? 'Ativar tema escuro' : 'Ativar tema claro'" @click="light = !light">
          <Moon v-if="light" /><Sun v-else />
        </button>
        <Dialog v-if="profile" v-model:open="changingProfile">
          <DialogTrigger as-child>
            <Button class="connect" variant="outline"><SteamIcon />Trocar perfil</Button>
          </DialogTrigger>
          <DialogContent class="steam-modal">
            <DialogTitle>Trocar perfil</DialogTitle>
            <DialogDescription>Consulte outra biblioteca ou atualize os dados do perfil atual.</DialogDescription>
            <SteamConnect :current="profile.id" :current-input="profileInput" :disconnecting="disconnecting" @connect="connect" @disconnect="disconnect" />
            <p v-if="refreshError" class="help" role="alert">{{ refreshError }}</p>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  </header>

  <main v-if="!library || !profile" class="wrap welcome">
    <section class="login-panel">
      <div class="login-art"></div>
      <div class="login-body">
        <h1>Sua biblioteca Steam</h1>
        <p>Consulte seus jogos, sorteie o próximo e exporte sua lista. O perfil e os detalhes dos jogos devem estar públicos.</p>
        <SteamConnect v-if="ready" :auto="autoConnect" @connect="connect" />
      </div>
    </section>
  </main>
  <main v-else class="wrap">
    <p v-if="refreshError && !changingProfile" class="help" role="status">{{ refreshError }}</p>
    <section class="profile" :style="profileStyle" aria-label="Perfil da Steam" data-enter>
      <ProfileBackgroundVideo v-if="backgroundVideo" :key="`${backgroundVideo.webm}:${backgroundVideo.mp4}`" :video="backgroundVideo" />
      <div class="avatar">
        <img v-if="!avatarMissing" :src="profile.avatar" :alt="'Avatar de ' + profile.name" @error="avatarMissing = true">
        <Gamepad2 v-else />
      </div>
      <div class="details">
        <div class="identity">
          <strong :title="profile.name">{{ profile.name }}</strong>
          <a :href="'https://steamcommunity.com/profiles/' + profile.id" target="_blank" rel="noopener noreferrer">
            <SteamIcon />Ver perfil <ArrowUpRight />
          </a>
        </div>
        <dl class="stats">
          <div v-for="stat in stats" :key="stat.label">
            <dt>{{ stat.label }}</dt>
            <dd><component :is="stat.icon" />{{ integer(stat.value) }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <section id="biblioteca" aria-labelledby="title">
      <div class="heading">
        <h1 id="title">{{ filters.favorites ? 'Favoritos' : 'Minha biblioteca' }} <span aria-live="polite">{{ integer(results.length) }}</span></h1>
        <div class="actions">
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="outline" :disabled="!results.length"><Download />Exportar<ChevronDown class="chevron" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem @select="download('md')"><FileText />Markdown (.md)</DropdownMenuItem>
              <DropdownMenuItem @select="download('json')"><FileJson />JSON (.json)</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button :disabled="!results.length" @click="show()"><Shuffle />Jogo aleatório</Button>
        </div>
      </div>

      <div class="toolbar">
        <div class="search">
          <Search />
          <Input id="search" v-model="filters.query" placeholder=" " @keydown.esc="filters.query = ''" />
          <label for="search">Buscar jogo</label>
          <button v-if="filters.query" aria-label="Limpar busca" @click="filters.query = ''"><X /></button>
        </div>
        <div class="statuses" role="group" aria-label="Filtrar por tempo de jogo">
          <button v-for="status in statuses" :key="status" :aria-pressed="filters.status === status"
            @click="filters.status = status">{{ status }}</button>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="outline" class="sort" :title="filters.sort" :class="{ sorted: filters.sort !== sorts[0] }" aria-label="Ordenar jogos">
              <ArrowDownUp /><span>{{ filters.sort === 'Ordem padrão' ? 'Ordenar' : filters.sort }}</span><ChevronDown class="chevron" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem v-for="sort in sorts" :key="sort" @select="filters.sort = sort">
              {{ sort }} <Check v-if="filters.sort === sort" class="ml-auto" />
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <div class="views" role="group" aria-label="Visualização">
          <button :aria-pressed="!list" aria-label="Ver em grade" @click="list = false"><LayoutGrid /></button>
          <button :aria-pressed="list" aria-label="Ver em lista" @click="list = true"><List /></button>
        </div>
      </div>

      <div v-if="!results.length" class="empty">
        <SearchX />
        <h2>{{ !library.games.length ? 'Biblioteca vazia' : filters.favorites && !favorites.size ? 'Nenhum favorito ainda' : 'Nenhum jogo encontrado' }}</h2>
        <p v-if="!library.games.length">A Steam não retornou jogos para este perfil.</p>
        <template v-else-if="filters.favorites && !favorites.size">
          <p>Marque o coração nos jogos que quiser guardar aqui.</p>
          <Button variant="outline" @click="switchPage(false)">Ver biblioteca</Button>
        </template>
        <Button v-else variant="outline" @click="clearFilters">Limpar filtros</Button>
      </div>
      <ul v-else class="games" :class="{ list }">
        <li v-for="(game, index) in results.slice(0, limit)" :key="game.id" class="game">
          <button class="open-game" :aria-label="'Ver detalhes de ' + game.name" @click="show(game)">
            <Cover :game="game" :eager="index < 12" />
            <span class="info">
              <strong :title="game.name">{{ game.name }}</strong>
              <span v-if="game.minutes" class="played"><Clock3 />{{ duration(game.minutes) }}</span>
              <span v-else class="unplayed"><i />Não jogado</span>
            </span>
          </button>
          <button class="heart" :aria-label="'Favoritar ' + game.name" :aria-pressed="favorites.has(game.id)" @click="toggleFavorite(game.id)">
            <Heart :fill="favorites.has(game.id) ? 'currentColor' : 'none'" />
          </button>
        </li>
      </ul>
      <Button v-if="results.length > limit" class="more" variant="outline" @click="limit += 36">Carregar mais jogos</Button>
    </section>
  </main>

  <Dialog v-model:open="modalOpen">
    <DialogContent v-if="selected" class="game-modal">
      <span class="modal-label"><Shuffle v-if="drawn" /><Gamepad2 v-else />{{ drawn ? 'Jogo sorteado' : 'Detalhes do jogo' }}</span>
      <Cover :key="selected.id" :game="selected" eager />
      <DialogTitle>{{ selected.name }}</DialogTitle>
      <DialogDescription><Clock3 />{{ duration(selected.minutes) }}{{ selected.minutes ? ' de jogo' : '' }}</DialogDescription>
      <div class="modal-actions">
        <Button v-if="drawn" variant="outline" :disabled="results.length < 2" @click="show()"><Shuffle />Sortear outro</Button>
        <Button v-else variant="outline" :aria-pressed="favorites.has(selected.id)" @click="toggleFavorite(selected.id)">
          <Heart :fill="favorites.has(selected.id) ? 'currentColor' : 'none'" />{{ favorites.has(selected.id) ? 'Favoritado' : 'Favoritar' }}
        </Button>
        <Button as-child><a :href="storeUrl(selected.id)" target="_blank" rel="noopener noreferrer"><SteamIcon />Ver na Steam</a></Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
