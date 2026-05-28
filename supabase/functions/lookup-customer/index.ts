import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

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

const RATE_LIMIT_WINDOW_SECONDS = 60;
const RATE_LIMIT_MAX = 10;

async function isRateLimited(
  client: ReturnType<typeof createClient>,
  ip: string,
): Promise<boolean> {
  try {
    const { data, error } = await client.rpc("check_rate_limit", {
      _key: `lookup-customer:${ip}`,
      _max: RATE_LIMIT_MAX,
      _window_seconds: RATE_LIMIT_WINDOW_SECONDS,
    });
    if (error) {
      console.error("rate_limit rpc error:", error);
      return false; // fail-open to avoid breaking checkout on transient errors
    }
    return data === false;
  } catch (e) {
    console.error("rate_limit exception:", e);
    return false;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const clientIp = (req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "unknown")
      .split(",")[0]
      .trim();
    if (await isRateLimited(supabaseAdmin, clientIp)) {
      return new Response(
        JSON.stringify({ found: false }),
        { status: 429, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    const { phone, store_id } = await req.json();
    const sanitizedPhone = (phone || "").replace(/\D/g, "");
    if (sanitizedPhone.length < 10 || sanitizedPhone.length > 11) {
      return new Response(
        JSON.stringify({ found: false }),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    // SECURITY: store_id is REQUIRED — scoping the lookup to a single store
    // prevents cross-store PII enumeration via phone numbers.
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!store_id || typeof store_id !== "string" || !uuidRe.test(store_id)) {
      return new Response(
        JSON.stringify({ found: false }),
        { status: 400, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    // SECURITY: Authorize PII disclosure.
    // Only return name/address/zip when the caller is either:
    //   (a) authenticated as the OWNER of `store_id`, OR
    //   (b) authenticated as a customer whose stored phone matches `sanitizedPhone`.
    // Unauthenticated or unauthorized callers receive a boolean `found` flag only.
    let canReturnPII = false;
    const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
    if (authHeader?.toLowerCase().startsWith("bearer ")) {
      const token = authHeader.replace(/^[Bb]earer\s+/, "");
      const { data: claimsData } = await supabaseAdmin.auth.getClaims(token);
      const userId = claimsData?.claims?.sub as string | undefined;
      if (userId) {
        // (a) Store owner of the requested store
        const { data: ownedStore } = await supabaseAdmin
          .from("stores")
          .select("id")
          .eq("id", store_id)
          .eq("user_id", userId)
          .maybeSingle();
        if (ownedStore) {
          canReturnPII = true;
        } else {
          // (b) Customer's own phone
          const { data: ownCustomer } = await supabaseAdmin
            .from("customers")
            .select("phone")
            .eq("id", userId)
            .maybeSingle();
          const callerPhone = (ownCustomer?.phone || "").replace(/\D/g, "");
          if (callerPhone && callerPhone === sanitizedPhone) {
            canReturnPII = true;
          }
        }
      }
    }


    // Try store_customers first (consolidated, most up-to-date data)
    // Scoped to the requested store_id only.
    const { data: scData } = await supabaseAdmin
      .from("store_customers")
      .select("customer_name, delivery_address, delivery_zip_code")
      .eq("customer_phone", sanitizedPhone)
      .eq("store_id", store_id)
      .order("last_order_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // SECURITY: Do NOT return high-sensitivity PII (email, CPF/document)
    // to anonymous callers. Only return the minimum needed for checkout autofill:
    // name, address and zip_code.
    if (scData) {
      const payload: Record<string, unknown> = { found: true };
      if (canReturnPII) {
        payload.name = scData.customer_name || "";
        payload.address = scData.delivery_address || "";
        payload.zip_code = scData.delivery_zip_code || "";
      }
      return new Response(
        JSON.stringify(payload),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    // Fallback to orders table — also scoped to the requested store
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("customer_name, delivery_address, delivery_zip_code")
      .eq("customer_phone", sanitizedPhone)
      .eq("store_id", store_id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return new Response(
        JSON.stringify({ found: false }),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    const payload: Record<string, unknown> = { found: true };
    if (canReturnPII) {
      payload.name = data.customer_name || "";
      payload.address = data.delivery_address || "";
      payload.zip_code = data.delivery_zip_code || "";
    }
    return new Response(
      JSON.stringify(payload),
      { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("lookup-customer error:", e);
    return new Response(
      JSON.stringify({ found: false }),
      { status: 500, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
    );
  }
});
