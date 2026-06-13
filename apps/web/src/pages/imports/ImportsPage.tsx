import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload, CheckCircle2, AlertTriangle, XCircle, Sparkles } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { listImports, createImportLog } from '@/services/api';
import { formatDateTime } from '@/lib/format';
import { useAuthStore } from '@/stores/auth';

export function ImportsPage() {
  const queryClient = useQueryClient();
  const session = useAuthStore((s) => s.session);
  const { data: imports } = useQuery({ queryKey: ['imports'], queryFn: listImports });

  const [source, setSource] = useState<'caderno' | 'csv' | 'manual'>('caderno');
  const [fileName, setFileName] = useState('');
  const [rawText, setRawText] = useState('');
  const [parsedPreview, setParsedPreview] = useState<Array<{ type: 'cliente' | 'veiculo' | 'os' | 'peca'; label: string; success: boolean }> | null>(null);
  const [processing, setProcessing] = useState(false);

  const create = useMutation({
    mutationFn: () => createImportLog({
      source,
      fileName: fileName || `${source}-${Date.now()}.txt`,
      rawText,
      parsedItems: parsedPreview ?? [],
      status: parsedPreview?.some((p) => !p.success) ? 'parcial' : 'sucesso',
      userId: session!.user.id,
      userName: session!.user.name,
      durationMs: 800,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imports'] });
      setRawText(''); setFileName(''); setParsedPreview(null);
    },
  });

  /**
   * Simula o processamento IA do caderno. Em producao isso vai para o BFF
   * (que chama Anthropic Haiku/Sonnet).
   */
  const simulateParse = () => {
    if (!rawText) return;
    setProcessing(true);
    setTimeout(() => {
      const items: Array<{ type: 'cliente' | 'veiculo' | 'os' | 'peca'; label: string; success: boolean }> = [];
      const text = rawText.toLowerCase();

      // Heuristica simples para demo
      const nameMatch = text.match(/cliente\s*:?\s*([a-z]+(?:\s+[a-z]+)?)/i);
      if (nameMatch) items.push({ type: 'cliente', label: nameMatch[1]!, success: true });
      const plateMatch = text.match(/([a-z]{3}\d[a-z]\d{2}|[a-z]{3}\d{4})/i);
      if (plateMatch) items.push({ type: 'veiculo', label: plateMatch[0]!.toUpperCase(), success: true });
      if (/troca|oleo|revisao/.test(text)) items.push({ type: 'os', label: 'Servico identificado', success: true });
      if (/pneu|filtro|pastilha|peca/.test(text)) items.push({ type: 'peca', label: 'Pecas mencionadas', success: true });

      if (items.length === 0) {
        items.push({ type: 'cliente', label: 'Nenhum item reconhecido', success: false });
      }

      setParsedPreview(items);
      setProcessing(false);
    }, 800);
  };

  return (
    <div className="space-y-4">
      <PageTitle subtitle="Registro de importacoes via caderno (texto livre) e CSV.">Historico de Importacoes</PageTitle>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" />
            Importar de caderno (IA)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Cole suas anotacoes em texto livre. O sistema identifica clientes, veiculos e servicos.
            Em producao isso delega ao MecânicoOS (Claude Haiku/Sonnet).
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Origem</Label>
              <Select value={source} onValueChange={(v) => setSource(v as 'caderno' | 'csv' | 'manual')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="caderno">Caderno (texto livre)</SelectItem>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="manual">Manual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Nome do arquivo (opcional)</Label>
              <Input value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="anotacoes_segunda.txt" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Conteudo</Label>
            <Textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={5}
              placeholder="Ex: Cliente: Carlos Silva, fone 11 98765-4321, Toyota Corolla prata ABC1D23, troca de oleo agendada pra quarta as 14h"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={simulateParse} disabled={!rawText || processing}>
              <Sparkles className="h-4 w-4" /> {processing ? 'Processando...' : 'Processar com IA'}
            </Button>
            {parsedPreview ? (
              <Button variant="accent" onClick={() => create.mutate()} disabled={create.isPending}>
                <Upload className="h-4 w-4" /> Salvar no historico
              </Button>
            ) : null}
          </div>

          {parsedPreview ? (
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Itens identificados</div>
              <ul className="space-y-1">
                {parsedPreview.map((it, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    {it.success ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />}
                    <span className="text-xs text-muted-foreground">[{it.type}]</span>
                    <span>{it.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historico</CardTitle>
        </CardHeader>
        <CardContent>
          {imports?.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma importacao registrada.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead>Arquivo</TableHead>
                  <TableHead>Itens</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Usuario</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {imports?.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell className="text-xs">{formatDateTime(i.createdAt)}</TableCell>
                    <TableCell><Badge variant="muted">{i.source}</Badge></TableCell>
                    <TableCell className="text-xs font-mono">{i.fileName}</TableCell>
                    <TableCell className="text-xs">{i.parsedItems.length} itens</TableCell>
                    <TableCell>
                      {i.status === 'sucesso' ? <Badge variant="success" className="gap-1"><CheckCircle2 className="h-3 w-3" /> Sucesso</Badge> :
                       i.status === 'parcial' ? <Badge variant="warning" className="gap-1"><AlertTriangle className="h-3 w-3" /> Parcial</Badge> :
                       <Badge variant="destructive" className="gap-1"><XCircle className="h-3 w-3" /> Erro</Badge>}
                    </TableCell>
                    <TableCell className="text-xs">{i.userName}</TableCell>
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
