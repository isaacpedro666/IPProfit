import {
  AlertSeverity,
  CurrencyCode,
  Expense,
  ExpenseType,
  FinancialGoals,
  NavSection,
  Product,
  Sale,
  SaleStatus,
  calcProductMetrics,
  formatCurrency,
  formatPct,
  monthLabelPt,
} from '../types';

export interface ProductSalesStatInput {
  quantitySold: number;
  revenue: number;
  cost: number;
  profit: number;
}

export interface IntelligenceInput {
  products: Product[];
  activeSales: Sale[]; // Strictly excluding SaleStatus.CANCELLED
  expenses: Expense[];
  productSalesStats: Record<string, ProductSalesStatInput>;
  minMarginPct: number | null;
  goals: FinancialGoals;
  currency: CurrencyCode;
  referenceDate?: Date;
}

export type AlertType =
  | 'price_below_cost'
  | 'sold_at_loss'
  | 'below_min_margin'
  | 'margin_drop'
  | 'high_operational_expenses'
  | 'category_expense_spike'
  | 'receivables_open'
  | 'client_pending';

export interface IntelligenceAlert {
  id: string;
  type: AlertType;
  typeLabel: string;
  severity: AlertSeverity;
  title: string;
  amount?: number;
  explanation: string;
  recommendation: string;
  targetSection: NavSection;
}

export interface ProductInsightRow {
  productId: string;
  name: string;
  category: string;
  unitCost: number;
  salePrice: number;
  catalogProfit: number;
  catalogMarginPct: number;
  quantitySold: number;
  realizedRevenue: number;
  realizedCost: number;
  realizedProfit: number;
  realizedMarginPct: number | null; // null if not yet sold
  profitSharePct: number; // share of total positive/net realized product gross profit
  effectiveMarginPct: number; // realized when sold, otherwise catalog
  isCatalogLoss: boolean;
  isRealizedLoss: boolean;
  marginSource: 'realizada' | 'catálogo';
}

export interface MarginDropInsight {
  productId: string;
  productName: string;
  saleCode: string;
  saleDate: string;
  habitualMarginPct: number;
  latestMarginPct: number;
  dropPoints: number;
  salesCount: number;
  estimatedImpact: number; // monetary gap vs habitual margin on latest sale line revenue
}

export interface ProductAnalysis {
  allRows: ProductInsightRow[];
  soldCount: number;
  topAbsoluteProfit: ProductInsightRow[];
  topMargin: ProductInsightRow[];
  lowestMargin: ProductInsightRow[];
  lossProducts: ProductInsightRow[]; // sold with loss OR catalog price < cost
  soldAtLoss: ProductInsightRow[];
  catalogBelowCost: ProductInsightRow[];
  profitContributors: ProductInsightRow[];
  totalRealizedProductProfit: number;
  totalPositiveProductProfit: number;
  marginDrops: MarginDropInsight[];
}

export interface CategoryExpenseInsight {
  category: string;
  amount: number;
  directAmount: number;
  operationalAmount: number;
  sharePct: number;
  currentPeriodAmount: number;
  prevPeriodAmount: number;
  deltaValue: number;
  deltaPct: number | null; // null when prevPeriodAmount === 0
  hasSignificantIncrease: boolean;
}

export interface MonthlyExpensePoint {
  key: string; // YYYY-MM
  label: string;
  direct: number;
  operational: number;
  total: number;
}

export interface ExpenseAnalysis {
  totalAllTime: number;
  directTotal: number;
  operationalTotal: number;
  directSharePct: number;
  operationalSharePct: number;
  byCategory: CategoryExpenseInsight[];
  topCategories: CategoryExpenseInsight[];
  monthlyEvolution: MonthlyExpensePoint[];
  significantIncreases: CategoryExpenseInsight[];
}

export interface PeriodSnapshot {
  key: string; // YYYY-MM
  label: string;
  startDay: number;
  endDay: number;
  daysInMonth: number;
  revenue: number;
  cashReceived: number;
  receivable: number;
  productCosts: number;
  directExpenses: number;
  operationalExpenses: number;
  totalExpenses: number; // direct + operational
  totalDirectCosts: number; // productCosts + directExpenses
  grossProfit: number; // revenue - totalDirectCosts
  estimatedNetProfit: number; // grossProfit - operationalExpenses
  grossMarginPct: number; // revenue > 0 ? grossProfit / revenue * 100 : 0
  netMarginPct: number; // revenue > 0 ? estimatedNetProfit / revenue * 100 : 0
  salesCount: number;
  expensesCount: number;
}

export interface MetricDelta {
  key:
    | 'revenue'
    | 'cashReceived'
    | 'grossProfit'
    | 'totalExpenses'
    | 'operationalExpenses'
    | 'estimatedNetProfit'
    | 'grossMarginPct';
  label: string;
  current: number;
  previousEquivalent: number;
  previousFull: number;
  deltaValue: number;
  deltaPct: number | null; // null when previousEquivalent <= 0 (or non-comparable)
  isPercentagePoint?: boolean;
  lowerIsBetter?: boolean;
}

export interface PeriodComparison {
  isCurrentMonthIncomplete: boolean;
  cutoffDay: number;
  daysInCurrentMonth: number;
  daysInPreviousMonth: number;
  currentPeriod: PeriodSnapshot;
  previousEquivalent: PeriodSnapshot;
  previousFull: PeriodSnapshot;
  hasAnyCurrentData: boolean;
  hasAnyPreviousData: boolean;
  canCompare: boolean;
  metrics: MetricDelta[];
  explanationNote: string;
}

export interface ClientPendingSummary {
  clientName: string;
  pendingCount: number;
  amountDue: number;
  totalRevenue: number;
}

export interface BusinessRecommendation {
  id: string;
  priority: 'alta' | 'média' | 'baixa';
  title: string;
  rationale: string;
  actionLabel: string;
  targetSection: NavSection;
}

export type GoalStatus = 'not_set' | 'achieved' | 'on_track' | 'at_risk' | 'insufficient_data';

export interface GoalProgress {
  key: 'revenueTarget' | 'grossProfitTarget' | 'netProfitTarget' | 'expenseReductionPct';
  label: string;
  unit: 'currency' | 'percent';
  configured: boolean;
  target: number | null;
  current: number;
  progressPct: number | null; // 0..100+ clamped only for bar rendering in UI
  remaining: number | null;
  status: GoalStatus;
  note: string;
}

export interface FinancialIntelligenceReport {
  hasAnyData: boolean;
  alerts: IntelligenceAlert[];
  alertCounts: {
    critical: number;
    warning: number;
    info: number;
    total: number;
  };
  productAnalysis: ProductAnalysis;
  expenseAnalysis: ExpenseAnalysis;
  periodComparison: PeriodComparison;
  clientPendings: ClientPendingSummary[];
  totalReceivableOpen: number;
  pendingSalesCount: number;
  recommendations: BusinessRecommendation[];
  goalsProgress: GoalProgress[];
}

// --- Internal Date Helpers (pure, timezone-safe YYYY-MM-DD parsing) ---

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function monthKeyFromDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

function daysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

function parseDateParts(isoDate: string): { year: number; month: number; day: number; monthKey: string } | null {
  if (!isoDate) return null;
  const part = isoDate.split('T')[0];
  const segs = part.split('-');
  if (segs.length !== 3) return null;
  const year = Number(segs[0]);
  const month = Number(segs[1]);
  const day = Number(segs[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return null;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day, monthKey: `${year}-${pad2(month)}` };
}

function buildSnapshot(
  monthKey: string,
  label: string,
  startDay: number,
  endDay: number,
  monthDays: number,
  sales: Sale[],
  expenses: Expense[]
): PeriodSnapshot {
  const scopedSales = sales.filter((s) => {
    const p = parseDateParts(s.date);
    return p !== null && p.monthKey === monthKey && p.day >= startDay && p.day <= endDay;
  });
  const scopedExpenses = expenses.filter((e) => {
    const p = parseDateParts(e.date);
    return p !== null && p.monthKey === monthKey && p.day >= startDay && p.day <= endDay;
  });

  const revenue = scopedSales.reduce((acc, s) => acc + s.totalRevenue, 0);
  const cashReceived = scopedSales.reduce((acc, s) => acc + s.amountReceived, 0);
  const receivable = scopedSales.reduce((acc, s) => acc + s.amountDue, 0);
  const productCosts = scopedSales.reduce((acc, s) => acc + s.totalCost, 0);

  const directExpenses = scopedExpenses
    .filter((e) => e.type === ExpenseType.DIRECT)
    .reduce((acc, e) => acc + e.amount, 0);
  const operationalExpenses = scopedExpenses
    .filter((e) => e.type === ExpenseType.OPERATIONAL)
    .reduce((acc, e) => acc + e.amount, 0);
  const totalExpenses = directExpenses + operationalExpenses;
  const totalDirectCosts = productCosts + directExpenses;
  const grossProfit = revenue - totalDirectCosts;
  const estimatedNetProfit = grossProfit - operationalExpenses;
  const grossMarginPct = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
  const netMarginPct = revenue > 0 ? (estimatedNetProfit / revenue) * 100 : 0;

  return {
    key: monthKey,
    label,
    startDay,
    endDay,
    daysInMonth: monthDays,
    revenue,
    cashReceived,
    receivable,
    productCosts,
    directExpenses,
    operationalExpenses,
    totalExpenses,
    totalDirectCosts,
    grossProfit,
    estimatedNetProfit,
    grossMarginPct,
    netMarginPct,
    salesCount: scopedSales.length,
    expensesCount: scopedExpenses.length,
  };
}

function safeDeltaPct(current: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

function severityRank(severity: AlertSeverity): number {
  if (severity === AlertSeverity.CRITICAL) return 0;
  if (severity === AlertSeverity.WARNING) return 1;
  return 2;
}

// --- Main Pure Computation Engine ---

export function computeFinancialIntelligence(input: IntelligenceInput): FinancialIntelligenceReport {
  const {
    products,
    activeSales,
    expenses,
    productSalesStats,
    minMarginPct,
    goals,
    currency,
    referenceDate = new Date(),
  } = input;

  // Defensive safety: ensure cancelled sales are never counted even if caller forgets
  const validSales = activeSales.filter((s) => s.status !== SaleStatus.CANCELLED);
  const hasAnyData = products.length > 0 || validSales.length > 0 || expenses.length > 0;

  // --- 1. Period Comparison (current month vs previous month, equivalent period-to-date) ---
  const curYear = referenceDate.getFullYear();
  const curMonth0 = referenceDate.getMonth();
  const curDay = referenceDate.getDate();
  const curDaysInMonth = daysInMonth(curYear, curMonth0);
  const curKey = monthKeyFromDate(referenceDate);
  const curLabel = `${monthLabelPt(curMonth0)}/${curYear}`;

  const prevDate = new Date(curYear, curMonth0 - 1, 1);
  const prevYear = prevDate.getFullYear();
  const prevMonth0 = prevDate.getMonth();
  const prevDaysInMonth = daysInMonth(prevYear, prevMonth0);
  const prevKey = monthKeyFromDate(prevDate);
  const prevLabel = `${monthLabelPt(prevMonth0)}/${prevYear}`;

  const isCurrentMonthIncomplete = curDay < curDaysInMonth;
  const prevCutoffDay = isCurrentMonthIncomplete ? Math.min(curDay, prevDaysInMonth) : prevDaysInMonth;

  const currentPeriod = buildSnapshot(curKey, curLabel, 1, curDay, curDaysInMonth, validSales, expenses);
  const previousEquivalent = buildSnapshot(
    prevKey,
    prevLabel,
    1,
    prevCutoffDay,
    prevDaysInMonth,
    validSales,
    expenses
  );
  const previousFull = buildSnapshot(
    prevKey,
    prevLabel,
    1,
    prevDaysInMonth,
    prevDaysInMonth,
    validSales,
    expenses
  );

  const hasAnyCurrentData = currentPeriod.salesCount > 0 || currentPeriod.expensesCount > 0;
  const hasAnyPreviousData = previousEquivalent.salesCount > 0 || previousEquivalent.expensesCount > 0;
  const canCompare = hasAnyCurrentData && hasAnyPreviousData;

  const comparisonMetrics: MetricDelta[] = [
    {
      key: 'revenue',
      label: 'Receita facturada',
      current: currentPeriod.revenue,
      previousEquivalent: previousEquivalent.revenue,
      previousFull: previousFull.revenue,
      deltaValue: currentPeriod.revenue - previousEquivalent.revenue,
      deltaPct: safeDeltaPct(currentPeriod.revenue, previousEquivalent.revenue),
    },
    {
      key: 'cashReceived',
      label: 'Dinheiro recebido',
      current: currentPeriod.cashReceived,
      previousEquivalent: previousEquivalent.cashReceived,
      previousFull: previousFull.cashReceived,
      deltaValue: currentPeriod.cashReceived - previousEquivalent.cashReceived,
      deltaPct: safeDeltaPct(currentPeriod.cashReceived, previousEquivalent.cashReceived),
    },
    {
      key: 'grossProfit',
      label: 'Lucro bruto',
      current: currentPeriod.grossProfit,
      previousEquivalent: previousEquivalent.grossProfit,
      previousFull: previousFull.grossProfit,
      deltaValue: currentPeriod.grossProfit - previousEquivalent.grossProfit,
      deltaPct:
        previousEquivalent.grossProfit > 0
          ? ((currentPeriod.grossProfit - previousEquivalent.grossProfit) /
              previousEquivalent.grossProfit) *
            100
          : null,
    },
    {
      key: 'totalExpenses',
      label: 'Despesas (directas + operacionais)',
      current: currentPeriod.totalExpenses,
      previousEquivalent: previousEquivalent.totalExpenses,
      previousFull: previousFull.totalExpenses,
      deltaValue: currentPeriod.totalExpenses - previousEquivalent.totalExpenses,
      deltaPct: safeDeltaPct(currentPeriod.totalExpenses, previousEquivalent.totalExpenses),
      lowerIsBetter: true,
    },
    {
      key: 'operationalExpenses',
      label: 'Despesas operacionais',
      current: currentPeriod.operationalExpenses,
      previousEquivalent: previousEquivalent.operationalExpenses,
      previousFull: previousFull.operationalExpenses,
      deltaValue: currentPeriod.operationalExpenses - previousEquivalent.operationalExpenses,
      deltaPct: safeDeltaPct(
        currentPeriod.operationalExpenses,
        previousEquivalent.operationalExpenses
      ),
      lowerIsBetter: true,
    },
    {
      key: 'estimatedNetProfit',
      label: 'Lucro líquido estimado',
      current: currentPeriod.estimatedNetProfit,
      previousEquivalent: previousEquivalent.estimatedNetProfit,
      previousFull: previousFull.estimatedNetProfit,
      deltaValue: currentPeriod.estimatedNetProfit - previousEquivalent.estimatedNetProfit,
      deltaPct:
        previousEquivalent.estimatedNetProfit > 0
          ? ((currentPeriod.estimatedNetProfit - previousEquivalent.estimatedNetProfit) /
              previousEquivalent.estimatedNetProfit) *
            100
          : null,
    },
    {
      key: 'grossMarginPct',
      label: 'Margem bruta média',
      current: currentPeriod.grossMarginPct,
      previousEquivalent: previousEquivalent.grossMarginPct,
      previousFull: previousFull.grossMarginPct,
      deltaValue: currentPeriod.grossMarginPct - previousEquivalent.grossMarginPct,
      deltaPct: null,
      isPercentagePoint: true,
    },
  ];

  const explanationNote = !canCompare
    ? !hasAnyPreviousData && hasAnyCurrentData
      ? `Ainda não existem registos no período equivalente de ${prevLabel} (dias 1 a ${prevCutoffDay}) para uma comparação fiável.`
      : !hasAnyCurrentData && hasAnyPreviousData
        ? `Ainda não existem vendas ou despesas registadas em ${curLabel} (dias 1 a ${curDay}).`
        : 'Registe vendas e despesas em dois meses consecutivos para activar a comparação de desempenho.'
    : isCurrentMonthIncomplete
      ? `O mês actual (${curLabel}) ainda está em curso (dia ${curDay} de ${curDaysInMonth}). A comparação usa o mesmo intervalo de dias (1 a ${prevCutoffDay}) em ${prevLabel} para evitar distorções.`
      : `Comparação entre os meses completos de ${curLabel} e ${prevLabel}.`;

  const periodComparison: PeriodComparison = {
    isCurrentMonthIncomplete,
    cutoffDay: curDay,
    daysInCurrentMonth: curDaysInMonth,
    daysInPreviousMonth: prevDaysInMonth,
    currentPeriod,
    previousEquivalent,
    previousFull,
    hasAnyCurrentData,
    hasAnyPreviousData,
    canCompare,
    metrics: comparisonMetrics,
    explanationNote,
  };

  // --- 2. Product Analysis (separating margin %, absolute profit, and sales volume) ---
  const totalRealizedProductProfit = Object.values(productSalesStats).reduce(
    (sum, s) => sum + s.profit,
    0
  );
  const totalPositiveProductProfit = Object.values(productSalesStats).reduce(
    (sum, s) => sum + Math.max(0, s.profit),
    0
  );

  const productMap = new Map(products.map((p) => [p.id, p]));
  const seenProductIds = new Set<string>();

  const allRows: ProductInsightRow[] = [];
  for (const product of products) {
    seenProductIds.add(product.id);
    const catalog = calcProductMetrics(product.unitCost, product.salePrice);
    const stat = productSalesStats[product.id];
    const hasSales = Boolean(stat && stat.quantitySold > 0);
    const realizedRevenue = hasSales ? stat.revenue : 0;
    const realizedCost = hasSales ? stat.cost : 0;
    const realizedProfit = hasSales ? stat.profit : 0;
    const realizedMarginPct =
      hasSales && realizedRevenue > 0 ? (realizedProfit / realizedRevenue) * 100 : null;
    const effectiveMarginPct =
      realizedMarginPct !== null ? realizedMarginPct : catalog.marginPct;
    const profitSharePct =
      hasSales && totalPositiveProductProfit > 0 && realizedProfit > 0
        ? (realizedProfit / totalPositiveProductProfit) * 100
        : 0;

    allRows.push({
      productId: product.id,
      name: product.name,
      category: product.category,
      unitCost: product.unitCost,
      salePrice: product.salePrice,
      catalogProfit: catalog.unitProfit,
      catalogMarginPct: catalog.marginPct,
      quantitySold: hasSales ? stat.quantitySold : 0,
      realizedRevenue,
      realizedCost,
      realizedProfit,
      realizedMarginPct,
      profitSharePct,
      effectiveMarginPct,
      isCatalogLoss: product.salePrice < product.unitCost,
      isRealizedLoss: hasSales && realizedProfit < 0,
      marginSource: realizedMarginPct !== null ? 'realizada' : 'catálogo',
    });
  }

  // Include products that still appear in historical sales even if later deleted from catalog
  for (const [productId, stat] of Object.entries(productSalesStats)) {
    if (seenProductIds.has(productId) || stat.quantitySold <= 0) continue;
    const sampleSale = validSales.find((s) => s.items.some((it) => it.productId === productId));
    const sampleItem = sampleSale?.items.find((it) => it.productId === productId);
    if (!sampleItem) continue;
    const avgPrice = stat.revenue / stat.quantitySold;
    const avgCost = stat.cost / stat.quantitySold;
    const realizedMarginPct = stat.revenue > 0 ? (stat.profit / stat.revenue) * 100 : 0;
    allRows.push({
      productId,
      name: `${sampleItem.productName} (removido do catálogo)`,
      category: sampleItem.category,
      unitCost: avgCost,
      salePrice: avgPrice,
      catalogProfit: avgPrice - avgCost,
      catalogMarginPct: realizedMarginPct,
      quantitySold: stat.quantitySold,
      realizedRevenue: stat.revenue,
      realizedCost: stat.cost,
      realizedProfit: stat.profit,
      realizedMarginPct,
      profitSharePct:
        totalPositiveProductProfit > 0 && stat.profit > 0
          ? (stat.profit / totalPositiveProductProfit) * 100
          : 0,
      effectiveMarginPct: realizedMarginPct,
      isCatalogLoss: false,
      isRealizedLoss: stat.profit < 0,
      marginSource: 'realizada',
    });
  }

  const soldRows = allRows.filter((r) => r.quantitySold > 0);
  const topAbsoluteProfit = [...soldRows]
    .filter((r) => r.realizedProfit > 0)
    .sort((a, b) => b.realizedProfit - a.realizedProfit)
    .slice(0, 6);

  const topMargin = [...allRows]
    .filter((r) => r.effectiveMarginPct > 0)
    .sort((a, b) => b.effectiveMarginPct - a.effectiveMarginPct)
    .slice(0, 6);

  const lowestMargin = [...allRows]
    .filter((r) => r.salePrice > 0 || r.realizedRevenue > 0)
    .sort((a, b) => a.effectiveMarginPct - b.effectiveMarginPct)
    .slice(0, 6);

  const soldAtLoss = soldRows
    .filter((r) => r.isRealizedLoss)
    .sort((a, b) => a.realizedProfit - b.realizedProfit);
  const catalogBelowCost = allRows
    .filter((r) => r.isCatalogLoss)
    .sort((a, b) => a.catalogProfit - b.catalogProfit);
  const lossProducts = allRows
    .filter((r) => r.isRealizedLoss || r.isCatalogLoss)
    .sort((a, b) => {
      const aVal = a.isRealizedLoss ? a.realizedProfit : a.catalogProfit;
      const bVal = b.isRealizedLoss ? b.realizedProfit : b.catalogProfit;
      return aVal - bVal;
    });

  const profitContributors = [...soldRows]
    .filter((r) => r.realizedProfit > 0)
    .sort((a, b) => b.profitSharePct - a.profitSharePct);

  // Detect margin drops vs habitual realized margin across sales (requires >= 2 distinct sales)
  interface LineHistory {
    saleCode: string;
    date: string;
    createdAt: string;
    productName: string;
    revenue: number;
    cost: number;
    marginPct: number;
  }
  const productLineHistory = new Map<string, LineHistory[]>();
  for (const sale of validSales) {
    const discountRatio = sale.subtotal > 0 ? sale.totalRevenue / sale.subtotal : 1;
    // Aggregate same product inside same sale so 1 sale = 1 point
    const perSaleMap = new Map<string, { name: string; revenue: number; cost: number }>();
    for (const item of sale.items) {
      const rev = item.unitPrice * item.quantity * discountRatio;
      const cost = item.unitCost * item.quantity;
      const cur = perSaleMap.get(item.productId) ?? { name: item.productName, revenue: 0, cost: 0 };
      cur.revenue += rev;
      cur.cost += cost;
      perSaleMap.set(item.productId, cur);
    }
    for (const [productId, data] of perSaleMap.entries()) {
      if (data.revenue <= 0) continue;
      const list = productLineHistory.get(productId) ?? [];
      list.push({
        saleCode: sale.code,
        date: sale.date,
        createdAt: sale.createdAt,
        productName: data.name,
        revenue: data.revenue,
        cost: data.cost,
        marginPct: ((data.revenue - data.cost) / data.revenue) * 100,
      });
      productLineHistory.set(productId, list);
    }
  }

  const marginDrops: MarginDropInsight[] = [];
  for (const [productId, entries] of productLineHistory.entries()) {
    if (entries.length < 2) continue;
    const sorted = [...entries].sort((a, b) =>
      a.date === b.date ? a.createdAt.localeCompare(b.createdAt) : a.date.localeCompare(b.date)
    );
    const latest = sorted[sorted.length - 1];
    const prior = sorted.slice(0, -1);
    const priorRev = prior.reduce((s, p) => s + p.revenue, 0);
    const priorCost = prior.reduce((s, p) => s + p.cost, 0);
    if (priorRev <= 0) continue;
    const habitualMarginPct = ((priorRev - priorCost) / priorRev) * 100;
    const dropPoints = habitualMarginPct - latest.marginPct;
    if (dropPoints >= 5) {
      const estimatedImpact = (dropPoints / 100) * latest.revenue;
      const catalogName = productMap.get(productId)?.name ?? latest.productName;
      marginDrops.push({
        productId,
        productName: catalogName,
        saleCode: latest.saleCode,
        saleDate: latest.date,
        habitualMarginPct,
        latestMarginPct: latest.marginPct,
        dropPoints,
        salesCount: entries.length,
        estimatedImpact,
      });
    }
  }
  marginDrops.sort((a, b) => b.dropPoints - a.dropPoints);

  const productAnalysis: ProductAnalysis = {
    allRows,
    soldCount: soldRows.length,
    topAbsoluteProfit,
    topMargin,
    lowestMargin,
    lossProducts,
    soldAtLoss,
    catalogBelowCost,
    profitContributors,
    totalRealizedProductProfit,
    totalPositiveProductProfit,
    marginDrops,
  };

  // --- 3. Expense Analysis ---
  const totalAllTimeExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const directTotal = expenses
    .filter((e) => e.type === ExpenseType.DIRECT)
    .reduce((s, e) => s + e.amount, 0);
  const operationalTotal = expenses
    .filter((e) => e.type === ExpenseType.OPERATIONAL)
    .reduce((s, e) => s + e.amount, 0);

  const catTotals = new Map<
    string,
    { amount: number; direct: number; operational: number; curAmt: number; prevAmt: number }
  >();
  for (const exp of expenses) {
    const entry = catTotals.get(exp.category) ?? {
      amount: 0,
      direct: 0,
      operational: 0,
      curAmt: 0,
      prevAmt: 0,
    };
    entry.amount += exp.amount;
    if (exp.type === ExpenseType.DIRECT) entry.direct += exp.amount;
    else entry.operational += exp.amount;

    const p = parseDateParts(exp.date);
    if (p) {
      if (p.monthKey === curKey && p.day >= 1 && p.day <= curDay) {
        entry.curAmt += exp.amount;
      } else if (p.monthKey === prevKey && p.day >= 1 && p.day <= prevCutoffDay) {
        entry.prevAmt += exp.amount;
      }
    }
    catTotals.set(exp.category, entry);
  }

  const byCategory: CategoryExpenseInsight[] = Array.from(catTotals.entries())
    .map(([category, d]) => {
      const sharePct = totalAllTimeExpenses > 0 ? (d.amount / totalAllTimeExpenses) * 100 : 0;
      const deltaValue = d.curAmt - d.prevAmt;
      const deltaPct = safeDeltaPct(d.curAmt, d.prevAmt);
      const hasSignificantIncrease = deltaPct !== null && deltaPct >= 15 && deltaValue > 0;
      return {
        category,
        amount: d.amount,
        directAmount: d.direct,
        operationalAmount: d.operational,
        sharePct,
        currentPeriodAmount: d.curAmt,
        prevPeriodAmount: d.prevAmt,
        deltaValue,
        deltaPct,
        hasSignificantIncrease,
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const significantIncreases = byCategory
    .filter((c) => c.hasSignificantIncrease)
    .sort((a, b) => b.deltaValue - a.deltaValue);

  const monthlyEvolution: MonthlyExpensePoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(curYear, curMonth0 - i, 1);
    const key = monthKeyFromDate(dt);
    const label = monthLabelPt(dt.getMonth());
    const monthExps = expenses.filter((e) => parseDateParts(e.date)?.monthKey === key);
    const direct = monthExps
      .filter((e) => e.type === ExpenseType.DIRECT)
      .reduce((s, e) => s + e.amount, 0);
    const operational = monthExps
      .filter((e) => e.type === ExpenseType.OPERATIONAL)
      .reduce((s, e) => s + e.amount, 0);
    monthlyEvolution.push({ key, label, direct, operational, total: direct + operational });
  }

  const expenseAnalysis: ExpenseAnalysis = {
    totalAllTime: totalAllTimeExpenses,
    directTotal,
    operationalTotal,
    directSharePct: totalAllTimeExpenses > 0 ? (directTotal / totalAllTimeExpenses) * 100 : 0,
    operationalSharePct:
      totalAllTimeExpenses > 0 ? (operationalTotal / totalAllTimeExpenses) * 100 : 0,
    byCategory,
    topCategories: byCategory.slice(0, 5),
    monthlyEvolution,
    significantIncreases,
  };

  // --- 4. Receivables & Client Pending Balances ---
  const openSales = validSales.filter((s) => s.amountDue > 0);
  const totalReceivableOpen = openSales.reduce((s, x) => s + x.amountDue, 0);
  const totalActiveRevenue = validSales.reduce((s, x) => s + x.totalRevenue, 0);

  const clientMap = new Map<string, ClientPendingSummary>();
  for (const s of openSales) {
    const name = s.clientName?.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const cur = clientMap.get(key) ?? {
      clientName: name,
      pendingCount: 0,
      amountDue: 0,
      totalRevenue: 0,
    };
    cur.pendingCount += 1;
    cur.amountDue += s.amountDue;
    cur.totalRevenue += s.totalRevenue;
    clientMap.set(key, cur);
  }
  const clientPendings = Array.from(clientMap.values()).sort((a, b) => b.amountDue - a.amountDue);

  // --- 5. Automatic Profitability Alerts ---
  const alerts: IntelligenceAlert[] = [];

  // 5a. Products with catalog sale price below cost
  for (const row of catalogBelowCost) {
    const lossUnit = Math.abs(row.catalogProfit);
    alerts.push({
      id: `alt-below-cost-${row.productId}`,
      type: 'price_below_cost',
      typeLabel: 'Preço abaixo do custo',
      severity: AlertSeverity.CRITICAL,
      title: `${row.name} está com preço inferior ao custo`,
      amount: lossUnit,
      explanation: `Preço de venda (${formatCurrency(row.salePrice, currency)}) está abaixo do custo unitário (${formatCurrency(row.unitCost, currency)}), gerando prejuízo de ${formatCurrency(lossUnit, currency)} por unidade.`,
      recommendation:
        'Actualize o preço de venda imediatamente ou reveja os custos de aquisição na Calculadora antes de realizar novas vendas.',
      targetSection: 'products',
    });
  }

  // 5b. Products actually sold at a loss
  for (const row of soldAtLoss) {
    const lossAmt = Math.abs(row.realizedProfit);
    alerts.push({
      id: `alt-sold-loss-${row.productId}`,
      type: 'sold_at_loss',
      typeLabel: 'Venda com prejuízo',
      severity: AlertSeverity.CRITICAL,
      title: `${row.name} registou prejuízo nas vendas`,
      amount: lossAmt,
      explanation: `Nas ${row.quantitySold} unidade(s) vendidas, a receita alocada (${formatCurrency(row.realizedRevenue, currency)}) foi inferior ao custo registado (${formatCurrency(row.realizedCost, currency)}).`,
      recommendation:
        'Verifique se foram aplicados descontos excessivos ou preços personalizados abaixo do custo e ajuste a tabela de preços.',
      targetSection: 'sales',
    });
  }

  // 5c. Products below configured minimum margin (ONLY when user configured minMarginPct)
  if (minMarginPct !== null && Number.isFinite(minMarginPct) && minMarginPct > 0) {
    const seenLow = new Set<string>();
    for (const row of allRows) {
      if (row.isCatalogLoss || row.isRealizedLoss) continue; // already flagged as critical loss
      const effectiveMargin = row.effectiveMarginPct;
      if (row.salePrice <= 0 && row.realizedRevenue <= 0) continue;
      if (effectiveMargin < minMarginPct && !seenLow.has(row.productId)) {
        seenLow.add(row.productId);
        const gap = minMarginPct - effectiveMargin;
        const estimatedGapValue =
          row.quantitySold > 0 ? row.realizedRevenue * (gap / 100) : undefined;
        const isSevere = effectiveMargin < minMarginPct * 0.5;
        alerts.push({
          id: `alt-low-margin-${row.productId}`,
          type: 'below_min_margin',
          typeLabel: 'Margem abaixo da meta',
          severity: isSevere ? AlertSeverity.CRITICAL : AlertSeverity.WARNING,
          title: `${row.name} abaixo da margem mínima (${formatPct(minMarginPct, 0)})`,
          amount: estimatedGapValue,
          explanation: `Margem ${row.marginSource} actual de ${formatPct(effectiveMargin)}, ou seja, ${formatPct(gap)} abaixo da margem mínima configurada de ${formatPct(minMarginPct)}.`,
          recommendation:
            'Simule um novo preço de venda ou redução de custo na Calculadora para atingir a margem mínima desejada.',
          targetSection: 'calculator',
        });
      }
    }
  }

  // 5d. Products with drop compared to their habitual realized margin
  for (const drop of marginDrops) {
    alerts.push({
      id: `alt-drop-${drop.productId}`,
      type: 'margin_drop',
      typeLabel: 'Queda de margem',
      severity: drop.dropPoints >= 12 ? AlertSeverity.CRITICAL : AlertSeverity.WARNING,
      title: `Margem de ${drop.productName} caiu ${formatPct(drop.dropPoints)}`,
      amount: drop.estimatedImpact,
      explanation: `Na venda ${drop.saleCode}, a margem foi de ${formatPct(drop.latestMarginPct)}, face à média habitual de ${formatPct(drop.habitualMarginPct)} nas vendas anteriores (${drop.salesCount} vendas analisadas).`,
      recommendation:
        'Confirme se a queda resultou de desconto pontual, preço personalizado ou aumento de custo e avalie manter a política comercial.',
      targetSection: 'sales',
    });
  }

  // 5e. Operational expenses elevated vs equivalent previous period (ONLY when prev > 0)
  if (
    previousEquivalent.operationalExpenses > 0 &&
    currentPeriod.operationalExpenses > previousEquivalent.operationalExpenses
  ) {
    const delta = currentPeriod.operationalExpenses - previousEquivalent.operationalExpenses;
    const pct = (delta / previousEquivalent.operationalExpenses) * 100;
    if (pct >= 15) {
      alerts.push({
        id: 'alt-high-op-exp',
        type: 'high_operational_expenses',
        typeLabel: 'Despesas operacionais',
        severity: pct >= 35 ? AlertSeverity.CRITICAL : AlertSeverity.WARNING,
        title: `Despesas operacionais subiram ${formatPct(pct)}`,
        amount: delta,
        explanation: `No período equivalente (dias 1 a ${curDay}), as despesas operacionais passaram de ${formatCurrency(previousEquivalent.operationalExpenses, currency)} (${prevLabel}) para ${formatCurrency(currentPeriod.operationalExpenses, currency)} (${curLabel}).`,
        recommendation:
          'Revise as categorias com maior aumento na secção de Despesas e avalie despesas não recorrentes ou renegociação de contratos.',
        targetSection: 'expenses',
      });
    }
  }

  // 5f. Specific expense categories with spike vs previous equivalent period
  for (const cat of significantIncreases.slice(0, 3)) {
    if (cat.deltaPct !== null && cat.deltaPct >= 20) {
      alerts.push({
        id: `alt-cat-spike-${cat.category}`,
        type: 'category_expense_spike',
        typeLabel: 'Aumento de categoria',
        severity: AlertSeverity.WARNING,
        title: `Categoria "${cat.category}" aumentou ${formatPct(cat.deltaPct)}`,
        amount: cat.deltaValue,
        explanation: `Passou de ${formatCurrency(cat.prevPeriodAmount, currency)} para ${formatCurrency(cat.currentPeriodAmount, currency)} no período equivalente (${formatCurrency(cat.deltaValue, currency)} a mais).`,
        recommendation: `Inspeccione os lançamentos recentes da categoria "${cat.category}" para identificar a origem da variação.`,
        targetSection: 'expenses',
      });
    }
  }

  // 5g. Open receivables from active sales
  if (openSales.length > 0 && totalReceivableOpen > 0) {
    const shareOfRevenue =
      totalActiveRevenue > 0 ? (totalReceivableOpen / totalActiveRevenue) * 100 : 0;
    alerts.push({
      id: 'alt-receivables-open',
      type: 'receivables_open',
      typeLabel: 'Valores por receber',
      severity: shareOfRevenue >= 40 ? AlertSeverity.CRITICAL : AlertSeverity.WARNING,
      title: `${openSales.length} venda(s) com saldo em aberto`,
      amount: totalReceivableOpen,
      explanation: `Existem ${formatCurrency(totalReceivableOpen, currency)} ainda por receber (${formatPct(shareOfRevenue)} da receita facturada activa). Valores pendentes não são dinheiro em caixa.`,
      recommendation:
        'Acompanhe as datas combinadas de pagamento e actualize o estado assim que o valor for efectivamente recebido.',
      targetSection: 'sales',
    });
  }

  // 5h. Identified clients with pending balances
  for (const client of clientPendings.slice(0, 3)) {
    alerts.push({
      id: `alt-client-${client.clientName}`,
      type: 'client_pending',
      typeLabel: 'Cliente com pendente',
      severity: AlertSeverity.INFO,
      title: `Pagamento pendente: ${client.clientName}`,
      amount: client.amountDue,
      explanation: `${client.pendingCount} venda(s) identificada(s) com saldo em aberto de ${formatCurrency(client.amountDue, currency)}.`,
      recommendation: `Faça o acompanhamento de cobrança junto de ${client.clientName} para reforçar a liquidez.`,
      targetSection: 'sales',
    });
  }

  alerts.sort((a, b) => {
    const rDiff = severityRank(a.severity) - severityRank(b.severity);
    if (rDiff !== 0) return rDiff;
    return (b.amount ?? 0) - (a.amount ?? 0);
  });

  const alertCounts = {
    critical: alerts.filter((a) => a.severity === AlertSeverity.CRITICAL).length,
    warning: alerts.filter((a) => a.severity === AlertSeverity.WARNING).length,
    info: alerts.filter((a) => a.severity === AlertSeverity.INFO).length,
    total: alerts.length,
  };

  // --- 6. Grounded Business Recommendations ---
  const recommendations: BusinessRecommendation[] = [];

  if (lossProducts.length > 0) {
    const topLoss = lossProducts[0];
    recommendations.push({
      id: 'rec-loss-products',
      priority: 'alta',
      title: `Rever precificação de ${lossProducts.length} produto(s) em prejuízo`,
      rationale: `Origem: ${topLoss.name} ${topLoss.isRealizedLoss ? `apresenta prejuízo realizado de ${formatCurrency(Math.abs(topLoss.realizedProfit), currency)} nas vendas` : `tem preço de venda (${formatCurrency(topLoss.salePrice, currency)}) inferior ao custo (${formatCurrency(topLoss.unitCost, currency)})`}.`,
      actionLabel: 'Abrir Calculadora',
      targetSection: 'calculator',
    });
  }

  if (minMarginPct !== null && minMarginPct > 0) {
    const belowCount = allRows.filter(
      (r) =>
        !r.isCatalogLoss &&
        !r.isRealizedLoss &&
        (r.salePrice > 0 || r.realizedRevenue > 0) &&
        r.effectiveMarginPct < minMarginPct
    ).length;
    if (belowCount > 0) {
      recommendations.push({
        id: 'rec-min-margin',
        priority: 'alta',
        title: `Ajustar margem de ${belowCount} produto(s) abaixo de ${formatPct(minMarginPct, 0)}`,
        rationale: `Origem: comparação entre as margens registadas/realizadas e a margem mínima configurada de ${formatPct(minMarginPct)}.`,
        actionLabel: 'Rever Produtos',
        targetSection: 'products',
      });
    }
  }

  if (significantIncreases.length > 0) {
    const topCat = significantIncreases[0];
    recommendations.push({
      id: 'rec-expense-increase',
      priority: 'média',
      title: `Investigar subida na categoria "${topCat.category}"`,
      rationale: `Origem: aumento de ${formatCurrency(topCat.deltaValue, currency)} (${formatPct(topCat.deltaPct ?? 0)}) no período equivalente face a ${prevLabel}.`,
      actionLabel: 'Analisar Despesas',
      targetSection: 'expenses',
    });
  }

  if (totalReceivableOpen > 0) {
    const topClientText = clientPendings[0]
      ? `, destacando-se ${clientPendings[0].clientName} (${formatCurrency(clientPendings[0].amountDue, currency)})`
      : '';
    recommendations.push({
      id: 'rec-receivables',
      priority: openSales.length >= 2 || totalReceivableOpen > totalActiveRevenue * 0.3 ? 'alta' : 'média',
      title: 'Acompanhar saldos pendentes para converter facturação em caixa',
      rationale: `Origem: ${formatCurrency(totalReceivableOpen, currency)} em aberto distribuídos por ${openSales.length} venda(s) activa(s)${topClientText}.`,
      actionLabel: 'Gerir Vendas',
      targetSection: 'sales',
    });
  }

  if (profitContributors.length > 0) {
    const top = profitContributors[0];
    recommendations.push({
      id: 'rec-top-contributor',
      priority: 'baixa',
      title: `Proteger a disponibilidade e margem de "${top.name}"`,
      rationale: `Origem: este produto representa ${formatPct(top.profitSharePct)} do lucro bruto positivo gerado pelas vendas (${formatCurrency(top.realizedProfit, currency)} em ${top.quantitySold} un.).`,
      actionLabel: 'Ver Desempenho',
      targetSection: 'products',
    });
  }

  if (minMarginPct === null && products.length > 0) {
    recommendations.push({
      id: 'rec-set-min-margin',
      priority: 'baixa',
      title: 'Definir uma margem mínima de referência',
      rationale: `Origem: existem ${products.length} produto(s) no catálogo, mas ainda não definiu uma margem mínima para activar alertas automáticos de rentabilidade.`,
      actionLabel: 'Configurar Meta',
      targetSection: 'intelligence',
    });
  }

  const allGoalsUnset =
    goals.revenueTarget === null &&
    goals.grossProfitTarget === null &&
    goals.netProfitTarget === null &&
    goals.expenseReductionPct === null;
  if (allGoalsUnset && hasAnyData) {
    recommendations.push({
      id: 'rec-set-goals',
      priority: 'baixa',
      title: 'Definir metas mensais para acompanhar o progresso',
      rationale:
        'Origem: nenhuma meta mensal de receita, lucro ou redução de despesas foi configurada até ao momento.',
      actionLabel: 'Definir Metas',
      targetSection: 'intelligence',
    });
  }

  const priorityRank = { alta: 0, média: 1, baixa: 2 };
  recommendations.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  // --- 7. Financial Goals Progress (strictly against user-defined goals) ---
  const expectedPacePct = (curDay / curDaysInMonth) * 100;

  const evaluateCurrencyGoal = (
    key: 'revenueTarget' | 'grossProfitTarget' | 'netProfitTarget',
    label: string,
    target: number | null,
    current: number
  ): GoalProgress => {
    if (target === null || target <= 0) {
      return {
        key,
        label,
        unit: 'currency',
        configured: false,
        target: null,
        current,
        progressPct: null,
        remaining: null,
        status: 'not_set',
        note: 'Meta não configurada. Defina um valor para acompanhar o progresso real.',
      };
    }
    const progressPct = (current / target) * 100;
    const remaining = Math.max(0, target - current);
    let status: GoalStatus;
    let note: string;
    if (current >= target) {
      status = 'achieved';
      note = `Meta atingida em ${curLabel} (${formatCurrency(current - target, currency)} acima).`;
    } else if (progressPct >= expectedPacePct * 0.85) {
      status = 'on_track';
      note = `No ritmo esperado (${formatPct(expectedPacePct, 0)} do mês decorrido). Faltam ${formatCurrency(remaining, currency)}.`;
    } else {
      status = 'at_risk';
      note = `Abaixo do ritmo esperado (${formatPct(expectedPacePct, 0)} do mês decorrido). Faltam ${formatCurrency(remaining, currency)}.`;
    }
    return {
      key,
      label,
      unit: 'currency',
      configured: true,
      target,
      current,
      progressPct,
      remaining,
      status,
      note,
    };
  };

  const evaluateExpenseReductionGoal = (): GoalProgress => {
    const target = goals.expenseReductionPct;
    if (target === null || target <= 0) {
      return {
        key: 'expenseReductionPct',
        label: 'Redução de despesas (%)',
        unit: 'percent',
        configured: false,
        target: null,
        current: currentPeriod.totalExpenses,
        progressPct: null,
        remaining: null,
        status: 'not_set',
        note: 'Meta não configurada. Defina uma % de redução face ao período anterior.',
      };
    }
    if (previousEquivalent.totalExpenses <= 0) {
      return {
        key: 'expenseReductionPct',
        label: 'Redução de despesas (%)',
        unit: 'percent',
        configured: true,
        target,
        current: 0,
        progressPct: null,
        remaining: null,
        status: 'insufficient_data',
        note: `Sem despesas registadas em ${prevLabel} (dias 1 a ${prevCutoffDay}) para calcular a redução.`,
      };
    }
    // Positive = reduced expenses; Negative = increased expenses
    const reductionAchievedPct =
      ((previousEquivalent.totalExpenses - currentPeriod.totalExpenses) /
        previousEquivalent.totalExpenses) *
      100;
    const progressPct = (reductionAchievedPct / target) * 100;
    const remaining = Math.max(0, target - reductionAchievedPct);
    const maxAllowed = previousEquivalent.totalExpenses * (1 - target / 100);
    let status: GoalStatus;
    let note: string;
    if (reductionAchievedPct >= target) {
      status = 'achieved';
      note = `Meta atingida: despesas caíram ${formatPct(reductionAchievedPct)} face ao período equivalente de ${prevLabel}.`;
    } else if (reductionAchievedPct >= 0) {
      status = 'on_track';
      note = `Redução actual de ${formatPct(reductionAchievedPct)} (tecto alvo: ${formatCurrency(maxAllowed, currency)}).`;
    } else {
      status = 'at_risk';
      note = `Despesas aumentaram ${formatPct(Math.abs(reductionAchievedPct))} face ao período equivalente de ${prevLabel}.`;
    }
    return {
      key: 'expenseReductionPct',
      label: 'Redução de despesas (%)',
      unit: 'percent',
      configured: true,
      target,
      current: reductionAchievedPct,
      progressPct,
      remaining,
      status,
      note,
    };
  };

  const goalsProgress: GoalProgress[] = [
    evaluateCurrencyGoal('revenueTarget', 'Meta de receita facturada', goals.revenueTarget, currentPeriod.revenue),
    evaluateCurrencyGoal('grossProfitTarget', 'Meta de lucro bruto', goals.grossProfitTarget, currentPeriod.grossProfit),
    evaluateCurrencyGoal(
      'netProfitTarget',
      'Meta de lucro líquido estimado',
      goals.netProfitTarget,
      currentPeriod.estimatedNetProfit
    ),
    evaluateExpenseReductionGoal(),
  ];

  return {
    hasAnyData,
    alerts,
    alertCounts,
    productAnalysis,
    expenseAnalysis,
    periodComparison,
    clientPendings,
    totalReceivableOpen,
    pendingSalesCount: openSales.length,
    recommendations,
    goalsProgress,
  };
}
