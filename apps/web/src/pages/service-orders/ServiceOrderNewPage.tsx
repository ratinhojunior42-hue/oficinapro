import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, AlertTriangle, Wrench, Plus, Trash2 } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { listClients, listVehicles, listStock, createServiceOrder, checkStockAvailability } from '@/services/api';
import { formatBRL, maskPhone, formatPlaca } from '@/lib/format';
import { useAuthStore } from '@/stores/auth';
import type { OsItem } from '@/types/domain';
import type { StockWarning } from '@/services/api';

type Step = 1 | 2 | 3 | 4;

export function ServiceOrderNewPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const session = useAuthStore((s) => s.session);

  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: listClients });
  const { data: vehicles } = useQuery({ queryKey: ['vehicles'], queryFn: listVehicles });
  const { data: stock } = useQuery({ queryKey: ['stock'], queryFn: listStock });

  const [step, setStep] = useState<Step>(1);
  const [clientId, setClientId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [description, setDescription] = useState('');
  const [complaint, setComplaint] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<OsItem[]>([]);

  // Item form
  const [itemType, setItemType] = useState<'servico' | 'peca'>('servico');
  const [itemDesc, setItemDesc] = useState('');
  const [itemQty, setItemQty] = useState('1');
  const [itemPrice, setItemPrice] = useState('0');
  const [itemStockId, setItemStockId] = useState('');

  const client = clients?.find((c) => c.id === clientId);
  const clientVehicles = vehicles?.filter((v) => v.currentOwnerId === clientId) ?? [];

  const stockWarnings: StockWarning[] = items.length > 0 ? checkStockAvailability(items) : [];
  const total = items.reduce((a, b) => a + b.total, 0);

  const createMut = useMutation({
    mutationFn: () => createServiceOrder({
      clientId, vehicleId, description, complaint, diagnosis, items, notes,
      userId: session!.user.id, userName: session!.user.name,
    }),
    onSuccess: (os) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate(`/ordens/${os.id}`);
    },
  });

  const addItem = () => {
    const qty = Number(itemQty) || 0;
    const price = Number(itemPrice) || 0;
    if (!itemDesc || qty <= 0) return;
    const newItem: OsItem = {
      id: `tmp_${Date.now()}`,
      type: itemType,
      description: itemDesc,
      quantity: qty,
      unitPrice: price,
      total: qty * price,
      stockItemId: itemType === 'peca' && itemStockId ? itemStockId : undefined,
    };
    setItems([...items, newItem]);
    setItemDesc(''); setItemQty('1'); setItemPrice('0'); setItemStockId('');
  };

  const removeItem = (id: string) => setItems(items.filter((i) => i.id !== id));

  const canAdvance = () => {
    if (step === 1) return !!clientId;
    if (step === 2) return !!vehicleId;
    if (step === 3) return description.length > 0;
    if (step === 4) return items.length > 0;
    return false;
  };

  const stepLabels = ['Cliente', 'Veiculo', 'Descricao', 'Itens'];

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/ordens')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <PageTitle subtitle="Wizard guiado para abertura de nova OS.">Nova Ordem de Servico</PageTitle>
      </div>

      {/* Stepper */}
      <Card className="p-4">
        <ol className="flex items-center justify-between gap-2 text-sm">
          {stepLabels.map((label, i) => {
            const idx = (i + 1) as Step;
            const active = step === idx;
            const done = step > idx;
            return (
              <li key={label} className="flex flex-1 items-center gap-2">
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                  done ? 'border-amber-500 bg-amber-500 text-white' : active ? 'border-amber-500 text-amber-600' : 'border-border text-muted-foreground'
                }`}>
                  {done ? <Check className="h-3.5 w-3.5" /> : idx}
                </div>
                <div className={active ? 'font-semibold' : 'text-muted-foreground'}>{label}</div>
                {i < stepLabels.length - 1 ? <div className="h-px flex-1 bg-border" /> : null}
              </li>
            );
          })}
        </ol>
      </Card>

      <Card>
        <CardContent className="p-5">
          {step === 1 ? (
            <div className="space-y-3">
              <Label>Selecione o cliente</Label>
              <Select value={clientId} onValueChange={(v) => { setClientId(v); setVehicleId(''); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Buscar cliente..." />
                </SelectTrigger>
                <SelectContent>
                  {clients?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} · {maskPhone(c.phone)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {client ? (
                <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">
                  <div className="font-semibold">{client.name}</div>
                  <div className="text-xs text-muted-foreground">{client.email} · {client.address}</div>
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-3">
              <Label>Selecione o veiculo</Label>
              {clientVehicles.length === 0 ? (
                <p className="rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                  Este cliente nao possui veiculos cadastrados.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {clientVehicles.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVehicleId(v.id)}
                      className={`rounded-md border p-3 text-left text-sm transition-colors ${
                        vehicleId === v.id ? 'border-amber-500 bg-amber-500/10' : 'border-border hover:border-amber-500/40'
                      }`}
                    >
                      <div className="font-mono text-xs text-muted-foreground">{formatPlaca(v.plate)}</div>
                      <div className="font-semibold">{v.brand} {v.model}</div>
                      <div className="text-xs text-muted-foreground">{v.year} · {v.color} · {v.km.toLocaleString('pt-BR')} km</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="desc">Descricao do servico</Label>
                <Input id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: Revisao de 50mil km" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="complaint">Queixa do cliente</Label>
                <Textarea id="complaint" value={complaint} onChange={(e) => setComplaint(e.target.value)} placeholder="O que o cliente relatou" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="diag">Diagnostico inicial</Label>
                <Textarea id="diag" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="Hipoteses e observacoes tecnicas" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="notes">Observacoes</Label>
                <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observacoes adicionais (opcional)" />
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Adicionar item</CardTitle></CardHeader>
                <CardContent className="space-y-2">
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
                      <Input value={itemDesc} onChange={(e) => setItemDesc(e.target.value)} placeholder="Descricao do item" />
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
                        <SelectTrigger>
                          <SelectValue placeholder="Vincular a um item do estoque..." />
                        </SelectTrigger>
                        <SelectContent>
                          {stock?.filter((s) => s.quantity > 0).map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.code} · {s.name} ({s.quantity} {s.unit} disp.)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}
                  <Button type="button" variant="outline" size="sm" onClick={addItem}>
                    <Plus className="h-3.5 w-3.5" /> Adicionar
                  </Button>
                </CardContent>
              </Card>

              {items.length > 0 ? (
                <Card>
                  <table className="w-full text-sm">
                    <thead className="border-b bg-muted/30 text-xs uppercase">
                      <tr>
                        <th className="px-3 py-2 text-left">Tipo</th>
                        <th className="px-3 py-2 text-left">Descricao</th>
                        <th className="px-3 py-2 text-right">Qtd</th>
                        <th className="px-3 py-2 text-right">Vlr Unit.</th>
                        <th className="px-3 py-2 text-right">Total</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((it) => (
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
                          <td className="px-3 py-2 text-right">
                            <Button size="icon" variant="ghost" onClick={() => removeItem(it.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-border bg-muted/30">
                        <td colSpan={4} className="px-3 py-2 text-right font-semibold">Total</td>
                        <td className="px-3 py-2 text-right font-display text-base font-bold">{formatBRL(total)}</td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </Card>
              ) : (
                <p className="rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                  Adicione pelo menos um item.
                </p>
              )}

              {stockWarnings.length > 0 ? (
                <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
                  <div className="mb-1 flex items-center gap-2 font-semibold text-amber-700">
                    <AlertTriangle className="h-4 w-4" /> Aviso de estoque (informativo)
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Regra 6.6.1: alertas de estoque nao bloqueiam o fluxo. As pecas abaixo serao providenciadas apos aprovacao.
                  </p>
                  <ul className="mt-2 space-y-1 text-xs">
                    {stockWarnings.map((w) => (
                      <li key={w.stockItemId}>
                        · <strong>{w.name}</strong>: solicitado {w.requested} {w.unit}, disponivel {w.available} {w.unit}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={() => (step === 1 ? navigate('/ordens') : setStep((step - 1) as Step))}>
          <ArrowLeft className="h-4 w-4" /> {step === 1 ? 'Cancelar' : 'Voltar'}
        </Button>
        {step < 4 ? (
          <Button variant="accent" onClick={() => setStep((step + 1) as Step)} disabled={!canAdvance()}>
            Avancar <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button variant="accent" onClick={() => createMut.mutate()} disabled={!canAdvance() || createMut.isPending}>
            <Wrench className="h-4 w-4" /> {createMut.isPending ? 'Criando...' : 'Criar OS'}
          </Button>
        )}
      </div>
    </div>
  );
}
