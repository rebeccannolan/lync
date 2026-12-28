# Friends area (`/app/friends`)

First round, **test mode only**. Off everywhere unless `FRIENDS_MODE=test`; when off the tab is hidden and the pages
answer "not found". Test mode refuses to run on Vercel and never reads `DATABASE_URL`: it uses a local file database
(`.friends-test/`, not in git).

## Try it

```bash
npm run friends:seed    # made-up members with drawn faces; stop the server first
FRIENDS_MODE=test ADMIN_PASSWORD=anything npm run dev
npm test                # who may see and do what
```

Sign in as `emma@example.com`. Emails are recorded, not sent: read the code at `/admin/friends`, "Test emails".

## Where things are

- `src/lib/friends/members.ts`: every permission rule, checked on the server on each call. Start here.
- `src/lib/friends/admin.ts`: the team's actions. Never reads chats, only the copy inside a report.
- `src/lib/friends/auth.ts`: email codes, sessions, and `tidyUp()`, which deletes old data.
- `db/friends.sql`: the tables. Not run on the hosted database.
- `FRIENDS_APPROVAL=off` lets new profiles and photos in without the team's OK. Default: they wait.

## Decisions

- Each woman sees who said hi to her. "Maybe later" is private and brings the person back after 14 days.
- Hidden works both ways: not seen, can't browse. Existing chats go on.
- A new photo waits for approval while the old one stays. Text changes show at once.
- Reporting also blocks, and copies up to 200 latest messages for the team.
- An open report survives account deletion. Removed emails are kept as a fingerprint so they can't rejoin.

## What is stored, and for how long

| Data | Kept |
| --- | --- |
| Email, consent date, profile, photo (640 px, no hidden data) | Until she deletes it, or 12 months without signing in |
| Hellos, blocks | Same as the account |
| Messages | 12 months, or until either woman deletes her account |
| Reports with chat copy | 30 days after closing |
| Sign-in codes (fingerprint) / sessions | 10 minutes / 30 days |
| Rate-limit counters (fingerprint of email and IP) | 2 days |
| Fingerprint of removed emails | No end date yet: decide |
| Unfinished sign-ups | 30 days |

Old data is cleared when someone asks for a sign-in code. Going live needs a daily job as well.

## Before going live

1. **Live mode**: code for the hosted database and the email service (`db.ts`, `mail.ts`), then run `db/friends.sql`.
   A separate database from the member-card one is safer.
2. **Email sender** with lyncevents.com verified.
3. **Photo storage**: none extra needed; photos sit in the database behind the same checks.
4. **Admin**: today one shared password with no limit on guesses. Add a limit, ideally personal logins, first.
5. **Privacy**: the text on `/app/friends/rules` is a draft. A professional must check it (company details, rights,
   suppliers, legal basis) and say whether an impact assessment is needed.
6. **Cookie and tracking tools** must stay off `/app/friends`. Vercel Analytics already skips it; the `meta-pixel`
   branch must do the same when merged.
7. Try it on a real iPhone, especially typing in a chat and taking a photo.
8. Decide who reads reports, how fast, and warn members by email before the 12-month deletion.
