<script setup lang="ts">
// The frame around every page. The album stays alive behind a photo, so going back finds it as it was left.
import { VxAccount, VxButton, VxSiteShell } from '@vex/ui'
import { watch } from 'vue'
import { forgetPass } from '@/lib/api'
import { account, isOwner, likes } from '@/lib/session'

const nav = [
  { label: 'Album', to: '/' },
  { label: 'Cats', to: '/cats' },
]
watch(
  () => account.user.value?.id,
  () => {
    forgetPass()
    likes.clear()
  },
)
</script>

<template>
  <VxSiteShell site="cats" :nav="nav">
    <template v-if="isOwner" #actions><VxButton to="/upload" variant="primary">Upload</VxButton></template>
    <template v-if="account.enabled" #account><VxAccount /></template>
    <RouterView v-slot="{ Component }">
      <KeepAlive include="AlbumPage"><component :is="Component" /></KeepAlive>
    </RouterView>
  </VxSiteShell>
</template>
