import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Send, CheckCircle2, XCircle, Printer, MessageSquare, Edit3, Save, History, Trash2, AlertTriangle,
} from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  getOrcamento, listClients, listVehicles, sendOrcamento, requestApprovalCode,
  approveOrcamento, rejectOrcamento, updateOrcamentoSent, checkStockAvailability,
} from '@/services/api';
import { formatBRL, formatDate, formatDateTime, formatPlaca } from '@/lib/format';
import type { OrcamentoPaymentMethod, OrcamentoItem } from '@/types/domain';
import type { StockWarning } from '@/services/api';

export function OrcamentoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: orc, isLoading } = useQuery({ queryKey: ['orcamento', id], queryFn: () => getOrcamento(id!), enabled: !!id });
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: listClients });
  const { data: vehicles } = useQuery({ queryKey: ['vehicles'], queryFn: listVehicles });

  const [editing, setEditing] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [approvalCode, setApprovalCode] = useState('');
  const [approvalChannel, setApprovalChannel] = useState<'sms' | 'whatsapp'>('whatsapp');
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [printData] = useState({
    oficinaNome: 'OficinaPRO - Sao Paulo',
    oficinaCnpj: '11.222.333/0001-44',
    oficinaEndereco: 'Av. Brigadeiro Faria Lima, 3000 - Sao Paulo/SP',
  });

  const [editItems, setEditItems] = useState<OrcamentoItem[]>([]);
  const [editDiscount, setEditDiscount] = useState(0);
  const [editPayment, setEditPayment] = useState<OrcamentoPaymentMethod>('pix');
  const [editNotes, setEditNotes] = useState('');

  const send = useMutation({
    mutationFn: () => sendOrcamento(id!),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['orcamento', id] }); queryClient.invalidateQueries({ queryKey: ['orcamentos'] }); },
  });

  const startEditing = () => {
    if (!orc) return;
    setEditItems(orc.items.map((i) => ({ ...i })));
    setEditDiscount(orc.discount);
    setEditPayment(orc.paymentMethod);
    setEditNotes(orc.notes);
    setEditing(true);
  };

  const saveEdit = useMutation({
    mutationFn: () => updateOrcamentoSent(id!, {
      items: editItems, discount: editDiscount, paymentMethod: editPayment, notes: editNotes,
      reason: 'Edicao manual via painel',
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orcamento', id] });
      setEditing(false);
    },
  });

  const requestCode = useMutation({
    mutationFn: () => requestApprovalCode(id!, approvalChannel),
    onSuccess: ({ code }) => setGeneratedCode(code),
  });

  const approve = useMutation({
    mutationFn: () => approveOrcamento(id!, approvalCode, '187.45.10.99', approvalChannel),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orcamento', id] });
      queryClient.invalidateQueries({ queryKey: ['orcamentos'] });
      setShowApprovalModal(false);
      setApprovalCode(''); setGeneratedCode(null);
    },
  });

  const reject = useMutation({
    mutationFn: () => rejectOrcamento(id!),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['orcamento', id] }); queryClient.invalidateQueries({ queryKey: ['orcamentos'] }); },
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (!orc) return <div className="text-sm">Orcamento nao encontrado.</div>;

  const client = clients?.find((c) => c.id === orc.clientId);
  const vehicle = vehicles?.find((v) => v.id === orc.vehicleId);
  const stockWarnings: StockWarning[] = checkStockAvailability(orc.items);
  const isPostSend = orc.status === 'enviado' || orc.status === 'aprovado';

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/orcamentos')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <PageTitle>{orc.number}</PageTitle>
              <Badge variant={orc.status === 'aprovado' ? 'success' : orc.status === 'rejeitado' ? 'destructive' : orc.status === 'enviado' ? 'info' : 'muted'}>
                {orc.status}
              </Badge>
              {orc.versions.length > 1 ? <Badge variant="warning" className="gap-1"><History className="h-3 w-3" /> v{orc.versions.length}</Badge> : null}
            </div>
            <p className="text-sm text-muted-foreground">
              {client?.name} · {vehicle ? `${vehicle.brand} ${vehicle.model} (${formatPlaca(vehicle.plate)})` : '—'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setShowPrintModal(true)}>
            <Printer className="h-4 w-4" /> Imprimir
          </Button>
          {orc.status === 'rascunho' ? (
            <>
              <Button variant="outline" onClick={startEditing}><Edit3 className="h-4 w-4" /> Editar</Button>
              <Button variant="accent" onClick={() => send.mutate()} disabled={send.isPending}>
                <Send className="h-4 w-4" /> {send.isPending ? 'Enviando...' : 'Enviar ao cliente'}
              </Button>
            </>
          ) : null}
          {orc.status === 'enviado' ? (
            <>
              <Button variant="outline" onClick={startEditing}><Edit3 className="h-4 w-4" /> Editar (cria v{orc.versions.length + 1})</Button>
              <Button variant="accent" onClick={() => setShowApprovalModal(true)}>
                <CheckCircle2 className="h-4 w-4" /> Registrar aprovacao
              </Button>
              <Button variant="destructive" onClick={() => { if (confirm('Rejeitar este orcamento?')) reject.mutate(); }}>
                <XCircle className="h-4 w-4" /> Rejeitar
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {isPostSend && orc.versions.length > 1 ? (
        <Card className="border-amber-500/30 bg-amber-500/5 p-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-amber-700">
            <History className="h-3.5 w-3.5" /> Versoes deste orcamento
          </div>
          <p className="text-muted-foreground">Edicoes pos-envio geram uma nova versao automaticamente (regra 6.6.5 e 6.8).</p>
          <ul className="mt-1.5 space-y-0.5 text-muted-foreground">
            {orc.versions.map((v) => (
              <li key={v.version}>· v{v.version} - {formatDateTime(v.createdAt)} - {v.reason} ({formatBRL(v.items.reduce((a, b) => a + b.total, 0) - v.discount)})</li>
            ))}
          </ul>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Itens (versao atual)</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/30 text-xs uppercase">
                <tr>
                  <th className="px-2 py-2 text-left">Tipo</th>
                  <th className="px-2 py-2 text-left">Descricao</th>
                  <th className="px-2 py-2 text-right">Qtd</th>
                  <th className="px-2 py-2 text-right">Vlr Unit.</th>
                  <th className="px-2 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {orc.items.map((it) => (
                  <tr key={it.id} className="border-b">
                    <td className="px-2 py-2"><Badge variant={it.type === 'servico' ? 'info' : 'warning'}>{it.type}</Badge></td>
                    <td className="px-2 py-2">{it.description}</td>
                    <td className="px-2 py-2 text-right">{it.quantity}</td>
                    <td className="px-2 py-2 text-right">{formatBRL(it.unitPrice)}</td>
                    <td className="px-2 py-2 text-right font-medium">{formatBRL(it.total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr><td colSpan={4} className="px-2 py-2 text-right">Subtotal</td><td className="px-2 py-2 text-right font-mono">{formatBRL(orc.subtotal)}</td></tr>
                {orc.discount > 0 ? <tr><td colSpan={4} className="px-2 py-2 text-right text-emerald-600">Desconto ({orc.paymentMethod})</td><td className="px-2 py-2 text-right font-mono text-emerald-600">- {formatBRL(orc.discount)}</td></tr> : null}
                <tr className="border-t-2 border-border">
                  <td colSpan={4} className="px-2 py-3 text-right font-display text-lg font-bold">Total</td>
                  <td className="px-2 py-3 text-right font-display text-lg font-bold">{formatBRL(orc.total)}</td>
                </tr>
              </tfoot>
            </table>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Cliente</CardTitle></CardHeader>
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
            <CardHeader className="pb-2"><CardTitle className="text-sm">Veiculo</CardTitle></CardHeader>
            <CardContent className="space-y-1 text-sm">
              {vehicle ? (
                <>
                  <div className="font-mono text-xs">{formatPlaca(vehicle.plate)}</div>
                  <div className="font-semibold">{vehicle.brand} {vehicle.model}</div>
                  <div className="text-xs text-muted-foreground">{vehicle.year} · {vehicle.km.toLocaleString('pt-BR')} km</div>
                  {vehicle.ownershipHistory.length > 1 ? (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {vehicle.ownershipHistory.length} proprietarios no historico.
                    </p>
                  ) : null}
                </>
              ) : '—'}
            </CardContent>
          </Card>
          {stockWarnings.length > 0 ? (
            <Card className="border-amber-500/40 bg-amber-500/5">
              <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm text-amber-700"><AlertTriangle className="h-3.5 w-3.5" /> Aviso informativo</CardTitle></CardHeader>
              <CardContent className="text-xs">
                <p>Pecas faltantes - providenciar apos aprovacao (regra 6.6.1).</p>
                <ul className="mt-2 space-y-0.5">
                  {stockWarnings.map((w) => (
                    <li key={w.stockItemId}>· {w.name}: {w.requested} sol./{w.available} disp.</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      {orc.approval ? (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm"><MessageSquare className="h-4 w-4" /> Aprovacao legal (regra 6.6.4)</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <div className="font-semibold uppercase text-muted-foreground">IP</div>
              <div className="font-mono">{orc.approval.ip}</div>
            </div>
            <div>
              <div className="font-semibold uppercase text-muted-foreground">Codigo</div>
              <div className="font-mono">{orc.approval.code}</div>
            </div>
            <div>
              <div className="font-semibold uppercase text-muted-foreground">Aprovado em</div>
              <div>{formatDateTime(orc.approval.approvedAt)}</div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Modal de edicao */}
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Editar orcamento</DialogTitle>
            <DialogDescription>
              {isPostSend ? `Edicao pos-envio - uma nova versao (v${orc.versions.length + 1}) sera criada automaticamente.` : 'Edicao em rascunho.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label>Pagamento</Label>
                <Select value={editPayment} onValueChange={(v) => setEditPayment(v as OrcamentoPaymentMethod)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dinheiro">Dinheiro (desconto permitido)</SelectItem>
                    <SelectItem value="pix">PIX</SelectItem>
                    <SelectItem value="cartao">Cartao</SelectItem>
                    <SelectItem value="boleto">Boleto</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Desconto (R$)</Label>
                <Input
                  type="number"
                  value={editDiscount}
                  onChange={(e) => setEditDiscount(Math.max(0, Number(e.target.value) || 0))}
                  disabled={editPayment !== 'dinheiro'}
                />
                {editPayment !== 'dinheiro' ? <p className="text-[11px] text-amber-600">Disponivel apenas para dinheiro.</p> : null}
              </div>
            </div>
            <div className="rounded-md border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/30 text-xs uppercase">
                  <tr>
                    <th className="px-2 py-2 text-left">Descricao</th>
                    <th className="px-2 py-2 w-20 text-right">Qtd</th>
                    <th className="px-2 py-2 w-24 text-right">Vlr Unit.</th>
                    <th className="px-2 py-2 w-24 text-right">Total</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {editItems.map((it, idx) => (
                    <tr key={it.id} className="border-t">
                      <td className="px-2 py-1.5"><Input value={it.description} onChange={(e) => { const next = [...editItems]; next[idx] = { ...it, description: e.target.value }; setEditItems(next); }} /></td>
                      <td className="px-2 py-1.5"><Input type="number" value={it.quantity} onChange={(e) => { const next = [...editItems]; const q = Number(e.target.value) || 0; next[idx] = { ...it, quantity: q, total: q * it.unitPrice }; setEditItems(next); }} /></td>
                      <td className="px-2 py-1.5"><Input type="number" step="0.01" value={it.unitPrice} onChange={(e) => { const next = [...editItems]; const p = Number(e.target.value) || 0; next[idx] = { ...it, unitPrice: p, total: it.quantity * p }; setEditItems(next); }} /></td>
                      <td className="px-2 py-1.5 text-right font-mono">{formatBRL(it.total)}</td>
                      <td className="px-2 py-1.5"><Button size="icon" variant="ghost" onClick={() => setEditItems(editItems.filter((_, i) => i !== idx))}><Trash2 className="h-3.5 w-3.5" /></Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-1.5">
              <Label>Observacoes</Label>
              <Textarea rows={2} value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(false)}>Cancelar</Button>
            <Button variant="accent" onClick={() => saveEdit.mutate()} disabled={saveEdit.isPending || (editPayment !== 'dinheiro' && editDiscount > 0)}>
              <Save className="h-4 w-4" /> {saveEdit.isPending ? 'Salvando...' : isPostSend ? `Salvar como v${orc.versions.length + 1}` : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de aprovacao */}
      <Dialog open={showApprovalModal} onOpenChange={setShowApprovalModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aprovacao legal do orcamento</DialogTitle>
            <DialogDescription>
              Regra 6.6.4: IP + timestamp + codigo enviado por SMS/WhatsApp.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Canal do codigo</Label>
              <Select value={approvalChannel} onValueChange={(v) => setApprovalChannel(v as 'sms' | 'whatsapp')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="sms">SMS</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" onClick={() => requestCode.mutate()} disabled={requestCode.isPending}>
              <MessageSquare className="h-4 w-4" /> {requestCode.isPending ? 'Enviando...' : `Enviar codigo via ${approvalChannel.toUpperCase()}`}
            </Button>
            {generatedCode ? (
              <div className="rounded-md border border-emerald-500/40 bg-emerald-500/5 p-3 text-xs">
                <div className="font-semibold text-emerald-700">Codigo gerado (mock): {generatedCode}</div>
                <p className="text-muted-foreground">Em producao, o cliente receberia o codigo via {approvalChannel}.</p>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label>Codigo informado pelo cliente</Label>
              <Input value={approvalCode} onChange={(e) => setApprovalCode(e.target.value)} placeholder="6 digitos" maxLength={6} />
            </div>
            <p className="text-[11px] text-muted-foreground">IP do cliente sera registrado: 187.45.10.99 (mock)</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowApprovalModal(false)}>Cancelar</Button>
            <Button variant="accent" onClick={() => approve.mutate()} disabled={approvalCode.length !== 6 || approve.isPending}>
              {approve.isPending ? 'Aprovando...' : 'Confirmar aprovacao'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de impressao */}
      <Dialog open={showPrintModal} onOpenChange={setShowPrintModal}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Versao para impressao</DialogTitle>
            <DialogDescription>Layout profissional para entrega ao cliente.</DialogDescription>
          </DialogHeader>
          <div className="rounded-md border border-border bg-white p-6 text-black print:p-0" id="print-area">
            <div className="flex items-start justify-between border-b border-gray-300 pb-4">
              <div>
                <div className="font-display text-2xl font-bold">{printData.oficinaNome}</div>
                <div className="text-xs text-gray-600">{printData.oficinaEndereco}</div>
                <div className="text-xs text-gray-600">CNPJ: {printData.oficinaCnpj}</div>
              </div>
              <div className="text-right">
                <div className="font-display text-xl font-bold">ORCAMENTO</div>
                <div className="font-mono text-xs">{orc.number}</div>
                <div className="text-xs text-gray-600">Versao v{orc.versions.length}</div>
              </div>
            </div>
            <div className="my-4 grid grid-cols-2 gap-2 text-sm">
              <div>
                <div className="text-[10px] uppercase text-gray-500">Cliente</div>
                <div className="font-semibold">{client?.name}</div>
                <div className="text-xs">{client?.phone}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-gray-500">Veiculo</div>
                <div className="font-semibold">{vehicle ? `${vehicle.brand} ${vehicle.model}` : '—'}</div>
                <div className="font-mono text-xs">{vehicle ? formatPlaca(vehicle.plate) : ''}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-gray-500">Validade</div>
                <div>{formatDate(orc.validity)}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-gray-500">Pagamento</div>
                <div className="capitalize">{orc.paymentMethod}</div>
              </div>
            </div>
            <table className="w-full border-t border-gray-300 text-sm">
              <thead><tr className="border-b border-gray-300">
                <th className="py-1.5 text-left text-[10px] uppercase">Descricao</th>
                <th className="py-1.5 text-right text-[10px] uppercase">Qtd</th>
                <th className="py-1.5 text-right text-[10px] uppercase">Vlr Unit.</th>
                <th className="py-1.5 text-right text-[10px] uppercase">Total</th>
              </tr></thead>
              <tbody>
                {orc.items.map((it) => (
                  <tr key={it.id} className="border-b border-gray-200">
                    <td className="py-1.5">{it.description}</td>
                    <td className="py-1.5 text-right">{it.quantity}</td>
                    <td className="py-1.5 text-right">{formatBRL(it.unitPrice)}</td>
                    <td className="py-1.5 text-right">{formatBRL(it.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 flex justify-end">
              <div className="w-64 space-y-1 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatBRL(orc.subtotal)}</span></div>
                {orc.discount > 0 ? <div className="flex justify-between text-emerald-700"><span>Desconto</span><span>- {formatBRL(orc.discount)}</span></div> : null}
                <div className="flex justify-between border-t border-gray-300 pt-1 text-base font-bold">
                  <span>TOTAL</span><span>{formatBRL(orc.total)}</span>
                </div>
              </div>
            </div>
            <div className="mt-6 border-t border-gray-300 pt-3 text-[10px] text-gray-500">
              <p>Valido ate {formatDate(orc.validity)}. Aprovacao legal via IP + codigo SMS/WhatsApp (regra 6.6.4).</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPrintModal(false)}>Fechar</Button>
            <Button variant="accent" onClick={() => window.print()}><Printer className="h-4 w-4" /> Imprimir agora</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
