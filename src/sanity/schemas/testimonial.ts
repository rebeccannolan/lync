import { defineField, defineType } from 'sanity'

export const testimonial = defineType({
  name: 'testimonial',
  title: 'Testimonial',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'First name',
      type: 'string',
      validation: (r) => r.required(),
    }),
    defineField({ name: 'country', title: 'Country (if she shared it)', type: 'string' }),
    defineField({
      name: 'quote',
      title: 'Her words',
      description: 'Exactly what she said or wrote.',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'video',
      title: 'Or her video',
      type: 'reference',
      to: [{ type: 'eventVideo' }],
    }),
    defineField({
      name: 'permission',
      title: 'Permission to use',
      description: 'Tick only when she said yes. Without it, this does not show on the site.',
      type: 'boolean',
      initialValue: false,
      validation: (r) => r.required(),
    }),
  ],
  preview: {
    select: { title: 'name', quote: 'quote', permission: 'permission' },
    prepare: ({ title, quote, permission }) => ({
      title,
      subtitle: permission ? quote || 'Video' : 'Hidden: no permission yet',
    }),
  },
})
