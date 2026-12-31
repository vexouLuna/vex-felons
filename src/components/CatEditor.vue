<script setup lang="ts">
// The dialog for a cat: a new one, or `cat` to change it.
import { VxButton, VxCallout, VxConfirm, VxDialog, VxField, VxInput } from '@vex/ui'
import { defineAsyncComponent, ref, watch } from 'vue'
import { can } from '@/lib/access'
import { addCat, deleteCat, editCat, type Cat } from '@/lib/api'

// The editor is bigger than the rest of the site, and few people may edit a cat.
const FormatInput = defineAsyncComponent(() => import('./FormatInput.vue'))

const props = defineProps<{ cat?: Cat }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [cat: Cat]; deleted: [] }>()

const name = ref('')
const slug = ref('')
const born = ref('')
const description = ref('')
const newest = ref(false)
const busy = ref(false)
const error = ref('')
const confirming = ref(false)

watch(open, (on) => {
  if (!on) return
  name.value = props.cat?.name ?? ''
  slug.value = props.cat?.slug ?? ''
  born.value = props.cat?.born ?? ''
  description.value = props.cat?.description ?? ''
  newest.value = false
  error.value = ''
})

async function run<T>(work: () => Promise<T>): Promise<{ value: T } | null> {
  busy.value = true
  error.value = ''
  try {
    return { value: await work() }
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
    return null
  } finally {
    busy.value = false
  }
}

async function save() {
  const edit = {
    name: name.value,
    born: born.value.trim() || null,
    description: description.value,
    // Left empty, a new cat's address is made from its name, and an old one's stays.
    ...(slug.value.trim() ? { slug: slug.value.trim() } : {}),
    ...(newest.value ? { portrait_id: null } : {}),
  }
  const done = await run(() => (props.cat ? editCat(props.cat.slug, edit) : addCat(edit)))
  if (done) {
    open.value = false
    emit('saved', done.value)
  }
}
async function remove() {
  const done = await run(() => deleteCat(props.cat!.slug))
  confirming.value = false
  if (done) {
    open.value = false
    emit('deleted')
  }
}
</script>

<template>
  <VxDialog v-model:open="open" :title="cat ? `Edit ${cat.name}` : 'Add a cat'" width="640px" :dismissable="!busy">
    <form id="cat-form" class="stack" @submit.prevent="save">
      <VxCallout v-if="error" tone="error">{{ error }}</VxCallout>
      <VxField v-slot="{ id }" label="Name"><VxInput :id="id" v-model="name" required maxlength="60" autofocus /></VxField>
      <VxField v-slot="{ id }" label="Born" help="As much as you know: 2023-10-19, 2023-10 or 2023">
        <VxInput :id="id" v-model="born" mono placeholder="YYYY-MM-DD" pattern="\s*\d{4}(-\d{2}(-\d{2})?)?\s*" title="2023-10-19, 2023-10 or 2023" autocomplete="off" />
      </VxField>
      <VxField v-slot="{ id }" label="Description"><FormatInput :id="id" v-model="description" label="Description" /></VxField>
      <VxField v-slot="{ id }" label="Address" :help="cat ? 'Links to the old address stop working when you change it.' : 'Left empty, it is made from the name.'">
        <VxInput :id="id" v-model="slug" mono placeholder="mochi" pattern="\s*[a-z0-9]+(-[a-z0-9]+)*\s*" title="Small letters, digits and single hyphens" maxlength="60" autocomplete="off" />
      </VxField>
      <VxButton v-if="cat?.portrait_id" :pressed="newest" @click="newest = !newest">Use the newest photo as portrait</VxButton>
    </form>
    <template #actions="{ close }">
      <VxButton v-if="cat && can.owner" class="delete" variant="danger" :disabled="busy" @click="confirming = true">Delete</VxButton>
      <VxButton :disabled="busy" @click="close">Cancel</VxButton>
      <VxButton type="submit" form="cat-form" variant="primary" :loading="busy">Save</VxButton>
    </template>
  </VxDialog>
  <VxConfirm v-model:open="confirming" :title="`Delete ${cat?.name}?`" confirm-label="Delete" tone="danger" :loading="busy" @confirm="remove">
    The page goes away and the photos stay, without this cat's name on them. This can't be undone.
  </VxConfirm>
</template>

<style scoped>
.delete { margin-right: auto; }
</style>
