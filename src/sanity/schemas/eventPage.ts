import { defineField, defineType } from 'sanity'

export const eventPage = defineType({
  name: 'eventPage',
  title: 'Event Page',
  type: 'document',
  description: 'One page per type of event. Dates, price, spots and the booking link come from Acuity by themselves.',
  fields: [
    defineField({
      name: 'title',
      title: 'Name',
      description: 'Without a date, e.g. "Coffee & Pastry Crawl".',
      type: 'string',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Page address',
      description: 'lyncevents.com/events/... Do not change it once the page is shared.',
      type: 'slug',
      options: { source: 'title', maxLength: 60 },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'match',
      title: 'Words in the Acuity title',
      description:
        'Any Acuity event with one of these in its title opens this page, e.g. "coffee crawl". Keep them specific.',
      type: 'array',
      of: [{ type: 'string', validation: (r) => r.min(4) }],
      validation: (r) => r.required().min(1),
    }),
    defineField({ name: 'tagline', title: 'One short line', type: 'string', validation: (r) => r.max(80) }),
    defineField({
      name: 'heroImage',
      title: 'Top picture',
      description: 'Vertical. Also the cover while the top video loads.',
      type: 'image',
      options: { hotspot: true },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'heroVideo',
      title: 'Top video (optional)',
      description: 'Vertical MP4, 6 to 12 seconds, no text on it, under 5 MB. Plays without sound.',
      type: 'file',
      options: { accept: 'video/mp4' },
    }),
    defineField({
      name: 'videos',
      title: 'What it is like: videos and vlogs',
      description: 'Best one first.',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'eventVideo' }] }],
    }),
    defineField({
      name: 'testimonials',
      title: 'Why girls loved it',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'testimonial' }] }],
    }),
    defineField({
      name: 'photosTitle',
      title: 'Heading above the photos (optional)',
      description: 'Says "Last time" when empty.',
      type: 'string',
    }),
    defineField({
      name: 'photos',
      title: 'Photos',
      description: '6 to 14 from past events.',
      type: 'array',
      of: [
        {
          type: 'image',
          options: { hotspot: true },
          fields: [defineField({ name: 'alt', title: 'What is in the picture', type: 'string' })],
        },
      ],
    }),
    defineField({
      name: 'included',
      title: 'What is included',
      description: '3 or 4 short points.',
      type: 'array',
      of: [{ type: 'string' }],
      validation: (r) => r.max(6),
    }),
    defineField({ name: 'where', title: 'Where', description: 'e.g. "Malasaña, Madrid"', type: 'string' }),
    defineField({
      name: 'whoFor',
      title: 'Who it is for',
      description: 'Leave empty for the usual text.',
      type: 'text',
      rows: 2,
    }),
    defineField({
      name: 'faqs',
      title: 'Extra questions',
      description: 'Only for this event. The usual questions are added by themselves.',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'eventFaq',
          title: 'Question',
          fields: [
            defineField({ name: 'question', title: 'Question', type: 'string', validation: (r) => r.required() }),
            defineField({ name: 'answer', title: 'Answer', type: 'text', rows: 3, validation: (r) => r.required() }),
          ],
          preview: { select: { title: 'question', subtitle: 'answer' } },
        },
      ],
    }),
    defineField({
      name: 'shareImage',
      title: 'Share picture (optional)',
      description: 'Wide picture for WhatsApp and Instagram previews. Uses the top picture if empty.',
      type: 'image',
      options: { hotspot: true },
    }),
  ],
  preview: { select: { title: 'title', subtitle: 'slug.current', media: 'heroImage' } },
})
