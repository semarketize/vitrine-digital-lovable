import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface MarketplaceBusinessBannerProps {
  bannerUrl: string | null;
  storeName: string;
}

export function MarketplaceBusinessBanner({ bannerUrl, storeName }: MarketplaceBusinessBannerProps) {
  const [isFavorited, setIsFavorited] = useState(false);

  return (
    <div className="relative w-full aspect-[16/6] sm:aspect-[16/5] rounded-xl overflow-hidden bg-muted">
      {bannerUrl ? (
        <img
          src={bannerUrl}
          alt={`Banner de ${storeName}`}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
          <span className="text-4xl font-bold text-primary/30">{storeName.charAt(0)}</span>
        </div>
      )}
      
      {/* Favorite button */}
      <Button
        variant="secondary"
        size="icon"
        className="absolute top-3 right-3 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background"
        onClick={() => setIsFavorited(!isFavorited)}
      >
        <Heart
          className={cn(
            "h-5 w-5 transition-colors",
            isFavorited ? "fill-red-500 text-red-500" : "text-muted-foreground"
          )}
        />
      </Button>
    </div>
  );
}
