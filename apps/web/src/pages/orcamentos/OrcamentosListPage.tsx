import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, FileText, Send, CheckCircle2, XCircle, Clock, Edit3 } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { listOrcamentos, listClients, listVehicles } from '@/services/api';
import { formatBRL, formatDate, formatPlaca } from '@/lib/format';
import type { Orcamento } from '@/types/domain';

const STATUS_BADGE: Record<Orcamento['status'], { variant: 'default' | 'muted' | 'success' | 'warning' | 'destructive' | 'info'; icon: React.ReactNode; label: string }> = {
  rascunho: { variant: 'muted', icon: <Edit3 className="h-3 w-3" />, label: 'Rascunho' },
  enviado: { variant: 'info', icon: <Send className="h-3 w-3" />, label: 'Enviado' },
  aprovado: { variant: 'success', icon: <CheckCircle2 className="h-3 w-3" />, label: 'Aprovado' },
  rejeitado: { variant: 'destructive', icon: <XCircle className="h-3 w-3" />, label: 'Rejeitado' },
  expirado: { variant: 'warning', icon: <Clock className="h-3 w-3" />, label: 'Expirado' },
};

export function OrcamentosListPage() {
  const navigate = useNavigate();
  const { data: orcamentos, isLoading } = useQuery({ queryKey: ['orcamentos'], queryFn: listOrcamentos });
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: listClients });
  const { data: vehicles } = useQuery({ queryKey: ['vehicles'], queryFn: listVehicles });
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!orcamentos) return [];
    if (!search) return orcamentos;
    const q = search.toLowerCase();
    return orcamentos.filter((o) => `${o.number} ${clients?.find((c) => c.id === o.clientId)?.name ?? ''}`.toLowerCase().includes(q));
  }, [orcamentos, clients, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageTitle subtitle="Orcamentos com versionamento automatico e aprovacao legal.">Orcamentos</PageTitle>
        <Button variant="accent" onClick={() => navigate('/orcamentos/novo')}><Plus className="h-4 w-4" /> Novo orcamento</Button>
      </div>

      <Card className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar por numero ou cliente..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={<FileText className="h-10 w-10" />} title="Nenhum orcamento" description="Crie um novo orcamento para comecar." />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Numero</TableHead>
                <TableHead>Cliente / Veiculo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Versao</TableHead>
                <TableHead>Validade</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((o) => {
                const c = clients?.find((x) => x.id === o.clientId);
                const v = vehicles?.find((x) => x.id === o.vehicleId);
                const sb = STATUS_BADGE[o.status];
                return (
                  <TableRow key={o.id} className="cursor-pointer" onClick={() => navigate(`/orcamentos/${o.id}`)}>
                    <TableCell className="font-mono text-xs">{o.number}</TableCell>
                    <TableCell>
                      <div className="font-medium">{c?.name ?? '—'}</div>
                      <div className="text-xs text-muted-foreground">{v ? `${v.brand} ${v.model} · ${formatPlaca(v.plate)}` : '—'}</div>
                    </TableCell>
                    <TableCell><Badge variant={sb.variant} className="gap-1">{sb.icon} {sb.label}</Badge></TableCell>
                    <TableCell className="text-xs">v{o.versions.length}</TableCell>
                    <TableCell className="text-xs">{formatDate(o.validity)}</TableCell>
                    <TableCell className="text-right font-medium">{formatBRL(o.total)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
