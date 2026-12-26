import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Crown,
  Gem,
  Info,
  PackagePlus,
  Scale,
  ShoppingBag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  KARAT_PRESETS,
  ProductType,
  formatCurrency,
  formatPct,
  formatTimestampPt,
  parsePositiveNumber,
  todayISO,
} from '../types';

type JewelryTab = 'sale' | 'buy';

export function JewelryView() {
  const {
    activeCompany,
    updateActiveCompany,
    jewelryRecords,
    addJewelryRecord,
    addProduct,
    canAccessFeature,
    openUpgradePrompt,
    pushToast,
  } = useApp();
  const hasJewelryAccess = canAccessFeature('jewelry_mode');

  const [tab, setTab] = useState<JewelryTab>('sale');
  const [refInput, setRefInput] = useState(
    activeCompany.goldRef24kPerGram > 0 ? String(activeCompany.goldRef24kPerGram) : ''
  );

  // Shared karat state for Sale tab
  const [saleName, setSaleName] = useState('');
  const [saleWeight, setSaleWeight] = useState('');
  const [saleKaratChoice, setSaleKaratChoice] = useState<string>('18');
  const [saleCustomKarats, setSaleCustomKarats] = useState('16');
  const [stonesCost, setStonesCost] = useState('');
  const [laborCost, setLaborCost] = useState('');
  const [otherCosts, setOtherCosts] = useState('');
  const [salePrice, setSalePrice] = useState('');

  // Buy Used Gold tab state
  const [buyName, setBuyName] = useState('');
  const [buyWeight, setBuyWeight] = useState('');
  const [buyKaratChoice, setBuyKaratChoice] = useState<string>('18');
  const [buyCustomKarats, setBuyCustomKarats] = useState('16');
  const [discountPct, setDiscountPct] = useState('20');
  const [proposedValue, setProposedValue] = useState('');

  const goldRef24k = activeCompany.goldRef24kPerGram;

  const handleSaveGoldRef = () => {
    const val = parsePositiveNumber(refInput);
    updateActiveCompany({ goldRef24kPerGram: val });
    if (val > 0) {
      pushToast(
        'success',
        'Preço de referência actualizado',
        `Ouro 24K definido em ${formatCurrency(val, activeCompany.currency)} / g.`
      );
    } else {
      pushToast('info', 'Preço de referência limpo', 'Defina o valor manualmente quando precisar.');
    }
  };

  // Sale calculation
  const saleCalc = useMemo(() => {
    const weight = parsePositiveNumber(saleWeight);
    const rawK = saleKaratChoice === 'custom' ? parsePositiveNumber(saleCustomKarats) : Number(saleKaratChoice);
    const karats = Math.min(24, Math.max(0, rawK));
    const karatLabel = saleKaratChoice === 'custom' ? `${karats}K (Pers.)` : `${karats}K`;
    const purity = karats / 24;
    const metalValue = weight * purity * goldRef24k;

    const stones = parsePositiveNumber(stonesCost);
    const labor = parsePositiveNumber(laborCost);
    const other = parsePositiveNumber(otherCosts);
    const totalCost = metalValue + stones + labor + other;

    const price = parsePositiveNumber(salePrice);
    const estimatedProfit = price - totalCost;
    const marginPct = price > 0 ? (estimatedProfit / price) * 100 : 0;
    const markupPct = totalCost > 0 ? (estimatedProfit / totalCost) * 100 : 0;

    return {
      weight,
      karats,
      karatLabel,
      purity,
      metalValue,
      stones,
      labor,
      other,
      totalCost,
      price,
      estimatedProfit,
      marginPct,
      markupPct,
    };
  }, [goldRef24k, laborCost, otherCosts, saleCustomKarats, saleKaratChoice, salePrice, saleWeight, stonesCost]);

  // Buy used gold calculation
  const buyCalc = useMemo(() => {
    const weight = parsePositiveNumber(buyWeight);
    const rawK = buyKaratChoice === 'custom' ? parsePositiveNumber(buyCustomKarats) : Number(buyKaratChoice);
    const karats = Math.min(24, Math.max(0, rawK));
    const karatLabel = buyKaratChoice === 'custom' ? `${karats}K (Pers.)` : `${karats}K`;
    const purity = karats / 24;
    const estimatedMetalValue = weight * purity * goldRef24k;

    const disc = Math.min(99, Math.max(0, parsePositiveNumber(discountPct)));
    const maxRecommendedPurchase = estimatedMetalValue * (1 - disc / 100);
    const proposed = proposedValue.trim() ? parsePositiveNumber(proposedValue) : maxRecommendedPurchase;
    const estimatedSpread = estimatedMetalValue - proposed;
    const exceedsMax = proposed > maxRecommendedPurchase + 0.01 && maxRecommendedPurchase > 0;

    return {
      weight,
      karats,
      karatLabel,
      purity,
      estimatedMetalValue,
      discountPct: disc,
      maxRecommendedPurchase,
      proposed,
      estimatedSpread,
      exceedsMax,
    };
  }, [buyCustomKarats, buyKaratChoice, buyWeight, discountPct, goldRef24k, proposedValue]);

  const handleSaveSaleRecord = () => {
    if (goldRef24k <= 0) {
      pushToast('error', 'Configure o ouro 24K', 'Introduza manualmente o preço de referência por grama.');
      return;
    }
    if (saleCalc.weight <= 0 || saleCalc.karats <= 0) {
      pushToast('error', 'Dados inválidos', 'Indique peso em gramas e quilatagem válidos.');
      return;
    }
    addJewelryRecord({
      mode: 'sale',
      pieceName: saleName.trim() || `Peça ${saleCalc.karatLabel} (${saleCalc.weight}g)`,
      weightGrams: saleCalc.weight,
      karats: saleCalc.karats,
      karatLabel: saleCalc.karatLabel,
      purity: saleCalc.purity,
      goldRef24k,
      metalValue: saleCalc.metalValue,
      stonesCost: saleCalc.stones,
      laborCost: saleCalc.labor,
      otherCosts: saleCalc.other,
      totalCost: saleCalc.totalCost,
      salePrice: saleCalc.price,
      estimatedProfit: saleCalc.estimatedProfit,
      marginPct: saleCalc.marginPct,
      markupPct: saleCalc.markupPct,
    });
  };

  const handleAddJewelryToProducts = () => {
    if (saleCalc.totalCost <= 0 || saleCalc.price <= 0) {
      pushToast('error', 'Dados insuficientes', 'Calcule o custo e defina o preço de venda primeiro.');
      return;
    }
    addProduct({
      name: saleName.trim() || `Peça de Ouro ${saleCalc.karatLabel}`,
      category: 'Ourivesaria',
      type: ProductType.JEWELRY,
      unitCost: Number(saleCalc.totalCost.toFixed(2)),
      salePrice: Number(saleCalc.price.toFixed(2)),
      createdAt: todayISO(),
      notes: `${saleCalc.weight}g · ${saleCalc.karatLabel} · Pureza ${formatPct(saleCalc.purity * 100, 2)}`,
    });
  };

  const handleSaveBuyRecord = () => {
    if (goldRef24k <= 0) {
      pushToast('error', 'Configure o ouro 24K', 'Introduza manualmente o preço de referência por grama.');
      return;
    }
    if (buyCalc.weight <= 0 || buyCalc.karats <= 0) {
      pushToast('error', 'Dados inválidos', 'Indique peso em gramas e quilatagem válidos.');
      return;
    }
    addJewelryRecord({
      mode: 'buy',
      itemName: buyName.trim() || `Lote Ouro Usado ${buyCalc.karatLabel}`,
      weightGrams: buyCalc.weight,
      karats: buyCalc.karats,
      karatLabel: buyCalc.karatLabel,
      purity: buyCalc.purity,
      goldRef24k,
      discountPct: buyCalc.discountPct,
      estimatedMetalValue: buyCalc.estimatedMetalValue,
      maxRecommendedPurchase: buyCalc.maxRecommendedPurchase,
      proposedClientValue: buyCalc.proposed,
      estimatedSpread: buyCalc.estimatedSpread,
    });
  };

  return (
    <div className="animate-view-enter space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#17213A] dark:text-white">
            Modo Ourivesaria
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Cálculo de pureza real (<code className="font-mono text-xs">Quilates ÷ 24</code>),
            avaliação de peças e compra de ouro usado.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-[#182640]">
          <button
            type="button"
            onClick={() => setTab('sale')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'sale'
                ? 'bg-white text-[#17213A] shadow-sm dark:bg-[#101C38] dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Gem className="h-3.5 w-3.5 text-[#D97706]" />
            <span>Avaliação e Venda</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('buy')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'buy'
                ? 'bg-white text-[#17213A] shadow-sm dark:bg-[#101C38] dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#635BFF]" />
            <span>Compra de Ouro Usado</span>
          </button>
        </div>
      </div>

      {/* Plan badge / non-destructive upgrade banner if below ENTERPRISE */}
      {!hasJewelryAccess && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#FFB547] bg-[#FFF8EE] p-4 sm:flex-row sm:items-center dark:border-[#4B361D] dark:bg-[#291E12]">
          <div className="flex items-start gap-3">
            <Crown className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706] dark:text-[#FFB547]" />
            <div className="text-xs text-[#92400E] dark:text-[#FFB547]">
              <p className="font-bold">
                Modo Ourivesaria completo — exclusivo do plano ENTERPRISE (15.000 Kz / 30 dias)
              </p>
              <p className="mt-0.5 opacity-90">
                Os seus registos permanecem preservados. Apenas +3.000 Kz acima do BUSINESS.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openUpgradePrompt('jewelry_mode')}
            className="shrink-0 rounded-xl bg-[#101C38] px-4 py-2 text-xs font-bold text-white hover:bg-[#1D2F5A] dark:bg-[#FFB547] dark:text-[#101C38]"
          >
            Ver vantagem ENTERPRISE
          </button>
        </div>
      )}

      {/* Manual 24K Reference Price Panel — NEVER invented */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 ${
          goldRef24k > 0
            ? 'border-[#FFE5C2] bg-[#FFF9EC] dark:border-[#4B361D] dark:bg-[#291E12]'
            : 'border-amber-300/70 bg-amber-50 dark:border-amber-500/40 dark:bg-[#2A2011]'
        }`}
      >
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFB547]/25 text-[#B45309] dark:text-[#FFB547]">
              {goldRef24k > 0 ? <Scale className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
            </div>
            <div>
              <p className="text-sm font-bold text-[#17213A] dark:text-white">
                Preço de referência do ouro 24K (configuração manual)
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {goldRef24k > 0
                  ? `Actualmente definido em ${formatCurrency(goldRef24k, activeCompany.currency)} por grama de ouro puro (24K).`
                  : 'O IP PROFIT nunca inventa cotações. Introduza abaixo o valor por grama que a sua ourivesaria utiliza.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <input
                type="number"
                min="0"
                step="0.01"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                placeholder={`Ex.: valor em ${activeCompany.currency}/g`}
                className="w-52 rounded-xl border border-[#E5C996] bg-white px-3.5 py-2 pr-14 text-sm font-semibold text-[#17213A] tabular-nums focus:border-[#D97706] focus:outline-none dark:border-[#634824] dark:bg-[#1A140C] dark:text-white"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                {activeCompany.currency}/g
              </span>
            </div>
            <button
              type="button"
              onClick={handleSaveGoldRef}
              className="rounded-xl bg-[#101C38] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D2F5A] dark:bg-[#FFB547] dark:text-[#101C38] dark:hover:bg-[#FFC46B]"
            >
              Aplicar cotação
            </button>
          </div>
        </div>
      </div>

      {tab === 'sale' ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Sale Form */}
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-7 dark:border-slate-800 dark:bg-[#131E33]">
            <h2 className="text-base font-bold text-[#17213A] dark:text-white">
              Dados da peça para avaliação / venda
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Nome ou referência da peça
                </label>
                <input
                  type="text"
                  value={saleName}
                  onChange={(e) => setSaleName(e.target.value)}
                  placeholder="Ex.: Anel Aliança 18K"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Peso em gramas (g) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={saleWeight}
                  onChange={(e) => setSaleWeight(e.target.value)}
                  placeholder="Ex.: 5.40"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Quilatagem
                </label>
                <select
                  value={saleKaratChoice}
                  onChange={(e) => setSaleKaratChoice(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                >
                  {KARAT_PRESETS.map((k) => (
                    <option key={k.value} value={String(k.value)}>
                      {k.label} — {formatPct((k.value / 24) * 100, 2)} ({k.note})
                    </option>
                  ))}
                  <option value="custom">Personalizada</option>
                </select>
              </div>

              {saleKaratChoice === 'custom' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Quilates personalizados (1 a 24)
                  </label>
                  <input
                    type="number"
                    min="0.1"
                    max="24"
                    step="0.1"
                    value={saleCustomKarats}
                    onChange={(e) => setSaleCustomKarats(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Custo das pedras ({activeCompany.currency})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={stonesCost}
                  onChange={(e) => setStonesCost(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Mão de obra ({activeCompany.currency})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={laborCost}
                  onChange={(e) => setLaborCost(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Outros custos ({activeCompany.currency})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={otherCosts}
                  onChange={(e) => setOtherCosts(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Preço de venda ({activeCompany.currency})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-[#635BFF]/40 bg-[#F7F9FE] px-3.5 py-2.5 text-base font-bold text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-[#635BFF]/50 dark:bg-[#182640] dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Sale Breakdown Results */}
          <div className="space-y-4 xl:col-span-5">
            <div className="rounded-2xl bg-gradient-to-br from-[#101C38] to-[#1D2F59] p-6 text-white shadow-lg">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#FFB547]">
                  <Gem className="h-4 w-4" />
                  Resumo da avaliação ({saleCalc.karatLabel})
                </span>
                <span className="font-mono text-slate-300">
                  Pureza {formatPct(saleCalc.purity * 100, 2)}
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-slate-300">1. Valor do metal ({saleCalc.weight}g)</span>
                  <span className="font-bold text-[#FFB547] tabular-nums">
                    {formatCurrency(saleCalc.metalValue, activeCompany.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-slate-300">2. Custo total (metal + extras)</span>
                  <span className="font-bold tabular-nums">
                    {formatCurrency(saleCalc.totalCost, activeCompany.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-slate-300">3. Preço de venda</span>
                  <span className="text-lg font-extrabold text-white tabular-nums">
                    {formatCurrency(saleCalc.price, activeCompany.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-semibold text-slate-200">4. Lucro estimado</span>
                  <span
                    className={`text-xl font-extrabold tabular-nums ${
                      saleCalc.estimatedProfit >= 0 ? 'text-[#00C9A7]' : 'text-rose-400'
                    }`}
                  >
                    {formatCurrency(saleCalc.estimatedProfit, activeCompany.currency)}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl bg-white/[0.06] p-3 text-center">
                <div>
                  <p className="text-[11px] text-slate-300">Margem de lucro</p>
                  <p className="mt-0.5 text-lg font-extrabold text-[#FFB547] tabular-nums">
                    {formatPct(saleCalc.marginPct)}
                  </p>
                </div>
                <div className="border-l border-white/10">
                  <p className="text-[11px] text-slate-300">Markup</p>
                  <p className="mt-0.5 text-lg font-extrabold text-[#00C9A7] tabular-nums">
                    {formatPct(saleCalc.markupPct)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={handleSaveSaleRecord}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#5249F5]"
                >
                  <BookmarkPlus className="h-4 w-4" />
                  <span>Guardar avaliação</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddJewelryToProducts}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <PackagePlus className="h-4 w-4" />
                  <span>Adicionar a Produtos</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Buy Used Gold Tab */
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-7 dark:border-slate-800 dark:bg-[#131E33]">
            <h2 className="text-base font-bold text-[#17213A] dark:text-white">
              Calculadora de compra de ouro usado
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Descrição do lote / peça
                </label>
                <input
                  type="text"
                  value={buyName}
                  onChange={(e) => setBuyName(e.target.value)}
                  placeholder="Ex.: Corrente partida 18K"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Peso em gramas (g) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={buyWeight}
                  onChange={(e) => setBuyWeight(e.target.value)}
                  placeholder="Ex.: 12.50"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Quilatagem
                </label>
                <select
                  value={buyKaratChoice}
                  onChange={(e) => setBuyKaratChoice(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                >
                  {KARAT_PRESETS.map((k) => (
                    <option key={k.value} value={String(k.value)}>
                      {k.label} — {formatPct((k.value / 24) * 100, 2)}
                    </option>
                  ))}
                  <option value="custom">Personalizada</option>
                </select>
              </div>

              {buyKaratChoice === 'custom' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Quilates personalizados (1 a 24)
                  </label>
                  <input
                    type="number"
                    min="0.1"
                    max="24"
                    step="0.1"
                    value={buyCustomKarats}
                    onChange={(e) => setBuyCustomKarats(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Desconto / margem de segurança (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="99"
                  step="0.5"
                  value={discountPct}
                  onChange={(e) => setDiscountPct(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Valor proposto ao cliente (opcional)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={proposedValue}
                  onChange={(e) => setProposedValue(e.target.value)}
                  placeholder="Automático = máx. recomendado"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-[#F4F7FF] p-3 text-xs text-slate-600 dark:bg-[#182640] dark:text-slate-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#635BFF]" />
              <span>
                Fórmula aplicada: Valor Estimado = Peso × (Quilates ÷ 24) × Preço 24K. O valor
                máximo recomendado aplica o desconto para cobrir refino, risco e margem de revenda.
              </span>
            </div>
          </div>

          <div className="space-y-4 xl:col-span-5">
            <div className="rounded-2xl bg-gradient-to-br from-[#101C38] to-[#231E4A] p-6 text-white shadow-lg">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#00C9A7]">
                  <ShoppingBag className="h-4 w-4" />
                  Simulação de compra ({buyCalc.karatLabel})
                </span>
                <span className="font-mono text-slate-300">
                  Pureza {formatPct(buyCalc.purity * 100, 2)}
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-slate-300">Valor estimado do metal</span>
                  <span className="font-bold text-[#FFB547] tabular-nums">
                    {formatCurrency(buyCalc.estimatedMetalValue, activeCompany.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-slate-300">
                    Desconto aplicado ({formatPct(buyCalc.discountPct)})
                  </span>
                  <span className="font-medium text-slate-200 tabular-nums">
                    −
                    {formatCurrency(
                      buyCalc.estimatedMetalValue - buyCalc.maxRecommendedPurchase,
                      activeCompany.currency
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="font-semibold text-slate-200">Máximo recomendado</span>
                  <span className="text-lg font-extrabold text-[#00C9A7] tabular-nums">
                    {formatCurrency(buyCalc.maxRecommendedPurchase, activeCompany.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-300">Valor proposto ao cliente</span>
                  <span
                    className={`text-xl font-extrabold tabular-nums ${
                      buyCalc.exceedsMax ? 'text-rose-400' : 'text-white'
                    }`}
                  >
                    {formatCurrency(buyCalc.proposed, activeCompany.currency)}
                  </span>
                </div>
              </div>

              {buyCalc.exceedsMax && (
                <div className="mt-3 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                  Atenção: o valor proposto ultrapassa o máximo recomendado para a margem de
                  segurança definida.
                </div>
              )}

              <p className="mt-3 text-xs text-slate-300 tabular-nums">
                Margem bruta sobre o metal:{' '}
                <strong className="text-white">
                  {formatCurrency(buyCalc.estimatedSpread, activeCompany.currency)}
                </strong>
              </p>

              <button
                type="button"
                onClick={handleSaveBuyRecord}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#5249F5]"
              >
                <BookmarkPlus className="h-4 w-4" />
                <span>Guardar simulação de compra</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Purity reference table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
        <h2 className="mb-3 text-base font-bold text-[#17213A] dark:text-white">
          Tabela de referência de pureza (Quilates ÷ 24)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-[#F8FAFE] text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#182640] dark:text-slate-300">
                <th className="px-4 py-3">Quilatagem</th>
                <th className="px-4 py-3">Fórmula</th>
                <th className="px-4 py-3 text-right">Pureza (%)</th>
                <th className="px-4 py-3 text-right">Valor por grama</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {KARAT_PRESETS.map((k) => {
                const purity = k.value / 24;
                return (
                  <tr key={k.value}>
                    <td className="px-4 py-2.5 font-bold text-[#17213A] dark:text-white">
                      {k.label}{' '}
                      <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">
                        · {k.note}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {k.value} / 24 = {purity.toFixed(4)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#635BFF] tabular-nums dark:text-[#A5A0FF]">
                      {formatPct(purity * 100, 2)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-[#17213A] dark:text-white">
                      {goldRef24k > 0 ? (
                        formatCurrency(goldRef24k * purity, activeCompany.currency)
                      ) : (
                        <span className="text-xs font-normal text-slate-400">
                          Configure o preço 24K
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Saved Jewelry History */}
      {jewelryRecords.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
          <h2 className="mb-3 text-base font-bold text-[#17213A] dark:text-white">
            Registos guardados nesta sessão ({jewelryRecords.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {jewelryRecords.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-slate-200/80 bg-[#F8FAFE] p-4 text-xs dark:border-slate-700/70 dark:bg-[#182640]"
              >
                <p className="font-bold text-[#17213A] dark:text-white">
                  {r.mode === 'sale' ? r.pieceName : r.itemName}
                </p>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                  {r.mode === 'sale' ? 'Avaliação / Venda' : 'Compra Ouro Usado'} ·{' '}
                  {r.karatLabel} · {r.weightGrams.toFixed(2).replace('.', ',')} g ·{' '}
                  {formatTimestampPt(r.createdAt)}
                </p>
                <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/70 pt-2 tabular-nums dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400">
                    {r.mode === 'sale' ? 'Lucro est.' : 'Máx. compra'}
                  </span>
                  <span className="font-bold text-[#008C75] dark:text-[#00C9A7]">
                    {r.mode === 'sale'
                      ? formatCurrency(r.estimatedProfit, activeCompany.currency)
                      : formatCurrency(r.maxRecommendedPurchase, activeCompany.currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
