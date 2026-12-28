# Creator program

| Address | What |
| --- | --- |
| `/creators` | Public page with the application form. Linked in the footer, not in the menu. |
| `/creators/brief/<id>` | The brief for one date of an event. Not in Google; only people with the link find it. |
| `/admin/creators` | Team page. Same sign-in as `/admin/scans`. |

## Set up once

1. Open `/admin/creators`, sign in and press **Finish setup** (or run `npm run creators:setup` with the live `DATABASE_URL`). It adds the tables, changes nothing else, and refuses any database that is not the member-card one. Until then the form says applications aren't open yet.
2. `FRIENDS_RESEND_KEY` and `FRIENDS_EMAIL_FROM` (the app's own) are used for sending. Without the key the team can only copy the text.
3. Optional: `CREATORS_NOT_YET_CODE`, a 10% code made in Acuity. Empty: the "not yet" email has no code.
4. `FRIENDS_TEAM_EMAILS` (the app's own list) gets "New creator application".
5. `CRON_SECRET` must be set, or the daily clean-up does not run.

## Rules

- **Free places** are 0 until the team fills them in. "Fill in January places" puts in the owner's numbers (`START_PLACES` in `rules.ts`) for every date of that month nobody touched yet, per date. Sending an invitation takes one; if the email fails it is given back. The count is one locked step and the database refuses to go over (`creator_events_not_over`).
- Nothing is booked in Acuity. The team adds each girl there by hand.
- **Qualifies for** comes from the table on the team page (`creator_settings`); the start values are in `src/lib/creators/rules.ts`. It is advice: the team can still invite anyone.
- Views, likes and posts are typed in by hand. Nothing is read from TikTok or Instagram.
- **Emails** start as drafts (`src/lib/creators/letters.ts`) and go out only when someone presses send. At most 300 a day, as a brake.
- **Kept for 12 months** after she applied or after her last event: `KEEP_MONTHS` in `rules.ts` and `keepCreators` in `src/data/legal.ts`. Change both together.
- **Codes and the 10% of sales** are done by hand for now. Nothing on the site counts them.
- **"New creator application"** goes out after an application, every 30 minutes at most, without details. A girl who applies right after that email is in the next one: at the next application, or with the daily job.
- Limits: 8 tries an hour from one place, 3 a day with one email, 150 a day in total. Screenshots are redrawn, so nothing hidden in the file is kept.
- New words for an event's brief: `src/data/creator-brief.ts`.

## The team sign-in

`src/lib/admin-auth.ts`, for `/admin/creators`, `/admin/scans` and the post editor. The password is typed at `/admin` and gives a signed cookie for 30 days. A new `ADMIN_PASSWORD` in Vercel (and a redeploy) signs everyone out. Tries: 10 in 15 minutes per network, 50 an hour in total. When the total is used up nobody new can sign in for up to an hour; whoever is signed in stays in. Counted in `creator_limits`; without that table each server counts for itself.

## Step 2, her own page (tables ready, no screens)

| Screen | Data |
| --- | --- |
| Sign-in by email code | `creator_codes`, `creator_sessions`; one active girl per email |
| To-do list | `creator_invites`: `said_yes_at`, `brief_read_at`, `stories`, `video_sent_at`, `video_url` |
| Events she can pick | `creator_events` with free places, and her views against the table |
| Her code and earnings | `creators.level` and `code`, `creator_sales`, `creator_payouts`, `creator_invites.video_views` |

Still to decide then: how a booking with her code gets into `creator_sales` (Acuity's webhook is the likely place), and how she is paid.

## Try it on your own computer

    npm run creators:seed
    CREATORS_MODE=test ADMIN_PASSWORD=anything npm run dev

Made-up girls in `.creators-test/`, and no email is ever sent. Tests: `npx tsx --test tests/creators.test.ts tests/creators-live.test.ts`.
