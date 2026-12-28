import { defineField, defineType } from 'sanity'

type VideoValue = {
  madeBy?: string
  file?: { asset?: unknown }
  url?: string
}

export const eventVideo = defineType({
  name: 'eventVideo',
  title: 'Event Video',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Short title',
      description: 'Shown on the video, e.g. "Our Sunday coffee crawl".',
      type: 'string',
      validation: (r) => r.required().max(70),
    }),
    defineField({
      name: 'url',
      title: 'Video link',
      description: 'Paste a link from Instagram, TikTok, YouTube, Vimeo, Mux or Cloudflare Stream. With an uploaded video too, the upload plays and this becomes the "Watch on" link.',
      type: 'url',
    }),
    defineField({
      name: 'file',
      title: 'Or upload a short video',
      description: 'Vertical MP4, under 30 seconds and under 15 MB.',
      type: 'file',
      options: { accept: 'video/mp4' },
    }),
    defineField({
      name: 'poster',
      title: 'Cover picture',
      description: 'Vertical picture shown before the video plays.',
      type: 'image',
      options: { hotspot: true },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'captions',
      title: 'Captions file (.vtt)',
      description: 'For uploaded videos where someone speaks.',
      type: 'file',
      options: { accept: '.vtt,text/vtt' },
    }),
    defineField({
      name: 'madeBy',
      title: 'Who made it?',
      type: 'string',
      options: {
        list: [
          { title: 'Lync', value: 'lync' },
          { title: 'A creator (vlog)', value: 'creator' },
        ],
        layout: 'radio',
      },
      initialValue: 'lync',
    }),
    defineField({
      name: 'creatorHandle',
      title: 'Creator name',
      description: 'e.g. @username',
      type: 'string',
      hidden: ({ parent }) => parent?.madeBy !== 'creator',
    }),
    defineField({
      name: 'creatorUrl',
      title: 'Link to her profile or post',
      type: 'url',
      hidden: ({ parent }) => parent?.madeBy !== 'creator',
    }),
    defineField({
      name: 'creatorPermission',
      title: 'She said yes to showing it on our site',
      description: 'Without this tick, a name and a link, the video does not show.',
      type: 'boolean',
      initialValue: false,
      hidden: ({ parent }) => parent?.madeBy !== 'creator',
    }),
  ],
  validation: (r) =>
    r.custom((v) => {
      const video = v as VideoValue | undefined
      return video?.url || video?.file?.asset ? true : 'Paste a link or upload a video'
    }),
  preview: { select: { title: 'title', subtitle: 'creatorHandle', media: 'poster' } },
})
