// The album's address and grouping.
import type { LocationQuery, LocationQueryRaw } from 'vue-router'
import type { Photo, Sort } from './api'

/** The API's sorts, and "my likes": newest first, only the photos this person liked. */
export type View = Sort | 'mine'

export const VIEWS: { value: View; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'liked', label: 'Most liked' },
  { value: 'commented', label: 'Most commented' },
  { value: 'shuffle', label: 'Shuffle' },
  { value: 'mine', label: 'My likes' },
]

/** `?sort=liked&cat=mochi&cat=bean`; anything unknown is left out. */
export function readQuery(query: LocationQuery): { view: View; cats: string[] } {
  const view = VIEWS.find((v) => v.value === query.sort)?.value ?? 'newest'
  const cats = [query.cat ?? []].flat().filter((c): c is string => !!c && /^[a-z0-9-]{1,60}$/.test(c))
  return { view, cats: [...new Set(cats)].slice(0, 20) }
}

export const writeQuery = (view: View, cats: string[]): LocationQueryRaw => ({
  sort: view === 'newest' ? undefined : view,
  cat: cats.length ? cats : undefined,
})

/** A day's parts are used as they are: `new Date('2026-12-01')` is UTC, the evening before in the Americas. */
function localDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}
const FULL_DATE: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }
export const showDay = (day: string) => localDay(day).toLocaleDateString('en', FULL_DATE)
export const showMonth = (day: string) => localDay(day).toLocaleDateString('en', { year: 'numeric', month: 'long' })

/** The day an ISO 8601 moment falls on here. */
export const showUploaded = (at: string) => new Date(at).toLocaleDateString('en', FULL_DATE)

export interface Group {
  /** "December 2026"; empty for a sort that isn't by date. */
  title: string
  photos: Photo[]
}

/** Photos by month, in the order they come. */
export function byMonth(photos: Photo[], view: View): Group[] {
  if (!['newest', 'oldest', 'mine'].includes(view)) return photos.length ? [{ title: '', photos }] : []
  const groups: Group[] = []
  for (const photo of photos) {
    const title = showMonth(photo.taken_on)
    const last = groups.at(-1)
    if (last?.title === title) last.photos.push(photo)
    else groups.push({ title, photos: [photo] })
  }
  return groups
}

export const names = (cats: { name: string }[]) => cats.map((c) => c.name).join(' & ')

/** What a photo shows, for someone who can't see it. */
export const describe = (photo: Photo) => photo.text || `${names(photo.cats) || 'A cat'}, ${showDay(photo.taken_on)}`

/** A born date as far as it's known: "October 19, 2023", "October 2023", "2023". */
export const showBorn = (born: string) => (born.length === 4 ? born : born.length === 7 ? showMonth(`${born}-01`) : showDay(born))
