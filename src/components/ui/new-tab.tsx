import { RETREATS_URL } from '@/lib/constants'

const opensNewTab = (href: string) => href.startsWith(RETREATS_URL)

/** Link props: the retreats site opens in a new tab, pages of this site don't. */
export function newTabProps(href: string) {
  // No "noreferrer": the retreats site may see that visitors came from here.
  return opensNewTab(href) ? { target: '_blank', rel: 'noopener' } : {}
}

/** Goes inside the same link, for screen readers. */
export function NewTabHint({ href }: { href: string }) {
  return opensNewTab(href) ? <span className="sr-only"> (opens in a new tab)</span> : null
}
