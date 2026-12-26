import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Crown,
  Info,
  Landmark,
  Lock,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CommercialPaymentMethodId,
  FEATURE_REQUIREMENTS,
  PlanId,
  buildWhatsAppActivationMessage,
  buildWhatsAppUrl,
  getActivePaymentMethods,
  getPaymentMethodLabel,
  getPlanById,
  getRequiredPlanForFeature,
  isWhatsAppChannelReady,
} from '../config/commercial';
import { CurrencyCode, formatCurrency } from '../types';

export function PlanCheckoutModal() {
  const {
    activeCompany,
    checkoutPlanId,
    closePlanCheckout,
    commercialSettings,
    createActivationRequest,
    pushToast,
  } = useApp();

  const [companyName, setCompanyName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [contact, setContact] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<CommercialPaymentMethodId | null>(null);
  const [requestSaved, setRequestSaved] = useState(false);

  const activeMethods = useMemo(
    () => getActivePaymentMethods(commercialSettings),
    [commercialSettings]
  );

  useEffect(() => {
    if (checkoutPlanId) {
      setCompanyName(activeCompany.tradeName || activeCompany.name || '');
      setOwnerName(activeCompany.ownerName || '');
      setContact(activeCompany.phone || activeCompany.email || '');
      setRequestSaved(false);
    }
  }, [
    checkoutPlanId,
    activeCompany.tradeName,
    activeCompany.name,
    activeCompany.ownerName,
    activeCompany.phone,
    activeCompany.email,
  ]);

  useEffect(() => {
    if (!checkoutPlanId) return;
    if (activeMethods.length === 0) {
      setSelectedMethod(null);
    } else if (!selectedMethod || !activeMethods.includes(selectedMethod)) {
      setSelectedMethod(activeMethods[0]);
    }
  }, [checkoutPlanId, activeMethods, selectedMethod]);

  const plan = useMemo(
    () => (checkoutPlanId ? getPlanById(checkoutPlanId) : null),
    [checkoutPlanId]
  );

  const whatsappMessage = useMemo(() => {
    if (!plan) return '';
    return buildWhatsAppActivationMessage({
      settings: commercialSettings,
      plan,
      companyName,
      ownerName,
      paymentMethodId: selectedMethod,
    });
  }, [commercialSettings, plan, companyName, ownerName, selectedMethod]);

  const whatsappReady = isWhatsAppChannelReady(commercialSettings);

  const whatsappUrl = useMemo(
    () => (whatsappReady && whatsappMessage ? buildWhatsAppUrl(commercialSettings, whatsappMessage) : null),
    [commercialSettings, whatsappReady, whatsappMessage]
  );

  if (!plan) return null;

  const expressConfig = commercialSettings.paymentMethods.multicaixaExpress;
  const bankConfig = commercialSettings.paymentMethods.bankTransfer;
  const hasExpressDetails = Boolean(
    expressConfig.phoneNumber || expressConfig.accountHolder || expressConfig.instructions
  );
  const hasBankDetails = Boolean(
    bankConfig.bankName ||
      bankConfig.accountHolder ||
      bankConfig.iban ||
      bankConfig.accountNumber ||
      bankConfig.instructions
  );

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      pushToast('success', 'Mensagem copiada', 'Pronta para colar na conversa do WhatsApp.');
    } catch {
      pushToast('info', 'Copie manualmente', 'Seleccione o texto da mensagem para copiar.');
    }
  };

  const handleRegisterPending = () => {
    if (!requestSaved) {
      const methodLabel = getPaymentMethodLabel(commercialSettings, selectedMethod);
      createActivationRequest({
        planId: plan.id,
        companyName,
        ownerName,
        contact,
        notes: whatsappReady
          ? `Método seleccionado: ${methodLabel}. Cliente encaminhado para envio manual do comprovativo no WhatsApp.`
          : `Método seleccionado: ${methodLabel}. Pedido registado a aguardar disponibilidade do contacto oficial de WhatsApp.`,
      });
      setRequestSaved(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1221]/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="animate-modal-pop max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#131E33]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-[#101C38] to-[#1D2F5A] px-5 py-4 text-white dark:border-slate-800">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#00C9A7]">
              Pedido de contratação
            </p>
            <h2 id="checkout-modal-title" className="text-xl font-extrabold">
              Plano {plan.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-300 tabular-nums">
              {formatCurrency(plan.priceKz, CurrencyCode.AOA)} · validade de {plan.cycleDays} dias
            </p>
          </div>
          <button
            type="button"
            onClick={closePlanCheckout}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Fechar janela"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Dynamic Payment Methods & Instructions */}
          <div className="rounded-xl border border-slate-200/80 bg-[#F7F9FE] p-4 dark:border-slate-700 dark:bg-[#182640]">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#17213A] dark:text-white">
              Método e instruções de pagamento
            </h3>

            {activeMethods.length === 0 ? (
              <div className="mt-2.5 flex items-start gap-2.5 rounded-lg border border-dashed border-amber-300 bg-amber-50/90 p-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  Os métodos de pagamento encontram-se temporariamente indisponíveis. Pode registar
                  o pedido como pendente e aguardar as instruções oficiais da IP DIGITAL AO.
                </p>
              </div>
            ) : (
              <>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {activeMethods.map((methodId) => {
                    const isSelected = selectedMethod === methodId;
                    const label = getPaymentMethodLabel(commercialSettings, methodId);
                    const Icon = methodId === 'multicaixa_express' ? Smartphone : Landmark;
                    return (
                      <button
                        key={methodId}
                        type="button"
                        onClick={() => setSelectedMethod(methodId)}
                        className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition-all ${
                          isSelected
                            ? 'border-[#635BFF] bg-[#EEF0FF] text-[#17213A] shadow-sm dark:border-[#635BFF] dark:bg-[#252052] dark:text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-[#101C38] dark:text-slate-300'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isSelected ? 'text-[#635BFF] dark:text-[#A5A0FF]' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected method instructions ONLY */}
                {selectedMethod === 'multicaixa_express' && (
                  <div className="mt-3 rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs dark:border-slate-700 dark:bg-[#101C38]">
                    {hasExpressDetails ? (
                      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {expressConfig.phoneNumber && (
                          <div>
                            <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                              Número Multicaixa Express
                            </dt>
                            <dd className="font-mono font-bold text-[#17213A] dark:text-white">
                              {expressConfig.phoneNumber}
                            </dd>
                          </div>
                        )}
                        {expressConfig.accountHolder && (
                          <div>
                            <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                              Titular
                            </dt>
                            <dd className="font-semibold text-[#17213A] dark:text-white">
                              {expressConfig.accountHolder}
                            </dd>
                          </div>
                        )}
                        {expressConfig.instructions && (
                          <div className="sm:col-span-2">
                            <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                              Instruções
                            </dt>
                            <dd className="mt-0.5 leading-relaxed text-slate-700 dark:text-slate-200">
                              {expressConfig.instructions}
                            </dd>
                          </div>
                        )}
                      </dl>
                    ) : (
                      <p className="text-slate-500 dark:text-slate-400">
                        Os dados de pagamento deste método ainda não foram preenchidos pela
                        administração.
                      </p>
                    )}
                  </div>
                )}

                {selectedMethod === 'bank_transfer' && (
                  <div className="mt-3 rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs dark:border-slate-700 dark:bg-[#101C38]">
                    {hasBankDetails ? (
                      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {bankConfig.bankName && (
                          <div>
                            <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                              Banco
                            </dt>
                            <dd className="font-semibold text-[#17213A] dark:text-white">
                              {bankConfig.bankName}
                            </dd>
                          </div>
                        )}
                        {bankConfig.accountHolder && (
                          <div>
                            <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                              Titular
                            </dt>
                            <dd className="font-semibold text-[#17213A] dark:text-white">
                              {bankConfig.accountHolder}
                            </dd>
                          </div>
                        )}
                        {bankConfig.iban && (
                          <div className="sm:col-span-2">
                            <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                              IBAN
                            </dt>
                            <dd className="font-mono font-bold text-[#17213A] dark:text-white">
                              {bankConfig.iban}
                            </dd>
                          </div>
                        )}
                        {bankConfig.accountNumber && (
                          <div>
                            <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                              Número de conta
                            </dt>
                            <dd className="font-mono font-semibold text-[#17213A] dark:text-white">
                              {bankConfig.accountNumber}
                            </dd>
                          </div>
                        )}
                        {bankConfig.instructions && (
                          <div className="sm:col-span-2">
                            <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                              Instruções
                            </dt>
                            <dd className="mt-0.5 leading-relaxed text-slate-700 dark:text-slate-200">
                              {bankConfig.instructions}
                            </dd>
                          </div>
                        )}
                      </dl>
                    ) : (
                      <p className="text-slate-500 dark:text-slate-400">
                        Os dados bancários ainda não foram preenchidos pela administração.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}

            <p className="mt-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              A activação não é automática. Efectue o pagamento e{' '}
              <strong>anexe manualmente o comprovativo</strong> na conversa do WhatsApp para
              validação pela administração.
            </p>
          </div>

          {/* Client details for auto-filled message */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Nome da empresa
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ex.: Minha Empresa Lda."
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Nome do responsável
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Ex.: João Silva"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Contacto (telefone ou e-mail opcional)
              </label>
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Telefone ou e-mail de contacto"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              />
            </div>
          </div>

          {/* Preview of generated WhatsApp message */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Mensagem para envio no WhatsApp
              </span>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#635BFF] hover:underline"
              >
                <Copy className="h-3 w-3" />
                <span>Copiar mensagem</span>
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 font-sans text-xs leading-relaxed text-[#17213A] dark:border-slate-700 dark:bg-[#0D1730] dark:text-slate-200">
              {whatsappMessage}
            </pre>
          </div>

          {/* Clear client notice if WhatsApp channel is inactive or invalid */}
          {!whatsappReady && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                <strong>O envio do comprovativo aguarda a disponibilização do contacto oficial da
                IP DIGITAL AO.</strong> Pode copiar a mensagem acima ou registar o seu pedido como
                pendente.
              </p>
            </div>
          )}

          {requestSaved && (
            <div className="flex items-center gap-2 rounded-xl border border-[#C9F3E6] bg-[#EAFBF5] p-3 text-xs font-semibold text-[#007763] dark:border-[#1B4A41] dark:bg-[#102926] dark:text-[#00C9A7]">
              <Check className="h-4 w-4 shrink-0" />
              <span>
                Pedido registado como <strong>Pendente de confirmação</strong> na área de gestão
                de acessos (nenhum pagamento foi confirmado automaticamente).
              </span>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end dark:border-slate-800">
            <button
              type="button"
              onClick={closePlanCheckout}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Fechar
            </button>

            {whatsappReady && whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleRegisterPending}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#00A88C] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#008C75]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Enviar comprovativo pelo WhatsApp</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={handleRegisterPending}
                disabled={requestSaved}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#5249F5] disabled:opacity-60"
              >
                <MessageCircle className="h-4 w-4" />
                <span>
                  {requestSaved ? 'Pedido pendente registado' : 'Registar pedido pendente'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function UpgradeModal() {
  const {
    activeCompany,
    upgradePromptFeature,
    closeUpgradePrompt,
    setActiveSection,
    openPlanCheckout,
  } = useApp();

  if (!upgradePromptFeature) return null;

  const featureMeta = FEATURE_REQUIREMENTS[upgradePromptFeature];
  const requiredPlan = getRequiredPlanForFeature(upgradePromptFeature);
  const currentPlan = getPlanById(activeCompany.planId);
  const showEnterpriseDiff =
    currentPlan.id === PlanId.BUSINESS && requiredPlan.id === PlanId.ENTERPRISE;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1221]/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
    >
      <div className="animate-modal-pop w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#131E33]">
        <div className="bg-gradient-to-br from-[#101C38] to-[#231B52] p-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#635BFF]/30 text-[#00C9A7]">
              <Lock className="h-5 w-5" />
            </div>
            <button
              type="button"
              onClick={closeUpgradePrompt}
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <h2 id="upgrade-modal-title" className="mt-3 text-lg font-extrabold">
            Recurso exclusivo do plano {requiredPlan.name}
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            {featureMeta.label} não está incluído no seu plano actual ({currentPlan.name}).
          </p>
        </div>

        <div className="space-y-4 p-5 text-xs">
          <div className="rounded-xl bg-[#F7F9FE] p-3.5 dark:bg-[#182640]">
            <p className="font-bold text-[#17213A] dark:text-white">
              Vantagem de actualizar para {requiredPlan.name}
            </p>
            <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
              {featureMeta.benefit}
            </p>
            {showEnterpriseDiff && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-[#FFF3E0] px-2 py-1 font-bold text-[#B45309] dark:bg-[#3F2D17] dark:text-[#FFB547]">
                <Crown className="h-3.5 w-3.5" />
                <span>Diferença de apenas +3.000 Kz acima do BUSINESS</span>
              </p>
            )}
          </div>

          <div className="flex items-start gap-2 text-[11.5px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00C9A7]" />
            <p>
              Os seus dados nunca são eliminados nem perdidos por causa do plano actual. A
              alteração de subscrição é confirmada manualmente pela administração.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeUpgradePrompt}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={() => {
                closeUpgradePrompt();
                setActiveSection('plans');
              }}
              className="rounded-xl border border-[#635BFF] px-4 py-2 font-semibold text-[#635BFF] hover:bg-[#635BFF]/10 dark:text-[#A5A0FF]"
            >
              Consultar planos
            </button>
            <button
              type="button"
              onClick={() => {
                const target = requiredPlan.id;
                closeUpgradePrompt();
                openPlanCheckout(target);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#635BFF] px-4 py-2 font-bold text-white hover:bg-[#5249F5]"
            >
              <span>Solicitar {requiredPlan.name}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
