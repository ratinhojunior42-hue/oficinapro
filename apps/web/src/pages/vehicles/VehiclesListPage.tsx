import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Car, Trash2, History } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { listVehicles, listClients, createVehicle, deleteVehicle } from '@/services/api';
import { formatPlaca } from '@/lib/format';

export function VehiclesListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: vehicles, isLoading } = useQuery({ queryKey: ['vehicles'], queryFn: listVehicles });
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: listClients });
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    if (!vehicles) return [];
    if (!search) return vehicles;
    const q = search.toLowerCase();
    return vehicles.filter((v) => `${v.plate} ${v.brand} ${v.model}`.toLowerCase().includes(q));
  }, [vehicles, search]);

  const del = useMutation({
    mutationFn: (id: string) => deleteVehicle(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles'] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageTitle subtitle="Veiculos com rastreabilidade historica.">Veiculos</PageTitle>
        <Dialog open={creating} onOpenChange={setCreating}>
          <DialogTrigger asChild>
            <Button variant="accent"><Plus className="h-4 w-4" /> Novo veiculo</Button>
          </DialogTrigger>
          <VehicleFormDialog clients={clients ?? []} onClose={() => setCreating(false)} />
        </Dialog>
      </div>

      <Card className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar por placa, marca, modelo..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={<Car className="h-10 w-10" />} title="Nenhum veiculo" />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Placa</TableHead>
                <TableHead>Marca / Modelo</TableHead>
                <TableHead>Ano</TableHead>
                <TableHead>Proprietario atual</TableHead>
                <TableHead>KM</TableHead>
                <TableHead>Historico</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((v) => {
                const owner = clients?.find((c) => c.id === v.currentOwnerId);
                return (
                  <TableRow key={v.id} className="cursor-pointer" onClick={() => navigate(`/veiculos/${v.id}`)}>
                    <TableCell className="font-mono">{formatPlaca(v.plate)}</TableCell>
                    <TableCell className="font-medium">{v.brand} {v.model}</TableCell>
                    <TableCell>{v.year}</TableCell>
                    <TableCell>{owner?.name ?? '—'}</TableCell>
                    <TableCell className="font-mono text-xs">{v.km.toLocaleString('pt-BR')}</TableCell>
                    <TableCell>
                      {v.ownershipHistory.length > 1 ? (
                        <Badge variant="info" className="gap-1"><History className="h-3 w-3" /> {v.ownershipHistory.length} donos</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">1 dono</span>
                      )}
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Button size="icon" variant="ghost" onClick={() => { if (confirm(`Excluir veiculo ${formatPlaca(v.plate)}?`)) del.mutate(v.id); }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}

function VehicleFormDialog({ clients, onClose }: { clients: { id: string; name: string }[]; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [plate, setPlate] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [color, setColor] = useState('');
  const [km, setKm] = useState('0');
  const [ownerId, setOwnerId] = useState('');
  const [notes, setNotes] = useState('');

  const save = useMutation({
    mutationFn: () => {
      const owner = clients.find((c) => c.id === ownerId);
      if (!owner) throw new Error('Proprietario obrigatorio');
      return createVehicle({
        plate: plate.toUpperCase().replace(/[^A-Z0-9]/g, ''),
        brand, model, year, color, km: Number(km) || 0,
        currentOwnerId: ownerId,
        ownerId,
        ownerName: owner.name,
        notes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      onClose();
    },
  });

  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Novo veiculo</DialogTitle></DialogHeader>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label>Placa</Label><Input value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} placeholder="ABC1D23" maxLength={7} /></div>
        <div className="space-y-1.5"><Label>Marca</Label><Input value={brand} onChange={(e) => setBrand(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Modelo</Label><Input value={model} onChange={(e) => setModel(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Ano</Label><Input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} /></div>
        <div className="space-y-1.5"><Label>Cor</Label><Input value={color} onChange={(e) => setColor(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>KM</Label><Input type="number" value={km} onChange={(e) => setKm(e.target.value)} /></div>
        <div className="sm:col-span-2 space-y-1.5">
          <Label>Proprietario</Label>
          <Select value={ownerId} onValueChange={setOwnerId}>
            <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
            <SelectContent>{clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2 space-y-1.5"><Label>Observacoes</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} /></div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
        <Button variant="accent" onClick={() => save.mutate()} disabled={!plate || !brand || !model || !ownerId || save.isPending}>
          {save.isPending ? 'Salvando...' : 'Salvar'}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
