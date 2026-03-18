import { Suspense } from 'react';

import { fetchAllNews } from '@/lib/news/feeds';

import ExploreHub from './ExploreHub';

export const revalidate = 900;

export default async function ExplorePage() {
  const articles = await fetchAllNews().catch(() => []);

  return (
    <Suspense>
      <ExploreHub articles={articles} />
    </Suspense>
  );
}
