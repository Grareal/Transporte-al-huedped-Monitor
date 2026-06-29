import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  userId: number | null;
  username: string | null;
  fullName: string | null;
  role: string | null;
  driverId: number | null;
  setAuth: (payload: {
    accessToken: string;
    refreshToken: string;
    userId: number;
    username: string;
    fullName: string;
    role: string;
    driverId: number | null;
  }) => void;
  updateToken: (accessToken: string) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      userId: null,
      username: null,
      fullName: null,
      role: null,
      driverId: null,
      setAuth: (payload) => set(payload),
      updateToken: (accessToken) => set({ accessToken }),
      logout: () =>
        set({
          accessToken: null,
          refreshToken: null,
          userId: null,
          username: null,
          fullName: null,
          role: null,
          driverId: null,
        }),
      isAuthenticated: () => !!get().accessToken,
    }),
    { name: 'std-auth' }
  )
);
