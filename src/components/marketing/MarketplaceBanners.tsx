import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";
import Autoplay from "embla-carousel-autoplay";
import { useRef } from "react";

export function MarketplaceBanners() {
  const plugin = useRef(Autoplay({ delay: 5000, stopOnInteraction: true }));

  const { data: banners } = useQuery({
    queryKey: ["marketplace-banners"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketing_banners")
        .select("*")
        .in("position", ["marketplace", "both"])
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      if (error) throw error;
      return data || [];
    },
  });

  if (!banners || banners.length === 0) return null;

  return (
    <div className="my-8">
      <Carousel
        opts={{ align: "start", loop: true }}
        plugins={[plugin.current]}
        className="w-full"
        onMouseEnter={() => plugin.current.stop()}
        onMouseLeave={() => plugin.current.reset()}
      >
        <CarouselContent>
          {banners.map((banner) => (
            <CarouselItem key={banner.id}>
              {banner.link_url ? (
                <Link to={banner.link_url}>
                  <Card className="overflow-hidden border-0 shadow-lg">
                    <img
                      src={banner.image_url}
                      alt={banner.title}
                      className="w-full h-[200px] md:h-[300px] lg:h-[400px] object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </Card>
                </Link>
              ) : (
                <Card className="overflow-hidden border-0 shadow-lg">
                  <img
                    src={banner.image_url}
                    alt={banner.title}
                    className="w-full h-[200px] md:h-[300px] lg:h-[400px] object-cover"
                  />
                </Card>
              )}
            </CarouselItem>
          ))}
        </CarouselContent>
        {banners.length > 1 && (
          <>
            <CarouselPrevious className="left-4" />
            <CarouselNext className="right-4" />
          </>
        )}
      </Carousel>
    </div>
  );
}