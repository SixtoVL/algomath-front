function normalize(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
}

export function stripDuplicateHeading(html: string, title: string): string {
  if (!html || !title.trim()) return html
  try {
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')
    const first = doc.body.querySelector('h1, h2')
    if (first && normalize(first.textContent ?? '') === normalize(title)) {
      first.remove()
    }
    return doc.body.innerHTML
  } catch {
    return html
  }
}
