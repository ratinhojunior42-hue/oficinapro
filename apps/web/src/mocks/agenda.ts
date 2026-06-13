import type { AgendaEvent } from '@/types/domain';

const hoursAhead = (h: number) => new Date(Date.now() + h * 3600000).toISOString();

export const seedAgenda: AgendaEvent[] = [
  { id: 'a1', title: 'Troca de oleo - Nivus', clientId: 'c3', vehicleId: 'v3', osId: 'os3', start: hoursAhead(2), end: hoursAhead(3), mechanicId: 'u3', mechanicName: 'Joao Pereira', status: 'confirmado', notes: 'Cliente prefere pela manha.' },
  { id: 'a2', title: 'Revisao - Tracker', clientId: 'c8', vehicleId: 'v8', start: hoursAhead(5), end: hoursAhead(7), mechanicId: 'u2', mechanicName: 'Camila Santos', status: 'agendado', notes: '' },
  { id: 'a3', title: 'Diagnostico - Toro', clientId: 'c4', vehicleId: 'v4', osId: 'os5', start: hoursAhead(24), end: hoursAhead(26), mechanicId: 'u2', mechanicName: 'Camila Santos', status: 'confirmado', notes: 'Aguardando chegada da bandeija.' },
  { id: 'a4', title: 'Alinhamento - Corolla', clientId: 'c1', vehicleId: 'v1', osId: 'os4', start: hoursAhead(28), end: hoursAhead(29), mechanicId: 'u3', mechanicName: 'Joao Pereira', status: 'em_andamento', notes: '' },
  { id: 'a5', title: 'Revisao - Civic', clientId: 'c2', vehicleId: 'v2', start: hoursAhead(48), end: hoursAhead(50), mechanicId: 'u2', mechanicName: 'Camila Santos', status: 'agendado', notes: 'Confirmar com cliente.' },
  { id: 'a6', title: 'Inspecao pre-viagem - Ranger', clientId: 'c1', vehicleId: 'v9', start: hoursAhead(72), end: hoursAhead(73), mechanicId: 'u3', mechanicName: 'Joao Pereira', status: 'agendado', notes: '' },
];
