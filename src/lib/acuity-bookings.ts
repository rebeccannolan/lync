import 'server-only'
import { normalize } from './country-match'

const ACUITY_BASE = 'https://acuityscheduling.com/api/v1'

/** "Where are you from?", "Nationality", "¿De qué país eres?" and similar. */
export function asksHomeCountry(question: string): boolean {
  const q = normalize(question)
  if (/\b(hear|heard|find|found|conociste|enteraste|emergency|phone|code)\b/.test(q)) return false
  return /\b(where\b.*\bfrom|nationality|nationalities|home country|country|nacionalidad|pais|de donde)\b/.test(q)
}

/** Read-only GET. Never cached and never logged: responses hold personal data. */
export async function acuityGet<T>(path: string, timeoutMs = 20_000): Promise<T> {
  const userId = process.env.ACUITY_USER_ID?.trim()
  const apiKey = process.env.ACUITY_API_KEY?.trim()
  if (!userId || !apiKey) throw new Error('Acuity is not configured')
  const res = await fetch(`${ACUITY_BASE}${path}`, {
    headers: {
      Authorization: `Basic ${Buffer.from(`${userId}:${apiKey}`).toString('base64')}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`Acuity responded ${res.status}`)
  return res.json() as Promise<T>
}

export const isoDate = (time: number) => new Date(time).toISOString().slice(0, 10)
