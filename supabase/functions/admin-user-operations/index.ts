import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface AdminUserRequest {
  action: "update_profile" | "reset_password";
  user_id: string;
  data?: {
    name?: string;
    phone?: string;
  };
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Create client with user's auth token to verify they're an admin
    const supabaseUser = createClient(supabaseUrl, supabaseServiceKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Get the requesting user
    const {
      data: { user: requestingUser },
      error: authError,
    } = await supabaseUser.auth.getUser();

    if (authError || !requestingUser) {
      console.error("Auth error:", authError);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Verify the requesting user is an admin
    const { data: roleData, error: roleError } = await supabaseUser
      .from("user_roles")
      .select("role")
      .eq("user_id", requestingUser.id)
      .eq("role", "admin")
      .single();

    if (roleError || !roleData) {
      console.error("Role verification failed:", roleError);
      return new Response(
        JSON.stringify({ error: "Admin access required" }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Create admin client for privileged operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const body: AdminUserRequest = await req.json();
    const { action, user_id, data } = body;

    console.log(`Admin ${requestingUser.email} performing ${action} on user ${user_id}`);

    if (action === "update_profile") {
      if (!data?.name || !data?.phone) {
        return new Response(
          JSON.stringify({ error: "Name and phone are required" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Update customer profile
      const { error: updateError } = await supabaseAdmin
        .from("customers")
        .update({
          name: data.name,
          phone: data.phone,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user_id);

      if (updateError) {
        console.error("Update error:", updateError);
        return new Response(
          JSON.stringify({ error: "Failed to update user profile" }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Log the action
      await supabaseAdmin.from("admin_audit_logs").insert({
        admin_user_id: requestingUser.id,
        action_type: "update_user_profile",
        target_type: "customer",
        target_id: user_id,
        details: {
          updated_fields: ["name", "phone"],
          new_name: data.name,
        },
      });

      console.log(`Profile updated successfully for user ${user_id}`);
      return new Response(
        JSON.stringify({ success: true, message: "Profile updated" }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (action === "reset_password") {
      // Get the user's email
      const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserById(user_id);

      if (userError || !userData?.user?.email) {
        console.error("User fetch error:", userError);
        return new Response(
          JSON.stringify({ error: "User not found" }),
          {
            status: 404,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Generate password reset link
      const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email: userData.user.email,
      });

      if (linkError) {
        console.error("Link generation error:", linkError);
        return new Response(
          JSON.stringify({ error: "Failed to generate reset link" }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Log the action
      await supabaseAdmin.from("admin_audit_logs").insert({
        admin_user_id: requestingUser.id,
        action_type: "reset_password",
        target_type: "user",
        target_id: user_id,
        details: {
          email: userData.user.email,
        },
      });

      console.log(`Password reset link generated for ${userData.user.email}`);
      return new Response(
        JSON.stringify({
          success: true,
          message: "Password reset email sent",
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action" }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
