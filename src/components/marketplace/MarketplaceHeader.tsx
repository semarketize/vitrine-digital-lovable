import { Link } from "react-router-dom";
import { MapPin, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import logoImage from "@/assets/vitrine-digital-logo.png";

export function MarketplaceHeader() {
  const { selectedCity, clearSelectedCity } = useMarketplace();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center space-x-2">
          <img src={logoImage} alt="Vitrine Digital" className="h-8" />
        </Link>

        <div className="flex items-center gap-4">
          {selectedCity && (
            <button
              onClick={clearSelectedCity}
              className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-accent transition-colors"
            >
              <MapPin className="h-4 w-4" />
              <span className="font-medium">{selectedCity}</span>
            </button>
          )}

          <Link to="/para-empresas">
            <Button variant="ghost" size="sm">
              <User className="h-4 w-4 mr-2" />
              É lojista?
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
