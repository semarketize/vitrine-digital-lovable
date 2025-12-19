import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface FeaturedBanner {
  id: string;
  title: string;
  image_url: string;
  link_url: string | null;
  display_order: number;
}

export function FeaturedBannersCarousel() {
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

  const { data: banners, isLoading } = useQuery({
    queryKey: ["marketplace-featured-banners"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_featured_banners")
        .select("*")
        .order("display_order", { ascending: true });
      
      if (error) throw error;
      return data as FeaturedBanner[];
    },
  });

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

  if (isLoading) {
    return (
      <section className="space-y-3">
        <Skeleton className="h-6 w-32" />
        <div className="flex gap-3">
          <Skeleton className="flex-1 aspect-[16/7] rounded-xl" />
          <Skeleton className="hidden md:block flex-1 aspect-[16/7] rounded-xl" />
          <Skeleton className="hidden md:block flex-1 aspect-[16/7] rounded-xl" />
        </div>
      </section>
    );
  }

  if (!banners?.length) {
    return null;
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">✨ Em Destaque</h2>
      
      <div className="relative group">
        <div className="overflow-hidden rounded-xl" ref={emblaRef}>
          <div className="flex">
            {banners.map((banner) => (
              <div
                key={banner.id}
                className={cn(
                  "flex-shrink-0 pl-3 first:pl-0",
                  // Mobile: 85% width to show peek of next
                  "w-[85%]",
                  // Desktop: 33.33% width to show 3 banners
                  "md:w-[33.333%]"
                )}
              >
                <button
                  onClick={() => handleBannerClick(banner)}
                  className={cn(
                    "w-full aspect-[16/7] rounded-xl overflow-hidden relative",
                    "transition-transform duration-300 hover:scale-[1.02]",
                    banner.link_url ? "cursor-pointer" : "cursor-default"
                  )}
                >
                  <img
                    src={banner.image_url}
                    alt={banner.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  {/* Optional gradient overlay for text readability */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 hover:opacity-100 transition-opacity" />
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
        <Skeleton className="flex-1 aspect-[16/7] rounded-xl" />
        <Skeleton className="hidden md:block flex-1 aspect-[16/7] rounded-xl" />
        <Skeleton className="hidden md:block flex-1 aspect-[16/7] rounded-xl" />
      </div>
    </section>
  );
}
