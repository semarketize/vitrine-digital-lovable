import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { useState, useCallback, useEffect, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useMarketplaceAuth } from "@/contexts/MarketplaceAuthContext";
import { CriticalImagePreloader } from "./CriticalImagePreloader";

interface GeoBannerCarouselProps {
  citySlug?: string;
  cityState?: string;
}

interface Banner {
  id: string;
  title: string;
  image_url: string;
  mobile_image_url: string | null;
  link_url: string | null;
  display_order: number | null;
  target_type: string | null;
  target_states: string[] | null;
  target_cities: string[] | null;
}

export function GeoBannerCarousel({ citySlug, cityState }: GeoBannerCarouselProps) {
  const { requireAuth } = useMarketplaceAuth();
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [
    Autoplay({ delay: 5000, stopOnInteraction: false }),
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const { data: banners, isLoading, isError } = useQuery({
    queryKey: ["geo-banners", citySlug, cityState],
    queryFn: async () => {
      const now = new Date().toISOString();
      
      const { data, error } = await supabase
        .from("marketing_banners")
        .select("*")
        .eq("is_active", true)
        .in("position", ["marketplace", "both"])
        .or(`start_date.is.null,start_date.lte.${now}`)
        .or(`end_date.is.null,end_date.gte.${now}`)
        .order("display_order", { ascending: true });

      if (error) throw error;

      // Filter by geo-targeting on client side
      const filtered = (data || []).filter((banner: Banner) => {
        const targetType = banner.target_type || "all";
        
        if (targetType === "all") return true;
        
        if (targetType === "state" && cityState) {
          const states = banner.target_states || [];
          return states.includes(cityState);
        }
        
        if (targetType === "city" && citySlug) {
          const cities = banner.target_cities || [];
          return cities.includes(citySlug);
        }
        
        return false;
      });

      return filtered as Banner[];
    },
    retry: 2,
  });

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  // Extract and deduplicate banners
  const uniqueBanners = useMemo(() => {
    const seen = new Set<string>();
    return (banners || []).filter(banner => {
      if (seen.has(banner.image_url)) return false;
      seen.add(banner.image_url);
      return true;
    });
  }, [banners]);

  // Extract critical images for preloading (first banner)
  const criticalImages = useMemo(() => 
    uniqueBanners.slice(0, 1).map(b => b.image_url),
    [uniqueBanners]
  );

  if (isLoading) {
    return (
      <div className="w-full">
        <Skeleton className="w-full aspect-[1080/500] md:aspect-[1920/300] rounded-xl" />
      </div>
    );
  }

  // Silent fail on error - banners are not critical
  if (isError || uniqueBanners.length === 0) {
    return null;
  }

  const handleBannerClick = (banner: Banner) => {
    if (banner.link_url) {
      requireAuth(() => {
        window.open(banner.link_url!, "_blank", "noopener,noreferrer");
      });
    }
  };

  const BannerImage = ({ banner, isPriority = false }: { banner: Banner; isPriority?: boolean }) => {
    const image = (
      <div className="aspect-[1080/500] md:aspect-[1920/300] relative">
        <picture>
          {banner.mobile_image_url && (
            <source media="(max-width: 767px)" srcSet={banner.mobile_image_url} />
          )}
          <source media="(min-width: 768px)" srcSet={banner.image_url} />
          <img
            src={banner.image_url}
            alt={banner.title}
            className="absolute inset-0 w-full h-full object-cover rounded-xl"
            loading={isPriority ? "eager" : "lazy"}
            decoding={isPriority ? "sync" : "async"}
            {...(isPriority ? { fetchPriority: "high" as const } : {})}
          />
        </picture>
      </div>
    );

    if (banner.link_url) {
      return (
        <button
          onClick={() => handleBannerClick(banner)}
          className="block w-full cursor-pointer"
        >
          {image}
        </button>
      );
    }

    return image;
  };

  // Single banner - no carousel
  if (uniqueBanners.length === 1) {
    return (
      <section className="w-full rounded-xl ring-1 ring-border/20 shadow-sm overflow-hidden">
        <CriticalImagePreloader images={criticalImages} maxPreload={1} />
        <BannerImage banner={uniqueBanners[0]} isPriority />
      </section>
    );
  }

  return (
    <section className="relative group w-full">
      <CriticalImagePreloader images={criticalImages} maxPreload={1} />
      <div className="overflow-hidden rounded-xl ring-1 ring-border/20 shadow-sm" ref={emblaRef}>
        <div className="flex">
          {uniqueBanners.map((banner, index) => (
            <div key={banner.id} className="flex-[0_0_100%] min-w-0">
              <BannerImage banner={banner} isPriority={index === 0} />
            </div>
          ))}
        </div>
      </div>

      {/* Navigation arrows - desktop only */}
      <button
        type="button"
        onClick={scrollPrev}
        className={cn(
          "absolute left-2 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background rounded-full p-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex items-center justify-center",
          !canScrollPrev && "opacity-50 cursor-not-allowed"
        )}
        disabled={!canScrollPrev}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={scrollNext}
        className={cn(
          "absolute right-2 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background rounded-full p-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex items-center justify-center",
          !canScrollNext && "opacity-50 cursor-not-allowed"
        )}
        disabled={!canScrollNext}
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      {/* Pagination dots */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
        {uniqueBanners.map((_, index) => (
          <button
            key={index}
            onClick={() => emblaApi?.scrollTo(index)}
            className={cn(
              "w-2 h-2 rounded-full transition-all",
              index === selectedIndex
                ? "bg-primary w-4"
                : "bg-background/60 hover:bg-background/80"
            )}
          />
        ))}
      </div>
    </section>
  );
}
