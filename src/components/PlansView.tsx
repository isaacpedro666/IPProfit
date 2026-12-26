import React from 'react';
import {
  Check,
  Crown,
  Info,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  COMMERCIAL_PLANS,
  PlanId,
  getActivePaymentMethods,
  isWhatsAppChannelReady,
} from '../config/commercial';
import { CurrencyCode, formatCurrency } from '../types';

export function PlansView() {
  const { activeCompany, commercialSettings, openPlanCheckout, setActiveSection } = useApp();
  const whatsappReady = isWhatsAppChannelReady(commercialSettings);
  const activePaymentMethodsCount = getActivePaymentMethods(commercialSettings).length;

  return (
    <div className="animate-view-enter space-y-6">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0A1328] via-[#101C38] to-[#1D2B59] p-6 text-white shadow-lg">
        <div
          className="pointer-events-none absolute -right-12 -top-16 h-60 w-60 rounded-full bg-[#635BFF]/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-20 left-1/4 h-52 w-52 rounded-full bg-[#00C9A7]/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#00C9A7]">
              <Crown className="h-3.5 w-3.5" />
              <span>Planos comerciais · Validade de 30 dias</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Escolha o plano ideal para o seu negócio
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Subscrição mensal clara em Kwanzas, sem cobranças automáticas ocultas. A activação é
              confirmada manualmente pela equipa da IP DIGITAL AO após envio do comprovativo pelo
              WhatsApp.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/8 px-4 py-3 text-xs backdrop-blur-sm">
            <p className="text-slate-300">Empresa actual</p>
            <p className="mt-0.5 font-bold text-white">
              {activeCompany.tradeName || activeCompany.name}
            </p>
            <p className="mt-1 text-[11px] text-[#00C9A7]">
              Estado: <strong>{activeCompany.accountStatus}</strong> · Plano:{' '}
              <strong>{activeCompany.planId.toUpperCase()}</strong>
            </p>
          </div>
        </div>
      </section>

      {/* Subtle diff highlight banner */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#FFE5C2] bg-[#FFF8EE] px-4 py-3 text-xs text-[#92400E] sm:flex-row sm:items-center dark:border-[#4B361D] dark:bg-[#291E12] dark:text-[#FFB547]">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 shrink-0" />
          <p>
            <strong>Destaque comercial:</strong> a diferença entre <strong>BUSINESS</strong> (12.000
            Kz) e <strong>ENTERPRISE</strong> (15.000 Kz) é de apenas <strong>3.000 Kz</strong> —
            incluindo Modo Ourivesaria completo, exportação PDF e suporte prioritário.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openPlanCheckout(PlanId.ENTERPRISE)}
          className="shrink-0 self-start rounded-lg bg-[#101C38] px-3 py-1.5 font-bold text-white hover:bg-[#1D2F5A] sm:self-auto dark:bg-[#FFB547] dark:text-[#101C38]"
        >
          Ver ENTERPRISE
        </button>
      </div>

      {/* Three Commercial Plan Cards */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {COMMERCIAL_PLANS.map((plan) => {
          const isCurrent = activeCompany.planId === plan.id;
          const isBusiness = plan.id === PlanId.BUSINESS;
          const isEnterprise = plan.id === PlanId.ENTERPRISE;

          const cardClass = isEnterprise
            ? 'border-[#FFB547] bg-gradient-to-b from-[#FFF9EE] via-white to-white shadow-lg ring-1 ring-[#FFB547]/40 dark:from-[#291E12] dark:via-[#131E33] dark:to-[#131E33]'
            : isBusiness
              ? 'border-[#635BFF] bg-gradient-to-b from-[#F4F3FF] via-white to-white shadow-md dark:from-[#1F1A45] dark:via-[#131E33] dark:to-[#131E33]'
              : 'border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-[#131E33]';

          const ctaClass = isEnterprise
            ? 'bg-gradient-to-r from-[#101C38] to-[#23376B] text-white hover:from-[#17264B] hover:to-[#2C4480] dark:from-[#FFB547] dark:to-[#F59E0B] dark:text-[#101C38]'
            : isBusiness
              ? 'bg-[#635BFF] text-white hover:bg-[#5249F5]'
              : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600';

          return (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-2xl border p-6 transition-transform duration-150 hover:-translate-y-0.5 ${cardClass}`}
            >
              <div>
                {/* Top badge row */}
                <div className="mb-3 flex min-h-[24px] flex-wrap items-center justify-between gap-2">
                  {plan.badge ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[11px] font-bold ${
                        isEnterprise
                          ? 'bg-[#FFE4C2] text-[#B45309] dark:bg-[#3F2D17] dark:text-[#FFB547]'
                          : 'bg-[#EEF0FF] text-[#635BFF] dark:bg-[#252052] dark:text-[#A5A0FF]'
                      }`}
                    >
                      {isEnterprise && <Crown className="h-3 w-3" />}
                      {plan.badge}
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Essencial
                    </span>
                  )}
                  {isCurrent && (
                    <span className="rounded-md bg-[#EAFBF5] px-2 py-0.5 text-[10.5px] font-bold text-[#008C75] dark:bg-[#123832] dark:text-[#00C9A7]">
                      Plano atribuído
                    </span>
                  )}
                </div>

                <h2 className="text-2xl font-extrabold tracking-tight text-[#17213A] dark:text-white">
                  {plan.name}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                  {plan.tagline}
                </p>

                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold tracking-tight text-[#17213A] tabular-nums dark:text-white">
                    {formatCurrency(plan.priceKz, CurrencyCode.AOA)}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    / {plan.cycleDays} dias
                  </span>
                </div>

                {plan.differenceNote && (
                  <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-[#FFF3E0] px-2 py-0.5 text-[11px] font-bold text-[#B45309] dark:bg-[#3F2D17] dark:text-[#FFB547]">
                    {plan.differenceNote}
                  </p>
                )}

                <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {plan.audience}
                </p>

                {/* Included features */}
                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {plan.includesFromPrevious ?? 'Funcionalidades incluídas:'}
                  </p>
                  <ul className="space-y-2 text-xs text-[#17213A] dark:text-slate-200">
                    {plan.includedFeatures.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00A88C] dark:text-[#00C9A7]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Excluded features clearly identified */}
                {plan.excludedFeatures.length > 0 && (
                  <div className="mt-4 border-t border-dashed border-slate-200 pt-3.5 dark:border-slate-700/80">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      Não incluído:
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-400 dark:text-slate-500">
                      {plan.excludedFeatures.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => openPlanCheckout(plan.id)}
                className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold shadow-sm transition-colors ${ctaClass}`}
              >
                <MessageCircle className="h-4 w-4" />
                <span>{isCurrent ? `Renovar ${plan.name}` : `Contratar ${plan.name}`}</span>
              </button>
            </div>
          );
        })}
      </section>

      {/* Transparent activation & WhatsApp notice */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#00C9A7]" />
          <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <p className="font-bold text-[#17213A] dark:text-white">
              Activação manual e dados preservados
            </p>
            <p className="mt-1">
              O pedido de contratação não altera o seu plano nem confirma pagamento
              automaticamente. Após receber e validar o comprovativo enviado manualmente no
              WhatsApp, a administração activa o plano por 30 dias.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#635BFF]" />
          <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <p className="font-bold text-[#17213A] dark:text-white">Canais de contratação</p>
            <p className="mt-1">
              {whatsappReady
                ? 'O canal oficial de WhatsApp da IP DIGITAL AO está activo para envio do comprovativo.'
                : 'O envio do comprovativo aguarda a disponibilização do contacto oficial da IP DIGITAL AO.'}{' '}
              {activePaymentMethodsCount === 0
                ? 'Os métodos de pagamento encontram-se temporariamente indisponíveis.'
                : `${activePaymentMethodsCount} método(s) de pagamento disponível(eis).`}
            </p>
            <button
              type="button"
              onClick={() => setActiveSection('settings')}
              className="mt-2 font-semibold text-[#635BFF] hover:underline"
            >
              Consultar a minha subscrição em Configurações →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
