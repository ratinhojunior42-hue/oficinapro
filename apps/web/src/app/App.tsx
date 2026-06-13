import { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppLayout } from '@/components/layout/AppLayout';
import { PageLoader } from '@/components/layout/PageLoader';
import { LoginPage } from '@/pages/login/LoginPage';
import { useAuthStore } from '@/stores/auth';
import { initTheme } from '@/stores/theme';

// Code-splitting por rota: cada página vira um chunk próprio.
// O bundle inicial carrega apenas Login + Sidebar + Topbar + stores.
const DashboardPage = lazy(() =>
  import('@/pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const ServiceOrdersListPage = lazy(() =>
  import('@/pages/service-orders/ServiceOrdersListPage').then((m) => ({ default: m.ServiceOrdersListPage })),
);
const ServiceOrderNewPage = lazy(() =>
  import('@/pages/service-orders/ServiceOrderNewPage').then((m) => ({ default: m.ServiceOrderNewPage })),
);
const ServiceOrderDetailPage = lazy(() =>
  import('@/pages/service-orders/ServiceOrderDetailPage').then((m) => ({ default: m.ServiceOrderDetailPage })),
);
const ClientsListPage = lazy(() =>
  import('@/pages/clients/ClientsListPage').then((m) => ({ default: m.ClientsListPage })),
);
const ClientDetailPage = lazy(() =>
  import('@/pages/clients/ClientDetailPage').then((m) => ({ default: m.ClientDetailPage })),
);
const VehiclesListPage = lazy(() =>
  import('@/pages/vehicles/VehiclesListPage').then((m) => ({ default: m.VehiclesListPage })),
);
const VehicleDetailPage = lazy(() =>
  import('@/pages/vehicles/VehicleDetailPage').then((m) => ({ default: m.VehicleDetailPage })),
);
const StockListPage = lazy(() =>
  import('@/pages/stock/StockListPage').then((m) => ({ default: m.StockListPage })),
);
const FinancePage = lazy(() =>
  import('@/pages/finance/FinancePage').then((m) => ({ default: m.FinancePage })),
);
const ReportsPage = lazy(() =>
  import('@/pages/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })),
);
const AgendaPage = lazy(() =>
  import('@/pages/agenda/AgendaPage').then((m) => ({ default: m.AgendaPage })),
);
const OrcamentosListPage = lazy(() =>
  import('@/pages/orcamentos/OrcamentosListPage').then((m) => ({ default: m.OrcamentosListPage })),
);
const OrcamentoNewPage = lazy(() =>
  import('@/pages/orcamentos/OrcamentoNewPage').then((m) => ({ default: m.OrcamentoNewPage })),
);
const OrcamentoDetailPage = lazy(() =>
  import('@/pages/orcamentos/OrcamentoDetailPage').then((m) => ({ default: m.OrcamentoDetailPage })),
);
const UsersPage = lazy(() =>
  import('@/pages/users/UsersPage').then((m) => ({ default: m.UsersPage })),
);
const SettingsPage = lazy(() =>
  import('@/pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const ImportsPage = lazy(() =>
  import('@/pages/imports/ImportsPage').then((m) => ({ default: m.ImportsPage })),
);
const AgentsApprovalPage = lazy(() =>
  import('@/pages/agents/AgentsApprovalPage').then((m) => ({ default: m.AgentsApprovalPage })),
);

function Protected({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const session = useAuthStore((s) => s.session);
  if (!session) return <Navigate to="/login" replace />;
  if (adminOnly && session.profile !== 'admin') return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function App() {
  const session = useAuthStore((s) => s.session);
  const loc = useLocation();

  useEffect(() => {
    initTheme();
  }, []);

  // Redireciona para login se nao autenticado (exceto na propria pagina de login)
  useEffect(() => {
    if (!session && loc.pathname !== '/login') {
      window.history.replaceState(null, '', '/login');
    }
    if (session && loc.pathname === '/login') {
      window.history.replaceState(null, '', '/');
    }
  }, [session, loc.pathname]);

  return (
    <TooltipProvider delayDuration={200}>
      <Routes>
        <Route path="/login" element={session ? <Navigate to="/" replace /> : <LoginPage />} />
        <Route
          path="/"
          element={
            <Protected>
              <AppLayout />
            </Protected>
          }
        >
          <Route
            index
            element={
              <Suspense fallback={<PageLoader />}>
                <DashboardPage />
              </Suspense>
            }
          />
          <Route
            path="ordens"
            element={
              <Suspense fallback={<PageLoader />}>
                <ServiceOrdersListPage />
              </Suspense>
            }
          />
          <Route
            path="ordens/nova"
            element={
              <Suspense fallback={<PageLoader />}>
                <ServiceOrderNewPage />
              </Suspense>
            }
          />
          <Route
            path="ordens/:id"
            element={
              <Suspense fallback={<PageLoader />}>
                <ServiceOrderDetailPage />
              </Suspense>
            }
          />
          <Route
            path="clientes"
            element={
              <Suspense fallback={<PageLoader />}>
                <ClientsListPage />
              </Suspense>
            }
          />
          <Route
            path="clientes/:id"
            element={
              <Suspense fallback={<PageLoader />}>
                <ClientDetailPage />
              </Suspense>
            }
          />
          <Route
            path="veiculos"
            element={
              <Suspense fallback={<PageLoader />}>
                <VehiclesListPage />
              </Suspense>
            }
          />
          <Route
            path="veiculos/:id"
            element={
              <Suspense fallback={<PageLoader />}>
                <VehicleDetailPage />
              </Suspense>
            }
          />
          <Route
            path="estoque"
            element={
              <Suspense fallback={<PageLoader />}>
                <StockListPage />
              </Suspense>
            }
          />
          <Route
            path="orcamentos"
            element={
              <Suspense fallback={<PageLoader />}>
                <OrcamentosListPage />
              </Suspense>
            }
          />
          <Route
            path="orcamentos/novo"
            element={
              <Suspense fallback={<PageLoader />}>
                <OrcamentoNewPage />
              </Suspense>
            }
          />
          <Route
            path="orcamentos/:id"
            element={
              <Suspense fallback={<PageLoader />}>
                <OrcamentoDetailPage />
              </Suspense>
            }
          />
          <Route
            path="financeiro"
            element={
              <Protected adminOnly>
                <Suspense fallback={<PageLoader />}>
                  <FinancePage />
                </Suspense>
              </Protected>
            }
          />
          <Route
            path="agenda"
            element={
              <Suspense fallback={<PageLoader />}>
                <AgendaPage />
              </Suspense>
            }
          />
          <Route
            path="relatorios"
            element={
              <Protected adminOnly>
                <Suspense fallback={<PageLoader />}>
                  <ReportsPage />
                </Suspense>
              </Protected>
            }
          />
          <Route
            path="usuarios"
            element={
              <Protected adminOnly>
                <Suspense fallback={<PageLoader />}>
                  <UsersPage />
                </Suspense>
              </Protected>
            }
          />
          <Route
            path="configuracoes"
            element={
              <Protected adminOnly>
                <Suspense fallback={<PageLoader />}>
                  <SettingsPage />
                </Suspense>
              </Protected>
            }
          />
          <Route
            path="importacoes"
            element={
              <Suspense fallback={<PageLoader />}>
                <ImportsPage />
              </Suspense>
            }
          />
          <Route
            path="mecanico-os"
            element={
              <Protected adminOnly>
                <Suspense fallback={<PageLoader />}>
                  <AgentsApprovalPage />
                </Suspense>
              </Protected>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </TooltipProvider>
  );
}
