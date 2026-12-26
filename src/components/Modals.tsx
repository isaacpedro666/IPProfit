import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calculator,
  CheckCircle2,
  Gem,
  Info,
  Package,
  Receipt,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NavSection } from '../types';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed bottom-20 right-4 z-50 flex flex-col gap-2.5 lg:bottom-5 lg:right-5"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const tone =
          toast.type === 'success'
            ? 'border-[#00C9A7]/35 bg-white text-[#17213A] dark:bg-[#162238] dark:text-[#F1F5F9]'
            : toast.type === 'error'
              ? 'border-rose-400/40 bg-white text-[#17213A] dark:bg-[#162238] dark:text-[#F1F5F9]'
              : 'border-[#635BFF]/30 bg-white text-[#17213A] dark:bg-[#162238] dark:text-[#F1F5F9]';

        return (
          <div
            key={toast.id}
            className={`animate-modal-pop flex w-[320px] max-w-[calc(100vw-2rem)] items-start gap-3 rounded-xl border p-3.5 shadow-lg shadow-[#101C38]/10 ${tone}`}
          >
            <div className="mt-0.5 shrink-0">
              {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 text-[#00C9A7]" />}
              {toast.type === 'error' && <AlertTriangle className="h-5 w-5 text-rose-500" />}
              {toast.type === 'info' && <Info className="h-5 w-5 text-[#635BFF]" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.message && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Fechar aviso"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0B1221]/60 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        className="animate-modal-pop w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl dark:border-slate-700/70 dark:bg-[#131E33]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              danger
                ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
                : 'bg-[#635BFF]/10 text-[#635BFF]'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              id="confirm-modal-title"
              className="text-base font-bold text-[#17213A] dark:text-white"
            >
              {title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {description}
            </p>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition-colors ${
              danger
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[#635BFF] hover:bg-[#5249F5]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

const TUTORIAL_STEPS: {
  title: string;
  description: string;
  actionLabel: string;
  target: NavSection;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  {
    title: '1. Cadastre os seus produtos ou serviços',
    description:
      'Defina o custo unitário e o preço de venda de cada artigo. O IP PROFIT calcula automaticamente o lucro unitário, a margem real e o markup.',
    actionLabel: 'Ir para Produtos e Serviços',
    target: 'products',
    icon: Package,
    accent: 'bg-[#EFF4FF] text-[#2563EB] dark:bg-[#1E2E4F] dark:text-[#60A5FA]',
  },
  {
    title: '2. Registe e acompanhe as suas vendas',
    description:
      'Adicione um ou vários produtos por venda, aplique descontos e registe o estado do pagamento (pago, parcial ou pendente) para alimentar receita, caixa e valores por receber.',
    actionLabel: 'Ir para Vendas',
    target: 'sales',
    icon: ShoppingBag,
    accent: 'bg-[#EAFBF5] text-[#00A88C] dark:bg-[#10302C] dark:text-[#00C9A7]',
  },
  {
    title: '3. Controle despesas directas e operacionais',
    description:
      'Separe despesas ligadas directamente à venda (ex.: embalagem, transporte) das despesas fixas operacionais (ex.: energia, renda).',
    actionLabel: 'Ir para Despesas',
    target: 'expenses',
    icon: Receipt,
    accent: 'bg-[#F0FBF9] text-[#008C75] dark:bg-[#10302C] dark:text-[#00C9A7]',
  },
  {
    title: '4. Simule preços na Calculadora',
    description:
      'Some aquisição, transporte, embalagem e mão de obra para definir preços sustentáveis, distinguindo correctamente Margem e Markup.',
    actionLabel: 'Abrir Calculadora',
    target: 'calculator',
    icon: Calculator,
    accent: 'bg-[#F3EEFF] text-[#635BFF] dark:bg-[#241E42] dark:text-[#A5A0FF]',
  },
  {
    title: '5. Analise alertas no IP PROFIT INTELLIGENCE',
    description:
      'Configure a sua margem mínima e metas financeiras para receber alertas de rentabilidade e recomendações baseadas exclusivamente nos seus registos.',
    actionLabel: 'Abrir Inteligência',
    target: 'intelligence',
    icon: Sparkles,
    accent: 'bg-[#EEF0FF] text-[#635BFF] dark:bg-[#252052] dark:text-[#A5A0FF]',
  },
  {
    title: '6. Avalie ouro 24K no Modo Ourivesaria',
    description:
      'Introduza manualmente a sua cotação de referência 24K para avaliar peças e calcular a compra de ouro usado com pureza automática.',
    actionLabel: 'Abrir Modo Ourivesaria',
    target: 'jewelry',
    icon: Gem,
    accent: 'bg-[#FFF5E8] text-[#D97706] dark:bg-[#332415] dark:text-[#FFB547]',
  },
  {
    title: '7. Exporte relatórios profissionais',
    description:
      'Consulte a evolução financeira, compare lucro bruto e lucro líquido estimado, e exporte para CSV (Excel) ou PDF para impressão.',
    actionLabel: 'Ver Relatórios',
    target: 'reports',
    icon: BarChart3,
    accent: 'bg-[#EFF4FF] text-[#635BFF] dark:bg-[#1C2342] dark:text-[#9690FF]',
  },
];

export function TutorialModal() {
  const { tutorialOpen, setTutorialOpen, setActiveSection } = useApp();
  const [stepIdx, setStepIdx] = useState(0);

  if (!tutorialOpen) return null;

  const step = TUTORIAL_STEPS[stepIdx];
  const Icon = step.icon;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0B1221]/65 p-4 backdrop-blur-[2px]"
      onClick={() => setTutorialOpen(false)}
    >
      <div
        className="animate-modal-pop w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-slate-700/70 dark:bg-[#131E33]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
      >
        <div className="flex items-center justify-between bg-[#101C38] px-6 py-4 text-white">
          <div>
            <h3 id="tutorial-title" className="text-base font-bold">
              Guia rápido do IP PROFIT
            </h3>
            <p className="text-xs text-slate-300">
              Passo {stepIdx + 1} de {TUTORIAL_STEPS.length}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTutorialOpen(false)}
            className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Fechar tutorial"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-5 flex gap-1.5">
            {TUTORIAL_STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStepIdx(idx)}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  idx === stepIdx
                    ? 'bg-[#635BFF]'
                    : idx < stepIdx
                      ? 'bg-[#00C9A7]'
                      : 'bg-slate-200 dark:bg-slate-700'
                }`}
                aria-label={`Ir para passo ${idx + 1}`}
              />
            ))}
          </div>

          <div className="flex items-start gap-4">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${step.accent}`}>
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-[#17213A] dark:text-white">{step.title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {step.description}
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveSection(step.target);
                  setTutorialOpen(false);
                }}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#635BFF] transition-colors hover:text-[#4D45E5]"
              >
                {step.actionLabel}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              disabled={stepIdx === 0}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Anterior
            </button>
            <div className="flex items-center gap-2">
              {stepIdx < TUTORIAL_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => i + 1)}
                  className="rounded-xl bg-[#635BFF] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#5249F5]"
                >
                  Próximo
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setTutorialOpen(false)}
                  className="rounded-xl bg-[#00C9A7] px-5 py-2 text-sm font-semibold text-[#0B1429] transition-colors hover:bg-[#00B495]"
                >
                  Concluir
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
