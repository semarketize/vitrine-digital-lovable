import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, ExternalLink, Heart, Clock, Star, MapPin, Instagram, Facebook, Globe, MessageCircle } from "lucide-react";
import { Json } from "@/integrations/supabase/types";

interface MarketplacePreviewProps {
  storeId: string;
}

interface MarketplaceProfile {
  banner_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  tiktok_url: string | null;
  website_url: string | null;
  google_maps_url: string | null;
  show_coupons: boolean;
  show_offers: boolean;
  show_reviews: boolean;
  show_business_hours: boolean;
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

export function MarketplacePreview({ storeId }: MarketplacePreviewProps) {
  // Fetch store data
  const { data: store } = useQuery({
    queryKey: ["marketplace-preview-store", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("name, slug, logo_url, business_segment, business_hours, city, whatsapp, store_rating_average, store_rating_count")
        .eq("id", storeId)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });

  // Fetch marketplace profile
  const { data: profile } = useQuery({
    queryKey: ["marketplace-preview-profile", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_store_profiles")
        .select("*")
        .eq("store_id", storeId)
        .maybeSingle();

      if (error) throw error;
      return data as MarketplaceProfile | null;
    },
  });

  // Fetch highlights count
  const { data: highlightsCount } = useQuery({
    queryKey: ["marketplace-preview-highlights", storeId],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("marketplace_highlights")
        .select("*", { count: "exact", head: true })
        .eq("store_id", storeId)
        .eq("is_active", true);

      if (error) throw error;
      return count || 0;
    },
  });

  // Fetch coupons count
  const { data: couponsCount } = useQuery({
    queryKey: ["marketplace-preview-coupons", storeId],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("discount_coupons")
        .select("*", { count: "exact", head: true })
        .eq("store_id", storeId)
        .eq("is_active", true);

      if (error) throw error;
      return count || 0;
    },
  });

  // Fetch offers count
  const { data: offersCount } = useQuery({
    queryKey: ["marketplace-preview-offers", storeId],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("store_id", storeId)
        .eq("is_active", true)
        .eq("discount_active", true);

      if (error) throw error;
      return count || 0;
    },
  });

  if (!store) return null;

  const isOpen = isStoreOpen(store.business_hours);
  const hasLinks = profile?.instagram_url || profile?.facebook_url || profile?.website_url || profile?.google_maps_url;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Preview da Página
            </CardTitle>
            <CardDescription>
              Assim sua loja aparecerá no marketplace
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Preview Container */}
        <div className="border rounded-xl overflow-hidden bg-background">
          {/* Banner Preview */}
          <div className="relative w-full aspect-[16/6] bg-muted">
            {profile?.banner_url ? (
              <img
                src={profile.banner_url}
                alt="Banner"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
                <span className="text-3xl font-bold text-primary/30">{store.name.charAt(0)}</span>
              </div>
            )}
            <Button
              variant="secondary"
              size="icon"
              className="absolute top-2 right-2 rounded-full bg-background/80 backdrop-blur-sm h-8 w-8"
              disabled
            >
              <Heart className="h-4 w-4 text-muted-foreground" />
            </Button>
          </div>

          {/* Header Preview */}
          <div className="p-4 border-b">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                  {store.logo_url ? (
                    <img
                      src={store.logo_url}
                      alt={store.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-primary/10">
                      <span className="text-lg font-bold text-primary">
                        {store.name.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-sm">{store.name}</h3>
                  {store.business_segment && (
                    <p className="text-xs text-muted-foreground">{store.business_segment}</p>
                  )}
                </div>
              </div>
              <Badge variant={isOpen ? "default" : "secondary"} className="text-xs">
                {isOpen ? "🟢 Aberto" : "🔴 Fechado"}
              </Badge>
            </div>
          </div>

          {/* Content Sections Preview */}
          <div className="p-4 space-y-3">
            {/* Highlights Section */}
            {highlightsCount && highlightsCount > 0 ? (
              <div className="flex items-center gap-2 text-sm">
                <div className="w-6 h-6 rounded bg-primary/10 flex items-center justify-center">
                  <Star className="h-3 w-3 text-primary" />
                </div>
                <span className="text-muted-foreground">
                  {highlightsCount} destaque{highlightsCount > 1 ? "s" : ""} configurado{highlightsCount > 1 ? "s" : ""}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted-foreground/60">
                <div className="w-6 h-6 rounded bg-muted flex items-center justify-center">
                  <Star className="h-3 w-3" />
                </div>
                <span>Nenhum destaque configurado</span>
              </div>
            )}

            {/* Coupons Section */}
            {profile?.show_coupons !== false && (
              <div className="flex items-center gap-2 text-sm">
                <div className={`w-6 h-6 rounded flex items-center justify-center ${couponsCount ? "bg-green-100" : "bg-muted"}`}>
                  <span className="text-xs">{couponsCount ? "🎟️" : "🎟️"}</span>
                </div>
                <span className={couponsCount ? "text-muted-foreground" : "text-muted-foreground/60"}>
                  {couponsCount ? `${couponsCount} cupom(ns) disponível(is)` : "Nenhum cupom ativo"}
                </span>
              </div>
            )}

            {/* Offers Section */}
            {profile?.show_offers !== false && (
              <div className="flex items-center gap-2 text-sm">
                <div className={`w-6 h-6 rounded flex items-center justify-center ${offersCount ? "bg-orange-100" : "bg-muted"}`}>
                  <span className="text-xs">{offersCount ? "🔥" : "🔥"}</span>
                </div>
                <span className={offersCount ? "text-muted-foreground" : "text-muted-foreground/60"}>
                  {offersCount ? `${offersCount} oferta(s) do dia` : "Nenhuma oferta ativa"}
                </span>
              </div>
            )}

            {/* Links Section */}
            <div className="flex items-center gap-2 text-sm">
              <div className={`w-6 h-6 rounded flex items-center justify-center ${hasLinks ? "bg-blue-100" : "bg-muted"}`}>
                <Globe className="h-3 w-3 text-blue-600" />
              </div>
              <span className={hasLinks ? "text-muted-foreground" : "text-muted-foreground/60"}>
                {hasLinks ? "Links de redes sociais configurados" : "Nenhum link configurado"}
              </span>
            </div>

            {/* Business Hours Section */}
            {profile?.show_business_hours !== false && (
              <div className="flex items-center gap-2 text-sm">
                <div className="w-6 h-6 rounded bg-purple-100 flex items-center justify-center">
                  <Clock className="h-3 w-3 text-purple-600" />
                </div>
                <span className="text-muted-foreground">Horário de funcionamento visível</span>
              </div>
            )}

            {/* Reviews Section */}
            {profile?.show_reviews !== false && (
              <div className="flex items-center gap-2 text-sm">
                <div className="w-6 h-6 rounded bg-yellow-100 flex items-center justify-center">
                  <Star className="h-3 w-3 text-yellow-600" />
                </div>
                <span className="text-muted-foreground">
                  {(store.store_rating_count || 0) > 0 
                    ? `${store.store_rating_average?.toFixed(1)} ★ (${store.store_rating_count} avaliações)`
                    : "Avaliações visíveis (nenhuma ainda)"}
                </span>
              </div>
            )}
          </div>

          {/* WhatsApp Button Preview */}
          <div className="p-4 pt-0">
            <Button className="w-full bg-green-600 hover:bg-green-700 text-white" disabled>
              <MessageCircle className="h-4 w-4 mr-2" />
              Enviar mensagem
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
