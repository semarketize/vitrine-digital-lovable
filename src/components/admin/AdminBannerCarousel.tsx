import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";
import Autoplay from "embla-carousel-autoplay";
import { useRef, useMemo } from "react";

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

  // Deduplicate banners by image_url
  const uniqueBanners = useMemo(() => {
    const seen = new Set<string>();
    return (banners || []).filter(banner => {
      const imageUrl = banner.admin_image_url || banner.image_url;
      if (!imageUrl || seen.has(imageUrl)) return false;
      seen.add(imageUrl);
      return true;
    });
  }, [banners]);

  if (uniqueBanners.length === 0) return null;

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
        {uniqueBanners.map((banner) => {
            // Use unified image fields with fallback
            const imageUrl = banner.admin_image_url || banner.image_url;
            const mobileImageUrl = banner.admin_mobile_image_url || banner.mobile_image_url || imageUrl;
            
            return (
              <CarouselItem key={banner.id}>
                {banner.link_url ? (
                  <Link to={banner.link_url}>
                    <Card className="overflow-hidden border-0 shadow-md rounded-xl">
                      <div className="aspect-[1080/500] md:aspect-[1920/300] relative">
                        <picture>
                          <source 
                            media="(max-width: 767px)" 
                            srcSet={mobileImageUrl} 
                          />
                          <img
                            src={imageUrl}
                            alt={banner.title}
                            className="absolute inset-0 w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                          />
                        </picture>
                      </div>
                    </Card>
                  </Link>
                ) : (
                  <Card className="overflow-hidden border-0 shadow-md rounded-xl">
                    <div className="aspect-[1080/500] md:aspect-[1920/300] relative">
                      <picture>
                        <source 
                          media="(max-width: 767px)" 
                          srcSet={mobileImageUrl} 
                        />
                        <img
                          src={imageUrl}
                          alt={banner.title}
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      </picture>
                    </div>
                  </Card>
                )}
              </CarouselItem>
            );
          })}
        </CarouselContent>
        {uniqueBanners.length > 1 && (
          <>
            <CarouselPrevious className="left-2" />
            <CarouselNext className="right-2" />
          </>
        )}
      </Carousel>
    </div>
  );
}
