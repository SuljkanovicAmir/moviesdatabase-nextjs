import type { NewsArticle } from '@/types/news';

const NEWS_FEEDS = [
  { id: 'deadline', name: 'Deadline', url: 'https://deadline.com/feed/' },
  { id: 'variety', name: 'Variety', url: 'https://variety.com/feed/' },
  { id: 'collider', name: 'Collider', url: 'https://collider.com/feed/' },
  { id: 'indiewire', name: 'IndieWire', url: 'https://www.indiewire.com/feed/' },
  { id: 'filmstage', name: 'The Film Stage', url: 'https://thefilmstage.com/feed/' },
  { id: 'screenrant', name: 'Screen Rant', url: 'https://screenrant.com/feed/' },
] as const;

function extractTag(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`, 'i');
  const match = re.exec(xml);
  return match?.[1]?.trim() ?? '';
}

function extractImage(xml: string): string | undefined {
  // Try media:thumbnail first
  const thumb = /<media:thumbnail[^>]+url=["']([^"']+)["']/i.exec(xml);
  if (thumb?.[1]) return thumb[1];

  // Try media:content
  const media = /<media:content[^>]+url=["']([^"']+)["']/i.exec(xml);
  if (media?.[1]) return media[1];

  // Try enclosure
  const enclosure = /<enclosure[^>]+url=["']([^"']+)["'][^>]+type=["']image/i.exec(xml);
  if (enclosure?.[1]) return enclosure[1];

  // Try img in description
  const img = /<img[^>]+src=["']([^"']+)["']/i.exec(xml);
  if (img?.[1]) return img[1];

  return undefined;
}

function decodeEntities(text: string): string {
  return text
    // Numeric entities: &#8217; &#8216; &#8220; etc.
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    // Hex entities: &#x2019; etc.
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    // Named entities
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#039;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&mdash;/g, '\u2014')
    .replace(/&ndash;/g, '\u2013')
    .replace(/&hellip;/g, '\u2026')
    .replace(/&lsquo;/g, '\u2018')
    .replace(/&rsquo;/g, '\u2019')
    .replace(/&ldquo;/g, '\u201C')
    .replace(/&rdquo;/g, '\u201D');
}

function stripHtml(html: string): string {
  return decodeEntities(
    html
      .replace(/<!\[CDATA\[|\]\]>/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim(),
  );
}

function hashString(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

function parseItems(xml: string, source: string, sourceId: string): NewsArticle[] {
  const items: NewsArticle[] = [];
  const itemRegex = /<item[\s>]([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const title = stripHtml(extractTag(block, 'title'));
    const url = decodeEntities(extractTag(block, 'link')).trim();
    const rawDesc = extractTag(block, 'description');
    const pubDate = extractTag(block, 'pubDate');
    const imageUrl = extractImage(block);

    if (!title || !url) continue;

    const description = stripHtml(rawDesc).slice(0, 200);

    items.push({
      id: hashString(url),
      title,
      url,
      description,
      source,
      sourceId,
      publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
      imageUrl,
    });
  }

  return items;
}

async function fetchFeed(feed: (typeof NEWS_FEEDS)[number]): Promise<NewsArticle[]> {
  try {
    const res = await fetch(feed.url, {
      next: { revalidate: 900 },
      headers: { 'User-Agent': 'Cineboxd/1.0' },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseItems(xml, feed.name, feed.id);
  } catch {
    return [];
  }
}

export async function fetchAllNews(): Promise<NewsArticle[]> {
  const results = await Promise.all(NEWS_FEEDS.map(fetchFeed));
  const all = results.flat();

  // Sort by date descending
  all.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  // Cap at 50
  return all.slice(0, 50);
}
