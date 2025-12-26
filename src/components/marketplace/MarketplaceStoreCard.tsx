import { Link } from "react-router-dom";
import { Store, MapPin, Star, Clock, Sparkles } from "lucide-react";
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
  rating?: number | null;
  ratingCount?: number | null;
}

// Segment colors mapping
const segmentColors: Record<string, string> = {
  "Restaurantes": "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  "Mercados": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  "Moda": "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400",
  "Beleza": "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  "Serviços": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  "Tecnologia": "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
  "default": "bg-secondary text-secondary-foreground",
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
  ratingCount,
}: MarketplaceStoreCardProps) {
  // Only show rating if store has real reviews
  const hasRating = rating !== null && rating !== undefined && ratingCount && ratingCount > 0;
  const segmentColor = business_segment 
    ? (segmentColors[business_segment] || segmentColors.default)
    : segmentColors.default;

  return (
    <Link
      to={`/${citySlug}/${slug}`}
      className="group block bg-card rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-border/40"
    >
      {/* Store Logo/Image */}
      <div className="relative aspect-[16/10] bg-gradient-to-br from-muted to-muted/50 overflow-hidden">
        {logo_url ? (
          <img
            src={logo_url}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Store className="h-12 w-12 text-muted-foreground/30" />
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {isNew && (
            <Badge className="bg-primary text-primary-foreground text-xs px-2.5 py-0.5 shadow-lg rounded-lg">
              <Sparkles className="h-3 w-3 mr-1" />
              Novo
            </Badge>
          )}
        </div>

        {/* Rating Badge - only show if store has reviews */}
        {hasRating && (
          <div className="absolute top-2.5 right-2.5">
            <Badge variant="secondary" className="bg-primary text-primary-foreground text-xs shadow-lg rounded-lg px-2.5 py-1">
              <Star className="h-3 w-3 mr-1 fill-yellow-400 text-yellow-400" />
              {rating?.toFixed(1)}
            </Badge>
          </div>
        )}
      </div>

      {/* Store Info */}
      <div className="p-3 sm:p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-sm sm:text-base line-clamp-1 group-hover:text-primary transition-colors">
            {name}
          </h3>
        </div>

        {/* Segment Badge */}
        {business_segment && (
          <Badge variant="outline" className={`text-[10px] sm:text-xs font-medium ${segmentColor} border-0`}>
            {business_segment}
          </Badge>
        )}

        {description && (
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {description}
          </p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-border/30">
          <div className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" />
            <span className="truncate max-w-[80px]">{city}</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] sm:text-xs text-green-600 dark:text-green-400 font-medium">
            <Clock className="h-3 w-3" />
            <span>Aberto</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
