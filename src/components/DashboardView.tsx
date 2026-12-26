import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Box,
  Calculator,
  CheckCircle2,
  Clock,
  Coins,
  CreditCard,
  Database,
  FileText,
  Gem,
  Lightbulb,
  PieChart,
  PlayCircle,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AlertSeverity,
  ExpenseType,
  HistoryEntryType,
  ProductType,
  calcProductMetrics,
  formatCurrency,
  formatPct,
  formatTimestampPt,
  monthLabelPt,
} from '../types';
import { EvolutionDatum, FinancialEvolutionChart, Sparkline } from './Charts';

type PeriodKey = '6m' | '3m' | '12m';

function HeroCoinsIllustration() {
  return (
    <div className="relative hidden h-full w-full items-center justify-end lg:flex" aria-hidden="true">
      <svg viewBox="0 0 420 220" className="h-[210px] w-full max-w-[410px] overflow-visible">
        <defs>
          <radialGradient id="hero-glow" cx="55%" cy="55%" r="55%">
            <stop offset="0%" stopColor="#FFB547" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#3B82F6" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#101C38" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="coin-face" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFE29A" />
            <stop offset="50%" stopColor="#FFC145" />
            <stop offset="100%" stopColor="#D98A12" />
          </linearGradient>
          <linearGradient id="coin-side" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#B86B08" />
            <stop offset="35%" stopColor="#F5AE2B" />
            <stop offset="70%" stopColor="#FFE08C" />
            <stop offset="100%" stopColor="#A65E05" />
          </linearGradient>
          <linearGradient id="arrow-gold" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#D98A12" />
            <stop offset="55%" stopColor="#FFC84D" />
            <stop offset="100%" stopColor="#FFF0A8" />
          </linearGradient>
          <linearGradient id="bg-bar" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#635BFF" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#8AA8FF" stopOpacity="0.18" />
          </linearGradient>
        </defs>

        {/* Ambient glow */}
        <ellipse cx="195" cy="145" rx="170" ry="88" fill="url(#hero-glow)" />

        {/* Subtle background ascending bars */}
        <rect x="20" y="154" width="20" height="50" rx="4" fill="url(#bg-bar)" />
        <rect x="48" y="138" width="20" height="66" rx="4" fill="url(#bg-bar)" />
        <rect x="76" y="122" width="20" height="82" rx="4" fill="url(#bg-bar)" />
        <rect x="104" y="102" width="20" height="102" rx="4" fill="url(#bg-bar)" />
        <rect x="132" y="84" width="20" height="120" rx="4" fill="url(#bg-bar)" />

        {/* Coin stacks */}
        {[
          { x: 108, count: 4 },
          { x: 158, count: 6 },
          { x: 208, count: 8 },
          { x: 258, count: 10 },
        ].map((stack, si) => (
          <g key={si}>
            {Array.from({ length: stack.count }).map((_, ci) => {
              const cy = 198 - ci * 9.5;
              return (
                <g key={ci}>
                  <path
                    d={`M ${stack.x - 21} ${cy} v 6.5 c 0 4 9.4 7.2 21 7.2 s 21 -3.2 21 -7.2 v -6.5 z`}
                    fill="url(#coin-side)"
                  />
                  <ellipse
                    cx={stack.x}
                    cy={cy}
                    rx="21"
                    ry="7.2"
                    fill="url(#coin-face)"
                    stroke="#FFF2B8"
                    strokeOpacity="0.65"
                    strokeWidth="0.7"
                  />
                  {ci === stack.count - 1 && (
                    <ellipse
                      cx={stack.x}
                      cy={cy}
                      rx="14.5"
                      ry="4.8"
                      fill="none"
                      stroke="#B86B08"
                      strokeOpacity="0.4"
                      strokeWidth="1"
                    />
                  )}
                </g>
              );
            })}
          </g>
        ))}

        {/* Soaring golden growth arrow */}
        <path
          d="M 86 170 Q 170 120 264 58 L 252 46 L 296 36 L 284 78 L 273 68 Q 175 138 92 178 Z"
          fill="url(#arrow-gold)"
          opacity="0.96"
        />
        <path
          d="M 90 172 Q 172 124 268 60"
          fill="none"
          stroke="#FFF7D1"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.75"
        />

        {/* Subtle floor shine */}
        <ellipse cx="185" cy="208" rx="125" ry="6" fill="#FFC84D" opacity="0.16" />
      </svg>

      {/* Glass trophy callout badge matching reference */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 rounded-2xl border border-white/15 bg-[#112042]/80 px-4 py-3.5 shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFB547]/15 text-[#FFB547]">
            <Trophy className="h-5 w-5" />
          </div>
          <div className="whitespace-nowrap leading-snug">
            <p className="text-[13.5px] font-bold text-white">Mais Lucro</p>
            <p className="text-[12.5px] font-medium text-slate-300">Mais Crescimento</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardView() {
  const {
    activeCompany,
    products,
    activeSales,
    expenses,
    history,
    productSalesStats,
    totalRevenue,
    totalDirectCosts,
    grossProfit,
    grossMarginPct,
    totalCashReceived,
    totalReceivable,
    pendingSalesCount,
    intelligence,
    hasDemoDataLoaded,
    setActiveSection,
    setTutorialOpen,
    loadDemoData,
    clearCompanyData,
  } = useApp();

  const [period, setPeriod] = useState<PeriodKey>('6m');

  // Build real monthly series strictly from active company products & expenses
  const evolutionData: EvolutionDatum[] = useMemo(() => {
    const count = period === '3m' ? 3 : period === '12m' ? 12 : 6;
    const now = new Date();
    const buckets: { year: number; month: number; label: string; revenue: number; costs: number; profit: number }[] = [];

    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({
        year: d.getFullYear(),
        month: d.getMonth(),
        label: monthLabelPt(d.getMonth()),
        revenue: 0,
        costs: 0,
        profit: 0,
      });
    }

    const findBucket = (dateStr: string) => {
      if (!dateStr) return null;
      const parts = dateStr.split('T')[0].split('-');
      if (parts.length !== 3) return null;
      const y = Number(parts[0]);
      const m = Number(parts[1]) - 1;
      return buckets.find((b) => b.year === y && b.month === m) ?? null;
    };

    for (const s of activeSales) {
      const b = findBucket(s.date);
      if (b) {
        b.revenue += s.totalRevenue;
        b.costs += s.totalCost;
      }
    }

    for (const e of expenses) {
      const b = findBucket(e.date);
      if (b && e.type === ExpenseType.DIRECT) {
        b.costs += e.amount;
      }
    }

    for (const b of buckets) {
      b.profit = b.revenue - b.costs;
    }

    return buckets.map(({ label, revenue, costs, profit }) => ({
      label,
      revenue,
      costs,
      profit,
    }));
  }, [activeSales, expenses, period]);

  // Real sparkline trends computed from monthly buckets
  const sparklines = useMemo(() => {
    const prodCounts: number[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const cutoff = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      const count = products.filter((p) => new Date(p.createdAt) <= cutoff).length;
      prodCounts.push(count);
    }
    const revSeries = evolutionData.map((d) => Math.max(0, d.revenue));
    const profSeries = evolutionData.map((d) => Math.max(0, d.profit));
    const marginSeries = evolutionData.map((d) =>
      d.revenue > 0 ? Math.max(0, ((d.revenue - d.costs) / d.revenue) * 100) : 0
    );
    return { prodCounts, revSeries, profSeries, marginSeries };
  }, [evolutionData, products]);

  // Top profitable products sorted descending by margin percentage
  const topProducts = useMemo(() => {
    return products
      .map((p) => ({
        product: p,
        metrics: calcProductMetrics(p.unitCost, p.salePrice),
      }))
      .sort((a, b) => b.metrics.marginPct - a.metrics.marginPct)
      .slice(0, 4);
  }, [products]);

  const recentActivity = history.slice(0, 5);
  const isEmpty = products.length === 0 && activeSales.length === 0 && expenses.length === 0;

  const getProductIcon = (type: ProductType) => {
    if (type === ProductType.JEWELRY) {
      return {
        icon: Gem,
        bg: 'bg-[#FFF5E8] text-[#D97706] dark:bg-[#342615] dark:text-[#FFB547]',
      };
    }
    if (type === ProductType.SERVICE) {
      return {
        icon: BriefcaseIconFallback,
        bg: 'bg-[#F3EEFF] text-[#635BFF] dark:bg-[#231D42] dark:text-[#A5A0FF]',
      };
    }
    return {
      icon: Box,
      bg: 'bg-[#EFF4FF] text-[#2563EB] dark:bg-[#192847] dark:text-[#60A5FA]',
    };
  };

  const getHistoryMeta = (type: HistoryEntryType) => {
    switch (type) {
      case HistoryEntryType.SALE:
        return {
          icon: ShoppingBag,
          tone: 'bg-[#EAFBF5] text-[#00A88C] dark:bg-[#11312D] dark:text-[#00C9A7]',
        };
      case HistoryEntryType.PRODUCT:
        return {
          icon: CheckCircle2,
          tone: 'bg-[#EFF4FF] text-[#2563EB] dark:bg-[#1A2B4C] dark:text-[#60A5FA]',
        };
      case HistoryEntryType.CALCULATION:
        return {
          icon: Calculator,
          tone: 'bg-[#EFF4FF] text-[#2563EB] dark:bg-[#1A2B4C] dark:text-[#60A5FA]',
        };
      case HistoryEntryType.REPORT:
        return {
          icon: FileText,
          tone: 'bg-[#FFF5E8] text-[#D97706] dark:bg-[#342615] dark:text-[#FFB547]',
        };
      case HistoryEntryType.JEWELRY_SALE:
      case HistoryEntryType.JEWELRY_BUY:
        return {
          icon: Gem,
          tone: 'bg-[#FFF5E8] text-[#B45309] dark:bg-[#342615] dark:text-[#FFB547]',
        };
      default:
        return {
          icon: CreditCard,
          tone: 'bg-[#F3EEFF] text-[#635BFF] dark:bg-[#231D42] dark:text-[#A5A0FF]',
        };
    }
  };

  // Current month count of products added for variation label
  const currentMonthProductsCount = useMemo(() => {
    const now = new Date();
    return products.filter((p) => {
      const parts = p.createdAt.split('T')[0].split('-');
      return Number(parts[0]) === now.getFullYear() && Number(parts[1]) - 1 === now.getMonth();
    }).length;
  }, [products]);

  const monthDeltaPct = useMemo(() => {
    if (evolutionData.length < 2) return null;
    const curr = evolutionData[evolutionData.length - 1];
    const prev = evolutionData[evolutionData.length - 2];
    const revDelta = prev.revenue > 0 ? ((curr.revenue - prev.revenue) / prev.revenue) * 100 : null;
    const profDelta = prev.profit > 0 ? ((curr.profit - prev.profit) / prev.profit) * 100 : null;
    return { revDelta, profDelta };
  }, [evolutionData]);

  return (
    <div className="animate-view-enter space-y-5">
      {/* Main Hero Banner matching reference */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0A1530] via-[#101C38] to-[#1A3163] px-6 py-7 text-white shadow-lg shadow-[#101C38]/15 sm:px-8 sm:py-8">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#635BFF]/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-80 rounded-full bg-[#00C9A7]/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1
              className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-[34px]"
              style={{ textWrap: 'balance' }}
            >
              Bem-vindo ao <span className="text-[#00C9A7]">IP PROFIT!</span>
            </h1>
            <p className="mt-2 text-base font-semibold text-white/95 sm:text-lg">
              Conheça os seus números. Controle os seus lucros.
            </p>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
              Inteligência financeira para controlar custos, definir preços correctamente e aumentar
              a rentabilidade da sua empresa.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveSection('reports')}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#635BFF] to-[#746BFF] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#635BFF]/30 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[#635BFF]/40 whitespace-nowrap"
              >
                <BarChart3 className="h-4 w-4" />
                <span>Ver Relatórios</span>
              </button>
              <button
                type="button"
                onClick={() => setTutorialOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/[0.14] whitespace-nowrap"
              >
                <PlayCircle className="h-4 w-4" />
                <span>Ver Tutorial</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <HeroCoinsIllustration />
          </div>
        </div>
      </section>

      {/* Honest Session Data Notice Bar */}
      {isEmpty ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#635BFF]/20 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:px-5 dark:border-[#635BFF]/25 dark:bg-[#131E33]">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#17213A] dark:text-white">
                Comece a registar os dados reais da sua empresa
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Os indicadores abaixo reflectem exclusivamente os produtos, vendas e despesas
                registados pela sua empresa.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('products')}
              className="rounded-xl bg-[#635BFF] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5249F5] whitespace-nowrap"
            >
              Adicionar produto
            </button>
            <button
              type="button"
              onClick={loadDemoData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#17213A] transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FFB547]" />
              <span>Carregar exemplo</span>
            </button>
          </div>
        </div>
      ) : (
        hasDemoDataLoaded && (
          <div className="flex flex-col items-start justify-between gap-2.5 rounded-xl border border-[#FFB547]/35 bg-[#FFF9EC] px-4 py-2.5 text-xs sm:flex-row sm:items-center dark:border-[#FFB547]/30 dark:bg-[#2A2012]">
            <p className="text-[#7A4A04] dark:text-[#FFD68A]">
              <strong className="font-semibold">Dados de exemplo carregados:</strong> pode
              explorar os indicadores com estes valores ilustrativos ou limpar tudo para começar
              com os dados reais da sua empresa.
            </p>
            <button
              type="button"
              onClick={clearCompanyData}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#FFB547]/40 bg-white px-3 py-1.5 font-semibold text-[#9A5D00] transition-colors hover:bg-[#FFF3D6] dark:bg-[#1E170D] dark:text-[#FFD68A]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Limpar exemplo</span>
            </button>
          </div>
        )
      )}

      {/* 4 KPI Indicator Cards matching reference pastel surfaces */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total de Produtos */}
        <div className="flex items-end justify-between rounded-2xl border border-[#DCE6FF] bg-[#EFF4FF] p-4.5 shadow-sm transition-transform duration-150 hover:-translate-y-0.5 dark:border-[#24375C] dark:bg-[#15223C]">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#D8E5FF] text-[#2563EB] dark:bg-[#203660] dark:text-[#60A5FA]">
              <Box className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Total de Produtos
              </p>
              <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#17213A] tabular-nums dark:text-white">
                {products.length}
              </p>
              <p className="mt-0.5 inline-flex items-center gap-0.5 text-[11.5px] font-semibold text-[#2563EB] tabular-nums dark:text-[#60A5FA]">
                <ArrowUpRight className="h-3.5 w-3.5" />
                {currentMonthProductsCount > 0
                  ? `+${currentMonthProductsCount} este mês`
                  : '0 este mês'}
              </p>
            </div>
          </div>
          <Sparkline data={sparklines.prodCounts} color="#2563EB" gradientId="spk-blue" />
        </div>

        {/* Card 2: Receita Total */}
        <div className="flex items-end justify-between rounded-2xl border border-[#C9F3E6] bg-[#EAFBF5] p-4.5 shadow-sm transition-transform duration-150 hover:-translate-y-0.5 dark:border-[#1B4A41] dark:bg-[#102926]">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#C8F2E3] text-[#00A88C] dark:bg-[#163F39] dark:text-[#00C9A7]">
              <Coins className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Receita Total
              </p>
              <p className="mt-0.5 truncate text-[21px] font-extrabold tracking-tight text-[#17213A] tabular-nums dark:text-white">
                {formatCurrency(totalRevenue, activeCompany.currency)}
              </p>
              <p className="mt-0.5 inline-flex items-center gap-0.5 text-[11.5px] font-semibold text-[#008C75] tabular-nums dark:text-[#00C9A7]">
                {monthDeltaPct?.revDelta !== null && monthDeltaPct?.revDelta !== undefined
                  ? `${monthDeltaPct.revDelta >= 0 ? '+' : ''}${monthDeltaPct.revDelta.toFixed(0).replace('.', ',')}% vs mês ant.`
                  : `${activeSales.length} venda(s) activa(s)`}
              </p>
            </div>
          </div>
          <Sparkline data={sparklines.revSeries} color="#00C9A7" gradientId="spk-mint" />
        </div>

        {/* Card 3: Lucro Bruto */}
        <div className="flex items-end justify-between rounded-2xl border border-[#FFE5C2] bg-[#FFF5E8] p-4.5 shadow-sm transition-transform duration-150 hover:-translate-y-0.5 dark:border-[#4B361D] dark:bg-[#291E12]">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFE4C2] text-[#D97706] dark:bg-[#3F2D17] dark:text-[#FFB547]">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Lucro Bruto
              </p>
              <p className="mt-0.5 truncate text-[21px] font-extrabold tracking-tight text-[#17213A] tabular-nums dark:text-white">
                {formatCurrency(grossProfit, activeCompany.currency)}
              </p>
              <p className="mt-0.5 text-[11.5px] font-semibold text-[#B45309] tabular-nums dark:text-[#FFB547]">
                Custos dir.: {formatCurrency(totalDirectCosts, activeCompany.currency)}
              </p>
            </div>
          </div>
          <Sparkline data={sparklines.profSeries} color="#FFB547" gradientId="spk-amber" />
        </div>

        {/* Card 4: Margem Média */}
        <div className="flex items-end justify-between rounded-2xl border border-[#E2D8FF] bg-[#F3EEFF] p-4.5 shadow-sm transition-transform duration-150 hover:-translate-y-0.5 dark:border-[#342B5E] dark:bg-[#1D1836]">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#DFD5FF] text-[#635BFF] dark:bg-[#2D2457] dark:text-[#A5A0FF]">
              <PieChart className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Margem Média
              </p>
              <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#17213A] tabular-nums dark:text-white">
                {formatPct(grossMarginPct, 1)}
              </p>
              <p className="mt-0.5 text-[11.5px] font-semibold text-[#635BFF] dark:text-[#A5A0FF]">
                Lucro bruto / Receita
              </p>
            </div>
          </div>
          <Sparkline data={sparklines.marginSeries} color="#635BFF" gradientId="spk-indigo" />
        </div>
      </section>

      {/* Cash Received vs Pending Receivables Strip (from real active sales) */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-sm md:flex-row md:items-center dark:border-slate-800 dark:bg-[#131E33]">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Dinheiro efectivamente recebido
            </p>
            <p className="text-base font-extrabold text-[#008C75] tabular-nums dark:text-[#00C9A7]">
              {formatCurrency(totalCashReceived, activeCompany.currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Valores por receber (em aberto)
            </p>
            <p className="text-base font-extrabold text-[#B45309] tabular-nums dark:text-[#FFB547]">
              {formatCurrency(totalReceivable, activeCompany.currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Vendas pendentes / parciais
            </p>
            <p className="text-base font-extrabold text-[#17213A] tabular-nums dark:text-white">
              {pendingSalesCount}{' '}
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                de {activeSales.length} activa(s)
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveSection('sales')}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#101C38] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D2F5A] dark:bg-[#635BFF] dark:hover:bg-[#5249F5]"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          <span>Registar / gerir vendas</span>
        </button>
      </section>

      {/* IP PROFIT INTELLIGENCE Summary Strip */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#635BFF] to-[#00C9A7] text-white shadow-sm">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-[16px] font-extrabold text-[#17213A] dark:text-white">
                IP PROFIT INTELLIGENCE
              </h2>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                Resumo automático dos alertas mais importantes e recomendações prioritárias
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('intelligence')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF0FF] px-3.5 py-2 text-xs font-semibold text-[#635BFF] transition-colors hover:bg-[#E0E4FF] dark:bg-[#252052] dark:text-[#A5A0FF] dark:hover:bg-[#312A6B]"
          >
            <span>Abrir análise completa</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {!intelligence.hasAnyData ? (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Registe produtos, vendas ou despesas para activar os alertas de rentabilidade,
            análises de margem e recomendações automáticas.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Top 3 Priority Alerts */}
            <div className="space-y-2.5 lg:col-span-7">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <span>Alertas prioritários</span>
                <span className="tabular-nums">
                  {intelligence.alertCounts.critical} crítico(s) ·{' '}
                  {intelligence.alertCounts.warning} atenção
                </span>
              </div>
              {intelligence.alerts.length === 0 ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-[#C9F3E6] bg-[#EAFBF5] px-3.5 py-3 text-xs font-medium text-[#007763] dark:border-[#1B4A41] dark:bg-[#102926] dark:text-[#00C9A7]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Nenhum alerta crítico ou de atenção detectado nos dados actuais.</span>
                </div>
              ) : (
                intelligence.alerts.slice(0, 3).map((alert) => {
                  const isCrit = alert.severity === AlertSeverity.CRITICAL;
                  const isWarn = alert.severity === AlertSeverity.WARNING;
                  const boxClass = isCrit
                    ? 'border-rose-200/80 bg-rose-50/70 dark:border-rose-500/25 dark:bg-rose-500/10'
                    : isWarn
                      ? 'border-[#FFE5C2] bg-[#FFF8EE] dark:border-[#4B361D] dark:bg-[#291E12]'
                      : 'border-[#DCE6FF] bg-[#F4F7FF] dark:border-[#24375C] dark:bg-[#15223C]';
                  const iconColor = isCrit
                    ? 'text-rose-600 dark:text-rose-400'
                    : isWarn
                      ? 'text-[#D97706] dark:text-[#FFB547]'
                      : 'text-[#2563EB] dark:text-[#60A5FA]';
                  const badgeClass = isCrit
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                    : isWarn
                      ? 'bg-[#FFE4C2] text-[#B45309] dark:bg-[#3F2D17] dark:text-[#FFB547]'
                      : 'bg-[#DCE6FF] text-[#2563EB] dark:bg-[#203660] dark:text-[#93C5FD]';
                  return (
                    <button
                      key={alert.id}
                      type="button"
                      onClick={() => setActiveSection('intelligence')}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-opacity hover:opacity-90 ${boxClass}`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {isCrit ? (
                          <ShieldAlert className={`h-4 w-4 shrink-0 ${iconColor}`} />
                        ) : (
                          <AlertTriangle className={`h-4 w-4 shrink-0 ${iconColor}`} />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#17213A] dark:text-white">
                            {alert.title}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {alert.typeLabel}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {alert.amount !== undefined && (
                          <span className="hidden text-xs font-extrabold text-[#17213A] tabular-nums sm:inline dark:text-white">
                            {formatCurrency(alert.amount, activeCompany.currency)}
                          </span>
                        )}
                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}>
                          {alert.severity}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Top 2 Priority Recommendations */}
            <div className="space-y-2.5 lg:col-span-5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Recomendações prioritárias
              </p>
              {intelligence.recommendations.length === 0 ? (
                <p className="rounded-xl bg-[#F7F9FE] px-3.5 py-3 text-xs text-slate-500 dark:bg-[#182640] dark:text-slate-400">
                  Sem recomendações adicionais neste momento.
                </p>
              ) : (
                intelligence.recommendations.slice(0, 2).map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setActiveSection(rec.targetSection)}
                    className="flex w-full items-start gap-2.5 rounded-xl border border-slate-200/80 bg-[#F7F9FE] px-3.5 py-2.5 text-left transition-colors hover:border-[#635BFF]/40 dark:border-slate-700/80 dark:bg-[#182640]"
                  >
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#635BFF] dark:text-[#A5A0FF]" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#17213A] dark:text-white">
                        {rec.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {rec.rationale}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </section>

      {/* Financial Evolution Chart + Most Profitable Products */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-8 dark:border-slate-800 dark:bg-[#131E33]">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="h-5 w-5 text-[#635BFF]" />
              <h2 className="text-[17px] font-bold text-[#17213A] dark:text-white">
                Evolução Financeira
              </h2>
            </div>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodKey)}
              className="rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-1.5 text-xs font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-slate-200"
              aria-label="Seleccionar período de análise"
            >
              <option value="3m">Últimos 3 Meses</option>
              <option value="6m">Últimos 6 Meses</option>
              <option value="12m">Últimos 12 Meses</option>
            </select>
          </div>

          <FinancialEvolutionChart
            data={evolutionData}
            currency={activeCompany.currency}
            compact={activeCompany.compactCharts}
            onEmptyAction={loadDemoData}
          />
        </div>

        {/* Most Profitable Products */}
        <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-4 dark:border-slate-800 dark:bg-[#131E33]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-[#FFB547]" />
              <h2 className="text-[17px] font-bold text-[#17213A] dark:text-white">
                Produtos Mais Rentáveis
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('products')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#635BFF] transition-colors hover:text-[#4B43E5] whitespace-nowrap"
            >
              <span>Ver todos</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {topProducts.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center dark:border-slate-700">
              <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                <Box className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-[#17213A] dark:text-white">
                Ainda sem produtos
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Adicione produtos ou serviços para ver o ranking automático de margens.
              </p>
              <button
                type="button"
                onClick={() => setActiveSection('products')}
                className="mt-3 rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5249F5]"
              >
                Registar primeiro produto
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {topProducts.map(({ product, metrics }, idx) => {
                const { icon: PIcon, bg } = getProductIcon(product.type);
                const clampedBar = Math.max(4, Math.min(100, metrics.marginPct));
                const barGradient =
                  idx === 0
                    ? 'from-[#00C9A7] to-[#10B981]'
                    : idx === 1
                      ? 'from-[#3B82F6] to-[#635BFF]'
                      : 'from-[#FFB547] to-[#F59E0B]';

                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => setActiveSection('products')}
                    className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <span className="w-4 shrink-0 text-center text-sm font-bold text-slate-400 tabular-nums">
                      {idx + 1}
                    </span>
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${bg}`}
                    >
                      <PIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-bold text-[#17213A] dark:text-white">
                          {product.name}
                        </p>
                        <span className="shrink-0 text-[11px] font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                          {formatCurrency(metrics.unitProfit, activeCompany.currency)}
                        </span>
                      </div>
                      <p className="text-[11.5px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
                        Margem: {formatPct(metrics.marginPct)} ·{' '}
                        {productSalesStats[product.id]?.quantitySold ?? 0} un. vendida(s)
                      </p>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${barGradient}`}
                          style={{ width: `${clampedBar}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Quick Actions + Recent Activity */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Quick Actions */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-7 dark:border-slate-800 dark:bg-[#131E33]">
          <div className="mb-4 flex items-center gap-2">
            <Zap className="h-5 w-5 text-[#635BFF]" />
            <h2 className="text-[17px] font-bold text-[#17213A] dark:text-white">Ações Rápidas</h2>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <button
              type="button"
              onClick={() => setActiveSection('sales')}
              className="group flex flex-col items-center justify-center rounded-2xl border border-[#C9F3E6] bg-[#EAFBF5] px-2.5 py-4 text-center transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md dark:border-[#1B4A41] dark:bg-[#102926]"
            >
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#C8F2E3] text-[#00A88C] transition-transform group-hover:scale-105 dark:bg-[#163F39] dark:text-[#00C9A7]">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <span className="text-[12.5px] font-bold leading-snug text-[#17213A] dark:text-white">
                Registar Venda
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('calculator')}
              className="group flex flex-col items-center justify-center rounded-2xl border border-[#DCE6FF] bg-[#EFF4FF] px-2.5 py-4 text-center transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md dark:border-[#24375C] dark:bg-[#15223C]"
            >
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#D8E5FF] text-[#2563EB] transition-transform group-hover:scale-105 dark:bg-[#203660] dark:text-[#60A5FA]">
                <Calculator className="h-5 w-5" />
              </div>
              <span className="text-[12.5px] font-bold leading-snug text-[#17213A] dark:text-white">
                Calculadora
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('products')}
              className="group flex flex-col items-center justify-center rounded-2xl border border-[#DCE6FF] bg-[#EFF4FF]/70 px-2.5 py-4 text-center transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md dark:border-[#24375C] dark:bg-[#15223C]"
            >
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#D8E5FF] text-[#635BFF] transition-transform group-hover:scale-105 dark:bg-[#203660] dark:text-[#A5A0FF]">
                <Box className="h-5 w-5" />
              </div>
              <span className="text-[12.5px] font-bold leading-snug text-[#17213A] dark:text-white">
                Produtos
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('reports')}
              className="group flex flex-col items-center justify-center rounded-2xl border border-[#FFE5C2] bg-[#FFF5E8] px-2.5 py-4 text-center transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md dark:border-[#4B361D] dark:bg-[#291E12]"
            >
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFE4C2] text-[#D97706] transition-transform group-hover:scale-105 dark:bg-[#3F2D17] dark:text-[#FFB547]">
                <FileText className="h-5 w-5" />
              </div>
              <span className="text-[12.5px] font-bold leading-snug text-[#17213A] dark:text-white">
                Relatórios
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('jewelry')}
              className="group flex flex-col items-center justify-center rounded-2xl border border-[#E2D8FF] bg-[#F3EEFF] px-2.5 py-4 text-center transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md dark:border-[#342B5E] dark:bg-[#1D1836]"
            >
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#DFD5FF] text-[#635BFF] transition-transform group-hover:scale-105 dark:bg-[#2D2457] dark:text-[#A5A0FF]">
                <Gem className="h-5 w-5" />
              </div>
              <span className="text-[12.5px] font-bold leading-snug text-[#17213A] dark:text-white">
                Ourivesaria
              </span>
            </button>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-5 dark:border-slate-800 dark:bg-[#131E33]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#17213A] dark:text-slate-200" />
              <h2 className="text-[17px] font-bold text-[#17213A] dark:text-white">
                Actividade Recente
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('history')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#635BFF] transition-colors hover:text-[#4B43E5] whitespace-nowrap"
            >
              <span>Ver todas</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentActivity.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center dark:border-slate-700">
              <p className="text-sm font-semibold text-[#17213A] dark:text-white">
                Sem operações registadas
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                As suas acções (produtos, despesas, cálculos e relatórios) aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentActivity.map((item) => {
                const { icon: AIcon, tone } = getHistoryMeta(item.type);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection('history')}
                    className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tone}`}
                      >
                        <AIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-[#17213A] dark:text-white">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {item.type}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11.5px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
                      {formatTimestampPt(item.timestamp)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function BriefcaseIconFallback({ className }: { className?: string }) {
  return <Zap className={className} />;
}
