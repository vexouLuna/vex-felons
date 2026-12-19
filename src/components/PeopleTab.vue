<script setup lang="ts">
// Who may do what, besides the owner. A moderator sees it too, but can only change who may comment.
import { VxButton, VxCallout, VxChip, VxDialog, VxField, VxInput, VxLoadState, VxSwitch, VxTable } from '@vex/ui'
import { useResource } from '@vex/ui/utils'
import { computed, reactive, ref, watch } from 'vue'
import { can } from '@/lib/access'
import { ANYONE, currentLogin, findTwitchUser, listPeople, savePerson, type Owner, type Person, type PersonEdit } from '@/lib/api'

type Row = Person | (Owner & { owner: true })

const { data, error, reload } = useResource(listPeople)
const people = computed(() => data.value?.items)
const rows = computed<Row[]>(() => [...(data.value?.owners ?? []).map((o) => ({ ...o, owner: true as const })), ...(people.value ?? [])])
const logins = reactive(new Map<string, string>())
watch(rows, (list) => {
  for (const { id } of list) currentLogin(id).then((login) => login && logins.set(id, login), () => {}) // the kept name stays
})
const nameOf = (p: Row) => logins.get(p.id) ?? p.login ?? p.id
const columns = [
  { key: 'login', label: 'Who' },
  { key: 'may', label: 'May' },
  { key: 'edit', label: '', align: 'right' as const },
]
const may = (p: Person) => [p.upload && 'Upload', p.cats && 'Cats', p.moderate && 'Moderate'].filter((x): x is string => !!x)

const open = ref(false)
const id = ref('') // empty while adding someone
const form = ref<PersonEdit>({ login: '', ...ANYONE })
const busy = ref(false)
const failed = ref('')
function edit(person?: Person) {
  id.value = person?.id ?? ''
  // A moderator can only add someone to block them.
  form.value = person ? { ...person, login: nameOf(person) } : { login: '', ...ANYONE, comment: can.value.owner }
  failed.value = ''
  open.value = true
}

async function save() {
  busy.value = true
  failed.value = ''
  try {
    let { login, upload, cats, moderate, comment } = form.value
    let who = id.value
    if (!who) {
      const user = await findTwitchUser(login)
      if (!user) throw new Error(`There is no Twitch user called ${login.trim()}.`)
      if (people.value?.some((p) => p.id === user.id)) throw new Error(`${user.login} is on the list already.`)
      ;({ id: who, login } = user)
    }
    await savePerson(who, { login, upload, cats, moderate, comment })
    open.value = false
    await reload()
  } catch (e) {
    failed.value = e instanceof Error ? e.message : String(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="stack">
    <div class="row">
      <p class="vx-muted grow">Anyone signed in can comment, and anyone can like. The people here can do more, or are blocked from commenting.</p>
      <VxButton variant="primary" @click="edit()">{{ can.owner ? 'Add someone' : 'Block someone' }}</VxButton>
    </div>
    <VxLoadState :data="data" :error="error" :stale="!!data" :loading="!data" error-title="Couldn't load the people" @retry="reload">
      <template #default>
        <VxTable :columns="columns" :rows="rows" row-key="id" label="People">
          <template #cell-login="{ row }"><a :href="`https://www.twitch.tv/${nameOf(row)}`" target="_blank" rel="noopener" :title="`Twitch id ${row.id}`">{{ nameOf(row) }}</a></template>
          <template #cell-may="{ row }">
            <span v-if="'owner' in row" class="row"><VxChip>Owner</VxChip> <span class="vx-muted">Everything. Set on the server.</span></span>
            <span v-else class="row">
              <VxChip v-for="m in may(row)" :key="m" tone="accent">{{ m }}</VxChip>
              <VxChip v-if="!row.comment" tone="bad">Can't comment</VxChip>
            </span>
          </template>
          <template #cell-edit="{ row }"><VxButton v-if="!('owner' in row) && (can.owner || !row.moderate)" size="sm" :aria-label="`Edit ${nameOf(row)}`" @click="edit(row)">Edit</VxButton></template>
        </VxTable>
      </template>
    </VxLoadState>

    <VxDialog v-model:open="open" :title="id ? form.login : can.owner ? 'Add someone' : 'Block someone'" width="440px" :dismissable="!busy">
      <form id="person-form" class="stack" @submit.prevent="save">
        <VxCallout v-if="failed" tone="error">{{ failed }}</VxCallout>
        <VxField v-if="!id" v-slot="{ id: field }" label="Twitch name">
          <VxInput :id="field" v-model="form.login" required autofocus pattern="\s*@?[A-Za-z0-9_]{1,25}\s*" title="A Twitch name, like vexouluna" autocomplete="off" />
        </VxField>
        <template v-if="can.owner">
          <VxSwitch v-model="form.upload">Upload photos, and edit or delete their own</VxSwitch>
          <VxSwitch v-model="form.cats">Add and edit cats</VxSwitch>
          <VxSwitch v-model="form.moderate">Moderate: delete comments and block people from commenting</VxSwitch>
        </template>
        <VxSwitch v-model="form.comment">Comment</VxSwitch>
        <p v-if="id" class="vx-muted">With only Comment on, they are like anyone else and leave this list.</p>
      </form>
      <template #actions="{ close }">
        <VxButton :disabled="busy" @click="close">Cancel</VxButton>
        <VxButton type="submit" form="person-form" variant="primary" :loading="busy">Save</VxButton>
      </template>
    </VxDialog>
  </div>
</template>

<style scoped>
.grow { flex: 1 1 260px; margin: 0; }
p { margin: 0; }
</style>
