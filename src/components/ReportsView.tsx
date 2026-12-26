import React, { useMemo, useState } from 'react';
import { Download, Lock, Printer, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ExpenseType,
  downloadCsv,
  formatCurrency,
  formatDateDDMMYYYY,
  formatPct,
  monthLabelPt,
  todayISO,
} from '../types';
import { EvolutionDatum, FinancialEvolutionChart } from './Charts';

type ReportPeriod = 'all' | '3m' | '6m' | '12m';

const PERIOD_LABELS: Record<ReportPeriod, string> = {
  all: 'Todo o histórico registado',
  '3m': 'Últimos 3 meses',
  '6m': 'Últimos 6 meses',
  '12m': 'Últimos 12 meses',
};

export function ReportsView() {
  const {
    activeCompany,
    activeSales,
    expenses,
    logReportExport,
    loadDemoData,
    canAccessFeature,
    openUpgradePrompt,
  } = useApp();
  const [period, setPeriod] = useState<ReportPeriod>('6m');
  const canCsv = canAccessFeature('export_csv');
  const canPdf = canAccessFeature('export_pdf');

  const { scopedSales, scopedExpenses } = useMemo(() => {
    if (period === 'all') {
      return { scopedSales: activeSales, scopedExpenses: expenses };
    }
    const months = period === '3m' ? 3 : period === '6m' ? 6 : 12;
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - months);

    return {
      scopedSales: activeSales.filter((s) => new Date(s.date) >= cutoff),
      scopedExpenses: expenses.filter((e) => new Date(e.date) >= cutoff),
    };
  }, [activeSales, expenses, period]);

  const metrics = useMemo(() => {
    const revenue = scopedSales.reduce((s, v) => s + v.totalRevenue, 0);
    const productCosts = scopedSales.reduce((s, v) => s + v.totalCost, 0);
    const cashReceived = scopedSales.reduce((s, v) => s + v.amountReceived, 0);
    const receivable = scopedSales.reduce((s, v) => s + v.amountDue, 0);
    const directExpenses = scopedExpenses
      .filter((e) => e.type === ExpenseType.DIRECT)
      .reduce((s, e) => s + e.amount, 0);
    const operationalExpenses = scopedExpenses
      .filter((e) => e.type === ExpenseType.OPERATIONAL)
      .reduce((s, e) => s + e.amount, 0);

    const totalDirectCosts = productCosts + directExpenses;
    const grossProfit = revenue - totalDirectCosts;
    const grossMargin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
    const netProfitEst = grossProfit - operationalExpenses;
    const netMarginEst = revenue > 0 ? (netProfitEst / revenue) * 100 : 0;

    return {
      revenue,
      productCosts,
      cashReceived,
      receivable,
      directExpenses,
      operationalExpenses,
      totalDirectCosts,
      grossProfit,
      grossMargin,
      netProfitEst,
      netMarginEst,
    };
  }, [scopedExpenses, scopedSales]);

  const evolutionData: EvolutionDatum[] = useMemo(() => {
    const count = period === '3m' ? 3 : period === '12m' ? 12 : 6;
    const now = new Date();
    const buckets = Array.from({ length: count }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
      return {
        year: d.getFullYear(),
        month: d.getMonth(),
        label: monthLabelPt(d.getMonth()),
        revenue: 0,
        costs: 0,
        profit: 0,
      };
    });

    const findBucket = (ds: string) => {
      const pts = ds.split('T')[0].split('-');
      if (pts.length !== 3) return null;
      return buckets.find((b) => b.year === Number(pts[0]) && b.month === Number(pts[1]) - 1);
    };

    scopedSales.forEach((s) => {
      const b = findBucket(s.date);
      if (b) {
        b.revenue += s.totalRevenue;
        b.costs += s.totalCost;
      }
    });
    scopedExpenses.forEach((e) => {
      const b = findBucket(e.date);
      if (b) {
        b.costs += e.amount;
      }
    });
    buckets.forEach((b) => {
      b.profit = b.revenue - b.costs;
    });
    return buckets.map(({ label, revenue, costs, profit }) => ({ label, revenue, costs, profit }));
  }, [period, scopedExpenses, scopedSales]);

  const productProfitability = useMemo(() => {
    const map = new Map<
      string,
      { name: string; category: string; qty: number; revenueTotal: number; costTotal: number }
    >();
    for (const sale of scopedSales) {
      const ratio = sale.subtotal > 0 ? sale.totalRevenue / sale.subtotal : 1;
      for (const item of sale.items) {
        const lineRev = item.unitPrice * item.quantity * ratio;
        const lineCost = item.unitCost * item.quantity;
        const cur = map.get(item.productId) ?? {
          name: item.productName,
          category: item.category,
          qty: 0,
          revenueTotal: 0,
          costTotal: 0,
        };
        cur.qty += item.quantity;
        cur.revenueTotal += lineRev;
        cur.costTotal += lineCost;
        map.set(item.productId, cur);
      }
    }
    return Array.from(map.entries())
      .map(([id, row]) => {
        const profitTotal = row.revenueTotal - row.costTotal;
        const marginPct = row.revenueTotal > 0 ? (profitTotal / row.revenueTotal) * 100 : 0;
        return { id, ...row, profitTotal, marginPct };
      })
      .sort((a, b) => b.profitTotal - a.profitTotal);
  }, [scopedSales]);

  const expenseBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    scopedExpenses.forEach((e) => {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
    });
    return Array.from(map.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [scopedExpenses]);

  const totalExpenses = metrics.directExpenses + metrics.operationalExpenses;

  const handleExportCsv = () => {
    const headers = [
      'Secção',
      'Código / Nome',
      'Cliente / Categoria / Estado',
      'Data',
      'Custo',
      'Receita / Valor',
      'Recebido',
      'Por Receber',
      'Lucro',
      'Margem (%)',
    ];
    const rows: (string | number)[][] = [
      [
        'RESUMO',
        'Receita Total (Vendas activas)',
        PERIOD_LABELS[period],
        formatDateDDMMYYYY(todayISO()),
        metrics.totalDirectCosts.toFixed(2),
        metrics.revenue.toFixed(2),
        metrics.cashReceived.toFixed(2),
        metrics.receivable.toFixed(2),
        metrics.grossProfit.toFixed(2),
        metrics.grossMargin.toFixed(1),
      ],
      [
        'RESUMO',
        'Lucro Líquido Estimado',
        `Após Desp. Operacionais (${metrics.operationalExpenses.toFixed(2)})`,
        '',
        '',
        '',
        '',
        '',
        metrics.netProfitEst.toFixed(2),
        metrics.netMarginEst.toFixed(1),
      ],
      ...scopedSales.map((s) => [
        'VENDA',
        s.code,
        `${s.clientName || 'N/I'} | ${s.paymentMethod} | ${s.status}`,
        formatDateDDMMYYYY(s.date),
        s.totalCost.toFixed(2),
        s.totalRevenue.toFixed(2),
        s.amountReceived.toFixed(2),
        s.amountDue.toFixed(2),
        s.grossProfit.toFixed(2),
        s.marginPct.toFixed(1),
      ]),
      ...productProfitability.map((row) => [
        'PRODUTO',
        row.name,
        `${row.category} (${row.qty} un.)`,
        '',
        row.costTotal.toFixed(2),
        row.revenueTotal.toFixed(2),
        '',
        '',
        row.profitTotal.toFixed(2),
        row.marginPct.toFixed(1),
      ]),
      ...scopedExpenses.map((e) => [
        'DESPESA',
        e.description,
        `${e.category} (${e.type})`,
        formatDateDDMMYYYY(e.date),
        e.amount.toFixed(2),
        '',
        '',
        '',
        '',
        '',
      ]),
    ];

    const safeName = (activeCompany.tradeName || 'ip-profit')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    downloadCsv(`relatorio-${safeName}-${todayISO()}.csv`, headers, rows);
    logReportExport('CSV', PERIOD_LABELS[period]);
  };

  const handleExportPdf = () => {
    logReportExport('PDF', PERIOD_LABELS[period]);
    window.setTimeout(() => {
      window.print();
    }, 120);
  };

  const isEmpty = scopedSales.length === 0 && scopedExpenses.length === 0;

  return (
    <div className="animate-view-enter space-y-5">
      {/* Print-only header */}
      <div className="print-only mb-6 hidden border-b-2 border-[#101C38] pb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-[#101C38]">IP PROFIT</h1>
            <p className="text-xs text-slate-600">
              Relatório Financeiro · {activeCompany.tradeName || activeCompany.name}
            </p>
            {activeCompany.taxId && (
              <p className="text-xs text-slate-500">NIF: {activeCompany.taxId}</p>
            )}
          </div>
          <div className="text-right text-xs text-slate-600">
            <p>Período: {PERIOD_LABELS[period]}</p>
            <p>Emitido em: {formatDateDDMMYYYY(todayISO())}</p>
            <p className="font-semibold text-[#101C38]">IP DIGITAL AO</p>
          </div>
        </div>
      </div>

      {/* Screen header */}
      <div className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#17213A] dark:text-white">
            Relatórios Financeiros
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Demonstração clara entre Lucro Bruto e Lucro Líquido Estimado, com exportação CSV e PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as ReportPeriod)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#131E33] dark:text-white"
          >
            <option value="3m">Últimos 3 Meses</option>
            <option value="6m">Últimos 6 Meses</option>
            <option value="12m">Últimos 12 Meses</option>
            <option value="all">Todo o período</option>
          </select>

          <button
            type="button"
            onClick={() => (canCsv ? handleExportCsv() : openUpgradePrompt('export_csv'))}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#17213A] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131E33] dark:text-white dark:hover:bg-slate-800"
          >
            {canCsv ? (
              <Download className="h-4 w-4 text-[#00A88C]" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-[#635BFF]" />
            )}
            <span>Exportar CSV</span>
            {!canCsv && (
              <span className="rounded bg-[#EEF0FF] px-1.5 py-0.5 text-[9.5px] font-bold text-[#635BFF] dark:bg-[#252052] dark:text-[#A5A0FF]">
                BUSINESS
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => (canPdf ? handleExportPdf() : openUpgradePrompt('export_pdf'))}
            className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-[#635BFF]/25 transition-colors hover:bg-[#5249F5]"
          >
            {canPdf ? (
              <Printer className="h-4 w-4" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-white/90" />
            )}
            <span>Exportar PDF</span>
            {!canPdf && (
              <span className="rounded bg-white/20 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                ENTERPRISE
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Clear Profit Statement Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="print-card rounded-2xl border border-[#C9F3E6] bg-[#EAFBF5] p-4.5 dark:border-[#1B4A41] dark:bg-[#102926]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Receita total</p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(metrics.revenue, activeCompany.currency)}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
            Vendas registadas de produtos
          </p>
        </div>

        <div className="print-card rounded-2xl border border-[#DCE6FF] bg-[#EFF4FF] p-4.5 dark:border-[#24375C] dark:bg-[#15223C]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Custos directos totais
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(metrics.totalDirectCosts, activeCompany.currency)}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500 tabular-nums dark:text-slate-400">
            Produtos {formatCurrency(metrics.productCosts, activeCompany.currency)} + Desp. dir.{' '}
            {formatCurrency(metrics.directExpenses, activeCompany.currency)}
          </p>
        </div>

        <div className="print-card rounded-2xl border border-[#FFE5C2] bg-[#FFF5E8] p-4.5 dark:border-[#4B361D] dark:bg-[#291E12]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Lucro bruto</p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(metrics.grossProfit, activeCompany.currency)}
          </p>
          <p className="mt-0.5 text-[11.5px] font-semibold text-[#B45309] tabular-nums dark:text-[#FFB547]">
            Margem bruta: {formatPct(metrics.grossMargin)}
          </p>
        </div>

        <div className="print-card rounded-2xl border border-[#E2D8FF] bg-[#F3EEFF] p-4.5 dark:border-[#342B5E] dark:bg-[#1D1836]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Lucro líquido estimado
          </p>
          <p
            className={`mt-1 text-2xl font-extrabold tabular-nums ${
              metrics.netProfitEst >= 0
                ? 'text-[#17213A] dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(metrics.netProfitEst, activeCompany.currency)}
          </p>
          <p className="mt-0.5 text-[11.5px] font-semibold text-[#635BFF] tabular-nums dark:text-[#A5A0FF]">
            Margem líq. est.: {formatPct(metrics.netMarginEst)}
          </p>
        </div>
      </div>

      {/* Cash Received vs Pending Receivables distinction */}
      <div className="print-card grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:grid-cols-3 dark:border-slate-800 dark:bg-[#131E33]">
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Vendas activas no período
          </p>
          <p className="mt-0.5 text-lg font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {scopedSales.length} venda(s)
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Dinheiro efectivamente recebido
          </p>
          <p className="mt-0.5 text-lg font-extrabold text-[#008C75] tabular-nums dark:text-[#00C9A7]">
            {formatCurrency(metrics.cashReceived, activeCompany.currency)}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Valores por receber (pendentes/parciais)
          </p>
          <p className="mt-0.5 text-lg font-extrabold text-[#B45309] tabular-nums dark:text-[#FFB547]">
            {formatCurrency(metrics.receivable, activeCompany.currency)}
          </p>
        </div>
      </div>

      {/* Note distinguishing Gross vs Estimated Net */}
      <div className="print-card rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#131E33] dark:text-slate-300">
        <strong>Base de cálculo:</strong> Receita considera apenas vendas não canceladas. Lucro
        Bruto = Receita − (Custo dos Produtos Vendidos + Despesas Directas). Lucro Líquido Estimado
        = Lucro Bruto − Despesas Operacionais (
        {formatCurrency(metrics.operationalExpenses, activeCompany.currency)}). Vendas pendentes não
        entram em <em>Dinheiro recebido</em>.
      </div>

      {/* Evolution chart */}
      <div className="print-card rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
        <h2 className="mb-1 text-base font-bold text-[#17213A] dark:text-white">
          Evolução financeira ({PERIOD_LABELS[period]})
        </h2>
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
          Inclui receita registada, custos totais (produtos + despesas) e resultado por mês.
        </p>
        <FinancialEvolutionChart
          data={evolutionData}
          currency={activeCompany.currency}
          onEmptyAction={isEmpty ? loadDemoData : undefined}
        />
      </div>

      {/* Product Profitability + Expense Breakdown */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="print-card rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-8 dark:border-slate-800 dark:bg-[#131E33]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#17213A] dark:text-white">
              Rentabilidade por produto / serviço
            </h2>
            {isEmpty && (
              <button
                type="button"
                onClick={loadDemoData}
                className="no-print inline-flex items-center gap-1 text-xs font-semibold text-[#635BFF] hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Carregar exemplo
              </button>
            )}
          </div>

          {productProfitability.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Sem produtos neste período.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-[#F8FAFE] text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#182640] dark:text-slate-300">
                    <th className="px-3 py-2.5">Produto</th>
                    <th className="px-3 py-2.5 text-right">Qtd.</th>
                    <th className="px-3 py-2.5 text-right">Receita</th>
                    <th className="px-3 py-2.5 text-right">Lucro Total</th>
                    <th className="px-3 py-2.5 text-right">Margem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {productProfitability.map((row) => (
                    <tr key={row.id}>
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-[#17213A] dark:text-white">{row.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {row.category}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                        {row.qty}
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium tabular-nums text-[#17213A] dark:text-white">
                        {formatCurrency(row.revenueTotal, activeCompany.currency)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold tabular-nums text-[#008C75] dark:text-[#00C9A7]">
                        {formatCurrency(row.profitTotal, activeCompany.currency)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold tabular-nums text-[#635BFF] dark:text-[#A5A0FF]">
                        {formatPct(row.marginPct)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="print-card rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-4 dark:border-slate-800 dark:bg-[#131E33]">
          <h2 className="mb-4 text-base font-bold text-[#17213A] dark:text-white">
            Despesas por categoria
          </h2>
          {expenseBreakdown.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Sem despesas neste período.
            </p>
          ) : (
            <div className="space-y-3">
              {expenseBreakdown.map((item) => {
                const share = totalExpenses > 0 ? (item.amount / totalExpenses) * 100 : 0;
                return (
                  <div key={item.category}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#17213A] dark:text-white">
                        {item.category}
                      </span>
                      <span className="tabular-nums text-slate-500 dark:text-slate-400">
                        {formatCurrency(item.amount, activeCompany.currency)} ({formatPct(share)})
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-[#635BFF]"
                        style={{ width: `${Math.max(4, share)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
