import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import { applyMark, FormattedText, type Mark } from '@/lib/format'

const show = async (text: string, plainLinks = false) =>
  (await renderToString(createSSRApp({ render: () => h(FormattedText, { text, plainLinks }) }))).replace(/<!--.*?-->/g, '').replace(/^<div class="formatted">|<\/div>$/g, '')

describe('FormattedText', () => {
  it.each([
    ['one\ntwo\n\n\nthree - four', '<p>one<br>two</p><p>three - four</p>'],
    ['**a** *b* ***c***', '<p><strong>a</strong> <em>b</em> <strong><em>c</em></strong></p>'],
    ['**a *b* c** *d **e** f*', '<p><strong>a <em>b</em> c</strong> <em>d <strong>e</strong> f</em></p>'],
    ['Likes:\n- *fish*\n* naps\n\n- again', '<p>Likes:</p><ul><li><em>fish</em></li><li>naps</li></ul><ul><li>again</li></ul>'],
    ['2 * 3 * 4, **, * and **open', '<p>2 * 3 * 4, **, * and **open</p>'],
    ['[**a** b](https://x.test/a_(b)?c=1)', '<p><a href="https://x.test/a_(b)?c=1" target="_blank" rel="noopener"><strong>a</strong> b</a></p>'],
  ])('%j', async (text, html) => expect(await show(text)).toBe(html))

  it('never lets HTML or a script link through', async () => {
    expect(await show('<img src=x onerror=alert(1)> **<b>**')).toBe('<p>&lt;img src=x onerror=alert(1)&gt; <strong>&lt;b&gt;</strong></p>')
    expect(await show('[a](javascript:alert(1))')).toBe('<p>[a](javascript:alert(1))</p>')
    expect(await show('[a](https://x.test/"onclick="alert)')).not.toContain('"onclick')
  })
  it('shows only the words of a link inside another link', async () => {
    expect(await show('see [*this*](https://x.test)', true)).toBe('<p>see <em>this</em></p>')
  })
})

/** `|` marks the two ends of the selection. */
function press(marked: string, mark: Mark) {
  const from = marked.indexOf('|')
  const to = marked.lastIndexOf('|') - 1
  const value = marked.replaceAll('|', '')
  const c = applyMark(value, from, Math.max(from, to), mark)
  const next = value.slice(0, c.from) + c.text + value.slice(c.to)
  return `${next.slice(0, c.start)}|${next.slice(c.start, c.end)}|${next.slice(c.end)}`
}

describe('applyMark', () => {
  it.each<[string, Mark, string]>([
    ['a |b |c', 'bold', 'a |**b** |c'],
    ['a |**b**| c', 'bold', 'a |b| c'],
    ['|**b**|', 'italic', '|***b***|'],
    ['|***b***|', 'bold', '|*b*|'],
    ['a ||', 'bold', 'a **|bold|**'],
    ['|- a\n\nb|', 'bold', '|- **a**\n\n**b**|'],
    ['a |b| c', 'link', 'a [b](|https://|) c'],
    ['||', 'link', '[link text](|https://|)'],
    ['x\na|\nb|b\ny', 'list', 'x\n|- a\n- bb|\ny'],
    ['|- a\n- b|', 'list', '|a\nb|'],
    ['a||', 'list', '- a||'],
    ['||', 'list', '- ||'],
  ])('%j %s', (before, mark, after) => expect(press(before, mark)).toBe(after))
})
