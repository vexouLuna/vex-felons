<script setup lang="ts">
// A cat, leading to its page: a small card or, with `wide` and room for it, a panel with its description.
import type { Cat } from '@/lib/api'
import CatPortrait from './CatPortrait.vue'
import FormattedText from './FormattedText.vue'

defineProps<{ cat: Cat; wide?: boolean }>()
</script>

<template>
  <RouterLink :to="`/cats/${cat.slug}`" class="cat vx-panel" :class="{ wide }">
    <CatPortrait class="face" :cat="cat" />
    <div class="about">
      <span class="name">{{ cat.name }}</span>
      <span class="vx-muted small">{{ [cat.age, `${cat.photos} ${cat.photos === 1 ? 'photo' : 'photos'}`].filter(Boolean).join(' · ') }}</span>
      <FormattedText v-if="wide && cat.description" class="description" :text="cat.description" plain-links />
    </div>
  </RouterLink>
</template>

<style scoped>
.cat { display: flex; flex-direction: column; gap: 10px; height: 100%; padding: 12px; color: inherit; text-decoration: none; }
.cat:hover { background-color: var(--vx-hover); }
.about { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.name { font-size: 16px; font-weight: 600; overflow-wrap: anywhere; }
.small { font-size: var(--vx-text-sm); }
.description { display: none; }
@media (min-width: 861px) {
  .wide { flex-direction: row; gap: 20px; padding: 16px; }
  .wide .face { flex: none; width: 200px; height: 200px; }
  .wide .name { font-size: 24px; }
  /* The whole text is on the cat's page. */
  .wide .description { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 6; line-clamp: 6; overflow: hidden; margin-top: 6px; line-height: 1.5; }
}
/* Headings no bigger than the cat's name. */
.description :deep(:is(h1, h2, h3)) { font-size: 1.15em; }
</style>
