import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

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

interface CreateUserRequest {
  email: string;
  password: string;
  name: string;
  phone?: string;
  user_type: 'customer' | 'store_owner';
  store_name?: string;
  store_slug?: string;
  whatsapp?: string;
  plan_id?: string;
  city?: string;
  business_segment?: string;
  description?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Não autorizado' }),
        { status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user: currentUser }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !currentUser) {
      return new Response(
        JSON.stringify({ error: 'Usuário não autenticado' }),
        { status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    const { data: isAdmin, error: roleError } = await supabaseUser.rpc('has_role', {
      _user_id: currentUser.id,
      _role: 'admin'
    });

    if (roleError || !isAdmin) {
      return new Response(
        JSON.stringify({ error: 'Apenas administradores podem criar usuários' }),
        { status: 403, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    const body: CreateUserRequest = await req.json();
    console.log('Creating user with type:', body.user_type, 'email:', body.email);

    // Validate required fields based on user type
    const phoneOrWhatsapp = body.user_type === 'store_owner' ? body.whatsapp : body.phone;
    if (!body.email || !body.password || !body.name || !phoneOrWhatsapp || !body.user_type) {
      return new Response(
        JSON.stringify({ error: 'Campos obrigatórios faltando' }),
        { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    if (body.user_type === 'store_owner') {
      if (!body.store_name || !body.store_slug) {
        return new Response(
          JSON.stringify({ error: 'Nome e slug da loja são obrigatórios para lojistas' }),
          { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
      }
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    // Check if email already exists
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const emailExists = existingUsers?.users?.some(u => u.email?.toLowerCase() === body.email.toLowerCase());
    
    if (emailExists) {
      return new Response(
        JSON.stringify({ error: 'Este email já está em uso' }),
        { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Check if store slug already exists
    if (body.user_type === 'store_owner') {
      const { data: existingStore } = await supabaseAdmin
        .from('stores')
        .select('id')
        .eq('slug', body.store_slug)
        .single();
      
      if (existingStore) {
        return new Response(
          JSON.stringify({ error: 'Este slug de loja já está em uso' }),
          { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
      }
    }

    const primaryPhone = body.user_type === 'store_owner' ? body.whatsapp! : body.phone!;

    // Create auth user
    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: { name: body.name, phone: primaryPhone }
    });

    if (createError || !newUser.user) {
      return new Response(
        JSON.stringify({ error: createError?.message || 'Erro ao criar usuário' }),
        { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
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
        phone: primaryPhone
      });

    if (customerError) {
      await supabaseAdmin.auth.admin.deleteUser(newUser.user.id);
      return new Response(
        JSON.stringify({ error: 'Erro ao criar perfil do cliente' }),
        { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // If store owner, create store + marketplace profile
    if (body.user_type === 'store_owner') {
      const { data: newStore, error: storeError } = await supabaseAdmin
        .from('stores')
        .insert({
          user_id: newUser.user.id,
          name: body.store_name,
          slug: body.store_slug,
          whatsapp: body.whatsapp,
          primary_color: '#8B5CF6',
          secondary_color: '#7C3AED',
          city: body.city || null,
          business_segment: body.business_segment || null,
          description: body.description || null,
        })
        .select('id')
        .single();

      if (storeError) {
        await supabaseAdmin.from('customers').delete().eq('id', newUser.user.id);
        await supabaseAdmin.auth.admin.deleteUser(newUser.user.id);
        return new Response(
          JSON.stringify({ error: 'Erro ao criar loja' }),
          { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
      }

      console.log('Store created:', newStore.id);

      // Create marketplace business profile automatically
      if (body.city) {
        const { error: profileError } = await supabaseAdmin
          .from('marketplace_business_profiles')
          .insert({
            store_id: newStore.id,
            user_id: newUser.user.id,
            name: body.store_name,
            slug: body.store_slug,
            city: body.city,
            whatsapp: body.whatsapp,
            business_segment: body.business_segment || null,
            description: body.description || null,
            use_store_data: true,
          });

        if (profileError) {
          console.error('Error creating marketplace profile (non-fatal):', profileError);
        } else {
          console.log('Marketplace profile created for store:', newStore.id);
        }
      }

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
        store_slug: body.store_slug,
        city: body.city,
        business_segment: body.business_segment,
      }
    });

    return new Response(
      JSON.stringify({ 
        success: true, 
        user_id: newUser.user.id,
        message: `${body.user_type === 'store_owner' ? 'Lojista' : 'Cliente'} criado com sucesso`
      }),
      { status: 200, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Erro interno do servidor' }),
      { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  }
});
