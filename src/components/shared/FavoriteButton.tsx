import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/hooks/useFavorites";
import { useMarketplaceAuth } from "@/contexts/MarketplaceAuthContext";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  productId?: string;
  storeId?: string;
  size?: "sm" | "md" | "lg";
  variant?: "icon" | "ghost" | "overlay";
  className?: string;
}

export function FavoriteButton({
  productId,
  storeId,
  size = "md",
  variant = "icon",
  className,
}: FavoriteButtonProps) {
  const { isFavorited, toggleFavorite, isToggling } = useFavorites();
  const { requireAuth, isAuthenticated } = useMarketplaceAuth();
  
  const favorited = isFavorited(productId, storeId);
  
  const sizeClasses = {
    sm: "h-7 w-7",
    md: "h-9 w-9",
    lg: "h-11 w-11",
  };
  
  const iconSizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!isAuthenticated) {
      requireAuth(() => toggleFavorite(productId, storeId));
      return;
    }
    
    toggleFavorite(productId, storeId);
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleClick}
      disabled={isToggling}
      className={cn(
        sizeClasses[size],
        "rounded-full transition-all duration-200",
        variant === "overlay" && "bg-background/80 hover:bg-background shadow-md",
        variant === "ghost" && "hover:bg-muted",
        favorited && "text-red-500 hover:text-red-600",
        !favorited && "text-muted-foreground hover:text-foreground",
        className
      )}
    >
      <Heart
        className={cn(
          iconSizes[size],
          "transition-all duration-200",
          favorited && "fill-current scale-110",
          isToggling && "animate-pulse"
        )}
      />
    </Button>
  );
}
