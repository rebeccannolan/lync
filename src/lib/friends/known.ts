/**
 * Is this email already one of ours? Test mode uses this made-up list. Live, it
 * becomes a lookup in the email list and the event bookings. The WhatsApp group
 * has no emails to compare with, so those girls tick a box and a person checks.
 */
const TEST_LIST: Record<string, 'email list' | 'came to an event'> = {
  'emma@example.com': 'email list',
  'sofie@example.com': 'came to an event',
  'olivia@example.com': 'email list',
}

export const onOurList = (email: string): string | null => TEST_LIST[email] ?? null
