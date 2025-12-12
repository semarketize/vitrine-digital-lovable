import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink } from "lucide-react";
import { Json } from "@/integrations/supabase/types";

interface Store {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  business_segment: string | null;
  business_hours: Json | null;
}

interface MarketplaceBusinessHeaderProps {
  store: Store;
  citySlug: string;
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

export function MarketplaceBusinessHeader({ store, citySlug }: MarketplaceBusinessHeaderProps) {
  const isOpen = isStoreOpen(store.business_hours);

  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="flex items-center gap-4">
        {/* Logo */}
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-muted flex-shrink-0">
          {store.logo_url ? (
            <img
              src={store.logo_url}
              alt={store.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-primary/10">
              <span className="text-2xl font-bold text-primary">
                {store.name.charAt(0)}
              </span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col gap-1">
          <h1 className="text-xl sm:text-2xl font-bold">{store.name}</h1>
          {store.business_segment && (
            <p className="text-sm text-muted-foreground">{store.business_segment}</p>
          )}
        </div>
      </div>

      {/* Status and action */}
      <div className="flex flex-col items-end gap-2">
        <Badge variant={isOpen ? "default" : "secondary"} className="whitespace-nowrap">
          {isOpen ? "🟢 Aberto" : "🔴 Fechado"}
        </Badge>
        
        <Button asChild variant="outline" size="sm" className="whitespace-nowrap">
          <Link to={`/vitrine/${store.slug}`}>
            <ExternalLink className="h-4 w-4 mr-2" />
            Ver Vitrine
          </Link>
        </Button>
      </div>
    </div>
  );
}
