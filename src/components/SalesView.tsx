import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  PaymentMethod,
  Product,
  Sale,
  SaleItem,
  SaleStatus,
  calculateSaleTotals,
  formatCurrency,
  formatDateDDMMYYYY,
  formatPct,
  generateId,
  parsePositiveNumber,
  todayISO,
} from '../types';
import { ConfirmModal } from './Modals';

interface DraftLine extends SaleItem {
  allowCustomPrice: boolean;
}

export function SalesView() {
  const {
    activeCompany,
    products,
    sales,
    activeSales,
    addSale,
    updateSale,
    cancelSale,
    deleteSale,
    loadDemoData,
    setActiveSection,
  } = useApp();

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SaleStatus>('all');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [periodFilter, setPeriodFilter] = useState<'all' | '7d' | '30d' | '90d'>('all');

  // Create / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);
  const [productQuery, setProductQuery] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [discountRaw, setDiscountRaw] = useState('');
  const [saleDate, setSaleDate] = useState(todayISO());
  const [clientName, setClientName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [paymentStatus, setPaymentStatus] = useState<Exclude<SaleStatus, SaleStatus.CANCELLED>>(
    SaleStatus.PAID
  );
  const [receivedRaw, setReceivedRaw] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Inspect / Confirm modals
  const [inspectSale, setInspectSale] = useState<Sale | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Sale | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Sale | null>(null);

  const openCreateModal = () => {
    setEditingSaleId(null);
    setProductQuery('');
    setLines([]);
    setDiscountType('fixed');
    setDiscountRaw('');
    setSaleDate(todayISO());
    setClientName('');
    setPaymentMethod(PaymentMethod.CASH);
    setPaymentStatus(SaleStatus.PAID);
    setReceivedRaw('');
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (sale: Sale) => {
    setEditingSaleId(sale.id);
    setProductQuery('');
    setLines(
      sale.items.map((item) => ({
        ...item,
        allowCustomPrice: item.priceOverridden,
      }))
    );
    setDiscountType(sale.discountType);
    setDiscountRaw(sale.discountInput > 0 ? String(sale.discountInput) : '');
    setSaleDate(sale.date);
    setClientName(sale.clientName ?? '');
    setPaymentMethod(sale.paymentMethod);
    setPaymentStatus(
      sale.status === SaleStatus.CANCELLED ? SaleStatus.PENDING : sale.status
    );
    setReceivedRaw(
      sale.status === SaleStatus.PARTIAL ? String(sale.amountReceived) : ''
    );
    setNotes(sale.notes ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const addProductToDraft = (p: Product) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === p.id && !l.allowCustomPrice);
      if (existing) {
        return prev.map((l) =>
          l.id === existing.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [
        ...prev,
        {
          id: generateId('sit'),
          productId: p.id,
          productName: p.name,
          category: p.category,
          quantity: 1,
          registeredUnitPrice: p.salePrice,
          unitPrice: p.salePrice,
          priceOverridden: false,
          unitCost: p.unitCost,
          allowCustomPrice: false,
        },
      ];
    });
    setFormError('');
  };

  const updateLineQty = (lineId: string, qty: number) => {
    const safe = Math.max(1, Math.floor(Number.isFinite(qty) ? qty : 1));
    setLines((prev) => prev.map((l) => (l.id === lineId ? { ...l, quantity: safe } : l)));
  };

  const toggleCustomPrice = (lineId: string) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.id !== lineId) return l;
        const nextAllow = !l.allowCustomPrice;
        return {
          ...l,
          allowCustomPrice: nextAllow,
          unitPrice: nextAllow ? l.unitPrice : l.registeredUnitPrice,
          priceOverridden: nextAllow ? l.unitPrice !== l.registeredUnitPrice : false,
        };
      })
    );
  };

  const updateLinePrice = (lineId: string, raw: string) => {
    const val = parsePositiveNumber(raw);
    setLines((prev) =>
      prev.map((l) =>
        l.id === lineId
          ? {
              ...l,
              unitPrice: val,
              priceOverridden: val !== l.registeredUnitPrice,
            }
          : l
      )
    );
  };

  const removeLine = (lineId: string) => {
    setLines((prev) => prev.filter((l) => l.id !== lineId));
  };

  const draftTotals = useMemo(() => {
    const discountVal = parsePositiveNumber(discountRaw);
    const receivedVal = parsePositiveNumber(receivedRaw);
    return calculateSaleTotals(lines, discountType, discountVal, paymentStatus, receivedVal);
  }, [discountRaw, discountType, lines, paymentStatus, receivedRaw]);

  const matchingProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return products
      .filter((p) => {
        if (!q) return true;
        return `${p.name} ${p.sku ?? ''} ${p.category}`.toLowerCase().includes(q);
      })
      .slice(0, 8);
  }, [productQuery, products]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) {
      setFormError('Adicione pelo menos um produto ou serviço à venda.');
      return;
    }
    const invalidQty = lines.some((l) => l.quantity <= 0);
    if (invalidQty) {
      setFormError('Todas as quantidades devem ser superiores a zero.');
      return;
    }
    const invalidPrice = lines.some((l) => l.unitPrice < 0);
    if (invalidPrice) {
      setFormError('Os preços unitários não podem ser negativos.');
      return;
    }
    const discountVal = parsePositiveNumber(discountRaw);
    if (discountType === 'percent' && discountVal > 100) {
      setFormError('O desconto percentual não pode ultrapassar 100%.');
      return;
    }
    if (discountType === 'fixed' && discountVal > draftTotals.subtotal) {
      setFormError('O desconto em valor não pode ser superior ao subtotal da venda.');
      return;
    }
    if (draftTotals.totalRevenue <= 0 && discountVal === 0) {
      setFormError('O valor total da venda deve ser superior a zero.');
      return;
    }

    const receivedVal = parsePositiveNumber(receivedRaw);
    if (paymentStatus === SaleStatus.PARTIAL) {
      if (receivedVal <= 0) {
        setFormError('Para venda parcialmente paga, indique um valor recebido superior a zero.');
        return;
      }
      if (receivedVal >= draftTotals.totalRevenue) {
        setFormError(
          'O valor recebido é igual ou superior ao total. Seleccione o estado "Paga".'
        );
        return;
      }
    }

    const cleanItems: SaleItem[] = lines.map(({ allowCustomPrice: _a, ...item }) => {
      void _a;
      return {
        ...item,
        priceOverridden: Math.abs(item.unitPrice - item.registeredUnitPrice) > 0.001,
      };
    });

    const payload = {
      date: saleDate || todayISO(),
      clientName: clientName.trim() || undefined,
      items: cleanItems,
      discountType,
      discountInput: discountVal,
      paymentMethod,
      status: paymentStatus,
      amountReceived: receivedVal,
      notes: notes.trim() || undefined,
    };

    if (editingSaleId) {
      updateSale(editingSaleId, payload);
    } else {
      addSale(payload);
    }
    setModalOpen(false);
  };

  // Filtering displayed sales
  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    const cutoffDays =
      periodFilter === '7d' ? 7 : periodFilter === '30d' ? 30 : periodFilter === '90d' ? 90 : 0;

    return sales.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (methodFilter !== 'all' && s.paymentMethod !== methodFilter) return false;
      if (cutoffDays > 0) {
        const diff = (now.getTime() - new Date(s.date).getTime()) / (1000 * 60 * 60 * 24);
        if (diff > cutoffDays) return false;
      }
      if (q) {
        const itemsText = s.items.map((i) => i.productName).join(' ');
        const hay = `${s.code} ${s.clientName ?? ''} ${itemsText} ${s.paymentMethod}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [methodFilter, periodFilter, sales, search, statusFilter]);

  // Summary metrics calculated from filtered non-cancelled sales only
  const summary = useMemo(() => {
    const nonCancelled = filteredSales.filter((s) => s.status !== SaleStatus.CANCELLED);
    const revenue = nonCancelled.reduce((sum, s) => sum + s.totalRevenue, 0);
    const cost = nonCancelled.reduce((sum, s) => sum + s.totalCost, 0);
    const profit = revenue - cost;
    const received = nonCancelled.reduce((sum, s) => sum + s.amountReceived, 0);
    const due = nonCancelled.reduce((sum, s) => sum + s.amountDue, 0);
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
    const openCount = nonCancelled.filter(
      (s) => s.status === SaleStatus.PENDING || s.status === SaleStatus.PARTIAL
    ).length;
    return { count: nonCancelled.length, revenue, cost, profit, received, due, margin, openCount };
  }, [filteredSales]);

  const statusMeta = (status: SaleStatus) => {
    switch (status) {
      case SaleStatus.PAID:
        return {
          text: 'text-[#008C75] dark:text-[#00C9A7]',
          icon: CheckCircle2,
        };
      case SaleStatus.PARTIAL:
        return {
          text: 'text-[#B45309] dark:text-[#FFB547]',
          icon: Wallet,
        };
      case SaleStatus.PENDING:
        return {
          text: 'text-[#2563EB] dark:text-[#60A5FA]',
          icon: Clock,
        };
      case SaleStatus.CANCELLED:
        return {
          text: 'text-rose-600 dark:text-rose-400',
          icon: Ban,
        };
    }
  };

  return (
    <div className="animate-view-enter space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#17213A] dark:text-white">
            Vendas
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Registe cada venda para acompanhar receita, custo real, lucro bruto, dinheiro recebido
            e valores por receber.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {products.length === 0 && (
            <button
              type="button"
              onClick={loadDemoData}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#17213A] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131E33] dark:text-white dark:hover:bg-slate-800"
            >
              <Sparkles className="h-4 w-4 text-[#FFB547]" />
              <span>Carregar exemplo</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#635BFF]/25 transition-colors hover:bg-[#5249F5]"
          >
            <Plus className="h-4 w-4" />
            <span>Nova venda</span>
          </button>
        </div>
      </div>

      {/* 4 Financial Distinction Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#DCE6FF] bg-[#EFF4FF] p-4.5 dark:border-[#24375C] dark:bg-[#15223C]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Receita facturada
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(summary.revenue, activeCompany.currency)}
          </p>
          <p className="mt-0.5 text-[11.5px] font-medium text-[#2563EB] tabular-nums dark:text-[#60A5FA]">
            {summary.count} venda(s) activa(s)
          </p>
        </div>

        <div className="rounded-2xl border border-[#FFE5C2] bg-[#FFF5E8] p-4.5 dark:border-[#4B361D] dark:bg-[#291E12]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Lucro bruto (vendas)
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(summary.profit, activeCompany.currency)}
          </p>
          <p className="mt-0.5 text-[11.5px] font-medium text-[#B45309] tabular-nums dark:text-[#FFB547]">
            Margem {formatPct(summary.margin)} · Custo {formatCurrency(summary.cost, activeCompany.currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#C9F3E6] bg-[#EAFBF5] p-4.5 dark:border-[#1B4A41] dark:bg-[#102926]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Dinheiro recebido
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(summary.received, activeCompany.currency)}
          </p>
          <p className="mt-0.5 text-[11.5px] font-medium text-[#008C75] dark:text-[#00C9A7]">
            Apenas valores efectivamente pagos
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2D8FF] bg-[#F3EEFF] p-4.5 dark:border-[#342B5E] dark:bg-[#1D1836]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Por receber
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(summary.due, activeCompany.currency)}
          </p>
          <p className="mt-0.5 text-[11.5px] font-medium text-[#635BFF] tabular-nums dark:text-[#A5A0FF]">
            {summary.openCount} venda(s) pendente/parcial
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm xl:flex-row xl:items-center dark:border-slate-800 dark:bg-[#131E33]">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por código, cliente ou produto..."
            className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] py-2 pl-9 pr-3 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#182640]">
            {(
              [
                { id: 'all', label: 'Todas' },
                { id: SaleStatus.PAID, label: 'Pagas' },
                { id: SaleStatus.PARTIAL, label: 'Parciais' },
                { id: SaleStatus.PENDING, label: 'Pendentes' },
                { id: SaleStatus.CANCELLED, label: 'Canceladas' },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === st.id
                    ? 'bg-white text-[#635BFF] shadow-sm dark:bg-[#101C38] dark:text-white'
                    : 'text-slate-600 hover:text-[#17213A] dark:text-slate-300'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as 'all' | PaymentMethod)}
            className="rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-slate-200"
            aria-label="Filtrar por método de pagamento"
          >
            <option value="all">Todos os métodos</option>
            {Object.values(PaymentMethod).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value as typeof periodFilter)}
            className="rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-slate-200"
            aria-label="Filtrar por período"
          >
            <option value="all">Todo o período</option>
            <option value="7d">Últimos 7 dias</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="90d">Últimos 90 dias</option>
          </select>
        </div>
      </div>

      {/* Empty State / Sales List */}
      {filteredSales.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#131E33]">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAFBF5] text-[#00A88C] dark:bg-[#102926]">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-[#17213A] dark:text-white">
            {activeSales.length === 0 && sales.length === 0
              ? 'Ainda não existem vendas registadas'
              : 'Sem vendas para os filtros seleccionados'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {products.length === 0
              ? 'Comece por registar os seus produtos e serviços para depois efectuar vendas e acompanhar lucros reais.'
              : 'Registe uma nova venda para actualizar automaticamente o Dashboard, Histórico e Relatórios.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {sales.length === 0 ? (
              <>
                {products.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => setActiveSection('products')}
                    className="rounded-xl bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5249F5]"
                  >
                    Cadastrar produtos primeiro
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="rounded-xl bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5249F5]"
                  >
                    Registar primeira venda
                  </button>
                )}
                <button
                  type="button"
                  onClick={loadDemoData}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-[#17213A] hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
                >
                  <Sparkles className="h-4 w-4 text-[#FFB547]" />
                  Carregar exemplo
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                  setMethodFilter('all');
                  setPeriodFilter('all');
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-[#17213A] hover:bg-slate-50 dark:border-slate-700 dark:text-white"
              >
                Limpar filtros
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[920px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-[#F8FAFE] text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#182640] dark:text-slate-300">
                  <th className="px-5 py-3.5">Venda / Data</th>
                  <th className="px-4 py-3.5">Cliente & Artigos</th>
                  <th className="px-4 py-3.5">Pagamento / Estado</th>
                  <th className="px-4 py-3.5 text-right">Receita</th>
                  <th className="px-4 py-3.5 text-right">Custo</th>
                  <th className="px-4 py-3.5 text-right">Lucro Bruto</th>
                  <th className="px-4 py-3.5 text-right">Recebido / Falta</th>
                  <th className="px-5 py-3.5 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredSales.map((s) => {
                  const st = statusMeta(s.status);
                  const StatusIcon = st.icon;
                  const isCancelled = s.status === SaleStatus.CANCELLED;
                  return (
                    <tr
                      key={s.id}
                      className={`transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                        isCancelled ? 'opacity-65' : ''
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <p
                          className={`font-mono text-xs font-bold ${
                            isCancelled
                              ? 'line-through text-slate-400'
                              : 'text-[#17213A] dark:text-white'
                          }`}
                        >
                          {s.code}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          {formatDateDDMMYYYY(s.date)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#17213A] dark:text-white">
                          {s.clientName || 'Cliente não identificado'}
                        </p>
                        <p className="truncate max-w-[230px] text-xs text-slate-500 dark:text-slate-400">
                          {s.totalQuantity} un. ·{' '}
                          {s.items.map((i) => i.productName).join(', ')}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className={`inline-flex items-center gap-1.5 text-xs font-bold ${st.text}`}>
                          <StatusIcon className="h-3.5 w-3.5" />
                          <span>{s.status}</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {s.paymentMethod}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-[#17213A] tabular-nums dark:text-white">
                        <span className={isCancelled ? 'line-through text-slate-400' : ''}>
                          {formatCurrency(s.totalRevenue, activeCompany.currency)}
                        </span>
                        {s.discountAmount > 0 && (
                          <span className="block text-[10.5px] font-medium text-slate-400">
                            Desc. {formatCurrency(s.discountAmount, activeCompany.currency)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
                        {formatCurrency(s.totalCost, activeCompany.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        <span
                          className={`font-bold ${
                            isCancelled
                              ? 'text-slate-400 line-through'
                              : s.grossProfit >= 0
                                ? 'text-[#008C75] dark:text-[#00C9A7]'
                                : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatCurrency(s.grossProfit, activeCompany.currency)}
                        </span>
                        <span className="block text-[10.5px] text-slate-400">
                          {formatPct(s.marginPct)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs tabular-nums">
                        <p className="font-semibold text-[#17213A] dark:text-white">
                          {formatCurrency(s.amountReceived, activeCompany.currency)}
                        </p>
                        {s.amountDue > 0 && (
                          <p className="font-semibold text-[#B45309] dark:text-[#FFB547]">
                            Falta {formatCurrency(s.amountDue, activeCompany.currency)}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => setInspectSale(s)}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#17213A] dark:text-slate-400 dark:hover:bg-slate-800"
                            title="Ver detalhes"
                            aria-label={`Ver detalhes de ${s.code}`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {!isCancelled && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(s)}
                                className="rounded-lg p-2 text-slate-500 hover:bg-[#EFF4FF] hover:text-[#635BFF] dark:text-slate-400 dark:hover:bg-slate-800"
                                title="Editar"
                                aria-label={`Editar ${s.code}`}
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setCancelTarget(s)}
                                className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-[#D97706] dark:text-slate-400 dark:hover:bg-amber-500/15"
                                title="Cancelar venda"
                                aria-label={`Cancelar ${s.code}`}
                              >
                                <Ban className="h-4 w-4" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(s)}
                            className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/15"
                            title="Eliminar"
                            aria-label={`Eliminar ${s.code}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet card list */}
          <div className="divide-y divide-slate-100 lg:hidden dark:divide-slate-800">
            {filteredSales.map((s) => {
              const st = statusMeta(s.status);
              const StatusIcon = st.icon;
              const isCancelled = s.status === SaleStatus.CANCELLED;
              return (
                <div key={s.id} className={`space-y-3 p-4 ${isCancelled ? 'opacity-65' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#17213A] dark:text-white">
                          {s.code}
                        </span>
                        <span className={`inline-flex items-center gap-1 text-xs font-bold ${st.text}`}>
                          <StatusIcon className="h-3.5 w-3.5" />
                          {s.status}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-sm font-semibold text-[#17213A] dark:text-white">
                        {s.clientName || 'Cliente não identificado'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDateDDMMYYYY(s.date)} · {s.paymentMethod} · {s.totalQuantity} un.
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <button
                        type="button"
                        onClick={() => setInspectSale(s)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                        aria-label="Ver detalhes"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {!isCancelled && (
                        <button
                          type="button"
                          onClick={() => openEditModal(s)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-[#EFF4FF] hover:text-[#635BFF]"
                          aria-label="Editar"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                      )}
                      {!isCancelled && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(s)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-[#D97706]"
                          aria-label="Cancelar venda"
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F7F9FE] p-2.5 text-xs tabular-nums dark:bg-[#182640]">
                    <div>
                      <span className="block text-slate-500 dark:text-slate-400">Receita</span>
                      <span className="font-bold text-[#17213A] dark:text-white">
                        {formatCurrency(s.totalRevenue, activeCompany.currency)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-500 dark:text-slate-400">Lucro bruto</span>
                      <span className="font-bold text-[#008C75] dark:text-[#00C9A7]">
                        {formatCurrency(s.grossProfit, activeCompany.currency)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-slate-500 dark:text-slate-400">Recebido</span>
                      <span className="font-semibold text-[#17213A] dark:text-white">
                        {formatCurrency(s.amountReceived, activeCompany.currency)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create / Edit Sale Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1221]/65 p-3 backdrop-blur-[2px] sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="animate-modal-pop flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#131E33]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-[#17213A] dark:text-white">
                  {editingSaleId ? 'Editar venda' : 'Registar nova venda'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Os custos reais dos produtos são aplicados automaticamente para apurar o lucro
                  bruto.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5">
              {formError && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Left column: Product picker + selected items */}
                <div className="space-y-4 lg:col-span-7">
                  {/* Quick Product Search & Add */}
                  <div className="rounded-2xl border border-slate-200/80 bg-[#F8FAFE] p-4 dark:border-slate-700/70 dark:bg-[#182640]">
                    <label className="mb-2 block text-xs font-bold text-[#17213A] dark:text-white">
                      Adicionar produtos / serviços
                    </label>
                    {products.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-xs text-slate-500 dark:border-slate-600 dark:bg-[#131E33]">
                        <p>Ainda não existem produtos cadastrados.</p>
                        <button
                          type="button"
                          onClick={() => {
                            setModalOpen(false);
                            setActiveSection('products');
                          }}
                          className="mt-2 font-semibold text-[#635BFF] hover:underline"
                        >
                          Ir para Produtos e Serviços →
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={productQuery}
                            onChange={(e) => setProductQuery(e.target.value)}
                            placeholder="Pesquisar produto para adicionar..."
                            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-600 dark:bg-[#131E33] dark:text-white"
                          />
                        </div>
                        <div className="mt-2.5 grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                          {matchingProducts.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => addProductToDraft(p)}
                              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-left transition-colors hover:border-[#635BFF]/60 hover:bg-[#635BFF]/[0.04] dark:border-slate-700 dark:bg-[#131E33]"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-[#17213A] dark:text-white">
                                  {p.name}
                                </p>
                                <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                  {formatCurrency(p.salePrice, activeCompany.currency)}
                                </p>
                              </div>
                              <Plus className="h-4 w-4 shrink-0 text-[#635BFF]" />
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Selected items list */}
                  <div>
                    <h3 className="mb-2 text-xs font-bold text-[#17213A] dark:text-white">
                      Artigos na venda ({lines.length})
                    </h3>
                    {lines.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                        Seleccione um ou vários produtos acima para iniciar a venda.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {lines.map((line) => {
                          const lineRev = line.unitPrice * line.quantity;
                          const lineCost = line.unitCost * line.quantity;
                          const lineProfit = lineRev - lineCost;
                          return (
                            <div
                              key={line.id}
                              className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-700 dark:bg-[#182640]"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-bold text-[#17213A] dark:text-white">
                                    {line.productName}
                                  </p>
                                  <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                    Custo real: {formatCurrency(line.unitCost, activeCompany.currency)} · Preço registado:{' '}
                                    {formatCurrency(line.registeredUnitPrice, activeCompany.currency)}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeLine(line.id)}
                                  className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                  aria-label="Remover artigo"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>

                              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                                {/* Qty stepper */}
                                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-[#F7F9FE] dark:border-slate-600 dark:bg-[#131E33]">
                                  <button
                                    type="button"
                                    onClick={() => updateLineQty(line.id, line.quantity - 1)}
                                    className="px-2 py-1.5 text-slate-600 hover:text-[#635BFF] dark:text-slate-300"
                                    aria-label="Diminuir quantidade"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={line.quantity}
                                    onChange={(e) =>
                                      updateLineQty(line.id, parseInt(e.target.value, 10))
                                    }
                                    className="w-12 bg-transparent text-center text-xs font-bold text-[#17213A] tabular-nums focus:outline-none dark:text-white"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => updateLineQty(line.id, line.quantity + 1)}
                                    className="px-2 py-1.5 text-slate-600 hover:text-[#635BFF] dark:text-slate-300"
                                    aria-label="Aumentar quantidade"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>

                                {/* Price override */}
                                <div className="flex items-center gap-2">
                                  {line.allowCustomPrice ? (
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={line.unitPrice}
                                      onChange={(e) => updateLinePrice(line.id, e.target.value)}
                                      aria-label="Preço unitário autorizado"
                                      className="w-28 rounded-lg border border-[#635BFF]/50 bg-white px-2.5 py-1 text-right text-xs font-bold text-[#17213A] tabular-nums focus:outline-none dark:bg-[#131E33] dark:text-white"
                                    />
                                  ) : (
                                    <span className="text-xs font-semibold text-[#17213A] tabular-nums dark:text-white">
                                      {formatCurrency(line.unitPrice, activeCompany.currency)}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => toggleCustomPrice(line.id)}
                                    className="text-[11px] font-semibold text-[#635BFF] hover:underline whitespace-nowrap"
                                  >
                                    {line.allowCustomPrice ? 'Usar registado' : 'Alterar preço'}
                                  </button>
                                </div>

                                {/* Line total */}
                                <div className="text-right text-xs tabular-nums">
                                  <p className="font-bold text-[#17213A] dark:text-white">
                                    {formatCurrency(lineRev, activeCompany.currency)}
                                  </p>
                                  <p
                                    className={`text-[10.5px] font-semibold ${
                                      lineProfit >= 0
                                        ? 'text-[#008C75] dark:text-[#00C9A7]'
                                        : 'text-rose-600'
                                    }`}
                                  >
                                    Lucro {formatCurrency(lineProfit, activeCompany.currency)}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right column: Details, Payment, Summary */}
                <div className="space-y-4 lg:col-span-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Data da venda
                      </label>
                      <input
                        type="date"
                        value={saleDate}
                        onChange={(e) => setSaleDate(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Cliente (opcional)
                      </label>
                      <input
                        type="text"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Nome do cliente"
                        className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Discount */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Desconto (opcional)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={discountRaw}
                        onChange={(e) => setDiscountRaw(e.target.value)}
                        placeholder="0"
                        className="flex-1 rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-sm text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                      />
                      <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-[#182640]">
                        <button
                          type="button"
                          onClick={() => setDiscountType('fixed')}
                          className={`rounded-lg px-3 py-1 text-xs font-bold ${
                            discountType === 'fixed'
                              ? 'bg-white text-[#635BFF] shadow-sm dark:bg-[#101C38] dark:text-white'
                              : 'text-slate-500'
                          }`}
                        >
                          {activeCompany.currency}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDiscountType('percent')}
                          className={`rounded-lg px-3 py-1 text-xs font-bold ${
                            discountType === 'percent'
                              ? 'bg-white text-[#635BFF] shadow-sm dark:bg-[#101C38] dark:text-white'
                              : 'text-slate-500'
                          }`}
                        >
                          %
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Payment Method & Status */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Método de pagamento
                      </label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                        className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                      >
                        {Object.values(PaymentMethod).map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Estado do pagamento
                      </label>
                      <select
                        value={paymentStatus}
                        onChange={(e) => {
                          const next = e.target.value as Exclude<SaleStatus, SaleStatus.CANCELLED>;
                          setPaymentStatus(next);
                          if (next !== SaleStatus.PARTIAL) setReceivedRaw('');
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-sm font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                      >
                        <option value={SaleStatus.PAID}>Paga</option>
                        <option value={SaleStatus.PARTIAL}>Parcialmente paga</option>
                        <option value={SaleStatus.PENDING}>Pendente</option>
                      </select>
                    </div>
                  </div>

                  {paymentStatus === SaleStatus.PARTIAL && (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Valor já recebido ({activeCompany.currency}) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={receivedRaw}
                        onChange={(e) => setReceivedRaw(e.target.value)}
                        placeholder="Ex.: 50000"
                        className="w-full rounded-xl border border-[#FFB547] bg-[#FFF9EC] px-3 py-2 text-sm font-bold text-[#17213A] tabular-nums focus:outline-none dark:bg-[#291E12] dark:text-white"
                      />
                    </div>
                  )}

                  {/* Financial Summary Box */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#0E1933] to-[#1A2D59] p-4 text-white">
                    <div className="space-y-1.5 text-xs tabular-nums">
                      <div className="flex justify-between text-slate-300">
                        <span>Subtotal ({draftTotals.totalQuantity} un.)</span>
                        <span>{formatCurrency(draftTotals.subtotal, activeCompany.currency)}</span>
                      </div>
                      {draftTotals.discountAmount > 0 && (
                        <div className="flex justify-between text-[#FFB547]">
                          <span>Desconto</span>
                          <span>−{formatCurrency(draftTotals.discountAmount, activeCompany.currency)}</span>
                        </div>
                      )}
                      <div className="flex items-baseline justify-between border-t border-white/10 pt-2">
                        <span className="text-sm font-bold">Total (Receita)</span>
                        <span className="text-xl font-extrabold">
                          {formatCurrency(draftTotals.totalRevenue, activeCompany.currency)}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>Custo dos produtos</span>
                        <span>{formatCurrency(draftTotals.totalCost, activeCompany.currency)}</span>
                      </div>
                      <div className="flex justify-between font-bold">
                        <span className="text-[#00C9A7]">Lucro bruto ({formatPct(draftTotals.marginPct)})</span>
                        <span className={draftTotals.grossProfit >= 0 ? 'text-[#00C9A7]' : 'text-rose-400'}>
                          {formatCurrency(draftTotals.grossProfit, activeCompany.currency)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-white/[0.07] p-2.5 text-center text-xs tabular-nums">
                      <div>
                        <span className="block text-[10.5px] text-slate-300">Dinheiro recebido</span>
                        <span className="font-bold text-[#00C9A7]">
                          {formatCurrency(draftTotals.amountReceived, activeCompany.currency)}
                        </span>
                      </div>
                      <div className="border-l border-white/10">
                        <span className="block text-[10.5px] text-slate-300">Por receber</span>
                        <span className="font-bold text-[#FFB547]">
                          {formatCurrency(draftTotals.amountDue, activeCompany.currency)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Observações (opcional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ex.: Comprovativo de transferência n.º..."
                      className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#635BFF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#5249F5]"
                >
                  {editingSaleId ? 'Guardar alterações' : 'Registar venda'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Sale Modal */}
      {inspectSale && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1221]/60 p-4 backdrop-blur-[2px]"
          onClick={() => setInspectSale(null)}
        >
          <div
            className="animate-modal-pop max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#131E33]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs font-bold text-[#635BFF]">{inspectSale.code}</p>
                <h3 className="text-base font-bold text-[#17213A] dark:text-white">
                  {inspectSale.clientName || 'Cliente não identificado'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatDateDDMMYYYY(inspectSale.date)} · {inspectSale.paymentMethod} ·{' '}
                  {inspectSale.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectSale(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-700">
                {inspectSale.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-[#17213A] dark:text-white">
                        {item.productName}
                      </p>
                      <p className="text-slate-500 tabular-nums dark:text-slate-400">
                        {item.quantity} × {formatCurrency(item.unitPrice, activeCompany.currency)}
                        {item.priceOverridden ? ' (preço ajustado)' : ''}
                      </p>
                    </div>
                    <span className="font-bold text-[#17213A] tabular-nums dark:text-white">
                      {formatCurrency(item.unitPrice * item.quantity, activeCompany.currency)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span>Subtotal</span>
                  <span>{formatCurrency(inspectSale.subtotal, activeCompany.currency)}</span>
                </div>
                {inspectSale.discountAmount > 0 && (
                  <div className="flex justify-between text-[#D97706] dark:text-[#FFB547]">
                    <span>Desconto</span>
                    <span>−{formatCurrency(inspectSale.discountAmount, activeCompany.currency)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-bold text-[#17213A] dark:border-slate-800 dark:text-white">
                  <span>Receita total</span>
                  <span>{formatCurrency(inspectSale.totalRevenue, activeCompany.currency)}</span>
                </div>
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span>Custo dos produtos</span>
                  <span>{formatCurrency(inspectSale.totalCost, activeCompany.currency)}</span>
                </div>
                <div className="flex justify-between font-bold text-[#008C75] dark:text-[#00C9A7]">
                  <span>Lucro bruto ({formatPct(inspectSale.marginPct)})</span>
                  <span>{formatCurrency(inspectSale.grossProfit, activeCompany.currency)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                  <span>Dinheiro recebido</span>
                  <span className="font-bold">
                    {formatCurrency(inspectSale.amountReceived, activeCompany.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Valor por receber</span>
                  <span className="font-bold text-[#B45309] dark:text-[#FFB547]">
                    {formatCurrency(inspectSale.amountDue, activeCompany.currency)}
                  </span>
                </div>
              </div>

              {inspectSale.notes && (
                <p className="rounded-xl bg-[#F7F9FE] p-3 text-xs text-slate-600 dark:bg-[#182640] dark:text-slate-300">
                  {inspectSale.notes}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                {inspectSale.status !== SaleStatus.CANCELLED && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = inspectSale;
                      setInspectSale(null);
                      openEditModal(target);
                    }}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-[#17213A] hover:bg-slate-50 dark:border-slate-700 dark:text-white"
                  >
                    Editar venda
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInspectSale(null)}
                  className="rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5249F5]"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel confirmation */}
      <ConfirmModal
        open={Boolean(cancelTarget)}
        title={`Cancelar venda ${cancelTarget?.code ?? ''}`}
        description="A venda ficará marcada como Cancelada e será removida imediatamente da receita, custos, lucro bruto, dinheiro recebido e relatórios. Poderá consultá-la no Histórico."
        confirmLabel="Cancelar venda"
        danger
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) {
            cancelSale(cancelTarget.id);
            setCancelTarget(null);
          }
        }}
      />

      {/* Delete confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Eliminar venda ${deleteTarget?.code ?? ''}`}
        description="Esta acção remove definitivamente o registo da venda da memória da sessão. Se preferir manter rasto de auditoria, utilize Cancelar venda."
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteSale(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
