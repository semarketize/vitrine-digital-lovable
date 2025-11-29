import { SEOHead } from "@/components/SEOHead";
import { CitySearch } from "@/components/marketplace/CitySearch";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Store } from "lucide-react";
import logoImage from "@/assets/vitrine-digital-logo.png";

export default function Marketplace() {
  return (
    <>
      <SEOHead
        title="Vitrine Digital - Seu Shopping Virtual Local"
        description="Encontre lojas e produtos da sua cidade no marketplace local"
      />
      
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex flex-col">
        <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-16 items-center justify-between">
            <div className="flex items-center space-x-2">
              <img src={logoImage} alt="Vitrine Digital" className="h-8" />
            </div>
          </div>
        </header>

        <main className="container py-12 md:py-24 flex-1">
          <div className="text-center space-y-6 mb-12">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              🏙️ Vitrine Digital
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
              Seu shopping virtual local
            </p>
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
    </>
  );
}
