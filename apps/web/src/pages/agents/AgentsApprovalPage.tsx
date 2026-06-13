import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageTitle } from '@/components/typography/PageTitle';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bot, CheckCircle2, XCircle, AlertTriangle, Clock, RefreshCw, Scan } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { bff, apiConfig } from '@/lib/api-client';

type AgenteSlug = 'agente_conflitos' | 'agente_cobranca' | 'agente_orcamentos' | 'agente_estoque';
type ApprovalStatus = 'pendente' | 'aprovado' | 'rejeitado' | 'expirado';

interface ApprovalItem {
  id: string;
  agente: AgenteSlug;
  acao: string;
  payload: {
    conflitoId?: string;
    osId?: string;
    orcamentoId?: string;
    pecaId?: string;
    tipo?: string;
    severidade?: 'baixa' | 'media' | 'alta';
    diasAtraso?: number;
    quantidadeSugerida?: number;
    sugestao?: { acao: string; justificativa: string };
  };
  status: ApprovalStatus;
  createdAt: string;
}

// Mocks — usados quando o BFF não está conectado (VITE_BFF_URL não configurado)
const MOCK_APPROVALS: ApprovalItem[] = [
  {
    id: 'apr1',
    agente: 'agente_conflitos',
    acao: 'reagendar',
    payload: {
      conflitoId: 'ag1',
      tipo: 'overlap_mecanico',
      severidade: 'alta',
      sugestao: { acao: 'reagendar', justificativa: 'Mecânico já tem atendimento neste horário.' },
    },
    status: 'pendente',
    createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
  },
  {
    id: 'apr2',
    agente: 'agente_cobranca',
    acao: 'enviar_lembrete',
    payload: {
      osId: 'os1',
      diasAtraso: 18,
      severidade: 'media',
      sugestao: { acao: 'enviar_lembrete', justificativa: 'OS concluída há 18 dias sem pagamento.' },
    },
    status: 'pendente',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
  {
    id: 'apr3',
    agente: 'agente_cobranca',
    acao: 'marcar_inadimplente',
    payload: {
      osId: 'os2',
      diasAtraso: 45,
      severidade: 'alta',
      sugestao: { acao: 'marcar_inadimplente', justificativa: 'OS concluída há 45 dias sem pagamento.' },
    },
    status: 'pendente',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: 'apr4',
    agente: 'agente_estoque',
    acao: 'comprar_pecas',
    payload: {
      pecaId: 'p1',
      quantidadeSugerida: 25,
      severidade: 'media',
      sugestao: { acao: 'comprar_pecas', justificativa: 'Peça abaixo do mínimo (5/10) e ruptura em 5 dias.' },
    },
    status: 'pendente',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
  },
  {
    id: 'apr5',
    agente: 'agente_orcamentos',
    acao: 'criar_orcamento',
    payload: {
      sugestao: { acao: 'criar_orcamento', justificativa: 'Orçamento gerado a partir do texto livre enviado pelo atendente.' },
    },
    status: 'pendente',
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
];

const AGENTE_LABEL: Record<AgenteSlug, string> = {
  agente_conflitos: 'Conflitos de Agenda',
  agente_cobranca: 'Cobrança',
  agente_orcamentos: 'Orçamentos (IA)',
  agente_estoque: 'Estoque / Reposição',
};

const ACAO_LABEL: Record<string, string> = {
  reagendar: 'Reagendar',
  reatribuir_mecanico: 'Reatribuir mecânico',
  comprar_pecas: 'Comprar peças',
  cancelar: 'Cancelar',
  notificar_cliente: 'Notificar cliente',
  enviar_lembrete: 'Enviar lembrete',
  marcar_inadimplente: 'Marcar inadimplente',
  criar_orcamento: 'Criar orçamento',
};

const SEVERIDADE_COR: Record<string, string> = {
  alta: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
  media: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
  baixa: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
};

export function AgentsApprovalPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'pendente' | 'todos'>('pendente');

  const { data: items = MOCK_APPROVALS, isFetching } = useQuery<ApprovalItem[]>({
    queryKey: ['approvals', filter],
    queryFn: async () => {
      if (apiConfig.useMock) {
        await new Promise((r) => setTimeout(r, 200));
        return filter === 'pendente' ? MOCK_APPROVALS.filter((i) => i.status === 'pendente') : MOCK_APPROVALS;
      }
      return bff.agents.approvalQueue.list(filter === 'pendente' ? 'pendente' : undefined) as Promise<ApprovalItem[]>;
    },
  });

  const decidir = useMutation({
    mutationFn: async ({ id, decisao }: { id: string; decisao: 'aprovado' | 'rejeitado' }) => {
      if (apiConfig.useMock) {
        await new Promise((r) => setTimeout(r, 300));
        const item = MOCK_APPROVALS.find((i) => i.id === id);
        if (item) item.status = decisao;
        return { id, decisao };
      }
      return bff.agents.approvalQueue.decidir(id, decisao);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['approvals'] }),
  });

  const scanConflitos = useMutation({
    mutationFn: () => bff.agents.conflitos.scan(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['approvals'] }),
  });
  const scanCobranca = useMutation({
    mutationFn: () => bff.agents.cobranca.scan(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['approvals'] }),
  });
  const scanEstoque = useMutation({
    mutationFn: () => bff.agents.estoque.scan(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['approvals'] }),
  });

  const stats = useMemo(() => {
    const total = items.length;
    const alta = items.filter((i) => i.payload.severidade === 'alta').length;
    return { total, alta };
  }, [items]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <PageTitle>Fila de Aprovações do MecânicoOS</PageTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Sugestões geradas pelos agentes de IA. Revise, aprove ou rejeite cada ação.
            {apiConfig.useMock && (
              <span className="ml-2 inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                Modo mock — conecte o BFF via VITE_BFF_URL
              </span>
            )}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => queryClient.invalidateQueries({ queryKey: ['approvals'] })}
          disabled={isFetching}
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard label="Pendentes" value={stats.total} icon={<Clock className="h-4 w-4" />} />
        <KpiCard label="Alta severidade" value={stats.alta} icon={<AlertTriangle className="h-4 w-4" />} accent="text-red-500" />
        <KpiCard
          label="Escanear agentes"
          value="3"
          icon={<Scan className="h-4 w-4" />}
          action={
            <div className="flex flex-col gap-1">
              <Button size="sm" variant="outline" onClick={() => scanConflitos.mutate()} disabled={scanConflitos.isPending}>
                Conflitos
              </Button>
              <Button size="sm" variant="outline" onClick={() => scanCobranca.mutate()} disabled={scanCobranca.isPending}>
                Cobrança
              </Button>
              <Button size="sm" variant="outline" onClick={() => scanEstoque.mutate()} disabled={scanEstoque.isPending}>
                Estoque
              </Button>
            </div>
          }
        />
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant={filter === 'pendente' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('pendente')}
        >
          Pendentes
        </Button>
        <Button
          variant={filter === 'todos' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('todos')}
        >
          Todos
        </Button>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle2 className="h-12 w-12 mx-auto text-green-500 mb-3" />
            <p className="text-sm text-muted-foreground">Nenhuma sugestão pendente no momento.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Bot className="h-4 w-4 text-amber-500" />
                      {AGENTE_LABEL[item.agente] ?? item.agente}
                    </CardTitle>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true, locale: ptBR })}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.payload.severidade && (
                      <Badge className={SEVERIDADE_COR[item.payload.severidade]}>
                        {item.payload.severidade}
                      </Badge>
                    )}
                    <Badge variant={item.status === 'pendente' ? 'outline' : 'secondary'}>
                      {item.status}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm font-medium">
                    Ação proposta: <span className="text-amber-600 dark:text-amber-400">{ACAO_LABEL[item.acao] ?? item.acao}</span>
                  </p>
                  {item.payload.sugestao?.justificativa && (
                    <p className="text-sm text-muted-foreground">
                      💡 {item.payload.sugestao.justificativa}
                    </p>
                  )}
                  {item.payload.diasAtraso !== undefined && (
                    <p className="text-xs text-muted-foreground">Dias de atraso: {item.payload.diasAtraso}</p>
                  )}
                  {item.payload.quantidadeSugerida !== undefined && (
                    <p className="text-xs text-muted-foreground">Quantidade sugerida: {item.payload.quantidadeSugerida}</p>
                  )}

                  {item.status === 'pendente' && (
                    <div className="flex gap-2 pt-2">
                      <Button
                        size="sm"
                        onClick={() => decidir.mutate({ id: item.id, decisao: 'aprovado' })}
                        disabled={decidir.isPending}
                      >
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        Aprovar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => decidir.mutate({ id: item.id, decisao: 'rejeitado' })}
                        disabled={decidir.isPending}
                      >
                        <XCircle className="mr-2 h-4 w-4" />
                        Rejeitar
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  accent?: string;
  action?: React.ReactNode;
}
function KpiCard({ label, value, icon, accent, action }: KpiCardProps) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className={`text-3xl font-bold mt-1 ${accent ?? ''}`}>{value}</p>
          </div>
          <div className={accent ?? 'text-muted-foreground'}>{icon}</div>
        </div>
        {action && <div className="mt-3">{action}</div>}
      </CardContent>
    </Card>
  );
}
