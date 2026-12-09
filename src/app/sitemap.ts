import type { MetadataRoute } from 'next';

const base = process.env.NEXT_PUBLIC_APP_URL ?? 'https://ai-code-security-viewer.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: base, lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/#features`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/#how`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/#pricing`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/#faq`, changeFrequency: 'monthly', priority: 0.6 },
  ];
}
