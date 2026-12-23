<script setup lang="ts">
// One cat: portrait, age, description and all its photos.
import { siteInfo, VxButton, VxLoadState, VxPageHead, VxSkeleton } from '@vex/ui'
import { useResource } from '@vex/ui/utils'
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import CatEditor from '@/components/CatEditor.vue'
import CatPortrait from '@/components/CatPortrait.vue'
import FormattedText from '@/components/FormattedText.vue'
import PhotoAlbum from '@/components/PhotoAlbum.vue'
import { showBorn } from '@/lib/album'
import { ApiError, getCat, type Cat } from '@/lib/api'
import { can } from '@/lib/access'
import NotFoundPage from './NotFoundPage.vue'

const props = defineProps<{ slug: string }>()
const router = useRouter()
const { data: cat, error, reload } = useResource((signal) => getCat(props.slug, signal), { source: () => props.slug })
const missing = computed(() => error.value instanceof ApiError && error.value.status === 404)
watch(cat, (c) => c && (document.title = `${c.name} · ${siteInfo('cats').host}`))

const editing = ref(false)
const saved = (c: Cat) => (c.slug === props.slug ? reload() : router.replace(`/cats/${c.slug}`))
</script>

<template>
  <NotFoundPage v-if="missing" title="No such cat" text="Their page may have moved." />
  <VxLoadState v-else :data="cat" :error="error" :stale="!!cat" :loading="!cat" error-title="Couldn't load this cat" @retry="reload">
    <template #loading><VxSkeleton h="200px" /></template>
    <template #default="{ data }">
      <div class="head">
        <div class="face"><CatPortrait :cat="data" /></div>
        <div class="about">
          <VxPageHead :title="data.name">
            <template v-if="can.cats" #actions><VxButton @click="editing = true">Edit</VxButton></template>
            <template v-if="data.born" #default>{{ data.age }} old, born {{ showBorn(data.born) }}</template>
          </VxPageHead>
          <FormattedText v-if="data.description" :text="data.description" />
        </div>
      </div>
      <PhotoAlbum view="newest" :cats="[data.slug]" />
      <CatEditor v-if="can.cats" v-model:open="editing" :cat="data" @saved="saved" @deleted="router.replace('/cats')" />
    </template>
  </VxLoadState>
</template>

<style scoped>
.head { display: flex; gap: 24px; align-items: center; margin-bottom: 32px; }
.face { flex: none; width: 200px; }
.about { flex: 1; min-width: 0; }
@media (max-width: 600px) {
  .head { align-items: start; gap: 16px; }
  .face { width: 110px; }
}
</style>
