import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGINS = [
  "https://vitrine-digital-lovable.lovable.app",
  "https://id-preview--46eb318c-b534-4257-8085-cbb88ea7eb4f.lovable.app",
  "https://minhavitrinedigital.com.br",
  "https://www.minhavitrinedigital.com.br",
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

interface AdminUserRequest {
  action:
    | "update_profile"
    | "reset_password"
    | "update_store"
    | "delete_user"
    | "list_users"
    | "ban_user"
    | "unban_user"
    | "set_store_blocked";
  user_id?: string;
  data?: {
    name?: string;
    phone?: string;
    store_name?: string;
    whatsapp?: string;
    city?: string;
    business_segment?: string;
    description?: string;
    reason?: string;
    blocked?: boolean;
    store_id?: string;
  };
}


async function verifyAdmin(req: Request) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const authHeader = req.headers.get("Authorization");

  if (!authHeader) {
    return { error: "Missing authorization header", status: 401 };
  }

  const supabaseUser = createClient(supabaseUrl, supabaseServiceKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: { user: requestingUser }, error: authError } = await supabaseUser.auth.getUser();
  if (authError || !requestingUser) {
    return { error: "Unauthorized", status: 401 };
  }

  const { data: roleData, error: roleError } = await supabaseUser
    .from("user_roles")
    .select("role")
    .eq("user_id", requestingUser.id)
    .eq("role", "admin")
    .single();

  if (roleError || !roleData) {
    return { error: "Admin access required", status: 403 };
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
  return { requestingUser, supabaseAdmin };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const result = await verifyAdmin(req);
    if ("error" in result) {
      return new Response(
        JSON.stringify({ error: result.error }),
        { status: result.status, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    const { requestingUser, supabaseAdmin } = result;
    const body: AdminUserRequest = await req.json();
    const { action, user_id, data } = body;

    console.log(`Admin ${requestingUser.email} performing ${action} on user ${user_id}`);

    // ── UPDATE PROFILE ──
    if (action === "update_profile") {
      if (!data?.name || !data?.phone) {
        return new Response(
          JSON.stringify({ error: "Name and phone are required" }),
          { status: 400, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }

      const { error: updateError } = await supabaseAdmin
        .from("customers")
        .update({ name: data.name, phone: data.phone, updated_at: new Date().toISOString() })
        .eq("id", user_id);

      if (updateError) {
        console.error("Update error:", updateError);
        return new Response(
          JSON.stringify({ error: "Failed to update user profile" }),
          { status: 500, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }

      await supabaseAdmin.from("admin_audit_logs").insert({
        admin_user_id: requestingUser.id,
        action_type: "update_user_profile",
        target_type: "customer",
        target_id: user_id,
        details: { updated_fields: ["name", "phone"], new_name: data.name },
      });

      return new Response(
        JSON.stringify({ success: true, message: "Profile updated" }),
        { status: 200, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    // ── UPDATE STORE ──
    if (action === "update_store") {
      // Find the store belonging to this user
      const { data: store, error: storeError } = await supabaseAdmin
        .from("stores")
        .select("id")
        .eq("user_id", user_id)
        .single();

      if (storeError || !store) {
        return new Response(
          JSON.stringify({ error: "Store not found for this user" }),
          { status: 404, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }

      const updateFields: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (data?.store_name) updateFields.name = data.store_name;
      if (data?.whatsapp !== undefined) updateFields.whatsapp = data.whatsapp;
      if (data?.city !== undefined) updateFields.city = data.city;
      if (data?.business_segment !== undefined) updateFields.business_segment = data.business_segment;
      if (data?.description !== undefined) updateFields.description = data.description;

      const { error: updateError } = await supabaseAdmin
        .from("stores")
        .update(updateFields)
        .eq("id", store.id);

      if (updateError) {
        console.error("Store update error:", updateError);
        return new Response(
          JSON.stringify({ error: "Failed to update store" }),
          { status: 500, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }

      await supabaseAdmin.from("admin_audit_logs").insert({
        admin_user_id: requestingUser.id,
        action_type: "update_store",
        target_type: "store",
        target_id: store.id,
        details: { user_id, updated_fields: Object.keys(updateFields).filter(k => k !== "updated_at") },
      });

      return new Response(
        JSON.stringify({ success: true, message: "Store updated" }),
        { status: 200, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    // ── RESET PASSWORD ──
    if (action === "reset_password") {
      const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserById(user_id);

      if (userError || !userData?.user?.email) {
        return new Response(
          JSON.stringify({ error: "User not found" }),
          { status: 404, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }

      const { error: linkError } = await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email: userData.user.email,
      });

      if (linkError) {
        return new Response(
          JSON.stringify({ error: "Failed to generate reset link" }),
          { status: 500, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }

      await supabaseAdmin.from("admin_audit_logs").insert({
        admin_user_id: requestingUser.id,
        action_type: "reset_password",
        target_type: "user",
        target_id: user_id,
        details: { email: userData.user.email },
      });

      return new Response(
        JSON.stringify({ success: true, message: "Password reset email sent" }),
        { status: 200, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    // ── DELETE USER ──
    if (action === "delete_user") {
      // Prevent self-deletion
      if (user_id === requestingUser.id) {
        return new Response(
          JSON.stringify({ error: "Cannot delete your own account" }),
          { status: 400, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }

      // Get user info before deletion for audit log
      const { data: userData } = await supabaseAdmin.auth.admin.getUserById(user_id);
      const userEmail = userData?.user?.email || "unknown";

      // Delete auth user (cascades to customers, stores via FK)
      const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user_id);

      if (deleteError) {
        console.error("Delete error:", deleteError);
        return new Response(
          JSON.stringify({ error: "Failed to delete user" }),
          { status: 500, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }

      await supabaseAdmin.from("admin_audit_logs").insert({
        admin_user_id: requestingUser.id,
        action_type: "delete_user",
        target_type: "user",
        target_id: user_id,
        details: { email: userEmail },
      });

      console.log(`User ${userEmail} deleted successfully`);
      return new Response(
        JSON.stringify({ success: true, message: "User deleted" }),
        { status: 200, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action" }),
      { status: 400, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
    );
  }
});
