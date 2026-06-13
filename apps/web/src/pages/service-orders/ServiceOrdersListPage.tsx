import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Filter, ClipboardList } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { listServiceOrders, listClients, listVehicles } from '@/services/api';
import { formatBRL, formatDate, formatPlaca } from '@/lib/format';
import { OS_STATUS_LABELS, OS_STATUSES, type OsStatus } from '@/lib/margin';

export function ServiceOrdersListPage() {
  const navigate = useNavigate();
  const { data: orders, isLoading } = useQuery({ queryKey: ['orders'], queryFn: listServiceOrders });
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: listClients });
  const { data: vehicles } = useQuery({ queryKey: ['vehicles'], queryFn: listVehicles });

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<OsStatus | 'all'>('all');

  const filtered = useMemo(() => {
    if (!orders) return [];
    return orders.filter((o) => {
      if (status !== 'all' && o.status !== status) return false;
      if (search) {
        const client = clients?.find((c) => c.id === o.clientId);
        const vehicle = vehicles?.find((v) => v.id === o.vehicleId);
        const target = `${o.number} ${o.description} ${client?.name ?? ''} ${vehicle?.plate ?? ''}`.toLowerCase();
        if (!target.includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [orders, clients, vehicles, search, status]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageTitle subtitle="Lista de todas as ordens de servico.">Ordens de Servico</PageTitle>
        <Button variant="accent" onClick={() => navigate('/ordens/nova')}>
          <Plus className="h-4 w-4" /> Nova OS
        </Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por numero, cliente, veiculo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={status} onValueChange={(v) => setStatus(v as OsStatus | 'all')}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos status</SelectItem>
                {OS_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {OS_STATUS_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-10 w-10" />}
          title="Nenhuma OS encontrada"
          description="Ajuste os filtros ou crie uma nova ordem de servico."
          action={
            <Button variant="accent" onClick={() => navigate('/ordens/nova')}>
              <Plus className="h-4 w-4" /> Nova OS
            </Button>
          }
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-24">#</TableHead>
                <TableHead>Cliente / Veiculo</TableHead>
                <TableHead>Descricao</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((o) => {
                const client = clients?.find((c) => c.id === o.clientId);
                const vehicle = vehicles?.find((v) => v.id === o.vehicleId);
                return (
                  <TableRow key={o.id} className="cursor-pointer" onClick={() => navigate(`/ordens/${o.id}`)}>
                    <TableCell className="font-mono text-xs">{o.number}</TableCell>
                    <TableCell>
                      <div className="font-medium">{client?.name ?? '—'}</div>
                      <div className="text-xs text-muted-foreground">
                        {vehicle ? `${vehicle.brand} ${vehicle.model} · ${formatPlaca(vehicle.plate)}` : '—'}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[300px] truncate">{o.description}</TableCell>
                    <TableCell>
                      <StatusBadge status={o.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{formatDate(o.createdAt)}</TableCell>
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
