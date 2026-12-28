'use server'

import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { extendSession, requestCode, signOut, verifyCode } from './auth'
import { friendsOn } from './db'
import { eventChoices } from './events'
import * as groups from './groups'
import { checkKnown } from './known'
import * as members from './members'
import { alertTeam, announceHi, notNewHere, setMail, stopMail } from './notify'
import { clearSession, clientIp, currentMe, sessionToken, setSession } from './session'
import { FriendlyError } from './text'

/* What the browser can ask for. Each one finds out who is asking from the
 * session cookie; the rules themselves are checked in members.ts. */

export type Result<T = unknown> = { error: string } | { error?: undefined; data: T }

async function run<T>(work: () => Promise<T>): Promise<Result<T>> {
  try {
    return { data: await work() }
  } catch (error) {
    if (error instanceof FriendlyError) return { error: error.message }
    console.error('[friends]', error instanceof Error ? error.message : 'unknown')
    return { error: 'Something went wrong. Please try again.' }
  }
}

const asMember = <T>(work: (me: string) => Promise<T>) =>
  run(async () => {
    const me = await currentMe()
    if (!me) throw new FriendlyError('You’re signed out. Sign in again to continue.')
    return work(me.id)
  })

/** Emails and lookups happen once she has her answer. If one fails, what she did still counts. */
const later = (work: () => Promise<unknown>) =>
  after(() => work().then(() => {}, (error) => console.error('[friends] afterwards:', error instanceof Error ? error.message : 'unknown')))

const refresh = () => revalidatePath('/app', 'layout')

export async function askForCode(email: string) {
  return run(async () => {
    if (!friendsOn()) throw new FriendlyError('We’re opening soon!')
    return requestCode(email, await clientIp(), later)
  })
}

export async function signIn(email: string, code: string) {
  return run(async () => {
    await setSession(await verifyCode(email, code, await clientIp()))
    refresh()
  })
}

/** Called once a day while she uses the app. */
export async function staySignedIn() {
  return run(async () => {
    const token = await sessionToken()
    if (token && (await currentMe()) && (await extendSession(token))) await setSession(token)
  })
}

export async function leave() {
  return run(async () => {
    const token = await sessionToken()
    if (token) await signOut(token)
    await clearSession()
    refresh()
  })
}

export async function agree(ticks: { adult: boolean; rules: boolean; privacy: boolean }) {
  return asMember(async (me) => {
    await members.giveConsent(me, ticks)
    refresh()
  })
}

export async function saveProfile(input: Record<string, unknown>) {
  return asMember(async (me) => {
    const events = await eventChoices()
    await members.saveProfile(me, input, events && events.map((e) => e.id))
    later(() => checkKnown(me))
    refresh()
  })
}

/** She read "You're in!". */
export async function gotIt() {
  return asMember(async (me) => {
    await notNewHere(me)
    refresh()
  })
}

export async function setHidden(hidden: boolean) {
  return asMember(async (me) => {
    await members.setHidden(me, hidden)
    refresh()
  })
}

export async function deleteAccount() {
  return asMember(async (me) => {
    await members.deleteAccount(me)
    await clearSession()
    refresh()
  })
}

// No refresh here: the Browse card stays put to show what happened.
export async function answer(other: string, kind: 'hi' | 'later') {
  return asMember(async (me) => {
    const chat = await members.answer(me, other, kind)
    if (kind === 'hi') later(() => announceHi(me, other, chat))
    return chat
  })
}

export async function sendMessage(chatId: string, text: string) {
  return asMember(async (me) => {
    await members.sendMessage(me, chatId, text)
    refresh()
  })
}

export async function block(other: string) {
  return asMember((me) => members.block(me, other))
}

export async function unblock(other: string) {
  return asMember(async (me) => {
    await members.unblock(me, other)
    refresh()
  })
}

export async function joinGroup(slug: string) {
  return asMember(async (me) => {
    await groups.joinGroup(me, slug)
    refresh()
  })
}

export async function leaveGroup(slug: string) {
  return asMember(async (me) => {
    await groups.leaveGroup(me, slug)
    refresh()
  })
}

export async function postToGroup(slug: string, text: string) {
  return asMember(async (me) => {
    await groups.postToGroup(me, slug, text)
    refresh()
  })
}

export async function reportGroupMessage(messageId: number, reason: string, details: string) {
  return asMember(async (me) => sendAlert(await groups.reportGroupMessage(me, messageId, reason, details)))
}

export async function report(other: string, reason: string, details: string) {
  return asMember(async (me) => sendAlert(await members.report(me, other, reason, details)))
}

const sendAlert = (id: string) => later(() => alertTeam(id))

export async function switchMail(kind: string, on: boolean) {
  return asMember(async (me) => {
    await setMail(me, kind, on)
    refresh()
  })
}

/** From the link in an email: no sign-in needed. */
export async function stopEmails(token: string, kind: string) {
  return run(() => stopMail(token, kind))
}
