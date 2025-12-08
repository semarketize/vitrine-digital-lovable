import { Link } from "react-router-dom";
import { Store, MapPin, Star, Clock, ChevronRight, Truck, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface MarketplaceStoreCardProps {
  slug: string;
  name: string;
  description?: string;
  logo_url?: string;
  business_segment?: string;
  city: string;
  citySlug: string;
  isNew?: boolean;
  rating?: number;
  deliveryTime?: string;
  minOrder?: number;
  freeDelivery?: boolean;
}

// Segment colors mapping
const segmentColors: Record<string, string> = {
  "Restaurantes": "bg-orange-500",
  "Mercados": "bg-green-500",
  "Moda": "bg-pink-500",
  "Beleza": "bg-purple-500",
  "Serviços": "bg-blue-500",
  "Tecnologia": "bg-cyan-500",
  "default": "bg-primary",
};

export function MarketplaceStoreCard({
  slug,
  name,
  description,
  logo_url,
  business_segment,
  city,
  citySlug,
  isNew = false,
  rating,
  deliveryTime = "30-45 min",
  minOrder,
  freeDelivery = false,
}: MarketplaceStoreCardProps) {
  // Simulated rating for demo (4.0 - 5.0)
  const displayRating = rating || (4 + Math.random()).toFixed(1);
  const segmentColor = business_segment 
    ? (segmentColors[business_segment] || segmentColors.default)
    : segmentColors.default;

  return (
    <Link
      to={`/${citySlug}/store/${slug}`}
      className="group flex gap-3 sm:gap-4 p-3 sm:p-4 bg-card rounded-xl sm:rounded-2xl border border-border/40 hover:border-primary/30 hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5"
    >
      {/* Store Logo - Circular */}
      <div className="relative flex-shrink-0">
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-muted ring-2 ring-border/50 group-hover:ring-primary/30 transition-all">
          {logo_url ? (
            <img
              src={logo_url}
              alt={name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
              <Store className="h-7 w-7 sm:h-8 sm:w-8 text-primary/40" />
            </div>
          )}
        </div>
        
        {/* Segment indicator dot */}
        <div 
          className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 sm:w-6 sm:h-6 rounded-full ${segmentColor} border-2 border-background flex items-center justify-center`}
        >
          <span className="text-[8px] sm:text-[9px] font-bold text-white">
            {business_segment?.charAt(0) || "L"}
          </span>
        </div>
      </div>

      {/* Store Info */}
      <div className="flex-1 min-w-0 flex flex-col justify-center gap-1 sm:gap-1.5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-sm sm:text-base line-clamp-1 group-hover:text-primary transition-colors">
              {name}
            </h3>
            {business_segment && (
              <span className="text-[10px] sm:text-xs text-muted-foreground">
                {business_segment}
              </span>
            )}
          </div>
          
          {/* Rating badge */}
          <div className="flex items-center gap-0.5 bg-muted/80 px-1.5 py-0.5 rounded-md flex-shrink-0">
            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            <span className="text-[10px] sm:text-xs font-medium">{displayRating}</span>
          </div>
        </div>

        {/* Description */}
        {description && (
          <p className="text-[11px] sm:text-xs text-muted-foreground line-clamp-1 hidden sm:block">
            {description}
          </p>
        )}

        {/* Meta row */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {/* Delivery time */}
          <div className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span>{deliveryTime}</span>
          </div>

          {/* New badge */}
          {isNew && (
            <Badge className="bg-primary text-primary-foreground text-[9px] sm:text-[10px] px-1.5 py-0 h-4 rounded-full font-medium">
              Novo
            </Badge>
          )}

          {/* Free delivery badge */}
          {freeDelivery && (
            <Badge variant="secondary" className="text-[9px] sm:text-[10px] px-1.5 py-0 h-4 rounded-full bg-success/10 text-success border-0">
              <Truck className="h-2.5 w-2.5 mr-0.5" />
              Grátis
            </Badge>
          )}
        </div>
      </div>

      {/* Arrow indicator */}
      <div className="flex items-center self-center opacity-0 group-hover:opacity-100 transition-opacity">
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </div>
    </Link>
  );
}
