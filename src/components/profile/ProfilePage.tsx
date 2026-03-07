'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { collection, onSnapshot, doc } from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';
import { db } from '@/lib/firebase/db';
import { storage } from '@/lib/firebase/storage';
import { useUser } from '@/context/UserContext';
import { followUser, unfollowUser } from '@/lib/firebase/userActions';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { toast } from 'react-toastify';
import type { UserProfile, WatchedItem, WatchlistItem } from '@/types/user';
import ProfileEditor from './ProfileEditor';

const BLANK = '/blank.png';

interface Props {
  profileID: string;
  username: string;
}

export default function ProfilePage({ profileID, username }: Props) {
  const { userID, userName, userImage, userAt, userBio, userFollows, userFollowers, userWatched, userToWatch } = useUser();
  const isOwnProfile = userID === profileID;

  const [profileData, setProfileData] = useState<Partial<UserProfile> & { image?: string }>({});
  const [profileImage, setProfileImage] = useState(BLANK);
  const [followed, setFollowed] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  // Load profile data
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

  // Track followed state
  useEffect(() => {
    if (!isOwnProfile && userFollows) {
      setFollowed(userFollows.includes(profileID));
    }
  }, [userFollows, profileID, isOwnProfile]);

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
  const watchlist: WatchlistItem[] = profileData.goingToWatch ?? [];

  return (
    <div className="profile-div">
      <div className="profile-header">
        <div>
          <div className="avatar" style={{ backgroundImage: `url(${profileImage})` }} />
          <p className="profile-name">{profileData.name}</p>
          <p className="profile-handle">@{profileData.at}</p>
          {profileData.bio && <p className="bio">{profileData.bio}</p>}
          <div className="follow-counts">
            <span>{profileData.followers?.length ?? 0} followers</span>
            <span>{profileData.follows?.length ?? 0} following</span>
          </div>

          {isOwnProfile ? (
            <>
              <Button variant="outline" onClick={() => setIsEditing(true)}>Edit Profile</Button>
              <Link href={`/${userAt}/stats`}>
                <Button variant="ghost">Stats</Button>
              </Link>
              <ProfileEditor open={isEditing} onClose={() => setIsEditing(false)} />
            </>
          ) : userID ? (
            <Button onClick={handleFollow} disabled={followLoading} variant={followed ? 'outline' : 'default'}>
              {followLoading ? '...' : followed ? 'Unfollow' : 'Follow'}
            </Button>
          ) : (
            <Link href="/signin"><Button>Follow</Button></Link>
          )}
        </div>
      </div>

      <div className="profile-main">
        <Tabs defaultValue="watched">
          <TabsList>
            <TabsTrigger value="watched">Watched ({watched.length})</TabsTrigger>
            <TabsTrigger value="watchlist">Watchlist ({watchlist.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="watched">
            {watched.length === 0 ? (
              <p className="empty-state">No films watched yet.</p>
            ) : (
              <div className="watched-grid">
                {watched.map((item, i) => (
                  <div key={`${item.id}-${i}`} className="watched-item">
                    <Link href={`/${item.mediaType}/${item.id}`}>
                      <Image
                        src={item.poster || BLANK}
                        alt={item.title}
                        width={100}
                        height={150}
                        className="poster rounded"
                      />
                    </Link>
                    <div className="watched-info">
                      <p className="watched-title">{item.title}</p>
                      {item.note && <p className="watched-note">&ldquo;{item.note}&rdquo;</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="watchlist">
            {watchlist.length === 0 ? (
              <p className="empty-state">Watchlist is empty.</p>
            ) : (
              <div className="watched-grid">
                {watchlist.map((item, i) => (
                  <div key={`${item.id}-${i}`} className="watched-item">
                    <Link href={`/${item.mediaType}/${item.id}`}>
                      <Image
                        src={item.poster || BLANK}
                        alt={item.title}
                        width={100}
                        height={150}
                        className="poster rounded"
                      />
                    </Link>
                    <p className="watched-title">{item.title}</p>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
