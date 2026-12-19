// Who is signed in, from vex-auth.
import { createAccount } from '@vex/ui/account'
import type { LikeState } from '@vex/ui/social'
import { reactive } from 'vue'

export const account = createAccount()

/** Likes this tab has seen change, by photo id: the album's own numbers can be some seconds old. */
export const likes = reactive(new Map<number, LikeState>())
