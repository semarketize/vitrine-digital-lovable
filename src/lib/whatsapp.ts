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

export interface OrderForWhatsApp {
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_option: string;
  delivery_address?: string;
  subtotal: number;
  shipping_fee: number;
  discount_amount: number;
  total_amount: number;
  order_items: Array<{
    product_name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
  }>;
}

export function formatOrderMessage(order: OrderForWhatsApp, storeName: string): string {
  const items = order.order_items
    .map(item => `• ${item.product_name} (${item.quantity}x) - R$ ${item.total_price.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)
    .join('\n');

  const deliveryInfo = order.delivery_option === 'delivery'
    ? `📍 *Endereço de Entrega:*\n${order.delivery_address}\n\n`
    : '📍 *Forma de Retirada:* Retirada na loja\n\n';

  return `
🛍️ *Novo Pedido - ${storeName}*

📝 *Pedido:* #${order.order_number}
👤 *Cliente:* ${order.customer_name}
📱 *Telefone:* ${order.customer_phone}

*Produtos:*
${items}

💵 *Valores:*
Subtotal: R$ ${order.subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
Frete: R$ ${order.shipping_fee.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
${order.discount_amount > 0 ? `Desconto: -R$ ${order.discount_amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n` : ''}*Total: R$ ${order.total_amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}*

${deliveryInfo}✅ *Aguardando confirmação!*

_Obrigado pela preferência!_
  `.trim();
}

export function generateWhatsAppURL(phone: string, message: string): string {
  const cleanPhone = normalizePhoneBR(phone);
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
