import { describe, expect, it } from 'vitest'
import { byMonth, readQuery, showBorn, showDay, writeQuery } from '@/lib/album'
import type { Photo } from '@/lib/api'

const photo = (id: number, taken_on: string) => ({ id, taken_on }) as Photo

describe('the address', () => {
  it('reads the sort and one or more cats', () => {
    expect(readQuery({})).toEqual({ view: 'newest', cats: [] })
    expect(readQuery({ sort: 'liked', cat: 'mochi' })).toEqual({ view: 'liked', cats: ['mochi'] })
    expect(readQuery({ cat: ['mochi', 'bean', 'mochi'] })).toEqual({ view: 'newest', cats: ['mochi', 'bean'] })
  })
  it('leaves out what it does not know', () => {
    expect(readQuery({ sort: 'best', cat: ['No Cat', null, ''] })).toEqual({ view: 'newest', cats: [] })
  })
  it('is empty for the plain album', () => {
    expect(writeQuery('newest', [])).toEqual({ sort: undefined, cat: undefined })
    expect(writeQuery('mine', ['bean'])).toEqual({ sort: 'mine', cat: ['bean'] })
  })
})

describe('days', () => {
  // `new Date('2026-12-01')` is the evening of November 30 west of Greenwich.
  it('never move with the time zone', () => {
    const before = process.env.TZ
    for (const zone of ['America/Sao_Paulo', 'Asia/Tokyo']) {
      process.env.TZ = zone
      expect(showDay('2026-12-01')).toBe('December 1, 2026')
    }
    process.env.TZ = before
  })
  it('say as much of a born date as is known', () => {
    expect(['2023', '2023-10', '2023-10-19'].map(showBorn)).toEqual(['2023', 'October 2023', 'October 19, 2023'])
  })
})

describe('byMonth', () => {
  const photos = [photo(3, '2026-12-19'), photo(2, '2026-12-01'), photo(1, '2025-12-31')]
  it('groups by month and year, in order', () => {
    expect(byMonth(photos, 'newest').map((g) => [g.title, g.photos.map((p) => p.id)])).toEqual([
      ['December 2026', [3, 2]],
      ['December 2025', [1]],
    ])
  })
  it('is one untitled group for the other sorts', () => {
    expect(byMonth(photos, 'liked')).toEqual([{ title: '', photos }])
    expect(byMonth([], 'liked')).toEqual([])
  })
})
