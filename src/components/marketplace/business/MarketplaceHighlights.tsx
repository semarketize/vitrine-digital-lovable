import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { generateWhatsAppURL } from "@/lib/whatsapp";
import { trackMarketplaceEvent } from "@/lib/marketplaceAnalytics";
import { HorizontalScroll } from "../shared";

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
    <section className="py-2">
      <HorizontalScroll>
        {highlights.map((highlight) => (
          <button
            key={highlight.id}
            onClick={() => handleClick(highlight)}
            className="flex-shrink-0 group"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden ring-2 ring-primary/20 ring-offset-2 ring-offset-background group-hover:ring-primary/50 group-hover:shadow-lg transition-all duration-200">
              <img
                src={highlight.image_url}
                alt={highlight.title || "Destaque"}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
              />
            </div>
            {highlight.title && (
              <p className="text-xs text-center mt-2 text-muted-foreground max-w-[64px] sm:max-w-[80px] truncate group-hover:text-foreground transition-colors">
                {highlight.title}
              </p>
            )}
          </button>
        ))}
      </HorizontalScroll>
    </section>
  );
}
