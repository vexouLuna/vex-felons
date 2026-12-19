import { expect, it, vi } from 'vitest'
import { aboutOf, sendAll, type About, type Item } from '@/lib/batch'

const batch: About = { text: 'nap time', taken_on: '2024-01-01', cats: [1] }
const item = (key: number, own: Partial<About> = {}): Item => ({ key, file: { name: `${key}.jpg` } as File, preview: '', own, state: 'waiting', error: '', id: null })

it('a photo follows the batch except where it was changed, also when changed to nothing', () => {
  expect(aboutOf(item(1), batch)).toEqual(batch)
  expect(aboutOf(item(1, { cats: [1, 2] }), batch)).toEqual({ ...batch, cats: [1, 2] })
  expect(aboutOf(item(1, { cats: [], text: '', taken_on: '' }), batch)).toEqual({ text: '', taken_on: '', cats: [] })
})

it('goes on past a failure, and sends only what is left the next time', async () => {
  const items = [item(1), item(2, { cats: [2] }), item(3)]
  const upload = vi.fn(async (file: File, about: About) => {
    if (file.name === '2.jpg' && upload.mock.calls.length < 4) throw new Error('The picture is damaged.')
    return { id: about.cats[0]! * 10 }
  })
  await sendAll(items, batch, upload)
  expect(items.map((i) => [i.state, i.id, i.error])).toEqual([['done', 10, ''], ['failed', null, 'The picture is damaged.'], ['done', 10, '']])
  await sendAll(items, batch, upload)
  expect(upload).toHaveBeenCalledTimes(4)
  expect([items[1]!.state, items[1]!.id, items[1]!.error]).toEqual(['done', 20, ''])
})
