import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { generateWhatsAppURL } from "@/lib/whatsapp";
import { trackMarketplaceEvent } from "@/lib/marketplaceAnalytics";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Highlight {
  id: string;
  title: string | null;
  image_url: string;
  destination_type: string;
  destination_url: string | null;
  destination_message: string | null;
}

interface MarketplaceHighlightsProps {
  storeId: string;
  whatsapp: string;
}

export function MarketplaceHighlights({ storeId, whatsapp }: MarketplaceHighlightsProps) {
  const navigate = useNavigate();
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: "start",
    slidesToScroll: 1,
  });

  const { data: highlights } = useQuery({
    queryKey: ["marketplace-highlights", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_highlights")
        .select("*")
        .eq("store_id", storeId)
        .eq("is_active", true)
        .order("order_position");

      if (error) throw error;
      return data as Highlight[];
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

  const handleClick = useCallback((highlight: Highlight) => {
    // Track highlight click
    trackMarketplaceEvent({
      storeId,
      eventType: 'highlight_click',
      eventData: { 
        highlightId: highlight.id, 
        title: highlight.title,
        destinationType: highlight.destination_type 
      }
    });

    switch (highlight.destination_type) {
      case "whatsapp":
        const message = highlight.destination_message || "Olá! Vi seu destaque no marketplace.";
        window.open(generateWhatsAppURL(whatsapp, message), "_blank");
        break;
      case "store":
        navigate(highlight.destination_url || "#");
        break;
      case "product":
        if (highlight.destination_url) {
          navigate(highlight.destination_url);
        }
        break;
      case "external_url":
        if (highlight.destination_url) {
          window.open(highlight.destination_url, "_blank");
        }
        break;
    }
  }, [storeId, whatsapp, navigate]);

  if (!highlights?.length) return null;

  const showNavigation = highlights.length > 2;

  return (
    <section className="py-3 relative group">
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex gap-3">
          {highlights.map((highlight) => (
            <button
              key={highlight.id}
              onClick={() => handleClick(highlight)}
              className="flex-shrink-0 w-[85%] md:w-[45%] group/item"
            >
              <div className="aspect-[16/7] rounded-xl overflow-hidden bg-muted shadow-sm hover:shadow-md transition-shadow duration-200">
                <img
                  src={highlight.image_url}
                  alt={highlight.title || "Banner de destaque"}
                  className="w-full h-full object-cover group-hover/item:scale-105 transition-transform duration-300"
                />
              </div>
              {highlight.title && (
                <p className="text-sm font-medium text-center mt-2 text-muted-foreground group-hover/item:text-foreground transition-colors truncate px-2">
                  {highlight.title}
                </p>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Navigation Arrows - Desktop only */}
      {showNavigation && (
        <>
          <Button
            variant="secondary"
            size="icon"
            className="absolute left-2 top-1/2 -translate-y-1/2 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg hidden md:flex h-10 w-10 rounded-full bg-background/90 hover:bg-background"
            onClick={scrollPrev}
            disabled={!canScrollPrev}
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg hidden md:flex h-10 w-10 rounded-full bg-background/90 hover:bg-background"
            onClick={scrollNext}
            disabled={!canScrollNext}
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </>
      )}
    </section>
  );
}
