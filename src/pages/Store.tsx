import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { useQuery, useInfiniteQuery, keepPreviousData } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { EmptyState } from "@/components/ui/empty-state";
import { Package, StoreIcon, Loader2 } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { BannerCarousel } from "@/components/store/BannerCarousel";
import { PageTransition } from "@/components/shared/PageTransition";
import { Button } from "@/components/ui/button";

import TrustSeals from "@/components/store/TrustSeals";
import FeaturedProducts from "@/components/store/FeaturedProducts";
import ProductGrid from "@/components/store/ProductGrid";
import { ProductDetailsDialog } from "@/components/store/ProductDetailsDialog";
import { Card, CardContent } from "@/components/ui/card";
import { RecentlyViewed } from "@/components/store/RecentlyViewed";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { 
  BannerSkeleton, 
  TrustSealsSkeleton, 
  FeaturedProductsSkeleton, 
  ProductGridSkeleton 
} from "@/components/store/skeletons";

// Products per page for pagination
const PRODUCTS_PER_PAGE = 20;

interface StoreProps {
  hideStoreHeader?: boolean;
}

const Store = ({ hideStoreHeader = false }: StoreProps) => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useUnifiedAuth();
  
  // UI States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  
  // State to prevent premature "not found" display during transitions/recovery
  const [canShowNotFound, setCanShowNotFound] = useState(false);
  const [lastCheckedSlug, setLastCheckedSlug] = useState<string | undefined>(undefined);
  
  // Filter States - initialize from URL
  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    () => searchParams.get("category")
  );
  const [genderFilters, setGenderFilters] = useState<string[]>([]);

  // Sync category with URL when it changes externally (e.g., from ProductDetails breadcrumb)
  useEffect(() => {
    const categoryFromUrl = searchParams.get("category");
    if (categoryFromUrl !== selectedCategory) {
      setSelectedCategory(categoryFromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Handler to update category and sync with URL
  const handleCategoryChange = (categoryId: string | null) => {
    setSelectedCategory(categoryId);
    
    if (categoryId) {
      setSearchParams({ category: categoryId }, { replace: true });
    } else {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete("category");
      setSearchParams(newParams, { replace: true });
    }
  };
  // Reset canShowNotFound when slug changes
  useEffect(() => {
    setCanShowNotFound(false);
    setLastCheckedSlug(undefined);
    
    // Add delay before allowing "not found" to show
    // This prevents premature display during error recovery or transitions
    const timer = setTimeout(() => {
      setLastCheckedSlug(slug);
      setCanShowNotFound(true);
    }, 800); // 800ms delay for safety margin
    
    return () => clearTimeout(timer);
  }, [slug]);

  const { 
    data: storeResult, 
    isLoading: isLoadingStore, 
    isFetching: isFetchingStore,
    isError: isStoreError,
    error: storeError,
    isSuccess: isStoreSuccess,
    status: storeQueryStatus,
    dataUpdatedAt,
    refetch: refetchStore
  } = useQuery({
    queryKey: ["store", "by-slug", slug],
    staleTime: 10 * 60 * 1000, // 10 minutes - store data changes infrequently
    gcTime: 15 * 60 * 1000,
    retry: 3, // More retries for better reliability
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    refetchOnMount: false, // Use cached data if available
    placeholderData: keepPreviousData, // Keep previous data during navigation for smooth transitions
    queryFn: async () => {
      // First, try to find store using the PUBLIC view (works for anonymous users)
      const { data, error } = await supabase
        .from("stores_public")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      
      if (error) throw error;
      if (data) return { store: data, redirect: null };
      
      // If not found, search in slug history for old slugs (also public)
      const { data: historyData, error: historyError } = await supabase
        .from("store_slug_history")
        .select("store_id")
        .eq("old_slug", slug)
        .maybeSingle();
      
      if (historyError) throw historyError;
      
      if (historyData?.store_id) {
        // Found old slug, get the current store slug from public view
        const { data: currentStore, error: storeError } = await supabase
          .from("stores_public")
          .select("slug")
          .eq("id", historyData.store_id)
          .maybeSingle();
        
        if (storeError) throw storeError;
        if (currentStore?.slug) {
          return { store: null, redirect: currentStore.slug };
        }
      }
      
      return { store: null, redirect: null };
    },
  });

  // Redirect to new slug if accessing via old slug
  useEffect(() => {
    if (storeResult?.redirect) {
      navigate(`/store/${storeResult.redirect}`, { replace: true });
    }
  }, [storeResult?.redirect, navigate]);

  const store = storeResult?.store;

  // Security: Strict validation patterns for tracking IDs (prevent XSS injection)
  // GTM IDs must be exactly GTM-[A-Z0-9]+ format
  const isValidGtmId = (id: string): boolean => {
    if (!id || typeof id !== 'string') return false;
    return /^GTM-[A-Z0-9]{6,10}$/.test(id);
  };
  
  // Facebook Pixel IDs must be numeric only (typically 15-16 digits)
  const isValidPixelId = (id: string): boolean => {
    if (!id || typeof id !== 'string') return false;
    return /^\d{10,20}$/.test(id);
  };

  // Security: Sanitize tracking IDs - only allow alphanumeric and hyphens
  const sanitizeTrackingId = (id: string, allowedPattern: RegExp): string => {
    if (!id || typeof id !== 'string') return '';
    // Remove any characters that don't match the allowed pattern
    const sanitized = id.replace(/[^A-Z0-9-]/gi, '').toUpperCase();
    return allowedPattern.test(sanitized) ? sanitized : '';
  };

  // Load GTM and Facebook Pixel with enhanced security and cleanup
  useEffect(() => {
    if (!store) return;

    let gtmScript: HTMLScriptElement | null = null;
    let fbScript: HTMLScriptElement | null = null;

    // Google Tag Manager - validate, sanitize, and load
    if (store.google_tag_manager_id) {
      const gtmId = sanitizeTrackingId(store.google_tag_manager_id, /^GTM-[A-Z0-9]{6,10}$/);
      if (gtmId && isValidGtmId(gtmId)) {
        // Create script using DOM methods instead of innerHTML for security
        gtmScript = document.createElement('script');
        gtmScript.async = true;
        gtmScript.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
        gtmScript.id = `gtm-script-${store.id}`;
        
        // Initialize dataLayer safely
        (window as any).dataLayer = (window as any).dataLayer || [];
        (window as any).dataLayer.push({
          'gtm.start': new Date().getTime(),
          event: 'gtm.js'
        });
        
        document.head.appendChild(gtmScript);
      }
    }

    // Facebook Pixel - validate, sanitize, and load
    if (store.facebook_pixel_id) {
      const pixelId = store.facebook_pixel_id.replace(/\D/g, ''); // Keep only digits
      if (pixelId && isValidPixelId(pixelId)) {
        // Create Facebook Pixel script using DOM methods
        fbScript = document.createElement('script');
        fbScript.async = true;
        fbScript.src = 'https://connect.facebook.net/en_US/fbevents.js';
        fbScript.id = `fb-pixel-script-${store.id}`;
        
        fbScript.onload = () => {
          // Initialize fbq safely after script loads
          if ((window as any).fbq) {
            (window as any).fbq('init', pixelId);
            (window as any).fbq('track', 'PageView');
          }
        };
        
        // Initialize fbq function safely
        if (!(window as any).fbq) {
          const fbq = function(...args: any[]) {
            (fbq as any).callMethod ? (fbq as any).callMethod.apply(fbq, args) : (fbq as any).queue.push(args);
          };
          (fbq as any).push = fbq;
          (fbq as any).loaded = true;
          (fbq as any).version = '2.0';
          (fbq as any).queue = [];
          (window as any).fbq = fbq;
          (window as any)._fbq = fbq;
        }
        
        document.head.appendChild(fbScript);
      }
    }

    // Cleanup function to remove scripts on unmount or store change
    return () => {
      if (gtmScript && gtmScript.parentNode) {
        gtmScript.parentNode.removeChild(gtmScript);
      }
      if (fbScript && fbScript.parentNode) {
        fbScript.parentNode.removeChild(fbScript);
      }
    };
  }, [store?.id]);

  // Fetch products with optimized query (select only needed fields)
  const { data: products, isLoading: isLoadingProducts } = useQuery({
    queryKey: ["store-products", store?.id],
    enabled: !!store?.id && !store?.is_blocked,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(`
          id, name, current_price, original_price, 
          discount_active, is_featured, stock_quantity,
          has_free_shipping, rating_average, rating_count,
          payment_conditions, colors, gender, category_id, description,
          product_images(image_url, order_position),
          product_category_relations(category_id)
        `)
        .eq("store_id", store!.id)
        .eq("is_active", true)
        .not("current_price", "is", null)
        .gte("current_price", 0)
        .order("created_at", { ascending: false });
      if (error) throw error;
      
      // Validação adicional no client
      const validProducts = (data || []).filter(p => {
        const isValid = typeof p.current_price === 'number' && !isNaN(p.current_price);
        if (!isValid && import.meta.env.DEV) {
          console.warn('Produto inválido filtrado:', p.id, p.name);
        }
        return isValid;
      });
      
      return validProducts;
    },
  });

  // Fetch categories with hierarchy
  const { data: categories } = useQuery({
    queryKey: ["store-categories", store?.id],
    enabled: !!store?.id && !store?.is_blocked,
    staleTime: 10 * 60 * 1000, // 10 minutes - categories rarely change
    gcTime: 15 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("id, name, order_position, parent_category_id, level")
        .eq("store_id", store!.id)
        .order("level")
        .order("order_position", { ascending: true });
      
      if (error) throw error;
      
      // Build hierarchy tree
      const categoryMap = new Map();
      const rootCategories: any[] = [];
      
      data?.forEach(cat => {
        categoryMap.set(cat.id, { ...cat, subcategories: [] });
      });
      
      data?.forEach(cat => {
        if (cat.parent_category_id) {
          const parent = categoryMap.get(cat.parent_category_id);
          if (parent) {
            parent.subcategories.push(categoryMap.get(cat.id));
          }
        } else {
          rootCategories.push(categoryMap.get(cat.id));
        }
      });
      
      return { flat: data || [], tree: rootCategories, map: categoryMap };
    },
  });

  // Helper function to check if a category is a subcategory of another
  const isSubcategoryOf = (categoryId: string, parentId: string, map: Map<string, any>): boolean => {
    let current = map.get(categoryId);
    while (current?.parent_category_id) {
      if (current.parent_category_id === parentId) return true;
      current = map.get(current.parent_category_id);
    }
    return false;
  };

  // Filter products
  const filteredProducts = useMemo(() => {
    let filtered = products || [];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter((p) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Category filter (includes subcategories) - supports both legacy category_id and new product_category_relations
    if (selectedCategory && categories?.map) {
      filtered = filtered.filter((p) => {
        // Check legacy category_id first
        if (p.category_id) {
          if (p.category_id === selectedCategory || 
              isSubcategoryOf(p.category_id, selectedCategory, categories.map)) {
            return true;
          }
        }
        // Check new product_category_relations
        const relations = p.product_category_relations || [];
        return relations.some((rel: any) => 
          rel.category_id === selectedCategory ||
          isSubcategoryOf(rel.category_id, selectedCategory, categories.map)
        );
      });
    }

    // Gender filter
    if (genderFilters.length > 0 && store?.enable_gender_filter) {
      filtered = filtered.filter((p) => genderFilters.includes(p.gender));
    }

    return filtered;
  }, [products, searchQuery, selectedCategory, genderFilters, store?.enable_gender_filter, categories]);

  // Separate featured and regular products
  const featuredProducts = filteredProducts.filter((p) => p.is_featured);
  const allRegularProducts = filteredProducts.filter((p) => !p.is_featured);
  
  // Pagination state for regular products
  const [displayedCount, setDisplayedCount] = useState(PRODUCTS_PER_PAGE);
  
  // Reset pagination when filters change
  useEffect(() => {
    setDisplayedCount(PRODUCTS_PER_PAGE);
  }, [searchQuery, selectedCategory, genderFilters]);
  
  // Paginated regular products
  const regularProducts = allRegularProducts.slice(0, displayedCount);
  const hasMoreProducts = displayedCount < allRegularProducts.length;
  
  const loadMoreProducts = useCallback(() => {
    setDisplayedCount(prev => prev + PRODUCTS_PER_PAGE);
  }, []);

  // Infinite scroll with IntersectionObserver
  const loadMoreRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (!hasMoreProducts) return;
    
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMoreProducts();
        }
      },
      { 
        rootMargin: '200px', // Load 200px before reaching the end
        threshold: 0.1 
      }
    );
    
    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }
    
    return () => observer.disconnect();
  }, [hasMoreProducts, loadMoreProducts]);

  const handleToggleGender = (gender: string) => {
    setGenderFilters((prev) =>
      prev.includes(gender)
        ? prev.filter((g) => g !== gender)
        : [...prev, gender]
    );
  };

  const hasFilters = searchQuery || selectedCategory || genderFilters.length > 0;

  // Show loading during initial load or refetch without cached data
  // CRITICAL: Only show loading if we're truly loading (no data yet)
  if (isLoadingStore && !storeResult) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-accent/10">
        <div className="h-16 bg-card shadow-sm animate-pulse" />
        <div className="container max-w-7xl mx-auto px-4 py-8">
          <BannerSkeleton />
          <div className="mt-8">
            <TrustSealsSkeleton />
            <FeaturedProductsSkeleton />
            <ProductGridSkeleton count={8} />
          </div>
        </div>
      </div>
    );
  }

  // Handle network/fetch errors with retry option
  if (isStoreError && !store) {
    const isNetworkError = 
      storeError?.message?.includes('network') || 
      storeError?.message?.includes('fetch') ||
      storeError?.message?.includes('Failed to fetch') ||
      storeError?.name === 'TypeError';
    
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50/50 p-4">
        <SEOHead
          title={isNetworkError ? "Erro de conexão" : "Loja não encontrada"}
          description={isNetworkError ? "Verifique sua conexão com a internet." : "A loja que você está procurando não existe."}
        />
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <StoreIcon className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-bold mb-2">
              {isNetworkError ? "Erro de conexão" : "Loja não encontrada"}
            </h2>
            <p className="text-muted-foreground mb-4">
              {isNetworkError 
                ? "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente."
                : "A loja que você está procurando não existe ou foi removida."
              }
            </p>
            {isNetworkError && (
              <button
                onClick={() => refetchStore()}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
              >
                Tentar novamente
              </button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show "Store not found" message only when query TRULY completed successfully with no store
  // CRITICAL: Multiple safety checks to prevent premature "not found" display:
  // 1. canShowNotFound must be true (delay passed after slug change)
  // 2. lastCheckedSlug must match current slug (we actually tried to load THIS slug)
  // 3. Query must have completed successfully with actual data update
  // 4. No store found and no redirect pending
  // 5. Not currently fetching or loading
  const shouldShowNotFound = 
    canShowNotFound &&
    lastCheckedSlug === slug &&
    storeQueryStatus === 'success' && 
    dataUpdatedAt > 0 && 
    !store && 
    !storeResult?.redirect && 
    !isFetchingStore &&
    !isLoadingStore;
    
  if (shouldShowNotFound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50/50 p-4">
        <SEOHead
          title="Loja não encontrada"
          description="A loja que você está procurando não existe."
        />
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <StoreIcon className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-bold mb-2">Loja não encontrada</h2>
            <p className="text-muted-foreground">
              A loja que você está procurando não existe ou foi removida.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  // Still loading or transitioning - show skeleton instead of premature "not found"
  if (!store && (isFetchingStore || !isStoreSuccess)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-accent/10">
        <div className="h-16 bg-card shadow-sm animate-pulse" />
        <div className="container max-w-7xl mx-auto px-4 py-8">
          <BannerSkeleton />
          <div className="mt-8">
            <TrustSealsSkeleton />
            <FeaturedProductsSkeleton />
            <ProductGridSkeleton count={8} />
          </div>
        </div>
      </div>
    );
  }

  // Show blocked store message
  if (store?.is_blocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50/50 p-4">
        <SEOHead
          title="Loja Indisponível"
          description="Esta loja está temporariamente indisponível."
        />
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <StoreIcon className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-bold mb-2">Loja Temporariamente Indisponível</h2>
            <p className="text-muted-foreground">
              Esta loja está temporariamente fora do ar. Por favor, tente novamente mais tarde.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <StoreLayout
      store={store}
      categories={categories?.tree || []}
      selectedCategory={selectedCategory}
      onSelectCategory={handleCategoryChange}
      genderFilters={genderFilters}
      onToggleGender={handleToggleGender}
      hideHeader={hideStoreHeader}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      products={products || []}
      onProductClick={setSelectedProduct}
    >
      <SEOHead
        title={store?.name || "Loja"}
        description={`Confira os produtos de ${store?.name || "nossa loja"}. Compre online com entrega rápida e segura.`}
        image={store?.logo_url}
        type="website"
      />

      <PageTransition variant="slideUp" speed="normal">
        {/* Banner em largura total */}
        {store?.id && (
          <motion.div 
            className="w-full px-3 sm:px-4 lg:px-8 pt-4 sm:pt-6 lg:pt-8"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.25 }}
          >
            <BannerCarousel storeId={store.id} />
          </motion.div>
        )}

        <main className="container-mobile max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.2 }}
          >
            <TrustSeals store={store} />
          </motion.div>

          {isLoadingProducts ? (
            <>
              <FeaturedProductsSkeleton />
              <ProductGridSkeleton count={8} />
            </>
          ) : filteredProducts.length > 0 ? (
            <>
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.25 }}
              >
                <FeaturedProducts
                  products={featuredProducts}
                  store={store}
                  onProductClick={setSelectedProduct}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.25 }}
              >
                <ProductGrid
                  products={regularProducts}
                  store={store}
                  showTitle={featuredProducts.length > 0}
                  onProductClick={setSelectedProduct}
                />
                
                {/* Infinite Scroll Trigger */}
                {hasMoreProducts && (
                  <div 
                    ref={loadMoreRef}
                    className="flex justify-center items-center py-8 mt-4"
                  >
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-sm text-muted-foreground">
                      Carregando mais produtos...
                    </span>
                  </div>
                )}
                
                {/* End of list indicator */}
                {!hasMoreProducts && allRegularProducts.length > PRODUCTS_PER_PAGE && (
                  <p className="text-center text-sm text-muted-foreground py-6 mt-4">
                    Você viu todos os {allRegularProducts.length} produtos
                  </p>
                )}
              </motion.div>
            </>
          ) : (
            <EmptyState
              icon={Package}
              title="Nenhum produto encontrado"
              description={
                hasFilters
                  ? "Tente ajustar sua busca ou filtros para encontrar produtos."
                  : "Esta loja ainda não possui produtos cadastrados."
              }
            />
          )}

          {/* Recomendações - Visto Recentemente */}
          {isAuthenticated && store?.id && store?.show_recently_viewed !== false && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.25 }}
            >
              <RecentlyViewed
                storeId={store.id}
                storeSlug={slug}
                limit={8}
              />
            </motion.div>
          )}
        </main>
      </PageTransition>

      <ProductDetailsDialog
        product={selectedProduct}
        open={!!selectedProduct}
        onOpenChange={(open) => !open && setSelectedProduct(null)}
      />
    </StoreLayout>
  );
};

export default Store;