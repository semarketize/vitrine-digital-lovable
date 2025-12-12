import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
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
      
      <Carousel
        opts={{ align: "start", loop: products.length > 4 }}
        className="w-full"
      >
        <CarouselContent className="-ml-2 sm:-ml-4">
          {products.map((product) => (
            <CarouselItem
              key={product.id}
              className="pl-2 sm:pl-4 basis-1/2 sm:basis-1/3 lg:basis-1/4"
            >
              <div className="rounded-xl overflow-hidden border bg-card hover:shadow-md transition-shadow">
                <div className="relative aspect-square bg-muted">
                  {product.product_images?.[0]?.image_url ? (
                    <img
                      src={product.product_images[0].image_url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      Sem imagem
                    </div>
                  )}
                  {product.original_price && (
                    <Badge className="absolute top-2 left-2 bg-red-500 hover:bg-red-600">
                      -{calculateDiscount(product.current_price, product.original_price)}%
                    </Badge>
                  )}
                </div>
                <div className="p-3">
                  <p className="text-sm font-medium line-clamp-2">{product.name}</p>
                  <div className="mt-2">
                    {product.original_price && (
                      <p className="text-xs text-muted-foreground line-through">
                        {formatCurrency(product.original_price)}
                      </p>
                    )}
                    <p className="text-lg font-bold text-primary">
                      {formatCurrency(product.current_price)}
                    </p>
                  </div>
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        {products.length > 4 && (
          <>
            <CarouselPrevious className="hidden sm:flex -left-4" />
            <CarouselNext className="hidden sm:flex -right-4" />
          </>
        )}
      </Carousel>
    </section>
  );
}
