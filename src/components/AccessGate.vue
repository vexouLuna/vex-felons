<script setup lang="ts">
// Shows its content to someone who may do `what`, and everyone else why they can't see it.
import { VxButton, VxCallout, VxEmptyState, VxSpinner } from '@vex/ui'
import { access, accessError, can, loadAccess } from '@/lib/access'
import type { Access } from '@/lib/api'
import { account } from '@/lib/session'

defineProps<{ what: keyof Access; /** "to upload photos" */ to: string }>()
</script>

<template>
  <VxEmptyState v-if="account.ready.value && !account.user.value" title="Signed out" :text="`Sign in ${to}.`">
    <template #actions><VxButton variant="primary" :disabled="!account.enabled" @click="account.signIn()">Sign in with Twitch</VxButton></template>
  </VxEmptyState>
  <VxCallout v-else-if="accessError" tone="error" title="Couldn't check what you may do">
    {{ accessError }}
    <template #actions><VxButton size="sm" @click="loadAccess()">Try again</VxButton></template>
  </VxCallout>
  <div v-else-if="!access" class="row"><VxSpinner /></div>
  <VxEmptyState v-else-if="!can[what]" title="Not for this account" :text="`You aren't allowed ${to}. You can like and comment on every photo.`">
    <template #actions><VxButton to="/" variant="primary">All photos</VxButton></template>
  </VxEmptyState>
  <slot v-else />
</template>
