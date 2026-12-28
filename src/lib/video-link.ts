export interface Embed {
  src: string
  /** Name for the "Watch on ..." link. */
  site: string
  poster?: string
}

/** Turn a pasted video link into a player address. Null means it is a plain file link. */
export function toEmbed(raw: string): Embed | null {
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return null
  }
  const host = u.hostname.replace(/^(www|m)\./, '')
  const path = u.pathname

  if (host === 'instagram.com') {
    const m = path.match(/\/(reel|reels|p|tv)\/([\w-]+)/)
    return m && { src: `https://www.instagram.com/${m[1] === 'p' ? 'p' : 'reel'}/${m[2]}/embed/`, site: 'Instagram' }
  }
  if (host === 'tiktok.com') {
    const id = path.match(/\/video\/(\d+)/)?.[1]
    return id ? { src: `https://www.tiktok.com/player/v1/${id}?autoplay=1`, site: 'TikTok' } : null
  }
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id =
      host === 'youtu.be'
        ? path.split('/')[1]
        : (u.searchParams.get('v') ?? path.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1])
    return id ? { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`, site: 'YouTube' } : null
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = path.match(/\d+/)?.[0]
    return id ? { src: `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`, site: 'Vimeo' } : null
  }
  if ((host === 'stream.mux.com' && path.endsWith('.m3u8')) || host === 'player.mux.com') {
    const id = path.split('/')[1]?.replace('.m3u8', '')
    return id
      ? { src: `https://player.mux.com/${id}?autoplay=true`, site: 'Mux', poster: `https://image.mux.com/${id}/thumbnail.webp?width=640` }
      : null
  }
  if (host.endsWith('.cloudflarestream.com')) {
    const id = path.split('/')[1]
    return id
      ? { src: `https://${host}/${id}/iframe?autoplay=true`, site: 'Cloudflare', poster: `https://${host}/${id}/thumbnails/thumbnail.jpg?height=1000` }
      : null
  }
  return null
}

export function isPlayable(v: { src?: string; url?: string }): boolean {
  return Boolean(v.src || (v.url && (toEmbed(v.url) || /\.(mp4|webm|mov)(\?|$)/i.test(v.url))))
}
