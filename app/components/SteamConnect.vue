<script setup lang="ts">
import { ExternalLink, LoaderCircle } from '@lucide/vue'
import type { Library } from '~~/shared/types'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'

const props = defineProps<{ current?: string, currentInput?: string, auto?: boolean, disconnecting?: boolean }>()
const emit = defineEmits<{ connect: [value: Library, input: string], disconnect: [] }>()
const setup = useState('steam-setup', () => {
  const config = useRuntimeConfig()
  return { hasKey: Boolean(config.steamApiKey), auto: Boolean(config.steamProfile && config.steamApiKey) }
})
const busy = ref(false)
const profile = ref(props.currentInput ?? props.current ?? '')
const apiKey = ref('')
const sameProfile = computed(() => Boolean(props.current && (profile.value.trim() === props.current || profile.value.trim() === props.currentInput)))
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
      body: auto ? {} : {
        profile: sameProfile.value && !apiKey.value.trim() ? props.current : profile.value.trim(),
        key: apiKey.value.trim() || undefined,
        reuseKey: sameProfile.value,
      },
    })
    apiKey.value = ''
    emit('connect', library, profile.value.trim() || library.profile.id)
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
      <Input id="api-key" v-model="apiKey" :required="!sameProfile" type="password" autocomplete="off" :placeholder="sameProfile ? 'Manter a chave salva ou inserir outra' : 'Chave de 32 caracteres'" />
      <p class="help">A chave fica salva criptografada neste navegador até você trocar de conta ou desconectar.</p>
      <a href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener noreferrer">Obter chave na Steam <ExternalLink /></a>
    </template>
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
    <Button type="submit" :disabled="busy || disconnecting"><LoaderCircle v-if="busy" class="animate-spin" /><SteamIcon v-else />
      {{ busy ? 'Consultando…' : sameProfile ? 'Atualizar biblioteca' : 'Carregar biblioteca' }}
    </Button>
    <Button v-if="current" type="button" variant="ghost" :disabled="busy || disconnecting" @click="emit('disconnect')">Desconectar</Button>
  </form>
</template>
