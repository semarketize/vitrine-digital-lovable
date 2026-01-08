import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CriticalImagePreloader } from "@/components/marketplace/CriticalImagePreloader";

interface BannerCarouselProps {
  storeId: string;
}

export const BannerCarousel = ({ storeId }: BannerCarouselProps) => {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const { data: banners } = useQuery({
    queryKey: ["store-banners", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_banners")
        .select("*")
        .eq("store_id", storeId)
        .order("order_position", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
  }, [emblaApi, onSelect]);

  // Filter and deduplicate banners
  const validBanners = useMemo(() => {
    const seen = new Set<string>();
    return (banners || []).filter(b => {
      if (!b.image_url || b.image_url.trim() === '' || seen.has(b.image_url)) return false;
      seen.add(b.image_url);
      return true;
    });
  }, [banners]);

  if (validBanners.length === 0) return null;

  // Get first banner URL for preload
  const firstBannerUrl = validBanners[0]?.image_url;

  const BannerImage = ({ banner, index }: { banner: any; index: number }) => {
    // Skip banners without valid image URL
    if (!banner.image_url || banner.image_url.trim() === '') {
      return null;
    }
    
    const isFirst = index === 0;
    
    const content = (
      <div className="w-full overflow-hidden rounded-lg">
        {/* Responsive aspect ratio: 1080:500 mobile, 1920:390 desktop (30% taller) */}
          <div className="aspect-[1080/500] md:aspect-[1920/390] relative">
          <picture>
            {banner.mobile_image_url && (
              <source media="(max-width: 767px)" srcSet={banner.mobile_image_url} />
            )}
            <source media="(min-width: 768px)" srcSet={banner.image_url} />
            <img
              src={banner.image_url}
              alt="Banner promocional"
              className="absolute inset-0 w-full h-full object-cover rounded-lg"
              loading={isFirst ? "eager" : "lazy"}
              decoding={isFirst ? "sync" : "async"}
              {...(isFirst ? { fetchPriority: "high" as const } : {})}
            />
          </picture>
        </div>
      </div>
    );

    return banner.link_url ? (
      <a
        href={banner.link_url}
        target="_blank"
        rel="noopener noreferrer"
        className="block"
      >
        {content}
      </a>
    ) : (
      content
    );
  };

  if (validBanners.length === 1) {
    return (
      <>
        {firstBannerUrl && <CriticalImagePreloader images={[firstBannerUrl]} maxPreload={1} />}
        <section className="w-full mb-6 sm:mb-8 max-w-7xl mx-auto">
          <BannerImage banner={validBanners[0]} index={0} />
        </section>
      </>
    );
  }

  return (
    <>
      {firstBannerUrl && <CriticalImagePreloader images={[firstBannerUrl]} maxPreload={1} />}
      <section 
        className="w-full mb-6 sm:mb-8 relative group max-w-7xl mx-auto"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="overflow-hidden rounded-lg" ref={emblaRef}>
          <div className="flex">
            {validBanners.map((banner, index) => (
              <div key={banner.id} className="flex-[0_0_100%] min-w-0">
                <BannerImage banner={banner} index={index} />
              </div>
            ))}
          </div>
        </div>

      {/* Pagination dots - visible only on mobile */}
      {validBanners.length > 1 && (
        <div className="flex justify-center gap-1.5 mt-3 md:hidden">
          {validBanners.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => emblaApi?.scrollTo(index)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index === selectedIndex 
                  ? 'bg-slate-400 w-4' 
                  : 'bg-slate-300 w-1.5'
              }`}
              aria-label={`Ir para banner ${index + 1}`}
            />
          ))}
        </div>
      )}

      {/* Navigation buttons - visible on hover (desktop) or hidden (mobile) */}
      {validBanners.length > 1 && (
        <>
          <Button
            variant="outline"
            size="icon"
            onClick={scrollPrev}
            disabled={!canScrollPrev}
            className={`absolute left-4 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-slate-900/80 backdrop-blur-sm hover:bg-slate-900 border-2 border-white/30 disabled:opacity-50 shadow-xl transition-all duration-300 hidden md:flex ${
              isHovered ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <ChevronLeft className="w-5 h-5 text-white" />
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={scrollNext}
            disabled={!canScrollNext}
            className={`absolute right-4 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-slate-900/80 backdrop-blur-sm hover:bg-slate-900 border-2 border-white/30 disabled:opacity-50 shadow-xl transition-all duration-300 hidden md:flex ${
              isHovered ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <ChevronRight className="w-5 h-5 text-white" />
          </Button>
        </>
      )}
    </section>
    </>
  );
};
