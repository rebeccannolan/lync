/** Short link for the WhatsApp groups: writes to the owner's WhatsApp Business number.
 *  WhatsApp's welcome message starts on "joined the lync group": keep those words.
 *  Not in next.config.ts, because redirects there break on the heart. */
const CHAT = 'https://wa.me/34623926253?text=hi%20lync%21%20i%20just%20joined%20the%20lync%20group%20%F0%9F%A4%8D'

export const GET = () => new Response(null, { status: 307, headers: { Location: CHAT, 'X-Robots-Tag': 'noindex, nofollow' } })
