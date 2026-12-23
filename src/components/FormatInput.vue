<script setup lang="ts">
// A text box that shows its formatting as you type; `HTML` shows the tags instead. The model is clean HTML.
import { VxButton, VxIcon, VxInput, VxTextarea } from '@vex/ui'
import TextAlign from '@tiptap/extension-text-align'
import { BackgroundColor, Color, TextStyle } from '@tiptap/extension-text-style'
import StarterKit from '@tiptap/starter-kit'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { reactive, ref } from 'vue'
import { cleanHtml, toHtml } from '@/lib/format'

const props = defineProps<{ id: string; label: string }>()
const model = defineModel<string>({ required: true })
/** The tags as typed, while they are shown. */
const source = ref<string | null>(null)
const address = ref<string | null>(null)
const colors = reactive({ text: '#ff9ecb', back: '#5b2a86' })
const LEVELS = [1, 2, 3] as const

const editor = useEditor({
  content: cleanHtml(toHtml(model.value)),
  extensions: [
    StarterKit.configure({ heading: { levels: [...LEVELS] }, codeBlock: false, link: { openOnClick: false } }),
    TextStyle, Color, BackgroundColor,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
  ],
  editorProps: {
    attributes: { id: props.id, class: 'vx-input box formatted', role: 'textbox', 'aria-multiline': 'true', 'aria-label': props.label },
    transformPastedHTML: (html) => cleanHtml(html, { styles: false }),
  },
  onUpdate: ({ editor }) => (model.value = cleanHtml(editor.getHTML())),
})
const chain = () => editor.value!.chain().focus()
const on = (name: string | object, attributes?: object) => !!editor.value?.isActive(name as string, attributes)

function openLink() {
  address.value = address.value === null ? (editor.value!.getAttributes('link').href ?? '') : null
}
/** Links the selected words, changes the link the cursor is in, or adds the address itself as one. Empty: no link. */
function link() {
  const typed = address.value!.trim()
  address.value = null
  if (!typed) return chain().extendMarkRange('link').unsetLink().run()
  const href = /^(https?:|mailto:)/i.test(typed) ? typed : `https://${typed}`
  if (editor.value!.state.selection.empty && !on('link'))
    chain().insertContent({ type: 'text', text: typed, marks: [{ type: 'link', attrs: { href } }] }).run()
  else chain().extendMarkRange('link').setLink({ href }).run()
}
function toggleSource() {
  if (source.value === null) source.value = cleanHtml(toHtml(model.value))
  else {
    editor.value!.commands.setContent(cleanHtml(source.value))
    source.value = null
  }
}
</script>

<template>
  <div class="tools" role="group" aria-label="Formatting">
    <template v-if="source === null">
      <VxButton v-for="level in LEVELS" :key="level" size="sm" icon :label="`Heading ${level}`" :pressed="on('heading', { level })" @click="chain().toggleHeading({ level }).run()">H{{ level }}</VxButton>
      <VxButton size="sm" icon label="Bold (Ctrl+B)" :pressed="on('bold')" @click="chain().toggleBold().run()"><b>B</b></VxButton>
      <VxButton size="sm" icon label="Italic (Ctrl+I)" :pressed="on('italic')" @click="chain().toggleItalic().run()"><i>I</i></VxButton>
      <VxButton size="sm" icon label="Underline (Ctrl+U)" :pressed="on('underline')" @click="chain().toggleUnderline().run()"><u>U</u></VxButton>
      <VxButton size="sm" icon label="Strikethrough" :pressed="on('strike')" @click="chain().toggleStrike().run()"><s>S</s></VxButton>
      <span class="color">
        <VxButton size="sm" icon label="Text color" @click="chain().setColor(colors.text).run()"><b :style="{ color: colors.text }">A</b></VxButton>
        <input v-model="colors.text" type="color" aria-label="Pick the text color" title="Pick the text color" @change="chain().setColor(colors.text).run()">
      </span>
      <span class="color">
        <VxButton size="sm" icon label="Highlight" @click="chain().setBackgroundColor(colors.back).run()"><b class="mark" :style="{ backgroundColor: colors.back }">A</b></VxButton>
        <input v-model="colors.back" type="color" aria-label="Pick the highlight color" title="Pick the highlight color" @change="chain().setBackgroundColor(colors.back).run()">
      </span>
      <VxButton size="sm" icon label="Bullet list" :pressed="on('bulletList')" @click="chain().toggleBulletList().run()"><VxIcon name="list" /></VxButton>
      <VxButton size="sm" icon label="Numbered list" :pressed="on('orderedList')" @click="chain().toggleOrderedList().run()">1.</VxButton>
      <VxButton size="sm" icon label="Quote" :pressed="on('blockquote')" @click="chain().toggleBlockquote().run()">”</VxButton>
      <VxButton size="sm" label="Center" :pressed="on({ textAlign: 'center' })" @click="chain().toggleTextAlign('center').run()">Center</VxButton>
      <VxButton size="sm" label="Horizontal line" @click="chain().setHorizontalRule().run()">Line</VxButton>
      <VxButton size="sm" label="Link" :pressed="on('link')" :aria-expanded="address !== null" @click="openLink">Link</VxButton>
      <VxButton size="sm" label="Remove the formatting" @click="chain().unsetAllMarks().clearNodes().unsetTextAlign().run()">Clear</VxButton>
    </template>
    <VxButton size="sm" label="Show the HTML" :pressed="source !== null" @click="toggleSource">HTML</VxButton>
  </div>
  <div v-if="address !== null && source === null" class="address">
    <VxInput v-model="address" aria-label="Link address" placeholder="https://" autocomplete="off" @keydown.enter.prevent="link" />
    <VxButton @click="link">Set link</VxButton>
  </div>
  <VxTextarea v-if="source !== null" :id="id" v-model="source" mono :rows="10" spellcheck="false" @update:model-value="model = cleanHtml($event)" />
  <EditorContent v-else :editor="editor" />
</template>

<style scoped>
.tools { display: flex; flex-wrap: wrap; gap: 6px; }
.color { display: inline-flex; }
.color input { width: 20px; height: 26px; padding: 0; border: 0; background: none; cursor: pointer; }
.mark { padding: 0 4px; border-radius: 3px; }
.address { display: flex; gap: 8px; }
:deep(.box) { height: auto; min-height: 160px; max-height: 45vh; padding: 10px 12px; overflow: auto; resize: vertical; line-height: 1.5; }
</style>
