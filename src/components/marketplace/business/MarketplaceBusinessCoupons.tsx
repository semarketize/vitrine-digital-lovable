import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { Badge } from "@/components/ui/badge";
import { Ticket } from "lucide-react";
import { toast } from "sonner";
import Autoplay from "embla-carousel-autoplay";

interface Coupon {
  id: string;
  code: string;
  discount_type: "fixed" | "percentage";
  discount_value: number;
  description: string | null;
}

interface MarketplaceBusinessCouponsProps {
  storeId: string;
}

export function MarketplaceBusinessCoupons({ storeId }: MarketplaceBusinessCouponsProps) {
  const { data: coupons } = useQuery({
    queryKey: ["marketplace-business-coupons", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("discount_coupons")
        .select("*")
        .eq("store_id", storeId)
        .eq("is_active", true)
        .or("valid_until.is.null,valid_until.gte.now()");

      if (error) throw error;
      return data as Coupon[];
    },
  });

  if (!coupons?.length) return null;

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Código copiado!");
  };

  const formatDiscount = (coupon: Coupon) => {
    if (coupon.discount_type === "percentage") {
      return `${coupon.discount_value}% OFF`;
    }
    return `R$ ${coupon.discount_value.toFixed(2)} OFF`;
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Ticket className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold">Cupons Disponíveis</h2>
      </div>
      
      <Carousel
        opts={{ align: "start", loop: coupons.length > 3 }}
        plugins={[Autoplay({ delay: 4000, stopOnInteraction: true })]}
        className="w-full"
      >
        <CarouselContent className="-ml-2 sm:-ml-4">
          {coupons.map((coupon) => (
            <CarouselItem
              key={coupon.id}
              className="pl-2 sm:pl-4 basis-1/2 sm:basis-1/3 lg:basis-1/4"
            >
              <button
                onClick={() => copyCode(coupon.code)}
                className="w-full p-4 rounded-xl border border-dashed border-primary/50 bg-primary/5 hover:bg-primary/10 transition-colors text-left"
              >
                <Badge variant="secondary" className="mb-2">
                  {formatDiscount(coupon)}
                </Badge>
                <p className="font-mono font-bold text-primary text-lg">
                  {coupon.code.slice(0, 4)}***
                </p>
                {coupon.description && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {coupon.description}
                  </p>
                )}
                <p className="text-xs text-primary mt-2">Clique para copiar</p>
              </button>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </section>
  );
}
