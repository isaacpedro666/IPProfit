import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  Gem,
  History,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  HistoryEntry,
  HistoryEntryType,
  formatCurrency,
  formatDateDDMMYYYY,
  formatTimestampPt,
} from '../types';

export function HistoryView() {
  const { activeCompany, history } = useApp();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | HistoryEntryType>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selected, setSelected] = useState<HistoryEntry | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (dateFrom && item.date < dateFrom) return false;
      if (dateTo && item.date > dateTo) return false;
      if (q) {
        const hay = `${item.title} ${item.summary} ${item.category ?? ''} ${item.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dateFrom, dateTo, history, search, typeFilter]);

  const getIconMeta = (type: HistoryEntryType) => {
    switch (type) {
      case HistoryEntryType.SALE:
        return {
          icon: ShoppingBag,
          tone: 'bg-[#EAFBF5] text-[#00A88C] dark:bg-[#102926] dark:text-[#00C9A7]',
        };
      case HistoryEntryType.PRODUCT:
        return {
          icon: CheckCircle2,
          tone: 'bg-[#EFF4FF] text-[#2563EB] dark:bg-[#15223C] dark:text-[#60A5FA]',
        };
      case HistoryEntryType.CALCULATION:
        return {
          icon: Calculator,
          tone: 'bg-[#EFF4FF] text-[#2563EB] dark:bg-[#15223C] dark:text-[#60A5FA]',
        };
      case HistoryEntryType.REPORT:
        return {
          icon: FileText,
          tone: 'bg-[#FFF5E8] text-[#D97706] dark:bg-[#291E12] dark:text-[#FFB547]',
        };
      case HistoryEntryType.JEWELRY_SALE:
      case HistoryEntryType.JEWELRY_BUY:
        return {
          icon: Gem,
          tone: 'bg-[#FFF5E8] text-[#B45309] dark:bg-[#291E12] dark:text-[#FFB547]',
        };
      default:
        return {
          icon: CreditCard,
          tone: 'bg-[#F3EEFF] text-[#635BFF] dark:bg-[#1D1836] dark:text-[#A5A0FF]',
        };
    }
  };

  return (
    <div className="animate-view-enter space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#17213A] dark:text-white">
          Histórico
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Consulte todos os registos de vendas, produtos, despesas, cálculos, ourivesaria e
          relatórios desta sessão.
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:grid-cols-12 dark:border-slate-800 dark:bg-[#131E33]">
        <div className="relative lg:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar no histórico..."
            className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] py-2 pl-9 pr-3 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
          />
        </div>

        <div className="lg:col-span-3">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | HistoryEntryType)}
            className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-slate-200"
          >
            <option value="all">Todos os tipos</option>
            {Object.values(HistoryEntryType).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 lg:col-span-4">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="Data inicial"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-[#F7F9FE] px-2.5 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
          />
          <span className="text-xs text-slate-400">a</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="Data final"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-[#F7F9FE] px-2.5 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
          />
        </div>
      </div>

      {/* History List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#131E33]">
          <History className="mx-auto mb-3 h-9 w-9 text-slate-400" />
          <p className="text-base font-bold text-[#17213A] dark:text-white">
            {history.length === 0 ? 'Histórico ainda vazio' : 'Sem registos para este filtro'}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Todas as operações executadas nesta sessão ficarão registadas aqui para consulta rápida.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((item) => {
              const { icon: Icon, tone } = getIconMeta(item.type);
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center dark:hover:bg-slate-800/40"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#17213A] dark:text-white">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {item.type} · {item.summary}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      {item.amount !== undefined && (
                        <p className="text-sm font-bold text-[#17213A] tabular-nums dark:text-white">
                          {formatCurrency(item.amount, activeCompany.currency)}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {formatDateDDMMYYYY(item.date)} · {formatTimestampPt(item.timestamp)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#17213A] transition-colors hover:border-[#635BFF]/40 hover:text-[#635BFF] dark:border-slate-700 dark:text-slate-200"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Detalhes</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1221]/60 p-4 backdrop-blur-[2px]"
          onClick={() => setSelected(null)}
        >
          <div
            className="animate-modal-pop w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#131E33]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-semibold text-[#635BFF]">{selected.type}</p>
                <h3 className="text-base font-bold text-[#17213A] dark:text-white">
                  {selected.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2.5 p-5">
              {Object.entries(selected.details).map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2 text-xs last:border-0 dark:border-slate-800"
                >
                  <span className="text-slate-500 dark:text-slate-400">{k}</span>
                  <span className="text-right font-semibold text-[#17213A] tabular-nums dark:text-white">
                    {v}
                  </span>
                </div>
              ))}
              <div className="pt-2 text-right">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5249F5]"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
