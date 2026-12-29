import { SITE_URL } from '@/lib/constants'
import type { MailKind } from './options'
import { NAME } from './words'

/*
 * Every email the Friends area sends. Short on purpose. Never put a last name,
 * a message, an answer or a reason for a report about someone in here: inboxes
 * are shared, forwarded and searched.
 */
export type Letter = { subject: string; text: string; html: string; /** Switches this kind of email off with one click. */ off?: string }

const APP = `${SITE_URL}/app`
export const TEAM_PAGE = `${SITE_URL}/admin/friends`

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

type Parts = {
  subject: string
  title: string
  /** The line an inbox shows after the subject. Without it: the start of the text. */
  preview?: string
  /** \n starts a new line inside a paragraph. */
  lines: (string | { before: string; link: string; href: string })[]
  code?: string
  button?: { label: string; href: string }
  why: string
  /** Her private link token, for the emails she can switch off. */
  off?: { kind: MailKind; token: string }
}

function letter({ subject, title, preview, lines, code, button, why, off }: Parts): Letter {
  const query = off && `t=${off.token}&k=${off.kind}`
  const page = query && `${APP}/emails?${query}`
  const inside = (l: Parts['lines'][number]) =>
    typeof l === 'string' ? l.split('\n').map(escape).join('<br>') : `${escape(l.before)}<a href="${escape(l.href)}" style="color:#2B60C4">${escape(l.link)}</a>`
  const p = (l: Parts['lines'][number]) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#333">${inside(l)}</p>`
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${escape(subject)}</title></head>
<body style="margin:0;background:#F3EFE7;font-family:Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif">
${preview ? `<div style="display:none;max-height:0;overflow:hidden">${escape(preview)}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>\n` : ''}<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:24px;overflow:hidden">
<tr><td style="background:#3679F1;padding:22px 28px"><img src="${SITE_URL}/brand/LOGO_WHITETEXT_NOBG.png" alt="LYNC" height="26" style="display:block;height:26px;border:0;color:#fff;font-size:22px;font-weight:700"></td></tr>
<tr><td style="padding:28px 28px 12px">
<h1 style="margin:0 0 14px;font-size:26px;line-height:1.2;color:#0a0a0a">${escape(title)}</h1>
${lines.map((l) => p(l)).join('\n')}
${code ? `<p style="margin:4px 0 20px;padding:16px;border-radius:16px;background:#E8F0FE;text-align:center;font-size:34px;font-weight:700;letter-spacing:8px;color:#0a0a0a">${escape(code)}</p>` : ''}
${button ? `<p style="margin:4px 0 24px"><a href="${escape(button.href)}" style="display:inline-block;padding:14px 26px;border-radius:999px;background:#2B60C4;color:#fff;font-size:16px;font-weight:600;text-decoration:none">${escape(button.label)}</a></p>` : ''}
</td></tr></table>
<p style="max-width:440px;margin:18px auto 0;font-size:13px;line-height:1.5;color:#5f5b53">${escape(why)}${page ? ` <a href="${escape(page)}" style="color:#5f5b53">Stop these emails</a>` : ''}</p>
</td></tr></table></body></html>`
  const text = [title, ...lines.map((l) => (typeof l === 'string' ? l : l.before + l.link)), code, button && `${button.label}: ${button.href}`, why, page && `Stop these emails: ${page}`].filter(Boolean).join('\n\n')
  return { subject, html, text, ...(query && { off: `${SITE_URL}/api/friends/emails?${query}` }) }
}

const MEMBER = `You get this because you’re part of “${NAME}” on LYNC.`
const open = (label: string, path = '') => ({ label, href: `${APP}${path}` })
type To = { name: string; token: string }

export const codeLetter = (code: string, minutes: number) =>
  letter({
    subject: `${code} is your LYNC code`, title: 'Here’s your code', lines: [`Type it in the app to sign in to “${NAME}”. It works for ${minutes} minutes.`], code,
    why: 'Didn’t ask for it? You can ignore this email. Never share your code with anyone, not even us.',
  })
/** 10% off a first event. Kept in the server's settings, because this repository is public. Empty: no line about it. */
const welcomeCode = () => process.env.FRIENDS_WELCOME_CODE?.trim()
/** The owner's own words, lowercase on purpose. `matched`: her first match is there already, so this is that email as well. */
export const welcomeLetter = (to: To, matched: boolean) =>
  letter({
    subject: `welcome to lync, ${to.name} 🤍`, title: `hi ${to.name},`,
    lines: [
      `you're in!${matched ? ' you already have your first match.' : ''} i started lync because i know how hard it is to move to madrid and not know anyone.`,
      "here's how to find your girls:",
      '1. look at your matches and say hi to one\n2. when she says hi back, your chat opens\n3. plan something easy, like a coffee',
      { before: 'want to meet a few girls at once? come to our next event: ', link: 'lyncevents.com/events', href: `${SITE_URL}/events` },
      ...(welcomeCode() ? [`here's 10% off your first event: type ${welcomeCode()} when you book 🤍 (not for trips)`] : []),
      'see you soon,\nrebecca 🤍',
    ],
    button: open('Open Lync'), why: MEMBER, ...(matched && { off: { kind: 'fresh' as const, token: to.token } }),
  })
export type Shared = { good: boolean; shared: string[] }
/** Once per girl, ever. Nothing in it says who the other girl is. */
export const firstMatchLetter = (to: To, { good, shared }: Shared) => {
  const found = `We found a girl you ${good ? 'have a lot in common with' : 'could get along with'}`
  const both = shared.slice(0, 2).join(', and ')
  return letter({
    subject: 'You got your first match! 🤍', title: 'You got your first match!', preview: `A new friend match in Madrid. ${found}.`,
    lines: [
      `Hi ${to.name}! There’s a new friend match in Madrid for you. ${found}.`,
      ...(both ? [`${both[0].toUpperCase()}${both.slice(1)}.`] : []),
      'Say hi to her. When she says hi back, your chat opens.',
    ],
    button: open('See who it is'), why: MEMBER, off: { kind: 'fresh', token: to.token },
  })
}
/** `note` is written by the team. */
export const changeLetter = (name: string, note: string) =>
  letter({
    subject: 'One small change to your LYNC profile', title: `Almost there, ${name}`, lines: ['Can you change one thing on your profile? Our note:', note, 'It only takes a minute.'],
    button: open('Open my profile'), why: MEMBER,
  })
export const hiLetter = (to: To, from: string) =>
  letter({
    subject: `${from} said hi 👋`, title: `${from} said hi!`, lines: [`Hi ${to.name}, ${from} would like to meet you. Have a look at her profile. If you say hi back, your chat opens.`],
    button: open('See who said hi'), why: MEMBER, off: { kind: 'hi', token: to.token },
  })
/** One reminder. No names: she sees who it is in the app. */
export const waitingHiLetter = (to: To, count: number) => {
  const one = count === 1
  return letter({
    subject: 'Someone would love a hi back 👋', title: one ? 'A girl is waiting for your hi' : 'Some girls are waiting for your hi',
    preview: 'One tap and your chat opens.',
    lines: [
      `Hi ${to.name}! ${one ? 'A girl in Madrid said hi to you and hasn’t' : `${count} girls in Madrid said hi to you and haven’t`} heard back yet. Say hi back and your chat opens. A coffee is an easy first plan.`,
      'Not now? That’s okay too. We only remind you once.',
    ],
    button: open('Say hi back'), why: MEMBER, off: { kind: 'hi', token: to.token },
  })
}
export const matchLetter = (to: To, from: string, chat: string) =>
  letter({
    subject: `You and ${from} both said hi 🎉`, title: 'You both said hi!', lines: [`Hi ${to.name}, your chat with ${from} is open. Who writes first?`],
    button: open('Open our chat', `/chats/${chat}`), why: MEMBER, off: { kind: 'match', token: to.token },
  })
/** The owner started this chat, so it never says that both said hi. */
export const lyncChatLetter = (to: To, from: string, chat: string) =>
  letter({
    subject: `${from} from Lync wrote to you`, title: `${from} from Lync wrote to you`,
    lines: [`Hi ${to.name}, ${from} from the Lync team started a chat with you in the app. You can answer straight away.`],
    button: open('Open our chat', `/chats/${chat}`), why: MEMBER, off: { kind: 'match', token: to.token },
  })
export const freshLetter = (to: To, count: number) =>
  letter({
    subject: count === 1 ? 'A new match is here' : 'Your new matches are here', title: count === 1 ? 'A new match is here' : 'Your new matches are here',
    lines: [`Hi ${to.name}! We picked ${['', 'someone', 'two girls', 'three girls'][count] ?? 'some girls'} for you. Come and see what you share.`],
    button: open(count === 1 ? 'Meet her' : 'Meet them'), why: MEMBER, off: { kind: 'fresh', token: to.token },
  })
export const goodbyeLetter = (name: string) =>
  letter({
    subject: 'Are you still around?', title: `We miss you, ${name}`, lines: ['You haven’t opened the app for almost a year. We don’t keep profiles forever, so we’ll delete yours, with your chats, in about a month.', 'Want to stay? Just sign in once.'],
    button: open('Keep my profile'), why: MEMBER,
  })

// ── For the team ────────────────────────────────────────────

const TEAM = 'You get this because your email is on the LYNC team list.'
export const teamCodeLetter = (code: string, minutes: number) =>
  letter({
    subject: `${code} is your LYNC team code`, title: 'Your team code', lines: [`Use it to open the team page. It works for ${minutes} minutes.`], code,
    why: 'Didn’t ask for it? Someone may have typed your email. Without this code they can’t get in, so never share it.',
  })
export const reportLetter = (urgent: boolean, reason: string) =>
  letter({
    subject: urgent ? '🔴 URGENT: a report needs you now' : 'A new report is waiting', title: urgent ? 'Please look at this now' : 'A new report',
    lines: [`A member reported someone: “${reason}”.`, urgent ? 'It may be about safety, threats, harassment or someone under 18. You can pause her with one tap while you find out more. If anyone is in danger, call 112.' : 'The two can’t see each other any more. Have a look when you can, today if possible.'],
    button: { label: 'Open the report', href: TEAM_PAGE }, why: TEAM,
  })
export const newProfileLetter = () =>
  letter({
    subject: 'New profile to check', title: 'New profile to check', lines: ['Someone sent in her profile and is waiting for your yes. There may be more than one by now.'],
    button: { label: 'Check it now', href: `${TEAM_PAGE}/check` }, why: `${TEAM} We send this once every 30 minutes at most.`,
  })
export const waitingLetter = (count: number) =>
  letter({
    subject: count === 1 ? 'Something is waiting for you' : `${count} things are waiting for you`, title: 'A little reminder', lines: [count === 1 ? 'One profile, photo or report has been waiting for you for a day or more.' : `${count} profiles, photos or reports have been waiting for you for a day or more.`],
    button: { label: 'Open the list', href: TEAM_PAGE }, why: TEAM,
  })
