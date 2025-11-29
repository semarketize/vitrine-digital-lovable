import { Link } from "react-router-dom";
import { Store, MapPin } from "lucide-react";

interface MarketplaceStoreCardProps {
  slug: string;
  name: string;
  description?: string;
  logo_url?: string;
  business_segment?: string;
  city: string;
  citySlug: string;
}

export function MarketplaceStoreCard({
  slug,
  name,
  description,
  logo_url,
  business_segment,
  city,
  citySlug,
}: MarketplaceStoreCardProps) {
  return (
    <Link
      to={`/${citySlug}/store/${slug}`}
      className="group block border rounded-lg overflow-hidden hover:shadow-lg transition-all hover:border-primary"
    >
      <div className="aspect-video bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center">
        {logo_url ? (
          <img
            src={logo_url}
            alt={name}
            className="w-full h-full object-cover"
          />
        ) : (
          <Store className="h-16 w-16 text-primary/40" />
        )}
      </div>
      
      <div className="p-4 space-y-2">
        <h3 className="font-semibold text-lg group-hover:text-primary transition-colors line-clamp-1">
          {name}
        </h3>
        
        {business_segment && (
          <p className="text-sm text-muted-foreground">{business_segment}</p>
        )}
        
        {description && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {description}
          </p>
        )}
        
        <div className="flex items-center gap-1 text-xs text-muted-foreground pt-2">
          <MapPin className="h-3 w-3" />
          <span>{city}</span>
        </div>
      </div>
    </Link>
  );
}
