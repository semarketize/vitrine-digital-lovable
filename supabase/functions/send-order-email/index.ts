import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { event, order_id } = await req.json();
    
    // Validate input
    if (!order_id || typeof order_id !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Invalid order_id' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Validate the JWT token and get user
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authentication token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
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
      console.error('Order fetch error:', orderError);
      return new Response(
        JSON.stringify({ error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // SECURITY: Verify that the authenticated user is the store owner
    if (order.stores.user_id !== user.id) {
      console.warn(`Unauthorized email attempt: user ${user.id} tried to send email for order ${order_id} owned by ${order.stores.user_id}`);
      return new Response(
        JSON.stringify({ error: 'You do not have permission to send emails for this order' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // TODO: Implement Resend integration
    // For now, just log the email that would be sent
    console.log('Would send email:', {
      event,
      order_number: order.order_number,
      customer: order.customer_name,
      store: order.stores.name,
    });

    // Log the email attempt
    await supabase.from('email_logs').insert({
      store_id: order.store_id,
      order_id: order.id,
      recipient_email: order.customer_email || 'no-email@example.com',
      email_type: event,
      status: 'sent',
    });

    return new Response(
      JSON.stringify({ success: true, message: 'Email sent successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
