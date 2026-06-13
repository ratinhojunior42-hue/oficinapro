import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import {
  LayoutDashboard, ClipboardList, Users, Car, Package, Wallet,
  BarChart3, Calendar, Settings, FileText, UserCog, ScrollText,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useCommandStore } from '@/stores/command';
import { useAuthStore } from '@/stores/auth';

interface NavEntry {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
  group: string;
}

const entries: NavEntry[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, group: 'Geral' },
  { label: 'Ordens de Servico', to: '/ordens', icon: ClipboardList, group: 'Operacao' },
  { label: 'Nova OS', to: '/ordens/nova', icon: ClipboardList, group: 'Operacao' },
  { label: 'Clientes', to: '/clientes', icon: Users, group: 'Cadastros' },
  { label: 'Veiculos', to: '/veiculos', icon: Car, group: 'Cadastros' },
  { label: 'Estoque', to: '/estoque', icon: Package, group: 'Operacao' },
  { label: 'Orcamentos', to: '/orcamentos', icon: FileText, group: 'Operacao' },
  { label: 'Gerar Orcamento', to: '/orcamentos/novo', icon: FileText, group: 'Operacao' },
  { label: 'Financeiro', to: '/financeiro', icon: Wallet, group: 'Gestao', adminOnly: true },
  { label: 'Agenda', to: '/agenda', icon: Calendar, group: 'Operacao' },
  { label: 'Relatorios', to: '/relatorios', icon: BarChart3, group: 'Gestao', adminOnly: true },
  { label: 'Importacoes', to: '/importacoes', icon: ScrollText, group: 'Gestao' },
  { label: 'Usuarios', to: '/usuarios', icon: UserCog, group: 'Admin', adminOnly: true },
  { label: 'Configuracoes', to: '/configuracoes', icon: Settings, group: 'Admin', adminOnly: true },
];

export function CommandPalette() {
  const open = useCommandStore((s) => s.open);
  const setOpen = useCommandStore((s) => s.setOpen);
  const navigate = useNavigate();
  const isAdmin = useAuthStore((s) => s.session?.profile === 'admin');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
      if (e.key === 'Escape' && open) setOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const filtered = entries.filter((e) => isAdmin || !e.adminOnly);
  const groups = Array.from(new Set(filtered.map((e) => e.group)));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-xl p-0 overflow-hidden" aria-describedby={undefined}>
        <DialogTitle className="sr-only">Paleta de comandos</DialogTitle>
        <Command label="Paleta de comandos" className="flex flex-col">
          <div className="flex items-center border-b border-border px-3">
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="Buscar modulo ou acao..."
              className="flex h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-sm text-muted-foreground">Nenhum resultado.</Command.Empty>
            {groups.map((g) => (
              <Command.Group key={g} heading={g} className="mb-2">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  {g}
                </div>
                {filtered
                  .filter((e) => e.group === g)
                  .map((e) => {
                    const Icon = e.icon;
                    return (
                      <Command.Item
                        key={e.to}
                        value={`${e.label} ${e.to}`}
                        onSelect={() => {
                          setOpen(false);
                          navigate(e.to);
                        }}
                        className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm aria-selected:bg-amber-500/10 aria-selected:text-amber-700"
                      >
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="flex-1">{e.label}</span>
                        <span className="text-xs text-muted-foreground">{e.to}</span>
                      </Command.Item>
                    );
                  })}
              </Command.Group>
            ))}
          </Command.List>
          <div className="border-t border-border bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
            Dica: <kbd className="font-mono">Ctrl K</kbd> para abrir a qualquer momento
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
