import {
  CalculationRecord,
  Expense,
  ExpenseType,
  HistoryEntry,
  HistoryEntryType,
  JewelryRecord,
  PaymentMethod,
  Product,
  ProductType,
  Sale,
  SaleItem,
  SaleStatus,
  calculateSaleTotals,
  generateId,
} from '../types';

function daysAgoISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function monthsAgoDateISO(monthsAgo: number, day = 15): string {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  d.setDate(Math.min(day, 28));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dy = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dy}`;
}

function hoursAgoTimestamp(hoursAgo: number): string {
  const d = new Date();
  d.setHours(d.getHours() - hoursAgo);
  return d.toISOString();
}

export interface DemoDataset {
  products: Product[];
  sales: Sale[];
  expenses: Expense[];
  calculations: CalculationRecord[];
  jewelryRecords: JewelryRecord[];
  history: HistoryEntry[];
  goldRef24kDemo: number;
}

function makeDemoSale(
  companyId: string,
  code: string,
  date: string,
  clientName: string | undefined,
  rawItems: { product: Product; quantity: number; customUnitPrice?: number }[],
  discountType: 'fixed' | 'percent',
  discountInput: number,
  paymentMethod: PaymentMethod,
  status: SaleStatus,
  receivedInput: number,
  timestampHoursAgo: number,
  notes?: string
): Sale {
  const items: SaleItem[] = rawItems.map(({ product, quantity, customUnitPrice }) => {
    const unitPrice = customUnitPrice ?? product.salePrice;
    return {
      id: generateId('sit'),
      productId: product.id,
      productName: product.name,
      category: product.category,
      quantity,
      registeredUnitPrice: product.salePrice,
      unitPrice,
      priceOverridden: customUnitPrice !== undefined && customUnitPrice !== product.salePrice,
      unitCost: product.unitCost,
    };
  });
  const computed = calculateSaleTotals(items, discountType, discountInput, status, receivedInput);
  const ts = hoursAgoTimestamp(timestampHoursAgo);
  return {
    id: generateId('vnd'),
    companyId,
    code,
    date,
    clientName,
    items,
    subtotal: computed.subtotal,
    discountType,
    discountInput,
    discountAmount: computed.discountAmount,
    totalRevenue: computed.totalRevenue,
    totalCost: computed.totalCost,
    totalQuantity: computed.totalQuantity,
    grossProfit: computed.grossProfit,
    marginPct: computed.marginPct,
    paymentMethod,
    status,
    amountReceived: computed.amountReceived,
    amountDue: computed.amountDue,
    notes,
    createdAt: ts,
    updatedAt: ts,
  };
}

/**
 * Generates an optional, explicitly labeled demonstration dataset
 * loaded ONLY when the user clicks "Carregar exemplo".
 * Never loaded automatically as real company data.
 */
export function buildDemoDataset(companyId: string): DemoDataset {
  const anel: Product = {
    id: generateId('prd'),
    companyId,
    name: 'Anel de Ouro 18K',
    sku: 'OUR-001',
    category: 'Ourivesaria',
    type: ProductType.JEWELRY,
    unitCost: 112000,
    salePrice: 320000,
    createdAt: monthsAgoDateISO(5, 10),
    updatedAt: hoursAgoTimestamp(2),
    notes: 'Exemplo demonstrativo — anel clássico com acabamento polido.',
  };

  const colar: Product = {
    id: generateId('prd'),
    companyId,
    name: 'Colar Elegante',
    sku: 'OUR-002',
    category: 'Ourivesaria',
    type: ProductType.JEWELRY,
    unitCost: 95400,
    salePrice: 200000,
    createdAt: monthsAgoDateISO(4, 14),
    updatedAt: hoursAgoTimestamp(16),
    notes: 'Exemplo demonstrativo — corrente fina 45 cm.',
  };

  const pulseira: Product = {
    id: generateId('prd'),
    companyId,
    name: 'Pulseira Premium',
    sku: 'OUR-003',
    category: 'Ourivesaria',
    type: ProductType.JEWELRY,
    unitCost: 82080,
    salePrice: 160000,
    createdAt: monthsAgoDateISO(4, 6),
    updatedAt: hoursAgoTimestamp(32),
    notes: 'Exemplo demonstrativo — fecho reforçado.',
  };

  const consultoria: Product = {
    id: generateId('prd'),
    companyId,
    name: 'Consultoria de Precificação',
    sku: 'SRV-010',
    category: 'Consultoria e Serviços',
    type: ProductType.SERVICE,
    unitCost: 18000,
    salePrice: 65000,
    createdAt: monthsAgoDateISO(3, 12),
    updatedAt: hoursAgoTimestamp(48),
    notes: 'Exemplo demonstrativo — sessão de diagnóstico financeiro.',
  };

  const kitEmbalagem: Product = {
    id: generateId('prd'),
    companyId,
    name: 'Kit Embalagem de Luxo',
    sku: 'EMB-004',
    category: 'Comércio Geral',
    type: ProductType.PRODUCT,
    unitCost: 6500,
    salePrice: 15000,
    createdAt: monthsAgoDateISO(5, 3),
    updatedAt: hoursAgoTimestamp(72),
  };

  const brincos: Product = {
    id: generateId('prd'),
    companyId,
    name: 'Brincos Argola Dourada',
    sku: 'OUR-005',
    category: 'Ourivesaria',
    type: ProductType.JEWELRY,
    unitCost: 54000,
    salePrice: 98000,
    createdAt: monthsAgoDateISO(5, 18),
    updatedAt: hoursAgoTimestamp(96),
  };

  const products = [anel, colar, pulseira, consultoria, kitEmbalagem, brincos];

  // Realistic multi-month sales demonstrating Paga, Parcialmente paga & Pendente
  const sales: Sale[] = [
    makeDemoSale(
      companyId,
      'VND-006',
      daysAgoISO(0),
      'Marta Fernandes',
      [
        { product: anel, quantity: 1 },
        { product: kitEmbalagem, quantity: 2 },
      ],
      'fixed',
      10000,
      PaymentMethod.MULTICAIXA_EXPRESS,
      SaleStatus.PAID,
      0,
      1,
      'Exemplo demonstrativo — entregue em loja'
    ),
    makeDemoSale(
      companyId,
      'VND-005',
      daysAgoISO(2),
      'Carlos Mendes',
      [
        { product: colar, quantity: 1 },
        { product: brincos, quantity: 1 },
      ],
      'percent',
      5,
      PaymentMethod.TRANSFER,
      SaleStatus.PARTIAL,
      150000,
      28,
      'Exemplo demonstrativo — sinal recebido por transferência'
    ),
    makeDemoSale(
      companyId,
      'VND-004',
      monthsAgoDateISO(1, 20),
      'Atelier Kianda',
      [
        { product: pulseira, quantity: 1 },
        { product: consultoria, quantity: 1 },
      ],
      'fixed',
      0,
      PaymentMethod.TRANSFER,
      SaleStatus.PENDING,
      0,
      180,
      'Exemplo demonstrativo — pagamento previsto para final do mês'
    ),
    makeDemoSale(
      companyId,
      'VND-003',
      monthsAgoDateISO(2, 14),
      'Ana Baptista',
      [
        { product: anel, quantity: 1 },
        { product: kitEmbalagem, quantity: 3 },
      ],
      'fixed',
      0,
      PaymentMethod.CASH,
      SaleStatus.PAID,
      0,
      720
    ),
    makeDemoSale(
      companyId,
      'VND-002',
      monthsAgoDateISO(3, 18),
      'Empresa Horizonte Lda.',
      [
        { product: consultoria, quantity: 3, customUnitPrice: 60000 },
        { product: kitEmbalagem, quantity: 5 },
      ],
      'fixed',
      0,
      PaymentMethod.TRANSFER,
      SaleStatus.PAID,
      0,
      1500,
      'Preço especial negociado para pacote corporativo'
    ),
    makeDemoSale(
      companyId,
      'VND-001',
      monthsAgoDateISO(4, 10),
      'Pedro Mateus',
      [
        { product: colar, quantity: 1 },
        { product: brincos, quantity: 2 },
      ],
      'fixed',
      0,
      PaymentMethod.MULTICAIXA_EXPRESS,
      SaleStatus.PAID,
      0,
      2200
    ),
  ];

  const expenses: Expense[] = [
    {
      id: generateId('exp'),
      companyId,
      description: 'Energia eléctrica da loja',
      category: 'Energia',
      type: ExpenseType.OPERATIONAL,
      amount: 42000,
      date: daysAgoISO(1),
      notes: 'Exemplo demonstrativo',
      createdAt: hoursAgoTimestamp(22),
    },
    {
      id: generateId('exp'),
      companyId,
      description: 'Estojos e sacos personalizados',
      category: 'Embalagem',
      type: ExpenseType.DIRECT,
      amount: 28500,
      date: monthsAgoDateISO(1, 12),
      createdAt: hoursAgoTimestamp(120),
    },
    {
      id: generateId('exp'),
      companyId,
      description: 'Renda mensal do espaço comercial',
      category: 'Renda',
      type: ExpenseType.OPERATIONAL,
      amount: 145000,
      date: monthsAgoDateISO(2, 5),
      createdAt: hoursAgoTimestamp(240),
    },
    {
      id: generateId('exp'),
      companyId,
      description: 'Transporte e entregas locais',
      category: 'Transporte',
      type: ExpenseType.DIRECT,
      amount: 24000,
      date: monthsAgoDateISO(3, 19),
      createdAt: hoursAgoTimestamp(320),
    },
    {
      id: generateId('exp'),
      companyId,
      description: 'Campanha digital redes sociais',
      category: 'Marketing',
      type: ExpenseType.OPERATIONAL,
      amount: 35000,
      date: monthsAgoDateISO(4, 11),
      createdAt: hoursAgoTimestamp(400),
    },
    {
      id: generateId('exp'),
      companyId,
      description: 'Água e manutenção geral',
      category: 'Água',
      type: ExpenseType.OPERATIONAL,
      amount: 16000,
      date: monthsAgoDateISO(5, 8),
      createdAt: hoursAgoTimestamp(480),
    },
  ];

  const calculations: CalculationRecord[] = [
    {
      id: generateId('clc'),
      companyId,
      productName: 'Anel Solitário Prata 925',
      acquisitionCost: 18000,
      transportCost: 2500,
      packagingCost: 2000,
      laborCost: 6000,
      otherDirectCosts: 1500,
      allocatedOverhead: 3000,
      totalCost: 33000,
      salePrice: 60000,
      grossProfit: 27000,
      marginPct: 45,
      markupPct: 81.82,
      multiplier: 1.82,
      mode: 'margin',
      createdAt: hoursAgoTimestamp(4),
    },
    {
      id: generateId('clc'),
      companyId,
      productName: 'Conjunto Presente Empresarial',
      acquisitionCost: 14000,
      transportCost: 1500,
      packagingCost: 3500,
      laborCost: 4000,
      otherDirectCosts: 0,
      allocatedOverhead: 2000,
      totalCost: 25000,
      salePrice: 45000,
      grossProfit: 20000,
      marginPct: 44.44,
      markupPct: 80,
      multiplier: 1.8,
      mode: 'price',
      createdAt: hoursAgoTimestamp(36),
    },
  ];

  const jewelryRecords: JewelryRecord[] = [];

  const history: HistoryEntry[] = [
    {
      id: generateId('his'),
      companyId,
      type: HistoryEntryType.SALE,
      title: 'Venda registada: VND-006 (Paga)',
      summary: 'Marta Fernandes · 3 artigo(s) · Multicaixa Express',
      amount: sales[0].totalRevenue,
      category: 'Vendas',
      date: sales[0].date,
      timestamp: hoursAgoTimestamp(1),
      details: {
        Código: sales[0].code,
        Cliente: 'Marta Fernandes',
        Artigos: sales[0].totalQuantity,
        Total: `${sales[0].totalRevenue.toLocaleString('pt-PT')} Kz`,
        Estado: sales[0].status,
        Método: sales[0].paymentMethod,
        Origem: 'Dados de exemplo',
      },
    },
    {
      id: generateId('his'),
      companyId,
      type: HistoryEntryType.SALE,
      title: 'Venda registada: VND-005 (Parcialmente paga)',
      summary: 'Carlos Mendes · Recebido 150.000 Kz · Transferência',
      amount: sales[1].totalRevenue,
      category: 'Vendas',
      date: sales[1].date,
      timestamp: hoursAgoTimestamp(28),
      details: {
        Código: sales[1].code,
        Cliente: 'Carlos Mendes',
        Total: `${sales[1].totalRevenue.toLocaleString('pt-PT')} Kz`,
        Recebido: '150.000 Kz',
        Estado: sales[1].status,
        Origem: 'Dados de exemplo',
      },
    },
    {
      id: generateId('his'),
      companyId,
      type: HistoryEntryType.CALCULATION,
      title: 'Cálculo de rentabilidade realizado',
      summary: 'Anel Solitário Prata 925 · Margem 45,0% · Markup 81,8%',
      amount: 60000,
      category: 'Cálculos',
      date: daysAgoISO(0),
      timestamp: hoursAgoTimestamp(4),
      details: {
        Produto: 'Anel Solitário Prata 925',
        'Custo Total': '33.000 Kz',
        'Preço Recomendado': '60.000 Kz',
        'Lucro Bruto': '27.000 Kz',
        Margem: '45,0%',
        Markup: '81,8%',
      },
    },
    {
      id: generateId('his'),
      companyId,
      type: HistoryEntryType.EXPENSE,
      title: 'Despesa registada: Energia',
      summary: 'Energia eléctrica da loja · Operacional',
      amount: 42000,
      category: 'Energia',
      date: daysAgoISO(1),
      timestamp: hoursAgoTimestamp(22),
      details: {
        Descrição: 'Energia eléctrica da loja',
        Classificação: 'Operacional',
        Categoria: 'Energia',
        Valor: '42.000 Kz',
      },
    },
  ];

  // Note: goldRef24kDemo is left at 0 so we never invent a fake gold quotation silently.
  return { products, sales, expenses, calculations, jewelryRecords, history, goldRef24kDemo: 0 };
}
