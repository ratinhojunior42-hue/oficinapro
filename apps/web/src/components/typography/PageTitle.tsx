import * as React from 'react';
import { cn } from '@/lib/cn';

/**
 * PageTitle - APENAS para titulos de pagina (regra 6.4).
 * Forca Syne. NUNCA use fora de titulos de pagina.
 */
interface PageTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  subtitle?: string;
  as?: 'h1' | 'h2';
}

export function PageTitle({ children, subtitle, as: As = 'h1', className, ...props }: PageTitleProps) {
  return (
    <div className="flex flex-col gap-0.5">
      <As className={cn('font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl', className)} {...props}>
        {children}
      </As>
      {subtitle ? <p className="font-sans text-sm text-muted-foreground">{subtitle}</p> : null}
    </div>
  );
}

interface SectionTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  as?: 'h2' | 'h3';
}

/**
 * SectionTitle - para secoes dentro de paginas.
 * Usa Syne tambem, mas menor - ainda restrito a titulos.
 */
export function SectionTitle({ children, as: As = 'h2', className, ...props }: SectionTitleProps) {
  return (
    <As className={cn('font-display text-lg font-semibold tracking-tight text-foreground', className)} {...props}>
      {children}
    </As>
  );
}
