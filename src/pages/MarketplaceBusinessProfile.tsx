import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";
import { MarketplaceBusinessBanner } from "@/components/marketplace/business/MarketplaceBusinessBanner";
import { MarketplaceHighlights } from "@/components/marketplace/business/MarketplaceHighlights";
import { MarketplaceBusinessCoupons } from "@/components/marketplace/business/MarketplaceBusinessCoupons";
import { MarketplaceBusinessOffers } from "@/components/marketplace/business/MarketplaceBusinessOffers";
import { MarketplaceBusinessLinks } from "@/components/marketplace/business/MarketplaceBusinessLinks";
import { MarketplaceBusinessHours } from "@/components/marketplace/business/MarketplaceBusinessHours";
import { MarketplaceBusinessReviews } from "@/components/marketplace/business/MarketplaceBusinessReviews";
import { MarketplaceBusinessGallery } from "@/components/marketplace/business/MarketplaceBusinessGallery";
import { MarketplaceContactForm } from "@/components/marketplace/business/MarketplaceContactForm";
import { MarketplaceContactCTA } from "@/components/marketplace/business/MarketplaceContactCTA";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

import { Skeleton } from "@/components/ui/skeleton";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { useEffect, useRef, useState, RefObject } from "react";
import { trackMarketplaceEvent } from "@/lib/marketplaceAnalytics";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Home, MapPin, Star, ExternalLink } from "lucide-react";

export default function MarketplaceBusinessProfile() {
  const { city, slug } = useParams<{ city: string; slug: string }>();
  const navigate = useNavigate();
  const { updateSelectedCity } = useMarketplace();
  const [cityName, setCityName] = useState<string | null>(null);
  const contactFormRef = useRef<HTMLDivElement>(null);

  // Fetch business profile data - supports both profile slug and store slug
  const { data: profile, isLoading } = useQuery({
    queryKey: ["marketplace-business-profile", slug],
    queryFn: async () => {
      // First, try to find by profile slug
      const { data: profileBySlug, error: profileError } = await supabase
        .from("marketplace_business_profiles")
        .select("*")
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle();

      if (!profileError && profileBySlug) {
        return profileBySlug;
      }

      // If not found, try to find by store slug (for synced stores from vitrine)
      const { data: store } = await supabase
        .from("stores_public")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();

      if (store) {
        const { data: profileByStore } = await supabase
          .from("marketplace_business_profiles")
          .select("*")
          .eq("store_id", store.id)
          .eq("is_published", true)
          .maybeSingle();

        return profileByStore;
      }

      return null;
    },
    enabled: !!slug,
  });

  // Track page view once per session
  const viewTrackedRef = useRef(false);
  
  useEffect(() => {
    if (profile?.id && !viewTrackedRef.current) {
      viewTrackedRef.current = true;
      // Track using profile ID as storeId for analytics
      trackMarketplaceEvent({
        storeId: profile.id,
        eventType: 'marketplace_view',
        eventData: { citySlug: city, profileSlug: slug, type: 'business' }
      });
    }
  }, [profile?.id, city, slug]);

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
            setCityName(data.name);
            updateSelectedCity(data.name, data.slug);
          }
        });
    }
  }, [city, updateSelectedCity]);

  if (isLoading) {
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

  if (!profile) {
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

  const showCoupons = profile.show_coupons ?? true;
  const showOffers = profile.show_offers ?? true;
  const showReviews = profile.show_reviews ?? true;
  const showBusinessHours = profile.show_business_hours ?? true;
  const showGallery = profile.show_gallery ?? true;
  const showContactForm = profile.show_contact_form ?? false;
  const hasRating = profile.rating_average && profile.rating_count && profile.rating_count > 0;

  // Parse contact form config
  const contactFormConfig = profile.contact_form_config as any;

  // Build social links object for MarketplaceBusinessLinks
  const socialLinks = profile.social_links as {
    instagram_url?: string;
    facebook_url?: string;
    tiktok_url?: string;
    website_url?: string;
    google_maps_url?: string;
  } | null;

  const linksProfile = socialLinks ? {
    instagram_url: socialLinks.instagram_url || null,
    facebook_url: socialLinks.facebook_url || null,
    tiktok_url: socialLinks.tiktok_url || null,
    website_url: socialLinks.website_url || null,
    google_maps_url: socialLinks.google_maps_url || null,
  } : null;

  return (
    <div className="min-h-screen bg-background pb-44 md:pb-32">
      <SEOHead
        title={`${profile.name} | Vitrine Digital`}
        description={profile.description || `Conheça ${profile.name} no marketplace Vitrine Digital`}
      />
      
      <MarketplaceHeader />
      
      <main className="container max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 py-4 space-y-5 sm:space-y-6">
        {/* Breadcrumb Navigation */}
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/" className="flex items-center gap-1.5">
                  <Home className="h-3.5 w-3.5" />
                  <span>Início</span>
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to={`/${city}`}>
                  {cityName || city}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            
            {profile.business_segment && (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to={`/${city}?segmento=${encodeURIComponent(profile.business_segment)}`}>
                      {profile.business_segment}
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
              </>
            )}
            
            <BreadcrumbItem>
              <BreadcrumbPage className="max-w-[200px] truncate">
                {profile.name}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Banner com Logo */}
        <div className="relative">
          {/* Banner */}
          <div className="rounded-2xl overflow-hidden bg-muted aspect-[16/7]">
            {profile.banner_url ? (
              <img
                src={profile.banner_url}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            ) : profile.logo_url ? (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
                <img
                  src={profile.logo_url}
                  alt={profile.name}
                  className="max-w-[200px] max-h-[120px] object-contain"
                />
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
                <span className="text-4xl font-bold text-primary/20">{profile.name.charAt(0)}</span>
              </div>
            )}
          </div>
          
          {/* Logo overlay - fora do container com overflow-hidden */}
          {profile.logo_url && profile.banner_url && (
            <div className="absolute -bottom-8 left-4 sm:left-6 z-10">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-background shadow-xl border-4 border-background">
                <img
                  src={profile.logo_url}
                  alt={profile.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}
        </div>

        {/* Business Info Header - com padding extra quando há logo sobreposta */}
        <div className={`space-y-3 ${profile.logo_url && profile.banner_url ? 'pt-8 sm:pt-10' : ''}`}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold">{profile.name}</h1>
              <div className="flex flex-wrap items-center gap-2 mt-2 text-sm text-muted-foreground">
                {profile.business_segment && (
                  <Badge variant="secondary" className="text-xs">
                    {profile.business_segment}
                  </Badge>
                )}
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  <span>{profile.city}{profile.state ? `, ${profile.state}` : ''}</span>
                </div>
                {hasRating && (
                  <div className="flex items-center gap-1">
                    <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                    <span>{profile.rating_average?.toFixed(1)} ({profile.rating_count})</span>
                  </div>
                )}
              </div>
            </div>
            
          </div>

          {/* Description */}
          {profile.description && (
            <p className="text-muted-foreground leading-relaxed">
              {profile.description}
            </p>
          )}

          {/* CTA Button */}
          {profile.show_cta_button && profile.cta_button_url && (
            <Button 
              className="gap-2" 
              onClick={() => window.open(profile.cta_button_url!, '_blank')}
            >
              {profile.cta_button_label || "Saiba Mais"}
              <ExternalLink className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Social Links */}
        {linksProfile && (
          <MarketplaceBusinessLinks
            profile={linksProfile}
            whatsapp={profile.whatsapp}
            storeId={profile.id}
          />
        )}

        {/* Destaques */}
        <MarketplaceHighlights storeId={profile.id} profileId={profile.id} whatsapp={profile.whatsapp} />

        {/* Galeria */}
        {showGallery && <MarketplaceBusinessGallery storeId={null} profileId={profile.id} />}

        {/* Cupons - Pass store_id for synced coupons from vitrine */}
        {showCoupons && (
          <MarketplaceBusinessCoupons 
            storeId={profile.store_id || undefined} 
            profileId={profile.id}
            storeName={profile.name}
            storeSlug={profile.slug || slug}
            citySlug={city}
            storeWhatsapp={profile.whatsapp}
          />
        )}

        {/* Ofertas - Pass store_id for synced products from vitrine */}
        {showOffers && (
          <MarketplaceBusinessOffers 
            storeId={profile.store_id || profile.id} 
            storeWhatsapp={profile.whatsapp} 
          />
        )}

        {/* Horário de funcionamento */}
        {showBusinessHours && profile.business_hours && (
          <MarketplaceBusinessHours businessHours={profile.business_hours} />
        )}

        {/* Avaliações */}
        {showReviews && (
          <MarketplaceBusinessReviews
            storeId={profile.id}
            storeRatingAverage={profile.rating_average || 0}
            storeRatingCount={profile.rating_count || 0}
          />
        )}

        {/* Formulário de Contato */}
        {showContactForm && (
          <div ref={contactFormRef} className="scroll-mt-4 transition-all duration-300 rounded-xl">
            <MarketplaceContactForm 
              storeId={null} 
              profileId={profile.id} 
              storeName={profile.name}
              formConfig={contactFormConfig}
              whatsapp={profile.whatsapp}
            />
          </div>
        )}
      </main>

      {/* Fixed CTA Bar */}
      <MarketplaceContactCTA
        storeName={profile.name}
        hasContactForm={showContactForm}
        whatsapp={profile.whatsapp}
        profileId={profile.id}
        formSectionRef={contactFormRef as RefObject<HTMLElement>}
      />

      <BottomNavigation />
    </div>
  );
}