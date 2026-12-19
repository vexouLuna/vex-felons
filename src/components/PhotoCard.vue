<script setup lang="ts">
// One photo in the album: the picture whole, never cropped, then its day, cats, likes and comments.
import { VxIcon, VxLikeButton } from '@vex/ui'
import { computed } from 'vue'
import { describe, names, showDay } from '@/lib/album'
import type { Photo } from '@/lib/api'
import { social } from '@/lib/access'
import { likes } from '@/lib/session'

const props = defineProps<{ photo: Photo; liked: boolean }>()

const ratio = computed(() => props.photo.width / props.photo.height)
const state = computed({
  get: () => likes.get(props.photo.id) ?? { likes: props.photo.likes ?? 0, liked: props.liked },
  set: (v) => likes.set(props.photo.id, v),
})
</script>

<template>
  <li class="card" :style="{ '--ratio': ratio }">
    <RouterLink :to="`/p/${photo.id}`" class="pic">
      <img :src="photo.small_url" :alt="describe(photo)" :width="photo.width" :height="photo.height" loading="lazy" decoding="async" />
    </RouterLink>
    <div class="about">
      <span class="day">{{ showDay(photo.taken_on) }}</span>
      <span class="cats">{{ names(photo.cats) }}</span>
    </div>
    <div v-if="social.enabled" class="social">
      <VxLikeButton v-model="state" size="sm" :what="describe(photo)" :send="(on) => social.like(String(photo.id), on)" />
      <RouterLink v-if="photo.comments" :to="`/p/${photo.id}#comments`" class="comments" :aria-label="`${photo.comments} ${photo.comments === 1 ? 'comment' : 'comments'}`">
        <VxIcon name="chat" :size="14" />{{ photo.comments }}
      </RouterLink>
    </div>
  </li>
</template>

<style scoped>
/* Rows of equal height: every card's width follows its picture's shape, and they grow together to fill the row. */
.card { flex: var(--ratio) 1 calc(var(--ratio) * var(--row-height)); min-width: 120px; max-width: 100%; }
.pic { display: block; border-radius: var(--vx-radius); overflow: hidden; background: var(--vx-surface-2); }
.pic img { display: block; width: 100%; height: auto; }
.pic:focus-visible { outline: 2px solid var(--vx-ring); outline-offset: 2px; }
.about { display: flex; flex-wrap: wrap; gap: 0 8px; margin-top: 6px; font-size: var(--vx-text-sm); }
.day { color: var(--vx-muted); }
.cats { overflow-wrap: anywhere; }
.social { display: flex; align-items: center; gap: 4px; margin-left: -8px; }
.comments { display: inline-flex; align-items: center; gap: 5px; height: var(--vx-ctl-sm); padding: 0 8px; color: var(--vx-muted); font-size: var(--vx-text-sm); text-decoration: none; }
.comments:hover { color: var(--vx-ink); }
</style>
