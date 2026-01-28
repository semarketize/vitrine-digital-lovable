// Normalize Brazilian phone numbers to international format
export function normalizePhoneBR(raw: string): string {
  if (!raw) return "";
  let cleaned = String(raw).replace(/\D/g, "");
  
  // Add Brazil country code if not present
  if (!cleaned.startsWith("55")) {
    cleaned = "55" + cleaned;
  }
  
  // Remove leading zero after country code (e.g., 55011... → 5511...)
  if (cleaned.startsWith("550")) {
    cleaned = "55" + cleaned.slice(3);
  }
  
  return cleaned;
}

export interface OrderItemForWhatsApp {
  product_name: string;
  variant_name?: string;
  variant_attributes?: string; // "Tamanho: M, Cor: Azul"
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface OrderForWhatsApp {
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_option: string;
  delivery_address?: string;
  subtotal: number;
  shipping_fee: number | null;
  discount_amount: number;
  total_amount: number;
  order_items: OrderItemForWhatsApp[];
  payment_method?: string;
  payment_discount?: number;
}

// Payment method labels for WhatsApp message
const PAYMENT_LABELS: Record<string, string> = {
  pix: 'PIX',
  credit: 'Cartão de Crédito',
  debit: 'Cartão de Débito',
  boleto: 'Boleto Bancário',
  money: 'Dinheiro',
};

function formatPaymentMethodLabel(method: string | undefined): string {
  if (!method) return 'Não informado';
  return PAYMENT_LABELS[method] || method;
}

export function formatOrderMessage(order: OrderForWhatsApp, storeName: string): string {
  const formatCurrency = (value: number) => 
    value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const items = order.order_items
    .map(item => {
      let line = `• ${item.product_name} (${item.quantity}x) - R$ ${formatCurrency(item.total_price)}`;
      
      // Adicionar detalhes da variante se existir
      if (item.variant_attributes) {
        line += `\n   ↳ ${item.variant_attributes}`;
      } else if (item.variant_name) {
        line += `\n   ↳ ${item.variant_name}`;
      }
      
      return line;
    })
    .join('\n');

  const deliveryInfo = order.delivery_option === 'delivery'
    ? `📍 *Endereço de Entrega:*\n${order.delivery_address}\n\n`
    : '📍 *Forma de Retirada:* Retirada na loja\n\n';

  const shippingText = order.shipping_fee === null 
    ? 'A combinar'
    : `R$ ${formatCurrency(order.shipping_fee)}`;

  // Payment method and discount info
  const paymentMethodText = order.payment_method
    ? `💳 *Forma de Pagamento:* ${formatPaymentMethodLabel(order.payment_method)}\n`
    : '';
  
  const paymentDiscountText = order.payment_discount && order.payment_discount > 0
    ? `Desconto (${formatPaymentMethodLabel(order.payment_method)}): -R$ ${formatCurrency(order.payment_discount)}\n`
    : '';

  // Calculate coupon discount separately from payment discount
  const couponDiscount = order.discount_amount - (order.payment_discount || 0);
  const couponDiscountText = couponDiscount > 0
    ? `Desconto (cupom): -R$ ${formatCurrency(couponDiscount)}\n`
    : '';

  return `
🛍️ *Novo Pedido - ${storeName}*

📝 *Pedido:* #${order.order_number}
👤 *Cliente:* ${order.customer_name}
📱 *Telefone:* ${order.customer_phone}

*Produtos:*
${items}

💵 *Valores:*
Subtotal: R$ ${formatCurrency(order.subtotal)}
Frete: ${shippingText}
${couponDiscountText}${paymentDiscountText}*Total: R$ ${formatCurrency(order.total_amount)}*

${paymentMethodText}${deliveryInfo}✅ *Aguardando confirmação!*

_Obrigado pela preferência!_
  `.trim();
}

export function generateWhatsAppURL(phone: string, message: string): string | null {
  const cleanPhone = normalizePhoneBR(phone);
  
  // Validate minimum phone length (country code + area code + number)
  if (!cleanPhone || cleanPhone.length < 10) {
    console.warn("WhatsApp URL generation failed: invalid phone number", { phone, cleanPhone });
    return null;
  }
  
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encoded}`;
}

export function formatPhoneForWhatsApp(phone: string): string {
  return normalizePhoneBR(phone);
}

export function sendWhatsAppMessage(phone: string, message: string): void {
  const url = generateWhatsAppURL(phone, message);
  window.open(url, '_blank');
}
