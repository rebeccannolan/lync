# LYNC — Updates

## December 30, 2026

### Session — Old retreat pages taken down

- `/retreats` and everything under it redirects (308) to lyncretreats.com: the four retreats to the same page there, anything else to the homepage. Rules in `next.config.ts`, addresses in `RETREAT_SLUGS` (`src/lib/constants.ts`). The pages and their Stripe buttons are gone, also from the sitemap. Reason: the April 11-17 deposit button charged for April 3-10.
- A new retreat with an Acuity date needs its address in `RETREAT_SLUGS`, or its card links to the retreats homepage.

## December 28, 2026

### Session — Team page: signed in for 30 days

- `/admin/friends` keeps a team member signed in for 30 days per device (was 12 hours), counted from signing in (`TEAM_DAYS` in `team.ts`). "Sign out" and taking an email off `FRIENDS_TEAM_EMAILS` still end it at once.

### Session — App: share your ideas

- `/app/feedback`, from Me and one small card after three days. The team reads it at `/admin/friends` under "Feedback". New table `friend_feedback`: run `npm run friends:setup`. Nothing shows until it exists.

### Session — App: more interests, who's here, the owner can write to every girl

- "What you like" grew from 85 to 252 choices in 18 groups, all closed at first, with a count and a search box. Still 12 at most. Every old one is kept. A shared interest few girls picked counts one point more. Members from before see one small note they can close.
- "Who's here": number of members and their countries, at the bottom of Matches and, from 25 members / 5 countries, on the signed-out `/app` page (`member-facts.ts`).
- The first email in `FRIENDS_TEAM_EMAILS` is the owner: her profile has a "Lync team" badge, she sees every girl and can start a chat. Rules in `members.ts` (`startChat`), tests under "The owner". No table change.

### Session — "See how it works" on the app's welcome screen

- Three short films of the app with made-up girls (`public/brand/HOW/`, `how-it-works.tsx`). They load and play only on the screen, and stay a picture for girls who asked for less motion.

### Session — Who's coming, sooner

- Event pages show countries with round flags from 3 answers. What is still missing (ages, countries) is said about the girls at past events. Cards on `/events` and the homepage show up to 4 small flags. Rules and limits: `docs/event-pages.md`, tests in `tests/whos-coming.test.ts`.
- The privacy page now also mentions the event lists and past events.

### Session — Calmer menu

- Top menu: Events (a short list: this month, membership, request an event), Retreats (`lyncretreats.com`, new tab), Housing, Guides, Creators and "Book an event". The phone menu also has "Match with friends". About is only in the footer, which has three columns now.
- The green WhatsApp button is now a yellow "match with friends" button to `/app` (`src/components/layout/match-button.tsx`). Not on the member card or the page of a single event, and hidden while a booking bar is at the bottom. The WhatsApp group is linked on the homepage and in the footer. The footer also has "Join the email list" (`/quiz`), which brought about 500 sign-ups: keep it.
- To change the words "Match with friends": `MATCH_LABEL` in `src/lib/constants.ts`.

### Session — Housing

- The tab "Find an Apartment" is now "Housing". The address stays `/find-an-apartment`. New headline, a line under it, and a new page title. The line says "verified", not "safe": the partner checks photos, address and landlord papers from a distance, and does not mention visits.

### Session — Creator program

- `/creators` (page and application form), `/creators/brief/<id>` (the brief for one event) and `/admin/creators` (team page). How it works and what to set up: `docs/creators.md`.
- The team password for all `/admin` pages now has a limit on wrong tries and gives a 30-day session (`src/lib/admin-auth.ts`). Everyone signs in again once.

### Session — Fonts from our own site

- Inter and Plus Jakarta Sans come from `public/fonts/` instead of Google Fonts. The page used to stay blank while Google did not answer. Stand-in fonts in `globals.css` have the same size, so the text does not jump.

## December 27, 2026

### Session — Ready for many sign-ups at once

- Resend Pro: 1,500 emails a day that can wait (`FRIENDS_DAILY_EMAILS`), more patience when many go out in one second.
- Wider limits per network, "New profile to check" every 30 minutes, and a photo check that saves and loads in the background.

### Session — Answering a hello

- "Say hi back" is a button in the row on top of her matches and opens the chat. One reminder two days after an unanswered hello. No new tables.

### Session — Discount code in the welcome email

- The welcome email has a line with 10% off a first event when `FRIENDS_WELCOME_CODE` is set. `/hi` now writes "hi lync!".

### Session — Notifications on her phone

- Web push for a new match, a hi, an open chat and a new message. A card on her matches asks, a switch in Me. See `docs/friends.md`.
- New table `friend_push`: run `npm run friends:setup` once. Until then the feature stays hidden.
- The team pages have a link to the app.
- `lyncevents.com/hi` opens a WhatsApp chat with the owner's business number (`src/app/hi/route.ts`).

### Session — Staying signed in

- The app keeps a girl signed in for a year after her last visit (was 90 days). Nobody was signed out. Tip before sign-in for in-app browsers and iPhones. See `docs/friends.md`.

### Session — Find your girls opens to everyone

- `FRIENDS_ACCESS=open` (owner, 28 December). A person checks every profile. "Find friends" is in the menu and the footer.
- The team gets "New profile to check", every two hours at most. When Resend's daily emails are used up, the sign-in screen says to try again tomorrow.
- The welcome email is the owner's own text, lowercase on purpose (`welcomeLetter` in `letters.ts`).

### Session — Early access girls come in by themselves

- While `FRIENDS_ACCESS` is `invite`, a girl on the Early access list is approved when she sends her profile. Rules: `docs/friends.md`, code: `src/lib/friends/auto.ts`. Set to `open`, a person checks every profile again.

### Session — DJ day party page

- `/events/dj-day-party`, with photos of the party of 13 December 2026 at Good Açaí (Drive: LYNC ASSETS, "12/13 AÇAI & DJ"). There is no video of that party. The automatic address `/events/day-party-with-a-live-dj` redirects.
- Words in `src/data/event-types.ts` now match from the start of a word, so a "birthday party with a live DJ" does not land on it.
- New optional fields in `src/data/event-pages.ts`: `cardImage` (on the cards instead of the Acuity picture) and `photosIntro` (a line under "last time").
- The Student Housing Abroad discount is $50, not €50 (owner, 27 December).

### Session — Find your girls: more to pick, a clear "Your profile is in!", first match email

- 8 headings of interests (up to 12) and 6 of kinds of friends (up to 8), folded, with a search box. Every older choice still works; no database change.
- After sending a profile the new screen shows at once. Before, a slow phone jumped to the top of the old form first, and a lost connection left the button on "Saving…" for ever.
- One email the first time a girl has a match, ever; approved with a match already there: one email for both. How it works: `docs/friends.md`.
- The app is free. The paid matches that were being built are parked on the local branch `friends-payments` (not pushed).

### Session — Redesign (branch `redesign`)

- New look for Home, Events, event pages, Guides, Find an Apartment and Membership, plus a new page `/booked` for after a booking (noindex, not in the sitemap). About, quiz, retreats and the legal pages keep their old look.
- Parts that wait for the owner are off in `src/lib/switches.ts`: the member price, the guide bundle and "bring a friend" (plan: `docs/plans/bring-a-friend.md`).
- Colours: `brand`, `navy`, `butter`, `ink`, `slate` in `globals.css`. `brand` is a little darker than in the pictures, so white text on it is readable. Big titles use the `headline` utility (Inter 600).
- Guide covers: `public/brand/GUIDES/{starter-pack,madrid-guide,ie-application,student-travel}.webp`, 1080x1350. Replace a file to change a cover everywhere.
- Prices, dates and spots on the new pages all come from Acuity. "Our pick" is set in `src/data/featured-event.ts`.
- Find an Apartment: the partner's search only opens on lyncevents.com, so other addresses show a note. The space for it stays short until it has loaded (`src/components/housing/housing-search.tsx`).
- `/booked?type=<Acuity appointment type>&at=<start>` shows the event and "Add to calendar". Without them, or when it isn't clear which date, it says "see you soon". Acuity does not send anyone there yet.
- "15% off" for members is behind `SHOW_MEMBER_PRICE` too, until the owner gives the code. "First access" and "$50 off housing" take its place on `/membership`.

## December 28, 2026

### Session — Homepage menu colour

- The homepage logo and menu text turned dark over the photo once Vercel refreshed the cached page: there `usePathname()` returns `/index` on the server, not `/`. `navbar.tsx` now treats both as the homepage. A fresh build and a plain `next start` never show this, so do the same in any other server-rendered check for `/`.

### Session — The app is only "Find your girls" (live, invite only)

- `/app` is now friend matching only; the events and retreats screens are gone. Behind `FRIENDS_ACCESS` (off, invite, open).
- Own hosted database, emails through Resend, team login by code, early access list, daily job, assistant with its own key.
- How it works, settings, going live and undo: `docs/friends.md`.

### Session — Meta Pixel and cookie banner

- Pixel "Lync Events" (`META_PIXEL_ID` in `src/lib/constants.ts`, public). It loads only on lyncevents.com and only after Accept, so previews and `npm run dev` show the banner but never contact Meta. Empty ID = pixel, banner and the Meta parts of `/privacy` and `/cookies` all off.
- Consent and events: `src/lib/track.ts`; banner and click events: `src/components/layout/cookie-consent.tsx`. Never on `/member/...` or `/app/...` (add paths in `isPrivate`).
- Events: PageView, ViewContent (events, retreats), Lead (newsletter, retreat list, WhatsApp invite), InitiateCheckout (Acuity, Stripe and guide links). Never pass names, emails, phone numbers or form answers.
- `autoConfig` is off on purpose: it also stops Meta's automatic advanced matching. Keep that setting off in Events Manager too.
- To change the choice: "Cookie settings" in the footer.

### Session — Four pieces live together (`release-4`)

- New menu, neighbourhood next to the pin, new About page and the app at `/app` went live in one release. The app is not linked from the site and is noindex.
- The coffee crawl reads "Coffee & Pastry Crawl" on every card: `cardTitle` in `src/data/event-types.ts`. Acuity keeps its own title.
- Beauty Glow Up shows "Malasaña, Madrid" (`where` in `src/data/event-pages.ts`). The app shows the same place as the site.
- `/about`: the title photo is Rebecca (`public/brand/about-rebecca-final.webp`); the big group photo moved to the photo group at the end.
- The Guides menu says "Madrid Starter Pack", the same guide members get. `/membership` is in the sitemap.
- New covers for all four guides (`public/brand/GUIDES/cover-*.webp`), shown whole at 2:3 on `/guides` and in the menu. The old files are kept. The IE photo is CC0 (Wikimedia Commons, Zarateman); no credit needed.
- Links to lyncretreats.com now open in a new tab (this replaces "in the same tab" below). Use `newTabProps` and `NewTabHint` from `src/components/ui/new-tab.tsx` for new ones.

### Session — New menu

- Tabs: Events and Guides (each opens a menu with photos), Find an Apartment, Retreats, About. The button is "Book an event" (`/events`) instead of "Get Started" (`/quiz`); `/quiz` stays linked in the footer and in the sign-up sections.
- What is in the menus: `src/components/layout/nav-menu.tsx`. The number of events is counted from Acuity. Guide covers, names and prices come from `src/data/guides.ts`; replace a cover there and it changes on `/guides` and in the menu.
- Membership left the tabs. It is in the footer, at the bottom of the phone menu, and as one line in both menus. Those lines only use perks from the membership page. There is no "15% off events" anywhere, because no such member discount was found on the membership page, in the welcome email or in Acuity.

### Session — Neighbourhood next to the pin

- Event names no longer show "(Malasaña)"; the neighbourhood is next to the pin on event pages and cards. See `docs/event-pages.md`.

### Session — New About page

- `/about` is now Rebecca's story as a personal letter with photos from events, ending in three cards. To change the photo next to the title, edit `TITLE_PHOTO` at the top of `src/app/(site)/about/page.tsx`.
- `about-founders.webp` is no longer used but kept.

### Session — Retreats link and Study Abroad

- "Retreats" in the menu and footer opens https://www.lyncretreats.com/ in the same tab. The `/retreats` pages here still work.
- Study Abroad is hidden: no links, not in the sitemap, noindex. The page still opens at `/study-abroad`. To bring it back, set `SHOW_STUDY_ABROAD` to `true` in `src/lib/constants.ts`.

### Session — Shorter event header on computers

- From 768 px the event header is much shorter and shows photos next to the video; Who's coming moved under What it's like. Phones are unchanged. See `docs/event-pages.md`.

### Session — One branch for launch

- `launch` joins site-menu, country-flags and event-pages.
- Homepage event buttons and the monthly popup open pages on this site instead of doing nothing or going to Acuity.
- Full menu from 1024 px; below that the menu button.
- Event labels match whole words ("Spain" no longer counts as "spa").
- On preview deployments no form saves anything.
- Five clips from Rebecca's own TikToks on the vision board and beauty pages, without sound, each with a link to the original.
- "Who's coming" on event pages: group facts from the bookings. See `docs/event-pages.md`.
- No blog for now: `/blog` goes to `/events` (temporary) and left the sitemap. The posts stay in Sanity.
- Privacy page: company details, booking questions and database host filled in. Complete since December 28; no lawyer has checked the text. Nothing deletes card scans after 1 year yet.

## December 27, 2026

### Session — DJ day party page

- `/events/dj-day-party`, with photos of the party of 13 December 2026 at Good Açaí (Drive: LYNC ASSETS, "12/13 AÇAI & DJ"). There is no video of that party. The automatic address `/events/day-party-with-a-live-dj` redirects.
- Words in `src/data/event-types.ts` now match from the start of a word, so a "birthday party with a live DJ" does not land on it.
- New optional fields in `src/data/event-pages.ts`: `cardImage` (on the cards instead of the Acuity picture) and `photosIntro` (a line under "last time").
- The Student Housing Abroad discount is $50, not €50 (owner, 27 December).

### Session — A page for every event

- New `/events/[slug]` pages; event cards and the popup open them instead of Acuity. See `docs/event-pages.md`.
- A page is only there while its event is bookable in Acuity; otherwise its address goes to `/events`.
- New section on `/events`: "Want one of these back?", saved in MailerLite (needs the text field "event wish").
- New Sanity types: Event Page, Event Video, Testimonial.
- Event times now always show in Madrid time (they were showing one hour early in winter).

## April 8, 2026

### Session — Retreat page enhancements + mobile polish

**Retreat detail page (`/retreats/[slug]`):**
- Added sticky CTA bar (`src/components/retreats/sticky-cta-bar.tsx`) — frosted-glass bottom bar with "Brochure" + "Book Now" buttons + price hint. Shows after scrolling past hero, hides when pricing or bottom CTA section is in viewport. iPhone safe area padding included.
- Added `id="pricing"` and `id="bottom-cta"` section IDs for sticky bar visibility tracking
- Booking URL updated to full Acuity appointment path (`/schedule/.../appointment/.../calendar/...`)
- WhatsApp floating button now shifts up when sticky CTA bar is visible (MutationObserver on `data-sticky-cta` attribute)
- Navbar now shows white logo/links on retreat detail pages (added `/retreats/*` to `isHeroNav`)

**"A Day at Solstice" timeline redesign:**
- Replaced broken vertical timeline (times overlapping line) with horizontal card layout — tinted time strip on left with emoji + time, content on right
- Added emojis to each `ScheduleEntry` in data

**"Seven Days of Becoming" programme redesign:**
- Changed from paragraph descriptions to bullet-point highlights per day
- Added emojis to each `ItineraryDay` in data (new `emoji` + `highlights` fields, replaced `description`)
- Layout: 3-column grid — row 1 (days 1-3), row 2 (days 4-6), row 3 (day 7 left-aligned)

**"What's Included / Not Included":**
- Not Included items: stacked vertically on mobile, dot-separated inline on `sm+`

**Retreats listing page (`/retreats`):**
- Created extended retreat card (`src/components/retreats/retreat-card-extended.tsx`) — horizontal layout (55% image / 45% content on desktop), stacked on mobile. Location + price badges, dates, title, subtitle, description, stat row (duration, group size, venue), gradient CTA button. `reversed` prop for alternating layout.
- Replaced 3-column grid with single-column extended cards

**Events page (`/events`):**
- Reverted to `getUpcomingEvents()` only — retreats removed from events page
- Cleaned up `events-grid.tsx` back to events-only (removed `GridItem` union, `Retreat` imports, "Retreats" filter)
- Removed `getEventsWithRetreats()` from `acuity.ts`

**Mobile optimization (both pages):**
- Detail hero: reduced min-height (360px mobile), smaller title (text-5xl), tighter spacing
- Intro image: landscape aspect (4/3) on mobile, portrait (3/4) on sm+
- Bento grid: clean 2x2 on mobile (no row-span/col-span), bento layout only at md+
- Daily schedule: narrower time strip (w-20) on mobile with smaller text
- Pricing cards: reduced padding on mobile (p-5 vs p-8)
- Extended card: tighter padding, smaller text sizes, min-height on desktop image
- Listing hero: smaller title/subtitle on mobile

**Other:**
- Removed WhatsApp pre-filled message text (clean link)

---

## April 1, 2026

### Session — Acuity embed + mobile responsive polish

**Events page — Acuity scheduler embed:**
- Replaced hardcoded event cards with live Acuity Scheduling iframe (auto-syncs with client's real events)
- Created reusable `AcuityEmbed` client component (`src/components/ui/acuity-embed.tsx`) — uses `next/script` for auto-resize
- Page converted from `'use client'` to server component with `metadata` export for SEO
- Hero, sticky sidebar, and bottom CTA unchanged

**Mobile responsive fixes:**
- **TrustBento ("Our Community"):** Removed `min-h-[44svh]` that created excessive top spacing on mobile; desktop `min-h-[38svh]` preserved
- **ThisMonth ("This Month at LYNC"):** Replaced clipped fan-card stack on mobile with infinite swipeable carousel (touch drag, auto-scroll, seamless loop via 3x card duplication + modular normalization). Desktop fan animation unchanged.
- **Testimonials:** Fixed mobile card cutting off author info — removed `flex-1` from quote, added `mt-auto` on author to pin to bottom; image aspect changed from `4/3` → `3/2` for better proportions; stars enlarged to `h-10`
- **CTA Section:** Changed mobile aspect ratio from `1.35/1` (landscape) to `4/5` (portrait) so stacked buttons fit inside the rounded card; heading bumped from `text-lg` → `text-xl`

**Repo hygiene:**
- Deleted 4 orphaned UI components with zero imports: `blur-text.tsx`, `button.tsx`, `image-marquee.tsx`, `text-marquee.tsx`
- Updated all docs (updates.md, roadmap.md, memory.md)

---

## March 31, 2026

### Session — Homepage polish & typography system
- **Home structure:** Hero (full-bleed image + overlay) → **TrustBento** (“Our Community” bubble stats) → **ThisMonth** (rotating icon, scroll-driven fan of event placeholder cards, **View all events** → `/events`) → **WhyLync** (SpotlightCard pillars; fanned layout on large screens, stack on small).
- **Typography (ADR-005):** Mona Sans for nav and all marketing titles / default `h1–h6`; **Playfair Display only on the hero headline** (explicitly **not** uppercase/semibold on that line—normal title case, bold, tight tracking). Other titles: uppercase, semibold, **`tracking-normal`** (dropped `tracking-wide` after feedback).
- **CTAs:** Removed trailing arrow from **View all events**; **Upcoming Events** and **View all events** use **`text-dark`** on white pills (not blue body text).
- **Mobile:** Extra space between ThisMonth card fan and **View all events** (`mt-8` below `sm`, negative overlap preserved from `sm` up).

## March 30, 2026

### Late Night — Design v2 (ReactBits + Editorial)
- Complete visual redesign with clean editorial aesthetic
- Added ReactBits-inspired components (built from source, no dependency):
  - **BlurText**: word-by-word blur-to-sharp reveal animation on hero (motion/react)
  - **CountUp**: spring-physics animated stat counters, scroll-triggered
  - **SpotlightCard**: mouse-follow radial gradient glow on feature cards
  - **ShinyText**: shimmer sweep animation on CTA button text
- New color system: lync blue (#007AFF) + white + black (#0a0a0a) + surface (#fafafa) + border (#e5e7eb)
- Removed cream/navy/gold — crisp, high-contrast, modern
- Homepage sections: Hero (BlurText + grid bg + gradient orb) → How It Works (grid with emojis) → Why LYNC (bento with SpotlightCard) → Events → Testimonials (dark bg) → Stats (CountUp) → FAQ (plus/minus accordion) → CTA
- Quiz: full-width progress bar fixed under navbar, clean card answers with check indicators, auto-advance on single select, centered layout
- Navbar: transparent → solid on scroll, active page indicator
- Footer: minimal with proper hierarchy, WhatsApp linked to real number
- Added `motion` dependency for animations
- About page + Study Abroad page + Events page + Blog page still have old design — need same treatment
- Boss assessment: "much better, still work to do on other pages"

### Evening — Design v1 (Subagent)
- First design pass via subagent — too generic, Boss rejected
- Warm cream/navy/gold palette — felt like a template
- No interesting UI components or animations
- Lesson: don't delegate creative work to subagents

### Afternoon — Initial Scaffold
- Next.js 15 + Tailwind CSS 4 + TypeScript
- 6 pages: Home, Quiz (7-step), Events, About, Study Abroad, Blog
- Data files, docs folder, research PDF
- GitHub repo: facundoexposito/lync
- Vercel: lync-orcin.vercel.app

### Morning — Site Audit & Research
- 7 pages screenshotted, 225 images cataloged, branding extracted
- Brand assets downloaded (logos, favicon)
- branding.md created with full audit
- Rebecca's Drive folder accessed (not downloaded)
