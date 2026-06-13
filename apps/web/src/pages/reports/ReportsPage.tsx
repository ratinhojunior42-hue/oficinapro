import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend, LineChart, Line } from 'recharts';
import { Users, Wrench, Package, DollarSign } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { listServiceOrders, listClients, listStock, listFinance } from '@/services/api';
import { formatBRL, formatPercent } from '@/lib/format';
import { OS_STATUS_LABELS, OS_STATUSES } from '@/lib/margin';
import { useMemo } from 'react';

const COLORS = ['#F2811D', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4'];

export function ReportsPage() {
  const { data: orders, isLoading } = useQuery({ queryKey: ['orders'], queryFn: listServiceOrders });
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: listClients });
  const { data: stock } = useQuery({ queryKey: ['stock'], queryFn: listStock });
  const { data: finance } = useQuery({ queryKey: ['finance'], queryFn: listFinance });

  // OS por status
  const ordersByStatus = useMemo(() => {
    return OS_STATUSES.map((s) => ({
      name: OS_STATUS_LABELS[s],
      value: orders?.filter((o) => o.status === s).length ?? 0,
    })).filter((d) => d.value > 0);
  }, [orders]);

  // Top clientes
  const topClients = useMemo(() => {
    if (!orders || !clients) return [];
    const totals = new Map<string, number>();
    for (const o of orders) {
      totals.set(o.clientId, (totals.get(o.clientId) ?? 0) + o.total);
    }
    return Array.from(totals.entries())
      .map(([id, total]) => ({ name: clients.find((c) => c.id === id)?.name ?? '—', total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [orders, clients]);

  // Faturamento mensal (ultimos 6 meses)
  const monthlyRevenue = useMemo(() => {
    if (!finance) return [];
    const months: Record<string, number> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i);
      const key = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
      months[key] = 0;
    }
    for (const f of finance) {
      if (f.type !== 'entrada') continue;
      const d = new Date(f.date);
      const now = new Date();
      const diff = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
      if (diff >= 0 && diff <= 5) {
        const key = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
        if (months[key] !== undefined && months[key] !== null) months[key] += f.amount;
      }
    }
    return Object.entries(months).map(([mes, total]) => ({ mes, total }));
  }, [finance]);

  // Margens por categoria
  const marginsByCategory = useMemo(() => {
    if (!stock) return [];
    const byCat: Record<string, { revenue: number; cost: number }> = {};
    for (const s of stock) {
      const cat = byCat[s.category] ?? { revenue: 0, cost: 0 };
      cat.revenue += s.salePrice * s.quantity;
      cat.cost += s.costPrice * s.quantity;
      byCat[s.category] = cat;
    }
    return Object.entries(byCat).map(([cat, { revenue, cost }]) => ({
      categoria: cat,
      margem: revenue > 0 ? (revenue - cost) / revenue : 0,
    }));
  }, [stock]);

  if (isLoading) {
    return <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40" />)}</div>;
  }

  return (
    <div className="space-y-4">
      <PageTitle subtitle="Visao consolidada da operacao e financas.">Relatorios</PageTitle>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMini label="Total de OS" value={String(orders?.length ?? 0)} icon={<Wrench className="h-4 w-4" />} />
        <KpiMini label="Clientes ativos" value={String(clients?.length ?? 0)} icon={<Users className="h-4 w-4" />} />
        <KpiMini label="Itens em estoque" value={String(stock?.length ?? 0)} icon={<Package className="h-4 w-4" />} />
        <KpiMini label="Lancamentos financeiros" value={String(finance?.length ?? 0)} icon={<DollarSign className="h-4 w-4" />} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Faturamento mensal (6m)</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="mes" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 12 }} formatter={(v: number) => formatBRL(v)} />
                  <Line type="monotone" dataKey="total" stroke="#F2811D" strokeWidth={2} dot={{ fill: '#F2811D' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>OS por status</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={ordersByStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {ordersByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Top 5 clientes (faturamento)</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topClients} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis dataKey="name" type="category" stroke="hsl(var(--muted-foreground))" fontSize={11} width={120} />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 12 }} formatter={(v: number) => formatBRL(v)} />
                  <Bar dataKey="total" fill="#F2811D" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Margem por categoria de peca</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={marginsByCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="categoria" stroke="hsl(var(--muted-foreground))" fontSize={10} angle={-15} textAnchor="end" height={60} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 12 }} formatter={(v: number) => formatPercent(v)} />
                  <Bar dataKey="margem" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function KpiMini({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-muted-foreground">{icon}<span className="util-label">{label}</span></div>
      <div className="mt-1 font-display text-2xl font-bold">{value}</div>
    </Card>
  );
}
