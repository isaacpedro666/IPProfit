import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActivationRequest,
  CalculationRecord,
  Company,
  CurrencyCode,
  Expense,
  ExpenseType,
  FinancialGoals,
  HistoryEntry,
  HistoryEntryType,
  JewelryBuyRecord,
  JewelryRecord,
  JewelrySaleRecord,
  NavSection,
  NotificationItem,
  PaymentMethod,
  Product,
  Sale,
  SaleItem,
  SaleStatus,
  SupportTicket,
  ThemeMode,
  ToastMessage,
  calcProductMetrics,
  calculateSaleTotals,
  formatCurrency,
  formatPct,
  generateId,
  todayISO,
} from '../types';
import { buildDemoDataset } from '../data/demoData';
import {
  FinancialIntelligenceReport,
  computeFinancialIntelligence,
} from '../utils/intelligenceEngine';
import {
  AccountStatus,
  CommercialSettings,
  DEFAULT_COMMERCIAL_SETTINGS,
  FeatureKey,
  PlanId,
  addDaysToISO,
  canAccessPlanFeature,
  getPlanById,
  hasOperationalAccess,
  normalizeWhatsAppNumber,
  validateWhatsAppNumber,
} from '../config/commercial';

export const EMPTY_FINANCIAL_GOALS: FinancialGoals = {
  revenueTarget: null,
  grossProfitTarget: null,
  netProfitTarget: null,
  expenseReductionPct: null,
};

const TODAY_INIT = todayISO();

const DEFAULT_COMPANY: Company = {
  id: 'cmp-default',
  name: 'Nossa Empresa Lda.',
  tradeName: 'Nossa Empresa Lda.',
  taxId: '',
  phone: '',
  email: '',
  address: '',
  logoDataUrl: null,
  currency: CurrencyCode.AOA,
  goldRef24kPerGram: 0, // Must be set manually by the user — never invented
  minMarginPct: null, // Strictly user-configured — no invented threshold
  financialGoals: { ...EMPTY_FINANCIAL_GOALS }, // Strictly user-configured — no invented targets
  compactCharts: false,
  ownerName: 'João Silva',
  ownerRole: 'Proprietário',
  // Starts explicitly as temporary Demonstration access (NOT a confirmed paid subscription)
  planId: PlanId.ENTERPRISE,
  accountStatus: AccountStatus.DEMO,
  activationDate: TODAY_INIT,
  expirationDate: addDaysToISO(TODAY_INIT, 7),
  demoDurationDays: 7,
  createdAt: TODAY_INIT,
};

export interface SaleInput {
  date: string;
  clientName?: string;
  items: SaleItem[];
  discountType: 'fixed' | 'percent';
  discountInput: number;
  paymentMethod: PaymentMethod;
  status: Exclude<SaleStatus, SaleStatus.CANCELLED>;
  amountReceived: number;
  notes?: string;
}

export interface ProductSalesStat {
  quantitySold: number;
  revenue: number;
  cost: number;
  profit: number;
}

interface AppContextValue {
  // Navigation & UI
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  tutorialOpen: boolean;
  setTutorialOpen: (open: boolean) => void;

  // Companies (in-memory only)
  companies: Company[];
  activeCompanyId: string;
  activeCompany: Company;
  selectCompany: (id: string) => void;
  addCompany: (name: string, currency?: CurrencyCode) => void;
  updateActiveCompany: (patch: Partial<Company>) => void;

  // Domain records (scoped to active company)
  products: Product[];
  sales: Sale[];
  activeSales: Sale[];
  expenses: Expense[];
  calculations: CalculationRecord[];
  jewelryRecords: JewelryRecord[];
  history: HistoryEntry[];
  hasDemoDataLoaded: boolean;

  // Product performance aggregated strictly from active (non-cancelled) sales
  productSalesStats: Record<string, ProductSalesStat>;

  // Derived totals for active company (single source of truth from activeSales + expenses)
  totalRevenue: number;
  totalProductCosts: number;
  totalDirectExpenses: number;
  totalOperationalExpenses: number;
  totalDirectCosts: number;
  grossProfit: number;
  grossMarginPct: number;
  estimatedNetProfit: number;
  netMarginPct: number;
  totalCashReceived: number;
  totalReceivable: number;
  pendingSalesCount: number;
  totalUnitsSold: number;

  // Deterministic financial intelligence engine (single source of truth)
  intelligence: FinancialIntelligenceReport;
  updateMinMarginPct: (value: number | null) => void;
  updateFinancialGoals: (patch: Partial<FinancialGoals>) => void;

  // Commercial plans, checkout modal & upgrade prompts (in-memory only until Supabase)
  activationRequests: ActivationRequest[];
  checkoutPlanId: PlanId | null;
  openPlanCheckout: (planId: PlanId) => void;
  closePlanCheckout: () => void;
  upgradePromptFeature: FeatureKey | null;
  openUpgradePrompt: (feature: FeatureKey) => void;
  closeUpgradePrompt: () => void;
  canAccessFeature: (feature: FeatureKey) => boolean;
  activeCompanyHasOperationalAccess: boolean;
  createActivationRequest: (input: {
    planId: PlanId;
    companyName: string;
    ownerName: string;
    contact?: string;
    notes?: string;
  }) => ActivationRequest;
  registerCompanyAccessRequest: (input: {
    companyName: string;
    ownerName: string;
    phone?: string;
    email?: string;
    requestedPlanId?: PlanId;
  }) => void;

  // Official Admin Panel ("Clientes e Acessos") frontend-only actions (NO real auth yet)
  adminApproveAccess: (companyId: string, planId: PlanId, durationDays?: number) => void;
  adminRejectAccess: (companyId: string) => void;
  adminGrantDemo: (companyId: string, planId: PlanId, durationDays: number) => void;
  adminActivateSubscription: (
    companyId: string,
    planId: PlanId,
    durationDays?: number,
    requestId?: string
  ) => void;
  adminRenewSubscription: (companyId: string, days?: number) => void;
  adminChangeCompanyPlan: (companyId: string, planId: PlanId) => void;
  adminSuspendCompany: (companyId: string) => void;
  adminReactivateCompany: (companyId: string) => void;
  adminRejectActivationRequest: (requestId: string) => void;

  // Dynamic commercial settings (WhatsApp + 2 payment methods, centralised in-memory)
  commercialSettings: CommercialSettings;
  updateCommercialSettings: (next: CommercialSettings) => { ok: boolean; error?: string };

  // CRUD actions
  addProduct: (input: Omit<Product, 'id' | 'companyId' | 'updatedAt'>) => void;
  updateProduct: (id: string, patch: Partial<Omit<Product, 'id' | 'companyId'>>) => void;
  deleteProduct: (id: string) => void;

  addSale: (input: SaleInput) => void;
  updateSale: (id: string, input: SaleInput) => void;
  cancelSale: (id: string) => void;
  deleteSale: (id: string) => void;

  addExpense: (input: Omit<Expense, 'id' | 'companyId' | 'createdAt'>) => void;
  updateExpense: (id: string, patch: Partial<Omit<Expense, 'id' | 'companyId'>>) => void;
  deleteExpense: (id: string) => void;

  addCalculation: (input: Omit<CalculationRecord, 'id' | 'companyId' | 'createdAt'>) => void;
  deleteCalculation: (id: string) => void;

  addJewelryRecord: (
    input:
      | Omit<JewelrySaleRecord, 'id' | 'companyId' | 'createdAt'>
      | Omit<JewelryBuyRecord, 'id' | 'companyId' | 'createdAt'>
  ) => void;

  logReportExport: (format: 'CSV' | 'PDF', periodLabel: string) => void;

  loadDemoData: () => void;
  clearCompanyData: () => void;

  // Notifications & Support
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;

  supportTickets: SupportTicket[];
  submitSupportTicket: (subject: string, category: string, message: string) => void;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (type: ToastMessage['type'], title: string, message?: string) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSectionState] = useState<NavSection>('dashboard');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const [companies, setCompanies] = useState<Company[]>([DEFAULT_COMPANY]);
  const [activeCompanyId, setActiveCompanyId] = useState<string>(DEFAULT_COMPANY.id);

  // Pure in-memory state (NO localStorage, NO sessionStorage)
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [allSales, setAllSales] = useState<Sale[]>([]);
  const [allExpenses, setAllExpenses] = useState<Expense[]>([]);
  const [allCalculations, setAllCalculations] = useState<CalculationRecord[]>([]);
  const [allJewelryRecords, setAllJewelryRecords] = useState<JewelryRecord[]>([]);
  const [allHistory, setAllHistory] = useState<HistoryEntry[]>([]);
  const [demoCompanyIds, setDemoCompanyIds] = useState<Record<string, boolean>>({});
  const [activationRequests, setActivationRequests] = useState<ActivationRequest[]>([]);
  const [checkoutPlanId, setCheckoutPlanId] = useState<PlanId | null>(null);
  const [upgradePromptFeature, setUpgradePromptFeature] = useState<FeatureKey | null>(null);
  const [commercialSettings, setCommercialSettings] = useState<CommercialSettings>(
    DEFAULT_COMMERCIAL_SETTINGS
  );

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'ntf-welcome',
      title: 'Bem-vindo ao IP PROFIT',
      message: 'Os registos permanecem disponíveis durante esta sessão. Exporte relatórios em CSV ou PDF quando necessário.',
      timestamp: new Date().toISOString(),
      read: false,
      targetSection: 'dashboard',
    },
    {
      id: 'ntf-sales',
      title: 'Gestão de Vendas integrada',
      message: 'Registe vendas para alimentar receita, lucro bruto, dinheiro recebido e relatórios.',
      timestamp: new Date().toISOString(),
      read: false,
      targetSection: 'sales',
    },
  ]);

  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Sync Tailwind v4 class-based dark mode on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const pushToast = useCallback((type: ToastMessage['type'], title: string, message?: string) => {
    const id = generateId('tst');
    setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushNotification = useCallback(
    (title: string, message: string, targetSection?: NavSection) => {
      setNotifications((prev) => [
        {
          id: generateId('ntf'),
          title,
          message,
          timestamp: new Date().toISOString(),
          read: false,
          targetSection,
        },
        ...prev.slice(0, 19),
      ]);
    },
    []
  );

  const setActiveSection = useCallback((section: NavSection) => {
    setActiveSectionState(section);
    setMobileMenuOpen(false);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const activeCompany = useMemo(
    () => companies.find((c) => c.id === activeCompanyId) ?? companies[0],
    [companies, activeCompanyId]
  );

  const selectCompany = useCallback(
    (id: string) => {
      const target = companies.find((c) => c.id === id);
      if (!target) return;
      setActiveCompanyId(id);
      pushToast('info', 'Empresa alterada', `A visualizar: ${target.tradeName || target.name}`);
    },
    [companies, pushToast]
  );

  const addCompany = useCallback(
    (name: string, currency: CurrencyCode = CurrencyCode.AOA) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const now = todayISO();
      // New companies always start as PENDING until approved by administration
      const newCompany: Company = {
        ...DEFAULT_COMPANY,
        id: generateId('cmp'),
        name: trimmed,
        tradeName: trimmed,
        currency,
        goldRef24kPerGram: 0,
        minMarginPct: null,
        financialGoals: { ...EMPTY_FINANCIAL_GOALS },
        planId: PlanId.START,
        accountStatus: AccountStatus.PENDING,
        activationDate: null,
        expirationDate: null,
        demoDurationDays: null,
        createdAt: now,
      };
      setCompanies((prev) => [...prev, newCompany]);
      setActiveCompanyId(newCompany.id);
      pushToast(
        'info',
        'Empresa registada como Pendente',
        `${trimmed} aguarda aprovação ou autorização de demonstração na gestão de acessos.`
      );
    },
    [pushToast]
  );

  const openPlanCheckout = useCallback((planId: PlanId) => {
    setCheckoutPlanId(planId);
  }, []);

  const closePlanCheckout = useCallback(() => {
    setCheckoutPlanId(null);
  }, []);

  const openUpgradePrompt = useCallback((feature: FeatureKey) => {
    setUpgradePromptFeature(feature);
  }, []);

  const closeUpgradePrompt = useCallback(() => {
    setUpgradePromptFeature(null);
  }, []);

  const createActivationRequest = useCallback(
    (input: {
      planId: PlanId;
      companyName: string;
      ownerName: string;
      contact?: string;
      notes?: string;
    }): ActivationRequest => {
      const plan = getPlanById(input.planId);
      const req: ActivationRequest = {
        id: generateId('req'),
        companyId: activeCompany.id,
        companyName: input.companyName.trim() || activeCompany.tradeName || activeCompany.name,
        ownerName: input.ownerName.trim() || activeCompany.ownerName,
        contact: input.contact?.trim() || activeCompany.phone || activeCompany.email || '—',
        requestedPlanId: plan.id,
        priceKz: plan.priceKz,
        cycleDays: plan.cycleDays,
        status: 'pendente',
        createdAt: new Date().toISOString(),
        notes: input.notes?.trim() || undefined,
      };
      // Strictly records pending manual confirmation request — NEVER activates the plan automatically
      setActivationRequests((prev) => [req, ...prev]);
      pushNotification(
        `Pedido pendente: Plano ${plan.name}`,
        `Aguarda envio/confirmação manual do comprovativo para ${req.companyName}.`,
        'admin'
      );
      pushToast(
        'info',
        'Pedido registado (pendente)',
        `A activação do plano ${plan.name} depende da confirmação manual pela administração.`
      );
      return req;
    },
    [activeCompany, pushNotification, pushToast]
  );

  const registerCompanyAccessRequest = useCallback(
    (input: {
      companyName: string;
      ownerName: string;
      phone?: string;
      email?: string;
      requestedPlanId?: PlanId;
    }) => {
      const companyName = input.companyName.trim();
      const ownerName = input.ownerName.trim();
      if (!companyName || !ownerName) return;
      const now = todayISO();
      const requestedPlan = getPlanById(input.requestedPlanId ?? PlanId.START);
      // Strictly NO admin promotion and NO automatic operational access
      const newCompany: Company = {
        ...DEFAULT_COMPANY,
        id: generateId('cmp'),
        name: companyName,
        tradeName: companyName,
        ownerName,
        ownerRole: 'Responsável',
        phone: input.phone?.trim() || '',
        email: input.email?.trim() || '',
        goldRef24kPerGram: 0,
        minMarginPct: null,
        financialGoals: { ...EMPTY_FINANCIAL_GOALS },
        planId: requestedPlan.id,
        accountStatus: AccountStatus.PENDING,
        activationDate: null,
        expirationDate: null,
        demoDurationDays: null,
        createdAt: now,
      };
      setCompanies((prev) => [...prev, newCompany]);
      setActivationRequests((prev) => [
        {
          id: generateId('req'),
          companyId: newCompany.id,
          companyName,
          ownerName,
          contact: newCompany.phone || newCompany.email || '—',
          requestedPlanId: requestedPlan.id,
          priceKz: requestedPlan.priceKz,
          cycleDays: requestedPlan.cycleDays,
          status: 'pendente',
          createdAt: new Date().toISOString(),
          notes: 'Pedido inicial de acesso (novo registo)',
        },
        ...prev,
      ]);
      pushToast(
        'info',
        'Pedido de acesso criado',
        `${companyName} está Pendente de aprovação na administração.`
      );
    },
    [pushToast]
  );

  // Admin panel ("Clientes e Acessos") frontend-only actions
  const adminActivateSubscription = useCallback(
    (companyId: string, planId: PlanId, durationDays = 30, requestId?: string) => {
      const today = todayISO();
      const exp = addDaysToISO(today, durationDays);
      setCompanies((prev) =>
        prev.map((c) =>
          c.id === companyId
            ? {
                ...c,
                planId,
                accountStatus: AccountStatus.ACTIVE,
                activationDate: today,
                expirationDate: exp,
                demoDurationDays: null,
              }
            : c
        )
      );
      if (requestId) {
        setActivationRequests((prev) =>
          prev.map((r) =>
            r.id === requestId
              ? { ...r, status: 'confirmado', resolvedAt: new Date().toISOString() }
              : r
          )
        );
      }
      const plan = getPlanById(planId);
      pushToast('success', 'Subscrição activada', `Plano ${plan.name} activo por ${durationDays} dias.`);
    },
    [pushToast]
  );

  const adminApproveAccess = useCallback(
    (companyId: string, planId: PlanId, durationDays = 30) => {
      adminActivateSubscription(companyId, planId, durationDays);
    },
    [adminActivateSubscription]
  );

  const adminRejectAccess = useCallback(
    (companyId: string) => {
      setCompanies((prev) =>
        prev.map((c) =>
          c.id === companyId
            ? {
                ...c,
                accountStatus: AccountStatus.REJECTED,
                expirationDate: null,
                demoDurationDays: null,
              }
            : c
        )
      );
      pushToast('info', 'Acesso recusado', 'O estado da empresa foi alterado para Recusado.');
    },
    [pushToast]
  );

  const adminGrantDemo = useCallback(
    (companyId: string, planId: PlanId, durationDays: number) => {
      const days = Math.max(1, Math.min(90, Math.round(durationDays)));
      const today = todayISO();
      const exp = addDaysToISO(today, days);
      setCompanies((prev) =>
        prev.map((c) =>
          c.id === companyId
            ? {
                ...c,
                planId,
                accountStatus: AccountStatus.DEMO,
                activationDate: today,
                expirationDate: exp,
                demoDurationDays: days,
              }
            : c
        )
      );
      pushToast(
        'success',
        'Demonstração autorizada',
        `Acesso temporário no plano ${getPlanById(planId).name} por ${days} dia(s).`
      );
    },
    [pushToast]
  );

  const adminRenewSubscription = useCallback(
    (companyId: string, days = 30) => {
      const today = todayISO();
      setCompanies((prev) =>
        prev.map((c) => {
          if (c.id !== companyId) return c;
          const baseDate =
            c.expirationDate && c.expirationDate > today ? c.expirationDate : today;
          return {
            ...c,
            accountStatus: AccountStatus.ACTIVE,
            activationDate: c.activationDate ?? today,
            expirationDate: addDaysToISO(baseDate, days),
            demoDurationDays: null,
          };
        })
      );
      pushToast('success', 'Subscrição renovada', `Prazo prolongado em +${days} dias.`);
    },
    [pushToast]
  );

  const adminChangeCompanyPlan = useCallback(
    (companyId: string, planId: PlanId) => {
      setCompanies((prev) =>
        prev.map((c) => (c.id === companyId ? { ...c, planId } : c))
      );
      pushToast('success', 'Plano alterado', `Plano atribuído: ${getPlanById(planId).name}.`);
    },
    [pushToast]
  );

  const adminSuspendCompany = useCallback(
    (companyId: string) => {
      setCompanies((prev) =>
        prev.map((c) =>
          c.id === companyId ? { ...c, accountStatus: AccountStatus.SUSPENDED } : c
        )
      );
      pushToast('info', 'Conta suspensa', 'O acesso operacional da empresa foi suspenso.');
    },
    [pushToast]
  );

  const adminReactivateCompany = useCallback(
    (companyId: string) => {
      const today = todayISO();
      setCompanies((prev) =>
        prev.map((c) => {
          if (c.id !== companyId) return c;
          const isExpired = Boolean(c.expirationDate && c.expirationDate < today);
          return {
            ...c,
            accountStatus: isExpired ? AccountStatus.EXPIRED : AccountStatus.ACTIVE,
          };
        })
      );
      pushToast('success', 'Conta reactivada', 'Estado actualizado conforme a data de expiração.');
    },
    [pushToast]
  );

  const adminRejectActivationRequest = useCallback(
    (requestId: string) => {
      setActivationRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? { ...r, status: 'recusado', resolvedAt: new Date().toISOString() }
            : r
        )
      );
      pushToast('info', 'Pedido recusado', 'O pedido de activação foi marcado como recusado.');
    },
    [pushToast]
  );

  const updateCommercialSettings = useCallback(
    (next: CommercialSettings): { ok: boolean; error?: string } => {
      const rawNumber = next.whatsapp.officialNumber.trim();
      const digits = normalizeWhatsAppNumber(rawNumber);

      if (next.whatsapp.active || rawNumber.length > 0) {
        const check = validateWhatsAppNumber(rawNumber);
        if (!check.valid) {
          pushToast('error', 'Número de WhatsApp inválido', check.error);
          return { ok: false, error: check.error };
        }
      }

      const sanitized: CommercialSettings = {
        whatsapp: {
          officialNumber: digits,
          active: next.whatsapp.active,
          defaultMessageTemplate: next.whatsapp.defaultMessageTemplate,
        },
        paymentMethods: {
          multicaixaExpress: {
            label: next.paymentMethods.multicaixaExpress.label.trim() || 'Multicaixa Express',
            phoneNumber: next.paymentMethods.multicaixaExpress.phoneNumber.trim(),
            accountHolder: next.paymentMethods.multicaixaExpress.accountHolder.trim(),
            instructions: next.paymentMethods.multicaixaExpress.instructions.trim(),
            active: next.paymentMethods.multicaixaExpress.active,
          },
          bankTransfer: {
            bankName: next.paymentMethods.bankTransfer.bankName.trim(),
            accountHolder: next.paymentMethods.bankTransfer.accountHolder.trim(),
            iban: next.paymentMethods.bankTransfer.iban.trim(),
            accountNumber: next.paymentMethods.bankTransfer.accountNumber.trim(),
            instructions: next.paymentMethods.bankTransfer.instructions.trim(),
            active: next.paymentMethods.bankTransfer.active,
          },
        },
      };

      setCommercialSettings(sanitized);
      pushToast(
        'success',
        'Configurações comerciais guardadas',
        'Os fluxos de contratação e envio pelo WhatsApp foram actualizados.'
      );
      return { ok: true };
    },
    [pushToast]
  );

  const updateActiveCompany = useCallback(
    (patch: Partial<Company>) => {
      setCompanies((prev) =>
        prev.map((c) => (c.id === activeCompany.id ? { ...c, ...patch } : c))
      );
    },
    [activeCompany.id]
  );

  const updateMinMarginPct = useCallback(
    (value: number | null) => {
      const sanitized =
        value === null || !Number.isFinite(value) || value <= 0
          ? null
          : Math.min(99, Math.round(value * 100) / 100);
      setCompanies((prev) =>
        prev.map((c) => (c.id === activeCompany.id ? { ...c, minMarginPct: sanitized } : c))
      );
      pushToast(
        'success',
        sanitized === null ? 'Margem mínima removida' : 'Margem mínima actualizada',
        sanitized === null
          ? 'Os alertas de margem mínima foram desactivados.'
          : `Alertas configurados para margens inferiores a ${formatPct(sanitized)}.`
      );
    },
    [activeCompany.id, pushToast]
  );

  const updateFinancialGoals = useCallback(
    (patch: Partial<FinancialGoals>) => {
      setCompanies((prev) =>
        prev.map((c) =>
          c.id === activeCompany.id
            ? { ...c, financialGoals: { ...c.financialGoals, ...patch } }
            : c
        )
      );
      pushToast('success', 'Metas financeiras guardadas', 'O progresso foi recalculado com os dados actuais.');
    },
    [activeCompany.id, pushToast]
  );

  // Scoped datasets
  const products = useMemo(
    () => allProducts.filter((p) => p.companyId === activeCompany.id),
    [allProducts, activeCompany.id]
  );
  const sales = useMemo(
    () =>
      allSales
        .filter((s) => s.companyId === activeCompany.id)
        .sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1)),
    [allSales, activeCompany.id]
  );
  const activeSales = useMemo(
    () => sales.filter((s) => s.status !== SaleStatus.CANCELLED),
    [sales]
  );
  const expenses = useMemo(
    () => allExpenses.filter((e) => e.companyId === activeCompany.id),
    [allExpenses, activeCompany.id]
  );
  const calculations = useMemo(
    () => allCalculations.filter((c) => c.companyId === activeCompany.id),
    [allCalculations, activeCompany.id]
  );
  const jewelryRecords = useMemo(
    () => allJewelryRecords.filter((j) => j.companyId === activeCompany.id),
    [allJewelryRecords, activeCompany.id]
  );
  const history = useMemo(
    () =>
      allHistory
        .filter((h) => h.companyId === activeCompany.id)
        .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)),
    [allHistory, activeCompany.id]
  );

  // Per-product sales performance strictly derived from active (non-cancelled) sales.
  // Allocates sale-level discount proportionally across items so sum(item revenue) === sale.totalRevenue.
  const productSalesStats = useMemo<Record<string, ProductSalesStat>>(() => {
    const map: Record<string, ProductSalesStat> = {};
    for (const sale of activeSales) {
      const discountRatio = sale.subtotal > 0 ? sale.totalRevenue / sale.subtotal : 1;
      for (const item of sale.items) {
        const lineRevenue = item.unitPrice * item.quantity * discountRatio;
        const lineCost = item.unitCost * item.quantity;
        const existing = map[item.productId] ?? {
          quantitySold: 0,
          revenue: 0,
          cost: 0,
          profit: 0,
        };
        existing.quantitySold += item.quantity;
        existing.revenue += lineRevenue;
        existing.cost += lineCost;
        existing.profit += lineRevenue - lineCost;
        map[item.productId] = existing;
      }
    }
    return map;
  }, [activeSales]);

  // Mathematically rigorous totals — strictly single source of truth from activeSales + expenses
  const totals = useMemo(() => {
    const totalRevenue = activeSales.reduce((sum, s) => sum + s.totalRevenue, 0);
    const totalProductCosts = activeSales.reduce((sum, s) => sum + s.totalCost, 0);
    const totalCashReceived = activeSales.reduce((sum, s) => sum + s.amountReceived, 0);
    const totalReceivable = activeSales.reduce((sum, s) => sum + s.amountDue, 0);
    const pendingSalesCount = activeSales.filter(
      (s) => s.status === SaleStatus.PENDING || s.status === SaleStatus.PARTIAL
    ).length;
    const totalUnitsSold = activeSales.reduce((sum, s) => sum + s.totalQuantity, 0);

    const totalDirectExpenses = expenses
      .filter((e) => e.type === ExpenseType.DIRECT)
      .reduce((sum, e) => sum + e.amount, 0);
    const totalOperationalExpenses = expenses
      .filter((e) => e.type === ExpenseType.OPERATIONAL)
      .reduce((sum, e) => sum + e.amount, 0);

    const totalDirectCosts = totalProductCosts + totalDirectExpenses;
    const grossProfit = totalRevenue - totalDirectCosts;
    const grossMarginPct = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;
    const estimatedNetProfit = grossProfit - totalOperationalExpenses;
    const netMarginPct = totalRevenue > 0 ? (estimatedNetProfit / totalRevenue) * 100 : 0;

    return {
      totalRevenue,
      totalProductCosts,
      totalDirectExpenses,
      totalOperationalExpenses,
      totalDirectCosts,
      grossProfit,
      grossMarginPct,
      estimatedNetProfit,
      netMarginPct,
      totalCashReceived,
      totalReceivable,
      pendingSalesCount,
      totalUnitsSold,
    };
  }, [activeSales, expenses]);

  // Single reactive Financial Intelligence calculation shared across Dashboard, Layout & IntelligenceView
  const canAccessFeature = useCallback(
    (feature: FeatureKey) => canAccessPlanFeature(activeCompany.planId, feature),
    [activeCompany.planId]
  );

  const activeCompanyHasOperationalAccess = useMemo(
    () => hasOperationalAccess(activeCompany.accountStatus),
    [activeCompany.accountStatus]
  );

  const intelligence = useMemo(
    () =>
      computeFinancialIntelligence({
        products,
        activeSales,
        expenses,
        productSalesStats,
        minMarginPct: activeCompany.minMarginPct,
        goals: activeCompany.financialGoals,
        currency: activeCompany.currency,
      }),
    [
      products,
      activeSales,
      expenses,
      productSalesStats,
      activeCompany.minMarginPct,
      activeCompany.financialGoals,
      activeCompany.currency,
    ]
  );

  const appendHistory = useCallback(
    (entry: Omit<HistoryEntry, 'id' | 'companyId' | 'timestamp'>) => {
      setAllHistory((prev) => [
        {
          ...entry,
          id: generateId('his'),
          companyId: activeCompany.id,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
    },
    [activeCompany.id]
  );

  // Products CRUD
  const addProduct = useCallback(
    (input: Omit<Product, 'id' | 'companyId' | 'updatedAt'>) => {
      const nowIso = new Date().toISOString();
      const newProd: Product = {
        ...input,
        id: generateId('prd'),
        companyId: activeCompany.id,
        updatedAt: nowIso,
      };
      setAllProducts((prev) => [newProd, ...prev]);

      const m = calcProductMetrics(newProd.unitCost, newProd.salePrice);
      appendHistory({
        type: HistoryEntryType.PRODUCT,
        title: `Novo produto adicionado: ${newProd.name}`,
        summary: `Custo ${formatCurrency(newProd.unitCost, activeCompany.currency)} · Venda ${formatCurrency(newProd.salePrice, activeCompany.currency)} · Margem ${formatPct(m.marginPct)}`,
        amount: newProd.salePrice,
        category: newProd.category,
        date: newProd.createdAt || todayISO(),
        details: {
          Nome: newProd.name,
          Tipo: newProd.type,
          Categoria: newProd.category,
          'Custo Unitário': formatCurrency(newProd.unitCost, activeCompany.currency),
          'Preço de Venda': formatCurrency(newProd.salePrice, activeCompany.currency),
          'Lucro Unitário': formatCurrency(m.unitProfit, activeCompany.currency),
          Margem: formatPct(m.marginPct),
          Markup: formatPct(m.markupPct),
        },
      });
      pushNotification(
        'Produto registado',
        `${newProd.name} adicionado com margem de ${formatPct(m.marginPct)}.`,
        'products'
      );
      pushToast('success', 'Produto guardado', `${newProd.name} adicionado ao catálogo.`);
    },
    [activeCompany.currency, activeCompany.id, appendHistory, pushNotification, pushToast]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Omit<Product, 'id' | 'companyId'>>) => {
      let updatedName = '';
      setAllProducts((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          const next = { ...p, ...patch, updatedAt: new Date().toISOString() };
          updatedName = next.name;
          return next;
        })
      );
      if (updatedName) {
        appendHistory({
          type: HistoryEntryType.PRODUCT,
          title: `Produto actualizado: ${updatedName}`,
          summary: 'Dados de custo ou preço registado actualizados (vendas anteriores preservam o histórico).',
          category: patch.category ?? 'Produtos',
          date: todayISO(),
          details: {
            Produto: updatedName,
            Acção: 'Actualização de catálogo',
          },
        });
        pushToast('success', 'Produto actualizado', updatedName);
      }
    },
    [appendHistory, pushToast]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      const target = allProducts.find((p) => p.id === id);
      setAllProducts((prev) => prev.filter((p) => p.id !== id));
      if (target) {
        appendHistory({
          type: HistoryEntryType.PRODUCT,
          title: `Produto eliminado: ${target.name}`,
          summary: 'Removido do catálogo. Vendas já registadas mantêm os seus valores originais.',
          category: target.category,
          date: todayISO(),
          details: {
            Produto: target.name,
            Acção: 'Eliminação do catálogo',
          },
        });
        pushToast('info', 'Produto eliminado', target.name);
      }
    },
    [allProducts, appendHistory, pushToast]
  );

  // Sales CRUD
  const addSale = useCallback(
    (input: SaleInput) => {
      const maxSeq = allSales
        .filter((s) => s.companyId === activeCompany.id)
        .reduce((max, s) => {
          const match = /^VND-(\d+)$/.exec(s.code);
          return match ? Math.max(max, Number(match[1])) : max;
        }, 0);
      const code = `VND-${String(maxSeq + 1).padStart(3, '0')}`;
      const computed = calculateSaleTotals(
        input.items,
        input.discountType,
        input.discountInput,
        input.status,
        input.amountReceived
      );
      const nowIso = new Date().toISOString();
      const newSale: Sale = {
        id: generateId('vnd'),
        companyId: activeCompany.id,
        code,
        date: input.date || todayISO(),
        clientName: input.clientName?.trim() || undefined,
        items: input.items,
        subtotal: computed.subtotal,
        discountType: input.discountType,
        discountInput: input.discountInput,
        discountAmount: computed.discountAmount,
        totalRevenue: computed.totalRevenue,
        totalCost: computed.totalCost,
        totalQuantity: computed.totalQuantity,
        grossProfit: computed.grossProfit,
        marginPct: computed.marginPct,
        paymentMethod: input.paymentMethod,
        status: input.status,
        amountReceived: computed.amountReceived,
        amountDue: computed.amountDue,
        notes: input.notes?.trim() || undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setAllSales((prev) => [newSale, ...prev]);

      appendHistory({
        type: HistoryEntryType.SALE,
        title: `Venda registada: ${newSale.code} (${newSale.status})`,
        summary: `${newSale.clientName || 'Cliente não identificado'} · ${newSale.totalQuantity} un. · ${newSale.paymentMethod}`,
        amount: newSale.totalRevenue,
        category: 'Vendas',
        date: newSale.date,
        details: {
          Código: newSale.code,
          Cliente: newSale.clientName || 'Não identificado',
          Artigos: `${newSale.items.length} linha(s) / ${newSale.totalQuantity} un.`,
          Subtotal: formatCurrency(newSale.subtotal, activeCompany.currency),
          Desconto: formatCurrency(newSale.discountAmount, activeCompany.currency),
          'Receita Total': formatCurrency(newSale.totalRevenue, activeCompany.currency),
          'Custo dos Produtos': formatCurrency(newSale.totalCost, activeCompany.currency),
          'Lucro Bruto': formatCurrency(newSale.grossProfit, activeCompany.currency),
          Margem: formatPct(newSale.marginPct),
          Estado: newSale.status,
          Método: newSale.paymentMethod,
          'Dinheiro Recebido': formatCurrency(newSale.amountReceived, activeCompany.currency),
          'Por Receber': formatCurrency(newSale.amountDue, activeCompany.currency),
        },
      });
      pushNotification(
        `Venda ${newSale.code} registada`,
        `${formatCurrency(newSale.totalRevenue, activeCompany.currency)} · ${newSale.status}.`,
        'sales'
      );
      pushToast(
        'success',
        `Venda ${newSale.code} registada`,
        `Total: ${formatCurrency(newSale.totalRevenue, activeCompany.currency)} · Lucro bruto: ${formatCurrency(newSale.grossProfit, activeCompany.currency)}`
      );
    },
    [activeCompany.currency, activeCompany.id, allSales, appendHistory, pushNotification, pushToast]
  );

  const updateSale = useCallback(
    (id: string, input: SaleInput) => {
      const target = allSales.find((s) => s.id === id);
      if (!target) return;

      const computed = calculateSaleTotals(
        input.items,
        input.discountType,
        input.discountInput,
        input.status,
        input.amountReceived
      );
      const updatedSale: Sale = {
        ...target,
        date: input.date || target.date,
        clientName: input.clientName?.trim() || undefined,
        items: input.items,
        subtotal: computed.subtotal,
        discountType: input.discountType,
        discountInput: input.discountInput,
        discountAmount: computed.discountAmount,
        totalRevenue: computed.totalRevenue,
        totalCost: computed.totalCost,
        totalQuantity: computed.totalQuantity,
        grossProfit: computed.grossProfit,
        marginPct: computed.marginPct,
        paymentMethod: input.paymentMethod,
        status: input.status,
        amountReceived: computed.amountReceived,
        amountDue: computed.amountDue,
        notes: input.notes?.trim() || undefined,
        updatedAt: new Date().toISOString(),
        cancelledAt: undefined,
      };

      setAllSales((prev) => prev.map((s) => (s.id === id ? updatedSale : s)));
      appendHistory({
        type: HistoryEntryType.SALE,
        title: `Venda actualizada: ${updatedSale.code} (${updatedSale.status})`,
        summary: `Total ${formatCurrency(updatedSale.totalRevenue, activeCompany.currency)} · Recebido ${formatCurrency(updatedSale.amountReceived, activeCompany.currency)}`,
        amount: updatedSale.totalRevenue,
        category: 'Vendas',
        date: updatedSale.date,
        details: {
          Código: updatedSale.code,
          Cliente: updatedSale.clientName || 'Não identificado',
          'Receita Total': formatCurrency(updatedSale.totalRevenue, activeCompany.currency),
          'Lucro Bruto': formatCurrency(updatedSale.grossProfit, activeCompany.currency),
          Estado: updatedSale.status,
          'Dinheiro Recebido': formatCurrency(updatedSale.amountReceived, activeCompany.currency),
          'Por Receber': formatCurrency(updatedSale.amountDue, activeCompany.currency),
        },
      });
      pushToast('success', `Venda ${updatedSale.code} actualizada`, 'Indicadores recalculados.');
    },
    [activeCompany.currency, allSales, appendHistory, pushToast]
  );

  const cancelSale = useCallback(
    (id: string) => {
      const target = allSales.find((s) => s.id === id);
      if (!target || target.status === SaleStatus.CANCELLED) return;
      const nowIso = new Date().toISOString();
      setAllSales((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...s,
                status: SaleStatus.CANCELLED,
                amountReceived: 0,
                amountDue: 0,
                cancelledAt: nowIso,
                updatedAt: nowIso,
              }
            : s
        )
      );
      appendHistory({
        type: HistoryEntryType.SALE,
        title: `Venda cancelada: ${target.code}`,
        summary: `Valor de ${formatCurrency(target.totalRevenue, activeCompany.currency)} removido dos indicadores financeiros.`,
        amount: target.totalRevenue,
        category: 'Vendas',
        date: todayISO(),
        details: {
          Código: target.code,
          Cliente: target.clientName || 'Não identificado',
          'Valor Original': formatCurrency(target.totalRevenue, activeCompany.currency),
          Acção: 'Cancelamento (excluída da receita, custos e recebimentos)',
        },
      });
      pushToast(
        'info',
        `Venda ${target.code} cancelada`,
        'Os totais financeiros foram actualizados.'
      );
    },
    [activeCompany.currency, allSales, appendHistory, pushToast]
  );

  const deleteSale = useCallback(
    (id: string) => {
      const target = allSales.find((s) => s.id === id);
      setAllSales((prev) => prev.filter((s) => s.id !== id));
      if (target) {
        appendHistory({
          type: HistoryEntryType.SALE,
          title: `Venda eliminada: ${target.code}`,
          summary: `Registo removido definitivamente desta sessão.`,
          amount: target.totalRevenue,
          category: 'Vendas',
          date: todayISO(),
          details: {
            Código: target.code,
            Acção: 'Eliminação definitiva',
          },
        });
        pushToast('info', `Venda ${target.code} eliminada`);
      }
    },
    [allSales, appendHistory, pushToast]
  );

  // Expenses CRUD
  const addExpense = useCallback(
    (input: Omit<Expense, 'id' | 'companyId' | 'createdAt'>) => {
      const newExp: Expense = {
        ...input,
        id: generateId('exp'),
        companyId: activeCompany.id,
        createdAt: new Date().toISOString(),
      };
      setAllExpenses((prev) => [newExp, ...prev]);
      appendHistory({
        type: HistoryEntryType.EXPENSE,
        title: `Despesa registada: ${newExp.category}`,
        summary: `${newExp.description} · ${newExp.type}`,
        amount: newExp.amount,
        category: newExp.category,
        date: newExp.date,
        details: {
          Descrição: newExp.description,
          Categoria: newExp.category,
          Classificação: newExp.type,
          Valor: formatCurrency(newExp.amount, activeCompany.currency),
          Data: newExp.date,
        },
      });
      pushNotification(
        'Despesa registada',
        `${newExp.description} (${formatCurrency(newExp.amount, activeCompany.currency)}).`,
        'expenses'
      );
      pushToast('success', 'Despesa registada', newExp.description);
    },
    [activeCompany.currency, activeCompany.id, appendHistory, pushNotification, pushToast]
  );

  const updateExpense = useCallback(
    (id: string, patch: Partial<Omit<Expense, 'id' | 'companyId'>>) => {
      let label = '';
      setAllExpenses((prev) =>
        prev.map((e) => {
          if (e.id !== id) return e;
          const next = { ...e, ...patch };
          label = next.description;
          return next;
        })
      );
      if (label) {
        pushToast('success', 'Despesa actualizada', label);
      }
    },
    [pushToast]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      const target = allExpenses.find((e) => e.id === id);
      setAllExpenses((prev) => prev.filter((e) => e.id !== id));
      if (target) {
        appendHistory({
          type: HistoryEntryType.EXPENSE,
          title: `Despesa eliminada: ${target.category}`,
          summary: `${target.description} (${formatCurrency(target.amount, activeCompany.currency)})`,
          amount: target.amount,
          category: target.category,
          date: todayISO(),
          details: {
            Descrição: target.description,
            Acção: 'Eliminação',
          },
        });
        pushToast('info', 'Despesa eliminada', target.description);
      }
    },
    [activeCompany.currency, allExpenses, appendHistory, pushToast]
  );

  // Calculations
  const addCalculation = useCallback(
    (input: Omit<CalculationRecord, 'id' | 'companyId' | 'createdAt'>) => {
      const rec: CalculationRecord = {
        ...input,
        id: generateId('clc'),
        companyId: activeCompany.id,
        createdAt: new Date().toISOString(),
      };
      setAllCalculations((prev) => [rec, ...prev]);
      appendHistory({
        type: HistoryEntryType.CALCULATION,
        title: `Cálculo de rentabilidade realizado`,
        summary: `${rec.productName} · Margem ${formatPct(rec.marginPct)} · Markup ${formatPct(rec.markupPct)}`,
        amount: rec.salePrice,
        category: 'Cálculos',
        date: todayISO(),
        details: {
          Produto: rec.productName,
          'Custo Total': formatCurrency(rec.totalCost, activeCompany.currency),
          'Preço de Venda': formatCurrency(rec.salePrice, activeCompany.currency),
          'Lucro Bruto': formatCurrency(rec.grossProfit, activeCompany.currency),
          'Margem de Lucro': formatPct(rec.marginPct),
          Markup: formatPct(rec.markupPct),
          Multiplicador: `${rec.multiplier.toFixed(2).replace('.', ',')}x`,
        },
      });
      pushToast('success', 'Cálculo guardado no histórico', rec.productName);
    },
    [activeCompany.currency, activeCompany.id, appendHistory, pushToast]
  );

  const deleteCalculation = useCallback((id: string) => {
    setAllCalculations((prev) => prev.filter((c) => c.id !== id));
  }, []);

  // Jewelry records
  const addJewelryRecord = useCallback(
    (
      input:
        | Omit<JewelrySaleRecord, 'id' | 'companyId' | 'createdAt'>
        | Omit<JewelryBuyRecord, 'id' | 'companyId' | 'createdAt'>
    ) => {
      const rec = {
        ...input,
        id: generateId('jwl'),
        companyId: activeCompany.id,
        createdAt: new Date().toISOString(),
      } as JewelryRecord;
      setAllJewelryRecords((prev) => [rec, ...prev]);

      if (rec.mode === 'sale') {
        appendHistory({
          type: HistoryEntryType.JEWELRY_SALE,
          title: `Avaliação de ourivesaria: ${rec.pieceName}`,
          summary: `${rec.weightGrams.toFixed(2).replace('.', ',')} g · ${rec.karatLabel} · Margem ${formatPct(rec.marginPct)}`,
          amount: rec.salePrice,
          category: 'Ourivesaria',
          date: todayISO(),
          details: {
            Peça: rec.pieceName,
            Peso: `${rec.weightGrams.toFixed(2).replace('.', ',')} g`,
            Quilatagem: rec.karatLabel,
            Pureza: formatPct(rec.purity * 100, 2),
            'Ref. Ouro 24K/g': formatCurrency(rec.goldRef24k, activeCompany.currency),
            'Valor do Metal': formatCurrency(rec.metalValue, activeCompany.currency),
            'Custo Total': formatCurrency(rec.totalCost, activeCompany.currency),
            'Preço de Venda': formatCurrency(rec.salePrice, activeCompany.currency),
            'Lucro Estimado': formatCurrency(rec.estimatedProfit, activeCompany.currency),
            Margem: formatPct(rec.marginPct),
          },
        });
      } else {
        appendHistory({
          type: HistoryEntryType.JEWELRY_BUY,
          title: `Compra de ouro usado: ${rec.itemName}`,
          summary: `${rec.weightGrams.toFixed(2).replace('.', ',')} g · ${rec.karatLabel} · Máx. ${formatCurrency(rec.maxRecommendedPurchase, activeCompany.currency)}`,
          amount: rec.proposedClientValue,
          category: 'Ourivesaria',
          date: todayISO(),
          details: {
            Lote: rec.itemName,
            Peso: `${rec.weightGrams.toFixed(2).replace('.', ',')} g`,
            Quilatagem: rec.karatLabel,
            Pureza: formatPct(rec.purity * 100, 2),
            'Ref. Ouro 24K/g': formatCurrency(rec.goldRef24k, activeCompany.currency),
            'Valor do Metal': formatCurrency(rec.estimatedMetalValue, activeCompany.currency),
            'Desconto Aplicado': formatPct(rec.discountPct),
            'Máximo Recomendado': formatCurrency(rec.maxRecommendedPurchase, activeCompany.currency),
            'Valor Proposto': formatCurrency(rec.proposedClientValue, activeCompany.currency),
            'Diferença Estimada': formatCurrency(rec.estimatedSpread, activeCompany.currency),
          },
        });
      }
      pushToast('success', 'Registo de ourivesaria guardado', 'Adicionado ao histórico temporário.');
    },
    [activeCompany.currency, activeCompany.id, appendHistory, pushToast]
  );

  const logReportExport = useCallback(
    (format: 'CSV' | 'PDF', periodLabel: string) => {
      appendHistory({
        type: HistoryEntryType.REPORT,
        title: `Relatório exportado (${format})`,
        summary: `Período: ${periodLabel} · Receita ${formatCurrency(totals.totalRevenue, activeCompany.currency)}`,
        amount: totals.grossProfit,
        category: 'Relatórios',
        date: todayISO(),
        details: {
          Formato: format,
          Período: periodLabel,
          Receita: formatCurrency(totals.totalRevenue, activeCompany.currency),
          'Dinheiro Recebido': formatCurrency(totals.totalCashReceived, activeCompany.currency),
          'Por Receber': formatCurrency(totals.totalReceivable, activeCompany.currency),
          'Lucro Bruto': formatCurrency(totals.grossProfit, activeCompany.currency),
          'Lucro Líquido Estimado': formatCurrency(totals.estimatedNetProfit, activeCompany.currency),
        },
      });
      pushNotification(
        `Relatório ${format} gerado`,
        `Exportação concluída para o período: ${periodLabel}.`,
        'reports'
      );
      pushToast('success', `Relatório ${format} exportado`, periodLabel);
    },
    [activeCompany.currency, appendHistory, pushNotification, pushToast, totals]
  );

  const loadDemoData = useCallback(() => {
    const demo = buildDemoDataset(activeCompany.id);
    setAllProducts((prev) => [
      ...prev.filter((p) => p.companyId !== activeCompany.id),
      ...demo.products,
    ]);
    setAllSales((prev) => [
      ...prev.filter((s) => s.companyId !== activeCompany.id),
      ...demo.sales,
    ]);
    setAllExpenses((prev) => [
      ...prev.filter((e) => e.companyId !== activeCompany.id),
      ...demo.expenses,
    ]);
    setAllCalculations((prev) => [
      ...prev.filter((c) => c.companyId !== activeCompany.id),
      ...demo.calculations,
    ]);
    setAllJewelryRecords((prev) => [
      ...prev.filter((j) => j.companyId !== activeCompany.id),
      ...demo.jewelryRecords,
    ]);
    setAllHistory((prev) => [
      ...prev.filter((h) => h.companyId !== activeCompany.id),
      ...demo.history,
    ]);
    setDemoCompanyIds((prev) => ({ ...prev, [activeCompany.id]: true }));
    pushNotification(
      'Dados de exemplo carregados',
      'Inclui produtos, vendas (pagas, parcial e pendente) e despesas temporárias.',
      'sales'
    );
    pushToast(
      'info',
      'Dados de exemplo carregados',
      'Valores temporários para demonstração. Não substituem dados reais.'
    );
  }, [activeCompany.id, pushNotification, pushToast]);

  const clearCompanyData = useCallback(() => {
    setAllProducts((prev) => prev.filter((p) => p.companyId !== activeCompany.id));
    setAllSales((prev) => prev.filter((s) => s.companyId !== activeCompany.id));
    setAllExpenses((prev) => prev.filter((e) => e.companyId !== activeCompany.id));
    setAllCalculations((prev) => prev.filter((c) => c.companyId !== activeCompany.id));
    setAllJewelryRecords((prev) => prev.filter((j) => j.companyId !== activeCompany.id));
    setAllHistory((prev) => prev.filter((h) => h.companyId !== activeCompany.id));
    setDemoCompanyIds((prev) => ({ ...prev, [activeCompany.id]: false }));
    pushToast('info', 'Dados limpos', 'A empresa está novamente com registos vazios.');
  }, [activeCompany.id, pushToast]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const submitSupportTicket = useCallback(
    (subject: string, category: string, message: string) => {
      const ticket: SupportTicket = {
        id: generateId('tkt'),
        subject,
        category,
        message,
        createdAt: new Date().toISOString(),
        status: 'Registado nesta sessão',
      };
      setSupportTickets((prev) => [ticket, ...prev]);
      pushToast('success', 'Pedido registado', 'A sua mensagem foi registada nesta sessão.');
    },
    [pushToast]
  );

  const value: AppContextValue = {
    activeSection,
    setActiveSection,
    theme,
    toggleTheme,
    mobileMenuOpen,
    setMobileMenuOpen,
    tutorialOpen,
    setTutorialOpen,
    companies,
    activeCompanyId,
    activeCompany,
    selectCompany,
    addCompany,
    updateActiveCompany,
    products,
    sales,
    activeSales,
    expenses,
    calculations,
    jewelryRecords,
    history,
    hasDemoDataLoaded: Boolean(demoCompanyIds[activeCompany.id]),
    productSalesStats,
    ...totals,
    intelligence,
    updateMinMarginPct,
    updateFinancialGoals,
    activationRequests,
    checkoutPlanId,
    openPlanCheckout,
    closePlanCheckout,
    upgradePromptFeature,
    openUpgradePrompt,
    closeUpgradePrompt,
    canAccessFeature,
    activeCompanyHasOperationalAccess,
    createActivationRequest,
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
    commercialSettings,
    updateCommercialSettings,
    addProduct,
    updateProduct,
    deleteProduct,
    addSale,
    updateSale,
    cancelSale,
    deleteSale,
    addExpense,
    updateExpense,
    deleteExpense,
    addCalculation,
    deleteCalculation,
    addJewelryRecord,
    logReportExport,
    loadDemoData,
    clearCompanyData,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    markNotificationRead,
    supportTickets,
    submitSupportTicket,
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp deve ser utilizado dentro de AppProvider');
  }
  return ctx;
}
