<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import type { ProfileBackground } from '~~/shared/types'

defineProps<{ video: NonNullable<ProfileBackground['video']> }>()
const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
const playing = ref(false)
</script>

<template>
  <video v-if="!reducedMotion" class="profile-video" :class="{ playing }" autoplay muted loop playsinline aria-hidden="true"
    @playing="playing = true" @error="playing = false">
    <source v-if="video.webm" :src="video.webm" type="video/webm">
    <source v-if="video.mp4" :src="video.mp4" type="video/mp4">
  </video>
</template>
