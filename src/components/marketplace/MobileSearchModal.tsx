import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchAutocomplete } from "@/components/marketplace/SearchAutocomplete";
import { PageBanner } from "@/components/marketplace/PageBanner";

interface MobileSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileSearchModal({ isOpen, onClose }: MobileSearchModalProps) {
  const { city: citySlug } = useParams<{ city?: string }>();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-x-0 top-0 bottom-[64px] z-[40] bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-2 p-3 border-b border-border bg-background">
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 flex-shrink-0"
          onClick={onClose}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        
        <SearchAutocomplete 
          autoFocus={false}
          placeholder="Buscar por vitrines, produtos, serviços..."
          onResultClick={onClose}
        />
      </div>

      {/* Mobile Search Banner */}
      <div className="p-3">
        <PageBanner 
          placement="search" 
          citySlug={citySlug}
          mobileOnly
        />
      </div>
    </div>
  );
}
