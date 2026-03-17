'use client';

import Image from 'next/image';
import { useSearchParams, useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';

import type { NewsArticle, NewsFilter } from '@/types/news';

import DiscoverClient from './DiscoverClient';

const TABS: readonly { id: string; label: string; disabled?: boolean }[] = [
  { id: 'news', label: 'News' },
  { id: 'discover', label: 'Discover' },
  { id: 'upcoming', label: 'Upcoming', disabled: true },
];

type TabId = 'news' | 'discover' | 'upcoming';

const NEWS_FILTERS: { id: NewsFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'movies', label: 'Movies' },
  { id: 'tv', label: 'TV' },
  { id: 'awards', label: 'Awards' },
  { id: 'reviews', label: 'Reviews' },
];

const FILTER_KEYWORDS: Record<Exclude<NewsFilter, 'all'>, string[]> = {
  movies: ['movie', 'film', 'box office', 'trailer', 'theater', 'theatre', 'cinema', 'sequel', 'remake'],
  tv: ['tv', 'series', 'season', 'episode', 'show', 'streaming', 'hbo', 'netflix', 'disney+', 'hulu', 'showrunner'],
  awards: ['oscar', 'emmy', 'golden globe', 'cannes', 'sundance', 'bafta', 'award', 'nomination', 'nominated', 'venice', 'berlin'],
  reviews: ['review', 'critic', 'rated', 'stars out of', 'rating', 'critique'],
};

function relativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function matchesFilter(article: NewsArticle, filter: NewsFilter): boolean {
  if (filter === 'all') return true;
  const keywords = FILTER_KEYWORDS[filter];
  const text = `${article.title} ${article.description}`.toLowerCase();
  return keywords.some((kw) => text.includes(kw));
}

interface ExploreHubProps {
  articles: NewsArticle[];
}

export default function ExploreHub({ articles }: ExploreHubProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialTab = (searchParams.get('tab') as TabId) || 'news';
  const [activeTab, setActiveTab] = useState<TabId>(
    TABS.some((t) => t.id === initialTab && !t.disabled) ? initialTab : 'news',
  );
  const [newsFilter, setNewsFilter] = useState<NewsFilter>('all');

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', tab);
    router.replace(`/discover?${params.toString()}`, { scroll: false });
  };

  const filteredArticles = useMemo(
    () => articles.filter((a) => matchesFilter(a, newsFilter)),
    [articles, newsFilter],
  );

  return (
    <div className="explore-hub">
      <div className="explore-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`explore-tab${activeTab === tab.id ? ' active' : ''}${tab.disabled ? ' disabled' : ''}`}
            onClick={() => !tab.disabled && handleTabChange(tab.id as TabId)}
            disabled={tab.disabled}
            title={tab.disabled ? 'Coming soon' : undefined}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'news' && (
        <div className="news-feed">
          <div className="news-filter-chips">
            {NEWS_FILTERS.map((f) => (
              <button
                key={f.id}
                className={`genre-chip${newsFilter === f.id ? ' active' : ''}`}
                onClick={() => setNewsFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredArticles.length === 0 ? (
            <p className="news-empty">No articles match this filter.</p>
          ) : (
            <div className="news-grid">
              {filteredArticles.map((article) => (
                <a
                  key={article.id}
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="news-card"
                >
                  <div className="news-card-image">
                    {article.imageUrl ? (
                      <Image
                        src={article.imageUrl}
                        alt=""
                        width={160}
                        height={90}
                        unoptimized
                      />
                    ) : (
                      <div className="news-card-image-placeholder" />
                    )}
                  </div>
                  <div className="news-card-content">
                    <div className="news-card-meta">
                      <span className="news-card-source">{article.source}</span>
                      <span className="news-card-time">{relativeTime(article.publishedAt)}</span>
                    </div>
                    <h3 className="news-card-title">{article.title}</h3>
                    <p className="news-card-excerpt">{article.description}</p>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'discover' && <DiscoverClient />}
    </div>
  );
}
