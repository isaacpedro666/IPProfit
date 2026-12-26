import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Calculator,
  Info,
  PackagePlus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ProductType,
  formatCurrency,
  formatPct,
  formatTimestampPt,
  parsePositiveNumber,
  todayISO,
} from '../types';

type CalcMode = 'margin' | 'price' | 'markup';

export function CalculatorView() {
  const {
    activeCompany,
    calculations,
    addCalculation,
    deleteCalculation,
    addProduct,
    pushToast,
  } = useApp();

  const [productName, setProductName] = useState('');
  const [acquisitionCost, setAcquisitionCost] = useState('');
  const [transportCost, setTransportCost] = useState('');
  const [packagingCost, setPackagingCost] = useState('');
  const [laborCost, setLaborCost] = useState('');
  const [otherDirectCosts, setOtherDirectCosts] = useState('');
  const [allocatedOverhead, setAllocatedOverhead] = useState('');

  const [mode, setMode] = useState<CalcMode>('margin');
  const [targetMargin, setTargetMargin] = useState('35');
  const [salePriceInput, setSalePriceInput] = useState('');
  const [targetMarkup, setTargetMarkup] = useState('50');

  const results = useMemo(() => {
    const acq = parsePositiveNumber(acquisitionCost);
    const trans = parsePositiveNumber(transportCost);
    const pack = parsePositiveNumber(packagingCost);
    const labor = parsePositiveNumber(laborCost);
    const other = parsePositiveNumber(otherDirectCosts);
    const overhead = parsePositiveNumber(allocatedOverhead);

    const totalCost = acq + trans + pack + labor + other + overhead;

    let salePrice = 0;
    let validationError = '';

    if (mode === 'margin') {
      const m = parsePositiveNumber(targetMargin);
      if (m >= 100) {
        validationError =
          'A margem de lucro sobre o preço de venda deve ser inferior a 100%. Use Markup se quiser multiplicar o custo acima de 100%.';
      } else if (totalCost > 0) {
        salePrice = totalCost / (1 - m / 100);
      }
    } else if (mode === 'markup') {
      const mk = parsePositiveNumber(targetMarkup);
      if (totalCost > 0) {
        salePrice = totalCost * (1 + mk / 100);
      }
    } else {
      salePrice = parsePositiveNumber(salePriceInput);
    }

    const grossProfit = salePrice - totalCost;
    const marginPct = salePrice > 0 ? (grossProfit / salePrice) * 100 : 0;
    const markupPct = totalCost > 0 ? (grossProfit / totalCost) * 100 : 0;
    const multiplier = totalCost > 0 ? salePrice / totalCost : 0;

    return {
      acq,
      trans,
      pack,
      labor,
      other,
      overhead,
      totalCost,
      salePrice,
      grossProfit,
      marginPct,
      markupPct,
      multiplier,
      validationError,
    };
  }, [
    acquisitionCost,
    allocatedOverhead,
    laborCost,
    mode,
    otherDirectCosts,
    packagingCost,
    salePriceInput,
    targetMargin,
    targetMarkup,
    transportCost,
  ]);

  const handleSaveCalculation = () => {
    if (results.validationError) {
      pushToast('error', 'Corrija o cálculo', results.validationError);
      return;
    }
    if (results.totalCost <= 0 || results.salePrice <= 0) {
      pushToast('error', 'Dados insuficientes', 'Preencha os custos e o preço/margem pretendida.');
      return;
    }
    const label = productName.trim() || 'Simulação sem nome';
    addCalculation({
      productName: label,
      acquisitionCost: results.acq,
      transportCost: results.trans,
      packagingCost: results.pack,
      laborCost: results.labor,
      otherDirectCosts: results.other,
      allocatedOverhead: results.overhead,
      totalCost: results.totalCost,
      salePrice: results.salePrice,
      grossProfit: results.grossProfit,
      marginPct: results.marginPct,
      markupPct: results.markupPct,
      multiplier: results.multiplier,
      mode,
    });
  };

  const handleCreateProductFromCalc = () => {
    if (results.validationError || results.totalCost <= 0 || results.salePrice <= 0) {
      pushToast('error', 'Preencha os dados', 'Defina custo e preço antes de criar o produto.');
      return;
    }
    const name = productName.trim() || 'Novo Produto Calculado';
    addProduct({
      name,
      category: 'Comércio Geral',
      type: ProductType.PRODUCT,
      unitCost: Number(results.totalCost.toFixed(2)),
      salePrice: Number(results.salePrice.toFixed(2)),
      createdAt: todayISO(),
      notes: 'Criado a partir da Calculadora Financeira.',
    });
  };

  const handleReset = () => {
    setProductName('');
    setAcquisitionCost('');
    setTransportCost('');
    setPackagingCost('');
    setLaborCost('');
    setOtherDirectCosts('');
    setAllocatedOverhead('');
    setTargetMargin('35');
    setTargetMarkup('50');
    setSalePriceInput('');
  };

  return (
    <div className="animate-view-enter space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#17213A] dark:text-white">
            Calculadora Financeira
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Calcule custos totais, preço de venda recomendado e distinga claramente Margem de
            Markup.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto dark:border-slate-700 dark:bg-[#131E33] dark:text-slate-200"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Limpar campos</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Inputs */}
        <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-7 dark:border-slate-800 dark:bg-[#131E33]">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Nome do produto ou serviço
            </label>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Ex.: Caixa de presente personalizada"
              className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
            />
          </div>

          <div>
            <h2 className="mb-3 text-sm font-bold text-[#17213A] dark:text-white">
              Composição de custos ({activeCompany.currency})
            </h2>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {[
                {
                  label: 'Aquisição ou produção',
                  value: acquisitionCost,
                  setter: setAcquisitionCost,
                },
                { label: 'Transporte', value: transportCost, setter: setTransportCost },
                { label: 'Embalagem', value: packagingCost, setter: setPackagingCost },
                { label: 'Mão de obra', value: laborCost, setter: setLaborCost },
                {
                  label: 'Outros custos directos',
                  value: otherDirectCosts,
                  setter: setOtherDirectCosts,
                },
                {
                  label: 'Despesas adicionais atribuídas',
                  value: allocatedOverhead,
                  setter: setAllocatedOverhead,
                },
              ].map((field) => (
                <div key={field.label}>
                  <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={field.value}
                    onChange={(e) => field.setter(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <h2 className="mb-3 text-sm font-bold text-[#17213A] dark:text-white">
              Método de formação de preço
            </h2>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-[#182640]">
              {(
                [
                  { id: 'margin', label: 'Por Margem (%)' },
                  { id: 'markup', label: 'Por Markup (%)' },
                  { id: 'price', label: 'Preço Fixo' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    mode === tab.id
                      ? 'bg-white text-[#635BFF] shadow-sm dark:bg-[#101C38] dark:text-white'
                      : 'text-slate-600 hover:text-[#17213A] dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-4">
              {mode === 'margin' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Margem de lucro pretendida sobre o preço de venda (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="99.9"
                    step="0.1"
                    value={targetMargin}
                    onChange={(e) => setTargetMargin(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                  <p className="mt-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                    Fórmula: Preço = Custo Total ÷ (1 − Margem%). Garante que a margem real seja
                    exactamente a pretendida.
                  </p>
                </div>
              )}

              {mode === 'markup' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Markup pretendido sobre o custo total (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={targetMarkup}
                    onChange={(e) => setTargetMarkup(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                  <p className="mt-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                    Fórmula: Preço = Custo Total × (1 + Markup%). Pode ser superior a 100%.
                  </p>
                </div>
              )}

              {mode === 'price' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Preço de venda pretendido ({activeCompany.currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={salePriceInput}
                    onChange={(e) => setSalePriceInput(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>
              )}

              {results.validationError && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{results.validationError}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Results */}
        <div className="space-y-4 xl:col-span-5">
          <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#0E1933] to-[#1A2D59] p-6 text-white shadow-lg">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00C9A7]">
              <Calculator className="h-4 w-4" />
              <span>Resultado da simulação</span>
            </div>
            <p className="mt-3 text-xs text-slate-300">Preço de venda recomendado</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">
              {formatCurrency(results.salePrice, activeCompany.currency)}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
              <div>
                <p className="text-[11px] text-slate-300">Custo total</p>
                <p className="mt-0.5 text-lg font-bold tabular-nums">
                  {formatCurrency(results.totalCost, activeCompany.currency)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-300">Lucro bruto</p>
                <p
                  className={`mt-0.5 text-lg font-bold tabular-nums ${
                    results.grossProfit >= 0 ? 'text-[#00C9A7]' : 'text-rose-400'
                  }`}
                >
                  {formatCurrency(results.grossProfit, activeCompany.currency)}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-white/[0.06] p-3 text-center">
              <div>
                <p className="text-[10.5px] text-slate-300">Margem</p>
                <p className="mt-0.5 text-base font-extrabold text-[#FFB547] tabular-nums">
                  {formatPct(results.marginPct)}
                </p>
              </div>
              <div className="border-x border-white/10">
                <p className="text-[10.5px] text-slate-300">Markup</p>
                <p className="mt-0.5 text-base font-extrabold text-white tabular-nums">
                  {formatPct(results.markupPct)}
                </p>
              </div>
              <div>
                <p className="text-[10.5px] text-slate-300">Multiplicador</p>
                <p className="mt-0.5 text-base font-extrabold text-[#00C9A7] tabular-nums">
                  {results.multiplier.toFixed(2).replace('.', ',')}x
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleSaveCalculation}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#5249F5]"
              >
                <BookmarkPlus className="h-4 w-4" />
                <span>Guardar cálculo</span>
              </button>
              <button
                type="button"
                onClick={handleCreateProductFromCalc}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                <PackagePlus className="h-4 w-4" />
                <span>Criar produto</span>
              </button>
            </div>
          </div>

          {/* Educational distinction card */}
          <div className="rounded-2xl border border-[#DCE6FF] bg-[#EFF4FF] p-4 dark:border-[#24375C] dark:bg-[#15223C]">
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB] dark:text-[#60A5FA]" />
              <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <p className="font-bold text-[#17213A] dark:text-white">
                  Diferença entre Margem e Markup
                </p>
                <p className="mt-1">
                  <strong>Margem</strong> é a percentagem do lucro sobre o{' '}
                  <em>preço de venda</em>. <strong>Markup</strong> é a percentagem aplicada sobre o{' '}
                  <em>custo total</em>. Exemplo: custo 10.000 Kz vendido a 20.000 Kz ={' '}
                  <strong>50% de Margem</strong> e <strong>100% de Markup</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Saved calculations in session */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
        <h2 className="mb-3 text-base font-bold text-[#17213A] dark:text-white">
          Cálculos guardados nesta sessão ({calculations.length})
        </h2>
        {calculations.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Nenhum cálculo guardado ainda. Use o botão “Guardar cálculo” para manter simulações no
            histórico da sessão.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {calculations.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-[#F8FAFE] p-4 dark:border-slate-700/70 dark:bg-[#182640]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#17213A] dark:text-white">
                      {c.productName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatTimestampPt(c.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCalculation(c.id)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Remover cálculo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs tabular-nums">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Custo: </span>
                    <span className="font-semibold text-[#17213A] dark:text-white">
                      {formatCurrency(c.totalCost, activeCompany.currency)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 dark:text-slate-400">Venda: </span>
                    <span className="font-bold text-[#635BFF] dark:text-[#A5A0FF]">
                      {formatCurrency(c.salePrice, activeCompany.currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Margem: </span>
                    <span className="font-bold text-[#008C75] dark:text-[#00C9A7]">
                      {formatPct(c.marginPct)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 dark:text-slate-400">Markup: </span>
                    <span className="font-semibold text-[#17213A] dark:text-white">
                      {formatPct(c.markupPct)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
