// The formatting a cat's description can have: a small part of Markdown, kept as plain text. vex-gallery's `plain()`
// takes the same marks out for link previews; change both together.
import { h, type FunctionalComponent, type VNodeChild } from 'vue'

const LINK = /\[([^[\]\n]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/
const BOLD = /\*\*(?=\S)(.+?)(?<=\S)\*\*(?!\*)/
const ITALIC = /\*(?=[^\s*])((?:\*\*[^*]+\*\*|[^*])+?)(?<=\S)\*/
const INLINE = new RegExp(`${LINK.source}|${BOLD.source}|${ITALIC.source}`)
const ITEM = /^\s*[-*] +(?=\S)/

function inline(line: string, links: boolean): VNodeChild[] {
  const found = INLINE.exec(line)
  if (!found) return line ? [line] : []
  const [all, label, href, bold, italic] = found
  const inner = inline((label ?? bold ?? italic)!, links && !href)
  const node = !href ? [h(bold ? 'strong' : 'em', inner)] : links ? [h('a', { href, target: '_blank', rel: 'noopener' }, inner)] : inner
  return [line.slice(0, found.index), ...node, ...inline(line.slice(found.index + all.length), links)]
}

/** The text with its formatting. `plainLinks` shows only a link's words, for inside another link. */
export const FormattedText: FunctionalComponent<{ text: string; plainLinks?: boolean }> = ({ text, plainLinks }) => {
  const blocks: { list: boolean; lines: VNodeChild[][] }[] = []
  let open = false
  for (const line of text.split('\n')) {
    if (!line.trim()) {
      open = false
      continue
    }
    const list = ITEM.test(line)
    if (!open || blocks.at(-1)!.list !== list) blocks.push({ list, lines: [] })
    blocks.at(-1)!.lines.push(inline(line.replace(ITEM, ''), !plainLinks))
    open = true
  }
  return h('div', { class: 'formatted' }, blocks.map(({ list, lines }) =>
    list ? h('ul', lines.map((l) => h('li', l))) : h('p', lines.flatMap((l, i) => (i ? [h('br'), ...l] : l)))))
}
FormattedText.props = { text: { type: String, required: true }, plainLinks: Boolean }

export type Mark = 'bold' | 'italic' | 'link' | 'list'
/** Put `text` in place of `from`..`to`, then select `start`..`end`. */
export interface Change { from: number; to: number; text: string; start: number; end: number }

/** What a formatting button does to the selection. Bold, italic and list come off again when all of it has them. */
export function applyMark(value: string, from: number, to: number, mark: Mark): Change {
  if (mark === 'link') {
    const label = value.slice(from, to).replace(/\s+/g, ' ').trim() || 'link text'
    const at = from + label.length + 3
    return { from, to, text: `[${label}](https://)`, start: at, end: at + 'https://'.length }
  }
  if (mark === 'list') {
    from = value.lastIndexOf('\n', from - 1) + 1
    const end = value.indexOf('\n', to)
    to = end < 0 ? value.length : end
  } else if (from === to) {
    const stars = mark === 'bold' ? '**' : '*'
    return { from, to, text: `${stars}${mark}${stars}`, start: from + stars.length, end: from + stars.length + mark.length }
  }
  // Marks don't reach over a line's end, so each line gets its own, inside its list dash and outer spaces.
  const lines = value.slice(from, to).split('\n').map((line) => {
    const [, lead, core, trail] = /^(\s*(?:[-*] +)?)(.*?)(\s*)$/.exec(line)!
    return { line, lead: lead!, core: core!, trail: trail! }
  })
  const size = mark === 'bold' ? 2 : 1
  const has = ({ line, core }: (typeof lines)[number]) => {
    if (mark === 'list') return ITEM.test(line)
    const stars = Math.min(/^\**/.exec(core)![0].length, /\**$/.exec(core)![0].length)
    return core.length > 2 * stars && (mark === 'bold' ? stars >= 2 : stars % 2 === 1)
  }
  const filled = lines.filter((l) => l.core)
  const off = filled.length > 0 && filled.every(has)
  const text = lines.map((l) => {
    if (mark === 'list') {
      if (off) return l.line.replace(ITEM, '')
      return (l.core || lines.length === 1) && !has(l) ? `- ${l.line.trimStart()}` : l.line
    }
    if (!l.core || has(l) !== off) return l.line
    const stars = '*'.repeat(size)
    return l.lead + (off ? l.core.slice(size, -size) : stars + l.core + stars) + l.trail
  }).join('\n')
  const caret = mark === 'list' && lines.length === 1
  return { from, to, text, start: caret ? from + text.length : from, end: from + text.length }
}
