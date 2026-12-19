<script setup lang="ts">
// The dialog for one photo: text, day, cats, whose portrait it is, and deleting it.
import { VxButton, VxCallout, VxConfirm, VxDateInput, VxDialog, VxField, VxTextarea } from '@vex/ui'
import { isoDate, useResource, useToast } from '@vex/ui/utils'
import { ref, watch } from 'vue'
import { can } from '@/lib/access'
import { deletePhoto, editCat, editPhoto, listCats, type CatRef, type Photo } from '@/lib/api'
import CatPicker from './CatPicker.vue'

const props = defineProps<{ photo: Photo }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: []; deleted: [] }>()
const { show } = useToast()
const cats = useResource(listCats)

const text = ref('')
const day = ref('')
const badDay = ref(false)
const tagged = ref<number[]>([])
const busy = ref(false)
const error = ref('')
const confirming = ref(false)

watch(open, (on) => {
  if (!on) return
  text.value = props.photo.text
  day.value = props.photo.taken_on
  tagged.value = props.photo.cats.map((c) => c.id)
  error.value = ''
  void cats.reload()
})

async function run(work: () => Promise<unknown>): Promise<boolean> {
  busy.value = true
  error.value = ''
  try {
    await work()
    return true
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
    return false
  } finally {
    busy.value = false
  }
}

async function save() {
  if (badDay.value || !day.value) return
  if (await run(() => editPhoto(props.photo.id, { text: text.value, taken_on: day.value, cats: tagged.value }))) {
    open.value = false
    emit('saved')
  }
}
async function portrait(cat: CatRef) {
  if (await run(() => editCat(cat.slug, { portrait_id: props.photo.id }))) show(`This is ${cat.name}'s portrait now`)
}
async function remove() {
  const done = await run(() => deletePhoto(props.photo.id))
  confirming.value = false
  if (done) {
    open.value = false
    emit('deleted')
  }
}
</script>

<template>
  <VxDialog v-model:open="open" title="Edit photo" width="480px" :dismissable="!busy">
    <form id="photo-form" class="stack" @submit.prevent="save">
      <VxCallout v-if="error" tone="error">{{ error }}</VxCallout>
      <VxCallout v-if="cats.error.value" tone="warn">
        Couldn't load the cats.
        <template #actions><VxButton size="sm" @click="cats.reload()">Try again</VxButton></template>
      </VxCallout>
      <VxField v-slot="{ id }" label="Text"><VxTextarea :id="id" v-model="text" :rows="3" maxlength="2000" /></VxField>
      <VxField v-slot="{ id }" label="Date"><VxDateInput :id="id" v-model="day" required :max="isoDate(new Date())" @invalid-change="badDay = $event" /></VxField>
      <VxField v-slot="{ id }" label="Cats"><CatPicker :id="id" v-model="tagged" :cats="cats.data.value ?? photo.cats" /></VxField>
      <div v-if="can.cats && photo.cats.length" class="row">
        <VxButton v-for="c in photo.cats" :key="c.id" size="sm" :disabled="busy" @click="portrait(c)">Use as {{ c.name }}'s portrait</VxButton>
      </div>
    </form>
    <template #actions="{ close }">
      <VxButton class="delete" variant="danger" :disabled="busy" @click="confirming = true">Delete</VxButton>
      <VxButton :disabled="busy" @click="close">Cancel</VxButton>
      <VxButton type="submit" form="photo-form" variant="primary" :loading="busy">Save</VxButton>
    </template>
  </VxDialog>
  <VxConfirm v-model:open="confirming" title="Delete this photo?" confirm-label="Delete" tone="danger" :loading="busy" @confirm="remove">
    Its likes and comments go with it. This can't be undone.
  </VxConfirm>
</template>

<style scoped>
.delete { margin-right: auto; }
</style>
