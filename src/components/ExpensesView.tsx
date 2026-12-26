import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Edit3,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseType,
  formatCurrency,
  formatDateDDMMYYYY,
  formatPct,
  monthLabelPt,
  parsePositiveNumber,
  todayISO,
} from '../types';
import { SimpleBarChart } from './Charts';
import { ConfirmModal } from './Modals';

interface ExpenseFormState {
  description: string;
  category: string;
  type: ExpenseType;
  amount: string;
  date: string;
  notes: string;
}

const EMPTY_FORM: ExpenseFormState = {
  description: '',
  category: EXPENSE_CATEGORIES[0],
  type: ExpenseType.OPERATIONAL,
  amount: '',
  date: todayISO(),
  notes: '',
};

export function ExpensesView() {
  const { activeCompany, expenses, addExpense, updateExpense, deleteExpense, loadDemoData } =
    useApp();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ExpenseType>('all');
  const [periodFilter, setPeriodFilter] = useState<'all' | '30d' | '90d' | '180d'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ExpenseFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, date: todayISO() });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (exp: Expense) => {
    setEditingId(exp.id);
    setForm({
      description: exp.description,
      category: exp.category,
      type: exp.type,
      amount: String(exp.amount),
      date: exp.date,
      notes: exp.notes ?? '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const desc = form.description.trim();
    const amount = parsePositiveNumber(form.amount);
    if (!desc) {
      setFormError('Descreva a despesa.');
      return;
    }
    if (amount <= 0) {
      setFormError('O valor da despesa deve ser superior a zero.');
      return;
    }

    const payload = {
      description: desc,
      category: form.category,
      type: form.type,
      amount,
      date: form.date || todayISO(),
      notes: form.notes.trim() || undefined,
    };

    if (editingId) {
      updateExpense(editingId, payload);
    } else {
      addExpense(payload);
    }
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    const cutoffDays =
      periodFilter === '30d' ? 30 : periodFilter === '90d' ? 90 : periodFilter === '180d' ? 180 : 0;

    return expenses
      .filter((e) => {
        if (typeFilter !== 'all' && e.type !== typeFilter) return false;
        if (cutoffDays > 0) {
          const dt = new Date(e.date);
          const diffDays = (now.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24);
          if (diffDays > cutoffDays) return false;
        }
        if (q) {
          const hay = `${e.description} ${e.category} ${e.type}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [expenses, periodFilter, search, typeFilter]);

  const totals = useMemo(() => {
    const direct = filtered
      .filter((e) => e.type === ExpenseType.DIRECT)
      .reduce((s, e) => s + e.amount, 0);
    const operational = filtered
      .filter((e) => e.type === ExpenseType.OPERATIONAL)
      .reduce((s, e) => s + e.amount, 0);
    return { total: direct + operational, direct, operational };
  }, [filtered]);

  const monthlyData = useMemo(() => {
    const now = new Date();
    const buckets = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return {
        year: d.getFullYear(),
        month: d.getMonth(),
        label: monthLabelPt(d.getMonth()),
        value: 0,
        secondaryValue: 0,
      };
    });

    for (const e of expenses) {
      const parts = e.date.split('-');
      if (parts.length !== 3) continue;
      const y = Number(parts[0]);
      const m = Number(parts[1]) - 1;
      const b = buckets.find((x) => x.year === y && x.month === m);
      if (!b) continue;
      if (e.type === ExpenseType.DIRECT) {
        b.value += e.amount;
      } else {
        b.secondaryValue += e.amount;
      }
    }
    return buckets.map(({ label, value, secondaryValue }) => ({ label, value, secondaryValue }));
  }, [expenses]);

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((e) => {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
    });
    return Array.from(map.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);
  }, [filtered]);

  return (
    <div className="animate-view-enter space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#17213A] dark:text-white">
            Despesas
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Separe custos directos da venda e despesas operacionais para calcular o lucro líquido
            estimado.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {expenses.length === 0 && (
            <button
              type="button"
              onClick={loadDemoData}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#17213A] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131E33] dark:text-white"
            >
              <Sparkles className="h-4 w-4 text-[#FFB547]" />
              <span>Carregar exemplo</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#635BFF]/25 transition-colors hover:bg-[#5249F5]"
          >
            <Plus className="h-4 w-4" />
            <span>Nova despesa</span>
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E2D8FF] bg-[#F3EEFF] p-4.5 dark:border-[#342B5E] dark:bg-[#1D1836]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Total de despesas (período)
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(totals.total, activeCompany.currency)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {filtered.length} registo(s)
          </p>
        </div>
        <div className="rounded-2xl border border-[#DCE6FF] bg-[#EFF4FF] p-4.5 dark:border-[#24375C] dark:bg-[#15223C]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Despesas directas
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(totals.direct, activeCompany.currency)}
          </p>
          <p className="mt-0.5 text-xs text-[#2563EB] dark:text-[#60A5FA]">
            Ligadas directamente às vendas
          </p>
        </div>
        <div className="rounded-2xl border border-[#C9F3E6] bg-[#EAFBF5] p-4.5 dark:border-[#1B4A41] dark:bg-[#102926]">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Despesas operacionais
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
            {formatCurrency(totals.operational, activeCompany.currency)}
          </p>
          <p className="mt-0.5 text-xs text-[#008C75] dark:text-[#00C9A7]">
            Custos fixos de funcionamento
          </p>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-7 dark:border-slate-800 dark:bg-[#131E33]">
          <h2 className="mb-1 text-base font-bold text-[#17213A] dark:text-white">
            Evolução de despesas (últimos 6 meses)
          </h2>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Comparação mensal entre despesas directas e operacionais.
          </p>
          <SimpleBarChart data={monthlyData} currency={activeCompany.currency} />
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-5 dark:border-slate-800 dark:bg-[#131E33]">
          <h2 className="mb-1 text-base font-bold text-[#17213A] dark:text-white">
            Principais categorias
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Distribuição percentual no período seleccionado.
          </p>
          {categoryTotals.length === 0 ? (
            <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Sem categorias para analisar.
            </div>
          ) : (
            <div className="space-y-3">
              {categoryTotals.map((c) => {
                const pct = totals.total > 0 ? (c.amount / totals.total) * 100 : 0;
                return (
                  <div key={c.category}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#17213A] dark:text-white">
                        {c.category}
                      </span>
                      <span className="font-medium text-slate-500 tabular-nums dark:text-slate-400">
                        {formatCurrency(c.amount, activeCompany.currency)} · {formatPct(pct)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#635BFF] to-[#00C9A7]"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131E33]">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar despesa ou categoria..."
            className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] py-2 pl-9 pr-3 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#182640]">
            {(['all', ExpenseType.DIRECT, ExpenseType.OPERATIONAL] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  typeFilter === t
                    ? 'bg-white text-[#635BFF] shadow-sm dark:bg-[#101C38] dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t === 'all' ? 'Todas' : t}
              </button>
            ))}
          </div>
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value as typeof periodFilter)}
            className="rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-slate-200"
          >
            <option value="all">Todo o período</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="90d">Últimos 90 dias</option>
            <option value="180d">Últimos 6 meses</option>
          </select>
        </div>
      </div>

      {/* Expense List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-[#131E33]">
          <CreditCard className="mx-auto mb-3 h-9 w-9 text-slate-400" />
          <p className="text-base font-bold text-[#17213A] dark:text-white">
            Nenhuma despesa encontrada
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Registe energia, renda, transporte, embalagens ou salários para uma análise real de
            custos.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 rounded-xl bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5249F5]"
          >
            Registar primeira despesa
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-[#F8FAFE] text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#182640] dark:text-slate-300">
                  <th className="px-5 py-3.5">Descrição</th>
                  <th className="px-4 py-3.5">Categoria</th>
                  <th className="px-4 py-3.5">Classificação</th>
                  <th className="px-4 py-3.5">Data</th>
                  <th className="px-4 py-3.5 text-right">Valor</th>
                  <th className="px-5 py-3.5 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((exp) => (
                  <tr
                    key={exp.id}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#17213A] dark:text-white">
                        {exp.description}
                      </p>
                      {exp.notes && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">{exp.notes}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                      {exp.category}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-xs font-semibold ${
                          exp.type === ExpenseType.DIRECT
                            ? 'text-[#2563EB] dark:text-[#60A5FA]'
                            : 'text-[#008C75] dark:text-[#00C9A7]'
                        }`}
                      >
                        {exp.type}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
                      {formatDateDDMMYYYY(exp.date)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-[#17213A] tabular-nums dark:text-white">
                      {formatCurrency(exp.amount, activeCompany.currency)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(exp)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-[#EFF4FF] hover:text-[#635BFF] dark:hover:bg-slate-800"
                          aria-label="Editar despesa"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(exp)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
                          aria-label="Eliminar despesa"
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
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1221]/60 p-4 backdrop-blur-[2px]"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#131E33]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-bold text-[#17213A] dark:text-white">
                {editingId ? 'Editar Despesa' : 'Nova Despesa'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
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

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Descrição *
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Ex.: Factura de energia eléctrica"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Categoria
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Classificação
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as ExpenseType })}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  >
                    <option value={ExpenseType.DIRECT}>Directa (variável/venda)</option>
                    <option value={ExpenseType.OPERATIONAL}>Operacional (fixa)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Valor ({activeCompany.currency}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Data
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Observações (opcional)
                </label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Ex.: Referente ao mês corrente"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#635BFF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#5249F5]"
                >
                  {editingId ? 'Guardar alterações' : 'Registar despesa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Eliminar despesa"
        description={`Tem a certeza que pretende eliminar "${deleteTarget?.description ?? ''}"?`}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteExpense(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
