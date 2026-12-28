import type { SchemaTypeDefinition } from 'sanity'
import { retreat, blogPost, eventPage, eventVideo, testimonial } from './schemas'

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [retreat, blogPost, eventPage, eventVideo, testimonial],
}
