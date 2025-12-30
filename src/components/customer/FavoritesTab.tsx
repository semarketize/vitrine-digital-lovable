import { useState, useMemo } from "react";
import { useFavorites } from "@/hooks/useFavorites";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart, Package, Store, ExternalLink, Sparkles, AlertTriangle } from "lucide-react";
import { Link } from "react-router-dom";
import { FavoriteButton } from "@/components/shared/FavoriteButton";
import { AvailabilityAlertButton } from "@/components/shared/AvailabilityAlertButton";
import { PriceAlertButton } from "@/components/shared/PriceAlertButton";
import { RecommendedProducts } from "@/components/store/RecommendedProducts";
import { cn } from "@/lib/utils";

type FilterType = "all" | "on_sale" | "available" | "out_of_stock";

export function FavoritesTab() {
  const { productFavorites, storeFavorites, isLoading: favoritesLoading } = useFavorites();
  const [filter, setFilter] = useState<FilterType>("all");

  // Fetch product details for favorited products
  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ["favorite-products", productFavorites.map(f => f.product_id)],
    queryFn: async () => {
      if (productFavorites.length === 0) return [];
      
      const productIds = productFavorites.map(f => f.product_id).filter(Boolean);
      
      const { data, error } = await supabase
        .from("products")
        .select(`
          id,
          name,
          current_price,
          original_price,
          discount_active,
          stock_quantity,
          created_at,
          store_id,
          stores:store_id (
            name,
            slug
          ),
          product_images (
            image_url,
            order_position
          )
        `)
        .in("id", productIds)
        .eq("is_active", true);
      
      if (error) throw error;
      return data;
    },
    enabled: productFavorites.length > 0,
  });

  // Fetch store details for favorited stores
  const { data: stores = [], isLoading: storesLoading } = useQuery({
    queryKey: ["favorite-stores", storeFavorites.map(f => f.store_id)],
    queryFn: async () => {
      if (storeFavorites.length === 0) return [];
      
      const storeIds = storeFavorites.map(f => f.store_id).filter(Boolean);
      
      const { data, error } = await supabase
        .from("stores")
        .select("id, name, slug, logo_url, description, city, business_segment")
        .in("id", storeIds);
      
      if (error) throw error;
      return data;
    },
    enabled: storeFavorites.length > 0,
  });

  const isLoading = favoritesLoading || productsLoading || storesLoading;

  // Filter products based on selected filter
  const filteredProducts = useMemo(() => {
    return products.filter((product: any) => {
      switch (filter) {
        case "on_sale":
          return product.discount_active && product.original_price > product.current_price;
        case "available":
          return product.stock_quantity === null || product.stock_quantity > 0;
        case "out_of_stock":
          return product.stock_quantity !== null && product.stock_quantity <= 0;
        default:
          return true;
      }
    });
  }, [products, filter]);

  // Count for each filter
  const filterCounts = useMemo(() => {
    return {
      all: products.length,
      on_sale: products.filter((p: any) => p.discount_active && p.original_price > p.current_price).length,
      available: products.filter((p: any) => p.stock_quantity === null || p.stock_quantity > 0).length,
      out_of_stock: products.filter((p: any) => p.stock_quantity !== null && p.stock_quantity <= 0).length,
    };
  }, [products]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-32 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  const isEmpty = products.length === 0 && stores.length === 0;

  if (isEmpty) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 mx-auto mb-4 bg-muted rounded-full flex items-center justify-center">
          <Heart className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium mb-2">Nenhum favorito ainda</h3>
        <p className="text-muted-foreground mb-4">
          Explore o marketplace e salve seus produtos e lojas favoritas!
        </p>
        <Button asChild>
          <Link to="/">Explorar Marketplace</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Produtos Favoritos */}
      {products.length > 0 && (
        <section>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Package className="h-5 w-5" />
            Produtos Favoritos ({products.length})
          </h3>
          
          {/* Filters */}
          <div className="flex flex-wrap gap-2 mb-4">
            <Button
              variant={filter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("all")}
            >
              Todos ({filterCounts.all})
            </Button>
            <Button
              variant={filter === "on_sale" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("on_sale")}
              className={filter === "on_sale" ? "" : "text-red-600 border-red-200 hover:bg-red-50"}
            >
              <Sparkles className="h-3 w-3 mr-1" />
              Em Promoção ({filterCounts.on_sale})
            </Button>
            <Button
              variant={filter === "available" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("available")}
            >
              Disponíveis ({filterCounts.available})
            </Button>
            <Button
              variant={filter === "out_of_stock" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("out_of_stock")}
              className={filter === "out_of_stock" ? "" : "text-orange-600 border-orange-200 hover:bg-orange-50"}
            >
              <AlertTriangle className="h-3 w-3 mr-1" />
              Esgotados ({filterCounts.out_of_stock})
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredProducts.map((product: any) => {
              const mainImage = product.product_images
                ?.sort((a: any, b: any) => (a.order_position || 0) - (b.order_position || 0))[0]?.image_url;
              const store = product.stores;
              
              const isOutOfStock = product.stock_quantity !== null && product.stock_quantity <= 0;
              const isLowStock = product.stock_quantity !== null && product.stock_quantity > 0 && product.stock_quantity <= 5;
              const isOnSale = product.discount_active && product.original_price > product.current_price;
              const discountPercent = isOnSale 
                ? Math.round(((product.original_price - product.current_price) / product.original_price) * 100)
                : 0;
              const savings = isOnSale ? (product.original_price - product.current_price) : 0;
              
              // Check if product is new (created within last 7 days)
              const isNew = product.created_at && 
                (new Date().getTime() - new Date(product.created_at).getTime()) < 7 * 24 * 60 * 60 * 1000;
              
              return (
                <Card 
                  key={product.id} 
                  className={cn(
                    "overflow-hidden transition-opacity",
                    isOutOfStock && "opacity-70"
                  )}
                >
                  <CardContent className="p-0">
                    <div className="flex gap-4 p-4">
                      <div className="relative w-24 h-24 flex-shrink-0 bg-muted rounded-lg overflow-hidden">
                        {mainImage ? (
                          <img
                            src={mainImage}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="h-8 w-8 text-muted-foreground" />
                          </div>
                        )}
                        
                        {/* Status Badges on Image */}
                        <div className="absolute top-1 left-1 flex flex-col gap-1">
                          {isOnSale && (
                            <Badge className="bg-red-500 text-white text-xs px-1.5 py-0.5">
                              -{discountPercent}%
                            </Badge>
                          )}
                          {isOutOfStock && (
                            <Badge variant="destructive" className="text-xs px-1.5 py-0.5">
                              Esgotado
                            </Badge>
                          )}
                          {isLowStock && !isOutOfStock && (
                            <Badge className="bg-orange-500 text-white text-xs px-1.5 py-0.5">
                              Últimas {product.stock_quantity}
                            </Badge>
                          )}
                          {isNew && !isOutOfStock && (
                            <Badge className="bg-green-500 text-white text-xs px-1.5 py-0.5">
                              Novo
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium truncate">{product.name}</h4>
                        {store && (
                          <p className="text-sm text-muted-foreground truncate">
                            {store.name}
                          </p>
                        )}
                        
                        <div className="mt-2 flex items-baseline gap-2 flex-wrap">
                          <span className="font-semibold text-primary">
                            R$ {product.current_price.toFixed(2)}
                          </span>
                          {isOnSale && (
                            <>
                              <span className="text-sm text-muted-foreground line-through">
                                R$ {product.original_price.toFixed(2)}
                              </span>
                              <Badge variant="outline" className="text-green-600 text-xs">
                                Economize R$ {savings.toFixed(2)}
                              </Badge>
                            </>
                          )}
                        </div>
                        
                        {/* Alert buttons for out of stock */}
                        {isOutOfStock && (
                          <div className="mt-2">
                            <AvailabilityAlertButton 
                              productId={product.id} 
                              isOutOfStock={isOutOfStock}
                              size="sm"
                            />
                          </div>
                        )}
                        
                        {/* Price alert for available products */}
                        {!isOutOfStock && (
                          <div className="mt-2">
                            <PriceAlertButton
                              productId={product.id}
                              currentPrice={product.current_price}
                              size="sm"
                            />
                          </div>
                        )}
                      </div>
                      
                      <div className="flex flex-col gap-2">
                        <FavoriteButton productId={product.id} size="sm" variant="ghost" />
                        {store && (
                          <Button variant="ghost" size="icon" asChild className="h-7 w-7">
                            <a href={`/store/${store.slug}/product/${product.id}`} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          
          {filteredProducts.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              Nenhum produto encontrado com esse filtro
            </p>
          )}
        </section>
      )}

      {/* Lojas Favoritas */}
      {stores.length > 0 && (
        <section>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Store className="h-5 w-5" />
            Lojas Favoritas ({stores.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stores.map((store: any) => (
              <Card key={store.id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex gap-4 p-4">
                    <div className="relative w-16 h-16 flex-shrink-0 bg-muted rounded-full overflow-hidden">
                      {store.logo_url ? (
                        <img
                          src={store.logo_url}
                          alt={store.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Store className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium truncate">{store.name}</h4>
                      {store.business_segment && (
                        <p className="text-sm text-muted-foreground">
                          {store.business_segment}
                        </p>
                      )}
                      {store.city && (
                        <p className="text-xs text-muted-foreground">
                          {store.city}
                        </p>
                      )}
                    </div>
                    
                    <div className="flex flex-col gap-2">
                      <FavoriteButton storeId={store.id} size="sm" variant="ghost" />
                      <Button variant="ghost" size="icon" asChild className="h-7 w-7">
                        <a href={`/store/${store.slug}`} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Você Pode Gostar - based on favorites */}
      <RecommendedProducts limit={8} className="mt-6" />
    </div>
  );
}
