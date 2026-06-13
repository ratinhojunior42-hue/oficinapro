import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, TrendingUp, TrendingDown, Wallet, Trash2 } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { listFinance, createFinanceEntry, deleteFinanceEntry } from '@/services/api';
import { formatBRL, formatDate } from '@/lib/format';
import type { OrcamentoPaymentMethod } from '@/types/domain';

const CATEGORIES = ['Servico', 'Insumos', 'Aluguel', 'Energia', 'Folha', 'Impostos', 'Outros'];
const METHODS: { value: OrcamentoPaymentMethod; label: string }[] = [
  { value: 'dinheiro', label: 'Dinheiro' },
  { value: 'pix', label: 'PIX' },
  { value: 'cartao', label: 'Cartao' },
  { value: 'boleto', label: 'Boleto' },
];

export function FinancePage() {
  const queryClient = useQueryClient();
  const { data: entries, isLoading } = useQuery({ queryKey: ['finance'], queryFn: listFinance });
  const [tab, setTab] = useState<'all' | 'entrada' | 'saida'>('all');
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    if (!entries) return [];
    if (tab === 'all') return entries;
    return entries.filter((e) => e.type === tab);
  }, [entries, tab]);

  const totalEntradas = entries?.filter((e) => e.type === 'entrada').reduce((a, b) => a + b.amount, 0) ?? 0;
  const totalSaidas = entries?.filter((e) => e.type === 'saida').reduce((a, b) => a + b.amount, 0) ?? 0;
  const saldo = totalEntradas - totalSaidas;

  // Fluxo de caixa diario (ultimos 14 dias)
  const cashflow = useMemo(() => {
    if (!entries) return [];
    const days: Record<string, { date: string; entradas: number; saidas: number; saldo: number }> = {};
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0]!;
      days[key] = { date: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), entradas: 0, saidas: 0, saldo: 0 };
    }
    for (const e of entries) {
      const key = e.date.split('T')[0]!;
      if (days[key]) {
        if (e.type === 'entrada') days[key]!.entradas += e.amount;
        else days[key]!.saidas += e.amount;
      }
    }
    let acc = 0;
    for (const k of Object.keys(days)) {
      acc += days[k]!.entradas - days[k]!.saidas;
      days[k]!.saldo = acc;
    }
    return Object.values(days);
  }, [entries]);

  const del = useMutation({
    mutationFn: (id: string) => deleteFinanceEntry(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['finance'] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageTitle subtitle="Entradas, saidas e fluxo de caixa.">Financeiro</PageTitle>
        <Dialog open={creating} onOpenChange={setCreating}>
          <DialogTrigger asChild>
            <Button variant="accent"><Plus className="h-4 w-4" /> Novo lancamento</Button>
          </DialogTrigger>
          <FinanceFormDialog onClose={() => setCreating(false)} />
        </Dialog>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="util-label">Entradas</div>
              <div className="font-display text-2xl font-bold text-emerald-600">{formatBRL(totalEntradas)}</div>
            </div>
            <TrendingUp className="h-6 w-6 text-emerald-500" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="util-label">Saidas</div>
              <div className="font-display text-2xl font-bold text-rose-600">{formatBRL(totalSaidas)}</div>
            </div>
            <TrendingDown className="h-6 w-6 text-rose-500" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="util-label">Saldo</div>
              <div className={`font-display text-2xl font-bold ${saldo >= 0 ? 'text-foreground' : 'text-rose-600'}`}>{formatBRL(saldo)}</div>
            </div>
            <Wallet className="h-6 w-6 text-amber-500" />
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Fluxo de caixa - ultimos 14 dias</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cashflow}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 12 }}
                  formatter={(value: number) => formatBRL(value)}
                />
                <Bar dataKey="entradas" name="Entradas" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="saidas" name="Saidas" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <Tabs value={tab} onValueChange={(v) => setTab(v as 'all' | 'entrada' | 'saida')}>
            <TabsList>
              <TabsTrigger value="all">Todos</TabsTrigger>
              <TabsTrigger value="entrada">Entradas</TabsTrigger>
              <TabsTrigger value="saida">Saidas</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Descricao</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Pagamento</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="text-xs">{formatDate(e.date)}</TableCell>
                    <TableCell>{e.description}</TableCell>
                    <TableCell><Badge variant="muted">{e.category}</Badge></TableCell>
                    <TableCell className="text-xs capitalize">{e.paymentMethod}</TableCell>
                    <TableCell>
                      <Badge variant={e.type === 'entrada' ? 'success' : 'destructive'}>{e.type}</Badge>
                    </TableCell>
                    <TableCell className={`text-right font-mono font-medium ${e.type === 'entrada' ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {e.type === 'entrada' ? '+' : '−'} {formatBRL(e.amount)}
                    </TableCell>
                    <TableCell>
                      <Button size="icon" variant="ghost" onClick={() => { if (confirm('Excluir?')) del.mutate(e.id); }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FinanceFormDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [type, setType] = useState<'entrada' | 'saida'>('entrada');
  const [category, setCategory] = useState('Servico');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('0');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]!);
  const [paymentMethod, setPaymentMethod] = useState<OrcamentoPaymentMethod>('pix');

  const save = useMutation({
    mutationFn: () => createFinanceEntry({
      type, category, description, amount: Number(amount) || 0, date: new Date(date).toISOString(), paymentMethod,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance'] });
      onClose();
    },
  });

  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Novo lancamento</DialogTitle></DialogHeader>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Tipo</Label>
          <Select value={type} onValueChange={(v) => setType(v as 'entrada' | 'saida')}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="entrada">Entrada</SelectItem>
              <SelectItem value="saida">Saida</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Categoria</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2 space-y-1.5"><Label>Descricao</Label><Input value={description} onChange={(e) => setDescription(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Valor (R$)</Label><Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Data</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="sm:col-span-2 space-y-1.5">
          <Label>Forma de pagamento</Label>
          <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as OrcamentoPaymentMethod)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {METHODS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
        <Button variant="accent" onClick={() => save.mutate()} disabled={!description || save.isPending}>
          {save.isPending ? 'Salvando...' : 'Salvar'}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
