import { SEOHead } from "@/components/SEOHead";
import { CitySearch } from "@/components/marketplace/CitySearch";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Store, MapPin } from "lucide-react";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { MarketplaceBanners } from "@/components/marketing/MarketplaceBanners";
import { GlobalPopup } from "@/components/marketing/GlobalPopup";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function Marketplace() {
  const { selectedCity, selectedCitySlug } = useMarketplace();
  const navigate = useNavigate();

  useEffect(() => {
    if (selectedCity && selectedCitySlug) {
      navigate(`/${selectedCitySlug}`);
    }
  }, [selectedCity, selectedCitySlug, navigate]);

  return (
    <>
      <SEOHead
        title="Vitrine Digital - Seu Shopping Virtual Local"
        description="Encontre lojas e produtos da sua cidade no marketplace local"
      />
      
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex flex-col">
        <MarketplaceHeader />

        <main className="container py-12 md:py-24 flex-1">
          <MarketplaceBanners />
          <div className="text-center space-y-6 mb-12">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              🏙️ Vitrine Digital
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
              Seu shopping virtual local
            </p>
          </div>

          <div className="max-w-2xl mx-auto mb-12">
            <div className="p-6 border rounded-lg bg-card text-center">
              <MapPin className="h-12 w-12 mx-auto mb-4 text-primary" />
              <h2 className="text-xl font-semibold mb-2">Escolha sua cidade</h2>
              <p className="text-muted-foreground">
                Selecione uma cidade no menu acima para ver as lojas disponíveis na sua região
              </p>
            </div>
          </div>

          <CitySearch />

          <div className="mt-16 text-center">
            <p className="text-sm text-muted-foreground">
              As cidades são preenchidas automaticamente conforme lojas se cadastram
            </p>
          </div>
        </main>

        <footer className="border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 py-8">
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
