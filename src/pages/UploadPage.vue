<script setup lang="ts">
// The owner's upload page: many photos at once, described together and then one by one where they differ.
import { VxButton, VxCallout, VxConfirm, VxDateInput, VxEmptyState, VxField, VxFileDrop, VxPageHead, VxProgress, VxSpinner, VxTextarea } from '@vex/ui'
import { isoDate, useResource, useToast } from '@vex/ui/utils'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { onBeforeRouteLeave, useRouter, type RouteLocationNormalized } from 'vue-router'
import CatEditor from '@/components/CatEditor.vue'
import CatPicker from '@/components/CatPicker.vue'
import { listCats, uploadPhoto, type Cat } from '@/lib/api'
import { aboutOf, sendAll, type About, type Item } from '@/lib/batch'
import { account, isOwner } from '@/lib/session'

const ACCEPT = 'image/jpeg,image/png,image/webp'
const MB = 1024 * 1024
const router = useRouter()
const { show } = useToast()
const cats = useResource(listCats)
const today = isoDate(new Date())

const batch = reactive<About>({ text: '', taken_on: '', cats: [] })
const items = ref<Item[]>([])
const sending = ref(false)
const left = computed(() => items.value.filter((i) => i.state !== 'done'))
const failed = computed(() => items.value.filter((i) => i.state === 'failed').length)
// Keys of the date fields holding something that isn't a date; 0 is the batch's.
const badDates = reactive(new Set<number>())
const markDate = (key: number, bad: boolean) => (bad ? badDates.add(key) : badDates.delete(key))

let key = 0
function add(files: File[]) {
  const big = files.filter((f) => f.size > 40 * MB)
  if (big.length) show(`Too big, 40 MB at most: ${big.map((f) => f.name).join(', ')}`, { kind: 'error' })
  for (const file of files) {
    if (!big.includes(file)) items.value.push({ key: ++key, file, preview: URL.createObjectURL(file), own: {}, state: 'waiting', error: '', id: null })
  }
}
const refuse = (files: File[]) => show(`Only JPEG, PNG and WebP: ${files.map((f) => f.name).join(', ')}`, { kind: 'error' })
function drop(item: Item) {
  URL.revokeObjectURL(item.preview)
  badDates.delete(item.key)
  items.value = items.value.filter((i) => i.key !== item.key)
}
const clear = () => [...items.value].forEach(drop)

async function send() {
  if (sending.value || !left.value.length || badDates.size) return
  sending.value = true
  await sendAll(items.value, batch, uploadPhoto)
  sending.value = false
  if (!failed.value) show(`${items.value.length === 1 ? 'Photo' : `${items.value.length} photos`} uploaded`)
}

const adding = ref(false)
async function added(cat: Cat) {
  await cats.reload()
  batch.cats = [...batch.cats, cat.id]
}

// Leaving forgets the files, so ask while some aren't uploaded.
const leaving = ref<RouteLocationNormalized | null>(null)
let sure = false
onBeforeRouteLeave((to) => {
  if (sure || !left.value.length) return true
  leaving.value = to
  return false
})
function leave() {
  sure = true
  void router.push(leaving.value!)
}
const onUnload = (e: BeforeUnloadEvent) => left.value.length && e.preventDefault()
onMounted(() => window.addEventListener('beforeunload', onUnload))
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onUnload)
  clear()
})
</script>

<template>
  <VxPageHead title="Upload" />
  <div v-if="!account.ready.value" class="row"><VxSpinner /></div>
  <VxEmptyState v-else-if="!account.user.value" title="Signed out" text="Sign in to upload photos.">
    <template #actions><VxButton variant="primary" :disabled="!account.enabled" @click="account.signIn()">Sign in with Twitch</VxButton></template>
  </VxEmptyState>
  <VxEmptyState v-else-if="!isOwner" title="Only the owner can upload" text="You can like and comment on every photo.">
    <template #actions><VxButton to="/" variant="primary">All photos</VxButton></template>
  </VxEmptyState>

  <form v-else class="stack" @submit.prevent="send">
    <VxFileDrop :accept="ACCEPT" multiple label="Drop photos here, or click to choose" help="JPEG, PNG or WebP, up to 40 MB each. Location and other hidden data are removed." :disabled="sending" @files="add" @rejected="refuse" />

    <template v-if="items.length">
      <fieldset class="vx-panel batch" :disabled="sending">
        <legend class="vx-sr-only">For all photos</legend>
        <h2>For all photos</h2>
        <VxCallout v-if="cats.error.value" tone="warn">
          Couldn't load the cats.
          <template #actions><VxButton size="sm" @click="cats.reload()">Try again</VxButton></template>
        </VxCallout>
        <div class="fields">
          <VxField v-slot="{ id }" label="Cats">
            <div class="row with">
              <CatPicker :id="id" v-model="batch.cats" class="grow" :cats="cats.data.value ?? []" :disabled="sending" />
              <VxButton :disabled="sending" @click="adding = true">New cat</VxButton>
            </div>
          </VxField>
          <VxField v-slot="{ id }" label="Date" help="Left empty: the day each photo was taken">
            <VxDateInput :id="id" v-model="batch.taken_on" :max="today" :disabled="sending" @invalid-change="markDate(0, $event)" />
          </VxField>
          <VxField v-slot="{ id }" label="Text" class="wide"><VxTextarea :id="id" v-model="batch.text" :rows="2" maxlength="2000" :disabled="sending" /></VxField>
        </div>
      </fieldset>

      <ul class="items" role="list">
        <li v-for="(item, n) in items" :key="item.key" class="vx-panel item">
          <img :src="item.preview" :alt="item.file.name" />
          <div class="side">
            <div class="row top">
              <span class="file vx-muted">{{ item.file.name }}</span>
              <RouterLink v-if="item.id" :to="`/p/${item.id}`">Uploaded</RouterLink>
              <VxSpinner v-else-if="item.state === 'sending'" />
              <VxButton v-else size="sm" variant="ghost" :disabled="sending" :aria-label="`Remove ${item.file.name}`" @click="drop(item)">Remove</VxButton>
            </div>
            <VxCallout v-if="item.error" tone="error">{{ item.error }}</VxCallout>
            <template v-if="item.state !== 'done'">
              <VxField v-slot="{ id }" :label="`Cats in photo ${n + 1}`">
                <CatPicker :id="id" :model-value="aboutOf(item, batch).cats" :cats="cats.data.value ?? []" :disabled="sending" @update:model-value="item.own.cats = $event" />
              </VxField>
              <VxField v-slot="{ id }" label="Date">
                <VxDateInput :id="id" :model-value="aboutOf(item, batch).taken_on" placeholder="When it was taken" :max="today" :disabled="sending" @update:model-value="item.own.taken_on = $event" @invalid-change="markDate(item.key, $event)" />
              </VxField>
              <VxField v-slot="{ id }" label="Text">
                <VxTextarea :id="id" :model-value="aboutOf(item, batch).text" :rows="2" maxlength="2000" :disabled="sending" @update:model-value="item.own.text = $event" />
              </VxField>
            </template>
          </div>
        </li>
      </ul>

      <div class="row send">
        <template v-if="left.length">
          <VxButton type="submit" variant="primary" :loading="sending" :disabled="badDates.size > 0">
            {{ failed ? 'Try again' : 'Upload' }} ({{ left.length }})
          </VxButton>
          <VxProgress v-if="sending" class="grow" :value="items.length - left.length" :max="items.length" label="Photos uploaded" />
          <span v-else-if="badDates.size" class="vx-muted" role="status">A date isn't valid yet.</span>
          <span v-else-if="failed" class="vx-muted" role="status">{{ failed }} of {{ items.length }} didn't upload.</span>
        </template>
        <template v-else>
          <VxButton to="/" variant="primary">See the album</VxButton>
          <VxButton @click="clear">Upload more</VxButton>
        </template>
      </div>
    </template>
  </form>
  <CatEditor v-if="isOwner" v-model:open="adding" @saved="added" />
  <VxConfirm :open="!!leaving" title="Leave without uploading?" confirm-label="Leave" @update:open="leaving = null" @confirm="leave">
    {{ left.length === 1 ? 'One photo is' : `${left.length} photos are` }} not uploaded yet.
  </VxConfirm>
</template>

<style scoped>
.batch { margin: 0; padding: 16px; }
h2 { margin: 0 0 12px; font-size: 16px; }
.fields { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.wide { grid-column: 1 / -1; }
.with { flex-wrap: nowrap; align-items: flex-start; }
.grow { flex: 1; min-width: 0; }
.items { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 440px), 1fr)); gap: 12px; margin: 0; padding: 0; list-style: none; }
.item { display: flex; gap: 12px; padding: 12px; }
.item img { flex: none; width: 130px; height: 130px; object-fit: contain; border-radius: var(--vx-radius-sm); background: var(--vx-surface-2); }
.side { display: flex; flex-direction: column; gap: 10px; flex: 1; min-width: 0; }
.top { justify-content: space-between; flex-wrap: nowrap; min-height: var(--vx-ctl-sm); }
.file { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--vx-text-sm); }
/* In reach however long the batch is. */
.send { position: sticky; bottom: 0; padding: 12px 0; background: var(--vx-bg); z-index: 1; }
@media (max-width: 600px) {
  .fields { grid-template-columns: 1fr; }
  .item img { width: 84px; height: 84px; }
}
</style>
