import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Flame } from "lucide-react";
import { SectionHeader, HorizontalScroll } from "../shared";
import { OfferProductCard } from "./OfferProductCard";
import { PromotionBannerCard } from "./PromotionBannerCard";

interface Product {
  id: string;
  name: string;
  current_price: number;
  original_price: number | null;
  product_images: { image_url: string }[];
}

interface PromotionBanner {
  id: string;
  title: string | null;
  image_url: string;
  destination_type: string;
  destination_url: string | null;
  destination_message: string | null;
  order_position: number;
  is_active: boolean;
}

interface MarketplaceBusinessOffersProps {
  storeId: string;
  storeWhatsapp?: string;
}

export function MarketplaceBusinessOffers({ storeId, storeWhatsapp }: MarketplaceBusinessOffersProps) {
  // Fetch products with active discounts
  const { data: products } = useQuery({
    queryKey: ["marketplace-business-offers", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, current_price, original_price, product_images(image_url)")
        .eq("store_id", storeId)
        .eq("is_active", true)
        .eq("discount_active", true)
        .not("original_price", "is", null)
        .gt("original_price", 0)
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) throw error;
      return data as Product[];
    },
  });

  // Fetch promotion banners
  const { data: banners } = useQuery({
    queryKey: ["promotion-banners", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("promotion_banners")
        .select("*")
        .eq("store_id", storeId)
        .eq("is_active", true)
        .order("order_position");

      if (error) throw error;
      return data as PromotionBanner[];
    },
  });

  const hasProducts = products && products.length > 0;
  const hasBanners = banners && banners.length > 0;

  // If no products and no banners, don't render the section
  if (!hasProducts && !hasBanners) return null;

  return (
    <section className="space-y-4">
      <SectionHeader
        icon={Flame}
        iconBgColor="from-orange-100 to-amber-100 dark:from-orange-900/30 dark:to-amber-900/30"
        iconColor="text-orange-500"
        title="Ofertas do Dia"
      />
      
      <div className="space-y-3">
        {/* Line 1: Products with discounts */}
        {hasProducts && (
          <HorizontalScroll>
            {products.map((product) => (
              <OfferProductCard key={product.id} product={product} />
            ))}
          </HorizontalScroll>
        )}

        {/* Line 2: Promotion banners (3:4 vertical) */}
        {hasBanners && (
          <HorizontalScroll>
            {banners.map((banner) => (
              <PromotionBannerCard 
                key={banner.id} 
                banner={banner} 
                storeWhatsapp={storeWhatsapp}
              />
            ))}
          </HorizontalScroll>
        )}
      </div>
    </section>
  );
}
