import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ClipboardList, Wrench, Package, Wallet, Calendar, TrendingUp, TrendingDown,
  AlertTriangle, ArrowRight,
} from 'lucide-react';
import { PageTitle, SectionTitle } from '@/components/typography/PageTitle';
import { KpiValue, KpiLabel } from '@/components/typography/KpiValue';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { getDashboardKpis, listServiceOrders, listStock, listAgenda, listClients, listVehicles } from '@/services/api';
import { formatBRL, formatPlaca } from '@/lib/format';
import type { OsStatus } from '@/lib/margin';
import { useAuthStore } from '@/stores/auth';

export function DashboardPage() {
  const isAdmin = useAuthStore((s) => s.session?.profile === 'admin');

  const { data: kpis, isLoading: loadingKpis } = useQuery({
    queryKey: ['dashboard-kpis'],
    queryFn: getDashboardKpis,
  });

  const { data: orders } = useQuery({ queryKey: ['orders'], queryFn: listServiceOrders });
  const { data: stock } = useQuery({ queryKey: ['stock'], queryFn: listStock });
  const { data: agenda } = useQuery({ queryKey: ['agenda'], queryFn: listAgenda });
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: listClients });
  const { data: vehicles } = useQuery({ queryKey: ['vehicles'], queryFn: listVehicles });

  const ordensAndamento = orders?.filter((o) => ['aprovada', 'andamento', 'pecas', 'retirada'].includes(o.status)) ?? [];
  const stockBaixo = stock?.filter((s) => s.quantity < s.minQuantity) ?? [];
  const today = new Date().toDateString();
  const agendaHoje = agenda?.filter((a) => new Date(a.start).toDateString() === today) ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageTitle subtitle={isAdmin ? 'Visoes de gestao e indicadores financeiros.' : 'Sua operacao de hoje.'}>
        Dashboard
      </PageTitle>

      {/* KPIs - restritos a Admin (regra 6.5.10) */}
      {isAdmin ? (
        <section className="space-y-2">
          <SectionTitle as="h2">Indicadores financeiros</SectionTitle>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {loadingKpis ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)
            ) : (
              <>
                <KpiCard
                  icon={<Wallet className="h-4 w-4" />}
                  label="Faturamento hoje"
                  value={formatBRL(kpis?.faturamentoDia ?? 0)}
                  trend={kpis?.variacaoFaturamento ?? 0}
                />
                <KpiCard
                  icon={<TrendingUp className="h-4 w-4" />}
                  label="Faturamento do mes"
                  value={formatBRL(kpis?.faturamentoMes ?? 0)}
                />
                <KpiCard
                  icon={<TrendingUp className="h-4 w-4" />}
                  label="Ticket medio"
                  value={formatBRL(kpis?.ticketMedio ?? 0)}
                />
                <KpiCard
                  icon={<TrendingUp className="h-4 w-4" />}
                  label="Margem media"
                  value={`${((kpis?.margemMedia ?? 0) * 100).toFixed(1)}%`}
                />
              </>
            )}
          </div>
        </section>
      ) : null}

      <section className="space-y-2">
        <SectionTitle as="h2">Operacao do dia</SectionTitle>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiSimple label="OS em andamento" value={String(ordensAndamento.length)} icon={<Wrench className="h-4 w-4" />} />
          <KpiSimple label="Aguardando pecas" value={String(kpis?.osAguardandoPecas ?? 0)} icon={<Package className="h-4 w-4" />} />
          <KpiSimple label="Concluidas hoje" value={String(kpis?.osConcluidasHoje ?? 0)} icon={<ClipboardList className="h-4 w-4" />} />
          <KpiSimple label="Agendamentos hoje" value={String(agendaHoje.length)} icon={<Calendar className="h-4 w-4" />} />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle>OS em andamento</CardTitle>
            <Button asChild size="sm" variant="ghost">
              <Link to="/ordens">Ver todas <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link>
            </Button>
          </CardHeader>
          <CardContent>
            {ordensAndamento.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma OS em andamento no momento.</p>
            ) : (
              <ul className="space-y-2">
                {ordensAndamento.slice(0, 6).map((o) => {
                  const client = clients?.find((c) => c.id === o.clientId);
                  const vehicle = vehicles?.find((v) => v.id === o.vehicleId);
                  return (
                    <li key={o.id} className="flex items-center justify-between rounded-md border border-border bg-background/50 p-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-muted-foreground">#{o.number}</span>
                          <StatusBadge status={o.status as OsStatus} />
                        </div>
                        <div className="mt-1 truncate text-sm font-semibold">{o.description}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          {client?.name ?? '—'} · {vehicle ? `${vehicle.brand} ${vehicle.model} (${formatPlaca(vehicle.plate)})` : '—'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-display text-base font-bold">{formatBRL(o.total)}</div>
                        <Button asChild size="sm" variant="ghost" className="mt-1 h-7">
                          <Link to={`/ordens/${o.id}`}>Abrir</Link>
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Alertas de estoque
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stockBaixo.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Estoque saudavel.</p>
            ) : (
              <ul className="space-y-2">
                {stockBaixo.slice(0, 6).map((s) => (
                  <li key={s.id} className="rounded-md border border-amber-500/40 bg-amber-500/5 p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="truncate text-sm font-medium">{s.name}</span>
                      <Badge variant="warning" className="ml-2 shrink-0">
                        {s.quantity}/{s.minQuantity}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Sugestao: comprar ate {(s.minQuantity * 2) - s.quantity} un. (regra 6.6.1 - aviso informativo)
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle>Agenda de hoje</CardTitle>
          <Button asChild size="sm" variant="ghost">
            <Link to="/agenda">Ver agenda <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link>
          </Button>
        </CardHeader>
        <CardContent>
          {agendaHoje.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Sem agendamentos para hoje.</p>
          ) : (
            <ul className="space-y-2">
              {agendaHoje.map((ev) => {
                const client = clients?.find((c) => c.id === ev.clientId);
                const vehicle = vehicles?.find((v) => v.id === ev.vehicleId);
                return (
                  <li key={ev.id} className="flex items-center justify-between rounded-md border border-border p-3">
                    <div className="flex items-center gap-3">
                      <div className="font-mono text-xs text-muted-foreground">
                        {new Date(ev.start).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div>
                        <div className="text-sm font-semibold">{ev.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {client?.name} · {vehicle ? `${vehicle.brand} ${vehicle.model}` : '—'} · {ev.mechanicName}
                        </div>
                      </div>
                    </div>
                    <Badge variant={ev.status === 'confirmado' ? 'success' : ev.status === 'em_andamento' ? 'info' : 'muted'}>
                      {ev.status.replace('_', ' ')}
                    </Badge>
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

function KpiCard({ icon, label, value, trend }: { icon: React.ReactNode; label: string; value: string; trend?: number }) {
  return (
    <Card>
      <CardContent className="space-y-2 p-5">
        <div className="flex items-center gap-2 text-muted-foreground">
          {icon}
          <KpiLabel>{label}</KpiLabel>
        </div>
        <KpiValue>{value}</KpiValue>
        {typeof trend === 'number' && trend !== 0 ? (
          <div className={`flex items-center gap-1 text-xs ${trend > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {trend > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {trend > 0 ? '+' : ''}
            {(trend * 100).toFixed(1)}% vs ontem
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function KpiSimple({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="rounded-md bg-muted p-2 text-amber-600">{icon}</div>
        <div>
          <KpiLabel>{label}</KpiLabel>
          <KpiValue size="md">{value}</KpiValue>
        </div>
      </CardContent>
    </Card>
  );
}
