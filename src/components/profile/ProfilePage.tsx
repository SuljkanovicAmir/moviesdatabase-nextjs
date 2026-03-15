'use client';

import { collection, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';

import { useUser } from '@/context/UserContext';
import { db } from '@/lib/firebase/db';
import { storage } from '@/lib/firebase/storage';
import { followUser, unfollowUser } from '@/lib/firebase/userActions';
import { IMG_SMALL } from '@/lib/tmdb/client';
import type { UserProfile, WatchedItem, WatchlistItem } from '@/types/user';

import ProfileEditor from './ProfileEditor';

const BLANK = '/blank.png';

interface Props {
  profileID: string;
  username: string;
}

export default function ProfilePage({ profileID }: Props) {
  const router = useRouter();
  const { userID, userName, userImage, userAt, userBio, userFollows, userFollowers, userWatched, userToWatch, signout } = useUser();
  const isOwnProfile = userID === profileID;

  const [profileData, setProfileData] = useState<Partial<UserProfile> & { image?: string }>({});
  const [profileImage, setProfileImage] = useState(BLANK);
  const [followed, setFollowed] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'watched' | 'watchlist'>('watched');
  const [peopleModal, setPeopleModal] = useState<'followers' | 'following' | null>(null);
  const [modalUsers, setModalUsers] = useState<Array<{ uid: string; name: string; at: string }>>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const handler = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [settingsOpen]);

  const handleSignOut = async () => {
    try {
      await signout();
      router.push('/');
    } catch {
      toast.error('Sign out failed. Please try again.');
    }
  };

  useEffect(() => {
    if (isOwnProfile) {
      setProfileData({
        name: userName,
        at: userAt,
        bio: userBio,
        follows: userFollows ?? [],
        followers: userFollowers ?? [],
        watched: userWatched ?? [],
        goingToWatch: userToWatch ?? [],
      });
      setProfileImage(userImage);
      return;
    }

    const unsubscribe = onSnapshot(doc(collection(db, 'users'), profileID), (snap) => {
      const data = snap.data() as UserProfile;
      setProfileData({
        name: data.name,
        at: data.at,
        bio: data.bio,
        follows: data.follows ?? [],
        followers: data.followers ?? [],
        watched: data.watched ?? [],
        goingToWatch: data.goingToWatch ?? [],
      });
    });

    getDownloadURL(ref(storage, `avatars/${profileID}.png`))
      .then(setProfileImage)
      .catch(() => setProfileImage(BLANK));

    return () => unsubscribe();
  }, [profileID, isOwnProfile, userName, userAt, userBio, userFollows, userFollowers, userWatched, userToWatch, userImage]);

  useEffect(() => {
    if (!isOwnProfile && userFollows) {
      setFollowed(userFollows.includes(profileID));
    }
  }, [userFollows, profileID, isOwnProfile]);

  const openPeopleModal = async (type: 'followers' | 'following') => {
    const ids = type === 'followers' ? (profileData.followers ?? []) : (profileData.follows ?? []);
    setPeopleModal(type);
    setModalLoading(true);
    setModalUsers([]);
    try {
      const users = await Promise.all(
        ids.map(async (uid) => {
          const snap = await getDoc(doc(db, 'users', uid));
          const data = snap.data();
          return { uid, name: (data?.name as string) ?? uid, at: (data?.at as string) ?? '' };
        })
      );
      setModalUsers(users);
    } finally {
      setModalLoading(false);
    }
  };

  const handleFollow = async () => {
    if (!userID) return;
    setFollowLoading(true);
    try {
      if (followed) {
        await unfollowUser(userID, profileID);
        toast.success(`Unfollowed ${profileData.name}`);
      } else {
        await followUser(userID, profileID);
        toast.success(`Following ${profileData.name}`);
      }
    } catch {
      toast.error('Action failed. Please try again.');
    } finally {
      setFollowLoading(false);
    }
  };

  const watched: WatchedItem[] = profileData.watched ?? [];
  const watchlist: WatchlistItem[] = (profileData.goingToWatch as WatchlistItem[]) ?? [];

  return (
    <div style={{ background: '#0a0a0f', minHeight: '100vh' }}>
      {/* Profile editor modal — must live outside .profile-header-row because
          transform: translateY on that element breaks position:fixed descendants */}
      <ProfileEditor open={isEditing} onClose={() => setIsEditing(false)} />

      {/* Cover — blurred poster collage */}
      <div className="profile-cover">
        <div className="profile-cover-posters">
          {watched.slice(0, 6).filter(i => i.poster).map((item, i) => (
            <div key={i} className="profile-cover-img-wrap">
              <Image
                src={IMG_SMALL + item.poster}
                alt=""
                fill
                sizes="20vw"
                style={{ objectFit: 'cover' }}
              />
            </div>
          ))}
        </div>
        <div className="profile-cover-overlay" />
      </div>

      {/* Avatar + name row */}
      <div className="profile-header-row">
        <Image
          className="profile-avatar-img"
          src={profileImage}
          alt={profileData.name ?? 'Avatar'}
          width={100}
          height={100}
        />
        <div className="profile-name-block">
          <h1>{profileData.name}</h1>
          {profileData.at && <p className="profile-at">@{profileData.at}</p>}
          {profileData.bio && <p className="profile-bio">{profileData.bio}</p>}
          <div className="profile-stats-row">
            <button className="profile-stat-btn" onClick={() => openPeopleModal('followers')}>
              <span>{profileData.followers?.length ?? 0}</span> followers
            </button>
            <button className="profile-stat-btn" onClick={() => openPeopleModal('following')}>
              <span>{profileData.follows?.length ?? 0}</span> following
            </button>
            <span><span style={{ color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>{watched.length}</span> films</span>
          </div>
        </div>
        <div className="profile-action-row">
          {isOwnProfile ? (
            <>
              <button className="btn-ghost" onClick={() => setIsEditing(true)}>Edit Profile</button>
              <Link href={`/${userAt}/stats`}>
                <button className="btn-ghost">Stats</button>
              </Link>
              <div className="profile-settings-wrap" ref={settingsRef}>
                <button className="btn-ghost profile-settings-btn" onClick={() => setSettingsOpen(p => !p)} aria-label="Settings">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                </button>
                {settingsOpen && (
                  <div className="profile-settings-dropdown">
                    <button onClick={handleSignOut}>Sign Out</button>
                  </div>
                )}
              </div>
            </>
          ) : userID ? (
            <button className="btn-primary" onClick={handleFollow} disabled={followLoading}>
              {followLoading ? '...' : followed ? 'Unfollow' : 'Follow'}
            </button>
          ) : (
            <Link href="/signin"><button className="btn-primary">Follow</button></Link>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="profile-main">
        <div className="profile-tabs-row">
          <button
            className={`profile-tab-btn${activeTab === 'watched' ? ' active' : ''}`}
            onClick={() => setActiveTab('watched')}
          >
            Watched ({watched.length})
          </button>
          <button
            className={`profile-tab-btn${activeTab === 'watchlist' ? ' active' : ''}`}
            onClick={() => setActiveTab('watchlist')}
          >
            Watchlist ({watchlist.length})
          </button>
        </div>

        {activeTab === 'watched' && (
          watched.length === 0 ? (
            <p style={{ color: 'rgba(255,255,255,0.5)', padding: '20px 0' }}>No films watched yet.</p>
          ) : (
            <div className="poster-grid">
              {watched.map((item: WatchedItem, i: number) => (
                <Link key={`${item.id}-${i}`} href={`/${item.mediaType}/${item.id}`}>
                  <div className="poster-grid-item">
                    <Image
                      src={item.poster ? IMG_SMALL + item.poster : BLANK}
                      alt={item.title}
                      width={185}
                      height={278}
                    />
                    <div className="poster-grid-overlay">
                      <p>{item.title}</p>
                      {item.note && <p className="poster-note">&ldquo;{item.note}&rdquo;</p>}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )
        )}

        {activeTab === 'watchlist' && (
          watchlist.length === 0 ? (
            <p style={{ color: 'rgba(255,255,255,0.5)', padding: '20px 0' }}>Watchlist is empty.</p>
          ) : (
            <div className="poster-grid">
              {watchlist.map((item: WatchlistItem, i: number) => (
                <Link key={`${item.id}-${i}`} href={`/${item.mediaType}/${item.id}`}>
                  <div className="poster-grid-item">
                    <Image
                      src={item.poster ? IMG_SMALL + item.poster : BLANK}
                      alt={item.title}
                      width={185}
                      height={278}
                    />
                    <div className="poster-grid-overlay">
                      <p>{item.title}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )
        )}
      </div>
      {peopleModal && (
        <div className="modal-backdrop" onClick={() => setPeopleModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title" style={{ textTransform: 'capitalize' }}>{peopleModal}</h2>
            {modalLoading ? (
              <p style={{ color: 'rgba(255,255,255,0.5)', textAlign: 'center', padding: '20px 0' }}>Loading…</p>
            ) : modalUsers.length === 0 ? (
              <p style={{ color: 'rgba(255,255,255,0.5)', textAlign: 'center', padding: '20px 0' }}>No {peopleModal} yet.</p>
            ) : (
              <ul className="people-list">
                {modalUsers.map((u) => (
                  <li key={u.uid} className="people-list-item">
                    <Link href={`/${u.at}`} onClick={() => setPeopleModal(null)}>
                      <span className="people-list-name">{u.name}</span>
                      {u.at && <span className="people-list-at">@{u.at}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="modal-actions">
              <button className="btn-ghost" onClick={() => setPeopleModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
