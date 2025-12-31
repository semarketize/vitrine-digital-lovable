import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface CreateUserRequest {
  email: string;
  password: string;
  name: string;
  phone: string;
  user_type: 'customer' | 'store_owner';
  store_name?: string;
  store_slug?: string;
  whatsapp?: string;
  plan_id?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error('No authorization header provided');
      return new Response(
        JSON.stringify({ error: 'Não autorizado' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with the user's token
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Client with user's token to verify their identity
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Get the current user
    const { data: { user: currentUser }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !currentUser) {
      console.error('User verification failed:', userError);
      return new Response(
        JSON.stringify({ error: 'Usuário não autenticado' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Current user:', currentUser.id);

    // Check if the user is an admin using the has_role function
    const { data: isAdmin, error: roleError } = await supabaseUser.rpc('has_role', {
      _user_id: currentUser.id,
      _role: 'admin'
    });

    if (roleError) {
      console.error('Role check error:', roleError);
      return new Response(
        JSON.stringify({ error: 'Erro ao verificar permissões' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!isAdmin) {
      console.error('User is not an admin');
      return new Response(
        JSON.stringify({ error: 'Apenas administradores podem criar usuários' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body
    const body: CreateUserRequest = await req.json();
    console.log('Creating user with type:', body.user_type, 'email:', body.email);

    // Validate required fields
    if (!body.email || !body.password || !body.name || !body.phone || !body.user_type) {
      return new Response(
        JSON.stringify({ error: 'Campos obrigatórios faltando' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate store owner specific fields
    if (body.user_type === 'store_owner') {
      if (!body.store_name || !body.store_slug) {
        return new Response(
          JSON.stringify({ error: 'Nome e slug da loja são obrigatórios para lojistas' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Create Supabase admin client with service role key
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    // Check if email already exists
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const emailExists = existingUsers?.users?.some(u => u.email?.toLowerCase() === body.email.toLowerCase());
    
    if (emailExists) {
      console.error('Email already exists:', body.email);
      return new Response(
        JSON.stringify({ error: 'Este email já está em uso' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if store slug already exists (for store owners)
    if (body.user_type === 'store_owner') {
      const { data: existingStore } = await supabaseAdmin
        .from('stores')
        .select('id')
        .eq('slug', body.store_slug)
        .single();
      
      if (existingStore) {
        console.error('Store slug already exists:', body.store_slug);
        return new Response(
          JSON.stringify({ error: 'Este slug de loja já está em uso' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Create the user with admin API
    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: {
        name: body.name,
        phone: body.phone
      }
    });

    if (createError || !newUser.user) {
      console.error('Error creating user:', createError);
      return new Response(
        JSON.stringify({ error: createError?.message || 'Erro ao criar usuário' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('User created:', newUser.user.id);

    // Create customer record
    const { error: customerError } = await supabaseAdmin
      .from('customers')
      .insert({
        id: newUser.user.id,
        email: body.email,
        name: body.name,
        phone: body.phone
      });

    if (customerError) {
      console.error('Error creating customer record:', customerError);
      // Try to clean up - delete the auth user
      await supabaseAdmin.auth.admin.deleteUser(newUser.user.id);
      return new Response(
        JSON.stringify({ error: 'Erro ao criar perfil do cliente' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Customer record created');

    // If store owner, create the store
    if (body.user_type === 'store_owner') {
      const { data: newStore, error: storeError } = await supabaseAdmin
        .from('stores')
        .insert({
          user_id: newUser.user.id,
          name: body.store_name,
          slug: body.store_slug,
          whatsapp: body.whatsapp || body.phone,
          primary_color: '#8B5CF6',
          secondary_color: '#7C3AED'
        })
        .select('id')
        .single();

      if (storeError) {
        console.error('Error creating store:', storeError);
        // Try to clean up
        await supabaseAdmin.from('customers').delete().eq('id', newUser.user.id);
        await supabaseAdmin.auth.admin.deleteUser(newUser.user.id);
        return new Response(
          JSON.stringify({ error: 'Erro ao criar loja' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log('Store created:', newStore.id);

      // Assign plan if specified
      if (body.plan_id) {
        const { error: subscriptionError } = await supabaseAdmin
          .from('user_subscriptions')
          .insert({
            user_id: newUser.user.id,
            plan_id: body.plan_id,
            status: 'active',
            assigned_by: currentUser.id
          });

        if (subscriptionError) {
          console.error('Error assigning plan:', subscriptionError);
          // Don't fail the whole operation, just log
        } else {
          console.log('Plan assigned:', body.plan_id);
        }
      }
    }

    // Log the action
    await supabaseAdmin.from('admin_audit_logs').insert({
      admin_user_id: currentUser.id,
      action_type: 'create_user',
      target_type: body.user_type === 'store_owner' ? 'store' : 'customer',
      target_id: newUser.user.id,
      details: {
        email: body.email,
        name: body.name,
        user_type: body.user_type,
        store_name: body.store_name,
        store_slug: body.store_slug
      }
    });

    console.log('User creation completed successfully');

    return new Response(
      JSON.stringify({ 
        success: true, 
        user_id: newUser.user.id,
        message: `${body.user_type === 'store_owner' ? 'Lojista' : 'Cliente'} criado com sucesso`
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Erro interno do servidor' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
