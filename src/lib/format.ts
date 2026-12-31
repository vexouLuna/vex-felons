// A cat's description is HTML from the editor. Only what is listed here is ever shown, so whoever may edit a cat can't
// put a script or their own page parts on the site.

// Nothing the editor can't keep: opening a description would lose it.
const BLOCKS = new Set(['p', 'div', 'h1', 'h2', 'h3', 'ul', 'ol', 'blockquote', 'hr'])
const INLINE = new Set(['a', 'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'code', 'span', 'br', 'li'])
/** Other tags go and leave their text; of these the text goes too. */
const DROPPED = new Set(['script', 'style', 'title', 'template', 'noscript', 'textarea', 'select', 'object', 'iframe', 'form', 'svg', 'math'])
const STYLES = ['color', 'background-color', 'text-align']

export interface CleanOptions {
  /** False for pasted text: another page's black letters can't be read here. */
  styles?: boolean
  /** False inside another link: only the words stay. */
  links?: boolean
}

function webAddress(href: string | null): string | null {
  const url = URL.canParse(href ?? '') ? new URL(href!) : null
  return url && ['https:', 'http:', 'mailto:'].includes(url.protocol) ? url.href : null
}

function copy(from: Node, to: Element, options: CleanOptions) {
  const doc = to.ownerDocument
  for (const node of from.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) to.append(node.textContent!)
    if (node.nodeType !== Node.ELEMENT_NODE) continue
    const el = node as HTMLElement
    const tag = el.localName
    if (DROPPED.has(tag)) continue
    const href = tag === 'a' && options.links !== false ? webAddress(el.getAttribute('href')) : null
    if (!(BLOCKS.has(tag) || INLINE.has(tag)) || (tag === 'a' && !href)) {
      copy(el, to, options)
      continue
    }
    const made = doc.createElement(tag)
    if (href) {
      made.setAttribute('href', href)
      made.setAttribute('target', '_blank')
      made.setAttribute('rel', 'noopener')
    }
    // The editor has colors on text only, never on a whole line.
    const colored = /^(p|h[1-3])$/.test(tag) ? doc.createElement('span') : made
    for (const name of options.styles === false ? [] : STYLES) {
      const value = el.style.getPropertyValue(name)
      if (value) (name === 'text-align' ? made : colored).style.setProperty(name, value)
    }
    copy(el, colored, options)
    if (colored !== made && colored.hasAttribute('style')) made.append(colored)
    else if (colored !== made) made.append(...colored.childNodes)
    to.append(made)
  }
}

/** The same HTML with only the allowed parts, always starting with a block; empty when there is nothing to see. */
export function cleanHtml(html: string, options: CleanOptions = {}): string {
  // A document of its own: nothing in it loads or runs.
  const { body } = new DOMParser().parseFromString(html, 'text/html')
  const all = body.ownerDocument.createElement('div')
  copy(body, all, options)
  if (!all.textContent!.trim() && !all.querySelector('hr')) return ''
  let line: Element | null = null
  for (const node of [...all.childNodes]) {
    if (BLOCKS.has((node as Element).localName)) line = null
    else if (line) line.append(node)
    else if (node.textContent!.trim()) {
      line = body.ownerDocument.createElement('p')
      node.replaceWith(line)
      line.append(node)
    } else node.remove()
  }
  while (all.lastElementChild?.matches('p:empty')) all.lastElementChild.remove()
  return all.innerHTML
}

/** Stored text as HTML. Until 2026-12-23 it was plain, with **bold** and *italic*; it stays so until its next save. */
export function toHtml(text: string): string {
  if (/^<(p|div|h[1-3]|ul|ol|blockquote|hr)\b/.test(text)) return text
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*(?!\*)/g, '<b>$1</b>')
    .replace(/\*(?=[^\s*])([^*\n]+?)(?<=\S)\*/g, '<i>$1</i>')
    .split(/\n\s*\n/)
    .map((p) => p.trim() && `<p>${p.trim().replace(/\n/g, '<br>')}</p>`)
    .join('')
}
