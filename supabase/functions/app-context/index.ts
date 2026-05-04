import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function privacyName(name?: string | null): string {
  if (!name) return "Cliente";
  const parts = name.trim().split(/\s+/);
  const first = parts[0] ?? "Cliente";
  const lastInitial = parts.length > 1 ? ` ${parts[parts.length - 1][0]?.toUpperCase()}.` : "";
  return `${first}${lastInitial}`;
}

function clamp(n: unknown, def: number, max: number): number {
  const v = typeof n === "number" ? n : parseInt(String(n ?? ""), 10);
  if (!Number.isFinite(v) || v <= 0) return def;
  return Math.min(Math.floor(v), max);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const auth = req.headers.get("Authorization") || req.headers.get("authorization");
    if (!auth || !auth.toLowerCase().startsWith("bearer ")) {
      return json({ error: "Unauthorized" }, 401);
    }
    const apiKey = auth.slice(7).trim();
    if (!apiKey) return json({ error: "Unauthorized" }, 401);

    const keyHash = await sha256Hex(apiKey);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );

    const { data: keyRow, error: keyErr } = await supabase
      .from("external_api_keys")
      .select("id, user_id, revoked_at")
      .eq("key_hash", keyHash)
      .is("revoked_at", null)
      .maybeSingle();

    if (keyErr || !keyRow) return json({ error: "Invalid API key" }, 401);

    // Update last_used_at (non-blocking)
    supabase
      .from("external_api_keys")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", keyRow.id)
      .then(() => {});

    // Parse params
    let params: Record<string, unknown> = {};
    if (req.method === "POST") {
      try {
        params = await req.json();
      } catch (_) {
        params = {};
      }
    }
    const url = new URL(req.url);
    for (const [k, v] of url.searchParams.entries()) {
      if (!(k in params)) params[k] = v;
    }

    const windowDays = clamp(params.window_days, 365, 365);
    const maxCustomers = clamp(params.max_customers, 5000, 5000);
    const maxActivities = clamp(params.max_activities, 20000, 20000);
    const topProducts = clamp(params.top_products, 20, 50);

    const sinceDate = new Date(Date.now() - windowDays * 86400000);
    const since = sinceDate.toISOString();

    // Resolve stores for this user (own stores + via store_users)
    const { data: ownStores } = await supabase
      .from("stores")
      .select("id, name, is_blocked, is_active")
      .eq("user_id", keyRow.user_id);

    const { data: linkedStores } = await supabase
      .from("store_users")
      .select("store_id")
      .eq("user_id", keyRow.user_id);

    const storeIds = new Set<string>((ownStores ?? []).map((s: any) => s.id));
    for (const r of linkedStores ?? []) storeIds.add((r as any).store_id);
    const storeIdList = Array.from(storeIds);

    if (storeIdList.length === 0) {
      return json({
        app: "vitrine",
        summary: {
          products_active: 0,
          orders_in_window: 0,
          gmv: 0,
          avg_ticket: 0,
          unique_customers: 0,
          active_coupons: 0,
          store_status: "no_store",
        },
        customers: [],
        recent_activity: [],
        products: [],
      });
    }

    // Summary: products active
    const { count: productsActive } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .in("store_id", storeIdList)
      .eq("is_active", true);

    // Active coupons
    const { count: activeCoupons } = await supabase
      .from("discount_coupons")
      .select("id", { count: "exact", head: true })
      .in("store_id", storeIdList)
      .eq("is_active", true);

    // Orders in window
    const { data: orders } = await supabase
      .from("orders")
      .select("id, store_id, customer_id, customer_name, customer_phone, total_amount, status, created_at")
      .in("store_id", storeIdList)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(maxActivities);

    const ordersList = orders ?? [];
    const gmv = ordersList.reduce((s, o: any) => s + Number(o.total_amount || 0), 0);
    const ordersCount = ordersList.length;
    const avgTicket = ordersCount ? gmv / ordersCount : 0;

    // Build customers map keyed by external_id
    const custMap = new Map<string, {
      external_id: string;
      display_name: string;
      first_seen_at: string;
      last_seen_at: string;
      lifetime_value: number;
      interactions_count: number;
      tags: string[];
      status: string;
    }>();

    for (const o of ordersList) {
      const oo: any = o;
      let externalId: string;
      if (oo.customer_id) {
        externalId = oo.customer_id;
      } else {
        const phone = (oo.customer_phone || "").replace(/\D/g, "");
        externalId = phone ? `guest:${await sha256Hex(phone)}` : `guest:order:${oo.id}`;
      }
      const existing = custMap.get(externalId);
      const created = oo.created_at;
      const total = Number(oo.total_amount || 0);
      if (existing) {
        existing.lifetime_value += total;
        existing.interactions_count += 1;
        if (created < existing.first_seen_at) existing.first_seen_at = created;
        if (created > existing.last_seen_at) existing.last_seen_at = created;
      } else {
        custMap.set(externalId, {
          external_id: externalId,
          display_name: privacyName(oo.customer_name),
          first_seen_at: created,
          last_seen_at: created,
          lifetime_value: total,
          interactions_count: 1,
          tags: [],
          status: "active",
        });
      }
    }

    let customers = Array.from(custMap.values());

    // Compute p90 LTV for vip tag
    if (customers.length > 0) {
      const sortedLtv = customers.map((c) => c.lifetime_value).sort((a, b) => a - b);
      const p90Idx = Math.floor(sortedLtv.length * 0.9);
      const p90 = sortedLtv[Math.min(p90Idx, sortedLtv.length - 1)] ?? 0;
      for (const c of customers) {
        if (c.lifetime_value > p90 && p90 > 0) c.tags.push("vip");
        if (c.interactions_count >= 3) c.tags.push("recorrente");
      }
    }

    // Sort customers by last_seen_at desc, cap
    customers.sort((a, b) => (a.last_seen_at < b.last_seen_at ? 1 : -1));
    customers = customers.slice(0, maxCustomers);

    // Order items in window for product aggregation
    const orderIds = ordersList.map((o: any) => o.id);
    let products: any[] = [];
    if (orderIds.length > 0) {
      // Chunk to avoid IN limits
      const chunkSize = 500;
      const items: any[] = [];
      for (let i = 0; i < orderIds.length; i += chunkSize) {
        const chunk = orderIds.slice(i, i + chunkSize);
        const { data: it } = await supabase
          .from("order_items")
          .select("product_id, product_name, quantity, unit_price, order_id")
          .in("order_id", chunk);
        if (it) items.push(...it);
      }

      const orderMeta = new Map<string, { customer_key: string; created_at: string }>();
      for (const o of ordersList) {
        const oo: any = o;
        const key = oo.customer_id
          ? oo.customer_id
          : (oo.customer_phone || "").replace(/\D/g, "") || `order:${oo.id}`;
        orderMeta.set(oo.id, { customer_key: key, created_at: oo.created_at });
      }

      const prodMap = new Map<string, {
        external_id: string;
        name: string;
        orders_count: number;
        revenue: number;
        unique_buyers: Set<string>;
        last_order_at: string;
        order_ids: Set<string>;
      }>();

      for (const it of items) {
        if (!it.product_id) continue;
        const meta = orderMeta.get(it.order_id);
        if (!meta) continue;
        const existing = prodMap.get(it.product_id);
        const revenue = Number(it.quantity || 0) * Number(it.unit_price || 0);
        if (existing) {
          existing.revenue += revenue;
          existing.unique_buyers.add(meta.customer_key);
          existing.order_ids.add(it.order_id);
          if (meta.created_at > existing.last_order_at) existing.last_order_at = meta.created_at;
        } else {
          prodMap.set(it.product_id, {
            external_id: it.product_id,
            name: it.product_name,
            orders_count: 0,
            revenue,
            unique_buyers: new Set([meta.customer_key]),
            last_order_at: meta.created_at,
            order_ids: new Set([it.order_id]),
          });
        }
      }

      const allProducts = Array.from(prodMap.values()).map((p) => ({
        external_id: p.external_id,
        name: p.name,
        orders_count: p.order_ids.size,
        revenue: Math.round(p.revenue * 100) / 100,
        unique_buyers: p.unique_buyers.size,
        last_order_at: p.last_order_at,
      }));

      allProducts.sort((a, b) => b.revenue - a.revenue);
      const top = allProducts.slice(0, topProducts);
      const rest = allProducts.slice(topProducts);
      products = top;
      if (rest.length > 0) {
        const otherRevenue = rest.reduce((s, p) => s + p.revenue, 0);
        const otherOrders = rest.reduce((s, p) => s + p.orders_count, 0);
        const otherBuyers = rest.reduce((s, p) => s + p.unique_buyers, 0);
        products.push({
          is_other: true,
          external_id: "other",
          name: `Outros (${rest.length} produtos)`,
          orders_count: otherOrders,
          revenue: Math.round(otherRevenue * 100) / 100,
          unique_buyers: otherBuyers,
          last_order_at: null,
        });
      }
    }

    // Recent activity
    const recentActivity = ordersList.map((o: any) => ({
      activity_type: "order",
      occurred_at: o.created_at,
      value: Number(o.total_amount || 0),
      dedupe_id: `vitrine:order:${o.id}`,
      payload: { order_status: o.status, items_count: 0 },
    }));

    // Compute store_status
    let storeStatus = "active";
    const blocked = (ownStores ?? []).some((s: any) => s.is_blocked);
    if (blocked) storeStatus = "blocked";

    return json({
      app: "vitrine",
      window_days: windowDays,
      summary: {
        products_active: productsActive ?? 0,
        orders_in_window: ordersCount,
        gmv: Math.round(gmv * 100) / 100,
        avg_ticket: Math.round(avgTicket * 100) / 100,
        unique_customers: custMap.size,
        active_coupons: activeCoupons ?? 0,
        store_status: storeStatus,
      },
      customers,
      recent_activity: recentActivity,
      products,
    });
  } catch (e) {
    console.error("app-context error:", e);
    return json({ error: (e as Error).message || "Internal error" }, 500);
  }
});
