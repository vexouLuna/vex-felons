// A batch of photos to upload. Each follows what the whole batch says until its own field is changed.

export interface About {
  text: string
  /** YYYY-MM-DD; empty: the day the photo was taken. */
  taken_on: string
  cats: number[]
}

export interface Item {
  key: number
  file: File
  /** An object URL of the file, to show it. */
  preview: string
  /** Only what was set for this photo alone. */
  own: Partial<About>
  state: 'waiting' | 'sending' | 'done' | 'failed'
  error: string
  /** The photo it became. */
  id: number | null
}

/** What one photo is uploaded with. */
export const aboutOf = (item: Item, batch: About): About => ({ ...batch, ...item.own })

/** Sends every photo not sent yet, one after another, and goes on past the ones that fail. */
export async function sendAll(items: Item[], batch: About, upload: (file: File, about: About) => Promise<{ id: number }>): Promise<void> {
  for (const item of items) {
    if (item.state === 'done') continue
    item.state = 'sending'
    item.error = ''
    try {
      item.id = (await upload(item.file, aboutOf(item, batch))).id
      item.state = 'done'
    } catch (e) {
      item.error = e instanceof Error ? e.message : String(e)
      item.state = 'failed'
    }
  }
}
