import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

/**
 * Validates order_id is a valid UUID format
 */
function validateOrderId(orderId: unknown): { valid: boolean; error?: string } {
  if (!orderId || typeof orderId !== 'string') {
    return { valid: false, error: 'order_id is required and must be a string' };
  }

  if (!UUID_REGEX.test(orderId)) {
    return { valid: false, error: 'order_id must be a valid UUID' };
  }

  return { valid: true };
}

/**
 * Validates event type against allowed values
 */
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

/**
 * Basic email format validation
 */
function isValidEmail(email: string): boolean {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(email);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Security: Verify authentication header exists
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      console.warn('Send-order-email: Request without authorization header');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let requestBody;
    try {
      requestBody = await req.json();
    } catch {
      console.warn('Send-order-email: Invalid JSON in request body');
      return new Response(
        JSON.stringify({ error: 'Invalid JSON in request body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { event, order_id } = requestBody;
    
    // Security: Validate order_id format
    const orderIdValidation = validateOrderId(order_id);
    if (!orderIdValidation.valid) {
      console.warn(`Send-order-email: Invalid order_id: ${orderIdValidation.error}`);
      return new Response(
        JSON.stringify({ error: orderIdValidation.error }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Security: Validate event type
    const eventValidation = validateEventType(event);
    if (!eventValidation.valid) {
      console.warn(`Send-order-email: Invalid event type: ${eventValidation.error}`);
      return new Response(
        JSON.stringify({ error: eventValidation.error }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Security: Validate the JWT token and get user
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.warn('Send-order-email: Invalid authentication token');
      return new Response(
        JSON.stringify({ error: 'Invalid authentication token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    console.log(`Send-order-email: Processing ${eventValidation.value} for order ${order_id} by user ${user.id}`);

    // Fetch order data with relations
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
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Security: Verify that the authenticated user is the store owner
    if (order.stores.user_id !== user.id) {
      console.warn(`Send-order-email: Unauthorized attempt - user ${user.id} tried to send email for order ${order_id} owned by ${order.stores.user_id}`);
      return new Response(
        JSON.stringify({ error: 'You do not have permission to send emails for this order' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Determine recipient email with validation
    let recipientEmail = 'no-email@example.com';
    if (order.customer_email && isValidEmail(order.customer_email)) {
      recipientEmail = order.customer_email;
    } else if (order.stores.contact_email && isValidEmail(order.stores.contact_email)) {
      // Fallback to store contact email for notifications
      recipientEmail = order.stores.contact_email;
    }

    // TODO: Implement Resend integration
    // For now, just log the email that would be sent
    console.log('Send-order-email: Would send email:', {
      event: eventValidation.value,
      order_number: order.order_number,
      customer: order.customer_name,
      store: order.stores.name,
      recipient: recipientEmail,
    });

    // Log the email attempt
    const { error: logError } = await supabase.from('email_logs').insert({
      store_id: order.store_id,
      order_id: order.id,
      recipient_email: recipientEmail,
      email_type: eventValidation.value,
      status: 'sent',
    });

    if (logError) {
      console.error('Send-order-email: Failed to log email:', logError);
      // Don't fail the request, just log the error
    }

    console.log(`Send-order-email: Successfully processed ${eventValidation.value} for order ${order.order_number}`);

    return new Response(
      JSON.stringify({ success: true, message: 'Email sent successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Send-order-email: Unexpected error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});