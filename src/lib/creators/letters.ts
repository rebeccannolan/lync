import { SITE_URL } from '@/lib/constants'
import { clock } from '@/lib/utils'
import { dayText, type Level, madridDay, STORIES } from './rules'

/*
 * The first version of every email to a creator. The team reads it, changes
 * what she wants and sends it herself. Lowercase on purpose, like the brief.
 */
export const briefLink = (eventId: string) => `${SITE_URL}/creators/brief/${eventId}`
/** "tuesday 12 january, 19:00" */
export const whenText = (at: Date | string) => `${dayText(madridDay(at), true)}, ${clock(new Date(at))}`

interface Event {
  id: string
  title: string
  place: string
  starts_at: Date | string
}
const first = (name: string) => name.trim().split(/\s+/)[0]
/** Kept in the server's settings, because this repository is public. */
export const notYetCode = () => process.env.CREATORS_NOT_YET_CODE?.trim() ?? ''

export const inviteDraft = (name: string, event: Event, videoDue: string) => ({
  subject: `come to ${event.title.toLowerCase()} with us 🤍`,
  body: `hi ${first(name)},

we watched your videos and we'd love to have you at ${event.title.toLowerCase()}. your spot is on us.

when: ${whenText(event.starts_at)}
where: ${event.place.toLowerCase()}

in exchange, you post one video and ${STORIES} stories. come as a guest first, the rest is easy. here's your brief, with ideas and dates:
${briefLink(event.id)}

please post your video by ${dayText(videoDue, true)}. your ticket is a gift, so use the partnership label on your post.

do you want to come? just reply yes to this email.

the lync team 🤍`,
})

export const remindDraft = (name: string, event: Event, videoDue: string, now = new Date()) => ({
  subject: `your video from ${event.title.toLowerCase()} 🤍`,
  body: `hi ${first(name)},

${new Date(event.starts_at) > now ? `see you at ${event.title.toLowerCase()} on ${whenText(event.starts_at)}!` : `thank you for coming to ${event.title.toLowerCase()}!`} a little reminder about your video: ${videoDue < madridDay(now) ? `it was for ${dayText(videoDue, true)}` : `please post it by ${dayText(videoDue, true)}`}.

here's your brief again:
${briefLink(event.id)}

when it's online, reply with the link. do you need more time? just tell us.

the lync team 🤍`,
})

export function notYetDraft(name: string, levels: Level[]) {
  const from = levels.length ? Math.min(...levels.map((l) => l.from)) : 0
  const code = notYetCode()
  return {
    subject: 'thank you for applying 🤍',
    body: `hi ${first(name)},

thank you for applying to the lync creator program. we can't offer you a free event yet, but please don't stop making videos.

${from ? `we start with girls whose videos usually get ${from.toLocaleString('en-US')} views or more. ` : ''}views and real comments matter more than followers. when yours grow, apply again: ${SITE_URL}/creators
${code ? `\nuntil then, here's 10% off an event: type ${code} when you book.\n` : ''}
we'd love to meet you: ${SITE_URL}/events

the lync team 🤍`,
  }
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
/** The team's text in Lync's colors. Links become clickable; everything else stays plain text. */
export const toHtml = (subject: string, body: string) =>
  frame(subject, body, 'You get this because you applied to the LYNC creator program. Reply to this email if you want us to delete your details.')

function frame(subject: string, body: string, why: string, button?: { label: string; href: string }): string {
  const inside = (text: string) =>
    escape(text).replace(/https:\/\/[^\s<]+[^\s<.,!?]/g, (url) => `<a href="${url}" style="color:#2B60C4">${url}</a>`).replaceAll('\n', '<br>')
  const lines = body.split(/\n{2,}/).map((text) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#333">${inside(text)}</p>`)
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(subject)}</title></head>
<body style="margin:0;background:#F3EFE7;font-family:Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:24px;overflow:hidden">
<tr><td style="background:#2F73D0;padding:22px 28px"><img src="${SITE_URL}/brand/LOGO_WHITETEXT_NOBG.png" alt="LYNC" height="26" style="display:block;height:26px;border:0;color:#fff;font-size:22px;font-weight:700"></td></tr>
<tr><td style="padding:28px 28px 12px">${lines.join('\n')}${button ? `<p style="margin:4px 0 24px"><a href="${button.href}" style="display:inline-block;padding:14px 26px;border-radius:999px;background:#2B60C4;color:#fff;font-size:16px;font-weight:600;text-decoration:none">${button.label}</a></p>` : ''}</td></tr></table>
<p style="max-width:440px;margin:18px auto 0;font-size:13px;line-height:1.5;color:#5f5b53">${escape(why)}</p>
</td></tr></table></body></html>`
}

/** To the team. Never put anything about the girl in here: inboxes are shared and forwarded. */
export function alertLetter() {
  const subject = 'New creator application'
  const body = 'Someone applied to the creator program. There may be more than one by now.'
  const why = 'You get this because your email is on the LYNC team list. We send it once every 30 minutes at most.'
  const button = { label: 'Open the creators page', href: `${SITE_URL}/admin/creators` }
  return { subject, text: `${body}\n\n${button.label}: ${button.href}\n\n${why}`, html: frame(subject, body, why, button) }
}
