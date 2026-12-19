<script setup lang="ts">
// The photos of one view (sort and cats), a page at a time, loading more as the end comes near.
import { VxButton, VxEmptyState, VxLoadState, VxSkeleton } from '@vex/ui'
import { useToast } from '@vex/ui/utils'
import { computed, onActivated, onBeforeUnmount, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { byMonth, type View } from '@/lib/album'
import { changes, listPhotos, type Photo } from '@/lib/api'
import { social } from '@/lib/access'
import { account, likes } from '@/lib/session'
import PhotoCard from './PhotoCard.vue'

const props = defineProps<{ view: View; cats: string[] }>()
const { show } = useToast()

const photos = shallowRef<Photo[]>([])
const cursor = ref<string | null>(null)
const loaded = ref(false)
const more = ref(false)
const error = ref<unknown>(null)
const mine = shallowRef(new Set<string>())
const groups = computed(() => byMonth(photos.value, props.view))

let run = 0
let ctrl: AbortController | null = null
let seen = changes.value

/** What this person liked. The album is fine without it, "my likes" isn't. */
async function readLikes(signal: AbortSignal): Promise<void> {
  if (!social.enabled) return
  try {
    const found = await social.myLikes(signal)
    if (!signal.aborted) mine.value = new Set(found)
  } catch (e) {
    if (props.view === 'mine') throw e
  }
}

async function page(after: string | null, signal: AbortSignal) {
  const { view, cats } = props
  if (view !== 'mine') return listPhotos({ sort: view, cats, cursor: after }, signal)
  // shortcut: the latest 500 likes, the most vex-gallery takes by id; page through them when someone has more.
  const ids = [...mine.value].slice(0, 500)
  return ids.length ? listPhotos({ sort: 'newest', cats, ids, cursor: after }, signal) : { items: [], next_cursor: null }
}

async function load(): Promise<void> {
  const own = ++run
  ctrl?.abort()
  const { signal } = (ctrl = new AbortController())
  seen = changes.value
  more.value = false
  error.value = null
  try {
    const liked = readLikes(signal)
    if (props.view === 'mine') await liked
    const got = await page(null, signal)
    if (own !== run) return
    likes.clear() // these numbers are newer
    photos.value = got.items
    cursor.value = got.next_cursor
    loaded.value = true
  } catch (e) {
    if (own === run) error.value = e
  }
}

async function loadMore(): Promise<void> {
  if (more.value || !cursor.value) return
  const own = run
  more.value = true
  try {
    const got = await page(cursor.value, ctrl!.signal)
    if (own !== run) return
    // A like or an upload in between can move a photo to a page already shown.
    const known = new Set(photos.value.map((p) => p.id))
    photos.value = [...photos.value, ...got.items.filter((p) => !known.has(p.id))]
    cursor.value = got.next_cursor
  } catch (e) {
    if (own !== run) return
    stalled.value = true
    show(e instanceof Error ? e.message : "Couldn't load more photos.", { kind: 'error' })
  } finally {
    if (own === run) more.value = false
  }
}

watch(
  [() => props.view, () => props.cats.join(), () => account.ready.value, () => account.user.value?.id],
  ([view, cats, ready], [oldView, oldCats]) => {
    if (view !== oldView || cats !== oldCats) {
      loaded.value = false
      photos.value = []
      cursor.value = null
    }
    // The photos are the same for everyone; who it is only matters for what they liked.
    if (ready || view !== 'mine') void load()
  },
  { immediate: true },
)
// Kept alive behind a photo page: a photo may have been edited or deleted there.
onActivated(() => seen !== changes.value && void load())

// After a failed page the button has to be pressed, or it would fail again on every scroll.
const stalled = ref(false)
const end = useTemplateRef<HTMLElement>('end')
const watcher = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && !stalled.value && void loadMore(), { rootMargin: '600px' })
// Watched again after each page: one that leaves the end in view wouldn't be noticed otherwise.
watch([end, cursor], () => {
  watcher.disconnect()
  if (end.value) watcher.observe(end.value)
}, { flush: 'post' })
onBeforeUnmount(() => {
  run++
  ctrl?.abort()
  watcher.disconnect()
})

function press() {
  stalled.value = false
  void loadMore()
}
defineExpose({ reload: load })
</script>

<template>
  <VxLoadState :error="error" :stale="loaded" :loading="!loaded" :empty="!photos.length" error-title="Couldn't load the photos" @retry="load">
    <template #loading>
      <div class="photos"><VxSkeleton v-for="(r, i) in [1.3, 0.8, 1.5, 1, 0.75, 1.4]" :key="i" class="ghost" :style="{ '--ratio': r }" h="var(--row-height)" /></div>
    </template>
    <template #empty>
      <VxEmptyState v-if="view === 'mine'" title="No likes yet" text="Press the heart on a photo and it shows up here." />
      <VxEmptyState v-else-if="cats.length > 1" title="No photo has them all" text="Try fewer cats." />
      <VxEmptyState v-else title="No photos yet" />
    </template>
    <section v-for="(g, i) in groups" :key="g.title || i" class="month">
      <h2 v-if="g.title">{{ g.title }}</h2>
      <ul class="photos" role="list">
        <PhotoCard v-for="p in g.photos" :key="p.id" :photo="p" :liked="mine.has(String(p.id))" />
      </ul>
    </section>
    <div v-if="cursor" ref="end" class="end"><VxButton :loading="more" @click="press">More photos</VxButton></div>
  </VxLoadState>
</template>

<style scoped>
.month + .month { margin-top: 32px; }
h2 { margin: 0 0 12px; font-size: 18px; }
.photos { --row-height: 230px; display: flex; flex-wrap: wrap; gap: 18px 12px; margin: 0; padding: 0; list-style: none; }
/* Takes what's left of the last row, so its photos keep their size. */
.photos::after { content: ''; flex: 1000 0 0; }
.ghost { flex: var(--ratio) 1 calc(var(--ratio) * var(--row-height)); }
.end { display: flex; justify-content: center; margin-top: 32px; }
@media (max-width: 600px) { .photos { --row-height: 150px; gap: 16px 8px; } }
</style>
