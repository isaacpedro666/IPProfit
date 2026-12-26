import React, { useMemo, useState } from 'react';
import { CurrencyCode, formatCompactCurrency, formatCurrency } from '../types';

export interface SparklineProps {
  data: number[];
  color: string;
  gradientId: string;
  height?: number;
}

export function Sparkline({ data, color, gradientId, height = 42 }: SparklineProps) {
  const width = 128;
  const padY = 5;

  const { linePath, areaPath } = useMemo(() => {
    const safeData = data.length >= 2 ? data : [0, 0, 0, 0, 0];
    const max = Math.max(...safeData, 1);
    const min = Math.min(...safeData, 0);
    const range = max - min || 1;
    const stepX = width / (safeData.length - 1);

    const pts = safeData.map((val, i) => ({
      x: i * stepX,
      y: height - padY - ((val - min) / range) * (height - padY * 2),
    }));

    const buildSmooth = (points: { x: number; y: number }[]) => {
      if (points.length === 0) return '';
      let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const cx = ((prev.x + curr.x) / 2).toFixed(1);
        d += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
      }
      return d;
    };

    const lp = buildSmooth(pts);
    const ap = `${lp} L ${width} ${height} L 0 ${height} Z`;
    return { linePath: lp, areaPath: ap };
  }, [data, height]);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-10 w-24 shrink-0 overflow-visible sm:w-28"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export interface EvolutionDatum {
  label: string;
  revenue: number;
  costs: number;
  profit: number;
}

interface FinancialEvolutionChartProps {
  data: EvolutionDatum[];
  currency: CurrencyCode;
  compact?: boolean;
  onEmptyAction?: () => void;
  emptyMessage?: string;
}

export function FinancialEvolutionChart({
  data,
  currency,
  compact = false,
  onEmptyAction,
  emptyMessage = 'Sem registos financeiros para este período.',
}: FinancialEvolutionChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 680;
  const height = compact ? 200 : 244;
  const padLeft = 56;
  const padRight = 22;
  const padTop = 18;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const hasAnyValues = useMemo(
    () => data.some((d) => d.revenue !== 0 || d.costs !== 0 || d.profit !== 0),
    [data]
  );

  const { maxVal, minVal, ticks, revPts, costPts, profPts, buildPath, buildArea } = useMemo(() => {
    const allVals = data.flatMap((d) => [d.revenue, d.costs, d.profit, 0]);
    const rawMax = Math.max(...allVals, 100);
    const rawMin = Math.min(...allVals, 0);
    const padRange = (rawMax - rawMin) * 0.14 || 10;
    const computedMax = rawMax + padRange;
    const computedMin = rawMin < 0 ? rawMin - padRange * 0.4 : 0;
    const span = computedMax - computedMin || 1;

    const tickCount = 4;
    const tks = Array.from({ length: tickCount + 1 }, (_, i) => {
      const val = computedMin + (span * i) / tickCount;
      const y = padTop + chartH - ((val - computedMin) / span) * chartH;
      return { val, y };
    });

    const stepX = data.length > 1 ? chartW / (data.length - 1) : 0;
    const toPts = (selector: (d: EvolutionDatum) => number) =>
      data.map((d, i) => ({
        x: data.length === 1 ? padLeft + chartW / 2 : padLeft + i * stepX,
        y: padTop + chartH - ((selector(d) - computedMin) / span) * chartH,
        value: selector(d),
      }));

    const smooth = (pts: { x: number; y: number }[]) => {
      if (pts.length === 0) return '';
      if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
      let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const cx = ((prev.x + curr.x) / 2).toFixed(1);
        d += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
      }
      return d;
    };

    const zeroY = padTop + chartH - ((0 - computedMin) / span) * chartH;
    const area = (pts: { x: number; y: number }[]) => {
      if (pts.length < 2) return '';
      return `${smooth(pts)} L ${pts[pts.length - 1].x.toFixed(1)} ${zeroY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${zeroY.toFixed(1)} Z`;
    };

    return {
      maxVal: computedMax,
      minVal: computedMin,
      ticks: tks,
      revPts: toPts((d) => d.revenue),
      costPts: toPts((d) => d.costs),
      profPts: toPts((d) => d.profit),
      buildPath: smooth,
      buildArea: area,
    };
  }, [chartH, chartW, data]);

  // Keep lint happy on unused computed bounds
  void maxVal;
  void minVal;

  const activeDatum = hoverIdx !== null ? data[hoverIdx] : null;
  const activeX = hoverIdx !== null && revPts[hoverIdx] ? revPts[hoverIdx].x : null;

  return (
    <div className="relative w-full">
      <div className="mb-3 flex flex-wrap items-center justify-end gap-4 text-xs font-medium text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
          Receita
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#00C9A7]" />
          Custos
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FFB547]" />
          Lucro
        </span>
      </div>

      <div className="relative w-full overflow-x-auto">
        <div className="min-w-[440px]">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full select-none"
            onMouseLeave={() => setHoverIdx(null)}
            role="img"
            aria-label="Gráfico de evolução financeira de receita, custos e lucro"
          >
            <defs>
              <linearGradient id="evo-rev-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563EB" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="evo-cost-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00C9A7" stopOpacity="0.15" />
                <stop offset="100%" stopColor="#00C9A7" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="evo-prof-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFB547" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#FFB547" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {ticks.map((t, idx) => (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={t.y}
                  x2={width - padRight}
                  y2={t.y}
                  className="stroke-slate-200/80 dark:stroke-slate-700/60"
                  strokeWidth="1"
                  strokeDasharray={idx === 0 ? undefined : '0'}
                />
                <text
                  x={padLeft - 10}
                  y={t.y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px] font-medium tabular-nums dark:fill-slate-400"
                >
                  {formatCompactCurrency(t.val, currency)}
                </text>
              </g>
            ))}

            {/* Hover crosshair */}
            {activeX !== null && (
              <line
                x1={activeX}
                y1={padTop}
                x2={activeX}
                y2={padTop + chartH}
                className="stroke-[#635BFF]/40"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            )}

            {/* Area fills */}
            <path d={buildArea(revPts)} fill="url(#evo-rev-fill)" />
            <path d={buildArea(costPts)} fill="url(#evo-cost-fill)" />
            <path d={buildArea(profPts)} fill="url(#evo-prof-fill)" />

            {/* Smooth lines */}
            <path
              d={buildPath(revPts)}
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d={buildPath(costPts)}
              fill="none"
              stroke="#00C9A7"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d={buildPath(profPts)}
              fill="none"
              stroke="#FFB547"
              strokeWidth="2.6"
              strokeLinecap="round"
            />

            {/* Data points */}
            {hasAnyValues &&
              revPts.map((pt, i) => (
                <circle
                  key={`rev-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={hoverIdx === i ? 5.5 : 3.8}
                  fill="#ffffff"
                  stroke="#2563EB"
                  strokeWidth="2.4"
                />
              ))}
            {hasAnyValues &&
              costPts.map((pt, i) => (
                <circle
                  key={`cost-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={hoverIdx === i ? 5.5 : 3.8}
                  fill="#ffffff"
                  stroke="#00C9A7"
                  strokeWidth="2.4"
                />
              ))}
            {hasAnyValues &&
              profPts.map((pt, i) => (
                <circle
                  key={`prof-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={hoverIdx === i ? 5.5 : 3.8}
                  fill="#ffffff"
                  stroke="#FFB547"
                  strokeWidth="2.4"
                />
              ))}

            {/* X-axis labels */}
            {data.map((d, i) => {
              const x = revPts[i]?.x ?? padLeft;
              return (
                <text
                  key={`lbl-${i}`}
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[11px] font-medium ${
                    hoverIdx === i
                      ? 'fill-[#635BFF] font-semibold'
                      : 'fill-slate-500 dark:fill-slate-400'
                  }`}
                >
                  {d.label}
                </text>
              );
            })}

            {/* Interactive hover hit regions */}
            {data.map((_, i) => {
              const segW = data.length > 1 ? chartW / (data.length - 1) : chartW;
              const cx = revPts[i]?.x ?? padLeft;
              return (
                <rect
                  key={`hit-${i}`}
                  x={Math.max(padLeft, cx - segW / 2)}
                  y={padTop}
                  width={Math.min(segW, width - padRight - Math.max(padLeft, cx - segW / 2))}
                  height={chartH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(i)}
                />
              );
            })}
          </svg>
        </div>

        {/* Tooltip */}
        {activeDatum && hasAnyValues && hoverIdx !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 w-52 rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-lg backdrop-blur-sm dark:border-slate-700 dark:bg-[#131E33]/95"
            style={{
              left: hoverIdx >= data.length - 2 ? undefined : `${Math.min(68, (hoverIdx / Math.max(data.length - 1, 1)) * 75 + 8)}%`,
              right: hoverIdx >= data.length - 2 ? '16px' : undefined,
            }}
          >
            <p className="mb-1.5 text-xs font-bold text-[#17213A] dark:text-white">
              {activeDatum.label}
            </p>
            <div className="space-y-1 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Receita</span>
                <span className="font-semibold text-[#2563EB]">
                  {formatCurrency(activeDatum.revenue, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Custos</span>
                <span className="font-semibold text-[#00A88C] dark:text-[#00C9A7]">
                  {formatCurrency(activeDatum.costs, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-1 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Lucro</span>
                <span className="font-bold text-[#D97706] dark:text-[#FFB547]">
                  {formatCurrency(activeDatum.profit, currency)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Honest Empty State overlay */}
        {!hasAnyValues && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-white/75 px-4 text-center backdrop-blur-[1px] dark:bg-[#131E33]/80">
            <p className="text-sm font-semibold text-[#17213A] dark:text-white">{emptyMessage}</p>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Registe produtos com vendas e despesas para acompanhar a evolução real do seu negócio.
            </p>
            {onEmptyAction && (
              <button
                type="button"
                onClick={onEmptyAction}
                className="mt-3 rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5249F5]"
              >
                Carregar dados de exemplo
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface BarDatum {
  label: string;
  value: number;
  secondaryValue?: number;
}

export function SimpleBarChart({
  data,
  currency,
  primaryColor = '#635BFF',
  secondaryColor = '#00C9A7',
  primaryLabel = 'Directas',
  secondaryLabel = 'Operacionais',
}: {
  data: BarDatum[];
  currency: CurrencyCode;
  primaryColor?: string;
  secondaryColor?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    ...data.map((d) => d.value + (d.secondaryValue ?? 0)),
    1
  );
  const hasData = data.some((d) => d.value > 0 || (d.secondaryValue ?? 0) > 0);

  if (!hasData) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
        Sem despesas registadas para apresentar no gráfico.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-end gap-4 text-xs font-medium text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: primaryColor }} />
          {primaryLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: secondaryColor }} />
          {secondaryLabel}
        </span>
      </div>
      <div className="flex h-48 items-end gap-3 px-1">
        {data.map((d, i) => {
          const total = d.value + (d.secondaryValue ?? 0);
          const totalPct = Math.max(total > 0 ? 4 : 0, (total / maxVal) * 100);
          const pShare = total > 0 ? (d.value / total) * 100 : 0;
          const sShare = total > 0 ? ((d.secondaryValue ?? 0) / total) * 100 : 0;
          return (
            <div
              key={d.label}
              className="group relative flex h-full flex-1 flex-col items-center justify-end"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              {hoverIdx === i && total > 0 && (
                <div className="pointer-events-none absolute -top-2 z-20 -translate-y-full whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] shadow-md dark:border-slate-700 dark:bg-[#131E33]">
                  <p className="font-bold text-[#17213A] dark:text-white tabular-nums">
                    {formatCurrency(total, currency)}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                    {primaryLabel}: {formatCurrency(d.value, currency)}
                  </p>
                  {d.secondaryValue !== undefined && (
                    <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {secondaryLabel}: {formatCurrency(d.secondaryValue, currency)}
                    </p>
                  )}
                </div>
              )}
              <div
                className="flex w-full max-w-[44px] flex-col-reverse overflow-hidden rounded-t-lg transition-transform duration-150 group-hover:scale-[1.03]"
                style={{ height: `${totalPct}%` }}
              >
                <div style={{ height: `${pShare}%`, backgroundColor: primaryColor }} />
                <div style={{ height: `${sShare}%`, backgroundColor: secondaryColor }} />
              </div>
              <span className="mt-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
