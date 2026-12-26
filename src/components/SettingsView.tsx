import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Check,
  Crown,
  Database,
  Moon,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CurrencyCode,
  formatCurrency,
  formatDateDDMMYYYY,
  parsePositiveNumber,
  todayISO,
} from '../types';
import { computeRemainingDays, getPlanById } from '../config/commercial';
import { ConfirmModal } from './Modals';

export function SettingsView() {
  const {
    activeCompany,
    companies,
    selectCompany,
    addCompany,
    updateActiveCompany,
    theme,
    toggleTheme,
    loadDemoData,
    clearCompanyData,
    openPlanCheckout,
    setActiveSection,
    pushToast,
  } = useApp();

  const [tradeName, setTradeName] = useState(activeCompany.tradeName);
  const [taxId, setTaxId] = useState(activeCompany.taxId);
  const [phone, setPhone] = useState(activeCompany.phone);
  const [email, setEmail] = useState(activeCompany.email);
  const [address, setAddress] = useState(activeCompany.address);
  const [ownerName, setOwnerName] = useState(activeCompany.ownerName);
  const [ownerRole, setOwnerRole] = useState(activeCompany.ownerRole);
  const [currency, setCurrency] = useState<CurrencyCode>(activeCompany.currency);
  const [goldRef, setGoldRef] = useState(
    activeCompany.goldRef24kPerGram > 0 ? String(activeCompany.goldRef24kPerGram) : ''
  );
  const [compactCharts, setCompactCharts] = useState(activeCompany.compactCharts);
  const [newCompName, setNewCompName] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTradeName(activeCompany.tradeName);
    setTaxId(activeCompany.taxId);
    setPhone(activeCompany.phone);
    setEmail(activeCompany.email);
    setAddress(activeCompany.address);
    setOwnerName(activeCompany.ownerName);
    setOwnerRole(activeCompany.ownerRole);
    setCurrency(activeCompany.currency);
    setGoldRef(activeCompany.goldRef24kPerGram > 0 ? String(activeCompany.goldRef24kPerGram) : '');
    setCompactCharts(activeCompany.compactCharts);
  }, [activeCompany]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = tradeName.trim() || 'Minha Empresa';
    updateActiveCompany({
      name: cleanedName,
      tradeName: cleanedName,
      taxId: taxId.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      ownerName: ownerName.trim() || 'Proprietário',
      ownerRole: ownerRole.trim() || 'Gestor',
      currency,
      goldRef24kPerGram: parsePositiveNumber(goldRef),
      compactCharts,
    });
    pushToast('success', 'Configurações guardadas', 'As alterações foram aplicadas com sucesso.');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('error', 'Formato inválido', 'Seleccione um ficheiro de imagem (PNG, JPG ou WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      pushToast('error', 'Imagem muito grande', 'O logótipo deve ter no máximo 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateActiveCompany({ logoDataUrl: reader.result });
        pushToast('success', 'Logótipo actualizado', 'Exibido no cabeçalho durante esta sessão.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompName.trim()) return;
    addCompany(newCompName.trim(), CurrencyCode.AOA);
    setNewCompName('');
  };

  return (
    <div className="animate-view-enter space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#17213A] dark:text-white">
          Configurações
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Gerencie o perfil da empresa, moeda padrão, cotação manual do ouro 24K e preferências.
        </p>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Company Profile */}
        <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-8 dark:border-slate-800 dark:bg-[#131E33]">
          <h2 className="text-base font-bold text-[#17213A] dark:text-white">Perfil da empresa</h2>

          {/* Logo upload */}
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200/70 bg-[#F8FAFE] p-4 dark:border-slate-700/70 dark:bg-[#182640]">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#101C38] text-white">
              {activeCompany.logoDataUrl ? (
                <img
                  src={activeCompany.logoDataUrl}
                  alt="Logótipo da empresa"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Building2 className="h-7 w-7 text-[#00C9A7]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#17213A] dark:text-white">
                Logótipo comercial
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                PNG, JPG ou WebP até 2 MB. Exibido no cabeçalho desta sessão.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#17213A] hover:bg-slate-50 dark:border-slate-600 dark:bg-[#101C38] dark:text-white"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Carregar imagem</span>
                </button>
                {activeCompany.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateActiveCompany({ logoDataUrl: null })}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  >
                    Remover
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Nome comercial *
              </label>
              <input
                type="text"
                value={tradeName}
                onChange={(e) => setTradeName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                NIF / Identificação fiscal (opcional)
              </label>
              <input
                type="text"
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
                placeholder="Ex.: 5417000000"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Telefone / WhatsApp
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+244 900 000 000"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                E-mail comercial
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="geral@empresa.ao"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Morada
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Luanda, Angola"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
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
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Cargo / Função
              </label>
              <input
                type="text"
                value={ownerRole}
                onChange={(e) => setOwnerRole(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5249F5]"
            >
              <Save className="h-4 w-4" />
              <span>Guardar alterações</span>
            </button>
          </div>
        </div>

        {/* Right preferences */}
        <div className="space-y-5 xl:col-span-4">
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
            <h2 className="text-base font-bold text-[#17213A] dark:text-white">
              Moeda, datas e ourivesaria
            </h2>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Moeda principal
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              >
                <option value={CurrencyCode.AOA}>Kwanza Angolano (Kz — padrão)</option>
                <option value={CurrencyCode.USD}>Dólar Americano (USD)</option>
                <option value={CurrencyCode.EUR}>Euro (EUR)</option>
                <option value={CurrencyCode.BRL}>Real Brasileiro (BRL)</option>
              </select>
            </div>

            <div className="rounded-xl bg-[#F7F9FE] px-3.5 py-2.5 text-xs dark:bg-[#182640]">
              <span className="text-slate-500 dark:text-slate-400">Formato de datas: </span>
              <span className="font-bold text-[#17213A] tabular-nums dark:text-white">
                DD/MM/AAAA ({formatDateDDMMYYYY(todayISO())})
              </span>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Preço de referência do ouro 24K ({currency}/g)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={goldRef}
                onChange={(e) => setGoldRef(e.target.value)}
                placeholder="Configuração manual"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm font-semibold text-[#17213A] tabular-nums focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Deixe 0 caso ainda não pretenda definir cotação.
              </p>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#17213A] dark:text-white">
                  {theme === 'dark' ? <Moon className="h-4 w-4 text-[#FFB547]" /> : <Sun className="h-4 w-4 text-[#FFB547]" />}
                  <span>Tema {theme === 'dark' ? 'escuro' : 'claro'}</span>
                </div>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#635BFF] hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Alternar
                </button>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3 text-xs font-semibold text-[#17213A] dark:text-white">
                <span>Gráficos em altura compacta</span>
                <input
                  type="checkbox"
                  checked={compactCharts}
                  onChange={(e) => setCompactCharts(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#635BFF]"
                />
              </label>
            </div>
          </div>

          {/* Session data actions */}
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#17213A] dark:text-white">
              <Database className="h-4 w-4 text-[#635BFF]" />
              <span>Dados da sessão</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Os registos permanecem disponíveis apenas durante a sessão actual. Exporte relatórios
              em CSV ou PDF para conservar cópias.
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={loadDemoData}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#17213A] hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#FFB547]" />
                <span>Carregar dados de exemplo</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Limpar dados desta empresa</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Multi-company quick manager */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-[#17213A] dark:text-white">
              Empresas na sessão ({companies.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Alterne rapidamente entre empresas ou crie uma nova ficha independente.
            </p>
          </div>
          <form onSubmit={handleCreateCompany} className="flex gap-2">
            <input
              type="text"
              value={newCompName}
              onChange={(e) => setNewCompName(e.target.value)}
              placeholder="Nome da nova empresa..."
              className="w-52 rounded-xl border border-slate-200 bg-[#F7F9FE] px-3 py-2 text-xs text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#101C38] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D2F5A] dark:bg-[#635BFF]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Criar</span>
            </button>
          </form>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          {companies.map((c) => {
            const active = c.id === activeCompany.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => selectCompany(c.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#635BFF] bg-[#635BFF]/10 text-[#635BFF] dark:text-[#A5A0FF]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#182640] dark:text-slate-200'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>{c.tradeName || c.name}</span>
                {active && <Check className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subscription Management Section (client read-only status, manual confirmation) */}
      {(() => {
        const currentPlan = getPlanById(activeCompany.planId);
        const remaining = computeRemainingDays(activeCompany.expirationDate);
        return (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#635BFF] dark:text-[#A5A0FF]">
                  <Crown className="h-4 w-4 text-[#FFB547]" />
                  <span>Subscrição da empresa</span>
                </div>
                <h2 className="text-lg font-extrabold text-[#17213A] dark:text-white">
                  Plano {currentPlan.name} ·{' '}
                  <span className="tabular-nums">
                    {formatCurrency(currentPlan.priceKz, CurrencyCode.AOA)}
                  </span>{' '}
                  <span className="text-xs font-medium text-slate-500">/ {currentPlan.cycleDays} dias</span>
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  A activação e alteração de plano são confirmadas manualmente pela administração
                  após validação do comprovativo.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openPlanCheckout(currentPlan.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-bold text-white hover:bg-[#5249F5]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Renovar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('plans')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-[#17213A] hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
                >
                  <Crown className="h-3.5 w-3.5 text-[#FFB547]" />
                  <span>Alterar plano</span>
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4 dark:border-slate-800">
              <div className="rounded-xl bg-[#F7F9FE] p-3 dark:bg-[#182640]">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Estado da conta</p>
                <p className="mt-0.5 font-extrabold text-[#17213A] dark:text-white">
                  {activeCompany.accountStatus}
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F9FE] p-3 dark:bg-[#182640]">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Data de activação</p>
                <p className="mt-0.5 font-bold text-[#17213A] tabular-nums dark:text-white">
                  {activeCompany.activationDate
                    ? formatDateDDMMYYYY(activeCompany.activationDate)
                    : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F9FE] p-3 dark:bg-[#182640]">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Data de expiração</p>
                <p className="mt-0.5 font-bold text-[#17213A] tabular-nums dark:text-white">
                  {activeCompany.expirationDate
                    ? formatDateDDMMYYYY(activeCompany.expirationDate)
                    : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F9FE] p-3 dark:bg-[#182640]">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Dias restantes</p>
                <p className="mt-0.5 font-extrabold text-[#008C75] tabular-nums dark:text-[#00C9A7]">
                  {remaining !== null ? `${remaining} dia(s)` : '—'}
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      <ConfirmModal
        open={confirmClearOpen}
        title="Limpar todos os dados da empresa"
        description={`Isto removerá todos os produtos, vendas, despesas, cálculos e histórico de "${activeCompany.tradeName}". Esta acção não pode ser revertida.`}
        confirmLabel="Limpar dados"
        danger
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearCompanyData();
          setConfirmClearOpen(false);
        }}
      />
    </div>
  );
}
