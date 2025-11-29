import { useEffect, useState } from "react";
import { useParams, Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { MarketplaceStoreCard } from "@/components/marketplace/MarketplaceStoreCard";
import { LoadingCard } from "@/components/ui/loading-skeleton";
import { useMarketplace } from "@/contexts/MarketplaceContext";

interface Store {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  business_segment: string | null;
  city: string;
}

interface City {
  id: string;
  name: string;
  slug: string;
  stores_count: number;
}

export default function MarketplaceCity() {
  const { city: citySlug } = useParams<{ city: string }>();
  const { setSelectedCity } = useMarketplace();
  const [city, setCity] = useState<City | null>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (citySlug) {
      loadCityAndStores(citySlug);
    }
  }, [citySlug]);

  async function loadCityAndStores(slug: string) {
    setIsLoading(true);
    
    // Load city info
    const { data: cityData, error: cityError } = await supabase
      .from("marketplace_cities")
      .select("*")
      .eq("slug", slug)
      .eq("is_active", true)
      .gt("stores_count", 0)
      .maybeSingle();

    if (cityError) {
      console.error("Error loading city:", cityError);
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    if (!cityData) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setCity(cityData);
    setSelectedCity(cityData.name, cityData.slug);

    // Load stores from this city
    const { data: storesData, error: storesError } = await supabase
      .from("stores")
      .select("id, slug, name, description, logo_url, business_segment, city")
      .eq("city", cityData.name)
      .order("name");

    if (storesError) {
      console.error("Error loading stores:", storesError);
    } else {
      setStores(storesData || []);
    }

    setIsLoading(false);
  }

  if (notFound) {
    return <Navigate to="/" replace />;
  }

  if (isLoading) {
    return (
      <>
        <MarketplaceHeader />
        <div className="container py-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <LoadingCard />
            <LoadingCard />
            <LoadingCard />
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEOHead
        title={`Lojas em ${city?.name} - Vitrine Digital`}
        description={`Encontre ${stores.length} lojas em ${city?.name}`}
      />
      
      <MarketplaceHeader />
      
      <main className="container py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">
            Lojas em {city?.name}
          </h1>
          <p className="text-muted-foreground">
            {stores.length} {stores.length === 1 ? "loja encontrada" : "lojas encontradas"}
          </p>
        </div>

        {stores.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {stores.map((store) => (
              <MarketplaceStoreCard
                key={store.id}
                slug={store.slug}
                name={store.name}
                description={store.description || undefined}
                logo_url={store.logo_url || undefined}
                business_segment={store.business_segment || undefined}
                city={store.city}
                citySlug={citySlug || ""}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            Nenhuma loja encontrada nesta cidade
          </div>
        )}
      </main>
    </>
  );
}
