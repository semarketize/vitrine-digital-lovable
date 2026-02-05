import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

// Secret key for cron job authentication
const CRON_SECRET = Deno.env.get("CRON_SECRET");

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Authenticate the request - require CRON_SECRET header for security
  // This ensures only authorized cron jobs can trigger notification processing
  const authHeader = req.headers.get("x-cron-secret");
  
  if (!CRON_SECRET) {
    console.error("CRON_SECRET not configured - function disabled for security");
    return new Response(
      JSON.stringify({ error: "Function not properly configured" }),
      {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
  
  if (authHeader !== CRON_SECRET) {
    console.warn("Unauthorized access attempt to process-notifications");
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    console.log("Starting notification processing...");

    // 1. Find coupons expiring within the next 24 hours
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const { data: expiringCoupons, error: couponsError } = await supabase
      .from("discount_coupons")
      .select(`
        id,
        code,
        store_id,
        valid_until,
        discount_type,
        discount_value,
        stores (
          name,
          slug
        )
      `)
      .eq("is_active", true)
      .gte("valid_until", now.toISOString())
      .lte("valid_until", in24Hours.toISOString());

    if (couponsError) {
      console.error("Error fetching coupons:", couponsError);
    }

    let notificationsCreated = 0;

    // Process each expiring coupon
    for (const coupon of expiringCoupons || []) {
      console.log(`Processing coupon ${coupon.code} for store ${coupon.store_id}`);

      // Find users who have favorited this store
      const { data: followers, error: followersError } = await supabase
        .from("customer_favorites")
        .select("customer_id")
        .eq("store_id", coupon.store_id);

      if (followersError) {
        console.error("Error fetching followers:", followersError);
        continue;
      }

      for (const follower of followers || []) {
        // Check if notification already exists for this coupon/user
        const { data: existing } = await supabase
          .from("user_notifications")
          .select("id")
          .eq("user_id", follower.customer_id)
          .eq("type", "coupon_expiring")
          .contains("metadata", { coupon_id: coupon.id })
          .maybeSingle();

        if (existing) {
          console.log(`Notification already exists for user ${follower.customer_id}`);
          continue;
        }

        // Check user preferences
        const { data: prefs } = await supabase
          .from("notification_preferences")
          .select("coupon_expiring")
          .eq("user_id", follower.customer_id)
          .maybeSingle();

        // Default to true if no preferences set
        if (prefs && prefs.coupon_expiring === false) {
          console.log(`User ${follower.customer_id} has disabled coupon notifications`);
          continue;
        }

        // Create notification
        const storeName = (coupon.stores as any)?.name || "Loja";
        const storeSlug = (coupon.stores as any)?.slug || "";
        const discountText = coupon.discount_type === "percentage" 
          ? `${coupon.discount_value}% OFF`
          : `R$ ${coupon.discount_value} OFF`;

        const { error: insertError } = await supabase
          .from("user_notifications")
          .insert({
            user_id: follower.customer_id,
            type: "coupon_expiring",
            title: `Cupom expirando! 🏃`,
            message: `O cupom ${coupon.code} (${discountText}) de ${storeName} expira em breve!`,
            link_url: `/store/${storeSlug}`,
            metadata: {
              coupon_id: coupon.id,
              store_id: coupon.store_id,
              coupon_code: coupon.code,
            },
            expires_at: coupon.valid_until,
          });

        if (insertError) {
          console.error("Error creating notification:", insertError);
        } else {
          notificationsCreated++;
          console.log(`Created notification for user ${follower.customer_id}`);
        }
      }
    }

    // 2. Clean up expired notifications
    const { data: deletedNotifications, error: deleteError } = await supabase
      .from("user_notifications")
      .delete()
      .lt("expires_at", now.toISOString())
      .select("id");

    if (deleteError) {
      console.error("Error deleting expired notifications:", deleteError);
    } else {
      console.log(`Deleted ${deletedNotifications?.length || 0} expired notifications`);
    }

    console.log(`Processing complete. Created ${notificationsCreated} new notifications.`);

    return new Response(
      JSON.stringify({
        success: true,
        notificationsCreated,
        expiredDeleted: deletedNotifications?.length || 0,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in process-notifications:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
