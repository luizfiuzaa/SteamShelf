<script setup lang="ts">
import { ExternalLink, LoaderCircle } from '@lucide/vue'
import type { Library } from '~~/shared/types'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '~/components/ui/dialog'

const props = defineProps<{ current: string }>()
const emit = defineEmits<{ connect: [value: Library], disconnect: [] }>()
const setup = useState('steam-setup', () => {
  const config = useRuntimeConfig()
  return { hasKey: Boolean(config.steamApiKey), auto: Boolean(config.steamProfile && config.steamApiKey) }
})
const open = ref(false)
const busy = ref(false)
const profile = ref('')
const apiKey = ref('')
const errorMessage = ref('')
let request: AbortController | undefined

watch(open, (value) => {
  if (value) {
    profile.value = props.current === 'demo' ? '' : props.current
  } else {
    apiKey.value = ''
    errorMessage.value = ''
    request?.abort()
  }
})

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
    emit('connect', library)
    open.value = false
  } catch (error) {
    if (request.signal.aborted) return
    errorMessage.value = (error as { data?: { message?: string } }).data?.message
      || 'Falha ao consultar a biblioteca. Verifique sua conexão.'
    open.value = true
  } finally {
    busy.value = false
    request = undefined
  }
}

onMounted(() => { if (setup.value.auto) loadLibrary(true) })
</script>

<template>
  <Dialog v-model:open="open">
    <DialogTrigger as-child>
      <Button class="connect" variant="outline" :disabled="busy">
        <LoaderCircle v-if="busy" class="animate-spin" /><SteamIcon v-else />
        {{ busy ? 'Consultando…' : current === 'demo' ? 'Conectar Steam' : 'Trocar perfil' }}
      </Button>
    </DialogTrigger>
    <DialogContent class="steam-modal">
      <DialogHeader>
        <DialogTitle>Consultar perfil da Steam</DialogTitle>
        <DialogDescription>Para ver todos os jogos, o perfil e os detalhes dos jogos precisam estar públicos.</DialogDescription>
      </DialogHeader>
      <form class="connect-form" @submit.prevent="loadLibrary()">
        <label for="steam-profile">SteamID64 ou link do perfil</label>
        <Input id="steam-profile" v-model="profile" required maxlength="256" placeholder="https://steamcommunity.com/id/seu-perfil" />
        <template v-if="!setup.hasKey">
          <label for="api-key">Chave da Steam Web API</label>
          <Input id="api-key" v-model="apiKey" required type="password" autocomplete="off" maxlength="32" placeholder="Chave de 32 caracteres" />
          <p class="help">A chave passa pelo servidor deste site apenas para a consulta. Use-a somente em uma instalação de confiança.</p>
          <a href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener noreferrer">Obter chave na Steam <ExternalLink /></a>
        </template>
        <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
        <Button type="submit" :disabled="busy"><LoaderCircle v-if="busy" class="animate-spin" /><SteamIcon v-else />
          {{ busy ? 'Consultando…' : 'Carregar biblioteca' }}
        </Button>
        <Button v-if="current !== 'demo'" type="button" variant="ghost" @click="emit('disconnect'); open = false">Voltar à demonstração</Button>
      </form>
    </DialogContent>
  </Dialog>
</template>
