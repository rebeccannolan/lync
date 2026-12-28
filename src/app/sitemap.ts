import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/constants'
import { legalIsDraft } from '@/data/legal'
import { resources } from '@/data/study-abroad'
import { getRetreatSlugs, getAllBlogs } from '@/lib/sanity/fetchers'
import { getEventPageSlugs } from '@/lib/event-pages'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: new Date(), changeFrequency: 'weekly', priority: 1.0 },
    { url: `${SITE_URL}/about`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/events`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/blog`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/quiz`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/study-abroad`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/retreats`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/guides`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/find-an-apartment`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    ...(legalIsDraft
      ? []
      : ['privacy', 'cookies'].map((page) => ({ url: `${SITE_URL}/${page}`, priority: 0.2 }))),
  ]

  const blogPosts = await getAllBlogs()
  const blogEntries: MetadataRoute.Sitemap = blogPosts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.date),
    changeFrequency: 'monthly',
    priority: 0.6,
  }))

  const resourceEntries: MetadataRoute.Sitemap = resources.map((resource) => ({
    url: `${SITE_URL}/resources/${resource.slug}`,
    lastModified: new Date(resource.date),
    changeFrequency: 'monthly',
    priority: 0.6,
  }))

  const retreatSlugs = await getRetreatSlugs()
  const retreatEntries: MetadataRoute.Sitemap = retreatSlugs.map((r) => ({
    url: `${SITE_URL}/retreats/${r.slug}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }))

  const eventEntries: MetadataRoute.Sitemap = (await getEventPageSlugs()).map((slug) => ({
    url: `${SITE_URL}/events/${slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  return [...staticPages, ...eventEntries, ...blogEntries, ...resourceEntries, ...retreatEntries]
}
