<script setup lang="ts">
import { VxButton, VxLoadState, VxPageHead, VxSkeleton } from '@vex/ui'
import { useResource } from '@vex/ui/utils'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import CatCard from '@/components/CatCard.vue'
import CatEditor from '@/components/CatEditor.vue'
import { listCats } from '@/lib/api'
import { can } from '@/lib/access'

const router = useRouter()
const { data: cats, error, reload } = useResource(listCats)
const adding = ref(false)
</script>

<template>
  <VxPageHead title="The cats">
    <template v-if="can.cats" #actions><VxButton @click="adding = true">Add a cat</VxButton></template>
  </VxPageHead>
  <VxLoadState :data="cats" :error="error" :stale="!!cats" :loading="!cats" :empty="!cats?.length" error-title="Couldn't load the cats" empty-title="No cats yet" @retry="reload">
    <template #loading><div class="cats"><VxSkeleton v-for="i in 3" :key="i" h="240px" /></div></template>
    <template #default="{ data }">
      <ul class="cats" role="list">
        <li v-for="c in data" :key="c.id">
          <CatCard :cat="c" />
        </li>
      </ul>
    </template>
  </VxLoadState>
  <CatEditor v-if="can.cats" v-model:open="adding" @saved="(c) => router.push(`/cats/${c.slug}`)" />
</template>

<style scoped>
.cats { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
</style>
