// Articles about the previous edition's speakers. Until this year's line-up is announced they show
// who takes this stage, on the homepage and /speakers. Tag a post "Speaker Spotlight" to include it.
import { getCollection, getEntry } from 'astro:content';

export async function pastSpeakers() {
  const year = (await getEntry('site', 'config'))!.data.eventDate.getUTCFullYear() - 1;
  const posts = (await getCollection('blog', ({ data }) => !data.draft && data.category === 'Speaker Spotlight'))
    .filter((p) => p.data.pubDate.getUTCFullYear() === year)
    .sort((a, b) => a.data.spotlightOrder - b.data.spotlightOrder || b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
  return { year, posts };
}
