import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useParams, Navigate, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { MarketplaceStoreCard } from "@/components/marketplace/MarketplaceStoreCard";
import { SubcategoryCarousel } from "@/components/marketplace/SubcategoryCarousel";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";
import { GlobalPopup } from "@/components/marketing/GlobalPopup";
import { PageBanner } from "@/components/marketplace/PageBanner";
import { MarketplaceFooter } from "@/components/marketplace/MarketplaceFooter";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { 
  Store as StoreIcon, 
  ChevronLeft,
  LayoutGrid,
  Store,
  Utensils,
  ShoppingCart,
  Shirt,
  Sparkles,
  Wrench,
  Pill,
  Dumbbell,
  PawPrint,
  Gift,
  BookOpen,
  Car,
  Home,
  Coffee,
  Pizza,
  Cake,
  Wine,
  ShoppingBasket,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Icon map for dynamic icon rendering
const iconMap: Record<string, LucideIcon> = {
  LayoutGrid, Store, Utensils, ShoppingCart, Shirt, Sparkles, Wrench, Pill,
  Dumbbell, PawPrint, Gift, BookOpen, Car, Home, Coffee, Pizza, Cake, Wine,
  ShoppingBasket, ShoppingBag,
};

interface StoreData {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  business_segment: string | null;
  city: string;
  neighborhood: string | null;
  created_at: string | null;
  business_hours?: any;
  whatsapp?: string | null;
}

interface City {
  id: string;
  name: string;
  slug: string;
  state: string | null;
}

interface Category {
  id: string;
  name: string;
  label: string;
  slug: string;
  icon: string;
  color: string;
  description: string | null;
  display_type: string;
  image_url: string | null;
  parent_category_id: string | null;
  level: number;
  stores_count: number;
}

export default function MarketplaceCategory() {
  const { city: citySlug, categorySlug, subcategorySlug } = useParams<{ city: string; categorySlug: string; subcategorySlug?: string }>();
  const navigate = useNavigate();
  const { updateSelectedCity } = useMarketplace();
  const [city, setCity] = useState<City | null>(null);
  const [stores, setStores] = useState<StoreData[]>([]);
  const [cityLoading, setCityLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Fetch category and subcategories
  const { data: allCategories = [], isLoading: categoriesLoading, isFetched: categoriesFetched } = useQuery({
    queryKey: ["marketplace-categories-page"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_categories")
        .select("*")
        .eq("is_active", true)
        .order("order_position");
      if (error) throw error;
      return data as Category[];
    },
    staleTime: 1000 * 60 * 5,
  });

  // Find current category by slug
  const currentCategory = useMemo(() => 
    allCategories.find(c => c.slug === categorySlug),
    [allCategories, categorySlug]
  );

  // Get subcategories for current category
  const subcategories = useMemo(() => 
    allCategories.filter(c => c.parent_category_id === currentCategory?.id),
    [allCategories, currentCategory]
  );

  // Find selected subcategory from URL slug
  const selectedSubcategory = useMemo(() => 
    subcategorySlug ? subcategories.find(s => s.slug === subcategorySlug) : null,
    [subcategorySlug, subcategories]
  );

  useEffect(() => {
    if (citySlug && categorySlug) {
      loadCityAndStores();
    }
  }, [citySlug, categorySlug]);

  async function loadCityAndStores() {
    setCityLoading(true);
    
    // Load city
    const { data: cityData, error: cityError } = await supabase
      .from("marketplace_cities")
      .select("id, name, slug, state")
      .eq("slug", citySlug)
      .eq("is_active", true)
      .maybeSingle();

    if (cityError || !cityData) {
      setNotFound(true);
      setCityLoading(false);
      return;
    }

    setCity(cityData);
    updateSelectedCity(cityData.name, cityData.slug);

    // Load stores for this city using marketplace_listings_public view
    // This ensures only stores with published marketplace profiles are shown
    const { data: storesData } = await supabase
      .from("marketplace_listings_public")
      .select("id, slug, name, description, logo_url, business_segment, city, neighborhood, created_at, whatsapp")
      .eq("city", cityData.name)
      .order("created_at", { ascending: false });

    setStores(storesData || []);
    setCityLoading(false);
  }

  // Filter stores by category and subcategory
  // Filter stores by category and subcategory
  const filteredStores = useMemo(() => {
    if (!currentCategory) return [];

    // If subcategory is selected, filter by subcategory only
    if (selectedSubcategory) {
      return stores.filter(s => s.business_segment === selectedSubcategory.name);
    }

    // Include stores with main category or any of its subcategories
    const subcategoryNames = subcategories.map(s => s.name);
    const validSegments = [currentCategory.name, ...subcategoryNames];
    return stores.filter(s => validSegments.includes(s.business_segment || ""));
  }, [stores, currentCategory, selectedSubcategory, subcategories]);

  // Render category icon
  const renderCategoryIcon = (category: Category) => {
    if (category.display_type === "image" && category.image_url) {
      return (
        <img
          src={category.image_url}
          alt={category.label}
          className="w-12 h-12 rounded-full object-cover"
        />
      );
    }
    
    const Icon = iconMap[category.icon] || Store;
    return (
      <div
        className="w-12 h-12 rounded-full flex items-center justify-center"
        style={{ backgroundColor: category.color }}
      >
        <Icon className="h-6 w-6 text-white" />
      </div>
    );
  };

  // Validação de parâmetros - redireciona se faltar parâmetros obrigatórios
  if (!citySlug || !categorySlug) {
    return <Navigate to="/" replace />;
  }

  // Mostrar skeleton APENAS enquanto está carregando (sem verificar allCategories.length)
  if (cityLoading || categoriesLoading) {
    return (
      <>
        <MarketplaceHeader />
        <div className="container py-6 pb-24 md:pb-6 pt-12">
          <Skeleton className="h-6 w-48 mb-4" />
          <Skeleton className="h-16 w-full mb-6" />
          <Skeleton className="h-10 w-full max-w-md mb-6" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="aspect-[16/10] w-full rounded-xl" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </div>
        <BottomNavigation />
      </>
    );
  }

  // Cidade não encontrada - mostrar UI ao invés de redirect
  if (notFound) {
    return (
      <>
        <MarketplaceHeader />
        <div className="container py-16 text-center pt-12">
          <StoreIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Cidade não encontrada</h1>
          <p className="text-muted-foreground mb-6">
            A cidade "{citySlug}" não existe ou não está ativa.
          </p>
          <Button onClick={() => navigate("/")}>
            Voltar para o início
          </Button>
        </div>
        <BottomNavigation />
      </>
    );
  }
  
  // Categoria não encontrada - mostrar UI ao invés de redirect
  if (!currentCategory) {
    return (
      <>
        <MarketplaceHeader />
        <div className="container py-16 text-center pt-12">
          <StoreIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Categoria não encontrada</h1>
          <p className="text-muted-foreground mb-6">
            A categoria "{categorySlug}" não existe.
          </p>
          <Button onClick={() => navigate(`/${citySlug}`)}>
            Voltar para {city?.name || "a cidade"}
          </Button>
        </div>
        <BottomNavigation />
      </>
    );
  }

  return (
    <>
      <SEOHead
        title={`${currentCategory?.label} em ${city?.name} - Vitrine Digital`}
        description={`Encontre ${filteredStores.length} lojas de ${currentCategory?.label} em ${city?.name}. ${currentCategory?.description || ""}`}
      />
      
      <MarketplaceHeader />
      
      <main className="container py-4 pb-24 md:pb-6 space-y-4">
        {/* Back button and Breadcrumb */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={() => navigate(`/${citySlug}`)}
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link 
                    to={`/${citySlug}`}
                    className="text-sm hover:text-primary transition-colors"
                  >
                    {city?.name}
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {selectedSubcategory ? (
                  <BreadcrumbLink asChild>
                    <Link 
                      to={`/${citySlug}/categoria/${categorySlug}`}
                      className="text-sm hover:text-primary transition-colors"
                    >
                      {currentCategory?.label}
                    </Link>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage className="text-sm font-medium">
                    {currentCategory?.label}
                  </BreadcrumbPage>
                )}
              </BreadcrumbItem>
              {selectedSubcategory && (
                <>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage className="text-sm font-medium">
                      {selectedSubcategory.label}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </>
              )}
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Category Header */}
        <section className="bg-card rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-4">
            {currentCategory && renderCategoryIcon(currentCategory)}
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold truncate">{currentCategory?.label}</h1>
              {currentCategory?.description && (
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {currentCategory.description}
                </p>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                em {city?.name}
              </p>
            </div>
          </div>
        </section>

        {/* Page Banner */}
        <PageBanner 
          placement="category" 
          citySlug={citySlug} 
          cityState={city?.state || undefined}
        />

        {/* Subcategory Carousel - Only shows if there are subcategories */}
        {subcategories.length > 0 && currentCategory && citySlug && (
          <SubcategoryCarousel
            parentCategory={currentCategory}
            subcategories={subcategories}
            selectedSubcategorySlug={subcategorySlug || null}
            citySlug={citySlug}
            categorySlug={categorySlug || ""}
          />
        )}

        {/* Stores Grid */}
        <section>
          {filteredStores.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
              {filteredStores.map((store) => (
                <MarketplaceStoreCard
                  key={store.id}
                  storeId={store.id}
                  slug={store.slug}
                  name={store.name}
                  description={store.description || undefined}
                  logo_url={store.logo_url || undefined}
                  business_segment={store.business_segment || undefined}
                  city={store.city}
                  citySlug={citySlug || ""}
                  businessHours={store.business_hours}
                  whatsapp={store.whatsapp || undefined}
                  neighborhood={store.neighborhood || undefined}
                />
              ))}
            </div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
              className="text-center py-16 bg-muted/30 rounded-xl"
            >
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 15 }}
                className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-6 mx-auto"
              >
                <StoreIcon className="h-10 w-10 text-primary/50" />
              </motion.div>
              <motion.h3 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-xl font-semibold text-foreground mb-2"
              >
                Nenhuma vitrine encontrada
              </motion.h3>
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-muted-foreground max-w-md mx-auto mb-6"
              >
                {selectedSubcategory 
                  ? `Ainda não temos vitrines cadastradas em "${selectedSubcategory.label}".`
                  : `Ainda não temos vitrines cadastradas em "${currentCategory?.label}" em ${city?.name}.`
                }
              </motion.p>
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="flex flex-wrap gap-3 justify-center"
              >
                {selectedSubcategory && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/${citySlug}/categoria/${categorySlug}`)}
                  >
                    Ver todas em {currentCategory?.label}
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/${citySlug}`)}
                >
                  Voltar para a cidade
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => navigate("/para-empresas")}
                >
                  Cadastrar minha vitrine
                </Button>
              </motion.div>
            </motion.div>
          )}
        </section>
      </main>

      {/* Marketplace Footer */}
      <div className="hidden md:block">
        <MarketplaceFooter />
      </div>

      <BottomNavigation />
      <GlobalPopup position="marketplace" />
    </>
  );
}
