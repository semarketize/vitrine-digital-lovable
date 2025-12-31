import { useParams, Navigate } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";

/**
 * Legacy route redirect: /:city/:slug -> /:city/negocio/:slug
 * This page now only serves as a redirect to the new architecture.
 * Kept for backwards compatibility with shared links and SEO.
 */
export default function MarketplaceBusiness() {
  const { city, slug } = useParams<{ city: string; slug: string }>();

  // Show brief loading state during redirect
  if (!city || !slug) {
    return (
      <div className="min-h-screen bg-background">
        <MarketplaceHeader />
        <div className="flex items-center justify-center py-12">
          <Skeleton className="h-8 w-48" />
        </div>
      </div>
    );
  }

  // Redirect to new architecture
  return <Navigate to={`/${city}/negocio/${slug}`} replace />;
}
