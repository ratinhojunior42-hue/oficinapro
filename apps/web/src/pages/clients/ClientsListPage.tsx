import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Users, Edit, Trash2, ShieldCheck, ShieldOff } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { listClients, createClient, deleteClient, updateClient } from '@/services/api';
import { maskCpfCnpj, maskPhone, formatDate } from '@/lib/format';
import type { Client } from '@/types/domain';

export function ClientsListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: clients, isLoading } = useQuery({ queryKey: ['clients'], queryFn: listClients });
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Client | null>(null);
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    if (!clients) return [];
    if (!search) return clients;
    const q = search.toLowerCase();
    return clients.filter((c) => `${c.name} ${c.cpfCnpj} ${c.phone} ${c.email}`.toLowerCase().includes(q));
  }, [clients, search]);

  const del = useMutation({
    mutationFn: (id: string) => deleteClient(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageTitle subtitle="Cadastro de clientes com flags LGPD.">Clientes</PageTitle>
        <Dialog open={creating} onOpenChange={setCreating}>
          <DialogTrigger asChild>
            <Button variant="accent"><Plus className="h-4 w-4" /> Novo cliente</Button>
          </DialogTrigger>
          <ClientFormDialog onClose={() => setCreating(false)} />
        </Dialog>
      </div>

      <Card className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar por nome, CPF/CNPJ, telefone..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={<Users className="h-10 w-10" />} title="Nenhum cliente" description="Cadastre seu primeiro cliente." />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>CPF/CNPJ</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>LGPD</TableHead>
                <TableHead>Cadastrado em</TableHead>
                <TableHead className="w-32" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => {
                const hasConsent = c.lgpd.communications;
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <button className="text-left font-medium hover:underline" onClick={() => navigate(`/clientes/${c.id}`)}>
                        {c.name}
                      </button>
                      <div className="text-xs text-muted-foreground">{c.email}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{c.cpfCnpj}</TableCell>
                    <TableCell>{c.phone}</TableCell>
                    <TableCell>
                      {hasConsent ? (
                        <Badge variant="success" className="gap-1"><ShieldCheck className="h-3 w-3" /> Sim</Badge>
                      ) : (
                        <Badge variant="muted" className="gap-1"><ShieldOff className="h-3 w-3" /> Pendente</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{formatDate(c.createdAt)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="ghost" onClick={() => setEditing(c)}><Edit className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="ghost" onClick={() => { if (confirm(`Excluir ${c.name}?`)) del.mutate(c.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        {editing ? <ClientFormDialog client={editing} onClose={() => setEditing(null)} /> : null}
      </Dialog>
    </div>
  );
}

function ClientFormDialog({ client, onClose }: { client?: Client; onClose: () => void }) {
  const queryClient = useQueryClient();
  const isEdit = !!client;
  const [name, setName] = useState(client?.name ?? '');
  const [type, setType] = useState<'PF' | 'PJ'>(client?.type ?? 'PF');
  const [cpfCnpj, setCpfCnpj] = useState(client?.cpfCnpj ?? '');
  const [phone, setPhone] = useState(client?.phone ?? '');
  const [email, setEmail] = useState(client?.email ?? '');
  const [address, setAddress] = useState(client?.address ?? '');
  const [notes, setNotes] = useState(client?.notes ?? '');
  const [marketing, setMarketing] = useState(client?.lgpd.marketing ?? false);
  const [dataSharing, setDataSharing] = useState(client?.lgpd.dataSharing ?? false);
  const [communications, setCommunications] = useState(client?.lgpd.communications ?? true);

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name, type, cpfCnpj, phone, email, address, notes,
        lgpd: { marketing, dataSharing, communications, consentedAt: new Date().toISOString() },
      };
      return isEdit ? updateClient(client!.id, payload) : createClient(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      onClose();
    },
  });

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{isEdit ? 'Editar cliente' : 'Novo cliente'}</DialogTitle>
      </DialogHeader>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2 space-y-1.5">
          <Label>Nome</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Tipo</Label>
          <Select value={type} onValueChange={(v) => setType(v as 'PF' | 'PJ')}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="PF">Pessoa Fisica</SelectItem>
              <SelectItem value="PJ">Pessoa Juridica</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>CPF / CNPJ</Label>
          <Input value={cpfCnpj} onChange={(e) => setCpfCnpj(maskCpfCnpj(e.target.value))} />
        </div>
        <div className="space-y-1.5">
          <Label>Telefone</Label>
          <Input value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} />
        </div>
        <div className="space-y-1.5">
          <Label>E-mail</Label>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="sm:col-span-2 space-y-1.5">
          <Label>Endereco</Label>
          <Input value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>
        <div className="sm:col-span-2 space-y-1.5">
          <Label>Observacoes</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        </div>
        <div className="sm:col-span-2 space-y-2 rounded-md border border-border bg-muted/30 p-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Consentimento LGPD</div>
          <div className="flex items-center gap-2">
            <Checkbox id="mkt" checked={marketing} onCheckedChange={(v) => setMarketing(!!v)} />
            <Label htmlFor="mkt" className="cursor-pointer text-sm font-normal">Receber marketing</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="ds" checked={dataSharing} onCheckedChange={(v) => setDataSharing(!!v)} />
            <Label htmlFor="ds" className="cursor-pointer text-sm font-normal">Compartilhamento de dados</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="com" checked={communications} onCheckedChange={(v) => setCommunications(!!v)} />
            <Label htmlFor="com" className="cursor-pointer text-sm font-normal">Comunicacoes transacionais</Label>
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
        <Button variant="accent" onClick={() => save.mutate()} disabled={!name || save.isPending}>
          {save.isPending ? 'Salvando...' : 'Salvar'}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
