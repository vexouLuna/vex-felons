import { beforeEach, expect, it, vi } from 'vitest'

const request = vi.hoisted(() => vi.fn())
vi.mock('@/lib/session', () => ({ account: { ready: { value: true }, refresh: vi.fn(), request } }))

import { changes, deleteCat, editPhoto, forgetPass, listPhotos, uploadPhoto } from '@/lib/api'

const answer = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status })
const calls: { path: string; init: RequestInit }[] = []
/** vex-gallery, answering writes from `writes` in turn; each session gives the next pass. */
let writes: Response[] = []
let passes = 0

beforeEach(() => {
  forgetPass()
  calls.length = passes = 0
  request.mockReset().mockImplementation(async () => answer(200, { code: 'one-time' }))
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    calls.push({ path, init })
    return path === '/api/v2/session' ? answer(200, { token: `pass-${++passes}` }) : writes.shift()!
  })
})
const bearer = (i: number) => new Headers(calls[i]!.init.headers).get('Authorization')

it('gets one pass for several writes', async () => {
  writes = [answer(204), answer(204)]
  const before = changes.value
  await Promise.all([deleteCat('a'), deleteCat('b')])
  expect(request).toHaveBeenCalledTimes(1)
  expect(calls.map((c) => c.path)).toEqual(['/api/v2/session', '/api/v2/cats/a', '/api/v2/cats/b'])
  expect([bearer(1), bearer(2)]).toEqual(['Bearer pass-1', 'Bearer pass-1'])
  expect(changes.value).toBe(before + 2)
})

it('gets a new pass when the old one ran out, once', async () => {
  const refused = () => answer(401, { code: 'unauthenticated' })
  writes = [refused(), answer(200, { id: 1 })]
  await editPhoto(1, { text: 'x' })
  expect([bearer(1), bearer(3)]).toEqual(['Bearer pass-1', 'Bearer pass-2'])
  writes = [refused(), refused()]
  await expect(editPhoto(1, { text: 'x' })).rejects.toMatchObject({ status: 401 })
})

it('asks again after a pass could not be had', async () => {
  request.mockImplementationOnce(async () => answer(401, { code: 'signed_out' }))
  await expect(deleteCat('a')).rejects.toThrow('signed out')
  writes = [answer(204)]
  await deleteCat('a')
})

it('uploads leave out what is empty, so the server picks the date', async () => {
  writes = [answer(201, { id: 5 })]
  await uploadPhoto(new File(['x'], 'a.jpg'), { text: ' ', taken_on: '', cats: [1, 2] })
  const form = calls[1]!.init.body as FormData
  expect([...form.keys()]).toEqual(['file', 'cats', 'cats'])
  expect(form.getAll('cats')).toEqual(['1', '2'])
})

it('says what is wrong in words', async () => {
  writes = [
    answer(422, { code: 'invalid', errors: [{ loc: ['body', 'born'], msg: 'born is in the future' }] }),
    answer(409, { code: 'slug_taken', detail: 'Another cat has that address.' }),
    new Response('<html>bad gateway</html>', { status: 502 }),
  ]
  await expect(deleteCat('a')).rejects.toThrow('born: born is in the future')
  await expect(deleteCat('a')).rejects.toThrow('Another cat has that address.')
  await expect(deleteCat('a')).rejects.toThrow('Something went wrong (502)')
})

it('asks for photos by sort, every cat and ids', async () => {
  writes = [answer(200, { items: [], next_cursor: null })]
  await listPhotos({ sort: 'liked', cats: ['a', 'b'], ids: ['3', '4'], cursor: 'c=' })
  expect(calls[0]!.path).toBe('/api/v2/photos?sort=liked&limit=48&cat=a&cat=b&ids=3%2C4&cursor=c%3D')
})
