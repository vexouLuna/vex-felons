// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { cleanHtml, toHtml } from '@/lib/format'

describe('cleanHtml', () => {
  it.each([
    '<h1>a</h1><h2>b</h2><h3>c</h3><hr><p>d<br><b>e</b> <i>f</i> <u>g</u> <s>h</s></p>',
    '<ul><li>a</li></ul><ol><li>b</li></ol><blockquote><p>c</p></blockquote>',
    '<p style="text-align: center;"><span style="color: rgb(255, 0, 0); background-color: rgb(0, 0, 255);">a</span></p>',
    '<p><a href="https://x.test/?a=1&amp;b=2" target="_blank" rel="noopener">a</a></p>',
  ])('keeps %s', (html) => {
    expect(cleanHtml(html)).toBe(html)
    expect(toHtml(html)).toBe(html)
  })

  it.each([
    ['<p onclick="x()" class="vx-btn" id="app">a</p>', '<p>a</p>'],
    ['<p>a<script>x()</script><style>*{}</style><img src=x onerror=x()><svg><text>b</text></svg></p>', '<p>a</p>'],
    ['<form><input name=childNodes></form><iframe src="https://x.test"></iframe>', ''],
    ['<p><a href="javascript:x()">a</a> <a href=" java\nscript:x()">b</a> <a href="/p/1">c</a></p>', '<p>a b c</p>'],
    ['<p style="position:fixed;inset:0;background-image:url(https://x.test)">a</p>', '<p>a</p>'],
    ['<noscript><p title="</noscript><img src=x onerror=x()>">', ''],
    ['<h2 style="color: gold; text-align: center">a <b>b</b></h2>', '<h2 style="text-align: center;"><span style="color: gold;">a <b>b</b></span></h2>'],
    ['a <b>b</b><p>c</p> ', '<p>a <b>b</b></p><p>c</p>'],
    ['<p>a</p><p></p><p>b</p><p></p>', '<p>a</p><p></p><p>b</p>'],
    ['<p><br></p>', ''],
    ['<hr>', '<hr>'],
  ])('cleans %s', (html, clean) => expect(cleanHtml(html)).toBe(clean))

  it('can leave out links and styles', () => {
    expect(cleanHtml('<p style="color: red"><a href="https://x.test"><b>a</b></a></p>', { links: false, styles: false })).toBe('<p><b>a</b></p>')
  })
})

it('shows the older descriptions as they were', () => {
  expect(toHtml("**Icey**\n*Provolone's brother*\n\n\nHe <3 fish & naps\n2 * 3 * 4")).toBe(
    "<p><b>Icey</b><br><i>Provolone's brother</i></p><p>He &lt;3 fish &amp; naps<br>2 * 3 * 4</p>",
  )
  expect(cleanHtml(toHtml('<img src=x onerror=x()>'))).toBe('<p>&lt;img src=x onerror=x()&gt;</p>')
})
