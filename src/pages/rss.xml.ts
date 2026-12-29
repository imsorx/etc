import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { getEntrySummary, sortEntriesNewestFirst } from '../lib/entries';

export async function GET(context: APIContext) {
  const rawEntries = await getCollection('entries', ({ data }) => !data.draft);
  const sorted = sortEntriesNewestFirst(
    rawEntries.map((entry) => ({
      entry,
      id: entry.id,
      date: entry.data.date,
    }))
  );

  return rss({
    title: 'etc',
    description: 'Short finds, notes, and memories from Sourabh Patel.',
    site: context.site ?? 'https://etc.sorx.space',
    items: sorted.map(({ entry, id }) => ({
      title: entry.data.title,
      pubDate: entry.data.date,
      description: getEntrySummary({
        body: entry.body ?? '',
        excerpt: entry.data.excerpt,
      }),
      link: `/${id}`,
    })),
  });
}
