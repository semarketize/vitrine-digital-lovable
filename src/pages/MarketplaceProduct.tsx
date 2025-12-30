import { useParams, Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import ProductDetails from "./ProductDetails";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { useMarketplace } from "@/contexts/MarketplaceContext";

export default function MarketplaceProduct() {
  const { city: citySlug, slug } = useParams<{ city: string; slug: string }>();
  const { selectedCity } = useMarketplace();

  return (
    <>
      <MarketplaceHeader />
      
      {/* Breadcrumb */}
      <div className="border-b bg-muted/30">
        <div className="container py-3">
          <nav className="flex items-center gap-2 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-foreground transition-colors">
              Marketplace
            </Link>
            <ChevronRight className="h-4 w-4" />
            <Link to={`/${citySlug}`} className="hover:text-foreground transition-colors">
              {selectedCity}
            </Link>
            <ChevronRight className="h-4 w-4" />
            <Link to={`/${citySlug}/${slug}`} className="hover:text-foreground transition-colors">
              {slug}
            </Link>
            <ChevronRight className="h-4 w-4" />
            <span className="text-foreground">Produto</span>
          </nav>
        </div>
      </div>

      {/* Product content - hide store header since we have MarketplaceHeader */}
      <ProductDetails hideStoreHeader={true} />
    </>
  );
}
