import { useEffect, useState } from "react";
import { useSearchParams, useParams, Link } from "react-router-dom";
import { Search, Package, Store, ArrowLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";
import { SearchAutocomplete } from "@/components/marketplace/SearchAutocomplete";
import { SearchFilters } from "@/components/marketplace/SearchFilters";
import { SearchResultCard } from "@/components/marketplace/SearchResultCard";
import { PageBanner } from "@/components/marketplace/PageBanner";
import { MarketplaceFooter } from "@/components/marketplace/MarketplaceFooter";
import { useMarketplaceSearch, SearchFilters as SearchFiltersType } from "@/hooks/useMarketplaceSearch";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { SEOHead } from "@/components/SEOHead";

export default function MarketplaceSearch() {
  const [searchParams] = useSearchParams();
  const { city: citySlug } = useParams();
  const { updateSelectedCity, selectedCity } = useMarketplace();
  const [activeTab, setActiveTab] = useState<'all' | 'products' | 'stores'>('all');
  
  // Get initial query from URL
  const urlQuery = searchParams.get('q') || "";
  
  const {
    query,
    setQuery,
    filters,
    setFilters,
    results,
    products,
    stores,
    isLoading,
    saveSearch,
  } = useMarketplaceSearch({ initialQuery: urlQuery });

  // Update city context from URL
  useEffect(() => {
    if (citySlug && !selectedCity) {
      // Convert slug to city name (simplified)
      const cityName = citySlug
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
      updateSelectedCity(cityName, citySlug);
    }
  }, [citySlug, selectedCity, updateSelectedCity]);

  const handleFiltersChange = (newFilters: SearchFiltersType) => {
    setFilters(newFilters);
  };

  const removeFilter = (filterKey: keyof SearchFiltersType) => {
    const newFilters = { ...filters };
    delete newFilters[filterKey];
    setFilters(newFilters);
  };

  const displayResults = activeTab === 'products' 
    ? products 
    : activeTab === 'stores' 
      ? stores 
      : results;

  const pageTitle = query 
    ? `Busca: ${query} | Vitrine Digital` 
    : 'Buscar | Vitrine Digital';

  // Get filter labels for chips
  const getFilterLabel = (key: keyof SearchFiltersType, value: unknown): string => {
    switch (key) {
      case 'minPrice':
        return `A partir de R$ ${value}`;
      case 'maxPrice':
        return `Até R$ ${value}`;
      case 'minRating':
        return `${value}+ estrelas`;
      case 'inStock':
        return 'Em estoque';
      case 'onSale':
        return 'Em promoção';
      case 'segment':
        return String(value);
      case 'category':
        return 'Categoria';
      default:
        return String(value);
    }
  };

  const activeFilterEntries = Object.entries(filters).filter(([_, value]) => value !== undefined && value !== false);

  return (
    <>
      <SEOHead 
        title={pageTitle}
        description={`Encontre lojas e produtos${selectedCity ? ` em ${selectedCity}` : ''} no Vitrine Digital`}
      />
      
      <div className="min-h-screen bg-background">
        <MarketplaceHeader />

        <main className="container mx-auto px-4 py-6 pb-24 lg:pb-6">
          {/* Back button and search on mobile */}
          <div className="lg:hidden mb-4 space-y-4">
            <Link to={citySlug ? `/${citySlug}` : "/"}>
              <Button variant="ghost" size="sm" className="gap-2 -ml-2">
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Button>
            </Link>
            
            <SearchAutocomplete 
              placeholder="Buscar por vitrines, produtos, serviços..."
              autoFocus={!query}
            />
          </div>

          {/* Desktop search bar */}
          <div className="hidden lg:block mb-6">
            <div className="max-w-2xl mx-auto">
              <SearchAutocomplete 
                placeholder="Buscar por vitrines, produtos, serviços..."
                autoFocus={!query}
              />
            </div>
          </div>

          {/* Page Banner - Desktop only */}
          <PageBanner 
            placement="search" 
            citySlug={citySlug}
            className="mb-6 hidden lg:block"
          />

          {/* Results section */}
          {query && query.length >= 2 ? (
            <div className="flex gap-6">
              {/* Filters sidebar */}
              <SearchFilters 
                filters={filters}
                onFiltersChange={handleFiltersChange}
                resultCount={results.length}
              />

              {/* Results */}
              <div className="flex-1 min-w-0">
                {/* Active filter chips */}
                {activeFilterEntries.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {activeFilterEntries.map(([key, value]) => (
                      <Badge 
                        key={key} 
                        variant="secondary" 
                        className="gap-1 pr-1 cursor-pointer hover:bg-secondary/80"
                        onClick={() => removeFilter(key as keyof SearchFiltersType)}
                      >
                        {getFilterLabel(key as keyof SearchFiltersType, value)}
                        <X className="h-3 w-3 ml-1" />
                      </Badge>
                    ))}
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-6 text-xs text-muted-foreground"
                      onClick={() => setFilters({})}
                    >
                      Limpar todos
                    </Button>
                  </div>
                )}

                {/* Tabs */}
                <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
                    <TabsList>
                      <TabsTrigger value="all" className="gap-2">
                        Todos
                        <span className="text-xs bg-muted px-1.5 py-0.5 rounded">
                          {results.length}
                        </span>
                      </TabsTrigger>
                      <TabsTrigger value="products" className="gap-2">
                        <Package className="h-4 w-4" />
                        Produtos
                        <span className="text-xs bg-muted px-1.5 py-0.5 rounded">
                          {products.length}
                        </span>
                      </TabsTrigger>
                      <TabsTrigger value="stores" className="gap-2">
                        <Store className="h-4 w-4" />
                        Lojas
                        <span className="text-xs bg-muted px-1.5 py-0.5 rounded">
                          {stores.length}
                        </span>
                      </TabsTrigger>
                    </TabsList>

                    {/* Mobile filters */}
                    <div className="lg:hidden">
                      <SearchFilters 
                        filters={filters}
                        onFiltersChange={handleFiltersChange}
                        resultCount={results.length}
                      />
                    </div>
                  </div>

                  <TabsContent value="all" className="mt-0">
                    <ResultsGrid results={displayResults} isLoading={isLoading} query={query} />
                  </TabsContent>
                  <TabsContent value="products" className="mt-0">
                    <ResultsGrid results={displayResults} isLoading={isLoading} query={query} />
                  </TabsContent>
                  <TabsContent value="stores" className="mt-0">
                    <ResultsGrid results={displayResults} isLoading={isLoading} query={query} />
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          ) : (
            /* Empty state - no query */
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Search className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <h2 className="text-xl font-semibold mb-2">
                O que você está procurando?
              </h2>
              <p className="text-muted-foreground max-w-md">
                Digite o nome de um produto, loja ou categoria para encontrar o que precisa
              </p>
              
              {/* Quick suggestions */}
              <div className="flex flex-wrap justify-center gap-2 mt-6">
                {["Restaurantes", "Moda", "Eletrônicos", "Beleza", "Mercado"].map((term) => (
                  <Button
                    key={term}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setQuery(term);
                      saveSearch(term);
                    }}
                    className="rounded-full"
                  >
                    {term}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </main>

        {/* Marketplace Footer */}
        <div className="hidden md:block">
          <MarketplaceFooter />
        </div>

        <BottomNavigation />
      </div>
    </>
  );
}

// Results grid component
interface ResultsGridProps {
  results: ReturnType<typeof useMarketplaceSearch>['results'];
  isLoading: boolean;
  query: string;
}

function ResultsGrid({ results, isLoading, query }: ResultsGridProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex gap-4 p-4 border border-border rounded-xl">
            <Skeleton className="w-24 h-24 sm:w-32 sm:h-32 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Search className="h-12 w-12 text-muted-foreground/30 mb-4" />
        <h3 className="text-lg font-semibold mb-1">
          Nenhum resultado encontrado
        </h3>
        <p className="text-muted-foreground">
          Não encontramos resultados para "{query}"
        </p>
        <p className="text-sm text-muted-foreground mt-2">
          Tente buscar por outros termos ou remover alguns filtros
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {results.map((result) => (
        <SearchResultCard key={`${result.result_type}-${result.id}`} result={result} />
      ))}
    </div>
  );
}
