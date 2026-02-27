import { Link } from "react-router-dom";
import { Store, MapPin, Star, Clock, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LazyImage } from "@/components/ui/lazy-image";
import { SegmentBadge } from "./shared";
import { isStoreOpen } from "@/lib/businessHours";
import { Json } from "@/integrations/supabase/types";
import { normalizePhoneBR } from "@/lib/whatsapp";
import { trackMarketplaceEvent } from "@/lib/marketplaceAnalytics";

interface MarketplaceStoreCardProps {
  storeId?: string;
  slug: string;
  name: string;
  description?: string;
  logo_url?: string;
  business_segment?: string;
  city: string;
  citySlug: string;
  neighborhood?: string;
  isNew?: boolean;
  rating?: number | null;
  ratingCount?: number | null;
  businessHours?: Json | null;
  whatsapp?: string;
}

export function MarketplaceStoreCard({
  storeId,
  slug,
  name,
  description,
  logo_url,
  business_segment,
  city,
  citySlug,
  neighborhood,
  isNew = false,
  rating,
  ratingCount,
  businessHours,
  whatsapp,
}: MarketplaceStoreCardProps) {
  // Only show rating if store has real reviews
  const hasRating = rating !== null && rating !== undefined && ratingCount && ratingCount > 0;
  
  // Determine if store is open based on business hours
  const isOpen = businessHours ? isStoreOpen(businessHours) : null;

  const fallbackContent = (
    <div className="w-full h-full flex items-center justify-center">
      <Store className="h-12 w-12 text-muted-foreground/30" />
    </div>
  );

  return (
    <Link
      to={`/${citySlug}/negocio/${slug}`}
      className="group block bg-card rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-border/40"
    >
      {/* Store Logo/Image */}
      <div className="relative aspect-[16/10] bg-gradient-to-br from-muted to-muted/50 overflow-hidden">
        {logo_url ? (
          <LazyImage
            src={logo_url}
            alt={name}
            className="group-hover:scale-110 transition-transform duration-500"
            aspectRatio="aspect-[16/10]"
            fallback={fallbackContent}
          />
        ) : (
          fallbackContent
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
          <SegmentBadge segment={business_segment} />
        )}

        {description && (
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {description}
          </p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-border/30">
          <div className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground">
            <MapPin className="h-3 w-3 flex-shrink-0" />
            <span className="truncate max-w-[100px]">{neighborhood || city}</span>
          </div>
          <div className="flex items-center gap-2">
            {isOpen !== null && (
              <div className={`flex items-center gap-1 text-[10px] sm:text-xs font-medium ${isOpen ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}`}>
                <Clock className="h-3 w-3" />
                <span>{isOpen ? 'Aberto' : 'Fechado'}</span>
              </div>
            )}
            {whatsapp && (
              <a
                href={`https://wa.me/${normalizePhoneBR(whatsapp)}?text=${encodeURIComponent("Encontrei o seu negócio na Vitrine Digital e tenho interesse no seu produto/serviço. Pode me ajudar?")}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  if (storeId) {
                    trackMarketplaceEvent({ storeId, eventType: 'link_click_whatsapp', eventData: { source: 'card_button' } });
                  }
                  window.open(e.currentTarget.href, '_blank');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-white text-[10px] sm:text-xs font-medium transition-colors shadow-sm"
                aria-label="Chamar no WhatsApp"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3 flex-shrink-0">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                </svg>
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
