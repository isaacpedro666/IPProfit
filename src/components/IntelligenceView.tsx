import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  CreditCard,
  Info,
  Lightbulb,
  Lock,
  PieChart,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AlertSeverity,
  NavSection,
  formatCurrency,
  formatDateDDMMYYYY,
  formatPct,
  parsePositiveNumber,
} from '../types';
import { GoalProgress, IntelligenceAlert } from '../utils/intelligenceEngine';
import { SimpleBarChart } from './Charts';

type IntelTab = 'overview' | 'alerts' | 'products' | 'expenses' | 'comparison' | 'goals';
type SeverityFilter = 'all' | AlertSeverity;

const TABS: { id: IntelTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Resumo', icon: Sparkles },
  { id: 'alerts', label: 'Alertas', icon: AlertTriangle },
  { id: 'products', label: 'Produtos', icon: Trophy },
  { id: 'expenses', label: 'Despesas', icon: CreditCard },
  { id: 'comparison', label: 'Comparação', icon: BarChart3 },
  { id: 'goals', label: 'Metas', icon: Target },
];

function getSeverityStyle(severity: AlertSeverity) {
  if (severity === AlertSeverity.CRITICAL) {
    return {
      card: 'border-rose-200/90 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-500/10',
      badge: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
      iconWrap: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300',
      Icon: ShieldAlert,
    };
  }
  if (severity === AlertSeverity.WARNING) {
    return {
      card: 'border-[#FFE5C2] bg-[#FFF8EE] dark:border-[#4B361D] dark:bg-[#291E12]',
      badge: 'bg-[#FFE4C2] text-[#B45309] dark:bg-[#3F2D17] dark:text-[#FFB547]',
      iconWrap: 'bg-[#FFE4C2] text-[#D97706] dark:bg-[#3F2D17] dark:text-[#FFB547]',
      Icon: AlertTriangle,
    };
  }
  return {
    card: 'border-[#DCE6FF] bg-[#F4F7FF] dark:border-[#24375C] dark:bg-[#15223C]',
    badge: 'bg-[#DCE6FF] text-[#2563EB] dark:bg-[#203660] dark:text-[#93C5FD]',
    iconWrap: 'bg-[#DCE6FF] text-[#2563EB] dark:bg-[#203660] dark:text-[#93C5FD]',
    Icon: Info,
  };
}

function getGoalStatusMeta(status: GoalProgress['status']) {
  switch (status) {
    case 'achieved':
      return {
        label: 'Atingida',
        bar: 'from-[#00C9A7] to-[#10B981]',
        badge: 'bg-[#E5FBF3] text-[#008C75] dark:bg-[#123832] dark:text-[#00C9A7]',
      };
    case 'on_track':
      return {
        label: 'No ritmo',
        bar: 'from-[#635BFF] to-[#3B82F6]',
        badge: 'bg-[#EEF0FF] text-[#635BFF] dark:bg-[#252052] dark:text-[#A5A0FF]',
      };
    case 'at_risk':
      return {
        label: 'Em atenção',
        bar: 'from-[#FFB547] to-[#F97316]',
        badge: 'bg-[#FFF3E0] text-[#B45309] dark:bg-[#3F2D17] dark:text-[#FFB547]',
      };
    case 'insufficient_data':
      return {
        label: 'Dados insuficientes',
        bar: 'from-slate-300 to-slate-400',
        badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
      };
    default:
      return {
        label: 'Não definida',
        bar: 'from-slate-200 to-slate-300',
        badge: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
      };
  }
}

export function IntelligenceView() {
  const {
    activeCompany,
    intelligence,
    setActiveSection,
    loadDemoData,
    updateMinMarginPct,
    updateFinancialGoals,
    totalReceivable,
    pendingSalesCount,
    canAccessFeature,
    openUpgradePrompt,
  } = useApp();

  const [tab, setTab] = useState<IntelTab>('overview');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');

  // Local controlled inputs for margin threshold & monthly goals
  const [minMarginInput, setMinMarginInput] = useState<string>(
    activeCompany.minMarginPct !== null ? String(activeCompany.minMarginPct) : ''
  );
  const [revTargetInput, setRevTargetInput] = useState<string>(
    activeCompany.financialGoals.revenueTarget !== null
      ? String(activeCompany.financialGoals.revenueTarget)
      : ''
  );
  const [grossTargetInput, setGrossTargetInput] = useState<string>(
    activeCompany.financialGoals.grossProfitTarget !== null
      ? String(activeCompany.financialGoals.grossProfitTarget)
      : ''
  );
  const [netTargetInput, setNetTargetInput] = useState<string>(
    activeCompany.financialGoals.netProfitTarget !== null
      ? String(activeCompany.financialGoals.netProfitTarget)
      : ''
  );
  const [expRedInput, setExpRedInput] = useState<string>(
    activeCompany.financialGoals.expenseReductionPct !== null
      ? String(activeCompany.financialGoals.expenseReductionPct)
      : ''
  );

  // Sync inputs when user switches active company
  useEffect(() => {
    setMinMarginInput(
      activeCompany.minMarginPct !== null ? String(activeCompany.minMarginPct) : ''
    );
    setRevTargetInput(
      activeCompany.financialGoals.revenueTarget !== null
        ? String(activeCompany.financialGoals.revenueTarget)
        : ''
    );
    setGrossTargetInput(
      activeCompany.financialGoals.grossProfitTarget !== null
        ? String(activeCompany.financialGoals.grossProfitTarget)
        : ''
    );
    setNetTargetInput(
      activeCompany.financialGoals.netProfitTarget !== null
        ? String(activeCompany.financialGoals.netProfitTarget)
        : ''
    );
    setExpRedInput(
      activeCompany.financialGoals.expenseReductionPct !== null
        ? String(activeCompany.financialGoals.expenseReductionPct)
        : ''
    );
  }, [activeCompany.id, activeCompany.minMarginPct, activeCompany.financialGoals]);

  const {
    hasAnyData,
    alerts,
    alertCounts,
    productAnalysis,
    expenseAnalysis,
    periodComparison,
    clientPendings,
    recommendations,
    goalsProgress,
  } = intelligence;

  const filteredAlerts =
    severityFilter === 'all' ? alerts : alerts.filter((a) => a.severity === severityFilter);

  const handleSaveMinMargin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!minMarginInput.trim()) {
      updateMinMarginPct(null);
      return;
    }
    const val = parsePositiveNumber(minMarginInput);
    updateMinMarginPct(val > 0 ? Math.min(99, val) : null);
  };

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    const parseOrNull = (raw: string, max?: number) => {
      if (!raw.trim()) return null;
      const num = parsePositiveNumber(raw);
      if (num <= 0) return null;
      return max !== undefined ? Math.min(max, num) : num;
    };
    updateFinancialGoals({
      revenueTarget: parseOrNull(revTargetInput),
      grossProfitTarget: parseOrNull(grossTargetInput),
      netProfitTarget: parseOrNull(netTargetInput),
      expenseReductionPct: parseOrNull(expRedInput, 100),
    });
  };

  const handleClearGoals = () => {
    setRevTargetInput('');
    setGrossTargetInput('');
    setNetTargetInput('');
    setExpRedInput('');
    updateFinancialGoals({
      revenueTarget: null,
      grossProfitTarget: null,
      netProfitTarget: null,
      expenseReductionPct: null,
    });
  };

  const navigateFromAlert = (target: NavSection) => {
    if (target === 'intelligence') {
      setTab('goals');
      return;
    }
    setActiveSection(target);
  };

  const renderAlertCard = (alert: IntelligenceAlert) => {
    const style = getSeverityStyle(alert.severity);
    const SIcon = style.Icon;
    return (
      <div
        key={alert.id}
        className={`flex flex-col gap-3 rounded-2xl border p-4 transition-shadow hover:shadow-sm ${style.card}`}
      >
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.iconWrap}`}
            >
              <SIcon className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-md px-2 py-0.5 text-[10.5px] font-bold ${style.badge}`}>
                  {alert.severity}
                </span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {alert.typeLabel}
                </span>
              </div>
              <h3 className="mt-1 text-sm font-bold text-[#17213A] dark:text-white">
                {alert.title}
              </h3>
            </div>
          </div>
          {alert.amount !== undefined && (
            <div className="shrink-0 text-left sm:text-right">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Valor envolvido
              </p>
              <p className="text-sm font-extrabold text-[#17213A] tabular-nums dark:text-white">
                {formatCurrency(alert.amount, activeCompany.currency)}
              </p>
            </div>
          )}
        </div>

        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {alert.explanation}
        </p>

        <div className="flex flex-col justify-between gap-2 border-t border-black/5 pt-2.5 sm:flex-row sm:items-center dark:border-white/10">
          <p className="text-[11.5px] font-medium text-[#17213A] dark:text-slate-200">
            <span className="font-bold text-[#635BFF] dark:text-[#A5A0FF]">Recomendação: </span>
            {alert.recommendation}
          </p>
          <button
            type="button"
            onClick={() => navigateFromAlert(alert.targetSection)}
            className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#17213A] shadow-xs ring-1 ring-slate-200 transition-colors hover:bg-slate-50 sm:self-auto dark:bg-[#101C38] dark:text-white dark:ring-slate-700 dark:hover:bg-[#1B2B4B]"
          >
            <span>Resolver</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="animate-view-enter space-y-5">
      {/* Branded Header Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0A1328] via-[#101C38] to-[#1A2A52] p-6 text-white shadow-lg">
        <div
          className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#635BFF]/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-[#00C9A7]/18 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#00C9A7]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Motor determinístico · Apenas dados reais registados</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              IP PROFIT <span className="text-[#00C9A7]">INTELLIGENCE</span>
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Diagnóstico automático de rentabilidade, margens, despesas, pagamentos em aberto e
              metas financeiras para apoiar decisões práticas na sua empresa.
            </p>
          </div>

          {/* Minimum Margin Threshold Quick Config */}
          <form
            onSubmit={handleSaveMinMargin}
            className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-white/8 p-4 backdrop-blur-sm sm:min-w-[290px]"
          >
            <label
              htmlFor="min-margin-config"
              className="text-xs font-semibold text-slate-200"
            >
              Margem mínima de alerta (%)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="min-margin-config"
                type="number"
                min="0"
                max="99"
                step="0.5"
                value={minMarginInput}
                onChange={(e) => setMinMarginInput(e.target.value)}
                placeholder="Ex.: 25"
                className="w-full rounded-xl border border-white/15 bg-[#0D1730]/80 px-3 py-2 text-sm font-bold text-white tabular-nums placeholder:text-slate-400 focus:border-[#00C9A7] focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-[#635BFF] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5249F5]"
              >
                Aplicar
              </button>
            </div>
            <p className="text-[11px] text-slate-300">
              {activeCompany.minMarginPct !== null
                ? `Activa: alertas abaixo de ${formatPct(activeCompany.minMarginPct)}.`
                : 'Não configurada. Deixe em branco para manter desactivado.'}
            </p>
          </form>
        </div>
      </section>

      {/* Summary KPI Row */}
      <section className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setSeverityFilter(AlertSeverity.CRITICAL);
            setTab('alerts');
          }}
          className="rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 text-left transition-transform hover:-translate-y-0.5 dark:border-rose-500/25 dark:bg-rose-500/10"
        >
          <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">Alertas críticos</p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {alertCounts.critical}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
            Requerem acção imediata
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSeverityFilter(AlertSeverity.WARNING);
            setTab('alerts');
          }}
          className="rounded-2xl border border-[#FFE5C2] bg-[#FFF5E8] p-4 text-left transition-transform hover:-translate-y-0.5 dark:border-[#4B361D] dark:bg-[#291E12]"
        >
          <p className="text-xs font-semibold text-[#B45309] dark:text-[#FFB547]">
            Alertas de atenção
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {alertCounts.warning}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
            Acompanhar nos próximos dias
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab('products')}
          className="rounded-2xl border border-[#E2D8FF] bg-[#F3EEFF] p-4 text-left transition-transform hover:-translate-y-0.5 dark:border-[#342B5E] dark:bg-[#1D1836]"
        >
          <p className="text-xs font-semibold text-[#635BFF] dark:text-[#A5A0FF]">
            Produtos em prejuízo
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {productAnalysis.lossProducts.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
            Vendas ou preço &lt; custo
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('sales')}
          className="rounded-2xl border border-[#C9F3E6] bg-[#EAFBF5] p-4 text-left transition-transform hover:-translate-y-0.5 dark:border-[#1B4A41] dark:bg-[#102926]"
        >
          <p className="text-xs font-semibold text-[#008C75] dark:text-[#00C9A7]">
            Valores por receber
          </p>
          <p className="mt-1 truncate text-xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(totalReceivable, activeCompany.currency)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
            {pendingSalesCount} venda(s) em aberto
          </p>
        </button>
      </section>

      {/* Navigation Tabs */}
      <nav
        className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]"
        aria-label="Secções do IP PROFIT INTELLIGENCE"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          const tabFeature =
            t.id === 'comparison'
              ? 'intelligence_comparison'
              : t.id === 'goals'
                ? 'intelligence_goals'
                : t.id === 'products' || t.id === 'expenses'
                  ? 'intelligence_advanced_analysis'
                  : null;
          const locked = tabFeature ? !canAccessFeature(tabFeature) : false;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                if (locked && tabFeature) {
                  openUpgradePrompt(tabFeature);
                  return;
                }
                setTab(t.id);
              }}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                active
                  ? 'bg-[#635BFF] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60'
              }`}
            >
              {locked ? <Lock className="h-3.5 w-3.5 text-[#635BFF]" /> : <Icon className="h-4 w-4" />}
              <span>{t.label}</span>
              {locked && (
                <span className="rounded bg-[#EEF0FF] px-1.5 py-0.5 text-[9.5px] font-bold text-[#635BFF] dark:bg-[#252052] dark:text-[#A5A0FF]">
                  BUSINESS
                </span>
              )}
              {!locked && t.id === 'alerts' && alertCounts.total > 0 && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                  }`}
                >
                  {alertCounts.total}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Honest Global Empty State when no data registered */}
      {!hasAnyData && tab !== 'goals' ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-[#131E33]">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF0FF] text-[#635BFF] dark:bg-[#252052] dark:text-[#A5A0FF]">
            <Sparkles className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-extrabold text-[#17213A] dark:text-white">
            Ainda não existem dados suficientes para análise
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500 dark:text-slate-400">
            O motor de inteligência nunca inventa alertas ou tendências. Registe produtos, vendas
            e despesas reais — ou carregue dados de exemplo explicitamente identificados — para
            receber diagnósticos e recomendações.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveSection('products')}
              className="rounded-xl bg-[#635BFF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#5249F5]"
            >
              Registar produto
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('sales')}
              className="rounded-xl bg-[#101C38] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D2F5A]"
            >
              Registar venda
            </button>
            <button
              type="button"
              onClick={loadDemoData}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#17213A] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#182640] dark:text-white"
            >
              Carregar dados de exemplo
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* TAB 1: OVERVIEW */}
          {tab === 'overview' && (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              {/* Top Priority Alerts */}
              <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-7 dark:border-slate-800 dark:bg-[#131E33]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-[#FFB547]" />
                    <h2 className="text-[17px] font-bold text-[#17213A] dark:text-white">
                      Alertas prioritários
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSeverityFilter('all');
                      setTab('alerts');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#635BFF] hover:text-[#4B43E5]"
                  >
                    <span>Ver todos ({alerts.length})</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {alerts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-[#C9F3E6] bg-[#EAFBF5] px-4 py-10 text-center dark:border-[#1B4A41] dark:bg-[#102926]">
                    <CheckCircle2 className="mb-2 h-8 w-8 text-[#00A88C] dark:text-[#00C9A7]" />
                    <p className="text-sm font-bold text-[#17213A] dark:text-white">
                      Sem alertas activos nos dados registados
                    </p>
                    <p className="mt-1 max-w-md text-xs text-slate-600 dark:text-slate-300">
                      Não foram detectados produtos em prejuízo, subidas bruscas de despesas nem
                      valores pendentes.
                      {activeCompany.minMarginPct === null &&
                        ' Pode ainda definir uma margem mínima no topo para monitorizar margens baixas.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">{alerts.slice(0, 4).map(renderAlertCard)}</div>
                )}
              </div>

              {/* Grounded Recommendations + Quick Goals */}
              <div className="space-y-5 xl:col-span-5">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
                  <div className="mb-4 flex items-center gap-2">
                    <Lightbulb className="h-5 w-5 text-[#635BFF]" />
                    <h2 className="text-[17px] font-bold text-[#17213A] dark:text-white">
                      Recomendações de negócio
                    </h2>
                  </div>

                  {recommendations.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Sem recomendações adicionais neste momento.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {recommendations.map((rec) => {
                        const pColor =
                          rec.priority === 'alta'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                            : rec.priority === 'média'
                              ? 'bg-[#FFE4C2] text-[#B45309] dark:bg-[#3F2D17] dark:text-[#FFB547]'
                              : 'bg-[#EEF0FF] text-[#635BFF] dark:bg-[#252052] dark:text-[#A5A0FF]';
                        return (
                          <div
                            key={rec.id}
                            className="rounded-xl border border-slate-200/80 bg-[#F7F9FE] p-3.5 dark:border-slate-700/80 dark:bg-[#182640]"
                          >
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${pColor}`}>
                                Prioridade {rec.priority}
                              </span>
                              <button
                                type="button"
                                onClick={() => navigateFromAlert(rec.targetSection)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#635BFF] hover:text-[#4B43E5]"
                              >
                                <span>{rec.actionLabel}</span>
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>
                            <p className="text-sm font-bold text-[#17213A] dark:text-white">
                              {rec.title}
                            </p>
                            <p className="mt-1 text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                              {rec.rationale}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Quick Snapshot of Period Comparison */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5 text-[#00C9A7]" />
                      <h2 className="text-base font-bold text-[#17213A] dark:text-white">
                        Mês actual ({periodComparison.currentPeriod.label})
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('comparison')}
                      className="text-xs font-semibold text-[#635BFF] hover:text-[#4B43E5]"
                    >
                      Comparar
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-[#F7F9FE] p-3 dark:bg-[#182640]">
                      <p className="text-slate-500 dark:text-slate-400">Receita facturada</p>
                      <p className="mt-0.5 font-extrabold text-[#17213A] tabular-nums dark:text-white">
                        {formatCurrency(
                          periodComparison.currentPeriod.revenue,
                          activeCompany.currency
                        )}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#EAFBF5] p-3 dark:bg-[#102926]">
                      <p className="text-[#008C75] dark:text-[#00C9A7]">Dinheiro recebido</p>
                      <p className="mt-0.5 font-extrabold text-[#17213A] tabular-nums dark:text-white">
                        {formatCurrency(
                          periodComparison.currentPeriod.cashReceived,
                          activeCompany.currency
                        )}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FFF5E8] p-3 dark:bg-[#291E12]">
                      <p className="text-[#B45309] dark:text-[#FFB547]">Lucro bruto</p>
                      <p className="mt-0.5 font-extrabold text-[#17213A] tabular-nums dark:text-white">
                        {formatCurrency(
                          periodComparison.currentPeriod.grossProfit,
                          activeCompany.currency
                        )}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F3EEFF] p-3 dark:bg-[#1D1836]">
                      <p className="text-[#635BFF] dark:text-[#A5A0FF]">Lucro líquido est.</p>
                      <p className="mt-0.5 font-extrabold text-[#17213A] tabular-nums dark:text-white">
                        {formatCurrency(
                          periodComparison.currentPeriod.estimatedNetProfit,
                          activeCompany.currency
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ALERTS */}
          {tab === 'alerts' && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: `Todos (${alertCounts.total})` },
                      { id: AlertSeverity.CRITICAL, label: `Crítico (${alertCounts.critical})` },
                      { id: AlertSeverity.WARNING, label: `Atenção (${alertCounts.warning})` },
                      { id: AlertSeverity.INFO, label: `Informativo (${alertCounts.info})` },
                    ] as { id: SeverityFilter; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSeverityFilter(f.id)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        severityFilter === f.id
                          ? 'bg-[#101C38] text-white dark:bg-[#635BFF]'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                  Actualização automática sempre que produtos, vendas ou despesas mudam.
                </p>
              </div>

              {filteredAlerts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center dark:border-slate-700 dark:bg-[#131E33]">
                  <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-[#00C9A7]" />
                  <p className="text-sm font-bold text-[#17213A] dark:text-white">
                    Nenhum alerta encontrado para este filtro
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Só são gerados alertas quando existem dados suficientes para sustentar o aviso.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {filteredAlerts.map(renderAlertCard)}
                </div>
              )}

              {/* Identified clients with pending balances table */}
              {clientPendings.length > 0 && (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
                  <h3 className="mb-3 text-base font-bold text-[#17213A] dark:text-white">
                    Clientes identificados com pagamentos pendentes
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[460px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                          <th className="py-2 font-semibold">Cliente</th>
                          <th className="py-2 text-right font-semibold">Vendas pendentes</th>
                          <th className="py-2 text-right font-semibold">Facturado</th>
                          <th className="py-2 text-right font-semibold">Por receber</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {clientPendings.map((c) => (
                          <tr key={c.clientName}>
                            <td className="py-2.5 font-semibold text-[#17213A] dark:text-white">
                              {c.clientName}
                            </td>
                            <td className="py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                              {c.pendingCount}
                            </td>
                            <td className="py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                              {formatCurrency(c.totalRevenue, activeCompany.currency)}
                            </td>
                            <td className="py-2.5 text-right font-bold tabular-nums text-[#B45309] dark:text-[#FFB547]">
                              {formatCurrency(c.amountDue, activeCompany.currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* TAB 3: PRODUCTS ANALYSIS */}
          {tab === 'products' && (
            <div className="space-y-5">
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#DCE6FF] bg-[#F4F7FF] p-4 text-xs text-slate-700 dark:border-[#24375C] dark:bg-[#15223C] dark:text-slate-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                <p>
                  <strong>Nota metodológica:</strong> esta análise separa{' '}
                  <strong>lucro bruto absoluto ({activeCompany.currency})</strong>,{' '}
                  <strong>margem percentual (%)</strong> e <strong>volume vendido (un.)</strong>. Um
                  produto que vende muitas unidades pode gerar menos lucro que outro com maior
                  margem ou maior valor unitário.
                </p>
              </div>

              {productAnalysis.allRows.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center dark:border-slate-700 dark:bg-[#131E33]">
                  <Briefcase className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                  <p className="text-sm font-bold text-[#17213A] dark:text-white">
                    Sem produtos registados
                  </p>
                </div>
              ) : (
                <>
                  {/* Loss products if any */}
                  {productAnalysis.lossProducts.length > 0 && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 dark:border-rose-500/30 dark:bg-rose-500/10">
                      <div className="mb-3 flex items-center gap-2 text-rose-700 dark:text-rose-300">
                        <AlertCircle className="h-5 w-5" />
                        <h3 className="text-base font-bold">
                          Produtos com prejuízo (venda ou catálogo)
                        </h3>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[540px] text-left text-xs">
                          <thead>
                            <tr className="border-b border-rose-200/80 text-rose-700 dark:border-rose-500/20 dark:text-rose-300">
                              <th className="py-2 font-semibold">Produto</th>
                              <th className="py-2 font-semibold">Origem</th>
                              <th className="py-2 text-right font-semibold">Custo un.</th>
                              <th className="py-2 text-right font-semibold">Preço un.</th>
                              <th className="py-2 text-right font-semibold">Qtd. vendida</th>
                              <th className="py-2 text-right font-semibold">Resultado</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-rose-200/60 dark:divide-rose-500/20">
                            {productAnalysis.lossProducts.map((r) => (
                              <tr key={r.productId}>
                                <td className="py-2.5 font-bold text-[#17213A] dark:text-white">
                                  {r.name}
                                </td>
                                <td className="py-2.5 text-rose-700 dark:text-rose-300">
                                  {r.isRealizedLoss ? 'Prejuízo realizado nas vendas' : 'Preço < custo no catálogo'}
                                </td>
                                <td className="py-2.5 text-right tabular-nums">
                                  {formatCurrency(r.unitCost, activeCompany.currency)}
                                </td>
                                <td className="py-2.5 text-right tabular-nums">
                                  {formatCurrency(r.salePrice, activeCompany.currency)}
                                </td>
                                <td className="py-2.5 text-right tabular-nums">{r.quantitySold}</td>
                                <td className="py-2.5 text-right font-extrabold tabular-nums text-rose-700 dark:text-rose-300">
                                  {formatCurrency(
                                    r.isRealizedLoss ? r.realizedProfit : r.catalogProfit,
                                    activeCompany.currency
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Margin Drops vs Habitual */}
                  {productAnalysis.marginDrops.length > 0 && (
                    <div className="rounded-2xl border border-[#FFE5C2] bg-[#FFF8EE] p-5 dark:border-[#4B361D] dark:bg-[#291E12]">
                      <div className="mb-3 flex items-center gap-2 text-[#B45309] dark:text-[#FFB547]">
                        <TrendingDown className="h-5 w-5" />
                        <h3 className="text-base font-bold">
                          Quedas face à margem habitual nas vendas
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {productAnalysis.marginDrops.map((d) => (
                          <div
                            key={`${d.productId}-${d.saleCode}`}
                            className="rounded-xl bg-white p-3.5 shadow-xs dark:bg-[#182640]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-bold text-[#17213A] dark:text-white">
                                {d.productName}
                              </p>
                              <span className="rounded-md bg-[#FFE4C2] px-2 py-0.5 text-[11px] font-bold text-[#B45309] tabular-nums dark:bg-[#3F2D17] dark:text-[#FFB547]">
                                -{formatPct(d.dropPoints)} p.p.
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                              Venda {d.saleCode} ({formatDateDDMMYYYY(d.saleDate)}): margem de{' '}
                              <strong className="tabular-nums">{formatPct(d.latestMarginPct)}</strong>{' '}
                              vs habitual{' '}
                              <strong className="tabular-nums">{formatPct(d.habitualMarginPct)}</strong>.
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Side-by-side: Absolute Profit vs Percentage Margin */}
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
                      <div className="mb-3 flex items-center gap-2">
                        <Trophy className="h-5 w-5 text-[#00C9A7]" />
                        <h3 className="text-base font-bold text-[#17213A] dark:text-white">
                          Maior lucro bruto absoluto (realizado)
                        </h3>
                      </div>
                      {productAnalysis.topAbsoluteProfit.length === 0 ? (
                        <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                          Registe vendas para calcular o ranking de lucro bruto absoluto.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {productAnalysis.topAbsoluteProfit.map((r, i) => (
                            <div key={r.productId} className="space-y-1">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="truncate font-semibold text-[#17213A] dark:text-white">
                                  {i + 1}. {r.name}
                                </span>
                                <span className="shrink-0 font-extrabold text-[#008C75] tabular-nums dark:text-[#00C9A7]">
                                  {formatCurrency(r.realizedProfit, activeCompany.currency)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                <span>
                                  {r.quantitySold} un. · Margem:{' '}
                                  {r.realizedMarginPct !== null
                                    ? formatPct(r.realizedMarginPct)
                                    : '—'}
                                </span>
                                <span className="font-semibold text-[#635BFF] dark:text-[#A5A0FF]">
                                  {formatPct(r.profitSharePct)} do lucro bruto
                                </span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#00C9A7] to-[#10B981]"
                                  style={{ width: `${Math.min(100, Math.max(4, r.profitSharePct))}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
                      <div className="mb-3 flex items-center gap-2">
                        <PieChart className="h-5 w-5 text-[#635BFF]" />
                        <h3 className="text-base font-bold text-[#17213A] dark:text-white">
                          Melhores margens percentuais (%)
                        </h3>
                      </div>
                      <div className="space-y-3">
                        {productAnalysis.topMargin.map((r, i) => (
                          <div key={r.productId} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="truncate font-semibold text-[#17213A] dark:text-white">
                                {i + 1}. {r.name}
                              </span>
                              <span className="shrink-0 font-extrabold text-[#635BFF] tabular-nums dark:text-[#A5A0FF]">
                                {formatPct(r.effectiveMarginPct)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                              <span>Base: margem {r.marginSource}</span>
                              <span>
                                {r.quantitySold > 0
                                  ? `Lucro real: ${formatCurrency(r.realizedProfit, activeCompany.currency)} (${r.quantitySold} un.)`
                                  : `Lucro un. catálogo: ${formatCurrency(r.catalogProfit, activeCompany.currency)}`}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#635BFF] to-[#3B82F6]"
                                style={{
                                  width: `${Math.min(100, Math.max(4, r.effectiveMarginPct))}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Lowest Margins */}
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
                    <h3 className="mb-3 text-base font-bold text-[#17213A] dark:text-white">
                      Produtos com margens mais baixas (atenção)
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[560px] text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            <th className="py-2 font-semibold">Produto</th>
                            <th className="py-2 font-semibold">Base</th>
                            <th className="py-2 text-right font-semibold">Custo</th>
                            <th className="py-2 text-right font-semibold">Preço</th>
                            <th className="py-2 text-right font-semibold">Qtd. vendida</th>
                            <th className="py-2 text-right font-semibold">Lucro real</th>
                            <th className="py-2 text-right font-semibold">Margem (%)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {productAnalysis.lowestMargin.map((r) => {
                            const belowTarget =
                              activeCompany.minMarginPct !== null &&
                              r.effectiveMarginPct < activeCompany.minMarginPct;
                            return (
                              <tr key={r.productId}>
                                <td className="py-2.5 font-semibold text-[#17213A] dark:text-white">
                                  {r.name}
                                </td>
                                <td className="py-2.5 capitalize text-slate-500 dark:text-slate-400">
                                  {r.marginSource}
                                </td>
                                <td className="py-2.5 text-right tabular-nums">
                                  {formatCurrency(r.unitCost, activeCompany.currency)}
                                </td>
                                <td className="py-2.5 text-right tabular-nums">
                                  {formatCurrency(r.salePrice, activeCompany.currency)}
                                </td>
                                <td className="py-2.5 text-right tabular-nums">{r.quantitySold}</td>
                                <td className="py-2.5 text-right tabular-nums">
                                  {r.quantitySold > 0
                                    ? formatCurrency(r.realizedProfit, activeCompany.currency)
                                    : '—'}
                                </td>
                                <td
                                  className={`py-2.5 text-right font-bold tabular-nums ${
                                    r.effectiveMarginPct < 0
                                      ? 'text-rose-600 dark:text-rose-400'
                                      : belowTarget
                                        ? 'text-[#B45309] dark:text-[#FFB547]'
                                        : 'text-[#17213A] dark:text-white'
                                  }`}
                                >
                                  {formatPct(r.effectiveMarginPct)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 4: EXPENSES ANALYSIS */}
          {tab === 'expenses' && (
            <div className="space-y-5">
              {/* Direct vs Operational split */}
              <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Total de despesas registadas
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
                    {formatCurrency(expenseAnalysis.totalAllTime, activeCompany.currency)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Soma histórica acumulada
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E2D8FF] bg-[#F3EEFF] p-4.5 dark:border-[#342B5E] dark:bg-[#1D1836]">
                  <p className="text-xs font-semibold text-[#635BFF] dark:text-[#A5A0FF]">
                    Despesas directas ({formatPct(expenseAnalysis.directSharePct)})
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
                    {formatCurrency(expenseAnalysis.directTotal, activeCompany.currency)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                    Ligadas à produção ou venda
                  </p>
                </div>

                <div className="rounded-2xl border border-[#C9F3E6] bg-[#EAFBF5] p-4.5 dark:border-[#1B4A41] dark:bg-[#102926]">
                  <p className="text-xs font-semibold text-[#008C75] dark:text-[#00C9A7]">
                    Despesas operacionais ({formatPct(expenseAnalysis.operationalSharePct)})
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
                    {formatCurrency(expenseAnalysis.operationalTotal, activeCompany.currency)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                    Funcionamento e estrutura
                  </p>
                </div>
              </section>

              {/* 6-month Evolution Chart (reuses Charts.tsx) */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
                <h3 className="mb-3 text-base font-bold text-[#17213A] dark:text-white">
                  Evolução mensal das despesas (últimos 6 meses)
                </h3>
                <SimpleBarChart
                  data={expenseAnalysis.monthlyEvolution.map((m) => ({
                    label: m.label,
                    value: m.direct,
                    secondaryValue: m.operational,
                  }))}
                  currency={activeCompany.currency}
                  primaryColor="#635BFF"
                  secondaryColor="#00C9A7"
                  primaryLabel="Directas"
                  secondaryLabel="Operacionais"
                />
              </div>

              {/* Relevant Increases Callout */}
              {expenseAnalysis.significantIncreases.length > 0 && (
                <div className="rounded-2xl border border-[#FFE5C2] bg-[#FFF8EE] p-5 dark:border-[#4B361D] dark:bg-[#291E12]">
                  <h3 className="mb-2 flex items-center gap-2 text-base font-bold text-[#B45309] dark:text-[#FFB547]">
                    <TrendingUp className="h-5 w-5" />
                    <span>Categorias com aumento relevante no período equivalente</span>
                  </h3>
                  <div className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
                    {expenseAnalysis.significantIncreases.map((c) => (
                      <p key={c.category}>
                        <strong>{c.category}:</strong> subiu{' '}
                        <strong className="tabular-nums">
                          {formatCurrency(c.deltaValue, activeCompany.currency)}
                        </strong>{' '}
                        (<strong className="tabular-nums">+{formatPct(c.deltaPct ?? 0)}</strong>),
                        passando de {formatCurrency(c.prevPeriodAmount, activeCompany.currency)}{' '}
                        para {formatCurrency(c.currentPeriodAmount, activeCompany.currency)}.
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Category Breakdown Table */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
                <h3 className="mb-3 text-base font-bold text-[#17213A] dark:text-white">
                  Peso por categoria e comparação com o período anterior
                </h3>
                {expenseAnalysis.byCategory.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Sem despesas registadas para analisar.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                          <th className="py-2 font-semibold">Categoria</th>
                          <th className="py-2 text-right font-semibold">Total acumulado</th>
                          <th className="py-2 text-right font-semibold">Peso (%)</th>
                          <th className="py-2 text-right font-semibold">Período actual</th>
                          <th className="py-2 text-right font-semibold">Período anterior</th>
                          <th className="py-2 text-right font-semibold">Variação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {expenseAnalysis.byCategory.map((c) => (
                          <tr key={c.category}>
                            <td className="py-2.5 font-semibold text-[#17213A] dark:text-white">
                              {c.category}
                            </td>
                            <td className="py-2.5 text-right font-bold tabular-nums">
                              {formatCurrency(c.amount, activeCompany.currency)}
                            </td>
                            <td className="py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                              {formatPct(c.sharePct)}
                            </td>
                            <td className="py-2.5 text-right tabular-nums">
                              {formatCurrency(c.currentPeriodAmount, activeCompany.currency)}
                            </td>
                            <td className="py-2.5 text-right tabular-nums text-slate-500 dark:text-slate-400">
                              {formatCurrency(c.prevPeriodAmount, activeCompany.currency)}
                            </td>
                            <td
                              className={`py-2.5 text-right font-bold tabular-nums ${
                                c.deltaPct === null
                                  ? 'text-slate-400'
                                  : c.deltaValue > 0
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : c.deltaValue < 0
                                      ? 'text-[#008C75] dark:text-[#00C9A7]'
                                      : 'text-slate-500'
                              }`}
                            >
                              {c.deltaPct !== null
                                ? `${c.deltaValue >= 0 ? '+' : ''}${formatCurrency(c.deltaValue, activeCompany.currency)} (${c.deltaPct >= 0 ? '+' : ''}${formatPct(c.deltaPct)})`
                                : 'Sem base ant.'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: PERFORMANCE COMPARISON */}
          {tab === 'comparison' && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#DCE6FF] bg-[#F4F7FF] p-4 text-xs text-slate-700 dark:border-[#24375C] dark:bg-[#15223C] dark:text-slate-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                <div>
                  <p className="font-bold text-[#17213A] dark:text-white">
                    Períodos equivalentes respeitados
                  </p>
                  <p className="mt-0.5 leading-relaxed">{periodComparison.explanationNote}</p>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-[#F7F9FE] text-slate-600 dark:border-slate-800 dark:bg-[#182640] dark:text-slate-300">
                        <th className="px-4 py-3 font-semibold">Indicador</th>
                        <th className="px-4 py-3 text-right font-semibold">
                          {periodComparison.currentPeriod.label} (1–
                          {periodComparison.currentPeriod.endDay})
                        </th>
                        <th className="px-4 py-3 text-right font-semibold">
                          {periodComparison.previousEquivalent.label} (1–
                          {periodComparison.previousEquivalent.endDay})
                        </th>
                        <th className="px-4 py-3 text-right font-semibold">Variação equiv.</th>
                        <th className="px-4 py-3 text-right font-semibold">
                          {periodComparison.previousFull.label} completo
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {periodComparison.metrics.map((m) => {
                        const fmt = (val: number) =>
                          m.isPercentagePoint
                            ? formatPct(val)
                            : formatCurrency(val, activeCompany.currency);
                        const isGood = m.lowerIsBetter ? m.deltaValue < 0 : m.deltaValue > 0;
                        const isBad = m.lowerIsBetter ? m.deltaValue > 0 : m.deltaValue < 0;
                        const toneClass = !periodComparison.canCompare
                          ? 'text-slate-400'
                          : isGood
                            ? 'text-[#008C75] dark:text-[#00C9A7]'
                            : isBad
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-500';
                        return (
                          <tr key={m.key}>
                            <td className="px-4 py-3 font-semibold text-[#17213A] dark:text-white">
                              {m.label}
                            </td>
                            <td className="px-4 py-3 text-right font-extrabold tabular-nums text-[#17213A] dark:text-white">
                              {fmt(m.current)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-slate-600 dark:text-slate-300">
                              {fmt(m.previousEquivalent)}
                            </td>
                            <td className={`px-4 py-3 text-right font-bold tabular-nums ${toneClass}`}>
                              {!periodComparison.canCompare ? (
                                'Base insuficiente'
                              ) : m.isPercentagePoint ? (
                                `${m.deltaValue >= 0 ? '+' : ''}${formatPct(m.deltaValue)} p.p.`
                              ) : m.deltaPct !== null ? (
                                <span className="inline-flex items-center justify-end gap-1">
                                  {m.deltaValue > 0 ? (
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                  ) : m.deltaValue < 0 ? (
                                    <ArrowDownRight className="h-3.5 w-3.5" />
                                  ) : null}
                                  {m.deltaValue >= 0 ? '+' : ''}
                                  {formatCurrency(m.deltaValue, activeCompany.currency)} (
                                  {m.deltaPct >= 0 ? '+' : ''}
                                  {formatPct(m.deltaPct)})
                                </span>
                              ) : (
                                `${m.deltaValue >= 0 ? '+' : ''}${formatCurrency(m.deltaValue, activeCompany.currency)}`
                              )}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-slate-500 dark:text-slate-400">
                              {fmt(m.previousFull)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: FINANCIAL GOALS */}
          {tab === 'goals' && (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <form
                onSubmit={handleSaveGoals}
                className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-5 dark:border-slate-800 dark:bg-[#131E33]"
              >
                <div>
                  <h2 className="text-base font-bold text-[#17213A] dark:text-white">
                    Configurar metas mensais ({periodComparison.currentPeriod.label})
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    As metas começam vazias — defina apenas os objectivos reais da sua empresa.
                    Deixe em branco qualquer meta que não pretenda acompanhar.
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Receita facturada mensal ({activeCompany.currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={revTargetInput}
                    onChange={(e) => setRevTargetInput(e.target.value)}
                    placeholder="Sem meta definida"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Lucro bruto mensal ({activeCompany.currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={grossTargetInput}
                    onChange={(e) => setGrossTargetInput(e.target.value)}
                    placeholder="Sem meta definida"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Lucro líquido estimado ({activeCompany.currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={netTargetInput}
                    onChange={(e) => setNetTargetInput(e.target.value)}
                    placeholder="Sem meta definida"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Redução de despesas vs período anterior (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={expRedInput}
                    onChange={(e) => setExpRedInput(e.target.value)}
                    placeholder="Sem meta definida"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-[#635BFF] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#5249F5]"
                  >
                    Guardar metas
                  </button>
                  <button
                    type="button"
                    onClick={handleClearGoals}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Limpar
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-7">
                {goalsProgress.map((g) => {
                  const meta = getGoalStatusMeta(g.status);
                  const barWidth =
                    g.progressPct !== null ? Math.max(0, Math.min(100, g.progressPct)) : 0;
                  return (
                    <div
                      key={g.key}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#17213A] dark:text-white">
                            {g.label}
                          </h3>
                          <span className={`shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-bold ${meta.badge}`}>
                            {meta.label}
                          </span>
                        </div>

                        <div className="mt-4 flex items-baseline justify-between gap-2">
                          <p className="text-xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
                            {g.unit === 'currency'
                              ? formatCurrency(g.current, activeCompany.currency)
                              : g.configured && g.status !== 'insufficient_data'
                                ? `${g.current >= 0 ? '-' : '+'}${formatPct(Math.abs(g.current))}`
                                : '—'}
                          </p>
                          <p className="text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                            {g.configured && g.target !== null
                              ? g.unit === 'currency'
                                ? `Meta: ${formatCurrency(g.target, activeCompany.currency)}`
                                : `Meta: -${formatPct(g.target)}`
                              : 'Sem meta'}
                          </p>
                        </div>

                        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r transition-all duration-300 ${meta.bar}`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        {g.progressPct !== null && (
                          <p className="mt-1.5 text-right text-[11px] font-bold text-slate-600 tabular-nums dark:text-slate-300">
                            {formatPct(Math.max(0, g.progressPct))} alcançado
                          </p>
                        )}
                      </div>

                      <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11.5px] leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        {g.note}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
