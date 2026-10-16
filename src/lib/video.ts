// URLs de YouTube → URL de embed (mismo allowlist que el back).
export function toYouTubeEmbed(raw: string): string | null {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return null
  }
  const host = url.hostname.toLowerCase()
  let id: string | null = null
  if (host === 'youtu.be') {
    id = url.pathname.split('/').filter(Boolean)[0] ?? null
  } else if (
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'www.youtube-nocookie.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (url.pathname === '/watch') {
      id = url.searchParams.get('v')
    } else {
      const parts = url.pathname.split('/').filter(Boolean)
      if ((parts[0] === 'embed' || parts[0] === 'shorts') && parts[1]) {
        id = parts[1]
      }
    }
  }
  if (!id || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) return null
  return `https://www.youtube-nocookie.com/embed/${id}`
}
