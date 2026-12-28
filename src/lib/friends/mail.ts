import { q } from './db'

/** Test mode: the email is written to a table the admin page shows. Nothing is
 *  sent. Going live means calling the chosen email service here. */
export async function sendEmail(email: string, subject: string, body: string) {
  await q('insert into friend_test_emails (email, subject, body) values ($1, $2, $3)', [email, subject, body])
}
