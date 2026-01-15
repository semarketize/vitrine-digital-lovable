import { useEffect, useState, lazy, Suspense } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin, Search, Navigation, Store, Loader2, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { getCurrentPosition, reverseGeocode, matchCityWithMarketplace, ReverseGeocodeResult } from "@/lib/geolocation";
import { getCityFromZipCode, formatZipCode, CityData } from "@/lib/shipping";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { MarketplaceFooter } from "@/components/marketplace/MarketplaceFooter";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";

// Lazy load GlobalPopup to defer Dialog (Radix UI) loading
const GlobalPopup = lazy(() => import("@/components/marketing/GlobalPopup").then(m => ({ default: m.GlobalPopup })));

interface City {
  id: string;
  name: string;
  slug: string;
  stores_count: number;
}

export default function Marketplace() {
  const { selectedCity, selectedCitySlug, setSelectedCity, userZipCode, setUserZipCode, isZipCodeLoading } = useMarketplace();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [filteredCities, setFilteredCities] = useState<City[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Geolocation states
  const [isLocating, setIsLocating] = useState(false);
  const [detectedAddress, setDetectedAddress] = useState<ReverseGeocodeResult | null>(null);
  
  // CEP states
  const [showCepInput, setShowCepInput] = useState(false);
  const [cepValue, setCepValue] = useState("");
  const [isSearchingCep, setIsSearchingCep] = useState(false);
  const [cepAddressData, setCepAddressData] = useState<CityData | null>(null);

  // Pre-fill CEP from saved value
  useEffect(() => {
    if (userZipCode && !cepValue) {
      setCepValue(formatZipCode(userZipCode));
    }
  }, [userZipCode]);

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

  const handleUseLocation = async () => {
    setIsLocating(true);
    setDetectedAddress(null);
    
    try {
      const position = await getCurrentPosition();
      const { latitude, longitude } = position.coords;
      
      const geocodeResult = await reverseGeocode(latitude, longitude);
      
      if (geocodeResult.error || !geocodeResult.city) {
        toast({
          title: "Não foi possível determinar sua cidade",
          description: "Tente buscar manualmente ou digite seu CEP.",
          variant: "destructive",
        });
        return;
      }
      
      // Save detected address for display
      setDetectedAddress(geocodeResult);
      
      // Save ZIP code if available
      if (geocodeResult.postalCode) {
        await setUserZipCode(geocodeResult.postalCode);
      }
      
      const matchedCity = matchCityWithMarketplace(geocodeResult.city, cities);
      
      if (matchedCity) {
        toast({
          title: `Localização encontrada: ${matchedCity.name}`,
          description: geocodeResult.street 
            ? `${geocodeResult.street}, ${geocodeResult.neighborhood || geocodeResult.city}`
            : `Bem-vindo(a) a Vitrine Digital de ${matchedCity.name}!`,
        });
        handleCitySelect(matchedCity);
      } else {
        toast({
          title: `Ainda não temos lojas em ${geocodeResult.city}`,
          description: "Busque uma cidade próxima ou cadastre sua loja!",
          variant: "destructive",
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Erro ao obter localização";
      toast({
        title: "Erro de localização",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLocating(false);
    }
  };

  const handleCepChange = (value: string) => {
    const formatted = formatZipCode(value);
    setCepValue(formatted);
    setCepAddressData(null);
    
    // Auto-search when CEP is complete (8 digits)
    const digitsOnly = value.replace(/\D/g, "");
    if (digitsOnly.length === 8) {
      searchByCep(digitsOnly);
    }
  };

  const searchByCep = async (cep: string) => {
    setIsSearchingCep(true);
    
    try {
      const cityData = await getCityFromZipCode(cep);
      
      if (!cityData) {
        toast({
          title: "CEP não encontrado",
          description: "Verifique o CEP digitado e tente novamente.",
          variant: "destructive",
        });
        return;
      }
      
      // Show full address info
      setCepAddressData(cityData);
      
      // Save CEP (cookie + database if logged in)
      await setUserZipCode(cep);
      
      const matchedCity = matchCityWithMarketplace(cityData.city, cities);
      
      if (matchedCity) {
        toast({
          title: `Cidade encontrada: ${matchedCity.name}`,
          description: cityData.street 
            ? `${cityData.street}, ${cityData.neighborhood} - CEP salvo!`
            : "CEP salvo para próximas visitas.",
        });
        handleCitySelect(matchedCity);
      } else {
        toast({
          title: `Ainda não temos lojas em ${cityData.city}`,
          description: "CEP salvo. Busque uma cidade próxima ou cadastre sua loja!",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erro ao buscar CEP",
        description: "Tente novamente ou busque sua cidade manualmente.",
        variant: "destructive",
      });
    } finally {
      setIsSearchingCep(false);
    }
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
        <main className="flex-1 flex items-center justify-center p-4 pb-24 md:pb-4">
          <div className="w-full max-w-lg bg-background rounded-2xl shadow-xl border p-5 sm:p-6 space-y-4">
            {/* Illustration - hidden on mobile */}
            <div className="hidden sm:flex justify-center">
              <div className="relative">
                <div className="absolute -left-8 top-2 text-primary/30">
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="absolute -right-8 top-0 text-primary/30">
                  <MapPin className="h-4 w-4" />
                </div>
                <div className="absolute -right-6 top-8 text-primary/20">
                  <MapPin className="h-3 w-3" />
                </div>
                
                <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
                  <div className="w-14 h-14 bg-primary/20 rounded-full flex items-center justify-center">
                    <MapPin className="h-7 w-7 text-primary" />
                  </div>
                </div>
              </div>
            </div>

            {/* Title with inline icon on mobile */}
            <div className="text-center">
              <h1 className="text-lg sm:text-xl font-semibold text-foreground flex items-center justify-center gap-2">
                <MapPin className="h-5 w-5 text-primary sm:hidden" />
                Selecione a sua cidade
              </h1>
            </div>

            {/* Search Input */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Buscar cidade..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 sm:pl-12 h-10 sm:h-12 text-sm sm:text-base rounded-xl border-border/60 focus:border-primary"
                />
              </div>

              {/* Cities List */}
              {searchTerm && filteredCities.length > 0 && (
                <div className="max-h-40 overflow-y-auto rounded-xl border bg-background divide-y">
                  {filteredCities.map((city) => (
                    <button
                      key={city.id}
                      onClick={() => handleCitySelect(city)}
                      className="w-full px-3 py-2.5 text-left hover:bg-muted/50 transition-colors flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                        <span className="font-medium text-sm">{city.name}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {searchTerm && filteredCities.length === 0 && !isLoading && (
                <div className="text-center py-3 text-muted-foreground text-sm">
                  Nenhuma cidade encontrada
                </div>
              )}
            </div>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border/60" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">ou</span>
              </div>
            </div>

            {/* Location/CEP Buttons - side by side on mobile */}
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-col sm:gap-2">
              {/* Use Location Button */}
              <button 
                onClick={handleUseLocation}
                disabled={isLocating}
                className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-3 py-3 px-3 sm:px-4 rounded-xl hover:bg-muted/50 transition-colors border border-border/40 hover:border-border/60 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                  {isLocating ? (
                    <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 text-primary animate-spin" />
                  ) : (
                    <Navigation className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="text-center sm:text-left">
                  <span className="text-xs sm:text-sm text-muted-foreground block">
                    {isLocating ? "Buscando..." : "Localização"}
                  </span>
                  {detectedAddress && !isLocating && (
                    <span className="hidden sm:flex text-xs text-primary items-center gap-1 mt-0.5">
                      <CheckCircle className="h-3 w-3" />
                      {detectedAddress.street && `${detectedAddress.street}, `}
                      {detectedAddress.neighborhood || detectedAddress.city}
                    </span>
                  )}
                </div>
              </button>

              {/* CEP Search Button/Input */}
              {!showCepInput ? (
                <button 
                  onClick={() => setShowCepInput(true)}
                  className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-3 py-3 px-3 sm:px-4 rounded-xl hover:bg-muted/50 transition-colors border border-border/40 hover:border-border/60"
                >
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                  </div>
                  <div className="text-center sm:text-left">
                    <span className="text-xs sm:text-sm text-muted-foreground block">Buscar CEP</span>
                    {userZipCode && (
                      <span className="hidden sm:flex text-xs text-primary items-center gap-1 mt-0.5">
                        <CheckCircle className="h-3 w-3" />
                        {formatZipCode(userZipCode)}
                      </span>
                    )}
                  </div>
                </button>
              ) : (
                <div className="col-span-2 space-y-2">
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="00000-000"
                      value={cepValue}
                      onChange={(e) => handleCepChange(e.target.value)}
                      maxLength={9}
                      className="pl-10 sm:pl-12 h-10 sm:h-12 text-sm sm:text-base rounded-xl border-border/60 focus:border-primary"
                      autoFocus
                    />
                    {isSearchingCep && (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-primary animate-spin" />
                    )}
                  </div>
                  
                  {/* Show full address from CEP */}
                  {cepAddressData && (
                    <div className="bg-muted/50 rounded-lg p-2.5 text-sm">
                      <div className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <div>
                          {cepAddressData.street && (
                            <p className="font-medium text-xs sm:text-sm">{cepAddressData.street}</p>
                          )}
                          <p className="text-muted-foreground text-xs">
                            {cepAddressData.neighborhood && `${cepAddressData.neighborhood} - `}
                            {cepAddressData.city}/{cepAddressData.state}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <button 
                    onClick={() => {
                      setShowCepInput(false);
                      setCepValue(userZipCode ? formatZipCode(userZipCode) : "");
                      setCepAddressData(null);
                    }}
                    className="text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>

            {/* Login CTA - compact single line */}
            <div className="text-center text-xs sm:text-sm text-muted-foreground pt-1 border-t border-border/40">
              <span>Já tem conta? </span>
              <Link 
                to="/cliente/auth" 
                className="text-primary font-medium hover:underline"
              >
                Entrar
              </Link>
            </div>
          </div>
        </main>

        {/* Marketplace Footer */}
        <div className="hidden md:block">
          <MarketplaceFooter />
        </div>
        
        <BottomNavigation />
      </div>
      
      <Suspense fallback={null}>
        <GlobalPopup position="marketplace" />
      </Suspense>
    </>
  );
}
