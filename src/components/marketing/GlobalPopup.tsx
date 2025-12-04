import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { useMarketplace } from "@/contexts/MarketplaceContext";

interface GlobalPopupProps {
  position: "marketplace" | "admin";
}

interface Popup {
  id: string;
  popup_type: string | null;
  title: string | null;
  content: string | null;
  image_url: string | null;
  image_height: string | null;
  button_text: string | null;
  button_url: string | null;
  image_link_url: string | null;
  display_frequency: string | null;
  target_type: string | null;
  target_states: string[] | null;
  target_cities: string[] | null;
}

const IMAGE_HEIGHT_CLASSES: Record<string, string> = {
  "h-32": "h-32",
  "h-48": "h-48",
  "h-64": "h-64",
};

export function GlobalPopup({ position }: GlobalPopupProps) {
  const [open, setOpen] = useState(false);
  const [currentPopup, setCurrentPopup] = useState<Popup | null>(null);
  const { selectedCitySlug } = useMarketplace();

  // Get city state from marketplace_cities based on slug
  const { data: cityData } = useQuery({
    queryKey: ["popup-city-data", selectedCitySlug],
    queryFn: async () => {
      if (!selectedCitySlug) return null;
      const { data, error } = await supabase
        .from("marketplace_cities")
        .select("state")
        .eq("slug", selectedCitySlug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!selectedCitySlug,
  });

  const { data: popups } = useQuery({
    queryKey: ["marketing-popups", position, selectedCitySlug, cityData?.state],
    queryFn: async () => {
      const now = new Date().toISOString();
      
      const { data, error } = await supabase
        .from("marketing_popups")
        .select("*")
        .in("position", [position, "both"])
        .eq("is_active", true)
        .or(`start_date.is.null,start_date.lte.${now}`)
        .or(`end_date.is.null,end_date.gte.${now}`)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Filter by geo-targeting on client side
      const filtered = (data || []).filter((popup: Popup) => {
        const targetType = popup.target_type || "all";
        
        if (targetType === "all") return true;
        
        if (targetType === "state" && cityData?.state) {
          const states = popup.target_states || [];
          return states.includes(cityData.state);
        }
        
        if (targetType === "city" && selectedCitySlug) {
          const cities = popup.target_cities || [];
          return cities.includes(selectedCitySlug);
        }
        
        // If targeting is specific but user has no location, don't show
        return targetType === "all";
      });

      return filtered as Popup[];
    },
  });

  useEffect(() => {
    if (!popups || popups.length === 0) return;

    const popup = popups[0];
    const storageKey = `popup-${popup.id}`;

    // Check display frequency
    if (popup.display_frequency === "once") {
      const hasSeenPopup = localStorage.getItem(storageKey);
      if (hasSeenPopup) return;
    } else if (popup.display_frequency === "session") {
      const hasSeenPopup = sessionStorage.getItem(storageKey);
      if (hasSeenPopup) return;
    }

    // Show popup after a short delay
    const timer = setTimeout(() => {
      setCurrentPopup(popup);
      setOpen(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, [popups]);

  const handleClose = () => {
    if (!currentPopup) return;

    const storageKey = `popup-${currentPopup.id}`;

    if (currentPopup.display_frequency === "once") {
      localStorage.setItem(storageKey, "true");
    } else if (currentPopup.display_frequency === "session") {
      sessionStorage.setItem(storageKey, "true");
    }

    setOpen(false);
  };

  if (!currentPopup) return null;

  const isImageOnly = currentPopup.popup_type === "image_only";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden gap-0 [&>button]:hidden">
        {/* Close button - different style for image-only */}
        <button
          onClick={handleClose}
          className={`absolute right-3 top-3 z-10 rounded-full p-1.5 transition-colors ${
            isImageOnly 
              ? "bg-black/50 text-white hover:bg-black/70" 
              : "bg-background/80 backdrop-blur-sm text-muted-foreground hover:text-foreground hover:bg-background"
          }`}
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Fechar</span>
        </button>

        {isImageOnly ? (
          /* Image-only popup */
          currentPopup.image_url && (
            currentPopup.image_link_url ? (
              <a 
                href={currentPopup.image_link_url} 
                target="_blank" 
                rel="noopener noreferrer"
                onClick={handleClose}
                className="block cursor-pointer"
              >
                <img
                  src={currentPopup.image_url}
                  alt="Pop-up promocional"
                  className="w-full h-auto"
                />
              </a>
            ) : (
              <img
                src={currentPopup.image_url}
                alt="Pop-up promocional"
                className="w-full h-auto"
              />
            )
          )
        ) : (
          /* Standard popup */
          <>
            {/* Hero image */}
            {currentPopup.image_url && (
              <div className="w-full">
                <img
                  src={currentPopup.image_url}
                  alt={currentPopup.title || "Pop-up"}
                  className={`w-full object-cover ${IMAGE_HEIGHT_CLASSES[currentPopup.image_height || "h-48"] || "h-48"}`}
                />
              </div>
            )}

            {/* Content */}
            <div className="p-6 space-y-4">
              {currentPopup.title && (
                <h2 className="text-xl font-semibold tracking-tight">
                  {currentPopup.title}
                </h2>
              )}
              
              {currentPopup.content && (
                <p className="text-muted-foreground leading-relaxed">
                  {currentPopup.content}
                </p>
              )}

              {/* Action button */}
              {currentPopup.button_url ? (
                <Button onClick={handleClose} className="w-full" asChild>
                  <a href={currentPopup.button_url} target="_blank" rel="noopener noreferrer">
                    {currentPopup.button_text || "Entendi"}
                  </a>
                </Button>
              ) : (
                <Button onClick={handleClose} className="w-full">
                  {currentPopup.button_text || "Entendi"}
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
