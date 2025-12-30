import { memo, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, ArrowRight, Flame } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { MarketplaceProductCard } from "./MarketplaceProductCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";

interface TrendingProduct {
  id: string;
  name: string;
  current_price: number;
  original_price: number | null;
  discount_active: boolean;
  image_url: string | null;
  store_id: string;
  store_name: string;
  store_slug: string;
  store_logo: string | null;
  trending_score: number;
  weekly_sales: number;
}

interface TrendingProductsSectionProps {
  cityName: string;
  citySlug: string;
  maxItems?: number;
}

export const TrendingProductsSection = memo(function TrendingProductsSection({
  cityName,
  citySlug,
  maxItems = 8,
}: TrendingProductsSectionProps) {
  const navigate = useNavigate();

  const { data: trendingProducts, isLoading } = useQuery({
    queryKey: ["trending-products", citySlug, maxItems],
    queryFn: async () => {
      // Get products with sales data from last 7 days
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      // First, get order items from the last 7 days with product info
      const { data: salesData } = await supabase
        .from("order_items")
        .select(`
          product_id,
          quantity,
          orders!inner(created_at, store_id)
        `)
        .gte("orders.created_at", sevenDaysAgo.toISOString());

      // Aggregate sales by product
      const salesByProduct: Record<string, number> = {};
      salesData?.forEach((item) => {
        if (item.product_id) {
          salesByProduct[item.product_id] = (salesByProduct[item.product_id] || 0) + item.quantity;
        }
      });

      // Get favorites from last 7 days
      const { data: favoritesData } = await supabase
        .from("customer_favorites")
        .select("product_id")
        .gte("created_at", sevenDaysAgo.toISOString())
        .not("product_id", "is", null);

      // Aggregate favorites by product
      const favoritesByProduct: Record<string, number> = {};
      favoritesData?.forEach((item) => {
        if (item.product_id) {
          favoritesByProduct[item.product_id] = (favoritesByProduct[item.product_id] || 0) + 1;
        }
      });

      // Get products from stores in this city
      const { data: products, error } = await supabase
        .from("products")
        .select(`
          id,
          name,
          current_price,
          original_price,
          discount_active,
          rating_average,
          rating_count,
          is_featured,
          created_at,
          stores!inner(
            id,
            name,
            slug,
            logo_url,
            city,
            is_marketplace_visible,
            is_blocked
          )
        `)
        .eq("is_active", true)
        .eq("stores.is_marketplace_visible", true)
        .eq("stores.is_blocked", false)
        .ilike("stores.city", cityName)
        .limit(50);

      if (error) throw error;

      // Get product images
      const productIds = products?.map(p => p.id) || [];
      const { data: images } = await supabase
        .from("product_images")
        .select("product_id, image_url")
        .in("product_id", productIds)
        .eq("order_position", 0);

      const imageMap: Record<string, string> = {};
      images?.forEach((img) => {
        imageMap[img.product_id] = img.image_url;
      });

      // Calculate trending score for each product
      const productsWithScore = products?.map((product) => {
        const sales = salesByProduct[product.id] || 0;
        const favorites = favoritesByProduct[product.id] || 0;
        const ratingScore = (product.rating_average || 0) * (product.rating_count || 0);
        const featuredBonus = product.is_featured ? 5 : 0;

        // Trending score formula
        const trendingScore = (sales * 10) + (favorites * 5) + (ratingScore * 2) + featuredBonus;

        return {
          id: product.id,
          name: product.name,
          current_price: product.current_price,
          original_price: product.original_price,
          discount_active: product.discount_active,
          image_url: imageMap[product.id] || null,
          store_id: product.stores.id,
          store_name: product.stores.name,
          store_slug: product.stores.slug,
          store_logo: product.stores.logo_url,
          trending_score: trendingScore,
          weekly_sales: sales,
        };
      }) || [];

      // Sort by trending score and take top items
      const sorted = productsWithScore
        .sort((a, b) => b.trending_score - a.trending_score)
        .slice(0, maxItems);

      // If no trending products with score > 0, get featured/recent products
      if (sorted.length === 0 || sorted.every(p => p.trending_score === 0)) {
        const fallbackProducts = productsWithScore
          .sort((a, b) => {
            // Prioritize featured, then discount, then random
            if (a.discount_active && !b.discount_active) return -1;
            if (!a.discount_active && b.discount_active) return 1;
            return 0;
          })
          .slice(0, maxItems);
        return fallbackProducts;
      }

      return sorted;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes cache
    enabled: !!cityName,
  });

  const hasProducts = trendingProducts && trendingProducts.length > 0;

  if (isLoading) {
    return (
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />
          ))}
        </div>
      </section>
    );
  }

  if (!hasProducts) return null;

  return (
    <section className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-orange-100 to-red-100 dark:from-orange-900/30 dark:to-red-900/30 rounded-xl shadow-sm">
            <Flame className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600 dark:text-orange-400" />
          </div>
          <div>
            <h2 className="text-base sm:text-xl font-bold flex items-center gap-2">
              Em Alta
              <span className="text-[10px] sm:text-xs font-medium text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-900/30 px-2 py-0.5 rounded-full">
                Esta semana
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Produtos mais vendidos e populares
            </p>
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          className="text-primary gap-1 hover:bg-primary/10"
          onClick={() => navigate(`/${citySlug}/em-alta`)}
        >
          <span className="hidden sm:inline">Ver todos</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {trendingProducts.map((product, index) => (
          <div key={product.id} className="relative">
            {/* Top 3 ranking badge */}
            {index < 3 && product.trending_score > 0 && (
              <div className={`absolute -top-1.5 -left-1.5 z-20 w-6 h-6 rounded-full text-white text-xs font-bold flex items-center justify-center shadow-lg ${
                index === 0 
                  ? "bg-gradient-to-br from-yellow-400 to-orange-500" 
                  : index === 1 
                    ? "bg-gradient-to-br from-gray-300 to-gray-500" 
                    : "bg-gradient-to-br from-orange-300 to-orange-600"
              }`}>
                {index + 1}
              </div>
            )}
            <MarketplaceProductCard
              productId={product.id}
              productName={product.name}
              productImage={product.image_url || undefined}
              currentPrice={product.discount_active && product.original_price ? product.current_price : product.current_price}
              originalPrice={product.discount_active ? product.original_price || undefined : undefined}
              discountActive={product.discount_active}
              storeName={product.store_name}
              storeSlug={product.store_slug}
              storeLogo={product.store_logo || undefined}
              citySlug={citySlug}
              isTrending
            />
          </div>
        ))}
      </div>
    </section>
  );
});
