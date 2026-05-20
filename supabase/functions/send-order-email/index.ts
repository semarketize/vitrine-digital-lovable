import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const ALLOWED_ORIGINS = [
  "https://vitrine-digital-lovable.lovable.app",
  "https://id-preview--46eb318c-b534-4257-8085-cbb88ea7eb4f.lovable.app",
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") || "";
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : "";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Vary": "Origin",
  };
}

// Security: Valid email event types whitelist
const VALID_EMAIL_EVENTS = [
  'order_created',
  'order_confirmed', 
  'order_shipped',
  'order_delivered',
  'order_cancelled',
  'order_updated'
] as const;

type EmailEvent = typeof VALID_EMAIL_EVENTS[number];

// Security: UUID format validation
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validateOrderId(orderId: unknown): { valid: boolean; error?: string } {
  if (!orderId || typeof orderId !== 'string') {
    return { valid: false, error: 'order_id is required and must be a string' };
  }
  if (!UUID_REGEX.test(orderId)) {
    return { valid: false, error: 'order_id must be a valid UUID' };
  }
  return { valid: true };
}

function validateEventType(event: unknown): { valid: boolean; error?: string; value?: EmailEvent } {
  if (!event || typeof event !== 'string') {
    return { valid: false, error: 'event is required and must be a string' };
  }
  if (!VALID_EMAIL_EVENTS.includes(event as EmailEvent)) {
    return { 
      valid: false, 
      error: `Invalid event type. Allowed values: ${VALID_EMAIL_EVENTS.join(', ')}` 
    };
  }
  return { valid: true, value: event as EmailEvent };
}

function isValidEmail(email: string): boolean {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(email);
}

// Security: escape any user-controlled string before injecting into HTML email templates
function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Email templates
function getEmailTemplate(event: EmailEvent, order: any): { subject: string; html: string } {
  const storeName = esc(order.stores?.name || 'Loja');
  const orderNumber = esc(order.order_number || 'N/A');
  const customerName = esc(order.customer_name || 'Cliente');

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
  };

  const itemsHtml = order.order_items?.map((item: any) => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${esc(item.product_name)}${item.variant_name ? ` - ${esc(item.variant_name)}` : ''}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${esc(item.quantity)}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">${formatCurrency(item.total_price)}</td>
    </tr>
  `).join('') || '';

  const baseStyles = `
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #374151; }
      .container { max-width: 600px; margin: 0 auto; padding: 20px; }
      .header { background: linear-gradient(135deg, #3b82f6, #1d4ed8); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
      .content { background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; }
      .footer { background: #f3f4f6; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
      .status-badge { display: inline-block; padding: 8px 16px; border-radius: 20px; font-weight: 600; }
      .status-created { background: #dbeafe; color: #1e40af; }
      .status-confirmed { background: #dcfce7; color: #166534; }
      .status-shipped { background: #fef3c7; color: #92400e; }
      .status-delivered { background: #d1fae5; color: #065f46; }
      .status-cancelled { background: #fee2e2; color: #991b1b; }
      table { width: 100%; border-collapse: collapse; margin: 20px 0; }
      th { background: #f9fafb; padding: 12px; text-align: left; font-weight: 600; border-bottom: 2px solid #e5e7eb; }
      .total-row { font-weight: 700; font-size: 18px; }
    </style>
  `;

  const templates: Record<EmailEvent, { subject: string; statusClass: string; statusText: string; message: string }> = {
    order_created: {
      subject: `Pedido #${orderNumber} recebido! - ${storeName}`,
      statusClass: 'status-created',
      statusText: 'Pedido Recebido',
      message: `Olá ${customerName}! Seu pedido foi recebido com sucesso. Em breve você receberá a confirmação.`
    },
    order_confirmed: {
      subject: `Pedido #${orderNumber} confirmado! - ${storeName}`,
      statusClass: 'status-confirmed',
      statusText: 'Pedido Confirmado',
      message: `Ótimas notícias, ${customerName}! Seu pedido foi confirmado e está sendo preparado.`
    },
    order_shipped: {
      subject: `Pedido #${orderNumber} a caminho! - ${storeName}`,
      statusClass: 'status-shipped',
      statusText: 'Pedido Enviado',
      message: `${customerName}, seu pedido está a caminho! Fique atento para recebê-lo.`
    },
    order_delivered: {
      subject: `Pedido #${orderNumber} entregue! - ${storeName}`,
      statusClass: 'status-delivered',
      statusText: 'Pedido Entregue',
      message: `${customerName}, seu pedido foi entregue! Esperamos que você aproveite suas compras.`
    },
    order_cancelled: {
      subject: `Pedido #${orderNumber} cancelado - ${storeName}`,
      statusClass: 'status-cancelled',
      statusText: 'Pedido Cancelado',
      message: `${customerName}, infelizmente seu pedido foi cancelado. Entre em contato conosco se tiver dúvidas.`
    },
    order_updated: {
      subject: `Atualização do pedido #${orderNumber} - ${storeName}`,
      statusClass: 'status-created',
      statusText: 'Pedido Atualizado',
      message: `${customerName}, seu pedido teve uma atualização. Confira os detalhes abaixo.`
    }
  };

  const template = templates[event];

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      ${baseStyles}
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="margin: 0; font-size: 24px;">${storeName}</h1>
          <p style="margin: 10px 0 0; opacity: 0.9;">Pedido #${orderNumber}</p>
        </div>
        
        <div class="content">
          <div style="text-align: center; margin-bottom: 20px;">
            <span class="status-badge ${template.statusClass}">${template.statusText}</span>
          </div>
          
          <p>${template.message}</p>
          
          <h3 style="margin-top: 30px; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">Itens do Pedido</h3>
          <table>
            <thead>
              <tr>
                <th>Produto</th>
                <th style="text-align: center;">Qtd</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
          
          <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin-top: 20px;">
            <table style="margin: 0;">
              <tr>
                <td>Subtotal:</td>
                <td style="text-align: right;">${formatCurrency(order.subtotal)}</td>
              </tr>
              ${order.discount_amount > 0 ? `
              <tr style="color: #16a34a;">
                <td>Desconto${order.coupon_code ? ` (${esc(order.coupon_code)})` : ''}:</td>
                <td style="text-align: right;">-${formatCurrency(order.discount_amount)}</td>
              </tr>
              ` : ''}
              ${order.shipping_fee > 0 ? `
              <tr>
                <td>Frete:</td>
                <td style="text-align: right;">${formatCurrency(order.shipping_fee)}</td>
              </tr>
              ` : ''}
              <tr class="total-row" style="border-top: 2px solid #e5e7eb;">
                <td style="padding-top: 10px;">Total:</td>
                <td style="text-align: right; padding-top: 10px; color: #1d4ed8;">${formatCurrency(order.total_amount)}</td>
              </tr>
            </table>
          </div>
          
          ${order.delivery_address ? `
          <h3 style="margin-top: 30px; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">Endereço de Entrega</h3>
          <p style="background: #f9fafb; padding: 15px; border-radius: 8px;">${esc(order.delivery_address)}</p>
          ` : ''}
        </div>
        
        <div class="footer">
          <p>Obrigado por comprar conosco!</p>
          <p>${storeName}</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return { subject: template.subject, html };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }

  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      console.warn('Send-order-email: Request without authorization header');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    let requestBody;
    try {
      requestBody = await req.json();
    } catch {
      console.warn('Send-order-email: Invalid JSON in request body');
      return new Response(
        JSON.stringify({ error: 'Invalid JSON in request body' }),
        { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    const { event, order_id } = requestBody;
    
    const orderIdValidation = validateOrderId(order_id);
    if (!orderIdValidation.valid) {
      console.warn(`Send-order-email: Invalid order_id: ${orderIdValidation.error}`);
      return new Response(
        JSON.stringify({ error: orderIdValidation.error }),
        { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    const eventValidation = validateEventType(event);
    if (!eventValidation.valid) {
      console.warn(`Send-order-email: Invalid event type: ${eventValidation.error}`);
      return new Response(
        JSON.stringify({ error: eventValidation.error }),
        { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.warn('Send-order-email: Invalid authentication token');
      return new Response(
        JSON.stringify({ error: 'Invalid authentication token' }),
        { status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }
    
    console.log(`Send-order-email: Processing ${eventValidation.value} for order ${order_id} by user ${user.id}`);

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        stores (*),
        order_items (*, products (*))
      `)
      .eq('id', order_id)
      .single();
    
    if (orderError || !order) {
      console.error('Send-order-email: Order fetch error:', orderError);
      return new Response(
        JSON.stringify({ error: 'Order not found' }),
        { status: 404, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    if (order.stores.user_id !== user.id) {
      console.warn(`Send-order-email: Unauthorized attempt - user ${user.id} tried to send email for order ${order_id}`);
      return new Response(
        JSON.stringify({ error: 'You do not have permission to send emails for this order' }),
        { status: 403, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Determine recipient email
    let recipientEmail: string | null = null;
    if (order.customer_email && isValidEmail(order.customer_email)) {
      recipientEmail = order.customer_email;
    }

    if (!recipientEmail) {
      console.warn('Send-order-email: No valid recipient email found');
      return new Response(
        JSON.stringify({ error: 'No valid customer email found for this order', success: false }),
        { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Check if Resend API key is configured
    if (!resendApiKey) {
      console.warn('Send-order-email: RESEND_API_KEY not configured - logging only');
      
      const template = getEmailTemplate(eventValidation.value!, order);
      console.log('Send-order-email: Would send email:', {
        event: eventValidation.value,
        order_number: order.order_number,
        recipient: recipientEmail,
        subject: template.subject,
      });

      await supabase.from('email_logs').insert({
        store_id: order.store_id,
        order_id: order.id,
        recipient_email: recipientEmail,
        email_type: eventValidation.value,
        status: 'skipped',
        error_message: 'RESEND_API_KEY not configured',
      });

      return new Response(
        JSON.stringify({ success: true, message: 'Email logged (Resend not configured)' }),
        { headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Send email with Resend
    const resend = new Resend(resendApiKey);
    const template = getEmailTemplate(eventValidation.value!, order);

    console.log(`Send-order-email: Sending ${eventValidation.value} email to ${recipientEmail}`);

    const { data: emailData, error: emailError } = await resend.emails.send({
      from: `${order.stores.name} <onboarding@resend.dev>`,
      to: [recipientEmail],
      subject: template.subject,
      html: template.html,
    });

    if (emailError) {
      console.error('Send-order-email: Resend error:', emailError);
      
      await supabase.from('email_logs').insert({
        store_id: order.store_id,
        order_id: order.id,
        recipient_email: recipientEmail,
        email_type: eventValidation.value,
        status: 'failed',
        error_message: emailError.message || 'Unknown error',
      });

      return new Response(
        JSON.stringify({ error: 'Failed to send email', details: emailError.message }),
        { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Log successful email
    await supabase.from('email_logs').insert({
      store_id: order.store_id,
      order_id: order.id,
      recipient_email: recipientEmail,
      email_type: eventValidation.value,
      status: 'sent',
    });

    console.log(`Send-order-email: Successfully sent ${eventValidation.value} email for order ${order.order_number} (ID: ${emailData?.id})`);

    return new Response(
      JSON.stringify({ success: true, message: 'Email sent successfully', emailId: emailData?.id }),
      { headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Send-order-email: Unexpected error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  }
});
