# Event pages (`/events/[slug]`)

One page per type of event. Dates, price, spots and the booking link come from Acuity. Everything else (videos, photos, quotes) stays on the page when a new date is added.

## How an event finds its page

1. A retreat booked through Acuity with its own page under `/retreats` keeps that page (matched on the booking link).
2. Otherwise by words in the Acuity title: first the words set in Sanity ("Words in the Acuity title"), then `src/data/event-types.ts`.
3. Otherwise a simple page is made from the title. No setup needed.

Other parts of the site get the link from `withPageLinks(events)` in `src/lib/event-pages.ts`, which fills `event.pageHref`.

## Content

Starting content lives in `src/data/event-pages.ts`. A published **Event Page** in Sanity with the same address replaces all of it, so fill in the whole page before publishing.

- **Event Video**: a link (Instagram, TikTok, YouTube, Vimeo, Mux, Cloudflare Stream) or a small MP4. Videos by creators need a name, a link and the permission tick, or they do not show.
- **Testimonial**: does not show without the "Permission to use" tick.
- Empty sections never show.

| What | How many | Length | Shape |
|---|---|---|---|
| Top video | 1 | 6 to 12 s, no text on it, no sound needed | Vertical 9:16, 1080x1920 |
| Videos and vlogs | 3 to 6 | 15 to 45 s | Vertical 9:16 |
| Video testimonials | 2 to 3 | 10 to 25 s, with captions | Vertical 9:16 |
| Written testimonials | 3 to 5 | 1 to 3 sentences, first name, country if she shares it | |
| Photos | 8 to 14 | | Vertical works best |

## Testing the layout

`EVENT_PAGES_SAMPLE=1 npm run dev` shows testimonials marked SAMPLE. It never works on Vercel.
