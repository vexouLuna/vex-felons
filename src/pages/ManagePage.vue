<script setup lang="ts">
// People, comments and, for the owner, the audit log. The tab is in the address.
import '@vex/platform-web/style.css'
import '@vex/ui/platform.css'

import { PlatformClient } from '@vex/platform-web'
import { AuditBrowser, PLATFORM_UI, resolveUi } from '@vex/platform-web/vue'
import { VxPageHead, VxTabs } from '@vex/ui'
import { computed, provide } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AccessGate from '@/components/AccessGate.vue'
import CommentsTab from '@/components/CommentsTab.vue'
import PeopleTab from '@/components/PeopleTab.vue'
import { can } from '@/lib/access'
import { fetchWithPass } from '@/lib/api'

type Tab = 'people' | 'comments' | 'audit'
const route = useRoute()
const router = useRouter()
const client = new PlatformClient({ base: '/api/v2', fetch: fetchWithPass })
// The audit log's targets that have a page: photo:12, cat:mochi.
provide(
  PLATFORM_UI,
  resolveUi({ link: RouterLink, subjectHref: (s) => (s.startsWith('photo:') ? `/p/${s.slice(6)}` : s.startsWith('cat:') ? `/cats/${s.slice(4)}` : null) }),
)
const tabs = computed(() => [
  { value: 'people' as Tab, label: 'People' },
  { value: 'comments' as Tab, label: 'Comments' },
  ...(can.value.owner ? [{ value: 'audit' as Tab, label: 'Audit log' }] : []),
])
const tab = computed({
  get: () => tabs.value.find((t) => t.value === route.query.tab)?.value ?? 'people',
  set: (t) => void router.replace({ query: t === 'people' ? {} : { tab: t } }),
})
</script>

<template>
  <VxPageHead title="Manage" />
  <AccessGate what="moderate" to="to manage the site">
    <div class="stack">
      <VxTabs v-model="tab" :options="tabs" label="Manage" />
      <PeopleTab v-if="tab === 'people'" />
      <CommentsTab v-else-if="tab === 'comments'" />
      <AuditBrowser v-else :client="client" hide-scope action-hint="photo. or cat.create" target-hint="photo: or cat:mochi" />
    </div>
  </AccessGate>
</template>
