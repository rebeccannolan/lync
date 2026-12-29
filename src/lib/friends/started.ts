import type { Started } from './members'

/** The line at the top of a chat: how it opened, said as it is. */
export function chatNote(started: Started, name: string): string {
  const safe = 'Never send money or a sign-in code, not even to us.'
  if (started === 'her') return `${name} from Lync started this chat. You can answer straight away. ${safe}`
  if (started === 'team') return `The Lync team started this chat. ${safe}`
  if (started === 'me') return `You started this chat as the Lync team. ${name} sees that, and can answer straight away.`
  return 'You both said hi! Meet the first time in a public place, and never send money.'
}

/** In the list of chats, while nobody has written. */
export const emptyChat = (started: Started, name: string) =>
  ({ both: 'You both said hi! Write first?', me: 'You started this chat', her: `${name} from Lync started this chat`, team: 'The Lync team started this chat' })[started]
