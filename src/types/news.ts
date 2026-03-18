export interface NewsArticle {
  id: string;
  title: string;
  url: string;
  description: string;
  source: string;
  sourceId: string;
  publishedAt: string;
  imageUrl?: string;
}

export type NewsFilter = 'all' | 'movies' | 'tv' | 'awards' | 'reviews';
