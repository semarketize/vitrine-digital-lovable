import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface GlobalPopupProps {
  position: "marketplace" | "admin";
}

export function GlobalPopup({ position }: GlobalPopupProps) {
  const [open, setOpen] = useState(false);
  const [currentPopup, setCurrentPopup] = useState<any>(null);

  const { data: popups } = useQuery({
    queryKey: ["marketing-popups", position],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketing_popups")
        .select("*")
        .in("position", [position, "both"])
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1);

      if (error) throw error;
      return data || [];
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg">
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-4 top-4"
          onClick={handleClose}
        >
          <X className="h-4 w-4" />
        </Button>
        <DialogHeader>
          <DialogTitle>{currentPopup.title}</DialogTitle>
        </DialogHeader>
        {currentPopup.image_url && (
          <div className="my-4">
            <img
              src={currentPopup.image_url}
              alt={currentPopup.title}
              className="w-full rounded-lg"
            />
          </div>
        )}
        <DialogDescription className="text-base">
          {currentPopup.content}
        </DialogDescription>
        <DialogFooter>
          {currentPopup.button_url ? (
            <Button onClick={handleClose} asChild>
              <a href={currentPopup.button_url} target="_blank" rel="noopener noreferrer">
                {currentPopup.button_text || "Entendi"}
              </a>
            </Button>
          ) : (
            <Button onClick={handleClose}>
              {currentPopup.button_text || "Entendi"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}