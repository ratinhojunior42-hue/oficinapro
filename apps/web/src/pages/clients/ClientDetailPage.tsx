import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Mail, Phone, MapPin, ShieldCheck, ShieldOff, Car, ClipboardList } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { getClient, listVehicles, listServiceOrders } from '@/services/api';
import { formatBRL, formatDate, formatPlaca } from '@/lib/format';
import { StatusBadge } from '@/components/ui/status-badge';
import type { OsStatus } from '@/lib/margin';

export function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: client, isLoading } = useQuery({ queryKey: ['client', id], queryFn: () => getClient(id!), enabled: !!id });
  const { data: vehicles } = useQuery({ queryKey: ['vehicles'], queryFn: listVehicles });
  const { data: orders } = useQuery({ queryKey: ['orders'], queryFn: listServiceOrders });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (!client) return <div className="text-sm">Cliente nao encontrado.</div>;

  const ownVehicles = vehicles?.filter((v) => v.currentOwnerId === client.id) ?? [];
  const ownOrders = orders?.filter((o) => o.clientId === client.id) ?? [];
  const totalGasto = ownOrders.reduce((a, b) => a + b.total, 0);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/clientes')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <PageTitle>{client.name}</PageTitle>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Informacoes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" /> {client.email}</div>
              <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /> {client.phone}</div>
              <div className="flex items-start gap-2 sm:col-span-2"><MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" /> {client.address}</div>
            </div>
            {client.notes ? (
              <div className="rounded-md border border-border bg-muted/30 p-3 text-xs">
                <div className="font-semibold uppercase tracking-wider text-muted-foreground">Observacoes</div>
                <p>{client.notes}</p>
              </div>
            ) : null}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-md border border-border p-3">
                <div className="text-xs text-muted-foreground">Total de OS</div>
                <div className="font-display text-2xl font-bold">{ownOrders.length}</div>
              </div>
              <div className="rounded-md border border-border p-3">
                <div className="text-xs text-muted-foreground">Total gasto</div>
                <div className="font-display text-2xl font-bold">{formatBRL(totalGasto)}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>LGPD</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <ConsentRow label="Marketing" granted={client.lgpd.marketing} />
            <ConsentRow label="Compartilhamento" granted={client.lgpd.dataSharing} />
            <ConsentRow label="Comunicacoes" granted={client.lgpd.communications} />
            <div className="border-t border-border pt-2 text-xs text-muted-foreground">
              Consentimento registrado em: {client.lgpd.consentedAt ? formatDate(client.lgpd.consentedAt) : 'N/A'}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="flex items-center gap-2"><Car className="h-4 w-4" /> Veiculos ({ownVehicles.length})</CardTitle>
          <Button asChild size="sm" variant="outline">
            <Link to="/veiculos">Gerenciar</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {ownVehicles.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">Nenhum veiculo.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ownVehicles.map((v) => (
                <li key={v.id} className="rounded-md border border-border p-3">
                  <div className="font-mono text-xs text-muted-foreground">{formatPlaca(v.plate)}</div>
                  <div className="font-semibold">{v.brand} {v.model}</div>
                  <div className="text-xs text-muted-foreground">{v.year} · {v.km.toLocaleString('pt-BR')} km</div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ClipboardList className="h-4 w-4" /> Historico de OS</CardTitle>
        </CardHeader>
        <CardContent>
          {ownOrders.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">Nenhuma OS registrada.</p>
          ) : (
            <ul className="space-y-2">
              {ownOrders.map((o) => (
                <li key={o.id} className="flex items-center justify-between rounded-md border border-border p-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs">#{o.number}</span>
                      <StatusBadge status={o.status as OsStatus} />
                    </div>
                    <div className="mt-1 text-sm font-medium">{o.description}</div>
                    <div className="text-xs text-muted-foreground">{formatDate(o.createdAt)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-base font-bold">{formatBRL(o.total)}</div>
                    <Button asChild size="sm" variant="ghost" className="mt-1 h-7">
                      <Link to={`/ordens/${o.id}`}>Abrir</Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ConsentRow({ label, granted }: { label: string; granted: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-border p-2">
      <span>{label}</span>
      {granted ? (
        <Badge variant="success" className="gap-1"><ShieldCheck className="h-3 w-3" /> Concedido</Badge>
      ) : (
        <Badge variant="muted" className="gap-1"><ShieldOff className="h-3 w-3" /> Nao</Badge>
      )}
    </div>
  );
}
