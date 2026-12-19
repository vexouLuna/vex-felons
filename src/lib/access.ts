// What the signed-in user may do here, and the comments with a moderator's powers. vex-gallery decides for itself on
// every change; this is only which buttons to show.
import { createSocial, type Social } from '@vex/ui/social'
import { computed, ref, watch } from 'vue'
import { getAccess, removeComment, type Access } from './api'
import { account } from './session'

const NONE: Access = { upload: false, cats: false, moderate: false, owner: false }
/** Null until it is known. */
export const access = ref<Access | null>(null)
export const accessError = ref('')
export const can = computed(() => access.value ?? NONE)

let asking = Promise.resolve()
async function ask(id: string | undefined) {
  access.value = null
  accessError.value = ''
  try {
    const found = id ? await getAccess(id) : NONE
    if (id === account.user.value?.id) access.value = found
  } catch (e) {
    if (id === account.user.value?.id) accessError.value = e instanceof Error ? e.message : String(e)
  }
}
export const loadAccess = () => (asking = ask(account.user.value?.id))
watch([() => account.ready.value, () => account.user.value?.id], ([ready]) => ready && loadAccess(), { immediate: true })

const isMine = (userId: string) => userId === account.user.value?.id

const base = createSocial(account, 'cats')
/** Comments by others. Removing one of those goes through vex-gallery, which keeps the log. */
const others = new Set<number>()
export const social: Social = {
  ...base,
  async comments(item, cursor, signal) {
    const [page] = await Promise.all([base.comments(item, cursor, signal), asking])
    for (const c of page.items) if (!isMine(c.user.id)) others.add(c.id)
    return { ...page, items: page.items.map((c) => ({ ...c, canDelete: isMine(c.user.id) || can.value.moderate })) }
  },
  deleteComment: (id) => (others.has(id) ? removeComment(id) : base.deleteComment(id)),
}
