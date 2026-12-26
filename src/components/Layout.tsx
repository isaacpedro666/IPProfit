import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  CreditCard,
  Crown,
  Gem,
  Headphones,
  History,
  Home,
  Menu,
  MessageCircle,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CurrencyCode, NavSection, formatTimestampPt } from '../types';

export function IPProfitLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#635BFF]/20 to-[#00C9A7]/20 ring-1 ring-white/10">
        <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
          <defs>
            <linearGradient id="ip-bar-g1" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#635BFF" />
            </linearGradient>
            <linearGradient id="ip-bar-g2" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#635BFF" />
              <stop offset="100%" stopColor="#00C9A7" />
            </linearGradient>
          </defs>
          <rect x="6" y="21" width="5" height="9" rx="1.5" fill="url(#ip-bar-g1)" />
          <rect x="14" y="16" width="5" height="14" rx="1.5" fill="url(#ip-bar-g1)" />
          <rect x="22" y="11" width="5" height="19" rx="1.5" fill="url(#ip-bar-g2)" />
          <path
            d="M5 17 L14 11 L20 14 L29 6 M29 6 L23.5 6 M29 6 L29 11.5"
            fill="none"
            stroke="#00C9A7"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <span className="block text-[18px] font-extrabold tracking-tight text-white">
            IP PROFIT
          </span>
          <span className="block text-[10.5px] font-medium leading-tight text-slate-300/90">
            Gestão Inteligente. Lucros Reais.
          </span>
        </div>
      )}
    </div>
  );
}

interface NavItemDef {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MAIN_NAV: NavItemDef[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Início', icon: Home },
  { id: 'intelligence', label: 'Inteligência', shortLabel: 'Intelig.', icon: Sparkles },
  { id: 'sales', label: 'Vendas', shortLabel: 'Vendas', icon: ShoppingBag },
  { id: 'products', label: 'Produtos e Serviços', shortLabel: 'Produtos', icon: Briefcase },
  { id: 'expenses', label: 'Despesas', shortLabel: 'Despesas', icon: CreditCard },
  { id: 'calculator', label: 'Calculadora', shortLabel: 'Calcular', icon: Calculator },
  { id: 'jewelry', label: 'Modo Ourivesaria', shortLabel: 'Ouro', icon: Gem },
  { id: 'reports', label: 'Relatórios', shortLabel: 'Relatórios', icon: BarChart3 },
  { id: 'history', label: 'Histórico', shortLabel: 'Histórico', icon: History },
  { id: 'plans', label: 'Planos', shortLabel: 'Planos', icon: Crown },
  { id: 'admin', label: 'Clientes e Acessos', shortLabel: 'Acessos', icon: ShieldCheck },
  { id: 'settings', label: 'Configurações', shortLabel: 'Config.', icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    activeSection,
    setActiveSection,
    theme,
    toggleTheme,
    mobileMenuOpen,
    setMobileMenuOpen,
    companies,
    activeCompany,
    selectCompany,
    addCompany,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    markNotificationRead,
    supportTickets,
    intelligence,
    activationRequests,
  } = useApp();

  const [companyMenuOpen, setCompanyMenuOpen] = useState(false);
  const [creatingCompany, setCreatingCompany] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const companyRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (companyRef.current && !companyRef.current.contains(e.target as Node)) {
        setCompanyMenuOpen(false);
        setCreatingCompany(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleAddCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompanyName.trim()) return;
    addCompany(newCompanyName.trim(), CurrencyCode.AOA);
    setNewCompanyName('');
    setCreatingCompany(false);
    setCompanyMenuOpen(false);
  };

  const initials = (activeCompany.ownerName || 'JS')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#101C38] text-slate-200">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 pb-5 pt-6">
        <button
          type="button"
          onClick={() => setActiveSection('dashboard')}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]"
        >
          <IPProfitLogo />
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
          aria-label="Fechar menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Main Nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3.5 py-2" aria-label="Navegação principal">
        {MAIN_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const intelAlertCount =
            item.id === 'intelligence'
              ? intelligence.alertCounts.critical + intelligence.alertCounts.warning
              : 0;
          const pendingAdminCount =
            item.id === 'admin'
              ? activationRequests.filter((r) => r.status === 'pendente').length
              : 0;
          const badgeCount = intelAlertCount || pendingAdminCount;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`group flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-[#635BFF] to-[#746BFF] font-semibold text-white shadow-lg shadow-[#635BFF]/25'
                  : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-transform duration-150 ${
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {badgeCount > 0 && (
                <span
                  className={`flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md px-1.5 text-[10.5px] font-bold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : intelAlertCount > 0 && intelligence.alertCounts.critical > 0
                        ? 'bg-rose-500 text-white'
                        : 'bg-[#FFB547] text-[#101C38]'
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}

        <div className="my-3 border-t border-white/10" />

        <button
          type="button"
          onClick={() => setActiveSection('support')}
          className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-[13.5px] font-medium transition-all duration-150 whitespace-nowrap ${
            activeSection === 'support'
              ? 'bg-gradient-to-r from-[#635BFF] to-[#746BFF] font-semibold text-white shadow-lg shadow-[#635BFF]/25'
              : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <span className="flex items-center gap-3">
            <Headphones
              className={`h-[18px] w-[18px] shrink-0 ${
                activeSection === 'support' ? 'text-white' : 'text-slate-400 group-hover:text-white'
              }`}
            />
            <span>Suporte</span>
          </span>
          {supportTickets.length > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white tabular-nums">
              {supportTickets.length}
            </span>
          )}
        </button>
      </nav>

      {/* Sidebar Support Card */}
      <div className="px-4 pb-4 pt-2">
        <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-[#17284E] to-[#111F3D] p-4 text-center">
          <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#00C9A7]/15 text-[#00C9A7]">
            <TrendingUp className="h-5 w-5" />
          </div>
          <p className="text-sm font-bold text-white">IP PROFIT</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-slate-300">
            Seu aliado no crescimento do seu negócio.
          </p>
          <button
            type="button"
            onClick={() => setActiveSection('support')}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#101C38] shadow-sm transition-transform duration-150 hover:scale-[1.02] hover:bg-slate-50"
          >
            <MessageCircle className="h-4 w-4 text-[#00A88C]" />
            <span>Fale connosco</span>
          </button>
        </div>

        <div className="mt-4 px-1 text-[11px] leading-snug text-slate-400">
          <p className="font-semibold text-slate-300">IP DIGITAL AO</p>
          <p>© {new Date().getFullYear()}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F6FC] text-[#17213A] transition-colors duration-200 dark:bg-[#0B1221] dark:text-[#E8EDF7]">
      {/* Desktop Sidebar */}
      <aside className="no-print sticky top-0 hidden h-screen w-[256px] shrink-0 lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação"
        >
          <div
            className="fixed inset-0 bg-[#0B1221]/60 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-[268px] max-w-[82vw] shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0F192E]/95">
          <div className="flex h-[68px] items-center justify-between gap-3 px-4 sm:px-6">
            {/* Left: mobile menu + company selector */}
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#17213A] transition-colors hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:bg-[#131E33] dark:text-white"
                aria-label="Abrir menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="relative min-w-0" ref={companyRef}>
                <button
                  type="button"
                  onClick={() => setCompanyMenuOpen((v) => !v)}
                  className="flex max-w-[230px] items-center gap-2.5 rounded-xl border border-slate-200/90 bg-[#F7F9FE] px-2.5 py-1.5 text-left transition-colors hover:border-[#635BFF]/40 sm:max-w-[290px] sm:px-3 dark:border-slate-700/80 dark:bg-[#162238]"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#101C38] text-white dark:bg-[#635BFF]/20 dark:text-[#9690FF]">
                    {activeCompany.logoDataUrl ? (
                      <img
                        src={activeCompany.logoDataUrl}
                        alt={activeCompany.tradeName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Building2 className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 leading-tight">
                    <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      Empresa:
                    </span>
                    <span className="block truncate text-[13px] font-bold text-[#17213A] dark:text-white">
                      {activeCompany.tradeName || activeCompany.name}
                    </span>
                  </div>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                </button>

                {companyMenuOpen && (
                  <div className="animate-modal-pop absolute left-0 top-[calc(100%+8px)] z-40 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-[#131E33]">
                    <p className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Empresas na sessão
                    </p>
                    <div className="max-h-48 space-y-0.5 overflow-y-auto">
                      {companies.map((c) => {
                        const selected = c.id === activeCompany.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              selectCompany(c.id);
                              setCompanyMenuOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm transition-colors ${
                              selected
                                ? 'bg-[#635BFF]/10 font-semibold text-[#635BFF] dark:bg-[#635BFF]/20 dark:text-[#A5A0FF]'
                                : 'text-[#17213A] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                            }`}
                          >
                            <span className="truncate">{c.tradeName || c.name}</span>
                            {selected && <Check className="h-4 w-4 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                      {creatingCompany ? (
                        <form onSubmit={handleAddCompany} className="space-y-2 p-1">
                          <input
                            type="text"
                            value={newCompanyName}
                            onChange={(e) => setNewCompanyName(e.target.value)}
                            placeholder="Nome da empresa..."
                            autoFocus
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#0F192E] dark:text-white"
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="submit"
                              className="flex-1 rounded-lg bg-[#635BFF] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5249F5]"
                            >
                              Criar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCreatingCompany(false);
                                setNewCompanyName('');
                              }}
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                            >
                              Cancelar
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCreatingCompany(true)}
                          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#635BFF] transition-colors hover:bg-[#635BFF]/10"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Adicionar nova empresa</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Theme switch, Notifications, Profile */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
              {/* Theme toggle switch */}
              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center gap-2 rounded-full p-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]"
                aria-label={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
                title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
              >
                {theme === 'light' ? (
                  <Sun className="hidden h-4 w-4 text-slate-700 sm:block" />
                ) : (
                  <Moon className="hidden h-4 w-4 text-amber-300 sm:block" />
                )}
                <span
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    theme === 'dark' ? 'bg-[#635BFF]' : 'bg-[#635BFF]/85'
                  }`}
                >
                  <span
                    className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                      theme === 'dark' ? 'translate-x-5.5' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>

              {/* Notifications */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#17213A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                  aria-label="Notificações"
                >
                  <Bell className="h-[19px] w-[19px]" />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white tabular-nums">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="animate-modal-pop absolute right-0 top-[calc(100%+8px)] z-40 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-[#131E33]">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                      <span className="text-sm font-bold text-[#17213A] dark:text-white">
                        Notificações
                      </span>
                      {unreadNotificationsCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-xs font-semibold text-[#635BFF] hover:underline"
                        >
                          Marcar lidas
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                      {notifications.length === 0 ? (
                        <p className="p-5 text-center text-xs text-slate-500">
                          Sem notificações de momento.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id);
                              if (n.targetSection) setActiveSection(n.targetSection);
                              setNotifOpen(false);
                            }}
                            className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                              !n.read ? 'bg-[#635BFF]/[0.04]' : ''
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-[#17213A] dark:text-white">
                                {n.title}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                {n.message}
                              </p>
                              <p className="mt-1 text-[10.5px] text-slate-400">
                                {formatTimestampPt(n.timestamp)}
                              </p>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile Menu */}
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  className="flex items-center gap-2.5 rounded-xl p-1 pr-2 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#101C38] to-[#635BFF] text-xs font-bold text-white shadow-sm">
                    {initials || <User className="h-4 w-4" />}
                  </div>
                  <div className="hidden text-left leading-tight sm:block">
                    <span className="block text-[13px] font-bold text-[#17213A] dark:text-white">
                      {activeCompany.ownerName || 'Proprietário'}
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      {activeCompany.ownerRole || 'Gestor'}
                    </span>
                  </div>
                  <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
                </button>

                {profileOpen && (
                  <div className="animate-modal-pop absolute right-0 top-[calc(100%+8px)] z-40 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-[#131E33]">
                    <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                      <p className="truncate text-xs font-bold text-[#17213A] dark:text-white">
                        {activeCompany.ownerName}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {activeCompany.tradeName}
                      </p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSection('settings');
                          setProfileOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#17213A] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Settings className="h-4 w-4 text-slate-400" />
                        <span>Configurações da empresa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSection('plans');
                          setProfileOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#17213A] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Crown className="h-4 w-4 text-[#FFB547]" />
                        <span>Planos e subscrição</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSection('reports');
                          setProfileOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#17213A] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <BarChart3 className="h-4 w-4 text-slate-400" />
                        <span>Relatórios financeiros</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSection('support');
                          setProfileOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#17213A] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Headphones className="h-4 w-4 text-slate-400" />
                        <span>Centro de suporte</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="print-container flex-1 px-4 pb-24 pt-5 sm:px-6 lg:pb-8">
          <div className="mx-auto max-w-[1380px]">{children}</div>
        </main>

        {/* Footer */}
        <footer className="no-print border-t border-slate-200/70 bg-white/70 px-4 py-3.5 text-xs text-slate-500 sm:px-6 dark:border-slate-800/70 dark:bg-[#0F192E]/70 dark:text-slate-400">
          <div className="mx-auto flex max-w-[1380px] flex-col items-center justify-between gap-2 sm:flex-row">
            <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
              Os registos desta sessão são temporários — exporte relatórios em CSV/PDF para cópia.
            </p>
            <p className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300">
              IP PROFIT — Inteligência Financeira para o seu Negócio{' '}
              <span className="mx-1.5 text-slate-300 dark:text-slate-600">|</span>{' '}
              <span className="font-bold text-[#17213A] dark:text-white">IP DIGITAL AO</span>
            </p>
          </div>
        </footer>
      </div>

      {/* Compact Mobile Bottom Nav */}
      <nav
        className="no-print fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-slate-200/90 bg-white/95 px-1 py-1.5 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-[#0F192E]/95"
        aria-label="Navegação rápida móvel"
      >
        {MAIN_NAV.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10.5px] font-medium transition-colors ${
                isActive
                  ? 'text-[#635BFF] dark:text-[#9690FF]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-[19px] w-[19px]" />
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
