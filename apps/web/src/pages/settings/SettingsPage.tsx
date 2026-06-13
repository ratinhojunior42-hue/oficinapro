import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save, Building2, Cog, ShieldAlert } from 'lucide-react';
import { PageTitle } from '@/components/typography/PageTitle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { getSettings, updateSettings } from '@/services/api';
import { useThemeStore } from '@/stores/theme';
import { maskCpfCnpj, maskPhone } from '@/lib/format';

export function SettingsPage() {
  const queryClient = useQueryClient();
  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: getSettings });
  const themeMode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);

  const [oficina, setOficina] = useState(settings?.oficina);
  const [business, setBusiness] = useState(settings?.business);
  const [integrations, setIntegrations] = useState(settings?.integrations);

  useEffect(() => {
    if (settings) {
      setOficina(settings.oficina);
      setBusiness(settings.business);
      setIntegrations(settings.integrations);
    }
  }, [settings]);

  const save = useMutation({
    mutationFn: () => updateSettings({ oficina, business, integrations }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['settings'] }),
  });

  if (!settings || !oficina || !business || !integrations) {
    return <div className="text-sm text-muted-foreground">Carregando...</div>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageTitle subtitle="Dados da oficina, tema, regras e integracoes.">Configuracoes</PageTitle>

      <Tabs defaultValue="oficina">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="oficina"><Building2 className="mr-1 h-3.5 w-3.5" /> Oficina</TabsTrigger>
          <TabsTrigger value="regras"><Cog className="mr-1 h-3.5 w-3.5" /> Regras</TabsTrigger>
          <TabsTrigger value="integracoes">Integracoes</TabsTrigger>
          <TabsTrigger value="tema">Tema</TabsTrigger>
        </TabsList>

        <TabsContent value="oficina" className="mt-3">
          <Card>
            <CardHeader><CardTitle>Dados da oficina</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2"><Label>Nome</Label><Input value={oficina.name} onChange={(e) => setOficina({ ...oficina, name: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>CNPJ</Label><Input value={oficina.cnpj} onChange={(e) => setOficina({ ...oficina, cnpj: maskCpfCnpj(e.target.value) })} /></div>
              <div className="space-y-1.5"><Label>Telefone</Label><Input value={oficina.phone} onChange={(e) => setOficina({ ...oficina, phone: maskPhone(e.target.value) })} /></div>
              <div className="space-y-1.5 sm:col-span-2"><Label>E-mail</Label><Input value={oficina.email} onChange={(e) => setOficina({ ...oficina, email: e.target.value })} /></div>
              <div className="space-y-1.5 sm:col-span-2"><Label>Endereco</Label><Input value={oficina.address} onChange={(e) => setOficina({ ...oficina, address: e.target.value })} /></div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="regras" className="mt-3">
          <Card>
            <CardHeader>
              <CardTitle>Regras de negocio</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Garantia padrao (dias)</Label>
                  <Input type="number" value={business.defaultWarrantyDays} onChange={(e) => setBusiness({ ...business, defaultWarrantyDays: Number(e.target.value) })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Validade do orcamento (dias)</Label>
                  <Input type="number" value={business.validityDays} onChange={(e) => setBusiness({ ...business, validityDays: Number(e.target.value) })} />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Desconto maximo (%)</Label>
                  <Input type="number" value={business.maxDiscountPercent} onChange={(e) => setBusiness({ ...business, maxDiscountPercent: Number(e.target.value) })} />
                  <p className="text-xs text-muted-foreground">Regra 6.8: desconto so se aplica a pagamento em dinheiro.</p>
                </div>
              </div>
              <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-xs">
                <div className="mb-1 flex items-center gap-2 font-semibold text-amber-700">
                  <ShieldAlert className="h-3.5 w-3.5" /> Regras imutaveis
                </div>
                <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
                  <li>Alertas de estoque nunca bloqueiam (regra 6.6.1).</li>
                  <li>Aprovacao legal via IP + timestamp + codigo SMS/WhatsApp (regra 6.6.4).</li>
                  <li>Versionamento automatico de orcamentos pos-envio (regra 6.6.5).</li>
                  <li>Atomicidade em reducao de estoque ao concluir OS (regra 6.6.3).</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integracoes" className="mt-3">
          <Card>
            <CardHeader>
              <CardTitle>Integracoes externas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <div className="mb-1 flex items-center gap-2 font-semibold">Evolution API (WhatsApp)</div>
                <p className="mb-2 text-xs text-muted-foreground">Placeholder - a integracao sera feita no BFF. O front-end nao conversa direto com a Evolution API.</p>
                <div className="space-y-1.5">
                  <Label>URL</Label>
                  <Input value={integrations.evolutionApiUrl} onChange={(e) => setIntegrations({ ...integrations, evolutionApiUrl: e.target.value })} placeholder="https://api.seuservidor.com" />
                </div>
                <div className="mt-2 space-y-1.5">
                  <Label>API Key</Label>
                  <Input type="password" value={integrations.evolutionApiKey} onChange={(e) => setIntegrations({ ...integrations, evolutionApiKey: e.target.value })} placeholder="(definir no .env)" />
                </div>
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <div className="mb-1 flex items-center gap-2 font-semibold">Anthropic (Claude)</div>
                <p className="mb-2 text-xs text-muted-foreground">Placeholder - chamada feita no BFF, nunca no front.</p>
                <div className="space-y-1.5">
                  <Label>API Key</Label>
                  <Input type="password" value={integrations.anthropicKey} onChange={(e) => setIntegrations({ ...integrations, anthropicKey: e.target.value })} placeholder="sk-ant-..." />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tema" className="mt-3">
          <Card>
            <CardHeader>
              <CardTitle>Aparencia</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">Selecione o modo de tema. "Sistema" segue o seu sistema operacional.</p>
              <div className="grid grid-cols-3 gap-2">
                {(['light', 'dark', 'system'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    className={`rounded-md border p-3 text-sm transition-colors ${themeMode === m ? 'border-amber-500 bg-amber-500/10' : 'border-border hover:border-amber-500/40'}`}
                  >
                    <div className="font-semibold capitalize">{m === 'light' ? 'Claro' : m === 'dark' ? 'Escuro' : 'Sistema'}</div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end">
        <Button variant="accent" onClick={() => save.mutate()} disabled={save.isPending}>
          <Save className="h-4 w-4" /> {save.isPending ? 'Salvando...' : 'Salvar alteracoes'}
        </Button>
      </div>
    </div>
  );
}
