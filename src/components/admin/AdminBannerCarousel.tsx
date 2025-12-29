import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";
import Autoplay from "embla-carousel-autoplay";
import { useRef } from "react";

export function AdminBannerCarousel() {
  const plugin = useRef(Autoplay({ delay: 5000, stopOnInteraction: true }));

  const { data: banners } = useQuery({
    queryKey: ["admin-banners"],
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("marketing_banners")
        .select("*")
        .in("position", ["admin", "both"])
        .eq("is_active", true)
        .or(`start_date.is.null,start_date.lte.${now}`)
        .or(`end_date.is.null,end_date.gte.${now}`)
        .order("display_order", { ascending: true });

      if (error) throw error;
      return data || [];
    },
  });

  if (!banners || banners.length === 0) return null;

  return (
    <div className="mb-6">
      <Carousel
        opts={{ align: "start", loop: true }}
        plugins={[plugin.current]}
        className="w-full"
        onMouseEnter={() => plugin.current.stop()}
        onMouseLeave={() => plugin.current.reset()}
      >
        <CarouselContent>
          {banners.map((banner) => {
            // Use admin-specific image if available, otherwise fallback to main image
            const imageUrl = banner.admin_image_url || banner.image_url;
            
            // Skip banners without valid image URL
            if (!imageUrl || imageUrl.trim() === '') {
              return null;
            }
            
            return (
              <CarouselItem key={banner.id}>
                {banner.link_url ? (
                  <Link to={banner.link_url}>
                    <Card className="overflow-hidden border-0 shadow-md">
                      <img
                        src={imageUrl}
                        alt={banner.title}
                        className="w-full h-[120px] md:h-[160px] object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </Card>
                  </Link>
                ) : (
                  <Card className="overflow-hidden border-0 shadow-md">
                    <img
                      src={imageUrl}
                      alt={banner.title}
                      className="w-full h-[120px] md:h-[160px] object-cover"
                    />
                  </Card>
                )}
              </CarouselItem>
            );
          })}
        </CarouselContent>
        {banners.length > 1 && (
          <>
            <CarouselPrevious className="left-2" />
            <CarouselNext className="right-2" />
          </>
        )}
      </Carousel>
    </div>
  );
}
