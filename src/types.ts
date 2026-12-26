import type { AccountStatus, PlanId } from './config/commercial';

export type NavSection =
  | 'dashboard'
  | 'intelligence'
  | 'sales'
  | 'products'
  | 'expenses'
  | 'calculator'
  | 'jewelry'
  | 'reports'
  | 'history'
  | 'plans'
  | 'admin'
  | 'settings'
  | 'support';

export enum ProductType {
  PRODUCT = 'Produto',
  SERVICE = 'Serviço',
  JEWELRY = 'Ourivesaria',
}

export enum ExpenseType {
  DIRECT = 'Directa',
  OPERATIONAL = 'Operacional',
}

export enum CurrencyCode {
  AOA = 'Kz',
  USD = 'USD',
  EUR = 'EUR',
  BRL = 'BRL',
}

export enum PaymentMethod {
  CASH = 'Dinheiro',
  TRANSFER = 'Transferência',
  MULTICAIXA_EXPRESS = 'Multicaixa Express',
  OTHER = 'Outro',
}

export enum SaleStatus {
  PAID = 'Paga',
  PARTIAL = 'Parcialmente paga',
  PENDING = 'Pendente',
  CANCELLED = 'Cancelada',
}

export enum HistoryEntryType {
  SALE = 'Venda',
  PRODUCT = 'Produto',
  EXPENSE = 'Despesa',
  CALCULATION = 'Cálculo',
  JEWELRY_SALE = 'Ourivesaria (Venda)',
  JEWELRY_BUY = 'Ourivesaria (Compra)',
  REPORT = 'Relatório',
}

export type ThemeMode = 'light' | 'dark';

export enum AlertSeverity {
  INFO = 'Informativo',
  WARNING = 'Atenção',
  CRITICAL = 'Crítico',
}

export interface FinancialGoals {
  revenueTarget: number | null;
  grossProfitTarget: number | null;
  netProfitTarget: number | null;
  expenseReductionPct: number | null;
}

export interface Company {
  id: string;
  name: string;
  tradeName: string;
  taxId: string;
  phone: string;
  email: string;
  address: string;
  logoDataUrl: string | null;
  currency: CurrencyCode;
  goldRef24kPerGram: number; // Strictly user-configured (0 means not configured yet)
  minMarginPct: number | null; // Strictly user-configured minimum margin % for alerts (null = not configured)
  financialGoals: FinancialGoals; // Strictly user-configured monthly goals (null = not configured)
  compactCharts: boolean;
  ownerName: string;
  ownerRole: string;
  // Commercial subscription & access control metadata (in-memory only until Supabase)
  planId: PlanId;
  accountStatus: AccountStatus;
  activationDate: string | null; // YYYY-MM-DD
  expirationDate: string | null; // YYYY-MM-DD
  demoDurationDays: number | null;
  createdAt: string; // YYYY-MM-DD
}

export interface ActivationRequest {
  id: string;
  companyId: string;
  companyName: string;
  ownerName: string;
  contact: string;
  requestedPlanId: PlanId;
  priceKz: number;
  cycleDays: number;
  status: 'pendente' | 'confirmado' | 'recusado';
  createdAt: string; // ISO string
  resolvedAt?: string; // ISO string
  notes?: string;
}

export interface Product {
  id: string;
  companyId: string;
  name: string;
  sku?: string;
  category: string;
  type: ProductType;
  unitCost: number;
  salePrice: number;
  createdAt: string; // YYYY-MM-DD
  updatedAt: string; // ISO string
  notes?: string;
}

export interface SaleItem {
  id: string;
  productId: string;
  productName: string;
  category: string;
  quantity: number;
  registeredUnitPrice: number;
  unitPrice: number;
  priceOverridden: boolean;
  unitCost: number;
}

export interface Sale {
  id: string;
  companyId: string;
  code: string;
  date: string; // YYYY-MM-DD
  clientName?: string;
  items: SaleItem[];
  subtotal: number;
  discountType: 'fixed' | 'percent';
  discountInput: number;
  discountAmount: number;
  totalRevenue: number; // subtotal - discountAmount
  totalCost: number; // sum(item.unitCost * item.quantity)
  totalQuantity: number; // sum(item.quantity)
  grossProfit: number; // totalRevenue - totalCost
  marginPct: number; // totalRevenue > 0 ? grossProfit / totalRevenue * 100 : 0
  paymentMethod: PaymentMethod;
  status: SaleStatus;
  amountReceived: number;
  amountDue: number;
  notes?: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  cancelledAt?: string; // ISO string
}

export interface Expense {
  id: string;
  companyId: string;
  description: string;
  category: string;
  type: ExpenseType;
  amount: number;
  date: string; // YYYY-MM-DD
  notes?: string;
  createdAt: string; // ISO string
}

export interface CalculationRecord {
  id: string;
  companyId: string;
  productName: string;
  acquisitionCost: number;
  transportCost: number;
  packagingCost: number;
  laborCost: number;
  otherDirectCosts: number;
  allocatedOverhead: number;
  totalCost: number;
  salePrice: number;
  grossProfit: number;
  marginPct: number;
  markupPct: number;
  multiplier: number;
  mode: 'margin' | 'price' | 'markup';
  createdAt: string; // ISO string
}

export interface JewelrySaleRecord {
  id: string;
  companyId: string;
  mode: 'sale';
  pieceName: string;
  weightGrams: number;
  karats: number;
  karatLabel: string;
  purity: number;
  goldRef24k: number;
  metalValue: number;
  stonesCost: number;
  laborCost: number;
  otherCosts: number;
  totalCost: number;
  salePrice: number;
  estimatedProfit: number;
  marginPct: number;
  markupPct: number;
  createdAt: string;
}

export interface JewelryBuyRecord {
  id: string;
  companyId: string;
  mode: 'buy';
  itemName: string;
  weightGrams: number;
  karats: number;
  karatLabel: string;
  purity: number;
  goldRef24k: number;
  discountPct: number;
  estimatedMetalValue: number;
  maxRecommendedPurchase: number;
  proposedClientValue: number;
  estimatedSpread: number;
  createdAt: string;
}

export type JewelryRecord = JewelrySaleRecord | JewelryBuyRecord;

export interface HistoryEntry {
  id: string;
  companyId: string;
  type: HistoryEntryType;
  title: string;
  summary: string;
  amount?: number;
  category?: string;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO string
  details: Record<string, string | number>;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  targetSection?: NavSection;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  message: string;
  createdAt: string;
  status: 'Registado nesta sessão';
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

export const PRODUCT_CATEGORIES = [
  'Ourivesaria',
  'Comércio Geral',
  'Alimentação e Bebidas',
  'Vestuário e Moda',
  'Tecnologia e Electrónica',
  'Beleza e Estética',
  'Consultoria e Serviços',
  'Construção e Materiais',
  'Outros',
];

export const EXPENSE_CATEGORIES = [
  'Energia',
  'Água',
  'Renda',
  'Transporte',
  'Salários',
  'Marketing',
  'Embalagem',
  'Matéria-Prima',
  'Comunicações',
  'Impostos e Taxas',
  'Manutenção',
  'Outros',
];

export const KARAT_PRESETS = [
  { label: '24K', value: 24, note: 'Ouro puro' },
  { label: '22K', value: 22, note: 'Alta pureza' },
  { label: '21K', value: 21, note: 'Joalharia fina' },
  { label: '18K', value: 18, note: 'Padrão comercial' },
  { label: '14K', value: 14, note: 'Resistente' },
  { label: '9K', value: 9, note: 'Entrada' },
];

// Commercial plans are centralised in src/config/commercial.ts

// Formatting & Math Utilities

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateDDMMYYYY(input: string): string {
  if (!input) return '—';
  const datePart = input.split('T')[0];
  const parts = datePart.split('-');
  if (parts.length !== 3) return input;
  const [y, m, d] = parts;
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
}

export function formatTimestampPt(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  const now = new Date();
  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');

  if (isSameDay(date, now)) return `Hoje, ${hh}:${mm}`;
  if (isSameDay(date, yesterday)) return `Ontem, ${hh}:${mm}`;
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

export function formatNumberPt(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  const fixed = safe.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decPart !== undefined ? `${formattedInt},${decPart}` : formattedInt;
}

export function formatCurrency(
  value: number,
  currency: CurrencyCode = CurrencyCode.AOA,
  decimals = 0
): string {
  const formatted = formatNumberPt(value, decimals);
  if (currency === CurrencyCode.AOA) return `${formatted} Kz`;
  if (currency === CurrencyCode.EUR) return `${formatted} €`;
  if (currency === CurrencyCode.USD) return `$${formatted}`;
  return `R$ ${formatted}`;
}

export function formatCompactCurrency(
  value: number,
  currency: CurrencyCode = CurrencyCode.AOA
): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}${formatNumberPt(abs / 1_000_000, 1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${formatNumberPt(abs / 1_000, abs >= 10_000 ? 0 : 1)}K`;
  }
  return `${sign}${formatNumberPt(abs, 0)} ${currency === CurrencyCode.AOA ? 'Kz' : currency}`;
}

export function formatPct(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals).replace('.', ',')}%`;
}

export function calcProductMetrics(unitCost: number, salePrice: number) {
  const cost = Math.max(0, Number.isFinite(unitCost) ? unitCost : 0);
  const price = Math.max(0, Number.isFinite(salePrice) ? salePrice : 0);
  const unitProfit = price - cost;
  const marginPct = price > 0 ? (unitProfit / price) * 100 : 0;
  const markupPct = cost > 0 ? (unitProfit / cost) * 100 : 0;
  const multiplier = cost > 0 ? price / cost : 0;
  return { unitProfit, marginPct, markupPct, multiplier };
}

export function calculateSaleTotals(
  items: SaleItem[],
  discountType: 'fixed' | 'percent',
  discountInput: number,
  status: SaleStatus,
  receivedInput: number
) {
  const subtotal = items.reduce((sum, item) => sum + Math.max(0, item.unitPrice) * Math.max(0, item.quantity), 0);
  const totalCost = items.reduce((sum, item) => sum + Math.max(0, item.unitCost) * Math.max(0, item.quantity), 0);
  const totalQuantity = items.reduce((sum, item) => sum + Math.max(0, item.quantity), 0);

  const safeDiscountInput = Math.max(0, Number.isFinite(discountInput) ? discountInput : 0);
  const rawDiscount =
    discountType === 'percent' ? subtotal * (Math.min(100, safeDiscountInput) / 100) : safeDiscountInput;
  const discountAmount = Math.min(subtotal, Math.max(0, rawDiscount));

  const totalRevenue = Math.max(0, subtotal - discountAmount);
  const grossProfit = totalRevenue - totalCost;
  const marginPct = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

  let amountReceived = 0;
  let amountDue = 0;

  if (status === SaleStatus.PAID) {
    amountReceived = totalRevenue;
    amountDue = 0;
  } else if (status === SaleStatus.PARTIAL) {
    const safeRec = Math.max(0, Number.isFinite(receivedInput) ? receivedInput : 0);
    amountReceived = Math.min(totalRevenue, safeRec);
    amountDue = Math.max(0, totalRevenue - amountReceived);
  } else if (status === SaleStatus.PENDING) {
    amountReceived = 0;
    amountDue = totalRevenue;
  } else {
    // CANCELLED: excluded from cash received & receivables
    amountReceived = 0;
    amountDue = 0;
  }

  return {
    subtotal,
    discountAmount,
    totalRevenue,
    totalCost,
    totalQuantity,
    grossProfit,
    marginPct,
    amountReceived,
    amountDue,
  };
}

export function parsePositiveNumber(raw: string): number {
  if (!raw.trim()) return 0;
  const normalized = raw.replace(/\s+/g, '').replace(',', '.');
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return 0;
  return num;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function monthLabelPt(monthIndex: number): string {
  const labels = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return labels[monthIndex % 12] ?? '';
}

export function csvEscape(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  // Semicolon separator + UTF-8 BOM for clean Excel compatibility in Portuguese locales
  const lines = [
    headers.map(csvEscape).join(';'),
    ...rows.map((r) => r.map(csvEscape).join(';')),
  ];
  const content = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
