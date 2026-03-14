'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useUser } from '@/context/UserContext';
import Loading from '@/components/shared/Loading';

export default function Header() {
  const router = useRouter();
  const { signout, userName, userImage, userAt, pending } = useUser();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [prevScrollPos, setPrevScrollPos] = useState(0);

  const handleScroll = useCallback(() => {
    const currentScrollPos = window.scrollY;
    setIsHeaderVisible(prevScrollPos > currentScrollPos || currentScrollPos < 10);
    setPrevScrollPos(currentScrollPos);
  }, [prevScrollPos]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  const handleSignOut = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      await signout();
      router.push('/');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  if (pending) return <Loading />;

  return (
    <header className={isHeaderVisible ? 'header-visible' : 'header-hidden'}>
      <nav>
        <ul>
          <li className="nav-brand">
            <Link href="/"><span>Cine</span>boxd</Link>
          </li>
          <li className="nav-link">
            <Link href="/movies">Movies</Link>
          </li>
          <li className="nav-link">
            <Link href="/tv">TV Shows</Link>
          </li>
          {userName && (
            <li className="nav-link">
              <Link href="/feed">Feed</Link>
            </li>
          )}
          <li className="nav-spacer" />
          <li>
            <Link href="/search" className="search">
              <Image
                className="search-img"
                priority
                src="/search.svg"
                alt="Search"
                width={22}
                height={22}
              />
            </Link>
          </li>
          {userName ? (
            <li className="profile-icon-div">
              <div
                onClick={() => {
                  if (window.innerWidth <= 768) {
                    router.push(`/${userAt}`);
                  } else {
                    setIsDropdownOpen((prev) => !prev);
                  }
                }}
                className="profile-nav-image"
              >
                <Image
                  src={userImage}
                  alt="Profile"
                  priority
                  width={36}
                  height={36}
                />
              </div>
              <div className={isDropdownOpen ? 'profile-dropdown' : 'profile-dropdown hidden'}>
                <ul>
                  <li>
                    <Link onClick={() => setIsDropdownOpen(false)} href={`/${userAt}`}>
                      Profile
                    </Link>
                  </li>
                  <li>
                    <Link onClick={() => setIsDropdownOpen(false)} href={`/${userAt}/stats`}>
                      Stats
                    </Link>
                  </li>
                  <span />
                  <li onClick={handleSignOut}>Sign Out</li>
                </ul>
              </div>
            </li>
          ) : (
            <li className="sign-in-btn">
              <Link href="/signin">Sign In</Link>
            </li>
          )}
        </ul>
      </nav>
    </header>
  );
}
