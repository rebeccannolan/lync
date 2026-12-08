import type { RetreatVideo } from '@/data/retreats'
import { ScrollReveal } from '@/components/ui/scroll-reveal'

/** Turn a YouTube or Vimeo page link into an embeddable player URL. */
export function toEmbedUrl(raw: string): string | null {
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return null
  }
  const host = u.hostname.replace(/^www\.|^m\./, '')

  if (host === 'youtu.be') {
    const id = u.pathname.slice(1).split('/')[0]
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : null
  }
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const v = u.searchParams.get('v')
    if (v) return `https://www.youtube-nocookie.com/embed/${v}`
    const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)
    if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}`
    return null
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const m = u.pathname.match(/(\d+)/)
    return m ? `https://player.vimeo.com/video/${m[1]}` : null
  }
  return null
}

export function isPlayable(v: RetreatVideo): boolean {
  return Boolean(v.src || toEmbedUrl(v.url))
}

/**
 * One video. `framed` fills the same rounded 4:3 / 3:4 frame as the
 * intro photo (uploaded clips are cropped to fit, links stay 16:9).
 */
export function RetreatVideoPlayer({
  video,
  title,
  framed = false,
}: {
  video: RetreatVideo
  title: string
  framed?: boolean
}) {
  const label = video.caption || `${title} video`

  if (video.src) {
    if (framed) {
      return (
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-dark sm:aspect-[3/4]">
          <video
            className="absolute inset-0 h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            controls
            preload="metadata"
            aria-label={label}
          >
            <source src={video.src} type={video.mimeType} />
          </video>
        </div>
      )
    }
    return (
      <video
        className="mx-auto block max-h-[80vh] w-auto max-w-full rounded-2xl bg-dark"
        autoPlay
        muted
        loop
        playsInline
        controls
        preload="metadata"
        aria-label={label}
      >
        <source src={video.src} type={video.mimeType} />
      </video>
    )
  }

  const embed = toEmbedUrl(video.url)
  if (!embed) return null
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-dark">
      <iframe
        src={embed}
        title={label}
        className="absolute inset-0 h-full w-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        loading="lazy"
      />
    </div>
  )
}

/** Extra videos (2nd onwards) in their own section under the intro. */
export function RetreatVideos({ videos, title }: { videos: RetreatVideo[]; title: string }) {
  const playable = videos.filter(isPlayable)
  if (playable.length === 0) return null

  return (
    <section className="pb-16 md:pb-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <ScrollReveal>
          <div
            className={
              playable.length === 1
                ? 'mx-auto max-w-4xl'
                : 'grid items-start gap-4 md:grid-cols-2 md:gap-6'
            }
          >
            {playable.map((video, i) => (
              <figure key={i}>
                <RetreatVideoPlayer video={video} title={title} />
                {video.caption && (
                  <figcaption className="mt-3 text-center text-sm text-muted">
                    {video.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}
