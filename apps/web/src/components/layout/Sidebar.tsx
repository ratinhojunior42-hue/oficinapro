import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, ClipboardList, Users, Car, Package, Wallet,
  BarChart3, Calendar, Settings, FileText, UserCog, ScrollText, LogOut, Bot,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Apenas Admin (regra 6.5.10) */
  adminOnly?: boolean;
}

const items: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/ordens', label: 'Ordens de Servico', icon: ClipboardList },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/veiculos', label: 'Veiculos', icon: Car },
  { to: '/estoque', label: 'Estoque', icon: Package },
  { to: '/orcamentos', label: 'Orcamentos', icon: FileText },
  { to: '/financeiro', label: 'Financeiro', icon: Wallet, adminOnly: true },
  { to: '/agenda', label: 'Agenda', icon: Calendar },
  { to: '/relatorios', label: 'Relatorios', icon: BarChart3, adminOnly: true },
  { to: '/importacoes', label: 'Importacoes', icon: ScrollText },
  { to: '/usuarios', label: 'Usuarios', icon: UserCog, adminOnly: true },
  { to: '/mecanico-os', label: 'MecanicoOS', icon: Bot, adminOnly: true },
  { to: '/configuracoes', label: 'Configuracoes', icon: Settings, adminOnly: true },
];

export function Sidebar() {
  const session = useAuthStore((s) => s.session);
  const logout = useAuthStore((s) => s.logout);
  const isAdmin = session?.profile === 'admin';
  const loc = useLocation();

  return (
    <aside className="hidden h-full w-60 shrink-0 flex-col border-r border-border bg-card md:flex">
      <div className="flex h-16 items-center gap-2 border-b border-border px-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-500 text-white font-display font-bold">
          O
        </div>
        <div>
          <div className="font-display text-lg font-bold leading-none">OficinaPRO</div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Gestao mecanica</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-2">
        <ul className="space-y-0.5 px-2">
          {items.map((item) => {
            if (item.adminOnly && !isAdmin) return null;
            const active = loc.pathname === item.to || (item.to !== '/' && loc.pathname.startsWith(item.to));
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={cn(
                    'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                      : 'text-foreground/70 hover:bg-muted hover:text-foreground',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-border p-3">
        {session ? (
          <div className="flex items-center gap-2">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold text-white"
              style={{ backgroundColor: session.user.avatarColor }}
            >
              {session.user.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
            </div>
            <div className="flex-1 truncate">
              <div className="truncate text-xs font-semibold">{session.user.name}</div>
              <div className="truncate text-[10px] text-muted-foreground">
                {session.profile === 'admin' ? 'Admin' : 'Operacional'}
              </div>
            </div>
            <Button size="icon" variant="ghost" onClick={logout} title="Sair">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
