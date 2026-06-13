import { useParams } from 'react-router-dom';
import { PageTitle } from '@/components/typography/PageTitle';

export function PlaceholderPage({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="space-y-4">
      <PageTitle subtitle={subtitle}>{title}</PageTitle>
      <div className="rounded-lg border border-dashed border-border bg-card/50 p-10 text-center text-sm text-muted-foreground">
        Em construcao - modulo: {title}
      </div>
    </div>
  );
}

export function PlaceholderWithId({ title }: { title: string }) {
  const { id } = useParams();
  return (
    <div className="space-y-4">
      <PageTitle>{title} - #{id}</PageTitle>
      <div className="rounded-lg border border-dashed border-border bg-card/50 p-10 text-center text-sm text-muted-foreground">
        Detalhe em construcao. ID: {id}
      </div>
    </div>
  );
}
