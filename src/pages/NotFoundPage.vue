<script setup lang="ts">
import { VxButton, VxEmptyState } from '@vex/ui'

withDefaults(defineProps<{ title?: string; text?: string }>(), { title: 'Nothing here', text: "That page doesn't exist." })
</script>

<template>
  <VxEmptyState code="404" :title="title" :text="text">
    <template #actions><VxButton to="/" variant="primary">All photos</VxButton></template>
  </VxEmptyState>
</template>
