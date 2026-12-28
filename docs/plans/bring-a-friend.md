# Bring a friend: plan

Nothing here is built. The block on `/booked` is only a picture, switched off (`SHOW_BRING_A_FRIEND` in `src/lib/switches.ts`).

**The idea.** A girl books and gets her own link. A friend books through it. The girl who shared it gets a single-use 20% code by email for her next event.

## How bookings reach us today

Acuity calls `/api/webhooks/acuity` for each booking. We check its signature, fetch the booking (`GET /appointments/:id`), and add the girl to a MailerLite group. Only new bookings count; cancellations are ignored and we store nothing. `src/lib/acuity.ts` only reads events. So this needs storage, cancellations and codes, which are all new.

## How it would work

1. **Her link.** When a booking comes in, the webhook makes a random code for that email (or finds the one she has): `lyncevents.com/f/k7m2xq`. Random, not her name: names clash, can be guessed and tell others who she is.
2. **She gets it** in the booking email from MailerLite (a new field, "friend link"). Showing it on `/booked` too only works if Acuity can pass the booking number to that page. That needs a test (see below). The email works either way.
3. **Her friend opens it.** `/f/<code>` shows the upcoming events. Booking happens on Acuity's own site, where our cookies don't reach, so every Book link from there carries the code in the address. It fills a "friend code" question on the Acuity form.
4. **She books.** The webhook reads the answer to that question in the booking. That ties the booking to the link.
5. **The reward.** We ask Acuity for a code under a 20% coupon (`POST /certificates` with its `couponID`), save it, and put it in a MailerLite field that starts the email.

## When to send the code

**Recommended: the morning after the friend's event**, if her booking still stands. A cancelled booking then never earns a code, and there is nothing to take back. It needs one small daily job.

Sending it straight away feels nicer, but a girl can book, collect the code, use it and cancel.

## Stopping abuse

| Problem | Rule |
|---|---|
| Her own link | No reward if email or phone match hers (ignoring capitals, dots and `+tags` in Gmail) |
| Friend is not new | Only counts if that email or phone never booked before |
| Cancelled or moved | Check the booking again before sending. Moved: wait for the new date |
| Acuity calls twice | One reward per booking number, enforced by the database |
| One friend, many bookings | One reward per friend, ever |
| Free or fully discounted bookings | No reward if she paid €0 |
| Code passed around or used twice | Single use, with an end date (for example 90 days), and not together with the member discount |
| Someone earning dozens | A limit per girl (for example 5 a month); more than that waits for a look by you |

A second email address and phone number can still get past this. The friend must pay for and keep a real spot, so the most she can win is 20% off one event.

## What we store

In the database we already use (Neon):

- `referral_links`: code, email, phone (scrambled, only to compare), made on
- `referrals`: friend's booking number (unique), link code, scrambled email and phone, event date, status (waiting, sent, refused and why), the Acuity code, sent on

Delete rows after 12 months, and add this to the privacy page before it goes live.

## What you set up

1. **Acuity**: a 20% coupon, one use per code, with an end date; choose which events it covers. Retreats should probably be left out.
2. **Acuity**: a "friend code" question on the booking form, not required.
3. **Acuity**: check that cancellations also go to the webhook.
4. **Acuity**: send girls to `lyncevents.com/booked` after booking, if your plan has it. This also makes the new page live.
5. **MailerLite**: two fields (friend link, friend reward) and one email that starts when the reward is filled in.
6. **Decide**: when to send it, the end date, the limit per girl, and whether retreats count.

## Test first, before building

Acuity's documentation does not settle these. Each needs one free test event:

- Does a code made through the API really stop after one use?
- Does the address fill in the "friend code" question, also on a phone?
- Can Acuity pass the booking number, or the event and time, to `/booked`?

If the second one fails, the friend types the code herself, and the rest stays the same.

About 1 page, 1 daily job, 2 tables and changes to the webhook.
