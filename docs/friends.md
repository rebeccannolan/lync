# Friends area (`/app/friends`)

Shown to members as "Find your girls". The name, subtitle and tab are in `src/lib/friends/words.ts`.

Five rounds so far, **test mode only**. Off everywhere unless `FRIENDS_MODE=test`; when off the tab is hidden and the pages
answer "not found". Test mode refuses to run on Vercel and never reads `DATABASE_URL`: it uses a local file database
(`.friends-test/`, not in git).

## Try it

```bash
npm run friends:seed    # made-up members with drawn faces; stop the server first
FRIENDS_MODE=test ADMIN_PASSWORD=anything npm run dev
npm test                # who may see and do what
```

Sign in as `emma@example.com`, or `hannah@example.com` for the "few matches" screen. Emails are recorded, not sent: read the code at `/admin/friends`, "Test emails".

## Where things are

- `src/lib/friends/members.ts`: every permission rule, checked on the server on each call. Start here.
- `src/lib/friends/questions.ts`: the "Get to know me" questions, quick picks and first message ideas. Never change an `id`.
- `src/lib/friends/match.ts`: how two profiles are compared: points and reasons. Change the balance in `POINTS`.
- `src/lib/friends/matches.ts`: the three weekly picks and who may be picked.
- `src/lib/friends/groups.ts`: the same for group chats. **Switched off** unless `FRIENDS_GROUPS=on`: no tab, no page, no
  call, no mention in the rules. Switching it on asks every member to agree to the rules again, because they change.
- `src/lib/friends/options.ts`: the list of groups, profile types and limits. Edit groups here; never change a `slug`.
  Groups are opened and closed with the switches at `/admin/friends`; a new one starts closed.
- `src/lib/friends/known.ts`: who is "on our list" (made-up list in test mode). `checks.ts`: reasons to look closer.
- `src/lib/friends/admin.ts`: the team's actions. Never reads private chats, only the copy inside a report.
- `src/lib/friends/auth.ts`: email codes, sessions, and `tidyUp()`, which deletes old data.
- `db/friends.sql`: the tables. Not run on the hosted database.
- `FRIENDS_APPROVAL=off` lets in new profiles that are on our list with nothing to look at, and new photos, without
  the team's OK. Everyone else still waits. Default: all wait.

## Decisions

- Matches: three picks a week, new on Monday (Madrid time), saved in `friend_picks`. Good fits first, then faces not shown
  in the last 12 weeks, then who shares most. "Not now" frees the place at once; after a hi she keeps it until Monday.
- A girl who was passed on never comes back in matches. Browse shows her again after 14 days.
- Never picked: blocked, hidden, removed or unapproved girls, girls never in Madrid at the same time, and girls who
  haven't agreed to the current rules. Reasons only come from fields both filled in. The score never leaves the server.
- "Get to know me": 2 to 5 answers of at most 120 characters. The first is on her match card. Answers are never scored; only
  the quick picks under "What do you love learning about?" count, like a hobby.
- A changed answer shows at once and puts her back in the admin queue with "Answer changed" and the old words.
  "Ask for a change" puts back the answers as last approved (`checked_answers`). Changes to "A little about you" have no label yet.
- First message ideas repeat one or two answers exactly, between quote marks, and only fill the message box. A fear comes last.
- Every report keeps a copy of the reported girl's text and answers.
- Group chat stays on WhatsApp. The line under matches and chats opens the website's own join step
  (`whatsapp-join-sheet.tsx` and `open-join.ts`, copied unchanged from `main`). It hands out the invite only once this
  branch is joined with `main`, because `/api/leads` there does that part.

- Each woman sees who said hi to her. "Not now" is private and brings the person back after 14 days.
- Hidden works both ways: not seen, can't browse. Existing chats go on.
- A new photo waits for approval while the old one stays. Text changes show at once.
- Reporting also blocks, and copies up to 200 latest messages for the team.
- Groups: a girl sees messages from after she joined, also when she leaves and comes back. Hidden girls and their
  messages disappear from groups until they show themselves again. Five messages a minute and 30 an hour per person,
  over all groups. A report sends that one message and blocks its writer for the reporter.
- A closed group can't be seen or reached, also not by link. Members and messages are kept and come back when it opens.
- Up to three groups are suggested: her types first, then "New here" in her first months, then shared hobbies.
- The team can remove a message, pause someone in all groups for 7 days, or take her out of one group. A pause or
  removal can't be undone by leaving and rejoining.
- The queue labels are hints. No label comes from a photo, a name or a country, and nothing is refused by itself.
- An open report survives account deletion. Removed emails are kept as a fingerprint so they can't rejoin.

## What is stored, and for how long

| Data | Kept |
| --- | --- |
| Email, consent date, profile, photo (640 px, no hidden data) | Until she deletes it, or 12 months without signing in |
| Weekly picks | 12 weeks, or until either girl deletes her account |
| Hellos, blocks | Same as the account |
| Private messages | 12 months, or until either girl deletes her account |
| Group messages | 12 months, or until the writer deletes her account or the team removes them |
| Group membership, pauses | Until she leaves or deletes her account; removals stay until the team lifts them |
| Reports with chat copy | 30 days after closing |
| Sign-in codes (fingerprint) / sessions | 10 minutes / 30 days |
| Rate-limit counters (fingerprint of email and IP) | 2 days |
| Fingerprint of removed emails | No end date yet: decide |
| Unfinished sign-ups | 30 days |

Old data is cleared when someone asks for a sign-in code. Going live needs a daily job as well.

## When joining with `main`

`WHATSAPP_URL` is no longer in `constants.ts` there. The app's bottom bar and event list still use it directly: make them call
`openJoinSheet()` and move `<WhatsAppJoinSheet />` from the Friends layout up to `src/app/app/layout.tsx`.

## Before going live

1. **Live mode**: code for the hosted database and the email service (`db.ts`, `mail.ts`), then run `db/friends.sql`.
   A separate database from the member-card one is safer.
2. **Email sender** with lyncevents.com verified.
3. **Photo storage**: none extra needed; photos sit in the database behind the same checks.
4. **Admin**: today one shared password with no limit on guesses. Add a limit, ideally personal logins, first.
5. **Privacy**: the text on `/app/friends/rules` is a draft. A professional must check it (company details, rights,
   suppliers, legal basis) and say whether an impact assessment is needed.
   It must also cover the assistant below and the matching (is it profiling, and is hiding enough as a way out?).
6. **Lookups**: connect `known.ts` to the email list and event bookings.
7. **Assistant**: give it its own access that can read the queue and approve, and nothing else. Not the admin password.
8. **Cookie and tracking tools** must stay off `/app/friends`. Vercel Analytics already skips it; the `meta-pixel`
   branch must do the same when merged.
9. Try it on a real iPhone, especially typing in a chat and taking a photo.
10. Decide who reads reports, how fast, and warn members by email before the 12-month deletion.
