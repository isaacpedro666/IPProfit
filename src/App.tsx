import { Lock, Crown } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { IntelligenceView } from './components/IntelligenceView';
import { SalesView } from './components/SalesView';
import { ProductsView } from './components/ProductsView';
import { ExpensesView } from './components/ExpensesView';
import { CalculatorView } from './components/CalculatorView';
import { JewelryView } from './components/JewelryView';
import { ReportsView } from './components/ReportsView';
import { HistoryView } from './components/HistoryView';
import { PlansView } from './components/PlansView';
import { AdminAccessView } from './components/AdminAccessView';
import { SettingsView } from './components/SettingsView';
import { SupportView } from './components/SupportView';
import { ToastContainer, TutorialModal } from './components/Modals';
import { PlanCheckoutModal, UpgradeModal } from './components/CommercialModals';
import { MigrationDeliveryPanel } from './components/MigrationDeliveryPanel';

function AccessGateNotice() {
  const { activeCompany, setActiveSection } = useApp();
  return (
    <div className="animate-view-enter mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF3E0] text-[#D97706] dark:bg-[#3F2D17] dark:text-[#FFB547]">
        <Lock className="h-7 w-7" />
      </div>
      <h1 className="text-xl font-extrabold text-[#17213A] dark:text-white">
        Acesso operacional {activeCompany.accountStatus.toLowerCase()}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        A empresa <strong>{activeCompany.tradeName || activeCompany.name}</strong> encontra-se com
        estado <strong>{activeCompany.accountStatus}</strong>. Os dados registados continuam
        preservados, mas apenas contas <strong>Activas</strong> ou em{' '}
        <strong>Demonstração</strong> têm acesso às áreas operacionais privadas.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => setActiveSection('plans')}
          className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#5249F5]"
        >
          <Crown className="h-4 w-4" />
          <span>Consultar planos</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('settings')}
          className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-semibold text-[#17213A] hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
        >
          Ver subscrição / Configurações
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('support')}
          className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Contactar suporte
        </button>
      </div>
    </div>
  );
}

function AppRouter() {
  const { activeSection, activeCompanyHasOperationalAccess } = useApp();

  const renderSection = () => {
    // Public/non-operational sections remain accessible regardless of account status
    if (activeSection === 'plans') return <PlansView />;
    if (activeSection === 'admin') return <AdminAccessView />;
    if (activeSection === 'settings') return <SettingsView />;
    if (activeSection === 'support') return <SupportView />;

    if (!activeCompanyHasOperationalAccess) {
      return <AccessGateNotice />;
    }

    switch (activeSection) {
      case 'dashboard':
        return <DashboardView />;
      case 'intelligence':
        return <IntelligenceView />;
      case 'sales':
        return <SalesView />;
      case 'products':
        return <ProductsView />;
      case 'expenses':
        return <ExpensesView />;
      case 'calculator':
        return <CalculatorView />;
      case 'jewelry':
        return <JewelryView />;
      case 'reports':
        return <ReportsView />;
      case 'history':
        return <HistoryView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <Layout>
      {renderSection()}
      <TutorialModal />
      <PlanCheckoutModal />
      <UpgradeModal />
      <MigrationDeliveryPanel />
      <ToastContainer />
    </Layout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
