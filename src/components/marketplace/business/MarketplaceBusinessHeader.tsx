import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, MapPin, Star } from "lucide-react";
import { Json } from "@/integrations/supabase/types";
import { SegmentBadge } from "../shared";

interface Store {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  business_segment: string | null;
  business_hours: Json | null;
  description?: string | null;
  city?: string | null;
  store_rating_average?: number | null;
  store_rating_count?: number | null;
}

interface CTAConfig {
  label: string;
  url: string | null;
  show: boolean;
}

interface MarketplaceBusinessHeaderProps {
  store: Store;
  citySlug: string;
  hasLogo?: boolean;
  ctaConfig?: CTAConfig;
}

function isStoreOpen(businessHours: Json | null): boolean {
  if (!businessHours || typeof businessHours !== "object") return false;
  
  const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const now = new Date();
  const dayName = days[now.getDay()];
  const hours = (businessHours as Record<string, string>)[dayName];
  
  if (!hours || hours.toLowerCase() === "fechado") return false;
  
  const [start, end] = hours.split("-").map(h => h.trim());
  if (!start || !end) return false;
  
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const [startH, startM] = start.split(":").map(Number);
  const [endH, endM] = end.split(":").map(Number);
  
  const startMinutes = startH * 60 + (startM || 0);
  const endMinutes = endH * 60 + (endM || 0);
  
  return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
}

export function MarketplaceBusinessHeader({ store, citySlug, hasLogo, ctaConfig }: MarketplaceBusinessHeaderProps) {
  const isOpen = isStoreOpen(store.business_hours);
  const rating = store.store_rating_average || 0;
  const reviewCount = store.store_rating_count || 0;

  // Determine if CTA should be shown and what URL to use
  const showCTA = ctaConfig?.show ?? true;
  const ctaLabel = ctaConfig?.label || "Ver Vitrine";
  const ctaUrl = ctaConfig?.url || `/vitrine/${store.slug}`;
  const isExternalLink = ctaUrl.startsWith('http://') || ctaUrl.startsWith('https://');

  return (
    <div className={`${hasLogo ? 'pt-12 sm:pt-14' : 'pt-4'}`}>
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        {/* Left side - Store info */}
        <div className="flex-1 space-y-3">
          {/* Name and Status */}
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{store.name}</h1>
            <Badge 
              variant={isOpen ? "default" : "secondary"} 
              className={`${isOpen ? 'bg-green-500 hover:bg-green-600' : 'bg-muted text-muted-foreground'} text-xs font-medium`}
            >
              {isOpen ? "Aberto" : "Fechado"}
            </Badge>
          </div>
          
          {/* Segment and Location */}
          <div className="flex items-center gap-3 flex-wrap">
            {store.business_segment && (
              <SegmentBadge segment={store.business_segment} />
            )}
            {store.business_segment && store.city && (
              <span className="w-1 h-1 rounded-full bg-muted-foreground/50" />
            )}
            {store.city && (
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                <span>{store.city}</span>
              </div>
            )}
          </div>

          {/* Rating */}
          {reviewCount > 0 && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-yellow-50 dark:bg-yellow-500/10 px-2 py-1 rounded-lg">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span className="font-semibold text-sm">{rating.toFixed(1)}</span>
              </div>
              <span className="text-sm text-muted-foreground">
                ({reviewCount} {reviewCount === 1 ? 'avaliação' : 'avaliações'})
              </span>
            </div>
          )}

          {/* Description */}
          {store.description && (
            <p className="text-muted-foreground text-sm leading-relaxed line-clamp-2">
              {store.description}
            </p>
          )}
        </div>

        {/* Right side - Action button */}
        {showCTA && (
          <div className="sm:pt-1">
            {isExternalLink ? (
              <Button asChild variant="outline" className="w-full sm:w-auto gap-2 hover:shadow-md transition-shadow">
                <a href={ctaUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  {ctaLabel}
                </a>
              </Button>
            ) : (
              <Button asChild variant="outline" className="w-full sm:w-auto gap-2 hover:shadow-md transition-shadow">
                <Link to={ctaUrl}>
                  <ExternalLink className="h-4 w-4" />
                  {ctaLabel}
                </Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
