import { SEOHead } from "@/components/SEOHead";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapPin, Search, Navigation, Store } from "lucide-react";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { GlobalPopup } from "@/components/marketing/GlobalPopup";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

interface City {
  id: string;
  name: string;
  slug: string;
  stores_count: number;
}

export default function Marketplace() {
  const { selectedCity, selectedCitySlug, setSelectedCity } = useMarketplace();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [filteredCities, setFilteredCities] = useState<City[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (selectedCity && selectedCitySlug) {
      navigate(`/${selectedCitySlug}`);
    }
  }, [selectedCity, selectedCitySlug, navigate]);

  useEffect(() => {
    const loadCities = async () => {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("marketplace_cities")
        .select("id, name, slug, stores_count")
        .eq("is_active", true)
        .gt("stores_count", 0)
        .order("name");

      if (!error && data) {
        setCities(data);
        setFilteredCities(data);
      }
      setIsLoading(false);
    };

    loadCities();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = cities.filter((city) =>
        city.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredCities(filtered);
    } else {
      setFilteredCities(cities);
    }
  }, [searchTerm, cities]);

  const handleCitySelect = (city: City) => {
    setSelectedCity(city.name, city.slug);
  };

  return (
    <>
      <SEOHead
        title="Vitrine Digital - Seu Shopping Virtual Local"
        description="Encontre lojas e produtos da sua cidade no marketplace local"
      />
      
      <div className="min-h-screen bg-muted/30 flex flex-col">
        <MarketplaceHeader />

        {/* Location Selection Modal-like Card */}
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-background rounded-2xl shadow-xl border p-8 space-y-8">
            {/* Illustration */}
            <div className="flex justify-center">
              <div className="relative">
                {/* Background decorative pins */}
                <div className="absolute -left-8 top-2 text-primary/30">
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="absolute -right-8 top-0 text-primary/30">
                  <MapPin className="h-4 w-4" />
                </div>
                <div className="absolute -right-6 top-8 text-primary/20">
                  <MapPin className="h-3 w-3" />
                </div>
                
                {/* Main illustration circle */}
                <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center">
                  <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center">
                    <MapPin className="h-8 w-8 text-primary" />
                  </div>
                </div>
              </div>
            </div>

            {/* Title */}
            <div className="text-center">
              <h1 className="text-xl font-semibold text-foreground">
                Onde você quer receber seu pedido?
              </h1>
            </div>

            {/* Search Input */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Buscar cidade..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 h-12 text-base rounded-xl border-border/60 focus:border-primary"
                />
              </div>

              {/* Cities List */}
              {searchTerm && filteredCities.length > 0 && (
                <div className="max-h-48 overflow-y-auto rounded-xl border bg-background divide-y">
                  {filteredCities.map((city) => (
                    <button
                      key={city.id}
                      onClick={() => handleCitySelect(city)}
                      className="w-full px-4 py-3 text-left hover:bg-muted/50 transition-colors flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-3">
                        <MapPin className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                        <span className="font-medium">{city.name}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {city.stores_count} {city.stores_count === 1 ? "loja" : "lojas"}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {searchTerm && filteredCities.length === 0 && !isLoading && (
                <div className="text-center py-4 text-muted-foreground text-sm">
                  Nenhuma cidade encontrada
                </div>
              )}
            </div>

            {/* Use Location Button */}
            <button className="w-full flex items-center gap-3 py-3 px-4 rounded-xl hover:bg-muted/50 transition-colors text-left border border-transparent hover:border-border/60">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                <Navigation className="h-5 w-5 text-muted-foreground" />
              </div>
              <span className="text-muted-foreground">Usar minha localização</span>
            </button>

            {/* Divider */}
            <div className="border-t border-border/60" />

            {/* Login CTA */}
            <div className="text-center space-y-2">
              <p className="text-sm text-muted-foreground">
                Já tem um endereço salvo?
              </p>
              <p className="text-xs text-muted-foreground/80">
                Entre na sua conta para selecionar seu endereço.
              </p>
              <Link 
                to="/cliente/auth" 
                className="inline-block text-primary font-medium hover:underline"
              >
                Entrar ou cadastrar
              </Link>
            </div>
          </div>
        </main>

        {/* Merchant CTA Footer */}
        <footer className="border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 py-6">
          <div className="container text-center">
            <Link to="/para-empresas/auth">
              <Button variant="outline" size="lg">
                <Store className="h-4 w-4 mr-2" />
                É lojista? Cadastre sua loja
              </Button>
            </Link>
          </div>
        </footer>
      </div>
      
      <GlobalPopup position="marketplace" />
    </>
  );
}
