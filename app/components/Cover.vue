<script setup lang="ts">
import { Gamepad2 } from '@lucide/vue'
import type { Game } from '~~/shared/types'
import { demo } from '~/data/demo'

const props = defineProps<{ game: Game, eager?: boolean }>()
const baseURL = useRuntimeConfig().app.baseURL
const sourceIndex = ref(0)
watch(() => props.game.id, () => { sourceIndex.value = 0 })

const sources = computed(() => {
  const id = props.game.id
  const local = demo.games.some(g => g.id === id)
  return [
    local ? `${baseURL}covers/${id}.jpg` : imageUrl(id, 'library_600x900'),
    imageUrl(id, 'header'),
  ]
})
</script>

<template>
  <span class="poster">
    <img v-if="sources[sourceIndex]" :key="game.id" :src="sources[sourceIndex]" :alt="game.name"
      :loading="eager ? 'eager' : 'lazy'" :class="{ landscape: sourceIndex === 1 }"
      width="300" height="450" @error="sourceIndex++">
    <span v-else class="missing-cover"><Gamepad2 />{{ game.name }}</span>
  </span>
</template>
