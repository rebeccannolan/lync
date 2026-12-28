import { q } from './db'

/** The setting with the assistant's own key. Shorter than 32 characters counts as not set. */
export const ASSISTANT = 'FRIENDS_ASSISTANT_KEY'
export const assistantKey = () => {
  const key = process.env[ASSISTANT]?.trim() ?? ''
  return key.length >= 32 ? key : null
}
export const assistantReady = () => assistantKey() !== null

/** The team's off switch, on the team page. */
export const assistantSwitch = async () =>
  (await q<{ is_on: boolean }>(`select is_on from friend_switches where name = 'assistant'`))[0]?.is_on ?? true
export const setAssistantSwitch = (on: boolean) =>
  q(`insert into friend_switches (name, is_on) values ('assistant', $1) on conflict (name) do update set is_on = excluded.is_on`, [on])
