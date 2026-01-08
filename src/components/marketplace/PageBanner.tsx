import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { useState, useCallback, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface PageBannerProps {
  placement: 'category' | 'promotions' | 'coupons' | 'search';
  citySlug?: string;
  cityState?: string;
  categoryId?: string;
  mobileOnly?: boolean;
  className?: string;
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
  target_categories: string[] | null;
  page_placement: string | null;
  mobile_only: boolean | null;
}

export function PageBanner({ 
  placement, 
  citySlug, 
  cityState,
  categoryId,
  mobileOnly = false,
  className 
}: PageBannerProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [
    Autoplay({ delay: 5000, stopOnInteraction: false }),
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const { data: banners, isLoading } = useQuery({
    queryKey: ["page-banners", placement, citySlug, cityState, categoryId],
    queryFn: async () => {
      const now = new Date().toISOString();
      
      const { data, error } = await supabase
        .from("marketing_banners")
        .select("*")
        .eq("is_active", true)
        .in("position", ["marketplace", "both"])
        .in("page_placement", [placement, "all"])
        .or(`start_date.is.null,start_date.lte.${now}`)
        .or(`end_date.is.null,end_date.gte.${now}`)
        .order("display_order", { ascending: true });

      if (error) throw error;

      // Filter by geo-targeting and category targeting on client side
      const filtered = (data || []).filter((banner: Banner) => {
        // Geo-targeting check
        const targetType = banner.target_type || "all";
        
        if (targetType === "state" && cityState) {
          const states = banner.target_states || [];
          if (!states.includes(cityState)) return false;
        }
        
        if (targetType === "city" && citySlug) {
          const cities = banner.target_cities || [];
          if (!cities.includes(citySlug)) return false;
        }
        
        // Category targeting check (only for category page placement)
        if (placement === "category" && categoryId) {
          const targetCategories = banner.target_categories;
          // If target_categories is set and not empty, filter by it
          if (targetCategories && targetCategories.length > 0) {
            if (!targetCategories.includes(categoryId)) return false;
          }
          // If null or empty, banner shows on all categories
        }
        
        return true;
      });

      return filtered as Banner[];
    },
    enabled: true,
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

  if (isLoading) {
    return (
      <div className={cn("w-full", mobileOnly && "lg:hidden", className)}>
        <Skeleton className="w-full aspect-[1080/500] md:aspect-[1920/300] rounded-xl" />
      </div>
    );
  }

  if (!banners || banners.length === 0) {
    return null;
  }

  const handleBannerClick = (banner: Banner) => {
    if (banner.link_url) {
      window.open(banner.link_url, "_blank", "noopener,noreferrer");
    }
  };

  const BannerImage = ({ banner }: { banner: Banner }) => {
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
            loading="lazy"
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
  if (banners.length === 1) {
    return (
      <section className={cn(
        "w-full rounded-xl ring-1 ring-border/20 shadow-sm overflow-hidden",
        mobileOnly && "lg:hidden",
        className
      )}>
        <BannerImage banner={banners[0]} />
      </section>
    );
  }

  return (
    <section className={cn(
      "relative group w-full",
      mobileOnly && "lg:hidden",
      className
    )}>
      <div className="overflow-hidden rounded-xl ring-1 ring-border/20 shadow-sm" ref={emblaRef}>
        <div className="flex">
          {banners.map((banner) => (
            <div key={banner.id} className="flex-[0_0_100%] min-w-0">
              <BannerImage banner={banner} />
            </div>
          ))}
        </div>
      </div>

      {/* Navigation arrows - desktop only */}
      <button
        onClick={scrollPrev}
        className={cn(
          "absolute left-2 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background rounded-full p-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex items-center justify-center",
          !canScrollPrev && "opacity-50 cursor-not-allowed"
        )}
        disabled={!canScrollPrev}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        onClick={scrollNext}
        className={cn(
          "absolute right-2 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background rounded-full p-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex items-center justify-center",
          !canScrollNext && "opacity-50 cursor-not-allowed"
        )}
        disabled={!canScrollNext}
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {/* Pagination dots */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
        {banners.map((_, index) => (
          <button
            key={index}
            onClick={() => emblaApi?.scrollTo(index)}
            className={cn(
              "w-1.5 h-1.5 rounded-full transition-all",
              index === selectedIndex
                ? "bg-primary w-3"
                : "bg-background/60 hover:bg-background/80"
            )}
          />
        ))}
      </div>
    </section>
  );
}
