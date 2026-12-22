<script setup lang="ts">
// A text box with formatting buttons, and under it the text as the site will show it.
import { VxButton, VxIcon, VxTextarea } from '@vex/ui'
import { ref } from 'vue'
import { applyMark, FormattedText, type Mark } from '@/lib/format'

const props = defineProps<{ id: string; maxlength: number }>()
const text = defineModel<string>({ required: true })
const box = ref<InstanceType<typeof VxTextarea> | null>(null)
const full = ref(false)

function mark(kind: Mark) {
  const el = box.value!.$el as HTMLTextAreaElement
  const change = applyMark(el.value, el.selectionStart, el.selectionEnd, kind)
  // The browser would cut the end off what goes in.
  full.value = el.value.length - (change.to - change.from) + change.text.length > props.maxlength
  if (full.value) return
  el.focus()
  el.setSelectionRange(change.from, change.to)
  // Deprecated, but the only way that keeps Ctrl+Z working.
  if (!document.execCommand(change.text ? 'insertText' : 'delete', false, change.text)) {
    el.setRangeText(change.text)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }
  el.setSelectionRange(change.start, change.end)
}
function onKey(e: KeyboardEvent) {
  const kind = ({ b: 'bold', i: 'italic', k: 'link' } as const)[e.key.toLowerCase()]
  if (!kind || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return
  e.preventDefault()
  mark(kind)
}
</script>

<template>
  <div class="tools" role="group" aria-label="Formatting">
    <VxButton size="sm" icon label="Bold (Ctrl+B)" @click="mark('bold')"><strong>B</strong></VxButton>
    <VxButton size="sm" icon label="Italic (Ctrl+I)" @click="mark('italic')"><em>I</em></VxButton>
    <VxButton size="sm" icon label="List" @click="mark('list')"><VxIcon name="list" /></VxButton>
    <VxButton size="sm" label="Link (Ctrl+K)" @click="mark('link')">Link</VxButton>
  </div>
  <VxTextarea :id="id" ref="box" v-model="text" :rows="6" :maxlength="maxlength" @keydown="onKey" @input="full = false" />
  <span v-if="full" class="vx-field-error" role="alert">No room for that: {{ maxlength }} characters at most.</span>
  <template v-if="text.trim()">
    <span class="vx-field-help">Preview</span>
    <FormattedText class="preview" :text="text" />
  </template>
</template>

<style scoped>
.tools { display: flex; gap: 6px; }
.preview { padding: 10px 12px; border: 1px dashed var(--vx-line); border-radius: var(--vx-radius); color: var(--vx-ink); }
</style>
