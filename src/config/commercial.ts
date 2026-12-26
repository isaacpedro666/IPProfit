/**
 * Centralised Commercial, Subscription Plans, WhatsApp Checkout & Access Control Config
 * for IP PROFIT (IP DIGITAL AO).
 *
 * IMPORTANT:
 * - Frontend-only structural preparation for future Supabase backend integration.
 * - No fake WhatsApp number, no fake IBAN, no fake bank references, no fake authentication.
 */

export const PRIMARY_ADMIN_EMAIL = 'ip9481515@gmail.com';

export enum PlanId {
  START = 'start',
  BUSINESS = 'business',
  ENTERPRISE = 'enterprise',
}

export enum AccountStatus {
  PENDING = 'Pendente',
  DEMO = 'Demonstração',
  ACTIVE = 'Activo',
  EXPIRED = 'Expirado',
  SUSPENDED = 'Suspenso',
  REJECTED = 'Recusado',
}

export type FeatureKey =
  | 'dashboard_core'
  | 'products'
  | 'sales'
  | 'expenses'
  | 'calculator'
  | 'history_basic'
  | 'indicators_essential'
  | 'alerts_essential'
  | 'reports_advanced'
  | 'export_csv'
  | 'intelligence_full'
  | 'intelligence_comparison'
  | 'intelligence_goals'
  | 'intelligence_advanced_analysis'
  | 'jewelry_mode'
  | 'export_pdf'
  | 'specialized_profitability'
  | 'priority_support';

export interface CommercialPlan {
  id: PlanId;
  name: string;
  priceKz: number;
  cycleDays: number;
  rank: number;
  badge?: string;
  tagline: string;
  audience: string;
  highlighted?: boolean;
  recommended?: boolean;
  differenceNote?: string;
  includesFromPrevious?: string;
  includedFeatures: string[];
  excludedFeatures: string[];
}

export const COMMERCIAL_PLANS: CommercialPlan[] = [
  {
    id: PlanId.START,
    name: 'START',
    priceKz: 7000,
    cycleDays: 30,
    rank: 1,
    tagline: 'Base financeira essencial para organizar o negócio',
    audience: 'Ideal para pequenos comerciantes e negócios em fase inicial.',
    includedFeatures: [
      'Dashboard financeiro',
      'Gestão de produtos e serviços',
      'Registo e acompanhamento de vendas',
      'Gestão de despesas',
      'Calculadora financeira',
      'Histórico básico',
      'Indicadores financeiros essenciais',
      'Alertas essenciais de rentabilidade',
    ],
    excludedFeatures: [
      'Relatórios financeiros avançados e exportação CSV',
      'IP PROFIT INTELLIGENCE completo',
      'Comparação de desempenho mensal',
      'Gestão de metas financeiras',
      'Análise avançada de produtos e despesas',
      'Modo Ourivesaria completo',
      'Exportação PDF',
      'Suporte prioritário',
    ],
  },
  {
    id: PlanId.BUSINESS,
    name: 'BUSINESS',
    priceKz: 12000,
    cycleDays: 30,
    rank: 2,
    badge: 'Melhor equilíbrio',
    tagline: 'Melhor equilíbrio entre preço e funcionalidades',
    audience: 'Para PMEs que precisam de inteligência financeira e controlo mensal.',
    highlighted: true,
    includesFromPrevious: 'Inclui tudo do plano START, mais:',
    includedFeatures: [
      'Relatórios financeiros avançados',
      'Exportação CSV',
      'IP PROFIT INTELLIGENCE completo',
      'Alertas e recomendações avançadas',
      'Comparação de desempenho mensal',
      'Gestão de metas financeiras',
      'Análise avançada de produtos e despesas',
    ],
    excludedFeatures: [
      'Modo Ourivesaria completo',
      'Exportação PDF',
      'Análises especializadas de rentabilidade',
      'Experiência completa do IP PROFIT',
      'Suporte prioritário',
    ],
  },
  {
    id: PlanId.ENTERPRISE,
    name: 'ENTERPRISE',
    priceKz: 15000,
    cycleDays: 30,
    rank: 3,
    badge: 'Recomendado',
    tagline: 'Experiência completa do IP PROFIT sem limites funcionais',
    audience: 'Para empresas exigentes e ourivesarias que pretendem o conjunto completo.',
    recommended: true,
    differenceNote: 'Apenas +3.000 Kz acima do BUSINESS',
    includesFromPrevious: 'Inclui tudo do plano BUSINESS, mais:',
    includedFeatures: [
      'Modo Ourivesaria completo',
      'Exportação CSV e PDF',
      'Análises especializadas de rentabilidade',
      'Experiência completa do IP PROFIT',
      'Suporte prioritário',
    ],
    excludedFeatures: [],
  },
];

export const FEATURE_REQUIREMENTS: Record<
  FeatureKey,
  { label: string; minPlan: PlanId; benefit: string }
> = {
  dashboard_core: {
    label: 'Dashboard financeiro',
    minPlan: PlanId.START,
    benefit: 'Acompanhe os indicadores essenciais do seu negócio.',
  },
  products: {
    label: 'Gestão de produtos e serviços',
    minPlan: PlanId.START,
    benefit: 'Organize custos, preços e margens do catálogo.',
  },
  sales: {
    label: 'Registo e acompanhamento de vendas',
    minPlan: PlanId.START,
    benefit: 'Controle facturação, dinheiro recebido e pendentes.',
  },
  expenses: {
    label: 'Gestão de despesas',
    minPlan: PlanId.START,
    benefit: 'Separe despesas directas e operacionais.',
  },
  calculator: {
    label: 'Calculadora financeira',
    minPlan: PlanId.START,
    benefit: 'Forme preços correctamente com base em custos e margem.',
  },
  history_basic: {
    label: 'Histórico básico',
    minPlan: PlanId.START,
    benefit: 'Consulte o registo cronológico das operações.',
  },
  indicators_essential: {
    label: 'Indicadores financeiros essenciais',
    minPlan: PlanId.START,
    benefit: 'Receita, custo, lucro bruto e margem média.',
  },
  alerts_essential: {
    label: 'Alertas essenciais de rentabilidade',
    minPlan: PlanId.START,
    benefit: 'Identifique prejuízos imediatos e valores por receber.',
  },
  reports_advanced: {
    label: 'Relatórios financeiros avançados',
    minPlan: PlanId.BUSINESS,
    benefit: 'Analise lucro bruto vs líquido estimado por período e categoria.',
  },
  export_csv: {
    label: 'Exportação CSV',
    minPlan: PlanId.BUSINESS,
    benefit: 'Exporte vendas, produtos e despesas para Excel com um clique.',
  },
  intelligence_full: {
    label: 'IP PROFIT INTELLIGENCE completo',
    minPlan: PlanId.BUSINESS,
    benefit: 'Recomendações fundamentadas, alertas avançados e visão executiva.',
  },
  intelligence_comparison: {
    label: 'Comparação de desempenho mensal',
    minPlan: PlanId.BUSINESS,
    benefit: 'Compare o mês actual com o período equivalente do mês anterior.',
  },
  intelligence_goals: {
    label: 'Gestão de metas financeiras',
    minPlan: PlanId.BUSINESS,
    benefit: 'Defina metas mensais de receita, lucro e redução de despesas.',
  },
  intelligence_advanced_analysis: {
    label: 'Análise avançada de produtos e despesas',
    minPlan: PlanId.BUSINESS,
    benefit: 'Descubra os maiores contribuintes de lucro e aumentos de despesas.',
  },
  jewelry_mode: {
    label: 'Modo Ourivesaria completo',
    minPlan: PlanId.ENTERPRISE,
    benefit: 'Cálculo real de pureza por quilates, avaliação de peças e compra de ouro usado.',
  },
  export_pdf: {
    label: 'Exportação PDF',
    minPlan: PlanId.ENTERPRISE,
    benefit: 'Emita relatórios prontos para impressão e apresentação em PDF.',
  },
  specialized_profitability: {
    label: 'Análises especializadas de rentabilidade',
    minPlan: PlanId.ENTERPRISE,
    benefit: 'Acesso total às análises avançadas e especializadas do IP PROFIT.',
  },
  priority_support: {
    label: 'Suporte prioritário',
    minPlan: PlanId.ENTERPRISE,
    benefit: 'Atendimento prioritário pela equipa da IP DIGITAL AO.',
  },
};

export function getPlanById(planId: PlanId): CommercialPlan {
  return COMMERCIAL_PLANS.find((p) => p.id === planId) ?? COMMERCIAL_PLANS[0];
}

export function canAccessPlanFeature(planId: PlanId, feature: FeatureKey): boolean {
  const userPlan = getPlanById(planId);
  const reqPlan = getPlanById(FEATURE_REQUIREMENTS[feature].minPlan);
  return userPlan.rank >= reqPlan.rank;
}

export function getRequiredPlanForFeature(feature: FeatureKey): CommercialPlan {
  return getPlanById(FEATURE_REQUIREMENTS[feature].minPlan);
}

export function isOfficialAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
}

export function hasOperationalAccess(status: AccountStatus): boolean {
  return status === AccountStatus.ACTIVE || status === AccountStatus.DEMO;
}

// --- Dynamic Commercial Settings (centralised defaults, NO invented phone, IBAN or accounts) ---

export type CommercialPaymentMethodId = 'multicaixa_express' | 'bank_transfer';

export interface WhatsAppChannelConfig {
  officialNumber: string; // Digits with country code, e.g. 2449XXXXXXXX
  active: boolean;
  defaultMessageTemplate: string; // Supports {plano}, {valor}, {duracao}, {empresa}, {responsavel}, {metodo}
}

export interface MulticaixaExpressConfig {
  label: string;
  phoneNumber: string;
  accountHolder: string;
  instructions: string;
  active: boolean;
}

export interface BankTransferConfig {
  bankName: string;
  accountHolder: string;
  iban: string;
  accountNumber: string;
  instructions: string;
  active: boolean;
}

export interface CommercialSettings {
  whatsapp: WhatsAppChannelConfig;
  paymentMethods: {
    multicaixaExpress: MulticaixaExpressConfig;
    bankTransfer: BankTransferConfig;
  };
}

export const DEFAULT_WHATSAPP_TEMPLATE = [
  'Pedido de activação do IP PROFIT',
  'Plano escolhido: {plano}',
  'Valor correspondente: {valor}',
  'Duração: {duracao} dias',
  'Método de pagamento: {metodo}',
  'Nome da empresa: {empresa}',
  'Nome do responsável: {responsavel}',
  '',
  'Vou anexar manualmente o comprovativo de pagamento nesta conversa.',
].join('\n');

export const DEFAULT_COMMERCIAL_SETTINGS: CommercialSettings = {
  whatsapp: {
    officialNumber: '',
    active: false,
    defaultMessageTemplate: DEFAULT_WHATSAPP_TEMPLATE,
  },
  paymentMethods: {
    multicaixaExpress: {
      label: 'Multicaixa Express',
      phoneNumber: '',
      accountHolder: '',
      instructions: '',
      active: false,
    },
    bankTransfer: {
      bankName: '',
      accountHolder: '',
      iban: '',
      accountNumber: '',
      instructions: '',
      active: false,
    },
  },
};

export function normalizeWhatsAppNumber(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function validateWhatsAppNumber(raw: string): {
  valid: boolean;
  digits: string;
  error?: string;
} {
  const digits = normalizeWhatsAppNumber(raw);
  if (!digits) {
    return {
      valid: false,
      digits,
      error: 'Indique o número oficial de WhatsApp com indicativo internacional.',
    };
  }
  if (digits.length < 9 || digits.length > 15) {
    return {
      valid: false,
      digits,
      error: 'O número deve conter entre 9 e 15 dígitos, incluindo o indicativo internacional (ex.: 244...).',
    };
  }
  return { valid: true, digits };
}

export function isWhatsAppChannelReady(settings: CommercialSettings): boolean {
  if (!settings.whatsapp.active) return false;
  return validateWhatsAppNumber(settings.whatsapp.officialNumber).valid;
}

export function getActivePaymentMethods(settings: CommercialSettings): CommercialPaymentMethodId[] {
  const list: CommercialPaymentMethodId[] = [];
  if (settings.paymentMethods.multicaixaExpress.active) {
    list.push('multicaixa_express');
  }
  if (settings.paymentMethods.bankTransfer.active) {
    list.push('bank_transfer');
  }
  return list;
}

export function getPaymentMethodLabel(
  settings: CommercialSettings,
  methodId: CommercialPaymentMethodId | null
): string {
  if (methodId === 'multicaixa_express') {
    return settings.paymentMethods.multicaixaExpress.label.trim() || 'Multicaixa Express';
  }
  if (methodId === 'bank_transfer') {
    return 'Transferência bancária';
  }
  return 'Por definir';
}

export function formatKzAmount(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} Kz`;
}

export function buildWhatsAppActivationMessage(params: {
  settings: CommercialSettings;
  plan: CommercialPlan;
  companyName: string;
  ownerName: string;
  paymentMethodId: CommercialPaymentMethodId | null;
}): string {
  const template =
    params.settings.whatsapp.defaultMessageTemplate.trim() || DEFAULT_WHATSAPP_TEMPLATE;
  const company = params.companyName.trim() || '[Indicar nome da empresa]';
  const owner = params.ownerName.trim() || '[Indicar nome do responsável]';
  const methodLabel = getPaymentMethodLabel(params.settings, params.paymentMethodId);

  return template
    .replaceAll('{plano}', params.plan.name)
    .replaceAll('{valor}', formatKzAmount(params.plan.priceKz))
    .replaceAll('{duracao}', String(params.plan.cycleDays))
    .replaceAll('{empresa}', company)
    .replaceAll('{responsavel}', owner)
    .replaceAll('{metodo}', methodLabel);
}

export function buildWhatsAppUrl(
  settings: CommercialSettings,
  message: string
): string | null {
  if (!isWhatsAppChannelReady(settings)) return null;
  const { digits } = validateWhatsAppNumber(settings.whatsapp.officialNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

// --- Date helpers for subscriptions (timezone-safe YYYY-MM-DD) ---

export function addDaysToISO(isoDate: string, days: number): string {
  const base = isoDate ? new Date(`${isoDate.split('T')[0]}T12:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + days);
    return `${fallback.getFullYear()}-${String(fallback.getMonth() + 1).padStart(2, '0')}-${String(fallback.getDate()).padStart(2, '0')}`;
  }
  base.setDate(base.getDate() + Math.max(0, Math.round(days)));
  return `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`;
}

export function computeRemainingDays(expirationDate: string | null, referenceDate = new Date()): number | null {
  if (!expirationDate) return null;
  const exp = new Date(`${expirationDate.split('T')[0]}T23:59:59`);
  if (Number.isNaN(exp.getTime())) return null;
  const ref = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    12,
    0,
    0
  );
  const diffMs = exp.getTime() - ref.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}
