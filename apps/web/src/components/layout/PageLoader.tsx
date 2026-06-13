import { Skeleton } from '@/components/ui/skeleton';

/**
 * Fallback visual para rotas carregadas via React.lazy().
 * Skeletons genéricos no formato "page card" para feedback imediato.
 */
export function PageLoader() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}
