import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Landmark,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AccountStatus,
  COMMERCIAL_PLANS,
  CommercialSettings,
  DEFAULT_WHATSAPP_TEMPLATE,
  PRIMARY_ADMIN_EMAIL,
  PlanId,
  computeRemainingDays,
  getActivePaymentMethods,
  getPlanById,
  isWhatsAppChannelReady,
  validateWhatsAppNumber,
} from '../config/commercial';
import { CurrencyCode, formatCurrency, formatDateDDMMYYYY, formatTimestampPt } from '../types';

function getStatusBadgeClass(status: AccountStatus): string {
  switch (status) {
    case AccountStatus.ACTIVE:
      return 'bg-[#EAFBF5] text-[#008C75] dark:bg-[#123832] dark:text-[#00C9A7]';
    case AccountStatus.DEMO:
      return 'bg-[#EEF0FF] text-[#635BFF] dark:bg-[#252052] dark:text-[#A5A0FF]';
    case AccountStatus.PENDING:
      return 'bg-[#FFF3E0] text-[#B45309] dark:bg-[#3F2D17] dark:text-[#FFB547]';
    case AccountStatus.EXPIRED:
      return 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200';
    case AccountStatus.SUSPENDED:
      return 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300';
    case AccountStatus.REJECTED:
      return 'bg-rose-100 text-rose-800 dark:bg-rose-500/25 dark:text-rose-300';
  }
}

export function AdminAccessView() {
  const {
    companies,
    activationRequests,
    commercialSettings,
    updateCommercialSettings,
    registerCompanyAccessRequest,
    adminApproveAccess,
    adminRejectAccess,
    adminGrantDemo,
    adminActivateSubscription,
    adminRenewSubscription,
    adminChangeCompanyPlan,
    adminSuspendCompany,
    adminReactivateCompany,
    adminRejectActivationRequest,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [selectedDemoDays, setSelectedDemoDays] = useState<Record<string, number>>({});
  const [selectedPlans, setSelectedPlans] = useState<Record<string, PlanId>>({});
  const [showNewRequestForm, setShowNewRequestForm] = useState(false);

  // Commercial Settings editable draft (WhatsApp + 2 payment methods)
  const [commercialDraft, setCommercialDraft] = useState<CommercialSettings>(commercialSettings);
  const [whatsappError, setWhatsappError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setCommercialDraft(commercialSettings);
  }, [commercialSettings]);

  const activeMethodsCount = getActivePaymentMethods(commercialSettings).length;
  const savedWhatsappReady = isWhatsAppChannelReady(commercialSettings);

  const TEMPLATE_TOKENS = [
    '{plano}',
    '{valor}',
    '{duracao}',
    '{metodo}',
    '{empresa}',
    '{responsavel}',
  ];

  const handleSaveCommercialSettings = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavedBanner(false);

    const trimmedNumber = commercialDraft.whatsapp.officialNumber.trim();
    if (commercialDraft.whatsapp.active || trimmedNumber.length > 0) {
      const check = validateWhatsAppNumber(trimmedNumber);
      if (!check.valid) {
        setWhatsappError(check.error ?? 'Número de WhatsApp inválido.');
        return;
      }
    }

    setWhatsappError(null);
    const result = updateCommercialSettings(commercialDraft);
    if (!result.ok) {
      setWhatsappError(result.error ?? 'Não foi possível guardar as configurações.');
      return;
    }
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 3200);
  };

  const handleInsertToken = (token: string) => {
    setCommercialDraft((prev) => ({
      ...prev,
      whatsapp: {
        ...prev.whatsapp,
        defaultMessageTemplate: prev.whatsapp.defaultMessageTemplate
          ? `${prev.whatsapp.defaultMessageTemplate} ${token}`
          : token,
      },
    }));
  };

  // New access request form (ALWAYS creates as PENDING, never grants admin or auto-access)
  const [reqCompany, setReqCompany] = useState('');
  const [reqOwner, setReqOwner] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqPlan, setReqPlan] = useState<PlanId>(PlanId.START);

  const counts = {
    [AccountStatus.PENDING]: companies.filter((c) => c.accountStatus === AccountStatus.PENDING).length,
    [AccountStatus.DEMO]: companies.filter((c) => c.accountStatus === AccountStatus.DEMO).length,
    [AccountStatus.ACTIVE]: companies.filter((c) => c.accountStatus === AccountStatus.ACTIVE).length,
    [AccountStatus.EXPIRED]: companies.filter((c) => c.accountStatus === AccountStatus.EXPIRED).length,
    [AccountStatus.SUSPENDED]: companies.filter((c) => c.accountStatus === AccountStatus.SUSPENDED).length,
    [AccountStatus.REJECTED]: companies.filter((c) => c.accountStatus === AccountStatus.REJECTED).length,
  };

  const pendingRequests = activationRequests.filter((r) => r.status === 'pendente');

  const filteredCompanies =
    statusFilter === 'all'
      ? companies
      : companies.filter((c) => c.accountStatus === statusFilter);

  const handleSubmitNewRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqCompany.trim() || !reqOwner.trim()) return;
    registerCompanyAccessRequest({
      companyName: reqCompany,
      ownerName: reqOwner,
      phone: reqPhone,
      email: reqEmail,
      requestedPlanId: reqPlan,
    });
    setReqCompany('');
    setReqOwner('');
    setReqPhone('');
    setReqEmail('');
    setReqPlan(PlanId.START);
    setShowNewRequestForm(false);
  };

  return (
    <div className="animate-view-enter space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-md bg-[#EEF0FF] px-2.5 py-1 text-[11px] font-bold text-[#635BFF] dark:bg-[#252052] dark:text-[#A5A0FF]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Administração oficial IP DIGITAL AO</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#17213A] dark:text-white">
            Clientes e Acessos
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Administrador principal autorizado:{' '}
            <strong className="font-mono text-xs text-[#17213A] dark:text-white">
              {PRIMARY_ADMIN_EMAIL}
            </strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewRequestForm((v) => !v)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#5249F5]"
        >
          <UserPlus className="h-4 w-4" />
          <span>Registar pedido de acesso</span>
        </button>
      </div>

      {/* Explicit Honest Security Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-500/40 dark:bg-[#291E12] dark:text-amber-200">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706] dark:text-[#FFB547]" />
        <div>
          <p className="font-bold">Aviso técnico importante (pré-Supabase)</p>
          <p className="mt-0.5">
            O endereço <code className="font-mono font-bold">{PRIMARY_ADMIN_EMAIL}</code> é{' '}
            <strong>apenas o identificador administrativo nesta fase</strong>. Não existe
            autenticação segura nem protecção de backend ainda — o controlo real de sessões,
            permissões administrativas e isolamento de dados por empresa serão implementados com
            Supabase. Nenhum utilizador comum se pode promover a administrador pelo registo ou
            perfil.
          </p>
        </div>
      </div>

      {/* New Access Request Form (always enters as Pendente) */}
      {showNewRequestForm && (
        <form
          onSubmit={handleSubmitNewRequest}
          className="space-y-4 rounded-2xl border border-[#635BFF]/40 bg-white p-5 shadow-sm dark:border-[#635BFF]/30 dark:bg-[#131E33]"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#17213A] dark:text-white">
              Novo pedido de acesso (entra sempre como Pendente)
            </h2>
            <button
              type="button"
              onClick={() => setShowNewRequestForm(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-700"
            >
              Cancelar
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              required
              value={reqCompany}
              onChange={(e) => setReqCompany(e.target.value)}
              placeholder="Nome da empresa *"
              className="rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
            />
            <input
              type="text"
              required
              value={reqOwner}
              onChange={(e) => setReqOwner(e.target.value)}
              placeholder="Nome do responsável *"
              className="rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
            />
            <input
              type="text"
              value={reqPhone}
              onChange={(e) => setReqPhone(e.target.value)}
              placeholder="Telefone / WhatsApp"
              className="rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
            />
            <input
              type="email"
              value={reqEmail}
              onChange={(e) => setReqEmail(e.target.value)}
              placeholder="E-mail"
              className="rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
            />
            <div className="flex gap-2">
              <select
                value={reqPlan}
                onChange={(e) => setReqPlan(e.target.value as PlanId)}
                className="flex-1 rounded-xl border border-slate-200 bg-[#F7F9FE] px-2.5 py-2 text-xs font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              >
                {COMMERCIAL_PLANS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-xl bg-[#101C38] px-3 py-2 text-xs font-bold text-white hover:bg-[#1D2F5A] dark:bg-[#635BFF]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Novos registos nunca recebem acesso automático às funcionalidades privadas nem direitos
            administrativos.
          </p>
        </form>
      )}

      {/* Status Summary KPIs */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Object.values(AccountStatus).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(statusFilter === status ? 'all' : status)}
            className={`rounded-2xl border p-3.5 text-left transition-all ${
              statusFilter === status
                ? 'border-[#635BFF] bg-[#EEF0FF] dark:border-[#635BFF] dark:bg-[#252052]'
                : 'border-slate-200/80 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#131E33]'
            }`}
          >
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {status}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#17213A] tabular-nums dark:text-white">
              {counts[status]}
            </p>
          </button>
        ))}
      </section>

      {/* Pending Comprovativos / Activation Requests */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#FFB547]" />
            <h2 className="text-base font-bold text-[#17213A] dark:text-white">
              Comprovativos e pedidos pendentes de confirmação ({pendingRequests.length})
            </h2>
          </div>
        </div>

        {pendingRequests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Nenhum comprovativo ou pedido pendente neste momento. Os pedidos submetidos através da
            página de <strong>Planos</strong> aparecerão aqui para validação manual.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingRequests.map((req) => {
              const plan = getPlanById(req.requestedPlanId);
              return (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#FFE5C2] bg-[#FFF8EE] p-4 lg:flex-row lg:items-center dark:border-[#4B361D] dark:bg-[#291E12]"
                >
                  <div className="space-y-0.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-[#17213A] dark:text-white">
                        {req.companyName}
                      </span>
                      <span className="rounded-md bg-[#FFE4C2] px-2 py-0.5 text-[10.5px] font-bold text-[#B45309] dark:bg-[#3F2D17] dark:text-[#FFB547]">
                        Plano {plan.name} · {formatCurrency(req.priceKz, CurrencyCode.AOA)}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      Responsável: <strong>{req.ownerName}</strong> · Contacto: {req.contact} ·{' '}
                      {formatTimestampPt(req.createdAt)}
                    </p>
                    {req.notes && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{req.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        adminActivateSubscription(req.companyId, req.requestedPlanId, 30, req.id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#00A88C] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#008C75]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Confirmar e activar (30d)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => adminRejectActivationRequest(req.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Recusar pedido</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Registered Companies & Access Controls */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#635BFF]" />
            <h2 className="text-base font-bold text-[#17213A] dark:text-white">
              Empresas registadas ({filteredCompanies.length})
            </h2>
          </div>
          {statusFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="text-xs font-semibold text-[#635BFF] hover:underline"
            >
              Mostrar todos os estados
            </button>
          )}
        </div>

        <div className="space-y-4">
          {filteredCompanies.map((company) => {
            const planChoice = selectedPlans[company.id] ?? company.planId;
            const demoDays = selectedDemoDays[company.id] ?? 7;
            const remainingDays = computeRemainingDays(company.expirationDate);
            const assignedPlan = getPlanById(company.planId);

            return (
              <div
                key={company.id}
                className="rounded-2xl border border-slate-200/90 bg-[#F7F9FE] p-4 dark:border-slate-700/80 dark:bg-[#182640]"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-200/80 pb-3 lg:flex-row lg:items-center dark:border-slate-700/60">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-extrabold text-[#17213A] dark:text-white">
                        {company.tradeName || company.name}
                      </h3>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10.5px] font-bold ${getStatusBadgeClass(
                          company.accountStatus
                        )}`}
                      >
                        {company.accountStatus}
                      </span>
                      <span className="rounded-md bg-white px-2 py-0.5 text-[10.5px] font-bold text-[#17213A] ring-1 ring-slate-200 dark:bg-[#101C38] dark:text-white dark:ring-slate-700">
                        {assignedPlan.name} ({formatCurrency(assignedPlan.priceKz, CurrencyCode.AOA)})
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      Responsável: <strong>{company.ownerName || '—'}</strong> · Tel.:{' '}
                      {company.phone || '—'} · E-mail: {company.email || '—'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs tabular-nums">
                    <div>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Activação</p>
                      <p className="font-semibold text-[#17213A] dark:text-white">
                        {company.activationDate ? formatDateDDMMYYYY(company.activationDate) : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Expiração</p>
                      <p className="font-semibold text-[#17213A] dark:text-white">
                        {company.expirationDate ? formatDateDDMMYYYY(company.expirationDate) : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                        Dias restantes
                      </p>
                      <p className="font-extrabold text-[#17213A] dark:text-white">
                        {remainingDays !== null ? `${remainingDays} dia(s)` : '—'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Admin action controls */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select
                    value={planChoice}
                    onChange={(e) => {
                      const nextPlan = e.target.value as PlanId;
                      setSelectedPlans((prev) => ({ ...prev, [company.id]: nextPlan }));
                      adminChangeCompanyPlan(company.id, nextPlan);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                    aria-label={`Plano para ${company.name}`}
                  >
                    {COMMERCIAL_PLANS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatCurrency(p.priceKz, CurrencyCode.AOA)})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => adminApproveAccess(company.id, planChoice, 30)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#00A88C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#008C75]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Activar (30d)</span>
                  </button>

                  <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 dark:border-slate-600 dark:bg-[#101C38]">
                    <input
                      type="number"
                      min="1"
                      max="90"
                      value={demoDays}
                      onChange={(e) =>
                        setSelectedDemoDays((prev) => ({
                          ...prev,
                          [company.id]: Number(e.target.value) || 7,
                        }))
                      }
                      className="w-11 bg-transparent text-center text-xs font-bold tabular-nums text-[#17213A] focus:outline-none dark:text-white"
                      aria-label="Duração da demonstração em dias"
                    />
                    <span className="text-[11px] text-slate-500">d</span>
                    <button
                      type="button"
                      onClick={() => adminGrantDemo(company.id, planChoice, demoDays)}
                      className="rounded-md bg-[#635BFF] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#5249F5]"
                    >
                      Demo
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => adminRenewSubscription(company.id, 30)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#17213A] hover:bg-slate-50 dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Renovar +30d</span>
                  </button>

                  {company.accountStatus === AccountStatus.SUSPENDED ? (
                    <button
                      type="button"
                      onClick={() => adminReactivateCompany(company.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#101C38] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D2F5A]"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      <span>Reactivar</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => adminSuspendCompany(company.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                    >
                      <PauseCircle className="h-3.5 w-3.5" />
                      <span>Suspender</span>
                    </button>
                  )}

                  {company.accountStatus === AccountStatus.PENDING && (
                    <button
                      type="button"
                      onClick={() => adminRejectAccess(company.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>Recusar</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Configurações Comerciais (WhatsApp + 2 Payment Methods) */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-[#131E33]">
        <form onSubmit={handleSaveCommercialSettings} className="space-y-6">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
            <div>
              <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#635BFF] dark:text-[#A5A0FF]">
                <CreditCard className="h-4 w-4" />
                <span>Parametrização comercial</span>
              </div>
              <h2 className="text-lg font-extrabold text-[#17213A] dark:text-white">
                Configurações Comerciais
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Gerencie o canal oficial de WhatsApp da IP DIGITAL AO e os métodos de pagamento
                apresentados nos pedidos de subscrição.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span
                className={`rounded-md px-2.5 py-1 ${
                  savedWhatsappReady
                    ? 'bg-[#EAFBF5] text-[#008C75] dark:bg-[#123832] dark:text-[#00C9A7]'
                    : 'bg-[#FFF3E0] text-[#B45309] dark:bg-[#3F2D17] dark:text-[#FFB547]'
                }`}
              >
                WhatsApp: {savedWhatsappReady ? 'Activo' : 'Inactivo'}
              </span>
              <span
                className={`rounded-md px-2.5 py-1 ${
                  activeMethodsCount > 0
                    ? 'bg-[#EEF0FF] text-[#635BFF] dark:bg-[#252052] dark:text-[#A5A0FF]'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Métodos activos: {activeMethodsCount}/2
              </span>
            </div>
          </div>

          {/* 1. Canal Oficial WhatsApp */}
          <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-[#F7F9FE] p-4 sm:p-5 dark:border-slate-700/80 dark:bg-[#182640]">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00C9A7]/15 text-[#008C75] dark:text-[#00C9A7]">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#17213A] dark:text-white">
                    Canal oficial de WhatsApp
                  </h3>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                    Utilizado automaticamente em todos os fluxos de contratação e envio de
                    comprovativos.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setWhatsappError(null);
                  setCommercialDraft((prev) => ({
                    ...prev,
                    whatsapp: { ...prev.whatsapp, active: !prev.whatsapp.active },
                  }));
                }}
                aria-pressed={commercialDraft.whatsapp.active}
                className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                  commercialDraft.whatsapp.active
                    ? 'bg-[#00A88C] text-white hover:bg-[#008C75]'
                    : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:bg-[#101C38] dark:text-slate-300'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    commercialDraft.whatsapp.active ? 'bg-white' : 'bg-slate-400'
                  }`}
                />
                <span>
                  {commercialDraft.whatsapp.active ? 'Canal activo' : 'Canal inactivo'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <label
                  htmlFor="admin-whatsapp-number"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Número de WhatsApp (com indicativo internacional)
                </label>
                <input
                  id="admin-whatsapp-number"
                  type="tel"
                  value={commercialDraft.whatsapp.officialNumber}
                  onChange={(e) => {
                    setWhatsappError(null);
                    setCommercialDraft((prev) => ({
                      ...prev,
                      whatsapp: { ...prev.whatsapp, officialNumber: e.target.value },
                    }));
                  }}
                  placeholder="Ex.: indicativo 244 seguido do número"
                  className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#17213A] focus:outline-none dark:bg-[#101C38] dark:text-white ${
                    whatsappError
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-200 focus:border-[#635BFF] dark:border-slate-600'
                  }`}
                />
                {whatsappError ? (
                  <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                    {whatsappError}
                  </p>
                ) : (
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Aceita dígitos com ou sem espaços/sinal +. O sistema valida entre 9 e 15
                    dígitos.
                  </p>
                )}
              </div>

              <div className="lg:col-span-7">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="admin-whatsapp-template"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Mensagem padrão de contratação
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCommercialDraft((prev) => ({
                        ...prev,
                        whatsapp: {
                          ...prev.whatsapp,
                          defaultMessageTemplate: DEFAULT_WHATSAPP_TEMPLATE,
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#635BFF] hover:underline dark:text-[#A5A0FF]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Repor modelo padrão</span>
                  </button>
                </div>
                <textarea
                  id="admin-whatsapp-template"
                  rows={5}
                  value={commercialDraft.whatsapp.defaultMessageTemplate}
                  onChange={(e) =>
                    setCommercialDraft((prev) => ({
                      ...prev,
                      whatsapp: { ...prev.whatsapp, defaultMessageTemplate: e.target.value },
                    }))
                  }
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                />
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                    Variáveis:
                  </span>
                  {TEMPLATE_TOKENS.map((token) => (
                    <button
                      key={token}
                      type="button"
                      onClick={() => handleInsertToken(token)}
                      className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#635BFF] hover:border-[#635BFF] hover:bg-[#EEF0FF] dark:border-slate-600 dark:bg-[#101C38] dark:text-[#A5A0FF]"
                    >
                      {token}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Métodos de pagamento (exactamente dois) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Método 1 — Multicaixa Express */}
            <div className="space-y-3.5 rounded-2xl border border-slate-200/90 bg-[#F7F9FE] p-4 sm:p-5 dark:border-slate-700/80 dark:bg-[#182640]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#635BFF] dark:bg-[#252052] dark:text-[#A5A0FF]">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#17213A] dark:text-white">
                      Método 1 — Multicaixa Express
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Dados exibidos quando o cliente selecciona este método.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCommercialDraft((prev) => ({
                      ...prev,
                      paymentMethods: {
                        ...prev.paymentMethods,
                        multicaixaExpress: {
                          ...prev.paymentMethods.multicaixaExpress,
                          active: !prev.paymentMethods.multicaixaExpress.active,
                        },
                      },
                    }))
                  }
                  aria-pressed={commercialDraft.paymentMethods.multicaixaExpress.active}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                    commercialDraft.paymentMethods.multicaixaExpress.active
                      ? 'bg-[#00A88C] text-white hover:bg-[#008C75]'
                      : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:bg-[#101C38] dark:text-slate-300'
                  }`}
                >
                  {commercialDraft.paymentMethods.multicaixaExpress.active ? 'Activo' : 'Inactivo'}
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Nome de identificação do método
                  </label>
                  <input
                    type="text"
                    value={commercialDraft.paymentMethods.multicaixaExpress.label}
                    onChange={(e) =>
                      setCommercialDraft((prev) => ({
                        ...prev,
                        paymentMethods: {
                          ...prev.paymentMethods,
                          multicaixaExpress: {
                            ...prev.paymentMethods.multicaixaExpress,
                            label: e.target.value,
                          },
                        },
                      }))
                    }
                    placeholder="Multicaixa Express"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Número associado ao pagamento
                    </label>
                    <input
                      type="text"
                      value={commercialDraft.paymentMethods.multicaixaExpress.phoneNumber}
                      onChange={(e) =>
                        setCommercialDraft((prev) => ({
                          ...prev,
                          paymentMethods: {
                            ...prev.paymentMethods,
                            multicaixaExpress: {
                              ...prev.paymentMethods.multicaixaExpress,
                              phoneNumber: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="Introduzir número oficial"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Nome do titular
                    </label>
                    <input
                      type="text"
                      value={commercialDraft.paymentMethods.multicaixaExpress.accountHolder}
                      onChange={(e) =>
                        setCommercialDraft((prev) => ({
                          ...prev,
                          paymentMethods: {
                            ...prev.paymentMethods,
                            multicaixaExpress: {
                              ...prev.paymentMethods.multicaixaExpress,
                              accountHolder: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="Nome do titular da conta"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Instruções adicionais
                  </label>
                  <textarea
                    rows={2}
                    value={commercialDraft.paymentMethods.multicaixaExpress.instructions}
                    onChange={(e) =>
                      setCommercialDraft((prev) => ({
                        ...prev,
                        paymentMethods: {
                          ...prev.paymentMethods,
                          multicaixaExpress: {
                            ...prev.paymentMethods.multicaixaExpress,
                            instructions: e.target.value,
                          },
                        },
                      }))
                    }
                    placeholder="Ex.: Indique o nome da empresa na descrição e envie o comprovativo no WhatsApp."
                    className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Método 2 — Transferência bancária */}
            <div className="space-y-3.5 rounded-2xl border border-slate-200/90 bg-[#F7F9FE] p-4 sm:p-5 dark:border-slate-700/80 dark:bg-[#182640]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF3E0] text-[#B45309] dark:bg-[#3F2D17] dark:text-[#FFB547]">
                    <Landmark className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#17213A] dark:text-white">
                      Método 2 — Transferência bancária
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Dados bancários exibidos apenas quando este método estiver activo.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCommercialDraft((prev) => ({
                      ...prev,
                      paymentMethods: {
                        ...prev.paymentMethods,
                        bankTransfer: {
                          ...prev.paymentMethods.bankTransfer,
                          active: !prev.paymentMethods.bankTransfer.active,
                        },
                      },
                    }))
                  }
                  aria-pressed={commercialDraft.paymentMethods.bankTransfer.active}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                    commercialDraft.paymentMethods.bankTransfer.active
                      ? 'bg-[#00A88C] text-white hover:bg-[#008C75]'
                      : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:bg-[#101C38] dark:text-slate-300'
                  }`}
                >
                  {commercialDraft.paymentMethods.bankTransfer.active ? 'Activo' : 'Inactivo'}
                </button>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Nome do banco
                    </label>
                    <input
                      type="text"
                      value={commercialDraft.paymentMethods.bankTransfer.bankName}
                      onChange={(e) =>
                        setCommercialDraft((prev) => ({
                          ...prev,
                          paymentMethods: {
                            ...prev.paymentMethods,
                            bankTransfer: {
                              ...prev.paymentMethods.bankTransfer,
                              bankName: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="Indique o nome do banco"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Nome do titular
                    </label>
                    <input
                      type="text"
                      value={commercialDraft.paymentMethods.bankTransfer.accountHolder}
                      onChange={(e) =>
                        setCommercialDraft((prev) => ({
                          ...prev,
                          paymentMethods: {
                            ...prev.paymentMethods,
                            bankTransfer: {
                              ...prev.paymentMethods.bankTransfer,
                              accountHolder: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="Nome do titular da conta"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      IBAN
                    </label>
                    <input
                      type="text"
                      value={commercialDraft.paymentMethods.bankTransfer.iban}
                      onChange={(e) =>
                        setCommercialDraft((prev) => ({
                          ...prev,
                          paymentMethods: {
                            ...prev.paymentMethods,
                            bankTransfer: {
                              ...prev.paymentMethods.bankTransfer,
                              iban: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="Indique o IBAN oficial"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Número de conta (opcional)
                    </label>
                    <input
                      type="text"
                      value={commercialDraft.paymentMethods.bankTransfer.accountNumber}
                      onChange={(e) =>
                        setCommercialDraft((prev) => ({
                          ...prev,
                          paymentMethods: {
                            ...prev.paymentMethods,
                            bankTransfer: {
                              ...prev.paymentMethods.bankTransfer,
                              accountNumber: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="Opcional"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Instruções adicionais
                  </label>
                  <textarea
                    rows={2}
                    value={commercialDraft.paymentMethods.bankTransfer.instructions}
                    onChange={(e) =>
                      setCommercialDraft((prev) => ({
                        ...prev,
                        paymentMethods: {
                          ...prev.paymentMethods,
                          bankTransfer: {
                            ...prev.paymentMethods.bankTransfer,
                            instructions: e.target.value,
                          },
                        },
                      }))
                    }
                    placeholder="Ex.: Após a transferência, anexe o comprovativo em PDF ou imagem no WhatsApp."
                    className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Save Bar */}
          <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center dark:border-slate-800">
            <div className="text-[11.5px] text-slate-500 dark:text-slate-400">
              {getActivePaymentMethods(commercialDraft).length === 0 ? (
                <span className="font-medium text-amber-700 dark:text-[#FFB547]">
                  Sem métodos activos — o checkout informará que os pagamentos estão temporariamente
                  indisponíveis.
                </span>
              ) : (
                <span>
                  As alterações são aplicadas imediatamente no ecrã de contratação de planos nesta
                  sessão.
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {savedBanner && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#008C75] dark:text-[#00C9A7]">
                  <CheckCircle2 className="h-4 w-4" />
                  Guardado
                </span>
              )}
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#5249F5]"
              >
                <Save className="h-4 w-4" />
                <span>Guardar alterações</span>
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
