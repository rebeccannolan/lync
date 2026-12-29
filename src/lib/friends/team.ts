import { cleanEmail, hash, type Later, newToken, sendCode, spendCode } from './auth'
import { q } from './db'

/*
 * Who may open the team page: the emails in FRIENDS_TEAM_EMAILS, each with her
 * own code by email. The site's shared admin password doesn't work here.
 */
export const TEAM_COOKIE = 'lync_team'
/** From the moment she signs in, per device. Signing out or leaving the list ends it at once. */
export const TEAM_DAYS = 30

export function teamEmails(): string[] {
  return (process.env.FRIENDS_TEAM_EMAILS ?? '').split(/[\s,;]+/).flatMap((e) => {
    try {
      return e ? [cleanEmail(e)] : []
    } catch {
      return []
    }
  })
}
/**
 * The owner: the first email in FRIENDS_TEAM_EMAILS. In the app she may start a chat with any girl and
 * has no limits, and her profile carries the "Lync team" badge. Looked up from the setting on every
 * call, never from the browser. Nobody else on the team gets this. Never log the address.
 */
export const ownerEmail = (): string | null => teamEmails()[0] ?? null
/** Her profile in the app, or null while she has none. */
export async function ownerId(): Promise<string | null> {
  const email = ownerEmail()
  if (!email) return null
  return (await q<{ id: string }>('select id from friend_members where email = $1', [email]))[0]?.id ?? null
}

const onTeam = async (email: string) => teamEmails().includes(email)

export const requestTeamCode = (email: unknown, ip: string, later?: Later) => sendCode('team', email, ip, onTeam, later)

export async function verifyTeamCode(emailInput: unknown, code: unknown, ip: string): Promise<string> {
  const email = await spendCode('team', emailInput, code, ip)
  const token = newToken()
  await q(`insert into friend_team_sessions (token_hash, email, expires_at) values ($1, $2, now() + make_interval(days => $3))`, [hash(token), email, TEAM_DAYS])
  await record(email, 'signed in')
  return token
}

/** Her email, or null. Taking her off the list ends her access at once. */
export async function teamMember(token: string | undefined): Promise<string | null> {
  if (!token) return null
  const [row] = await q<{ email: string }>('select email from friend_team_sessions where token_hash = $1 and expires_at > now()', [hash(token)])
  return row && (await onTeam(row.email)) ? row.email : null
}

export const teamSignOut = (token: string) => q('delete from friend_team_sessions where token_hash = $1', [hash(token)])

/** Keeps who did what. Never put a chat, an answer or a member's email in `about`. */
export const record = (email: string, action: string, about = '') =>
  q('insert into friend_team_log (email, action, about) values ($1, $2, $3)', [email, action, about.slice(0, 200)])
