'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function MovieNightFab() {
  const pathname = usePathname();

  // Hide on movie-night pages and auth pages
  if (pathname.startsWith('/movie-night') || pathname.startsWith('/signin') || pathname.startsWith('/signup')) {
    return null;
  }

  return (
    <Link href="/movie-night/create" className="mn-fab" aria-label="Start Movie Night">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
        <line x1="7" y1="2" x2="7" y2="22" />
        <line x1="17" y1="2" x2="17" y2="22" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <line x1="2" y1="7" x2="7" y2="7" />
        <line x1="2" y1="17" x2="7" y2="17" />
        <line x1="17" y1="7" x2="22" y2="7" />
        <line x1="17" y1="17" x2="22" y2="17" />
      </svg>
    </Link>
  );
}
