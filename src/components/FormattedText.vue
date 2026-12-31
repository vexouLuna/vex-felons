<script setup lang="ts">
// A cat's description, with its formatting. `plain-links` shows only a link's words, for inside another link.
import { computed } from 'vue'
import { cleanHtml, toHtml } from '@/lib/format'

const props = defineProps<{ text: string; plainLinks?: boolean }>()
const html = computed(() => cleanHtml(toHtml(props.text), { links: !props.plainLinks }))
</script>

<template>
  <div class="formatted" v-html="html"></div>
</template>
