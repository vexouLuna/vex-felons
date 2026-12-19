<script setup lang="ts">
// Every comment on the site, to delete them or block who wrote them.
import { VxButton, VxComments } from '@vex/ui'
import type { SocialComment } from '@vex/ui/social'
import { useResource, useToast } from '@vex/ui/utils'
import { ref } from 'vue'
import { can, social } from '@/lib/access'
import { ANYONE, listPeople, savePerson } from '@/lib/api'
import { account } from '@/lib/session'

const { show } = useToast()
const { data, reload } = useResource(listPeople)
const personOf = (c: SocialComment) => data.value?.items.find((p) => p.id === c.user.id)
const mayChange = (c: SocialComment) => !!data.value && !data.value.owners.some((o) => o.id === c.user.id) && c.user.id !== account.user.value?.id && (can.value.owner || !personOf(c)?.moderate)

const busy = ref('')
async function setCommenting(c: SocialComment, comment: boolean) {
  busy.value = c.user.id
  try {
    const { upload, cats, moderate } = personOf(c) ?? ANYONE
    await savePerson(c.user.id, { login: c.user.login, upload, cats, moderate, comment })
    show(comment ? `${c.user.displayName} can comment again` : `${c.user.displayName} can't comment any more`)
    await reload()
  } catch (e) {
    show(e instanceof Error ? e.message : String(e), { kind: 'error' })
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <VxComments :social="social">
    <template #actions="{ comment: c }">
      <template v-if="mayChange(c)">
        <VxButton v-if="personOf(c)?.comment === false" size="sm" variant="ghost" :loading="busy === c.user.id" :aria-label="`Unblock ${c.user.displayName}`" @click="setCommenting(c, true)">Unblock</VxButton>
        <VxButton v-else size="sm" variant="ghost" :loading="busy === c.user.id" :aria-label="`Block ${c.user.displayName} from commenting`" @click="setCommenting(c, false)">Block</VxButton>
      </template>
      <VxButton size="sm" variant="ghost" :to="`/p/${c.item}`">See the photo</VxButton>
    </template>
  </VxComments>
</template>
