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
  rating?: number;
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
}: MarketplaceStoreCardProps) {
  // Simulated rating for demo (4.0 - 5.0)
  const displayRating = rating || (4 + Math.random()).toFixed(1);
  const segmentColor = business_segment 
    ? (segmentColors[business_segment] || segmentColors.default)
    : segmentColors.default;

  return (
    <Link
      to={`/${citySlug}/store/${slug}`}
      className="group block bg-card border border-border rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 hover:border-primary/50 hover:-translate-y-1"
    >
      {/* Store Logo/Image */}
      <div className="relative aspect-[16/10] bg-gradient-to-br from-primary/5 to-primary/10 overflow-hidden">
        {logo_url ? (
          <img
            src={logo_url}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Store className="h-14 w-14 text-primary/30" />
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {isNew && (
            <Badge className="bg-primary text-primary-foreground text-xs px-2 py-0.5 shadow-md">
              <Sparkles className="h-3 w-3 mr-1" />
              Novo
            </Badge>
          )}
        </div>

        {/* Rating Badge */}
        <div className="absolute top-2 right-2">
          <Badge variant="secondary" className="bg-background/95 backdrop-blur-sm text-xs shadow-md">
            <Star className="h-3 w-3 mr-1 fill-yellow-400 text-yellow-400" />
            {displayRating}
          </Badge>
        </div>
      </div>

      {/* Store Info */}
      <div className="p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-base line-clamp-1 group-hover:text-primary transition-colors">
            {name}
          </h3>
        </div>

        {/* Segment Badge */}
        {business_segment && (
          <Badge variant="outline" className={`text-xs font-normal ${segmentColor}`}>
            {business_segment}
          </Badge>
        )}

        {description && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {description}
          </p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" />
            <span>{city}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span>Aberto agora</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
