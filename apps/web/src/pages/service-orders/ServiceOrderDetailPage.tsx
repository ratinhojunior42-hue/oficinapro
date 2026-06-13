import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, AlertTriangle, Package, ClipboardList, MessageSquare } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StatusBadge } from '@/components/ui/status-badge';
import { Skeleton } from '@/components/ui/skeleton';
import { getServiceOrder, listClients, listVehicles, transitionOsStatus, checkStockAvailability } from '@/services/api';
import { formatBRL, formatDateTime, formatPlaca } from '@/lib/format';
import { useAuthStore } from '@/stores/auth';
import { OS_STATUS_LABELS, type OsStatus, nextPossibleStatuses } from '@/lib/margin';
import type { StockWarning } from '@/services/api';

export function ServiceOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const session = useAuthStore((s) => s.session);

  const { data: order, isLoading } = useQuery({ queryKey: ['order', id], queryFn: () => getServiceOrder(id!), enabled: !!id });
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: listClients });
  const { data: vehicles } = useQuery({ queryKey: ['vehicles'], queryFn: listVehicles });

  const [transitionTarget, setTransitionTarget] = useState<OsStatus | null>(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [ip, setIp] = useState('');
  const [code, setCode] = useState('');

  const transition = useMutation({
    mutationFn: (to: OsStatus) => transitionOsStatus({
      osId: id!,
      to,
      userId: session!.user.id,
      userName: session!.user.name,
      ...(to === 'aprovada' && ip && code ? { approval: { ip, code } } : {}),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setTransitionTarget(null);
      setShowCompleteModal(false);
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="space-y-4">
        <PageTitle>OS nao encontrada</PageTitle>
        <Button onClick={() => navigate('/ordens')} variant="outline">Voltar para lista</Button>
      </div>
    );
  }

  const client = clients?.find((c) => c.id === order.clientId);
  const vehicle = vehicles?.find((v) => v.id === order.vehicleId);
  const nextStatuses = nextPossibleStatuses(order.status);
  const stockWarnings: StockWarning[] = checkStockAvailability(order.items);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/ordens')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <PageTitle>OS #{order.number}</PageTitle>
              <StatusBadge status={order.status} />
            </div>
            <p className="text-sm text-muted-foreground">{order.description}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {nextStatuses.map((s) => {
            if (s === 'concluida') {
              return (
                <Button
                  key={s}
                  variant="accent"
                  onClick={() => setShowCompleteModal(true)}
                >
                  <CheckCircle2 className="h-4 w-4" /> Concluir OS
                </Button>
              );
            }
            if (s === 'aprovada' && order.status === 'orcamento') {
              return (
                <Dialog key={s} open={transitionTarget === s} onOpenChange={(o) => { if (!o) setTransitionTarget(null); }}>
                  <DialogTrigger asChild>
                    <Button variant="accent" onClick={() => setTransitionTarget(s)}>
                      Aprovar e iniciar
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Aprovar orcamento</DialogTitle>
                      <DialogDescription>
                        Registre o IP e o codigo enviado ao cliente (regra 6.6.4 - IP + timestamp + codigo).
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <Label>IP do cliente</Label>
                        <Input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="189.55.10.20" />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Codigo de aprovacao (6 digitos)</Label>
                        <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" maxLength={6} />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setTransitionTarget(null)}>Cancelar</Button>
                      <Button variant="accent" onClick={() => transition.mutate(s)} disabled={!ip || code.length !== 6 || transition.isPending}>
                        Confirmar aprovacao
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              );
            }
            return (
              <Button
                key={s}
                variant="outline"
                onClick={() => transition.mutate(s)}
                disabled={transition.isPending}
              >
                Mover para {OS_STATUS_LABELS[s]}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Itens da OS</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/30 text-xs uppercase">
                <tr>
                  <th className="px-3 py-2 text-left">Tipo</th>
                  <th className="px-3 py-2 text-left">Descricao</th>
                  <th className="px-3 py-2 text-right">Qtd</th>
                  <th className="px-3 py-2 text-right">Vlr Unit.</th>
                  <th className="px-3 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((it) => (
                  <tr key={it.id} className="border-b">
                    <td className="px-3 py-2">
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${it.type === 'servico' ? 'bg-sky-100 text-sky-700' : 'bg-amber-100 text-amber-700'}`}>
                        {it.type}
                      </span>
                    </td>
                    <td className="px-3 py-2">{it.description}</td>
                    <td className="px-3 py-2 text-right">{it.quantity}</td>
                    <td className="px-3 py-2 text-right">{formatBRL(it.unitPrice)}</td>
                    <td className="px-3 py-2 text-right font-medium">{formatBRL(it.total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border bg-muted/30">
                  <td colSpan={4} className="px-3 py-3 text-right font-semibold">Total</td>
                  <td className="px-3 py-3 text-right font-display text-lg font-bold">{formatBRL(order.total)}</td>
                </tr>
              </tfoot>
            </table>

            {stockWarnings.length > 0 ? (
              <div className="mt-4 rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
                <div className="mb-1 flex items-center gap-2 font-semibold text-amber-700">
                  <AlertTriangle className="h-4 w-4" /> Aviso informativo de estoque
                </div>
                <ul className="space-y-1 text-xs text-muted-foreground">
                  {stockWarnings.map((w) => (
                    <li key={w.stockItemId}>· {w.name}: {w.requested} solicitado, {w.available} disponivel</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Cliente</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              {client ? (
                <>
                  <div className="font-semibold">{client.name}</div>
                  <div className="text-xs text-muted-foreground">{client.phone}</div>
                  <Button asChild size="sm" variant="outline" className="mt-2 w-full">
                    <Link to={`/clientes/${client.id}`}>Ver cliente</Link>
                  </Button>
                </>
              ) : '—'}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Veiculo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              {vehicle ? (
                <>
                  <div className="font-mono text-xs">{formatPlaca(vehicle.plate)}</div>
                  <div className="font-semibold">{vehicle.brand} {vehicle.model}</div>
                  <div className="text-xs text-muted-foreground">{vehicle.year} · {vehicle.km.toLocaleString('pt-BR')} km</div>
                  <Button asChild size="sm" variant="outline" className="mt-2 w-full">
                    <Link to={`/veiculos/${vehicle.id}`}>Ver veiculo</Link>
                  </Button>
                </>
              ) : '—'}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Descricao tecnica</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div>
                <div className="font-semibold uppercase tracking-wider text-muted-foreground">Queixa</div>
                <p>{order.complaint || '—'}</p>
              </div>
              <div>
                <div className="font-semibold uppercase tracking-wider text-muted-foreground">Diagnostico</div>
                <p>{order.diagnosis || '—'}</p>
              </div>
              {order.notes ? (
                <div>
                  <div className="font-semibold uppercase tracking-wider text-muted-foreground">Observacoes</div>
                  <p>{order.notes}</p>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4" /> Linha do tempo (auditoria)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3">
            {[...order.timeline].reverse().map((t) => (
              <li key={t.id} className="flex gap-3 border-l-2 border-amber-500 pl-3">
                <div className="flex-1">
                  <div className="text-sm font-semibold">{t.action}</div>
                  {t.details ? <div className="text-xs text-muted-foreground">{t.details}</div> : null}
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    {t.userName} · {formatDateTime(t.ts)}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {order.approvalIp ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <MessageSquare className="h-4 w-4" /> Aprovacao legal
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <div className="font-semibold uppercase text-muted-foreground">IP</div>
              <div className="font-mono">{order.approvalIp}</div>
            </div>
            <div>
              <div className="font-semibold uppercase text-muted-foreground">Codigo</div>
              <div className="font-mono">{order.approvalCode}</div>
            </div>
            <div>
              <div className="font-semibold uppercase text-muted-foreground">Aprovado em</div>
              <div>{formatDateTime(order.approvalAt)}</div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Modal de conclusao com resumo de reducao de estoque */}
      <Dialog open={showCompleteModal} onOpenChange={setShowCompleteModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Concluir OS #{order.number}</DialogTitle>
            <DialogDescription>
              Ao concluir, o estoque das pecas sera reduzido atomicamente (regra 6.6.3).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {stockWarnings.length > 0 ? (
              <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-xs">
                <div className="mb-1 flex items-center gap-2 font-semibold text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> Aviso (nao bloqueante)
                </div>
                <p>Apos a conclusao, alguns itens ficarao com estoque abaixo do minimo. Serao geradas sugestoes automaticas de reposicao.</p>
                <ul className="mt-2 space-y-1">
                  {stockWarnings.map((w) => (
                    <li key={w.stockItemId}>· {w.name}: {w.available}/{w.requested} {w.unit}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="rounded-md border border-emerald-500/40 bg-emerald-500/5 p-3 text-xs text-emerald-700">
                Estoque suficiente para todos os itens desta OS.
              </div>
            )}
            <div className="rounded-md border border-border bg-muted/30 p-3 text-xs">
              <div className="mb-1 flex items-center gap-2 font-semibold">
                <Package className="h-3.5 w-3.5" /> Pecas a serem reduzidas
              </div>
              <ul className="space-y-1">
                {order.items.filter((i) => i.type === 'peca').map((i) => (
                  <li key={i.id} className="flex justify-between">
                    <span>{i.description}</span>
                    <span className="font-mono">- {i.quantity}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompleteModal(false)}>Cancelar</Button>
            <Button variant="accent" onClick={() => transition.mutate('concluida')} disabled={transition.isPending}>
              {transition.isPending ? 'Concluindo...' : 'Confirmar conclusao'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
