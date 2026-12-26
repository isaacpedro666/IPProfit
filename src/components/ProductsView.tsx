import React, { useMemo, useState } from 'react';
import {
  Box,
  Briefcase,
  Edit3,
  Gem,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  PRODUCT_CATEGORIES,
  Product,
  ProductType,
  calcProductMetrics,
  formatCurrency,
  formatDateDDMMYYYY,
  formatPct,
  parsePositiveNumber,
  todayISO,
} from '../types';
import { ConfirmModal } from './Modals';

type SortKey = 'margin_desc' | 'profit_desc' | 'price_desc' | 'name_asc';

interface ProductFormState {
  name: string;
  sku: string;
  category: string;
  type: ProductType;
  unitCost: string;
  salePrice: string;
  createdAt: string;
  notes: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  sku: '',
  category: PRODUCT_CATEGORIES[1],
  type: ProductType.PRODUCT,
  unitCost: '',
  salePrice: '',
  createdAt: todayISO(),
  notes: '',
};

export function ProductsView() {
  const {
    activeCompany,
    products,
    productSalesStats,
    addProduct,
    updateProduct,
    deleteProduct,
    loadDemoData,
    pushToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ProductType>('all');
  const [sortBy, setSortBy] = useState<SortKey>('margin_desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, createdAt: todayISO() });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      sku: p.sku ?? '',
      category: p.category,
      type: p.type,
      unitCost: String(p.unitCost),
      salePrice: String(p.salePrice),
      createdAt: p.createdAt,
      notes: p.notes ?? '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const liveMetrics = useMemo(() => {
    const cost = parsePositiveNumber(form.unitCost);
    const price = parsePositiveNumber(form.salePrice);
    return calcProductMetrics(cost, price);
  }, [form.unitCost, form.salePrice]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setFormError('Indique o nome do produto ou serviço.');
      return;
    }
    const unitCost = parsePositiveNumber(form.unitCost);
    const salePrice = parsePositiveNumber(form.salePrice);

    if (salePrice <= 0) {
      setFormError('O preço de venda deve ser superior a zero.');
      return;
    }
    if (unitCost < 0) {
      setFormError('O custo unitário não pode ser negativo.');
      return;
    }

    const payload = {
      name,
      sku: form.sku.trim() || undefined,
      category: form.category,
      type: form.type,
      unitCost,
      salePrice,
      createdAt: form.createdAt || todayISO(),
      notes: form.notes.trim() || undefined,
    };

    if (editingId) {
      updateProduct(editingId, payload);
    } else {
      addProduct(payload);
    }
    setModalOpen(false);
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
        if (typeFilter !== 'all' && p.type !== typeFilter) return false;
        if (q) {
          const hay = `${p.name} ${p.sku ?? ''} ${p.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((p) => ({
        product: p,
        metrics: calcProductMetrics(p.unitCost, p.salePrice),
      }))
      .sort((a, b) => {
        if (sortBy === 'margin_desc') return b.metrics.marginPct - a.metrics.marginPct;
        if (sortBy === 'profit_desc') return b.metrics.unitProfit - a.metrics.unitProfit;
        if (sortBy === 'price_desc') return b.product.salePrice - a.product.salePrice;
        return a.product.name.localeCompare(b.product.name, 'pt');
      });
  }, [categoryFilter, products, search, sortBy, typeFilter]);

  const summary = useMemo(() => {
    const totalRev = filteredProducts.reduce(
      (s, x) => s + (productSalesStats[x.product.id]?.revenue ?? 0),
      0
    );
    const totalCost = filteredProducts.reduce(
      (s, x) => s + (productSalesStats[x.product.id]?.cost ?? 0),
      0
    );
    const avgMargin =
      filteredProducts.length > 0
        ? filteredProducts.reduce((s, x) => s + x.metrics.marginPct, 0) / filteredProducts.length
        : 0;
    return { totalRev, totalCost, totalProfit: totalRev - totalCost, avgMargin };
  }, [filteredProducts, productSalesStats]);

  const categoriesPresent = useMemo(() => {
    const set = new Set<string>(PRODUCT_CATEGORIES);
    products.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [products]);

  const renderTypeIcon = (type: ProductType) => {
    if (type === ProductType.JEWELRY) return <Gem className="h-4 w-4 text-[#D97706]" />;
    if (type === ProductType.SERVICE) return <Briefcase className="h-4 w-4 text-[#635BFF]" />;
    return <Box className="h-4 w-4 text-[#2563EB]" />;
  };

  return (
    <div className="animate-view-enter space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#17213A] dark:text-white">
            Produtos e Serviços
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Controle custos unitários, preços de venda, lucro real e margens por artigo.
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
            <span>Novo produto</span>
          </button>
        </div>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#DCE6FF] bg-[#EFF4FF] p-4 dark:border-[#24375C] dark:bg-[#15223C]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Registos visíveis</p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {filteredProducts.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#C9F3E6] bg-[#EAFBF5] p-4 dark:border-[#1B4A41] dark:bg-[#102926]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Receita registada</p>
          <p className="mt-1 truncate text-xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(summary.totalRev, activeCompany.currency)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#FFE5C2] bg-[#FFF5E8] p-4 dark:border-[#4B361D] dark:bg-[#291E12]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Lucro sobre vendas</p>
          <p className="mt-1 truncate text-xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(summary.totalProfit, activeCompany.currency)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2D8FF] bg-[#F3EEFF] p-4 dark:border-[#342B5E] dark:bg-[#1D1836]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Margem média unit.</p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatPct(summary.avgMargin)}
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:flex-row lg:items-center dark:border-slate-800 dark:bg-[#131E33]">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por nome, código ou categoria..."
            className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] py-2 pl-9 pr-3 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#182640]">
            {(['all', ProductType.PRODUCT, ProductType.SERVICE, ProductType.JEWELRY] as const).map(
              (t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    typeFilter === t
                      ? 'bg-white text-[#635BFF] shadow-sm dark:bg-[#101C38] dark:text-white'
                      : 'text-slate-600 hover:text-[#17213A] dark:text-slate-300'
                  }`}
                >
                  {t === 'all' ? 'Todos' : t}
                </button>
              )
            )}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-slate-200"
            aria-label="Filtrar por categoria"
          >
            <option value="all">Todas as categorias</option>
            {categoriesPresent.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-slate-200"
            aria-label="Ordenar produtos"
          >
            <option value="margin_desc">Maior margem (%)</option>
            <option value="profit_desc">Maior lucro unitário</option>
            <option value="price_desc">Maior preço de venda</option>
            <option value="name_asc">Nome (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Data Table / Responsive Cards */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#131E33]">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF4FF] text-[#635BFF] dark:bg-[#1C2A48]">
            <Box className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-[#17213A] dark:text-white">
            {products.length === 0
              ? 'Nenhum produto ou serviço registado'
              : 'Sem resultados para os filtros seleccionados'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {products.length === 0
              ? 'Adicione o seu primeiro produto ou serviço para calcular lucros e margens em tempo real.'
              : 'Ajuste a pesquisa ou limpe os filtros para visualizar todos os registos.'}
          </p>
          <div className="mt-5 flex justify-center gap-2.5">
            {products.length === 0 ? (
              <>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="rounded-xl bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5249F5]"
                >
                  Adicionar produto
                </button>
                <button
                  type="button"
                  onClick={loadDemoData}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-[#17213A] hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
                >
                  Carregar exemplo
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('all');
                  setTypeFilter('all');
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
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-[#F8FAFE] text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#182640] dark:text-slate-300">
                  <th className="px-5 py-3.5">Produto / Serviço</th>
                  <th className="px-4 py-3.5">Categoria</th>
                  <th className="px-4 py-3.5 text-right">Custo Unit.</th>
                  <th className="px-4 py-3.5 text-right">Preço Venda</th>
                  <th className="px-4 py-3.5 text-right">Lucro Unit.</th>
                  <th className="px-4 py-3.5 text-right">Margem</th>
                  <th className="px-4 py-3.5 text-right">Qtd. Vendida</th>
                  <th className="px-5 py-3.5 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredProducts.map(({ product: p, metrics }) => (
                  <tr
                    key={p.id}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-[#182640]">
                          {renderTypeIcon(p.type)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-[#17213A] dark:text-white">
                            {p.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {p.type} · {p.sku ? `${p.sku} · ` : ''}
                            {formatDateDDMMYYYY(p.createdAt)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                      {p.category}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-slate-600 tabular-nums dark:text-slate-300">
                      {formatCurrency(p.unitCost, activeCompany.currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-[#17213A] tabular-nums dark:text-white">
                      {formatCurrency(p.salePrice, activeCompany.currency)}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-semibold tabular-nums ${
                        metrics.unitProfit >= 0
                          ? 'text-[#008C75] dark:text-[#00C9A7]'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatCurrency(metrics.unitProfit, activeCompany.currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-col items-end">
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            metrics.marginPct >= 30
                              ? 'text-[#008C75] dark:text-[#00C9A7]'
                              : metrics.marginPct >= 15
                                ? 'text-[#D97706] dark:text-[#FFB547]'
                                : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatPct(metrics.marginPct)}
                        </span>
                        <span className="text-[10.5px] text-slate-400 tabular-nums">
                          Markup {formatPct(metrics.markupPct)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-slate-700 tabular-nums dark:text-slate-200">
                      {productSalesStats[p.id]?.quantitySold ?? 0}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-[#EFF4FF] hover:text-[#635BFF] dark:text-slate-400 dark:hover:bg-slate-800"
                          title="Editar"
                          aria-label={`Editar ${p.name}`}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/15"
                          title="Eliminar"
                          aria-label={`Eliminar ${p.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card layout */}
          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {filteredProducts.map(({ product: p, metrics }) => (
              <div key={p.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-[#182640]">
                      {renderTypeIcon(p.type)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#17213A] dark:text-white">{p.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {p.category} · {formatDateDDMMYYYY(p.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label="Editar"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Eliminar"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F7F9FE] p-2.5 text-xs dark:bg-[#182640]">
                  <div>
                    <span className="block text-slate-500 dark:text-slate-400">Custo</span>
                    <span className="font-semibold text-[#17213A] tabular-nums dark:text-white">
                      {formatCurrency(p.unitCost, activeCompany.currency)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 dark:text-slate-400">Venda</span>
                    <span className="font-bold text-[#17213A] tabular-nums dark:text-white">
                      {formatCurrency(p.salePrice, activeCompany.currency)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-slate-500 dark:text-slate-400">Margem</span>
                    <span className="font-bold text-[#008C75] tabular-nums dark:text-[#00C9A7]">
                      {formatPct(metrics.marginPct)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1221]/60 p-4 backdrop-blur-[2px]"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="animate-modal-pop max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#131E33]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-bold text-[#17213A] dark:text-white">
                {editingId ? 'Editar Produto ou Serviço' : 'Novo Produto ou Serviço'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Nome do produto ou serviço *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ex.: Anel de Ouro 18K"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Tipo
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as ProductType })}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  >
                    <option value={ProductType.PRODUCT}>Produto</option>
                    <option value={ProductType.SERVICE}>Serviço</option>
                    <option value={ProductType.JEWELRY}>Ourivesaria</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Categoria
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  >
                    {categoriesPresent.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Custo unitário ({activeCompany.currency}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.unitCost}
                    onChange={(e) => setForm({ ...form, unitCost: e.target.value })}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Preço de venda ({activeCompany.currency}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.salePrice}
                    onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Data de referência
                  </label>
                  <input
                    type="date"
                    value={form.createdAt}
                    onChange={(e) => setForm({ ...form, createdAt: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Código / SKU (opcional)
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="Ex.: PRD-001"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2 rounded-xl bg-[#F7F9FE] px-3.5 py-2.5 text-xs text-slate-600 dark:bg-[#182640] dark:text-slate-300">
                  As quantidades vendidas e a receita deste artigo são actualizadas automaticamente
                  através do módulo <strong className="font-semibold">Vendas</strong>.
                </div>
              </div>

              {/* Live Profitability Preview */}
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-[#DCE6FF] bg-[#F4F7FF] p-3.5 dark:border-[#24375C] dark:bg-[#16233E]">
                <div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Lucro unitário
                  </p>
                  <p
                    className={`mt-0.5 text-sm font-bold tabular-nums ${
                      liveMetrics.unitProfit >= 0
                        ? 'text-[#008C75] dark:text-[#00C9A7]'
                        : 'text-rose-600'
                    }`}
                  >
                    {formatCurrency(liveMetrics.unitProfit, activeCompany.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Margem de lucro
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#635BFF] tabular-nums dark:text-[#A5A0FF]">
                    {formatPct(liveMetrics.marginPct)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Markup sobre custo
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#17213A] tabular-nums dark:text-white">
                    {formatPct(liveMetrics.markupPct)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#635BFF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#5249F5]"
                >
                  {editingId ? 'Guardar alterações' : 'Criar produto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Eliminar produto ou serviço"
        description={`Tem a certeza que pretende eliminar "${deleteTarget?.name ?? ''}"? Vendas já registadas mantêm os seus valores originais.`}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteProduct(deleteTarget.id);
            setDeleteTarget(null);
            pushToast('info', 'Registo removido');
          }
        }}
      />
    </div>
  );
}
