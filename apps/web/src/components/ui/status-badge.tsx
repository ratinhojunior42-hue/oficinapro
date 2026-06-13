import * as React from 'react';
import { cn } from '@/lib/cn';
import type { OsStatus } from '@/lib/margin';
import { OS_STATUS_COLORS, OS_STATUS_LABELS } from '@/lib/margin';

interface StatusBadgeProps {
  status: OsStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps): React.ReactElement {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider',
        className,
      )}
      style={{
        backgroundColor: `hsl(${OS_STATUS_COLORS[status].split(' ').slice(1).join(' ')} / 0.15)`,
        color: `hsl(${OS_STATUS_COLORS[status].split(' ').slice(1).join(' ')})`,
        border: `1px solid hsl(${OS_STATUS_COLORS[status].split(' ').slice(1).join(' ')} / 0.4)`,
      }}
    >
      <span
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: OS_STATUS_COLORS[status] }}
      />
      {OS_STATUS_LABELS[status]}
    </span>
  );
}
