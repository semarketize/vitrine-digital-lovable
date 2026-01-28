import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface PlanFeatures {
  marketplace_profile?: boolean;
  marketplace_highlights?: boolean;
  store_reviews?: boolean;
  coupons?: boolean;
  own_store?: boolean;
  orders_management?: boolean;
  reports?: boolean;
  shipping_zones?: boolean;
  advanced_settings?: boolean;
  email_notifications?: boolean;
  activity_logs?: boolean;
  product_variants?: boolean;
}

interface PlanLimits {
  max_products: number | null;
  max_images_per_product: number | null;
  max_categories: number | null;
  max_coupons: number | null;
  max_banners: number | null;
}

interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  features: PlanFeatures;
  limits: PlanLimits;
}

interface Subscription {
  id: string;
  status: string;
  started_at: string;
  trial_ends_at: string | null;
  expires_at: string | null;
  custom_limits: PlanLimits | null;
}

interface ResourceCounts {
  products: number;
  coupons: number;
  categories: number;
  banners: number;
}

interface UserStore {
  id: string;
  name: string;
}

export function useSubscription(userId?: string) {
  // Fetch user's stores
  const { data: userStores } = useQuery({
    queryKey: ["user-stores", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("id, name")
        .eq("user_id", userId!);

      if (error) throw error;
      return data as UserStore[];
    },
  });

  // Fetch subscription with plan details from user_subscriptions
  const { data: subscriptionData, isLoading: isLoadingSubscription } = useQuery({
    queryKey: ["user-subscription", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_subscriptions")
        .select(`
          *,
          plan:subscription_plans(*)
        `)
        .eq("user_id", userId!)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });

  // Fetch resource counts across ALL user's stores
  const safeUserStores = Array.isArray(userStores) ? userStores : [];
  
  const { data: resourceCounts, isLoading: isLoadingCounts } = useQuery({
    queryKey: ["user-resource-counts", userId, safeUserStores.map(s => s.id)],
    enabled: !!userId && safeUserStores.length > 0,
    queryFn: async () => {
      const storeIds = safeUserStores.map(s => s.id);

      const [productsRes, couponsRes, categoriesRes, bannersRes] = await Promise.all([
        supabase.from("products").select("id", { count: "exact", head: true }).in("store_id", storeIds),
        supabase.from("discount_coupons").select("id", { count: "exact", head: true }).in("store_id", storeIds),
        supabase.from("product_categories").select("id", { count: "exact", head: true }).in("store_id", storeIds),
        supabase.from("store_banners").select("id", { count: "exact", head: true }).in("store_id", storeIds),
      ]);

      return {
        products: productsRes.count || 0,
        coupons: couponsRes.count || 0,
        categories: categoriesRes.count || 0,
        banners: bannersRes.count || 0,
      } as ResourceCounts;
    },
  });

  const plan: Plan | null = subscriptionData?.plan ? {
    id: subscriptionData.plan.id,
    name: subscriptionData.plan.name,
    slug: subscriptionData.plan.slug,
    description: subscriptionData.plan.description,
    features: subscriptionData.plan.features as PlanFeatures,
    limits: {
      max_products: subscriptionData.plan.max_products,
      max_images_per_product: subscriptionData.plan.max_images_per_product,
      max_categories: subscriptionData.plan.max_categories,
      max_coupons: subscriptionData.plan.max_coupons,
      max_banners: subscriptionData.plan.max_banners,
    },
  } : null;

  const parseCustomLimits = (limits: unknown): PlanLimits | null => {
    if (!limits || typeof limits !== 'object') return null;
    const obj = limits as Record<string, unknown>;
    return {
      max_products: typeof obj.max_products === 'number' ? obj.max_products : null,
      max_images_per_product: typeof obj.max_images_per_product === 'number' ? obj.max_images_per_product : null,
      max_categories: typeof obj.max_categories === 'number' ? obj.max_categories : null,
      max_coupons: typeof obj.max_coupons === 'number' ? obj.max_coupons : null,
      max_banners: typeof obj.max_banners === 'number' ? obj.max_banners : null,
    };
  };

  const subscription: Subscription | null = subscriptionData ? {
    id: subscriptionData.id,
    status: subscriptionData.status,
    started_at: subscriptionData.started_at,
    trial_ends_at: subscriptionData.trial_ends_at,
    expires_at: subscriptionData.expires_at,
    custom_limits: parseCustomLimits(subscriptionData.custom_limits),
  } : null;

  // Get effective limits (custom_limits override plan limits)
  const getEffectiveLimit = (key: keyof PlanLimits): number | null => {
    if (subscription?.custom_limits?.[key] !== undefined) {
      return subscription.custom_limits[key];
    }
    return plan?.limits[key] ?? null;
  };

  // Check if can add resource
  const canAddResource = (resourceType: keyof ResourceCounts): boolean => {
    if (!resourceCounts) return true;
    
    const limitKey = `max_${resourceType}` as keyof PlanLimits;
    const limit = getEffectiveLimit(limitKey);
    
    if (limit === null) return true; // null = unlimited
    return resourceCounts[resourceType] < limit;
  };

  // Get remaining count for resource
  const getRemaining = (resourceType: keyof ResourceCounts): number | null => {
    if (!resourceCounts) return null;
    
    const limitKey = `max_${resourceType}` as keyof PlanLimits;
    const limit = getEffectiveLimit(limitKey);
    
    if (limit === null) return null; // null = unlimited
    return Math.max(0, limit - resourceCounts[resourceType]);
  };

  // Check if has feature
  const hasFeature = (featureName: keyof PlanFeatures): boolean => {
    if (!plan?.features) return false;
    return plan.features[featureName] === true;
  };

  // Check subscription status
  const isActive = subscription?.status === "active";
  const isTrial = subscription?.status === "trial";
  const isExpired = subscription?.status === "expired" || 
    (subscription?.expires_at && new Date(subscription.expires_at) < new Date());

  return {
    plan,
    subscription,
    resourceCounts,
    userStores: userStores || [],
    isLoading: isLoadingSubscription || isLoadingCounts,

    // Resource checks
    canAddProduct: canAddResource("products"),
    canAddCoupon: canAddResource("coupons"),
    canAddCategory: canAddResource("categories"),
    canAddBanner: canAddResource("banners"),

    // Remaining counts
    productsRemaining: getRemaining("products"),
    couponsRemaining: getRemaining("coupons"),
    categoriesRemaining: getRemaining("categories"),
    bannersRemaining: getRemaining("banners"),

    // Limits
    getEffectiveLimit,
    maxImagesPerProduct: getEffectiveLimit("max_images_per_product"),

    // Features
    hasFeature,

    // Status
    isActive,
    isTrial,
    isExpired,
  };
}