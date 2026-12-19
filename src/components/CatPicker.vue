<script setup lang="ts">
// Which cats are in a photo: their ids, picked by name.
import { VxTagInput } from '@vex/ui'
import { computed } from 'vue'
import type { CatRef } from '@/lib/api'

const props = defineProps<{ cats: CatRef[]; id?: string; disabled?: boolean }>()
const model = defineModel<number[]>({ required: true })
const options = computed(() => props.cats.map((c) => ({ value: String(c.id), label: c.name })))
const values = computed({ get: () => model.value.map(String), set: (v) => (model.value = v.map(Number)) })
</script>

<template>
  <VxTagInput :id="id" v-model="values" :options="options" :max="20" :placeholder="cats.length ? 'Add a cat' : 'No cats yet'" :disabled="disabled" />
</template>
