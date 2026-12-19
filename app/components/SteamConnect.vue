<script setup lang="ts">
import { ExternalLink, LoaderCircle } from '@lucide/vue'
import type { Library } from '~~/shared/types'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'

const props = defineProps<{ current?: string, auto?: boolean }>()
const emit = defineEmits<{ connect: [value: Library], disconnect: [] }>()
const setup = useState('steam-setup', () => {
  const config = useRuntimeConfig()
  return { hasKey: Boolean(config.steamApiKey), auto: Boolean(config.steamProfile && config.steamApiKey) }
})
const busy = ref(false)
const profile = ref(props.current ?? '')
const apiKey = ref('')
const errorMessage = ref('')
let request: AbortController | undefined

onBeforeUnmount(() => request?.abort())

async function loadLibrary(auto = false) {
  if (busy.value) return
  busy.value = true
  errorMessage.value = ''
  request = new AbortController()
  try {
    const library = await $fetch<Library>('/api/library', {
      method: 'POST', signal: request.signal,
      body: auto ? {} : { profile: profile.value.trim(), key: apiKey.value.trim() || undefined },
    })
    apiKey.value = ''
    emit('connect', library)
  } catch (error) {
    if (request.signal.aborted) return
    errorMessage.value = (error as { data?: { message?: string } }).data?.message
      || 'Falha ao consultar a biblioteca. Verifique sua conexão.'
  } finally {
    busy.value = false
    request = undefined
  }
}

onMounted(() => { if (props.auto && setup.value.auto) loadLibrary(true) })
</script>

<template>
  <form class="connect-form" @submit.prevent="loadLibrary()">
    <label for="steam-profile">SteamID64 ou link do perfil</label>
    <Input id="steam-profile" v-model="profile" required maxlength="256" placeholder="steamcommunity.com/id/perfil" />
    <template v-if="!setup.hasKey">
      <label for="api-key">Chave da Steam Web API</label>
      <Input id="api-key" v-model="apiKey" required type="password" autocomplete="off" placeholder="Chave de 32 caracteres" />
      <p class="help">O servidor usa a chave apenas nesta consulta. O SteamShelf não a salva.</p>
      <a href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener noreferrer">Obter chave na Steam <ExternalLink /></a>
    </template>
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
    <Button type="submit" :disabled="busy"><LoaderCircle v-if="busy" class="animate-spin" /><SteamIcon v-else />
      {{ busy ? 'Consultando…' : 'Carregar biblioteca' }}
    </Button>
    <Button v-if="current" type="button" variant="ghost" @click="emit('disconnect')">Desconectar</Button>
  </form>
</template>
