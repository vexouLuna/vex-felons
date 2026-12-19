<script setup lang="ts">
// A cat's portrait, square; a paw for one with no photos yet.
import type { Cat } from '@/lib/api'

defineProps<{ cat: Cat }>()
</script>

<template>
  <img v-if="cat.portrait" class="portrait" :src="cat.portrait.small_url" alt="" width="480" height="480" />
  <div v-else class="portrait none" aria-hidden="true">🐾</div>
</template>

<style scoped>
.portrait { display: block; width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; border-radius: var(--vx-radius); background: var(--vx-surface-2); }
.none { display: grid; place-items: center; font-size: 40px; opacity: 0.6; }
</style>
