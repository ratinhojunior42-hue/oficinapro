import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit, Trash2, AlertTriangle, TrendingUp } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { listStock, createStockItem, deleteStockItem, updateStockItem } from '@/services/api';
import { formatBRL, formatPercent } from '@/lib/format';
import type { StockItem } from '@/types/domain';

export function StockListPage() {
  const queryClient = useQueryClient();
  const { data: stock, isLoading } = useQuery({ queryKey: ['stock'], queryFn: listStock });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<StockItem | null>(null);

  const categories = useMemo(() => Array.from(new Set(stock?.map((s) => s.category) ?? [])), [stock]);
  const filtered = useMemo(() => {
    if (!stock) return [];
    return stock.filter((s) => {
      if (category !== 'all' && s.category !== category) return false;
      if (search && !`${s.code} ${s.name} ${s.supplier}`.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [stock, search, category]);

  const replenishmentSuggestions = stock?.filter((s) => s.needsReplenishment) ?? [];
  const totalValue = stock?.reduce((a, b) => a + b.quantity * b.costPrice, 0) ?? 0;

  const del = useMutation({
    mutationFn: (id: string) => deleteStockItem(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock'] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageTitle subtitle="Pecas com alertas informativos (regra 6.6.1 - nunca bloqueante).">Estoque</PageTitle>
        <Dialog open={creating} onOpenChange={setCreating}>
          <DialogTrigger asChild>
            <Button variant="accent"><Plus className="h-4 w-4" /> Novo item</Button>
          </DialogTrigger>
          <StockFormDialog onClose={() => setCreating(false)} />
        </Dialog>
      </div>

      {replenishmentSuggestions.length > 0 ? (
        <Card className="border-amber-500/40 bg-amber-500/5 p-4">
          <div className="mb-2 flex items-center gap-2 text-amber-700">
            <AlertTriangle className="h-4 w-4" />
            <div className="font-semibold">Sugestoes de reposicao ({replenishmentSuggestions.length})</div>
          </div>
          <p className="mb-3 text-xs text-muted-foreground">
            Itens abaixo do minimo. Aviso informativo - nao bloqueia o fluxo (regra 6.6.1).
          </p>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {replenishmentSuggestions.map((s) => {
              const suggested = Math.max(1, (s.minQuantity * 2) - s.quantity);
              return (
                <li key={s.id} className="rounded-md border border-amber-500/30 bg-background p-2 text-xs">
                  <div className="font-medium">{s.name}</div>
                  <div className="text-muted-foreground">
                    Atual: <span className="font-mono">{s.quantity}</span> / Min: <span className="font-mono">{s.minQuantity}</span>
                  </div>
                  <div className="text-amber-700">Sugestao: comprar {suggested} {s.unit}</div>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <div className="util-label">Total de itens</div>
          <div className="font-display text-2xl font-bold">{stock?.length ?? 0}</div>
        </Card>
        <Card className="p-4">
          <div className="util-label">Valor em estoque</div>
          <div className="font-display text-2xl font-bold">{formatBRL(totalValue)}</div>
        </Card>
        <Card className="p-4">
          <div className="util-label">Itens abaixo do minimo</div>
          <div className="font-display text-2xl font-bold text-amber-600">{replenishmentSuggestions.length}</div>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Buscar por codigo, nome, fornecedor..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Categoria" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Codigo</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Qtd</TableHead>
                <TableHead className="text-right">Min</TableHead>
                <TableHead className="text-right">Custo</TableHead>
                <TableHead className="text-right">Venda</TableHead>
                <TableHead className="text-right">Margem</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono text-xs">{s.code}</TableCell>
                  <TableCell>
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-muted-foreground">{s.supplier} · {s.location}</div>
                  </TableCell>
                  <TableCell><Badge variant="muted">{s.category}</Badge></TableCell>
                  <TableCell className="text-right font-mono">
                    {s.quantity} {s.unit}
                    {s.needsReplenishment ? <span className="ml-1 text-amber-600">●</span> : null}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">{s.minQuantity}</TableCell>
                  <TableCell className="text-right">{formatBRL(s.costPrice)}</TableCell>
                  <TableCell className="text-right font-medium">{formatBRL(s.salePrice)}</TableCell>
                  <TableCell className="text-right">
                    <span className={s.margin >= 0.4 ? 'text-emerald-600' : s.margin >= 0.2 ? 'text-amber-600' : 'text-rose-600'}>
                      <TrendingUp className="mr-1 inline h-3 w-3" />
                      {formatPercent(s.margin)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="ghost" onClick={() => setEditing(s)}><Edit className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => { if (confirm(`Excluir ${s.name}?`)) del.mutate(s.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        {editing ? <StockFormDialog item={editing} onClose={() => setEditing(null)} /> : null}
      </Dialog>
    </div>
  );
}

function StockFormDialog({ item, onClose }: { item?: StockItem; onClose: () => void }) {
  const queryClient = useQueryClient();
  const isEdit = !!item;
  const [code, setCode] = useState(item?.code ?? '');
  const [name, setName] = useState(item?.name ?? '');
  const [category, setCategory] = useState(item?.category ?? '');
  const [unit, setUnit] = useState(item?.unit ?? 'un');
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 0));
  const [minQuantity, setMinQuantity] = useState(String(item?.minQuantity ?? 0));
  const [costPrice, setCostPrice] = useState(String(item?.costPrice ?? 0));
  const [salePrice, setSalePrice] = useState(String(item?.salePrice ?? 0));
  const [supplier, setSupplier] = useState(item?.supplier ?? '');
  const [location, setLocation] = useState(item?.location ?? '');

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        code, name, category, unit,
        quantity: Number(quantity) || 0,
        minQuantity: Number(minQuantity) || 0,
        costPrice: Number(costPrice) || 0,
        salePrice: Number(salePrice) || 0,
        supplier, location,
        avgDailyConsumption: item?.avgDailyConsumption ?? 0,
      };
      return isEdit ? updateStockItem(item!.id, payload) : createStockItem(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      onClose();
    },
  });

  return (
    <DialogContent>
      <DialogHeader><DialogTitle>{isEdit ? 'Editar item' : 'Novo item'}</DialogTitle></DialogHeader>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label>Codigo</Label><Input value={code} onChange={(e) => setCode(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Nome</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Categoria</Label><Input value={category} onChange={(e) => setCategory(e.target.value)} /></div>
        <div className="space-y-1.5">
          <Label>Unidade</Label>
          <Select value={unit} onValueChange={setUnit}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="un">un</SelectItem>
              <SelectItem value="pç">pç</SelectItem>
              <SelectItem value="L">L</SelectItem>
              <SelectItem value="kg">kg</SelectItem>
              <SelectItem value="jogo">jogo</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5"><Label>Quantidade</Label><Input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Estoque minimo</Label><Input type="number" value={minQuantity} onChange={(e) => setMinQuantity(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Preco de custo (R$)</Label><Input type="number" step="0.01" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Preco de venda (R$)</Label><Input type="number" step="0.01" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Fornecedor</Label><Input value={supplier} onChange={(e) => setSupplier(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Localizacao</Label><Input value={location} onChange={(e) => setLocation(e.target.value)} /></div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
        <Button variant="accent" onClick={() => save.mutate()} disabled={!code || !name || save.isPending}>
          {save.isPending ? 'Salvando...' : 'Salvar'}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
