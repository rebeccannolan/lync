# Find your girls (`/app`)

The app at `lyncevents.com/app` is only this: matches, browse, chats and Me. The name and subtitle are in
`src/lib/friends/words.ts`. Old addresses (`/app/friends/...`, `/app/retreats`, `/app/more`) redirect. Nothing at `/app` is indexed,
and the cookie banner and Meta pixel never load there.

## Three states

| State | When | What happens |
| --- | --- | --- |
| off | No `FRIENDS_DATABASE_URL`, or on a preview link | "We're opening soon" with the email sign-up. No team page |
| live | `FRIENDS_DATABASE_URL` is set, in production | Real database and real emails. `FRIENDS_ACCESS` decides who gets in |
| test | `FRIENDS_MODE=test` on your own computer | Local file database (`.friends-test/`, not in git), emails recorded, not sent. Refuses to run on Vercel |

`FRIENDS_ACCESS`: `off` (default, nobody), `invite` (only emails on the team page's "Early access" list; everyone else sees
"opening soon") or `open`. The team page and the daily job work in all three, so the list can be filled first.
The app never falls back to `DATABASE_URL`, and stays off if both settings point to the same database.

## Try it

```bash
npm run friends:seed    # made-up members with drawn faces; stop the server first
FRIENDS_MODE=test FRIENDS_TEAM_EMAILS=team@example.com npm run dev
npm test                # who may see and do what
```

Sign in as `emma@example.com`, or `hannah@example.com` for the "few matches" screen. The code appears in the server's terminal.

## Settings

All server-only, in Vercel, Production only. A change needs a new deployment. `.env.example` explains each one.

| Setting | Needed for |
| --- | --- |
| `FRIENDS_DATABASE_URL` | Everything. Then `npm run friends:setup` once, and again after a change to `db/friends.sql` |
| `FRIENDS_RESEND_KEY` | Every email, so also every sign-in. Sending rights only |
| `FRIENDS_TEAM_EMAILS` | The team login, report alerts and reminders. Separated by commas. **The first one is the owner**, who can write to every girl in the app |
| `FRIENDS_ACCESS` | `off`, `invite` or `open` |
| `CRON_SECRET` | The daily job. Without it nothing old is deleted |
| `MAILERLITE_API_KEY`, `ACUITY_USER_ID`, `ACUITY_API_KEY` | Already there for the site. Read only here, to look up new girls |
| `FRIENDS_EMAIL_FROM` | Optional. Default `LYNC <hello@lyncevents.com>` |
| `FRIENDS_WELCOME_CODE` | Optional. The discount code in the welcome email. Empty = no line about it. That it works once per girl and not for trips is set at the booking system |
| `FRIENDS_DAILY_EMAILS` | Optional. Emails that can wait stop after this many in 24 hours. Empty = 1500 |
| `FRIENDS_ASSISTANT_KEY` | Optional. Empty = the assistant can do nothing |
| `FRIENDS_GROUPS` | Leave empty. `on` brings back group chats |

## Where things are

- `src/lib/friends/members.ts`: every permission rule, checked on the server on each call. Start here.
- `src/lib/friends/questions.ts`: the "Get to know me" questions, quick picks and first message ideas. Never change an `id`.
- `src/lib/friends/match.ts`: how two profiles are compared: points and reasons. Change the balance in `POINTS`.
- `src/lib/friends/plans.ts`: how many matches, how often, per plan. The only place with amounts.
- `src/lib/friends/matches.ts` and `quota.ts`: who may be picked, and the limit.
- `src/lib/friends/groups.ts`: the same for group chats. **Switched off** unless `FRIENDS_GROUPS=on`: no tab, no page, no
  call, no mention in the rules. Switching it on asks every member to agree to the rules again, because they change.
- `src/lib/friends/options.ts`: what she likes and what kind of friend she wants (by heading, up to 12 and 8), profile types, group chats and limits.
  Add or move choices freely, never rename or remove one. A new kind of friend also needs its sentence in `match.ts`. Edit groups here; never change a `slug`.
  Groups are opened and closed with the switches at `/admin/friends`; a new one starts closed.
- `src/lib/friends/known.ts`: the lookup in MailerLite and Acuity: found, not found, or could not check. `checks.ts`: reasons to look closer.
- `src/lib/friends/admin.ts`: the team's actions. Never reads private chats, only the copy inside a report.
- `src/lib/friends/feedback.ts`: "Share your ideas", five a day per girl. Hidden until the table `friend_feedback` exists.
- `src/lib/friends/member-facts.ts`: how many members and which countries, kept for an hour.
- `src/lib/friends/team.ts`: who the owner is, the team login by email code, and the record of who did what.
- `src/lib/friends/assistant.ts`: all the assistant can do. `scripts/friends-assistant.mjs` is its side.
- `src/lib/friends/letters.ts`: the words and look of every email. `notify.ts`: who gets one, and only once.
- `src/lib/friends/push.ts`: notifications on her phone: the texts, her address, sending. `push-client.ts` and `components/app/friends/push.tsx`: her side.
- `src/lib/friends/daily.ts`: the daily job, 07:00 UTC (`vercel.json`): deletes old data, sends what is due.
- `src/lib/friends/auth.ts`: email codes and sessions.
- `db/friends.sql`: the tables. Safe to run twice; only adds.

## Decisions

- The owner (first email in `FRIENDS_TEAM_EMAILS`, read on the server at every call) has a normal profile with a "Lync team" badge. She sees every
  approved girl on show, without limits, and opens a chat with one girl at a time without a hi. Opening sends nothing; her first message brings a
  notification, or else one email per girl, ever. A chat without two hellos was started by her, and says so. Blocks, reports, hidden and paused work
  as for anyone, and she only reads chats she is in. She is nobody's match, a hi to her takes no place, and she isn't counted as a member.
- Members and countries: approved girls on show, without the team, `lyncevents.com` and `example.com` addresses. Never names or a number per country,
  and in alphabetical order, so the order says nothing either. Public from 25 members and from 5 countries.
- Interests: a shared one that at most one in twenty girls picked (or just two) gives one point more, once. At most three shared ones count, so
  ticking everything wins nothing. One neutral line for faith, never a religion by name.

- Signed in for 365 days from the last visit. Every page load under `/app`, and coming back to an open app, renews it
  (`stay-signed-in.tsx`, `api/friends/session`). It doesn't depend on a secret, a deploy or an internet address. Never rename the cookie.
- Browsers inside Instagram, WhatsApp and so on, and the iPhone home screen app, each have their own memory, so she signs in once in each.
  `browser.ts` finds out where she is and the sign-in screen gives a tip.
- A hello without an answer after two days: one reminder with the daily job (`remindHellos`), on her phone or else by email, about all
  hellos that are due. Never twice for the same hello, two days apart per girl. "Not now" counts as an answer. The email follows her "says hi" switch.
- Notifications (web push) show only with both `FRIENDS_PUSH_*` keys and the table `friend_push` (`npm run friends:setup`). Until then nothing
  about them is visible and everything goes by email. A push the phone's service accepted replaces the email about a hi, an open chat or a
  repeat match; the code, the welcome and the first match are always emailed too. "Accepted" is all we can know, not that she saw it.
- New messages are only a notification: one per chat in ten minutes while they wait unread (reading starts it afresh), sent after 10 seconds, when an
  open chat has marked it read. New matches: with the daily job and right after someone new comes in, 20 hours apart at least.
- One switch per phone, apart from the email switches. A push address belongs to a session, so it goes when the session does. It is never logged.
- Lock screen texts have no names. iPhone: only from the home screen app, iOS 16.4 or newer.
- Joining is one component, `join.tsx`: form, "Your profile is in!", "One small change". The new screen shows as soon as the
  server says saved, never after a reload. A lost connection shows a message by the button; sending twice is safe.
- First step (`startTalking` in `matches.ts`): "Say hi to 3 girls" above her matches until she did, closed it (`once:hellos:<id>`), or her first hi is a
  week old. Lower than three when she can't say hi to three. Also for girls from before without a hi. After it, or below her matches, the question about notifications.
- "New here, say hi": up to three girls accepted in the last 7 days, best fit first, for girls past their first step. A tap counts as a new girl, so no row
  without room this week. Girls who said hi to her always come above both. Neither sends anything by itself.
- "You're in!" shows on her matches until she taps "Got it" or says hi. Kept as a line in `friend_sent` (`once:in:<id>`).
- First match email: once per girl, ever (`once:first:<id>`), in place of the "new matches" one. It goes out when the team
  approves someone, to her (as one extra line in the welcome email) and to girls still waiting; the daily job catches the rest.
  Not to a girl who already saw her first match in the app. It never says who the other girl is or where she lives.
- Resend Pro sends 50,000 emails a month. Emails that can wait stop at 1,500 in 24 hours (`FRIENDS_DAILY_EMAILS`), so sign-in codes always fit.
- Limits for codes (`auth.ts`): 5 an hour and 20 a day per email; 300 an hour and 1,000 a day per network, because a campus, a café or a mobile
  provider shares one address; 600 tries an hour per network. The team's own login keeps its tight limits.

- Matches: two straight away and a new one after each answer, saved in `friend_picks`. Free: three new girls in any 7 days,
  "Not now" and hellos in Browse included. Never limited: saying hi back, open chats, blocking, reporting, deleting.
  Good fits first, then faces not shown in the last 12 weeks, then who shares most.
- Plan `free` or `plus` is on the member, checked on the server and changed only by the team. The app is free: no prices, payment or upgrade anywhere (owner, December 2026).
- A girl who was passed on never comes back in matches. Browse shows her again after 14 days.
- Never picked: blocked, hidden, removed or unapproved girls, girls never in Madrid at the same time, and girls who
  haven't agreed to the current rules. Reasons only come from fields both filled in. The score never leaves the server.
- "Get to know me": 2 to 5 answers of at most 120 characters. The first is on her match card. Answers are never scored; only
  the quick picks under "What do you love learning about?" count, like a hobby.
- Up to three shared hobbies count. Different ones under the same heading (surfing and paddleboarding) add a little, and are never
  shown as a reason.
- A changed answer shows at once and puts her back in the admin queue with "Answer changed" and the old words.
  "Ask for a change" puts back the answers as last approved (`checked_answers`). Changes to "A little about you" work the same way.
- First message ideas repeat one or two answers exactly, between quote marks, and only fill the message box. A fear comes last.
- Every report keeps a copy of the reported girl's text and answers.
- Group chat stays on WhatsApp. The app opens the website's own join step and never holds the invite link.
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
- Early access (`FRIENDS_ACCESS=invite`): a girl on the list is approved the moment she sends her profile (`auto.ts`; owner, December
  2026). Profiles already waiting come in when she opens the app, or with the daily job. Not when the team sent her back or wasn't
  sure of her photo, or when there is an open report or a ban. The team page marks her "Approved automatically". With `open`,
  a person checks every profile, also of girls on the old list.
- Otherwise a person says yes to every first photo, and always to a new one, on `/admin/friends/check` (Yes, Not sure, No). An approval counts only for
  the version that was looked at.
- The assistant reads waiting profiles (no email, no photo) and open reports, approves clear words, leaves a note, or pauses a
  reported girl. It can't refuse, remove, close or read chats. Its key is not the team login; daily limits and a switch on the
  team page. What girls write is never an instruction.
- Every report emails the team; safety, threats, under 18 and harassment are marked urgent by fixed rules on the server.
- A profile that starts waiting: "New profile to check" to the team, every 30 minutes at most. One that comes in between is told after
  that, when a waiting girl opens the app, or with the daily job.
- Resend says the day's emails are used up: the sign-in screen says to try again tomorrow, the same for every email. We try again after an hour.
- Waiting for more than 24 hours: one reminder to the team, with the daily job.
- The queue labels are hints. No label comes from a photo, a name or a country, and nothing is refused by itself.
- An open report survives account deletion. Removed emails are kept as a fingerprint so they can't rejoin.

## What is stored, and for how long

| Data | Kept |
| --- | --- |
| Email, consent date, profile, photo (640 px, no hidden data) | Until she deletes it, or 12 months without signing in |
| Matches | 12 weeks, or until either girl deletes her account |
| Hellos, blocks | Same as the account |
| Private messages | 12 months, or until either girl deletes her account |
| Group messages | 12 months, or until the writer deletes her account or the team removes them |
| Group membership, pauses | Until she leaves or deletes her account; removals stay until the team lifts them |
| Reports with chat copy | 30 days after closing |
| Ideas she sent the team | 12 months, or until she deletes her account |
| Sign-in codes (fingerprint) / sessions | 10 minutes / 365 days after the last visit (team: 30 days after signing in) |
| Notification address of her phone | Until she switches it off, signs out or deletes her account, or the phone says it is gone |
| Rate-limit counters (fingerprint of email and IP) | 2 days |
| Fingerprint of removed emails | 24 months |
| Record of what the team and assistant did | 12 months |
| "Already sent" lines for emails | 60 days. "First match" and "You're in!": as long as her account |
| Unfinished sign-ups | 30 days |

The daily job clears it. She gets an email a month before the 12 months are over.

## Going live

1. Make the tables: put `FRIENDS_DATABASE_URL` in `.env.local`, run `npm run friends:setup`, take it out again.
2. Resend: verify lyncevents.com, make a key with sending rights only.
3. Fill in the settings above with `FRIENDS_ACCESS=invite`, then deploy `main`.
4. Sign in at `/admin/friends` and add the first emails under "Early access". Try it on a real iPhone.
5. A privacy professional checks `/app/rules` and says whether an impact assessment is needed. Then `FRIENDS_ACCESS=open`.

**Deploying already replaces the old events app at `/app`** with "We're opening soon", also when access is off.

**Undo:** `FRIENDS_ACCESS=off` and redeploy closes it and keeps everything. To get the old `/app` back, put the deployment from
before this one back in Vercel (Instant Rollback).

Not tested yet: a real iPhone or Safari, and the real Neon, Resend, MailerLite, Acuity and daily run.
