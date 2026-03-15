import type { User } from 'firebase/auth';
import { create } from 'zustand';

import type { WatchedItem, WatchlistItem } from '@/types/user';

interface UserState {
  // Auth
  currentUser: User | null;
  userID: string | null;
  pending: boolean;
  // Profile
  userName: string;
  userImage: string;
  userAt: string;
  userBio: string;
  userFollows: string[];
  userFollowers: string[];
  // Lists
  userWatched: WatchedItem[];
  userToWatch: WatchlistItem[];
}

interface UserActions {
  setCurrentUser: (user: User | null) => void;
  setUserID: (id: string | null) => void;
  setPending: (pending: boolean) => void;
  setProfile: (profile: Partial<Pick<UserState, 'userName' | 'userImage' | 'userAt' | 'userBio' | 'userFollows' | 'userFollowers'>>) => void;
  setWatched: (items: WatchedItem[]) => void;
  setToWatch: (items: WatchlistItem[]) => void;
  reset: () => void;
}

const initialState: UserState = {
  currentUser:  null,
  userID:       null,
  pending:      true,
  userName:     '',
  userImage:    '/blank.png',
  userAt:       '',
  userBio:      '',
  userFollows:  [],
  userFollowers: [],
  userWatched:  [],
  userToWatch:  [],
};

export const useUserStore = create<UserState & UserActions>((set) => ({
  ...initialState,

  setCurrentUser: (currentUser) => set({ currentUser }),
  setUserID:      (userID)      => set({ userID }),
  setPending:     (pending)     => set({ pending }),

  setProfile: (profile) => set((s) => ({ ...s, ...profile })),

  setWatched: (userWatched) => set({ userWatched }),
  setToWatch: (userToWatch) => set({ userToWatch }),

  reset: () => set({ ...initialState, pending: false }),
}));
