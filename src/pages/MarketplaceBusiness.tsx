import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";
import { MarketplaceBusinessBanner } from "@/components/marketplace/business/MarketplaceBusinessBanner";
import { MarketplaceBusinessHeader } from "@/components/marketplace/business/MarketplaceBusinessHeader";
import { MarketplaceHighlights } from "@/components/marketplace/business/MarketplaceHighlights";
import { MarketplaceBusinessCoupons } from "@/components/marketplace/business/MarketplaceBusinessCoupons";
import { MarketplaceBusinessOffers } from "@/components/marketplace/business/MarketplaceBusinessOffers";
import { MarketplaceBusinessLinks } from "@/components/marketplace/business/MarketplaceBusinessLinks";
import { MarketplaceBusinessHours } from "@/components/marketplace/business/MarketplaceBusinessHours";
import { MarketplaceBusinessReviews } from "@/components/marketplace/business/MarketplaceBusinessReviews";
import { MarketplaceBusinessGallery } from "@/components/marketplace/business/MarketplaceBusinessGallery";
import { MarketplaceContactForm } from "@/components/marketplace/business/MarketplaceContactForm";

import { Skeleton } from "@/components/ui/skeleton";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { useEffect, useRef } from "react";
import { trackMarketplaceEvent } from "@/lib/marketplaceAnalytics";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function MarketplaceBusiness() {
  const { city, slug } = useParams<{ city: string; slug: string }>();
  const navigate = useNavigate();
  const { updateSelectedCity } = useMarketplace();

  // Fetch store data
  const { data: store, isLoading: storeLoading } = useQuery({
    queryKey: ["marketplace-business", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("slug", slug)
        .eq("is_blocked", false)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!slug,
  });

  // Fetch marketplace profile
  const { data: profile } = useQuery({
    queryKey: ["marketplace-profile", store?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_store_profiles")
        .select("*")
        .eq("store_id", store!.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!store?.id,
  });

  // Fetch marketplace business profile for profileId (used by coupons)
  const { data: businessProfile } = useQuery({
    queryKey: ["marketplace-business-profile", store?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_business_profiles")
        .select("id")
        .eq("store_id", store!.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!store?.id,
  });

  // Track page view once per session
  const viewTrackedRef = useRef(false);
  
  useEffect(() => {
    if (store?.id && !viewTrackedRef.current) {
      viewTrackedRef.current = true;
      trackMarketplaceEvent({
        storeId: store.id,
        eventType: 'marketplace_view',
        eventData: { citySlug: city, storeSlug: slug }
      });
    }
  }, [store?.id, city, slug]);

  // Fetch city data and update context
  useEffect(() => {
    if (city) {
      supabase
        .from("marketplace_cities")
        .select("name, slug")
        .eq("slug", city)
        .maybeSingle()
        .then(({ data }) => {
          if (data) {
            updateSelectedCity(data.name, data.slug);
          }
        });
    }
  }, [city, updateSelectedCity]);

  if (storeLoading) {
    return (
    <div className="min-h-screen bg-background">
        <MarketplaceHeader />
        <div className="container max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 py-6 space-y-5 sm:space-y-6">
          <Skeleton className="w-full aspect-[16/7] rounded-2xl" />
          <div className="space-y-3">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="w-full h-20 rounded-xl" />
          <Skeleton className="w-full h-32 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!store) {
    return (
    <div className="min-h-screen bg-background">
        <MarketplaceHeader />
        <div className="container max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 py-12 text-center">
          <h1 className="text-2xl font-bold mb-4">Negócio não encontrado</h1>
          <p className="text-muted-foreground mb-6">
            O negócio que você procura não existe ou foi removido.
          </p>
          <Button
            variant="outline"
            onClick={() => navigate(`/${city}`)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar para o marketplace
          </Button>
        </div>
      </div>
    );
  }

  const showCoupons = profile?.show_coupons ?? true;
  const showOffers = profile?.show_offers ?? true;
  const showReviews = profile?.show_reviews ?? true;
  const showBusinessHours = profile?.show_business_hours ?? true;
  const showGallery = profile?.show_gallery ?? true;
  const showContactForm = profile?.show_contact_form ?? false;
  const hasLogo = !!store.logo_url;

  return (
    <div className="min-h-screen bg-background pb-24">
      <SEOHead
        title={`${store.name} | Vitrine Digital`}
        description={store.description || `Conheça ${store.name} no marketplace Vitrine Digital`}
      />
      
      <MarketplaceHeader />
      
      <main className="container max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 py-4 space-y-5 sm:space-y-6">
        {/* Back Button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(`/${city}`)}
          className="gap-2 -ml-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar ao Marketplace
        </Button>

        {/* Banner with Logo */}
        <MarketplaceBusinessBanner
          bannerUrl={profile?.banner_url || null}
          storeName={store.name}
          logoUrl={store.logo_url}
          storeId={store.id}
        />

        {/* Header com info do negócio */}
        <MarketplaceBusinessHeader
          store={store}
          citySlug={city || ""}
          hasLogo={hasLogo}
          ctaConfig={{
            label: profile?.cta_button_label || "Ver Vitrine",
            url: profile?.cta_button_url || null,
            show: profile?.show_cta_button ?? true,
          }}
        />

        {/* Links de redes sociais */}
        <MarketplaceBusinessLinks
          profile={profile}
          whatsapp={store.whatsapp}
          storeId={store.id}
        />

        {/* Destaques */}
        <MarketplaceHighlights storeId={store.id} profileId={businessProfile?.id} whatsapp={store.whatsapp} />

        {/* Galeria */}
        {showGallery && <MarketplaceBusinessGallery storeId={store.id} profileId={businessProfile?.id} />}

        {/* Cupons */}
        {showCoupons && <MarketplaceBusinessCoupons storeId={store.id} profileId={businessProfile?.id} primaryColor={store.primary_color} />}

        {/* Ofertas */}
        {showOffers && <MarketplaceBusinessOffers storeId={store.id} storeWhatsapp={store.whatsapp} />}

        {/* Horário de funcionamento */}
        {showBusinessHours && (
          <MarketplaceBusinessHours businessHours={store.business_hours} />
        )}

        {/* Avaliações */}
        {showReviews && (
          <MarketplaceBusinessReviews
            storeId={store.id}
            storeRatingAverage={store.store_rating_average || 0}
            storeRatingCount={store.store_rating_count || 0}
          />
        )}

        {/* Formulário de Contato */}
        {showContactForm && (
          <MarketplaceContactForm 
            storeId={store.id} 
            profileId={businessProfile?.id} 
            storeName={store.name} 
          />
        )}
      </main>

      <BottomNavigation />
    </div>
  );
}
