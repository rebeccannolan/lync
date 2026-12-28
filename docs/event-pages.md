# Event pages (`/events/[slug]`)

One page per type of event. Dates, price, spots and the booking link come from Acuity. Everything else (videos, photos, quotes) stays on the page when a new date is added.

## How an event finds its page

1. A retreat booked through Acuity with its own page under `/retreats` keeps that page (matched on the booking link).
2. Otherwise by words in the Acuity title: first the words set in Sanity ("Words in the Acuity title"), then `src/data/event-types.ts`.
3. Otherwise a simple page is made from the title. No setup needed.

Other parts of the site get the link from `withPageLinks(events)` in `src/lib/event-pages.ts`, which fills `event.pageHref`.

## Names and neighbourhoods

- A known Madrid neighbourhood in brackets, or after a dash at the end, is left out of the event name everywhere on the site: "(Malasaña)". The list is in `src/lib/event-place.ts`; other words never change. Acuity, page addresses and Book links keep the full title.
- The neighbourhood shows next to the pin on the page and the cards. It comes from the Acuity title or location of that date, then "Where" on the page (Sanity, or `src/data/event-pages.ts`), then the Acuity description. If nobody wrote it down, it says "Madrid" (or the Acuity location).
- Cards show the `title` of the event's type in `src/data/event-types.ts`. An event with no type there shows its Acuity title.
- A retreat shows the location of its retreat page.
- For a new place, write the neighbourhood in brackets in the Acuity title.
- Test: `npx tsx --test src/lib/event-place.test.ts`

## When a page exists

Only while at least one date of that kind is published and upcoming in Acuity. Otherwise the page leaves the lists and the sitemap, and its address sends visitors to `/events` (a temporary redirect). With the next date it comes back by itself, with its videos and photos. If Acuity can't be reached, pages stay as they were.

## Spots and sold out

- 0 spots: a "SOLD OUT" band across the photo on the cards, in the homepage popup and on the page. The date stays in the lists until it has passed. The rules are in `src/lib/spots.ts`.
- 1 to 5 spots: "Only N left". 6 or more: "Small group, limited spots", never a number.
- The number only shows if Acuity gave it less than 10 minutes ago. An older page first shows no number, then gets the new one by itself.
- With more dates, the page leads with the first one that has spots. The sign shows across the page only when every date is full.
- "Tell me if a spot opens" saves "Spot opens: event, date" in the MailerLite field `event_wish`, like "I want this". Nothing is sent by itself: when a spot opens, search MailerLite for that text and write to those girls.
- Retreats with their own page under `/retreats` keep their buttons and the hand-written "Spots Left" from Sanity.

## "Want one of these back?"

The section at the bottom of `/events` lists past events from `src/data/past-favourites.ts`. One that is bookable again hides itself. "I want this" and "Got another idea?" go through `/api/leads` into the MailerLite text field **event wish** (`event_wish`), which must be created once in MailerLite. Without it visitors see an error instead of a false thank-you. They are not added to the newsletter. Preview deployments never save anything.

## Content

Starting content lives in `src/data/event-pages.ts`. A published **Event Page** in Sanity with the same address replaces all of it, so fill in the whole page before publishing.

- **Event Video**: a link (Instagram, TikTok, YouTube, Vimeo, Mux, Cloudflare Stream) or a small MP4. Videos by creators need a name, a link and the permission tick, or they do not show. With an MP4 and a link, the MP4 plays and the link becomes the small "Watch on TikTok" under it. TikTok songs are not licensed for the site, so those clips have no sound.
- **Testimonial**: does not show without the "Permission to use" tick.
- Empty sections never show.

| What | How many | Length | Shape |
|---|---|---|---|
| Card clip | 1 | 3 to 8 s, no text on it, no sound | 4:5, 576x720, under 500 KB |
| Videos and vlogs | 3 to 6 | 15 to 45 s | Vertical 9:16 |
| Video testimonials | 2 to 3 | 10 to 25 s, with captions | Vertical 9:16 |
| Written testimonials | 3 to 5 | 1 to 3 sentences, first name, country if she shares it | |
| Photos | 8 to 14 | | Vertical works best |

## Testing the layout

`EVENT_PAGES_SAMPLE=1 npm run dev` shows testimonials marked SAMPLE. It never works on Vercel.

## Who's coming

Under the Book area, for the next date: how many girls are going, the usual ages and the countries. Group facts only, never anything about one person.

- Read from the Acuity bookings of all coming dates in one go (canceled ones left out), on the server, kept for 15 minutes. Only the finished facts are kept.
- Uses the booking form questions "How old..." and "Where are you from?". If those words change, `src/lib/booking-answers.ts` needs to know.
- "Going so far" from 5 bookings. A booking without answers (guests, creators) counts here, and nowhere else.
- Ages from 5 clear answers, countries from 3, each from different girls. Up to 5 flags, most common first, never how many girls per country.
- Ages are the middle of the group: about a fifth is left out on each side, and the range is never under 3 years.
- What is still missing is said about past events instead, under a line: "Girls at our events are mostly 21 to 27". From this kind of event in the last 2 years with at least 10 answers, else all events of the last 6 months. Kept for a day. Not there in the first minutes after a deploy.
- The cards on `/events` and the homepage show up to 4 small flags when the event has its own countries, never those of past events.
- Hidden when Acuity can't be read. To switch it off, set `WHOS_COMING` to `off` in Vercel and redeploy.

## Clips on the cards

`src/data/event-clips.ts` links a page to a short silent clip and its first picture in `public/brand/EVENTS/cards/`. A clip plays only while it is on screen, never with reduced motion or data saving on, and has a pause button. No clip: the card shows the photo from Acuity. Only set a `label` such as "from our last one" when the clip really is from a past edition of that same event.

## Layout

- Top: three photos (`topPhotos`, or the first three of `photos`). Phones show the first one. With fewer than three: the top video, or one photo.
- From 1024 px the booking box stays in view on the right. Under that it sits below the title, and a bar with "Book my spot" slides in when the box is off screen.
- Then the details, all dates (only with more than one), the plan, who's coming, videos, quotes, questions, photos, and "goes well with": two other events and two guides with their whole covers.
- "€… for members" in the box: 15% off, never on free events or trips (`isTrip` in `src/data/membership.ts`). Off switch: `SHOW_MEMBER_PRICE` in `src/lib/switches.ts`. The code itself is the Vercel setting `MEMBER_CODE` and shows only on an active member's card (`/member/[id]`).
