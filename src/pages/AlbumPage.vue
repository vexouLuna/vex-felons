<script setup lang="ts">
// Every photo. The sort and the cats are in the address, so a view can be shared and "back" works.
import { VxButton, VxChip, VxPageHead, VxSelect } from '@vex/ui'
import { useResource } from '@vex/ui/utils'
import { onActivated, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CatCard from '@/components/CatCard.vue'
import PhotoAlbum from '@/components/PhotoAlbum.vue'
import { readQuery, VIEWS, writeQuery, type View } from '@/lib/album'
import { changes, listCats } from '@/lib/api'
import { social } from '@/lib/access'

defineOptions({ name: 'AlbumPage' })
const route = useRoute()
const router = useRouter()

const shown = ref(readQuery(route.query))
// Only this page's own address: it stays alive while another page is open.
watch(() => route.query, (q) => route.name === 'album' && (shown.value = readQuery(q)))
const go = (view: View, cats: string[]) => router.replace({ name: 'album', query: writeQuery(view, cats) })
const toggle = (slug: string) => {
  const { view, cats } = shown.value
  return go(view, cats.includes(slug) ? cats.filter((c) => c !== slug) : [...cats, slug])
}

const views = VIEWS.filter((v) => social.enabled || !['liked', 'commented', 'mine'].includes(v.value))
const cats = useResource(listCats)
let seen = changes.value
onActivated(() => {
  if (seen !== changes.value) void cats.reload()
  seen = changes.value
})
const album = useTemplateRef('album')
</script>

<template>
  <VxPageHead title="Cat pictures">
    <template #actions>
      <VxButton v-if="shown.view === 'shuffle'" @click="album?.reload()">Shuffle again</VxButton>
      <label class="vx-sr-only" for="sort">Sort by</label>
      <VxSelect id="sort" :model-value="shown.view" :options="views" align="right" @update:model-value="go($event as View, shown.cats)" />
    </template>
  </VxPageHead>
  <ul v-if="cats.data.value?.length" class="cats" role="list" aria-label="The cats">
    <li v-for="c in cats.data.value" :key="c.id"><CatCard :cat="c" wide /></li>
  </ul>
  <div v-if="cats.data.value && cats.data.value.length > 1" class="row filter" role="group" aria-label="Only photos with">
    <VxChip v-for="c in cats.data.value" :key="c.id" clickable :active="shown.cats.includes(c.slug)" @click="toggle(c.slug)">{{ c.name }}</VxChip>
  </div>
  <PhotoAlbum ref="album" :view="shown.view" :cats="shown.cats" />
</template>

<style scoped>
.cats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; margin: 0 0 24px; padding: 0; list-style: none; }
@media (min-width: 861px) {
  .cats { grid-template-columns: repeat(auto-fit, minmax(440px, 1fr)); }
}
.filter { margin-bottom: 24px; gap: 8px; }
</style>
