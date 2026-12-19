<script setup lang="ts">
import { VxButton, VxLoadState, VxPageHead, VxSkeleton } from '@vex/ui'
import { useResource } from '@vex/ui/utils'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import CatEditor from '@/components/CatEditor.vue'
import CatPortrait from '@/components/CatPortrait.vue'
import { listCats } from '@/lib/api'
import { isOwner } from '@/lib/session'

const router = useRouter()
const { data: cats, error, reload } = useResource(listCats)
const adding = ref(false)
</script>

<template>
  <VxPageHead title="The cats">
    <template v-if="isOwner" #actions><VxButton @click="adding = true">Add a cat</VxButton></template>
  </VxPageHead>
  <VxLoadState :data="cats" :error="error" :stale="!!cats" :loading="!cats" :empty="!cats?.length" error-title="Couldn't load the cats" empty-title="No cats yet" @retry="reload">
    <template #loading><div class="cats"><VxSkeleton v-for="i in 3" :key="i" h="240px" /></div></template>
    <template #default="{ data }">
      <ul class="cats" role="list">
        <li v-for="c in data" :key="c.id">
          <RouterLink :to="`/cats/${c.slug}`" class="cat vx-panel">
            <CatPortrait :cat="c" />
            <span class="name">{{ c.name }}</span>
            <span class="vx-muted small">{{ [c.age, `${c.photos} ${c.photos === 1 ? 'photo' : 'photos'}`].filter(Boolean).join(' · ') }}</span>
          </RouterLink>
        </li>
      </ul>
    </template>
  </VxLoadState>
  <CatEditor v-if="isOwner" v-model:open="adding" @saved="(c) => router.push(`/cats/${c.slug}`)" />
</template>

<style scoped>
.cats { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
.cat { display: flex; flex-direction: column; gap: 4px; height: 100%; padding: 12px; color: inherit; text-decoration: none; }
.cat:hover { background-color: var(--vx-hover); }
.name { margin-top: 6px; font-size: 16px; font-weight: 600; overflow-wrap: anywhere; }
.small { font-size: var(--vx-text-sm); }
</style>
