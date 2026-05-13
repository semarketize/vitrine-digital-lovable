import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SEOHead } from "@/components/SEOHead";
import { Skeleton } from "@/components/ui/skeleton";
import { Minus, Plus, Share2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { StoreLayout } from "@/components/store/StoreLayout";
import TrustSeals from "@/components/store/TrustSeals";
import { StockInfo } from "@/components/store/StockInfo";
import { useProductVariants } from "@/hooks/use-product-variants";
import { useCart } from "@/contexts/CartContext";
import { RelatedProducts } from "@/components/store/RelatedProducts";
import { ProductReviews } from "@/components/store/ProductReviews";
import { useStoreRouteContext } from "@/hooks/useStoreRouteContext";
import { useViewHistory } from "@/hooks/useViewHistory";
import { RecentlyViewed } from "@/components/store/RecentlyViewed";
import { RecommendedProducts } from "@/components/store/RecommendedProducts";
import { ProductCardErrorBoundary } from "@/components/store/ProductCardErrorBoundary";
import { PageTransition } from "@/components/shared/PageTransition";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SkuSettings } from "@/lib/skuGenerator";

interface ProductDetailsProps {
  hideStoreHeader?: boolean;
}

const ProductDetails = ({ hideStoreHeader = false }: ProductDetailsProps) => {
  const { slug, productId } = useParams();
  const navigate = useNavigate();
  const { addToCart, setCurrentStore, cartCount } = useCart();
  const { buildStoreUrl } = useStoreRouteContext();
  const { addToHistory } = useViewHistory();

  // Função para navegar quando selecionar categoria no menu lateral
  const handleCategorySelect = (categoryId: string | null) => {
    if (categoryId) {
      navigate(`/store/${slug}?category=${categoryId}`);
    } else {
      navigate(`/store/${slug}`);
    }
  };
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const { 
    data: storeResult, 
    isLoading: isLoadingStore, 
    isFetching: isFetchingStore,
    isSuccess: isStoreSuccess 
  } = useQuery({
    queryKey: ["store", "by-slug", slug],
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 15 * 60 * 1000,
    retry: 3, // More retries for reliability
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    refetchOnMount: false, // Use cached data if available
    placeholderData: keepPreviousData, // Keep previous data during navigation
    queryFn: async () => {
      // Use stores_public view for anonymous access
      const { data, error } = await supabase
        .from("stores_public")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      // CRITICAL: Return same format as Store.tsx for cache compatibility
      return { store: data, redirect: null };
    },
  });

  // Extract store from result (compatible with Store.tsx format)
  const store = storeResult?.store;

  // Fetch categories with hierarchy - para o menu lateral funcionar
  const { data: categories } = useQuery({
    queryKey: ["store-categories", store?.id],
    enabled: !!store?.id,
    staleTime: 10 * 60 * 1000, // 10 minutes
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

  // Definir a loja atual para o carrinho
  useEffect(() => {
    if (store?.id) {
      setCurrentStore(store.id);
    }
  }, [store?.id, setCurrentStore]);

  const { 
    data: product, 
    isLoading: isLoadingProduct,
    isFetching: isFetchingProduct,
    isSuccess: isProductSuccess,
    dataUpdatedAt: productDataUpdatedAt
  } = useQuery({
    queryKey: ["product", productId],
    enabled: !!productId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000,
    retry: 3, // More retries for reliability
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    placeholderData: keepPreviousData, // Keep previous data during navigation
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(*), product_categories(*), sku_settings")
        .eq("id", productId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // Track product view for recommendations
  useEffect(() => {
    if (product?.id && store?.id) {
      addToHistory(product.id, store.id, product.category_id || undefined);
    }
  }, [product?.id, store?.id, product?.category_id, addToHistory]);

  // Fetch parent category if product has a category with parent
  const { data: parentCategory } = useQuery({
    queryKey: ["parent-category", product?.product_categories?.[0]?.parent_category_id],
    enabled: !!product?.product_categories?.[0]?.parent_category_id,
    queryFn: async () => {
      const parentId = product?.product_categories?.[0]?.parent_category_id;
      if (!parentId) return null;
      
      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .eq("id", parentId)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
  });

  const { data: variants } = useQuery({
    queryKey: ["product-variants", product?.id],
    queryFn: async () => {
      if (!product?.has_variants) return [];
      const { data, error } = await supabase.from("product_variants").select("*").eq("product_id", product.id).eq("is_active", true).order("order_position");
      if (error) throw error;
      return data || [];
    },
    enabled: !!product?.id && product?.has_variants,
  });

  // Fetch related products from same category or same store
  const { data: relatedProducts } = useQuery({
    queryKey: ["related-products", product?.id, product?.category_id, product?.store_id],
    enabled: !!product?.id,
    queryFn: async () => {
      // First try to get products from the same category
      if (product?.category_id) {
        const { data, error } = await supabase
          .from("products")
          .select("*, product_images(*)")
          .eq("store_id", product.store_id)
          .eq("category_id", product.category_id)
          .eq("is_active", true)
          .neq("id", product.id)
          .limit(8);
        
        if (!error && data && data.length > 0) {
          return data;
        }
      }
      
      // Fallback: get other products from the same store
      const { data: fallbackData, error: fallbackError } = await supabase
        .from("products")
        .select("*, product_images(*)")
        .eq("store_id", product?.store_id)
        .eq("is_active", true)
        .neq("id", product?.id)
        .limit(8);
      
      if (fallbackError) throw fallbackError;
      return fallbackData || [];
    },
  });

  const attributeTypes = (
    Array.isArray(product?.variant_attribute_types) 
      ? product.variant_attribute_types 
      : []
  ) as Array<{name: string, values: string[]}>;
  const variantSettings = product?.variant_settings as any[] | null;
  const minimumQty = product?.minimum_order_quantity || 1;
  const [quantity, setQuantity] = useState(minimumQty);

  // Use custom hook for variant logic with support for new model
  const {
    selectedAttributes,
    selectedVariant,
    selectedAddons,
    allAttributesSelected,
    allRequiredAddonsSelected,
    handleAttributeChange,
    handleMultipleAttributeChange,
    handleAddonToggle,
    resetSelection,
    effectiveAttributeTypes,
    useNewModel,
    regularVariantSettings,
    addonSettings,
    totalPriceAdjustment,
    priceCalculation,
    activeVariantImage,
    selectedSku,
  } = useProductVariants({
    productHasVariants: product?.has_variants || false,
    variants,
    attributeTypes,
    variantSettings,
    basePrice: product?.current_price || 0,
    skuSettings: product?.sku_settings as unknown as SkuSettings | null,
  });

  // Use effective types (auto-derived from variants if there's inconsistency)
  const displayAttributeTypes = effectiveAttributeTypes || attributeTypes;

  useEffect(() => {
    if (product) {
      setQuantity(minimumQty);
      setSelectedColor(product.colors?.[0] || "");
      resetSelection();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id, minimumQty]);

  const primaryColor = store?.primary_color || "#2563eb";
  
  // Calculate final price based on model type
  const finalPrice = useNewModel 
    ? (product?.current_price || 0) + totalPriceAdjustment
    : (product?.current_price || 0) + (selectedVariant?.price_adjustment || 0);
    
  const finalOriginalPrice = product?.original_price 
    ? product.original_price + (useNewModel ? totalPriceAdjustment : (selectedVariant?.price_adjustment || 0)) 
    : null;
    
  const availableStock = product?.has_variants && selectedVariant 
    ? selectedVariant.stock_quantity 
    : product?.stock_quantity;
    
  const isOutOfStock = availableStock !== null && availableStock <= 0;
  
  // Can add to cart: check both regular variants and addons for new model
  const canAddToCart = product?.has_variants 
    ? useNewModel 
      ? allAttributesSelected && allRequiredAddonsSelected && !isOutOfStock
      : selectedVariant && !isOutOfStock 
    : !isOutOfStock;

  const handleAddToCart = () => {
    if (!product) return;
    
    // Validação de produto e preço
    if (typeof product.current_price !== 'number' || isNaN(product.current_price)) {
      toast.error("Erro: Produto com preço inválido");
      return;
    }
    
    // Validações para novo modelo
    if (product.has_variants && useNewModel) {
      if (!allAttributesSelected) {
        toast.error("Por favor, selecione todas as opções obrigatórias do produto");
        return;
      }
      if (!allRequiredAddonsSelected) {
        toast.error("Por favor, selecione ao menos uma opção de cada adicional obrigatório");
        return;
      }
    }
    
    // Validações para modelo legado
    if (product.has_variants && !useNewModel && !selectedVariant) {
      toast.error("Por favor, selecione todas as opções do produto");
      return;
    }
    
    // Validação de estoque
    if (isOutOfStock) {
      toast.error("Produto sem estoque");
      return;
    }
    
    if (availableStock !== null && quantity > availableStock) {
      toast.error(`Apenas ${availableStock} unidades disponíveis`);
      return;
    }
    
    // Validação de cor para produtos sem variantes
    if (!product.has_variants && product.colors && product.colors.length > 0 && !selectedColor) {
      toast.error("Por favor, selecione uma cor");
      return;
    }
    
    // Build variant info based on model type
    let variantInfo = undefined;
    
    if (product.has_variants) {
      if (useNewModel) {
        // New model: build variant info from selections - use null ID (no real variant in DB)
        // Generate variant_name from selected values (handle both single and multiple selection)
        const variantNameParts = Object.entries(selectedAttributes).map(([k, v]) => {
          if (Array.isArray(v)) {
            return `${k}: ${v.join(', ')}`;
          }
          return `${k}: ${v}`;
        });
        
        variantInfo = {
          id: null, // NULL for new model - no real variant exists in database
          attributes: selectedAttributes,
          addons: selectedAddons,
          price_adjustment: priceCalculation.priceAdjustment,
          variant_name: variantNameParts.join(' | '),
          // Promo information
          promo_discount: priceCalculation.promoDiscount,
          promo_percentage: priceCalculation.promoPercentage,
          has_promo: priceCalculation.hasPromo,
          absolute_price: priceCalculation.absolutePrice,
          image_url: activeVariantImage,
          // SKU for the selected combination
          sku: selectedSku,
        };
      } else if (selectedVariant) {
        // Legacy model: use selected variant
        variantInfo = {
          ...selectedVariant,
          attributes: selectedAttributes,
        };
      }
    }
    
    // Usar CartContext (toast já é exibido pelo CartContext)
    addToCart(product, quantity, variantInfo);
    
    // Reset quantidade
    setQuantity(minimumQty);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title: product?.name, text: product?.description, url }); } catch (error) { console.log("Error sharing:", error); } } 
    else { try { await navigator.clipboard.writeText(url); toast.success("Link copiado!"); } catch (error) { toast.error("Erro ao copiar link"); } }
  };

  const discountPercent = finalOriginalPrice && finalOriginalPrice > finalPrice ? Math.round(((finalOriginalPrice - finalPrice) / finalOriginalPrice) * 100) : 0;

  // CRITICAL: Only show loading when truly loading with no cached data
  const isLoading = (isLoadingStore && !store) || (isLoadingProduct && !product);
  
  // Show skeleton during ANY loading state
  if (isLoading || isLoadingStore || isFetchingStore) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-accent/10">
        <div className="h-16 bg-card shadow-sm animate-pulse" />
        <div className="container max-w-7xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Skeleton className="aspect-square w-full rounded-lg" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-12 w-1/2" />
              <Skeleton className="h-24 w-full" />
              <div className="flex gap-2 pt-4">
                <Skeleton className="h-12 w-32" />
                <Skeleton className="h-12 flex-1" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  // CRITICAL: Only show "not found" when query TRULY completed successfully but no product
  // Must have dataUpdatedAt > 0 AND isLoadingProduct false AND isFetchingProduct false
  const shouldShowProductNotFound = isProductSuccess && 
    productDataUpdatedAt > 0 && 
    !product && 
    !isFetchingProduct &&
    !isLoadingProduct;
    
  if (shouldShowProductNotFound) {
    return (
      <StoreLayout store={store} categories={categories?.tree || []} onSelectCategory={handleCategorySelect} hideHeader={hideStoreHeader}>
        <SEOHead title="Produto não encontrado" description="O produto que você está procurando não existe." />
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-2">Produto não encontrado</h1>
            <p className="text-muted-foreground mb-4">O produto que você está procurando não existe ou foi removido.</p>
            <Button onClick={() => navigate(buildStoreUrl(slug || ''))}>
              Voltar para a loja
            </Button>
          </div>
        </div>
      </StoreLayout>
    );
  }
  
  // Still fetching - show skeleton to avoid premature "not found"
  if (!product) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-accent/10">
        <div className="h-16 bg-card shadow-sm animate-pulse" />
        <div className="container max-w-7xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Skeleton className="aspect-square w-full rounded-lg" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-12 w-1/2" />
              <Skeleton className="h-24 w-full" />
              <div className="flex gap-2 pt-4">
                <Skeleton className="h-12 w-32" />
                <Skeleton className="h-12 flex-1" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  // Validação crítica de produto com preço inválido
  if (typeof product.current_price !== 'number' || isNaN(product.current_price)) {
    console.error('ProductDetails: Produto com preço inválido', product);
    return (
      <StoreLayout store={store} categories={categories?.tree || []} onSelectCategory={handleCategorySelect} hideHeader={hideStoreHeader}>
        <div className="min-h-screen flex items-center justify-center p-4">
          <Alert variant="destructive" className="max-w-md">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Este produto está com informações inválidas. Por favor, entre em contato com a loja.
            </AlertDescription>
          </Alert>
        </div>
      </StoreLayout>
    );
  }

  const images = product.product_images || [];
  // Use variant image if selected, otherwise use gallery image
  const currentImage = activeVariantImage || images[selectedImageIndex]?.image_url || "";

  return (
    <StoreLayout store={store} categories={categories?.tree || []} onSelectCategory={handleCategorySelect} hideHeader={hideStoreHeader}>
      <SEOHead
        title={`${product.name} — ${store?.name ?? "Vitrine Digital"}`}
        description={
          product.description?.trim()
            ? product.description.trim().slice(0, 160)
            : `Compre ${product.name} na ${store?.name ?? "loja"} pelo Vitrine Digital. Veja preço, fotos e fale com o lojista pelo WhatsApp.`
        }
      />
      
      <PageTransition variant="productDetail" speed="smooth">
        <main className="container max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
        <TrustSeals store={store} />
        
        {/* Breadcrumb Navigation */}
        <div className="mb-6">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to={buildStoreUrl(slug || '')} className="flex items-center gap-1">
                    {store?.name || "Loja"}
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              
              {parentCategory && (
                <>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild>
                      <Link to={`${buildStoreUrl(slug || '')}?category=${parentCategory.id}`}>
                        {parentCategory.name}
                      </Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                </>
              )}
              
              {product.product_categories?.[0] && (
                <>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild>
                      <Link to={`${buildStoreUrl(slug || '')}?category=${product.product_categories[0].id}`}>
                        {product.product_categories[0].name}
                      </Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                </>
              )}
              
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{product.name}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Product images - left side */}
          <div className="space-y-4">
            {/* Imagem Principal */}
            <div className="relative aspect-square rounded-xl overflow-hidden bg-white shadow-lg border-2 border-slate-100">
              {currentImage ? (
                <img
                  src={currentImage}
                  alt={product.name}
                  className="w-full h-full object-cover transition-all duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground bg-slate-50">
                  <span className="text-lg">Sem imagem disponível</span>
                </div>
              )}
              
              {/* Badges Sobrepostos */}
              {discountPercent > 0 && (
                <Badge className="absolute top-4 right-4 bg-red-500 text-white">
                  {discountPercent}% OFF
                </Badge>
              )}
              {priceCalculation.hasPromo && priceCalculation.promoPercentage && (
                <Badge className="absolute top-4 right-4 bg-red-500 text-white animate-pulse">
                  🔥 -{priceCalculation.promoPercentage}% PROMO
                </Badge>
              )}
              {product.is_featured && (
                <Badge className="absolute top-4 left-4 bg-amber-500 text-white">
                  ⭐ Destaque
                </Badge>
              )}
              {activeVariantImage && (
                <Badge className="absolute bottom-4 left-4 bg-purple-500 text-white text-xs">
                  Imagem da variação
                </Badge>
              )}
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                      selectedImageIndex === idx
                        ? 'border-primary scale-105 shadow-md'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <img
                      src={img.image_url}
                      alt={`${product.name} - ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product info - right side */}
          <div className="space-y-6">
            {/* Nome do Produto */}
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
                {product.name}
              </h1>
              {product.product_categories?.[0] && (
                <p className="text-sm text-muted-foreground">
                  Categoria: {product.product_categories[0].name}
                </p>
              )}
            </div>

            {/* Preços */}
            <div className="flex items-center gap-4 flex-wrap">
              <div className="text-4xl sm:text-5xl font-bold text-green-600 dark:text-green-500">
                R$ {finalPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              {finalOriginalPrice && finalOriginalPrice > finalPrice && (
                <div className="flex flex-col items-start gap-1">
                  <span className="text-xl text-muted-foreground line-through">
                    R$ {finalOriginalPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <Badge className="bg-red-500 text-white">
                    🔥 {discountPercent}% OFF
                  </Badge>
                </div>
              )}
            </div>

            {/* Condições de Pagamento */}
            {product.payment_conditions && (
              <Alert className="border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950">
                <p className="text-sm text-green-700 dark:text-green-300 font-semibold">
                  {product.payment_conditions}
                </p>
              </Alert>
            )}

            {/* Descrição */}
            {product.description && (
              <div className="border-t border-border pt-4">
                <h3 className="font-semibold text-lg mb-2">Descrição</h3>
                <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                  {product.description}
                </p>
              </div>
            )}

            {/* Seletores de Variantes - New Model */}
            {product.has_variants && useNewModel && regularVariantSettings.length > 0 && (
              <div className="space-y-4 border-t border-border pt-4">
                {regularVariantSettings.map((variant: any) => {
                  const isRequired = variant.is_required;
                  const allowMultiple = variant.allow_multiple;
                  
                  // Stock helpers
                  const isOptionOutOfStock = (value: string) => {
                    if (!variant.track_stock) return false;
                    const stock = variant.stock_per_value?.[value];
                    return stock !== null && stock !== undefined && stock <= 0;
                  };

                  const isOptionLowStock = (value: string) => {
                    if (!variant.track_stock) return false;
                    const stock = variant.stock_per_value?.[value];
                    if (stock === null || stock === undefined) return false;
                    return stock > 0 && stock <= (variant.low_stock_threshold || 5);
                  };

                  const getOptionStock = (value: string) => {
                    if (!variant.track_stock) return null;
                    return variant.stock_per_value?.[value] ?? null;
                  };

                  // Check if value is selected (handle both single and multiple selection)
                  const isValueSelected = (value: string) => {
                    const attributeKey = variant.name.toLowerCase();
                    const selected = selectedAttributes[attributeKey];
                    if (Array.isArray(selected)) {
                      return selected.includes(value);
                    }
                    return selected === value;
                  };

                  // Multiple selection mode - render as checkboxes
                  if (allowMultiple) {
                    return (
                      <div key={variant.id || variant.name}>
                        <h3 className="font-bold mb-3 text-foreground flex items-center gap-1">
                          {variant.name}
                          {isRequired && <span className="text-red-500">*</span>}
                          <span className="text-xs font-normal text-muted-foreground ml-1">
                            (escolha quantos quiser)
                          </span>
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          {variant.values.map((value: string) => {
                            const isSelected = isValueSelected(value);
                            const priceAdjust = variant.prices_per_value?.[value] || 0;
                            const outOfStock = isOptionOutOfStock(value);
                            const lowStock = isOptionLowStock(value);
                            const stock = getOptionStock(value);
                            
                            return (
                              <label
                                key={value}
                                className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all relative ${
                                  outOfStock
                                    ? "border-muted bg-muted cursor-not-allowed opacity-60"
                                    : isSelected
                                      ? "border-primary bg-primary/10 cursor-pointer"
                                      : "border-border hover:border-primary/50 cursor-pointer"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => !outOfStock && handleMultipleAttributeChange(variant.name, value)}
                                  disabled={outOfStock}
                                  className="w-4 h-4 accent-primary"
                                />
                                <span className={`flex-1 font-medium text-sm ${outOfStock ? "line-through text-muted-foreground" : ""}`}>
                                  {value}
                                </span>
                                {priceAdjust > 0 && !outOfStock && (
                                  <span className="text-xs text-green-600 font-semibold">
                                    +R$ {priceAdjust.toFixed(2).replace('.', ',')}
                                  </span>
                                )}
                                {outOfStock && (
                                  <Badge variant="destructive" className="text-[9px] px-1 py-0">
                                    Esgotado
                                  </Badge>
                                )}
                                {lowStock && !outOfStock && stock !== null && (
                                  <Badge variant="secondary" className="text-[9px] px-1 py-0 bg-yellow-100 text-yellow-800">
                                    Últimas {stock}
                                  </Badge>
                                )}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  // Single selection mode - render as buttons (default behavior)
                  return (
                    <div key={variant.id || variant.name}>
                      <h3 className="font-bold mb-3 text-foreground flex items-center gap-1">
                        {variant.name}
                        {isRequired && <span className="text-red-500">*</span>}
                      </h3>
                      <div className="flex gap-2 flex-wrap">
                        {variant.values.map((value: string) => {
                          const isSelected = isValueSelected(value);
                          const priceAdjust = variant.prices_per_value?.[value] || 0;
                          const outOfStock = isOptionOutOfStock(value);
                          const lowStock = isOptionLowStock(value);
                          const stock = getOptionStock(value);
                          
                          // Check for promo on this option
                          const hasPromo = variant.enable_promo && variant.promo_per_value?.[value] > 0;
                          const promoValue = variant.promo_per_value?.[value] || 0;
                          const promoType = variant.promo_type || "percentage";
                          
                          return (
                            <button
                              key={value}
                              onClick={() => !outOfStock && handleAttributeChange(variant.name, value)}
                              disabled={outOfStock}
                              className={`px-4 py-2.5 rounded-lg border-2 font-semibold transition-all relative ${
                                outOfStock
                                  ? "border-muted bg-muted text-muted-foreground cursor-not-allowed opacity-60"
                                  : isSelected
                                    ? "border-primary bg-primary/10 text-primary"
                                    : "border-border hover:border-primary/50 bg-background"
                              }`}
                            >
                              {/* Promo badge */}
                              {hasPromo && !outOfStock && (
                                <Badge className="absolute -top-2 -right-2 bg-red-500 text-white text-[9px] px-1 py-0 animate-pulse">
                                  🔥 {promoType === "percentage" ? `-${promoValue}%` : `-R$${promoValue}`}
                                </Badge>
                              )}
                              <span className={outOfStock ? "line-through" : ""}>
                                {value}
                              </span>
                              {priceAdjust > 0 && !outOfStock && (
                                <span className="ml-1 text-xs text-green-600">
                                  +R$ {priceAdjust.toFixed(2).replace('.', ',')}
                                </span>
                              )}
                              {outOfStock && (
                                <Badge variant="destructive" className="absolute -top-2 -right-2 text-[9px] px-1 py-0">
                                  Esgotado
                                </Badge>
                              )}
                              {lowStock && !outOfStock && stock !== null && !hasPromo && (
                                <Badge variant="secondary" className="absolute -top-2 -right-2 text-[9px] px-1 py-0 bg-yellow-100 text-yellow-800">
                                  Últimas {stock}
                                </Badge>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Adicionais - New Model */}
            {product.has_variants && useNewModel && addonSettings.length > 0 && (
              <div className="space-y-4 border-t border-border pt-4">
                <h3 className="font-bold text-foreground flex items-center gap-2">
                  <span>🎁</span> Adicionais
                </h3>
                {addonSettings.map((addon: any) => {
                  const isRequired = addon.is_required;
                  
                  // Stock helpers
                  const isOptionOutOfStock = (value: string) => {
                    if (!addon.track_stock) return false;
                    const stock = addon.stock_per_value?.[value];
                    return stock !== null && stock !== undefined && stock <= 0;
                  };

                  const isOptionLowStock = (value: string) => {
                    if (!addon.track_stock) return false;
                    const stock = addon.stock_per_value?.[value];
                    if (stock === null || stock === undefined) return false;
                    return stock > 0 && stock <= (addon.low_stock_threshold || 5);
                  };

                  const getOptionStock = (value: string) => {
                    if (!addon.track_stock) return null;
                    return addon.stock_per_value?.[value] ?? null;
                  };

                  return (
                    <div key={addon.id || addon.name} className="space-y-2">
                      <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                        {addon.name}
                        {isRequired && <span className="text-red-500">*</span>}
                        <span className="text-xs font-normal ml-1">(escolha quantos quiser)</span>
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {addon.values.map((value: string) => {
                          const isSelected = (selectedAddons[addon.name] || []).includes(value);
                          const priceAdjust = addon.prices_per_value?.[value] || 0;
                          const outOfStock = isOptionOutOfStock(value);
                          const lowStock = isOptionLowStock(value);
                          const stock = getOptionStock(value);
                          
                          return (
                            <label
                              key={value}
                              className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all relative ${
                                outOfStock
                                  ? "border-muted bg-muted cursor-not-allowed opacity-60"
                                  : isSelected
                                    ? "border-amber-500 bg-amber-50 dark:bg-amber-950 cursor-pointer"
                                    : "border-border hover:border-amber-300 cursor-pointer"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => !outOfStock && handleAddonToggle(addon.name, value)}
                                disabled={outOfStock}
                                className="w-4 h-4 accent-amber-500"
                              />
                              <span className={`flex-1 font-medium text-sm ${outOfStock ? "line-through text-muted-foreground" : ""}`}>
                                {value}
                              </span>
                              {priceAdjust > 0 && !outOfStock && (
                                <span className="text-xs text-green-600 font-semibold">
                                  +R$ {priceAdjust.toFixed(2).replace('.', ',')}
                                </span>
                              )}
                              {outOfStock && (
                                <Badge variant="destructive" className="text-[9px] px-1 py-0">
                                  Esgotado
                                </Badge>
                              )}
                              {lowStock && !outOfStock && stock !== null && (
                                <Badge variant="secondary" className="text-[9px] px-1 py-0 bg-yellow-100 text-yellow-800">
                                  Últimas {stock}
                                </Badge>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Seletores de Variantes - Legacy Model */}
            {product.has_variants && !useNewModel && displayAttributeTypes.length > 0 && (
              <div className="space-y-4 border-t border-border pt-4">
                {displayAttributeTypes.map((type: any) => {
                  const attributeKey = type.name.toLowerCase();
                  return (
                    <div key={type.name}>
                      <h3 className="font-bold mb-3 text-foreground">
                        {type.name} *
                      </h3>
                      <div className="flex gap-2 flex-wrap">
                        {type.values.map((value: string) => {
                          const isSelected = selectedAttributes[attributeKey] === value;
                          const isAvailable = variants?.some((v: any) => {
                            const attrs = v.attributes as Record<string, string>;
                            return attrs[attributeKey] === value && v.is_active;
                          });
                          
                          return (
                            <button
                              key={value}
                              onClick={() => handleAttributeChange(type.name, value)}
                              disabled={!isAvailable}
                              className={`px-4 py-2.5 rounded-lg border-2 font-semibold transition-all ${
                                isSelected
                                  ? "border-primary bg-primary/10 text-primary"
                                  : isAvailable
                                  ? "border-border hover:border-primary/50 bg-background"
                                  : "border-border bg-muted text-muted-foreground cursor-not-allowed"
                              }`}
                            >
                              {value}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Cores (Legacy - para produtos sem variantes) */}
            {!product.has_variants && Array.isArray(product.colors) && product.colors.length > 0 && (
              <div className="border-t border-border pt-4">
                <h3 className="font-bold mb-3">Cores Disponíveis</h3>
                <div className="flex gap-2 flex-wrap">
                  {product.colors.map((color: string) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`px-4 py-2.5 rounded-lg border-2 transition-all ${
                        selectedColor === color
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:border-primary/50 bg-background"
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Estoque */}
            <StockInfo
              stockQuantity={availableStock}
              lowStockThreshold={product.low_stock_threshold}
            />

            {/* Alertas de Variante */}
            {product.has_variants && !selectedVariant && Object.keys(selectedAttributes).length > 0 && (
              <Alert className="border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-orange-700 dark:text-orange-300">
                  Selecione todas as opções para continuar
                </AlertDescription>
              </Alert>
            )}

            {/* Quantidade */}
            <div className="border-t border-border pt-4">
              <h3 className="font-bold mb-3">Quantidade</h3>
              <div className="flex items-center gap-3 bg-muted rounded-lg p-1 w-fit border-2 border-border">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setQuantity(Math.max(minimumQty, quantity - 1))}
                  disabled={quantity <= minimumQty}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center font-bold text-lg">{quantity}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setQuantity(quantity + 1)}
                  disabled={availableStock !== null && quantity >= availableStock}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {minimumQty > 1 && (
                <p className="text-xs text-muted-foreground mt-2">
                  Pedido mínimo: {minimumQty} unidades
                </p>
              )}
            </div>

            {/* Botões de Ação */}
            <div className="flex gap-3 border-t border-border pt-4">
              <Button
                className="flex-1 h-14 text-lg font-bold shadow-xl"
                size="lg"
                onClick={handleAddToCart}
                disabled={!canAddToCart}
                style={{ backgroundColor: primaryColor }}
              >
                {isOutOfStock ? "Produto Esgotado" : "Adicionar ao Carrinho"}
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={handleShare}
                className="h-14 px-5 border-2"
              >
                <Share2 className="h-5 w-5" />
              </Button>
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t-2 border-border">
              <div className="text-center p-3 rounded-lg bg-green-50 border border-green-100 dark:bg-green-950 dark:border-green-800">
                <div className="text-3xl mb-2">🚚</div>
                <div className="text-xs font-bold text-green-700 dark:text-green-300">Entrega Rápida</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-blue-50 border border-blue-100 dark:bg-blue-950 dark:border-blue-800">
                <div className="text-3xl mb-2">✅</div>
                <div className="text-xs font-bold text-blue-700 dark:text-blue-300">Garantia de Qualidade</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-purple-50 border border-purple-100 dark:bg-purple-950 dark:border-purple-800">
                <div className="text-3xl mb-2">💬</div>
                <div className="text-xs font-bold text-purple-700 dark:text-purple-300">Atendimento Especializado</div>
              </div>
            </div>
          </div>
        </div>

        {/* Produtos Relacionados */}
        {relatedProducts && relatedProducts.length > 0 && (
          <RelatedProducts products={relatedProducts} store={store} />
        )}

        {/* Recomendações Personalizadas */}
        <ProductCardErrorBoundary productId="recently-viewed-section">
          <RecentlyViewed
            currentProductId={product.id}
            storeId={store?.id}
            storeSlug={slug}
            limit={8}
          />
        </ProductCardErrorBoundary>

        <ProductCardErrorBoundary productId="recommended-section">
          <RecommendedProducts
            storeId={store?.id}
            storeSlug={slug}
            excludeProductIds={[product.id]}
            limit={8}
          />
        </ProductCardErrorBoundary>

        {/* Avaliações dos Clientes */}
        {product && (
          <ProductReviews
            productId={product.id}
            ratingAverage={Number(product.rating_average) || 0}
            ratingCount={product.rating_count || 0}
          />
        )}
        </main>
      </PageTransition>
    </StoreLayout>
  );
};

export default ProductDetails;
