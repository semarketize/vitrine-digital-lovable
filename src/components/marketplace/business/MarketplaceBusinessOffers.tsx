import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Flame } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface Product {
  id: string;
  name: string;
  current_price: number;
  original_price: number | null;
  product_images: { image_url: string }[];
}

interface MarketplaceBusinessOffersProps {
  storeId: string;
}

export function MarketplaceBusinessOffers({ storeId }: MarketplaceBusinessOffersProps) {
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

  if (!products?.length) return null;

  const calculateDiscount = (current: number, original: number) => {
    return Math.round(((original - current) / original) * 100);
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Flame className="h-5 w-5 text-orange-500" />
        <h2 className="text-lg font-semibold">Ofertas do Dia</h2>
      </div>
      
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
        {products.map((product) => (
          <div
            key={product.id}
            className="flex-shrink-0 w-40 sm:w-48 rounded-xl overflow-hidden border bg-card hover:shadow-lg transition-shadow group"
          >
            <div className="relative aspect-square bg-muted overflow-hidden">
              {product.product_images?.[0]?.image_url ? (
                <img
                  src={product.product_images[0].image_url}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
                  Sem imagem
                </div>
              )}
              {product.original_price && (
                <Badge className="absolute top-2 left-2 bg-orange-500 hover:bg-orange-600 text-white border-0 font-semibold">
                  -{calculateDiscount(product.current_price, product.original_price)}%
                </Badge>
              )}
            </div>
            <div className="p-3 space-y-1">
              <p className="text-sm font-medium line-clamp-2 leading-tight">{product.name}</p>
              <div className="pt-1">
                {product.original_price && (
                  <p className="text-xs text-muted-foreground line-through">
                    {formatCurrency(product.original_price)}
                  </p>
                )}
                <p className="text-lg font-bold text-green-600 dark:text-green-500">
                  {formatCurrency(product.current_price)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
