<script setup lang="ts">
// One photo: its address is the link people share.
import { siteInfo, VxButton, VxChip, VxComments, VxIcon, VxLikeButton, VxLoadState, VxSkeleton } from '@vex/ui'
import { useResource, useToast } from '@vex/ui/utils'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import PhotoEditor from '@/components/PhotoEditor.vue'
import { describe, names, showDay, showUploaded } from '@/lib/album'
import { can, social } from '@/lib/access'
import { ApiError, getPhoto } from '@/lib/api'
import { account, likes } from '@/lib/session'
import NotFoundPage from './NotFoundPage.vue'

const props = defineProps<{ id: string }>()
const router = useRouter()
const { show } = useToast()

const { data: photo, error, reload } = useResource((signal) => getPhoto(props.id, signal), { source: () => props.id })
const missing = computed(() => error.value instanceof ApiError && [404, 422].includes(error.value.status))
watch(photo, (p) => p && (document.title = `${names(p.cats) || showDay(p.taken_on)} · ${siteInfo('cats').host}`))

// vex-auth's own numbers: the ones that come with the photo can be some seconds old, and don't say who liked it.
watch(
  [() => props.id, () => account.ready.value, () => account.user.value?.id],
  async ([id, ready]) => {
    if (!ready || !social.enabled || !/^\d+$/.test(id)) return
    try {
      const { likes: n, liked } = await social.item(id)
      likes.set(Number(id), { likes: n, liked })
    } catch {
      // The photo's own number stays.
    }
  },
  { immediate: true },
)
const state = computed({
  get: () => likes.get(Number(props.id)) ?? { likes: photo.value?.likes ?? 0, liked: false },
  set: (v) => likes.set(Number(props.id), v),
})

async function copyLink() {
  try {
    await navigator.clipboard.writeText(`${location.origin}/p/${props.id}`)
    show('Link copied')
  } catch {
    show("Couldn't copy. The link is in the address bar.", { kind: 'error' })
  }
}

// ← and → go through the photos, unless something on the page uses them.
function onKey(e: KeyboardEvent) {
  const to = e.key === 'ArrowLeft' ? photo.value?.newer_id : e.key === 'ArrowRight' ? photo.value?.older_id : null
  if (!to || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || editing.value) return
  if ((e.target as Element).closest?.('input, textarea, [role="combobox"], [role="dialog"]')) return
  void router.replace(`/p/${to}`)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

const editing = ref(false)
const mayEdit = computed(() => can.value.owner || (can.value.upload && photo.value?.added_by?.id === account.user.value?.id))
</script>

<template>
  <NotFoundPage v-if="missing" title="No such photo" text="It may have been deleted." />
  <VxLoadState v-else :data="photo" :error="error" :stale="!!photo" :loading="!photo" error-title="Couldn't load the photo" @retry="reload">
    <template #loading><VxSkeleton h="60vh" /></template>
    <template #default="{ data }">
      <article class="photo">
        <div class="picture">
          <img :key="data.id" :src="data.url" :alt="describe(data)" :width="data.width" :height="data.height" :style="{ '--ratio': data.width / data.height }" />
        </div>
        <div class="side">
          <nav class="row" aria-label="Photos by day">
            <VxButton :to="data.newer_id ? `/p/${data.newer_id}` : undefined" :disabled="!data.newer_id">← Newer</VxButton>
            <VxButton :to="data.older_id ? `/p/${data.older_id}` : undefined" :disabled="!data.older_id">Older →</VxButton>
          </nav>
          <h1 class="day">{{ showDay(data.taken_on) }}</h1>
          <p class="vx-muted uploaded">
            Uploaded <template v-if="data.added_by">by <a :href="`https://www.twitch.tv/${data.added_by.login}`" target="_blank" rel="noopener">{{ data.added_by.display_name }}</a></template>
            on <time :datetime="data.created_at" :title="new Date(data.created_at).toLocaleString()">{{ showUploaded(data.created_at) }}</time>
          </p>
          <p v-if="data.text" class="prose">{{ data.text }}</p>
          <div v-if="data.cats.length" class="row" role="group" aria-label="Cats in this photo">
            <RouterLink v-for="c in data.cats" :key="c.id" :to="`/cats/${c.slug}`" class="cat"><VxChip tone="accent">{{ c.name }}</VxChip></RouterLink>
          </div>
          <div class="row">
            <VxLikeButton v-if="social.enabled" v-model="state" what="this photo" :send="(on) => social.like(id, on)" />
            <VxButton @click="copyLink"><VxIcon name="copy" :size="16" />Copy link</VxButton>
            <VxButton v-if="mayEdit" @click="editing = true">Edit</VxButton>
          </div>
          <section v-if="social.enabled" id="comments" class="comments">
            <h2>Comments</h2>
            <VxComments :social="social" :item="id" />
          </section>
        </div>
      </article>
      <PhotoEditor v-if="mayEdit" v-model:open="editing" :photo="data" @saved="reload" @deleted="router.replace('/')" />
    </template>
  </VxLoadState>
</template>

<style scoped>
.photo { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 24px; align-items: start; }
.picture { display: flex; justify-content: center; }
/* As large as fits the window, at its own shape, so the page doesn't move when it arrives. */
.picture img { width: min(100%, calc((100vh - 140px) * var(--ratio))); height: auto; border-radius: var(--vx-radius); background: var(--vx-surface-2); }
.side { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.day { margin: 0; font-size: 20px; }
.uploaded { margin: -8px 0 0; font-size: var(--vx-text-sm); }
.cat { text-decoration: none; border-radius: var(--vx-radius-sm); }
.comments { margin-top: 8px; scroll-margin-top: 64px; }
.comments h2 { margin: 0 0 12px; font-size: 16px; }
@media (max-width: 860px) {
  .photo { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .picture img { width: min(100%, calc(80vh * var(--ratio))); }
}
</style>
