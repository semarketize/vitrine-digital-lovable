import { useFavorites } from "@/hooks/useFavorites";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart, Package, Store, ExternalLink, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { FavoriteButton } from "@/components/shared/FavoriteButton";
import { RecommendedProducts } from "@/components/store/RecommendedProducts";

export function FavoritesTab() {
  const { productFavorites, storeFavorites, isLoading: favoritesLoading } = useFavorites();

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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {products.map((product: any) => {
              const mainImage = product.product_images
                ?.sort((a: any, b: any) => (a.order_position || 0) - (b.order_position || 0))[0]?.image_url;
              const store = product.stores;
              
              return (
                <Card key={product.id} className="overflow-hidden">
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
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium truncate">{product.name}</h4>
                        {store && (
                          <p className="text-sm text-muted-foreground truncate">
                            {store.name}
                          </p>
                        )}
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="font-semibold text-primary">
                            R$ {product.current_price.toFixed(2)}
                          </span>
                          {product.discount_active && product.original_price && (
                            <span className="text-sm text-muted-foreground line-through">
                              R$ {product.original_price.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex flex-col gap-2">
                        <FavoriteButton productId={product.id} size="sm" variant="ghost" />
                        {store && (
                          <Button variant="ghost" size="icon" asChild className="h-7 w-7">
                            <Link to={`/vitrine/${store.slug}/product/${product.id}`}>
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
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
                        <Link to={`/vitrine/${store.slug}`}>
                          <ExternalLink className="h-4 w-4" />
                        </Link>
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
