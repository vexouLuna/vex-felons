// Who is signed in, and the likes and comments, both from vex-auth.
import { createAccount } from '@vex/ui/account'
import { createSocial, type LikeState } from '@vex/ui/social'
import { computed, reactive } from 'vue'

export const account = createAccount()
export const social = createSocial(account, 'cats')

const OWNERS = (import.meta.env.VITE_OWNER_IDS || '38656648').split(',').map((id) => id.trim())
/** Whether to show the upload and edit buttons. vex-gallery checks for itself who may use them. */
export const isOwner = computed(() => !!account.user.value && OWNERS.includes(account.user.value.id))

/** Likes this tab has seen change, by photo id: the album's own numbers can be some seconds old. */
export const likes = reactive(new Map<number, LikeState>())
