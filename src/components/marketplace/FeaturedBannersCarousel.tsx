import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { useCallback, useEffect, useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { CriticalImagePreloader } from "./CriticalImagePreloader";

interface FeaturedBanner {
  id: string;
  title: string;
  image_url: string;
  mobile_image_url: string | null;
  link_url: string | null;
  display_order: number;
  target_type: string | null;
  target_states: string[] | null;
  target_cities: string[] | null;
}

interface FeaturedBannersCarouselProps {
  citySlug?: string;
  cityState?: string;
}

export function FeaturedBannersCarousel({ citySlug, cityState }: FeaturedBannersCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { 
      loop: true, 
      align: "start",
      slidesToScroll: 1,
    },
    [Autoplay({ delay: 4000, stopOnInteraction: false, stopOnMouseEnter: true })]
  );

  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const { data: allBanners, isLoading, isError } = useQuery({
    queryKey: ["marketplace-featured-banners"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_featured_banners")
        .select("*")
        .order("display_order", { ascending: true });
      
      if (error) throw error;
      return data as FeaturedBanner[];
    },
    retry: 2,
  });

  // Filter banners by geo-targeting and deduplicate
  const banners = useMemo(() => {
    if (!allBanners) return [];

    const seen = new Set<string>();
    return allBanners.filter((banner) => {
      // Deduplicate by image_url
      if (seen.has(banner.image_url)) return false;
      seen.add(banner.image_url);

      const targetType = banner.target_type || "all";

      // Show to everyone
      if (targetType === "all") return true;

      // Filter by state
      if (targetType === "state" && cityState) {
        const states = banner.target_states || [];
        return states.length === 0 || states.includes(cityState);
      }

      // Filter by city
      if (targetType === "city" && citySlug) {
        const cities = banner.target_cities || [];
        return cities.length === 0 || cities.includes(citySlug);
      }

      // If no city context provided, show only "all" type banners
      return targetType === "all";
    });
  }, [allBanners, citySlug, cityState]);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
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

  const handleBannerClick = (banner: FeaturedBanner) => {
    if (banner.link_url) {
      window.open(banner.link_url, "_blank", "noopener,noreferrer");
    }
  };

  // Extract critical images for preloading (first 2 banners)
  const criticalImages = useMemo(() => 
    banners?.slice(0, 2).map(b => b.image_url) || [],
    [banners]
  );

  if (isLoading) {
    return (
      <section className="space-y-3">
        <Skeleton className="h-6 w-32" />
        <div className="flex gap-3">
        <Skeleton className="flex-1 aspect-[1080/500] md:aspect-[1920/300] rounded-xl" />
          <Skeleton className="hidden md:block flex-1 aspect-[1080/500] md:aspect-[1920/300] rounded-xl" />
          <Skeleton className="hidden md:block flex-1 aspect-[1080/500] md:aspect-[1920/300] rounded-xl" />
        </div>
      </section>
    );
  }

  // Silent fail on error - banners are not critical
  if (isError || !banners?.length) {
    return null;
  }

  return (
    <section>
      <CriticalImagePreloader images={criticalImages} maxPreload={2} />
      <div className="relative group">
        <div className="overflow-hidden rounded-xl" ref={emblaRef}>
          <div className="flex">
            {banners.map((banner, index) => (
              <div
                key={banner.id}
                className={cn(
                  "flex-shrink-0 pl-3 first:pl-0",
                  "w-[85%]",
                  "md:w-[33.333%]"
                )}
              >
                <button
                  onClick={() => handleBannerClick(banner)}
                  className={cn(
                    "w-full rounded-xl overflow-hidden relative",
                    banner.link_url ? "cursor-pointer" : "cursor-default"
                  )}
                >
                  {/* Responsive aspect ratio: 1080:500 mobile, 1920:300 desktop */}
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
                        loading={index < 2 ? "eager" : "lazy"}
                        decoding={index < 2 ? "sync" : "async"}
                        {...(index < 2 ? { fetchPriority: "high" as const } : {})}
                      />
                    </picture>
                  </div>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Navigation arrows - Desktop only */}
        {banners.length > 3 && (
          <>
            <Button
              variant="secondary"
              size="icon"
              className={cn(
                "absolute left-2 top-1/2 -translate-y-1/2 z-10",
                "hidden md:flex",
                "opacity-0 group-hover:opacity-100 transition-opacity",
                "h-8 w-8 rounded-full shadow-lg",
                "bg-background/90 hover:bg-background"
              )}
              onClick={scrollPrev}
              disabled={!canScrollPrev}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              className={cn(
                "absolute right-2 top-1/2 -translate-y-1/2 z-10",
                "hidden md:flex",
                "opacity-0 group-hover:opacity-100 transition-opacity",
                "h-8 w-8 rounded-full shadow-lg",
                "bg-background/90 hover:bg-background"
              )}
              onClick={scrollNext}
              disabled={!canScrollNext}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

export function FeaturedBannersSkeleton() {
  return (
    <section className="space-y-3">
      <Skeleton className="h-6 w-32" />
      <div className="flex gap-3">
        <Skeleton className="flex-1 aspect-[1080/500] md:aspect-[1920/300] rounded-xl" />
        <Skeleton className="hidden md:block flex-1 aspect-[1080/500] md:aspect-[1920/300] rounded-xl" />
        <Skeleton className="hidden md:block flex-1 aspect-[1080/500] md:aspect-[1920/300] rounded-xl" />
      </div>
    </section>
  );
}
