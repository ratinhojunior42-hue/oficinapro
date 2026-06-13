import { Search, Moon, Sun, Monitor } from 'lucide-react';
import { useThemeStore } from '@/stores/theme';
import { useCommandStore } from '@/stores/command';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

export function Topbar() {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const setCommandOpen = useCommandStore((s) => s.setOpen);

  const cycleMode = () => {
    if (mode === 'system') setMode('light');
    else if (mode === 'light') setMode('dark');
    else setMode('system');
  };

  return (
    <header className="flex h-16 items-center gap-3 border-b border-border bg-card px-4 md:px-6">
      <button
        onClick={() => setCommandOpen(true)}
        className={cn(
          'flex h-9 flex-1 items-center gap-2 rounded-md border border-input bg-background px-3 text-left text-sm text-muted-foreground',
          'hover:bg-muted/40 transition-colors',
        )}
      >
        <Search className="h-4 w-4" />
        <span className="flex-1">Buscar ou navegar...</span>
        <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono md:inline-block">
          Ctrl K
        </kbd>
      </button>
      <Button size="icon" variant="ghost" onClick={cycleMode} title={`Tema: ${mode}`}>
        {mode === 'light' ? <Sun className="h-4 w-4" /> : mode === 'dark' ? <Moon className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
      </Button>
    </header>
  );
}
