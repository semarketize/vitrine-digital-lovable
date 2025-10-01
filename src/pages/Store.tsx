import { useState } from "react";
import { ShoppingCart, Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import StoreBanner from "@/components/store/StoreBanner";
import TrustSeals from "@/components/store/TrustSeals";
import FeaturedProducts from "@/components/store/FeaturedProducts";
import ProductGrid from "@/components/store/ProductGrid";
import WhatsAppButton from "@/components/store/WhatsAppButton";

const Store = () => {
  const [cartCount, setCartCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="min-h-screen bg-background">
      {/* Admin Banner - only shows for authenticated admin */}
      <div className="bg-[hsl(var(--admin-banner))] text-white py-3 px-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full border-2 border-white flex items-center justify-center">
              <div className="w-2 h-2 bg-white rounded-full" />
            </div>
            <span className="text-sm font-medium">Visualizando como administrador</span>
          </div>
          <Button variant="ghost" size="sm" className="text-white hover:bg-white/20">
            ← Voltar ao Dashboard
          </Button>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-background border-b border-border">
        <div className="container mx-auto py-4 px-4">
          <div className="flex items-center justify-between gap-4">
            <button className="lg:hidden">
              <Menu className="w-6 h-6" />
            </button>
            
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-primary font-bold">
                  L
                </div>
              </div>
              <div>
                <h1 className="font-bold text-lg">Loja Modelo</h1>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-secondary" />
                  Verificada
                </p>
              </div>
            </div>

            <div className="flex-1 max-w-md hidden md:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Buscar produtos..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <Button className="bg-secondary hover:bg-secondary/90 text-secondary-foreground gap-2">
              <ShoppingCart className="w-4 h-4" />
              Carrinho
              {cartCount > 0 && (
                <span className="bg-white text-secondary rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">
                  {cartCount}
                </span>
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main>
        <StoreBanner />
        <TrustSeals />
        <FeaturedProducts />
        <ProductGrid searchQuery={searchQuery} />
      </main>

      <WhatsAppButton />
    </div>
  );
};

export default Store;
