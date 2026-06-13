import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

function applyTheme(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const effective = mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode;
  root.classList.toggle('dark', effective === 'dark');
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'system',
      setMode: (mode) => {
        applyTheme(mode);
        set({ mode });
      },
    }),
    { name: 'oficinapro-theme' },
  ),
);

export function initTheme(): void {
  if (typeof window === 'undefined') return;
  const stored = localStorage.getItem('oficinapro-theme');
  let mode: ThemeMode = 'system';
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as { state?: { mode?: ThemeMode } };
      mode = parsed.state?.mode ?? 'system';
    } catch {
      mode = 'system';
    }
  }
  applyTheme(mode);
  // Watch system theme changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    const cur = useThemeStore.getState().mode;
    if (cur === 'system') applyTheme('system');
  });
}
