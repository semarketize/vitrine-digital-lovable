// ============================================
// PAYMENT METHODS - Types and Utilities
// ============================================

export type PaymentMethodType = 'pix' | 'credit' | 'debit' | 'boleto' | 'money';

export interface PaymentMethodConfig {
  enabled: boolean;
  discount_type?: 'percentage' | 'fixed' | null;
  discount_value?: number;
  description?: string;
  // Credit card specific
  max_installments?: number;
  min_installment_value?: number;
  min_order_for_installments?: number;
  installment_description?: string;
}

export interface PaymentMethods {
  pix?: PaymentMethodConfig;
  credit?: PaymentMethodConfig;
  debit?: PaymentMethodConfig;
  boleto?: PaymentMethodConfig;
  money?: PaymentMethodConfig;
}

// Ordem fixa dos métodos de pagamento para exibição
export const PAYMENT_METHOD_ORDER: PaymentMethodType[] = [
  'money',   // Dinheiro
  'boleto',  // Boleto
  'pix',     // PIX
  'credit',  // Cartão de Crédito
  'debit',   // Cartão de Débito
];

// Default payment methods configuration
export const DEFAULT_PAYMENT_METHODS: PaymentMethods = {
  pix: { enabled: true },
  money: { enabled: true },
};

// Payment method labels in Portuguese
export const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
  pix: 'PIX',
  credit: 'Cartão de Crédito',
  debit: 'Cartão de Débito',
  boleto: 'Boleto Bancário',
  money: 'Dinheiro',
};

// Payment method icons (emoji-based for simplicity)
export const PAYMENT_METHOD_ICONS: Record<PaymentMethodType, string> = {
  pix: '🔑',
  credit: '💳',
  debit: '💳',
  boleto: '📄',
  money: '💵',
};

/**
 * Parse payment_methods from database (can be array or object)
 * Handles legacy format (string[]) and new format (PaymentMethods object)
 */
export function parsePaymentMethods(raw: unknown): PaymentMethods {
  if (!raw) return DEFAULT_PAYMENT_METHODS;

  // Handle legacy array format: ["pix", "money"]
  if (Array.isArray(raw)) {
    const methods: PaymentMethods = {};
    for (const method of raw) {
      if (typeof method === 'string' && isValidPaymentMethod(method)) {
        methods[method as PaymentMethodType] = { enabled: true };
      }
    }
    return Object.keys(methods).length > 0 ? methods : DEFAULT_PAYMENT_METHODS;
  }

  // Handle new object format
  if (typeof raw === 'object') {
    return raw as PaymentMethods;
  }

  return DEFAULT_PAYMENT_METHODS;
}

/**
 * Check if a string is a valid payment method type
 */
export function isValidPaymentMethod(method: string): method is PaymentMethodType {
  return ['pix', 'credit', 'debit', 'boleto', 'money'].includes(method);
}

/**
 * Get list of enabled payment methods from config (respects display order)
 */
export function getEnabledMethods(config: PaymentMethods): PaymentMethodType[] {
  return PAYMENT_METHOD_ORDER.filter(method => config[method]?.enabled);
}

/**
 * Calculate discount amount based on payment method
 */
export function calculatePaymentDiscount(
  subtotal: number,
  method: PaymentMethodType | null,
  config: PaymentMethods
): number {
  if (!method || !config[method]) return 0;
  
  const methodConfig = config[method];
  if (!methodConfig?.enabled || !methodConfig.discount_value) return 0;

  if (methodConfig.discount_type === 'percentage') {
    return subtotal * (methodConfig.discount_value / 100);
  }

  if (methodConfig.discount_type === 'fixed') {
    return Math.min(methodConfig.discount_value, subtotal);
  }

  return 0;
}

/**
 * Calculate installment options for credit card
 */
export function calculateInstallments(
  total: number,
  config: PaymentMethodConfig | undefined
): { installments: number; value: number }[] {
  if (!config?.enabled) return [{ installments: 1, value: total }];

  const results: { installments: number; value: number }[] = [];
  const maxInstallments = config.max_installments || 1;
  const minValue = config.min_installment_value || 0;
  const minOrder = config.min_order_for_installments || 0;

  // If order is below minimum for installments, only 1x available
  if (total < minOrder) {
    return [{ installments: 1, value: total }];
  }

  for (let i = 1; i <= maxInstallments; i++) {
    const value = total / i;
    // Include if value is above minimum (or it's 1x which is always valid)
    if (value >= minValue || i === 1) {
      results.push({ installments: i, value });
    }
  }

  return results;
}

/**
 * Format payment method for display
 */
export function formatPaymentMethod(method: string | null | undefined): string {
  if (!method) return 'Não informado';
  
  if (isValidPaymentMethod(method)) {
    return PAYMENT_METHOD_LABELS[method];
  }
  
  return method;
}

/**
 * Format currency for display (Brazilian Real)
 */
export function formatCurrencyBR(value: number): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Check if any payment method has a discount configured
 */
export function hasAnyDiscount(config: PaymentMethods): boolean {
  return Object.values(config).some(
    method => method?.enabled && method.discount_value && method.discount_value > 0
  );
}

/**
 * Get the payment method with the best discount
 */
export function getBestDiscountMethod(
  subtotal: number,
  config: PaymentMethods
): { method: PaymentMethodType; discount: number } | null {
  let bestMethod: PaymentMethodType | null = null;
  let bestDiscount = 0;

  for (const method of Object.keys(config) as PaymentMethodType[]) {
    const discount = calculatePaymentDiscount(subtotal, method, config);
    if (discount > bestDiscount) {
      bestDiscount = discount;
      bestMethod = method;
    }
  }

  return bestMethod ? { method: bestMethod, discount: bestDiscount } : null;
}

/**
 * Convert new format to legacy array for backward compatibility
 */
export function toLegacyFormat(config: PaymentMethods): string[] {
  return getEnabledMethods(config);
}

/**
 * Check if the store has explicitly configured payment methods
 * Returns false if payment_methods is null/undefined (never configured)
 */
export function hasExplicitPaymentConfig(raw: unknown): boolean {
  // If null/undefined, never configured
  if (!raw) return false;
  
  // If empty array, not configured (legacy format)
  if (Array.isArray(raw) && raw.length === 0) return false;
  
  // If empty object, not configured
  if (typeof raw === 'object' && Object.keys(raw as object).length === 0) return false;
  
  // Any other value means explicit configuration
  return true;
}
