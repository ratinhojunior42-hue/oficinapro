import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthSession, Role } from '@/types/domain';

interface AuthState {
  session: AuthSession | null;
  setSession: (s: AuthSession | null) => void;
  setProfile: (role: Role) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      session: null,
      setSession: (s) => set({ session: s }),
      setProfile: (role) => {
        const cur = get().session;
        if (!cur) return;
        set({ session: { ...cur, profile: role, user: { ...cur.user, role } } });
      },
      logout: () => set({ session: null }),
    }),
    { name: 'oficinapro-auth' },
  ),
);
