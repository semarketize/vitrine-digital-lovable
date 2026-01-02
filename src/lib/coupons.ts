import { supabase } from "@/integrations/supabase/client";

export type UsageContext = 'online' | 'in_store';
export type UsageType = 'online' | 'in_store' | 'both';

export interface ValidationResult {
  valid: boolean;
  discount: number;
  finalAmount: number;
  message: string;
  coupon?: any;
}

export async function validateCoupon(
  storeId: string,
  code: string,
  subtotal: number,
  context: UsageContext = 'online'
): Promise<ValidationResult> {
  try {
    // Buscar cupom
    const { data: coupon, error } = await supabase
      .from('discount_coupons')
      .select('*')
      .eq('store_id', storeId)
      .eq('code', code.toUpperCase())
      .maybeSingle();

    if (error || !coupon) {
      return {
        valid: false,
        discount: 0,
        finalAmount: subtotal,
        message: '❌ Cupom inválido ou não encontrado',
      };
    }

    // Validar se está ativo
    if (!coupon.is_active) {
      return {
        valid: false,
        discount: 0,
        finalAmount: subtotal,
        message: '❌ Este cupom está inativo',
      };
    }

    // Validar contexto de uso (online vs presencial)
    const usageType = coupon.usage_type as UsageType | null;
    if (usageType === 'online' && context === 'in_store') {
      return {
        valid: false,
        discount: 0,
        finalAmount: subtotal,
        message: '🌐 Este cupom é válido apenas para compras online',
      };
    }

    if (usageType === 'in_store' && context === 'online') {
      return {
        valid: false,
        discount: 0,
        finalAmount: subtotal,
        message: '🏪 Este cupom é válido apenas para uso presencial no estabelecimento',
      };
    }

    // Validar data de início
    const now = new Date();
    const validFrom = new Date(coupon.valid_from);
    if (validFrom > now) {
      return {
        valid: false,
        discount: 0,
        finalAmount: subtotal,
        message: `⏰ Este cupom só será válido a partir de ${validFrom.toLocaleDateString('pt-BR')}`,
      };
    }

    // Validar data de término
    if (coupon.valid_until) {
      const validUntil = new Date(coupon.valid_until);
      if (validUntil < now) {
        return {
          valid: false,
          discount: 0,
          finalAmount: subtotal,
          message: '⏰ Este cupom expirou',
        };
      }
    }

    // Validar limite de uso
    if (coupon.usage_limit !== null && coupon.usage_count >= coupon.usage_limit) {
      return {
        valid: false,
        discount: 0,
        finalAmount: subtotal,
        message: '🚫 Este cupom atingiu o limite de usos',
      };
    }

    // Validar valor mínimo de compra
    if (coupon.min_purchase_amount && subtotal < coupon.min_purchase_amount) {
      const missing = coupon.min_purchase_amount - subtotal;
      return {
        valid: false,
        discount: 0,
        finalAmount: subtotal,
        message: `💰 Valor mínimo de compra: R$ ${coupon.min_purchase_amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (faltam R$ ${missing.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`,
      };
    }

    // Calcular desconto
    const discount = calculateDiscount(coupon, subtotal);
    const finalAmount = Math.max(0, subtotal - discount);

    // Mensagem de sucesso adaptada ao tipo de uso
    const usageMessage = getUsageMessage(usageType);

    return {
      valid: true,
      discount,
      finalAmount,
      message: `✅ Cupom aplicado! R$ ${discount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} de desconto. ${usageMessage}`,
      coupon,
    };
  } catch (error) {
    console.error('Error validating coupon:', error);
    return {
      valid: false,
      discount: 0,
      finalAmount: subtotal,
      message: '❌ Erro ao validar cupom. Tente novamente.',
    };
  }
}

export function getUsageMessage(usageType: UsageType | null | undefined): string {
  if (!usageType || usageType === 'online') {
    return 'Use no checkout para aplicar o desconto';
  }
  if (usageType === 'in_store') {
    return 'Apresente este código no caixa';
  }
  return 'Use no checkout ou apresente no estabelecimento';
}

export function calculateDiscount(coupon: any, subtotal: number): number {
  let discount = 0;

  if (coupon.discount_type === 'percentage') {
    discount = subtotal * (coupon.discount_value / 100);
  } else if (coupon.discount_type === 'fixed') {
    discount = coupon.discount_value;
  }

  // Aplicar desconto máximo se houver
  if (coupon.max_discount_amount && discount > coupon.max_discount_amount) {
    discount = coupon.max_discount_amount;
  }

  // Não pode ser maior que o subtotal
  if (discount > subtotal) {
    discount = subtotal;
  }

  return discount;
}

export function formatCouponMessage(coupon: any): string {
  const type = coupon.discount_type === 'percentage' 
    ? `${coupon.discount_value}% de desconto` 
    : `R$ ${coupon.discount_value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} de desconto`;
  
  let message = type;
  
  if (coupon.min_purchase_amount > 0) {
    message += ` em compras acima de R$ ${coupon.min_purchase_amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  
  if (coupon.max_discount_amount) {
    message += ` (máximo R$ ${coupon.max_discount_amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`;
  }
  
  return message;
}

export function getCouponStatus(coupon: any): 'active' | 'expired' | 'depleted' | 'scheduled' | 'inactive' {
  if (!coupon.is_active) return 'inactive';
  
  const now = new Date();
  
  if (coupon.valid_until && new Date(coupon.valid_until) < now) {
    return 'expired';
  }
  
  if (coupon.usage_limit !== null && coupon.usage_count >= coupon.usage_limit) {
    return 'depleted';
  }
  
  if (new Date(coupon.valid_from) > now) {
    return 'scheduled';
  }
  
  return 'active';
}
