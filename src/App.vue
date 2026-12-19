<script setup lang="ts">
// The frame around every page. The album stays alive behind a photo, so going back finds it as it was left.
import { VxAccount, VxButton, VxSiteShell } from '@vex/ui'
import { computed, watch } from 'vue'
import { can } from '@/lib/access'
import { forgetPass } from '@/lib/api'
import { account, likes } from '@/lib/session'

const nav = computed(() => [
  { label: 'Album', to: '/' },
  { label: 'Cats', to: '/cats' },
  ...(can.value.moderate ? [{ label: 'Manage', to: '/manage' }] : []),
])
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
    <template v-if="can.upload" #actions><VxButton to="/upload" variant="primary">Upload</VxButton></template>
    <template v-if="account.enabled" #account><VxAccount /></template>
    <RouterView v-slot="{ Component }">
      <KeepAlive include="AlbumPage"><component :is="Component" /></KeepAlive>
    </RouterView>
  </VxSiteShell>
</template>
