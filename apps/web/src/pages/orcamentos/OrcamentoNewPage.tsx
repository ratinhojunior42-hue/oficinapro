import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Trash2, AlertTriangle, Save, History, Banknote } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { listClients, listVehicles, listStock, createOrcamento } from '@/services/api';
import { formatBRL, formatDate, formatPlaca } from '@/lib/format';
import type { OrcamentoItem, OrcamentoPaymentMethod } from '@/types/domain';

const PAYMENT_METHODS: { value: OrcamentoPaymentMethod; label: string; allowsDiscount: boolean }[] = [
  { value: 'dinheiro', label: 'Dinheiro (a vista)', allowsDiscount: true },
  { value: 'pix', label: 'PIX', allowsDiscount: false },
  { value: 'cartao', label: 'Cartao', allowsDiscount: false },
  { value: 'boleto', label: 'Boleto', allowsDiscount: false },
];

export function OrcamentoNewPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: listClients });
  const { data: vehicles } = useQuery({ queryKey: ['vehicles'], queryFn: listVehicles });
  const { data: stock } = useQuery({ queryKey: ['stock'], queryFn: listStock });

  const [clientId, setClientId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [items, setItems] = useState<OrcamentoItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<OrcamentoPaymentMethod>('pix');
  const [discount, setDiscount] = useState(0);
  const [notes] = useState('');
  const [validityDays, setValidityDays] = useState(7);
  const [showStockWarnings, setShowStockWarnings] = useState(true);

  // Form de item
  const [itemType, setItemType] = useState<'servico' | 'peca'>('servico');
  const [itemDesc, setItemDesc] = useState('');
  const [itemQty, setItemQty] = useState('1');
  const [itemPrice, setItemPrice] = useState('0');
  const [itemStockId, setItemStockId] = useState('');

  const allowsDiscount = PAYMENT_METHODS.find((m) => m.value === paymentMethod)?.allowsDiscount ?? false;
  const clientVehicles = vehicles?.filter((v) => v.currentOwnerId === clientId) ?? [];
  const selectedVehicle = vehicles?.find((v) => v.id === vehicleId);

  // Limpa desconto se pagamento nao permite
  useEffect(() => {
    if (!allowsDiscount && discount > 0) setDiscount(0);
  }, [allowsDiscount, discount]);

  const subtotal = items.reduce((a, b) => a + b.total, 0);
  const total = Math.max(0, subtotal - discount);

  // Alertas de estoque (informativos, nao bloqueantes)
  const stockWarnings = items
    .filter((it) => it.type === 'peca' && it.stockItemId)
    .map((it) => {
      const s = stock?.find((x) => x.id === it.stockItemId);
      if (!s) return null;
      if (s.quantity < it.quantity) return { name: s.name, requested: it.quantity, available: s.quantity };
      return null;
    })
    .filter(Boolean) as Array<{ name: string; requested: number; available: number }>;

  const addItem = () => {
    const qty = Number(itemQty) || 0;
    const price = Number(itemPrice) || 0;
    if (!itemDesc || qty <= 0) return;
    setItems([...items, {
      id: `tmp_${Date.now()}`,
      type: itemType,
      description: itemDesc,
      quantity: qty,
      unitPrice: price,
      total: qty * price,
      stockItemId: itemType === 'peca' && itemStockId ? itemStockId : undefined,
    }]);
    setItemDesc(''); setItemQty('1'); setItemPrice('0'); setItemStockId('');
  };

  const removeItem = (id: string) => setItems(items.filter((i) => i.id !== id));

  const create = useMutation({
    mutationFn: () => createOrcamento({
      clientId, vehicleId, items, discount, paymentMethod, notes, validityDays, userId: 'u1',
    }),
    onSuccess: ({ orcamento }) => {
      queryClient.invalidateQueries({ queryKey: ['orcamentos'] });
      navigate(`/orcamentos/${orcamento.id}`);
    },
  });

  const canSave = clientId && vehicleId && items.length > 0 && (allowsDiscount || discount === 0);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/orcamentos')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <PageTitle subtitle="Gerar orcamento com aviso de estoque e condicoes de desconto.">Novo Orcamento</PageTitle>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 space-y-4">
          <CardContent className="space-y-3 pt-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Cliente</Label>
                <Select value={clientId} onValueChange={(v) => { setClientId(v); setVehicleId(''); }}>
                  <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent>
                    {clients?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Veiculo</Label>
                <Select value={vehicleId} onValueChange={setVehicleId} disabled={!clientId}>
                  <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent>
                    {clientVehicles.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {formatPlaca(v.plate)} · {v.brand} {v.model}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {selectedVehicle ? (
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <History className="h-3.5 w-3.5" /> Historico do veiculo
                </div>
                {selectedVehicle.ownershipHistory.length > 1 ? (
                  <p className="text-xs">
                    <strong>Multiplos proprietarios:</strong> {selectedVehicle.ownershipHistory.length}. Historico preservado entre donos.
                  </p>
                ) : (
                  <p className="text-xs">Veiculo com 1 proprietario registrado.</p>
                )}
                {selectedVehicle.serviceHistory.length > 0 ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {selectedVehicle.serviceHistory.length} servico(s) registrado(s) no historico.
                  </p>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Condicoes</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label>Pagamento</Label>
              <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as OrcamentoPaymentMethod)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-2">
                Desconto (R$)
                {allowsDiscount ? <Badge variant="success" className="gap-1"><Banknote className="h-3 w-3" /> Permitido</Badge> : <Badge variant="muted">Apenas dinheiro</Badge>}
              </Label>
              <Input
                type="number"
                value={discount}
                onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                disabled={!allowsDiscount}
                placeholder={allowsDiscount ? '0' : 'Disponivel apenas para dinheiro'}
              />
              <p className="text-[11px] text-muted-foreground">Regra 6.8: desconto so se aplica a pagamento em dinheiro.</p>
            </div>
            <div className="space-y-1.5">
              <Label>Validade (dias)</Label>
              <Input type="number" value={validityDays} onChange={(e) => setValidityDays(Number(e.target.value) || 7)} />
              <p className="text-[11px] text-muted-foreground">Ate {formatDate(new Date(Date.now() + validityDays * 86400000).toISOString())}</p>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="stockwarn" checked={showStockWarnings} onCheckedChange={(c) => setShowStockWarnings(!!c)} />
              <Label htmlFor="stockwarn" className="cursor-pointer text-xs font-normal">Mostrar avisos de estoque</Label>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Itens do orcamento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <div className="space-y-1">
              <Label>Tipo</Label>
              <Select value={itemType} onValueChange={(v) => setItemType(v as 'servico' | 'peca')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="servico">Servico</SelectItem>
                  <SelectItem value="peca">Peca</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Descricao</Label>
              <Input value={itemDesc} onChange={(e) => setItemDesc(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Qtd</Label>
                <Input type="number" min="0" step="0.5" value={itemQty} onChange={(e) => setItemQty(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Vlr unit.</Label>
                <Input type="number" min="0" step="0.01" value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} />
              </div>
            </div>
          </div>
          {itemType === 'peca' ? (
            <div className="space-y-1">
              <Label>Item de estoque (opcional)</Label>
              <Select value={itemStockId} onValueChange={setItemStockId}>
                <SelectTrigger><SelectValue placeholder="Vincular..." /></SelectTrigger>
                <SelectContent>
                  {stock?.filter((s) => s.quantity > 0).map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.code} · {s.name} ({s.quantity} disp.)</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          <Button type="button" variant="outline" size="sm" onClick={addItem}>
            <Plus className="h-3.5 w-3.5" /> Adicionar item
          </Button>

          {items.length > 0 ? (
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/30 text-xs uppercase">
                  <tr>
                    <th className="px-2 py-2 text-left">Tipo</th>
                    <th className="px-2 py-2 text-left">Descricao</th>
                    <th className="px-2 py-2 text-right">Qtd</th>
                    <th className="px-2 py-2 text-right">Vlr Unit.</th>
                    <th className="px-2 py-2 text-right">Total</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.id} className="border-b">
                      <td className="px-2 py-2"><Badge variant={it.type === 'servico' ? 'info' : 'warning'}>{it.type}</Badge></td>
                      <td className="px-2 py-2">{it.description}</td>
                      <td className="px-2 py-2 text-right">{it.quantity}</td>
                      <td className="px-2 py-2 text-right">{formatBRL(it.unitPrice)}</td>
                      <td className="px-2 py-2 text-right font-medium">{formatBRL(it.total)}</td>
                      <td className="px-2 py-2 text-right">
                        <Button size="icon" variant="ghost" onClick={() => removeItem(it.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {showStockWarnings && stockWarnings.length > 0 ? (
            <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
              <div className="mb-1 flex items-center gap-2 font-semibold text-amber-700">
                <AlertTriangle className="h-4 w-4" /> Aviso de estoque (informativo, nao bloqueante)
              </div>
              <p className="text-xs text-muted-foreground">Regra 6.6.1 / 6.8: o fluxo nao e bloqueado. Pecas faltantes serao providenciadas apos aprovacao.</p>
              <ul className="mt-2 space-y-0.5 text-xs">
                {stockWarnings.map((w, i) => (
                  <li key={i}>· {w.name}: solicitado {w.requested}, disponivel {w.available}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-2 p-4 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span className="font-mono">{formatBRL(subtotal)}</span></div>
          {discount > 0 ? <div className="flex justify-between text-emerald-600"><span>Desconto</span><span className="font-mono">- {formatBRL(discount)}</span></div> : null}
          <div className="flex justify-between border-t border-border pt-2 font-display text-lg font-bold">
            <span>Total</span><span>{formatBRL(total)}</span>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => navigate('/orcamentos')}><ArrowLeft className="h-4 w-4" /> Cancelar</Button>
        <Button variant="accent" disabled={!canSave || create.isPending} onClick={() => create.mutate()}>
          <Save className="h-4 w-4" /> {create.isPending ? 'Salvando...' : 'Criar orcamento'}
        </Button>
      </div>
    </div>
  );
}
