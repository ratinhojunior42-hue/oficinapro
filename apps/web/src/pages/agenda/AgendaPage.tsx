import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus, Calendar, Clock, User as UserIcon } from 'lucide-react';
import { addDays, format, isSameDay, startOfWeek } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { listAgenda, listClients, listVehicles, listUsers, createAgendaEvent } from '@/services/api';
import type { AgendaEvent } from '@/types/domain';

const HOURS = Array.from({ length: 12 }, (_, i) => i + 7); // 7h - 18h

export function AgendaPage() {
  const { data: events } = useQuery({ queryKey: ['agenda'], queryFn: listAgenda });
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: listClients });
  const { data: vehicles } = useQuery({ queryKey: ['vehicles'], queryFn: listVehicles });
  const { data: users } = useQuery({ queryKey: ['users'], queryFn: listUsers });
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [view, setView] = useState<'week' | 'day'>('week');
  const [creating, setCreating] = useState(false);
  const [selectedDate] = useState(new Date());

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const daysToShow = view === 'week' ? weekDays : [selectedDate];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageTitle subtitle="Visualizacao semanal ou diaria de servicos agendados.">Agenda</PageTitle>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-md border border-border p-1">
            <Button size="sm" variant={view === 'day' ? 'default' : 'ghost'} onClick={() => setView('day')}>Dia</Button>
            <Button size="sm" variant={view === 'week' ? 'default' : 'ghost'} onClick={() => setView('week')}>Semana</Button>
          </div>
          <Button variant="ghost" size="icon" onClick={() => {
            const d = new Date(weekStart); d.setDate(d.getDate() - (view === 'week' ? 7 : 1));
            setWeekStart(view === 'week' ? startOfWeek(d, { weekStartsOn: 1 }) : d);
          }}><ChevronLeft className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => {
            const d = new Date(weekStart); d.setDate(d.getDate() + (view === 'week' ? 7 : 1));
            setWeekStart(view === 'week' ? startOfWeek(d, { weekStartsOn: 1 }) : d);
          }}><ChevronRight className="h-4 w-4" /></Button>
          <Button variant="accent" onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> Agendar</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4" />
            {view === 'week'
              ? `${format(weekDays[0]!, 'dd MMM', { locale: ptBR })} - ${format(weekDays[6]!, 'dd MMM yyyy', { locale: ptBR })}`
              : format(selectedDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`grid gap-2 ${view === 'week' ? 'grid-cols-7' : 'grid-cols-1'}`}>
            {daysToShow.map((day) => {
              const dayEvents = events?.filter((e) => isSameDay(new Date(e.start), day)) ?? [];
              return (
                <div key={day.toISOString()} className="min-h-[200px] rounded-md border border-border bg-card">
                  <div className="border-b border-border p-2 text-center">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {format(day, 'EEE', { locale: ptBR })}
                    </div>
                    <div className={`font-display text-lg font-bold ${isSameDay(day, new Date()) ? 'text-amber-600' : ''}`}>
                      {format(day, 'dd')}
                    </div>
                  </div>
                  <div className="space-y-1 p-1.5">
                    {dayEvents.length === 0 ? (
                      <div className="py-3 text-center text-[10px] text-muted-foreground">Vazio</div>
                    ) : (
                      dayEvents.map((ev) => (
                        <EventBlock key={ev.id} event={ev} />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {view === 'week' ? (
            <div className="mt-4 overflow-x-auto rounded-md border border-border">
              <table className="w-full text-xs">
                <thead className="bg-muted/30">
                  <tr>
                    <th className="w-16 border-r border-border p-2 text-left">Hora</th>
                    {daysToShow.map((d) => (
                      <th key={d.toISOString()} className="border-r border-border p-2 text-left last:border-r-0">
                        {format(d, 'EEE dd/MM', { locale: ptBR })}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HOURS.map((h) => (
                    <tr key={h} className="border-t border-border">
                      <td className="border-r border-border p-2 font-mono text-muted-foreground">{String(h).padStart(2, '0')}:00</td>
                      {daysToShow.map((d) => {
                        const cellEvents = events?.filter((e) => isSameDay(new Date(e.start), d) && new Date(e.start).getHours() === h) ?? [];
                        return (
                          <td key={d.toISOString() + h} className="min-h-[40px] border-r border-border p-1 last:border-r-0 align-top">
                            {cellEvents.map((ev) => (
                              <div key={ev.id} className="rounded bg-amber-500/20 p-1 text-[10px]">
                                <div className="font-semibold">{ev.title}</div>
                                <div className="text-muted-foreground">{ev.mechanicName}</div>
                              </div>
                            ))}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Dialog open={creating} onOpenChange={setCreating}>
        <EventFormDialog
          clients={clients ?? []}
          vehicles={vehicles ?? []}
          users={users ?? []}
          onClose={() => setCreating(false)}
        />
      </Dialog>
    </div>
  );
}

function EventBlock({ event }: { event: AgendaEvent }) {
  return (
    <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-1.5 text-[10px]">
      <div className="font-semibold leading-tight">{event.title}</div>
      <div className="mt-0.5 flex items-center gap-1 text-muted-foreground">
        <Clock className="h-2.5 w-2.5" />
        {new Date(event.start).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
      </div>
      <div className="flex items-center gap-1 text-muted-foreground">
        <UserIcon className="h-2.5 w-2.5" />
        {event.mechanicName}
      </div>
    </div>
  );
}

function EventFormDialog({
  clients, vehicles, users, onClose,
}: { clients: { id: string; name: string }[]; vehicles: { id: string; plate: string; currentOwnerId: string }[]; users: { id: string; name: string; active: boolean }[]; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [clientId, setClientId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [mechanicId, setMechanicId] = useState(users[0]?.id ?? '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]!);
  const [startTime, setStartTime] = useState('09:00');
  const [duration, setDuration] = useState('60');

  const clientVehicles = vehicles.filter((v) => v.currentOwnerId === clientId);
  const activeUsers = users.filter((u) => u.active);

  const save = useMutation({
    mutationFn: () => {
      const mech = users.find((u) => u.id === mechanicId);
      if (!mech) throw new Error('Mecanico obrigatorio');
      const start = new Date(`${date}T${startTime}:00`);
      const end = new Date(start.getTime() + Number(duration) * 60_000);
      return createAgendaEvent({
        title, clientId, vehicleId,
        start: start.toISOString(), end: end.toISOString(),
        mechanicId, mechanicName: mech.name,
        status: 'agendado', notes: '',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agenda'] });
      onClose();
    },
  });

  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Novo agendamento</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <div className="space-y-1.5"><Label>Titulo</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Troca de oleo" /></div>
        <div className="space-y-1.5">
          <Label>Cliente</Label>
          <Select value={clientId} onValueChange={setClientId}>
            <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
            <SelectContent>{clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Veiculo</Label>
          <Select value={vehicleId} onValueChange={setVehicleId} disabled={!clientId}>
            <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
            <SelectContent>
              {clientVehicles.map((v) => <SelectItem key={v.id} value={v.id}>{v.plate}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-1.5"><Label>Data</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Hora</Label><Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Duracao (min)</Label><Input type="number" value={duration} onChange={(e) => setDuration(e.target.value)} /></div>
        </div>
        <div className="space-y-1.5">
          <Label>Mecanico</Label>
          <Select value={mechanicId} onValueChange={setMechanicId}>
            <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
            <SelectContent>{activeUsers.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
        <Button variant="accent" onClick={() => save.mutate()} disabled={!title || !clientId || !vehicleId || save.isPending}>
          {save.isPending ? 'Salvando...' : 'Agendar'}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
