import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { generateWhatsAppURL } from "@/lib/whatsapp";
import { trackMarketplaceEvent } from "@/lib/marketplaceAnalytics";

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

  if (!highlights?.length) return null;

  const handleClick = (highlight: Highlight) => {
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
        // Navigate to product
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
  };

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Em Destaque</h2>
      
      <Carousel
        opts={{ align: "start", loop: highlights.length > 4 }}
        className="w-full"
      >
        <CarouselContent className="-ml-2 sm:-ml-4">
          {highlights.map((highlight) => (
            <CarouselItem
              key={highlight.id}
              className="pl-2 sm:pl-4 basis-1/3 sm:basis-1/4 lg:basis-1/5"
            >
              <button
                onClick={() => handleClick(highlight)}
                className="w-full aspect-square rounded-xl overflow-hidden bg-muted hover:opacity-90 transition-opacity group"
              >
                <img
                  src={highlight.image_url}
                  alt={highlight.title || "Destaque"}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </button>
              {highlight.title && (
                <p className="text-xs text-center mt-1 text-muted-foreground truncate">
                  {highlight.title}
                </p>
              )}
            </CarouselItem>
          ))}
        </CarouselContent>
        {highlights.length > 4 && (
          <>
            <CarouselPrevious className="hidden sm:flex -left-4" />
            <CarouselNext className="hidden sm:flex -right-4" />
          </>
        )}
      </Carousel>
    </section>
  );
}
