// vex-gallery's JSON, in its own field names.
import { twitchUserLookup } from '@vex/platform-web/chat'
import { ref } from 'vue'
import { account } from './session'

export interface Picture {
  /** About 1600 px on its longest side. */
  url: string
  /** The same picture, about 480 px. */
  small_url: string
  width: number
  height: number
}

export interface CatRef {
  id: number
  slug: string
  name: string
}

export interface Photo extends Picture {
  id: number
  text: string
  /** YYYY-MM-DD */
  taken_on: string
  cats: CatRef[]
  /** Null while vex-gallery can't reach vex-auth. */
  likes: number | null
  comments: number | null
  /** When it was uploaded, ISO 8601. */
  created_at: string
  /** Who uploaded it; null until vex-gallery knows their name. */
  added_by: { id: string; login: string; display_name: string } | null
}

export interface PhotoDetail extends Photo {
  newer_id: number | null
  older_id: number | null
}

export interface Cat extends CatRef {
  /** YYYY, YYYY-MM or YYYY-MM-DD */
  born: string | null
  age: string | null
  description: string
  portrait: Picture | null
  /** The photo chosen as portrait; null when it's just the newest one. */
  portrait_id: number | null
  photos: number
}

export type Sort = 'newest' | 'oldest' | 'liked' | 'commented' | 'shuffle'

export interface PhotoQuery {
  sort: Sort
  /** Slugs; several means photos with all of them. */
  cats?: string[]
  ids?: string[]
  cursor?: string | null
}

export interface PhotoEdit {
  text?: string
  taken_on?: string
  cats?: number[]
}

export interface CatEdit {
  name?: string
  slug?: string
  born?: string | null
  description?: string
  portrait_id?: number | null
}

/** What someone may do here. */
export interface Access {
  upload: boolean
  cats: boolean
  moderate: boolean
  owner: boolean
}

export interface PersonEdit {
  login: string
  upload: boolean
  cats: boolean
  moderate: boolean
  comment: boolean
}

export interface Person extends Omit<PersonEdit, 'login'> {
  id: string
  login: string | null
}

/** Set on the server: may do everything, and nobody can change them. */
export interface Owner {
  id: string
  login: string | null
}

/** What someone who isn't on the people list may do. */
export const ANYONE = { upload: false, cats: false, moderate: false, comment: true }

/** A refusal; `message` is for people. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function problem(res: Response): Promise<ApiError> {
  let body: { code?: string; detail?: string; errors?: { loc: unknown[]; msg: string }[] } = {}
  try {
    body = await res.json()
  } catch {
    // Not vex-gallery's answer, e.g. the proxy's own error page.
  }
  if (res.status === 413) return new ApiError(413, 'too_large', 'That file is too big: 40 MB at most.')
  const first = body.errors?.[0]
  const why = first ? `${String(first.loc.at(-1) ?? 'value')}: ${first.msg.replace(/^Value error, /, '')}` : body.detail
  return new ApiError(res.status, body.code ?? 'error', why ?? `Something went wrong (${res.status}). Try again.`)
}

async function call<T>(path: string, init: RequestInit = {}, send: typeof fetchWithPass = fetch): Promise<T> {
  let res: Response
  try {
    res = await send(`/api/v2${path}`, init)
  } catch (e) {
    if (init.signal?.aborted || e instanceof ApiError) throw e
    throw new ApiError(0, 'unreachable', "Couldn't reach the server. Try again.")
  }
  if (!res.ok) throw await problem(res)
  return (res.status === 204 ? undefined : await res.json()) as T
}

// ── reading ─────────────────────────────────────────────────────────────────

export interface PhotoPage {
  items: Photo[]
  next_cursor: string | null
}

export function listPhotos(query: PhotoQuery, signal?: AbortSignal): Promise<PhotoPage> {
  const params = new URLSearchParams({ sort: query.sort, limit: '48' })
  for (const slug of query.cats ?? []) params.append('cat', slug)
  if (query.ids) params.set('ids', query.ids.join(','))
  if (query.cursor) params.set('cursor', query.cursor)
  return call(`/photos?${params}`, { signal })
}

export const getPhoto = (id: string, signal?: AbortSignal) => call<PhotoDetail>(`/photos/${encodeURIComponent(id)}`, { signal })
export const listCats = async (signal?: AbortSignal) => (await call<{ items: Cat[] }>('/cats', { signal })).items
export const getCat = (slug: string, signal?: AbortSignal) => call<Cat>(`/cats/${encodeURIComponent(slug)}`, { signal })

export const getAccess = (userId: string) => call<Access>(`/access/${userId}`)

// ── with a pass ────────────────────────────────────────────────────────

/** Goes up with every change made here, so pages that stay open in the background load again. */
export const changes = ref(0)

// The upload pass lasts an hour. Kept in memory only: a reload just asks for another.
let pass: Promise<string> | null = null

async function newPass(): Promise<string> {
  let res: Response
  try {
    if (!account.ready.value) await account.refresh() // the request needs its CSRF token
    res = await account.request('/v2/codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: 'gallery' }),
    })
  } catch {
    throw new ApiError(0, 'unreachable', "Couldn't reach the sign-in service. Try again.")
  }
  if (res.status === 401) throw new ApiError(401, 'signed_out', 'You were signed out. Sign in and try again.')
  if (!res.ok) throw await problem(res)
  const { code } = (await res.json()) as { code: string }
  const made = await call<{ token: string }>('/session', json('POST', { code }))
  return made.token
}

function currentPass(): Promise<string> {
  if (!pass) {
    const asked = (pass = newPass())
    asked.catch(() => pass === asked && (pass = null))
  }
  return pass
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

/** fetch() with the upload pass, and with a new one if that ran out. */
export async function fetchWithPass(url: string, init: RequestInit = {}): Promise<Response> {
  const send = async () => {
    const headers = new Headers(init.headers)
    headers.set('Authorization', `Bearer ${await currentPass()}`)
    return fetch(url, { ...init, headers })
  }
  const res = await send()
  if (res.status !== 401) return res
  pass = null
  return send()
}

async function write<T>(path: string, init: RequestInit): Promise<T> {
  const done = await call<T>(path, init, fetchWithPass)
  changes.value++
  return done
}

/** Signing in as someone else must not go on with the last user's pass. */
export const forgetPass = () => (pass = null)

export function uploadPhoto(file: File, about: { text: string; taken_on: string; cats: number[] }): Promise<Photo> {
  const form = new FormData()
  form.set('file', file)
  if (about.text.trim()) form.set('text', about.text)
  if (about.taken_on) form.set('taken_on', about.taken_on)
  for (const id of about.cats) form.append('cats', String(id))
  return write('/photos', { method: 'POST', body: form })
}

export const editPhoto = (id: number, edit: PhotoEdit) => write<Photo>(`/photos/${id}`, json('PATCH', edit))
export const deletePhoto = (id: number) => write<void>(`/photos/${id}`, { method: 'DELETE' })
export const addCat = (cat: CatEdit) => write<Cat>('/cats', json('POST', cat))
export const editCat = (slug: string, edit: CatEdit) => write<Cat>(`/cats/${encodeURIComponent(slug)}`, json('PATCH', edit))
export const deleteCat = (slug: string) => write<void>(`/cats/${encodeURIComponent(slug)}`, { method: 'DELETE' })

// ── people and comments ─────────────────────────────────────────────────────

export const listPeople = (signal?: AbortSignal) => call<{ items: Person[]; owners: Owner[] }>('/people', { signal }, fetchWithPass)
export const savePerson = (id: string, person: PersonEdit) => call<Person>(`/people/${id}`, json('PUT', person), fetchWithPass)
/** Someone else's comment, as a moderator. */
export const removeComment = (id: number) => call<void>(`/comments/${id}`, { method: 'DELETE' }, fetchWithPass)

// doomtp-bot's public Twitch profiles.
const lookup = twitchUserLookup('https://dtp.vexoul.net/api/v2/twitch/users')
/** Someone's name as it is now: people are kept by id, and a name can change. */
export const currentLogin = async (id: string) => (await lookup({ id }))?.login
export const findTwitchUser = (login: string) => lookup({ login: login.trim().replace(/^@/, '').toLowerCase() })
