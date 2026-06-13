import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Car, History, ClipboardList } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { getVehicle, listClients, listServiceOrders } from '@/services/api';
import { formatDate, formatPlaca } from '@/lib/format';

export function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: vehicle, isLoading } = useQuery({ queryKey: ['vehicle', id], queryFn: () => getVehicle(id!), enabled: !!id });
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: listClients });
  const { data: orders } = useQuery({ queryKey: ['orders'], queryFn: listServiceOrders });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (!vehicle) return <div className="text-sm">Veiculo nao encontrado.</div>;

  const currentOwner = clients?.find((c) => c.id === vehicle.currentOwnerId);
  const vehOsIds = vehicle.serviceHistory.map((h) => h.osId);
  const linkedOrders = orders?.filter((o) => vehOsIds.includes(o.id)) ?? [];

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/veiculos')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <PageTitle>{vehicle.brand} {vehicle.model}</PageTitle>
        <span className="rounded-md bg-muted px-2 py-1 font-mono text-xs">{formatPlaca(vehicle.plate)}</span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Car className="h-4 w-4" /> Dados</CardTitle></CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Ano</span><span>{vehicle.year}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Cor</span><span>{vehicle.color}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">KM</span><span className="font-mono">{vehicle.km.toLocaleString('pt-BR')}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Proprietario atual</span><span className="font-medium">{currentOwner?.name ?? '—'}</span></div>
            {currentOwner ? (
              <Button asChild size="sm" variant="outline" className="mt-2 w-full">
                <Link to={`/clientes/${currentOwner.id}`}>Ver cliente</Link>
              </Button>
            ) : null}
            {vehicle.notes ? <p className="mt-2 text-xs text-muted-foreground">{vehicle.notes}</p> : null}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2"><History className="h-4 w-4" /> Historico de proprietarios</CardTitle></CardHeader>
          <CardContent>
            <ol className="space-y-3">
              {vehicle.ownershipHistory.map((h, i) => (
                <li key={i} className="flex items-center justify-between border-l-2 border-amber-500 pl-3">
                  <div>
                    <div className="font-medium">{h.ownerName}</div>
                    <div className="text-xs text-muted-foreground">
                      De {formatDate(h.fromDate)} {h.toDate ? `ate ${formatDate(h.toDate)}` : 'ate hoje'}
                    </div>
                  </div>
                  {h.toDate === null ? <Badge variant="success">Atual</Badge> : <Badge variant="muted">Anterior</Badge>}
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-muted-foreground">
              Regra 6.8: o historico de servicos e preservado entre proprietarios.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><ClipboardList className="h-4 w-4" /> Historico de servicos</CardTitle></CardHeader>
        <CardContent>
          {vehicle.serviceHistory.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">Nenhum servico registrado.</p>
          ) : (
            <ul className="space-y-2">
              {vehicle.serviceHistory.map((s, i) => {
                const linked = linkedOrders.find((o) => o.id === s.osId);
                return (
                  <li key={i} className="flex items-center justify-between rounded-md border border-border p-3">
                    <div>
                      <div className="text-sm font-medium">{s.description}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatDate(s.date)} · {s.km.toLocaleString('pt-BR')} km
                      </div>
                    </div>
                    {linked ? (
                      <Button asChild size="sm" variant="ghost">
                        <Link to={`/ordens/${linked.id}`}>OS #{linked.number}</Link>
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
