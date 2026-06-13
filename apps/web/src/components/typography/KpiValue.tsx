import * as React from 'react';
import { cn } from '@/lib/cn';

/**
 * KpiValue - APENAS para valores grandes de KPIs (regra 6.4).
 * Forca Syne. NUNCA use para outros valores.
 */
interface KpiValueProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function KpiValue({ children, size = 'lg', className, ...props }: KpiValueProps) {
  const sizeClass = {
    sm: 'text-xl',
    md: 'text-2xl',
    lg: 'text-3xl',
    xl: 'text-4xl md:text-5xl',
  }[size];
  return (
    <div className={cn('font-display font-bold tracking-tight text-foreground', sizeClass, className)} {...props}>
      {children}
    </div>
  );
}

interface KpiLabelProps extends React.HTMLAttributes<HTMLSpanElement> {}

export function KpiLabel({ children, className, ...props }: KpiLabelProps) {
  return (
    <span className={cn('util-label', className)} {...props}>
      {children}
    </span>
  );
}
