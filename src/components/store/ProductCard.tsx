import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Package, Star, Truck } from "lucide-react";
import { FavoriteButton } from "@/components/shared/FavoriteButton";
import { useStoreRouteContext } from "@/hooks/useStoreRouteContext";
import { getProductPrimaryImage } from "@/lib/productUtils";
import { LazyImage } from "@/components/ui/lazy-image";
import { supabase } from "@/integrations/supabase/client";

interface ProductCardProps {
  product: any;
  store: any;
  featured?: boolean;
  onProductClick: (product: any) => void;
}

export const ProductCard = ({
  product,
  store,
  featured = false,
  onProductClick,
}: ProductCardProps) => {
  const navigate = useNavigate();
  const { slug } = useParams();
  const { buildProductUrl } = useStoreRouteContext();
  const queryClient = useQueryClient();
  const primaryColor = store?.primary_color || "#2563eb";

  // VALIDAÇÃO CRÍTICA: Verificar se produto tem dados válidos
  if (!product || typeof product.current_price !== 'number' || isNaN(product.current_price)) {
    if (import.meta.env.DEV) {
      console.error('ProductCard: Produto inválido', product);
    }
    return null;
  }

  // Valores seguros para usar no componente
  const currentPrice = product.current_price ?? 0;
  const originalPrice = product.original_price ?? 0;

  const handleCardClick = () => {
    navigate(buildProductUrl(slug || '', product.id));
  };

  // Prefetch product data, store data, module AND images on hover for instant navigation
  const handleMouseEnter = () => {
    // Prefetch product data
    queryClient.prefetchQuery({
      queryKey: ["product", product.id],
      queryFn: async () => {
        const { data } = await supabase
          .from("products")
          .select("*, product_images(*), product_categories(*)")
          .eq("id", product.id)
          .maybeSingle();
        return data;
      },
      staleTime: 5 * 60 * 1000,
    });
    
    // Prefetch store data to ensure it's cached for navigation back
    // CRITICAL: Return same format as Store.tsx for cache compatibility
    if (slug) {
      queryClient.prefetchQuery({
        queryKey: ["store", "by-slug", slug],
        queryFn: async () => {
          const { data } = await supabase
            .from("stores_public")
            .select("*")
            .eq("slug", slug)
            .maybeSingle();
          return { store: data, redirect: null };
        },
        staleTime: 10 * 60 * 1000,
      });
    }
    
    // Prefetch ProductDetails page module for instant navigation
    import("@/pages/ProductDetails").catch(() => {
      // Silent fail - module will load on navigate if prefetch fails
    });

    // Preload imagens do produto para carregamento instantâneo
    const images = product.product_images || [];
    images.slice(0, 3).forEach((img: { image_url: string }) => {
      if (img.image_url && !document.querySelector(`link[href="${img.image_url}"]`)) {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.as = 'image';
        link.href = img.image_url;
        document.head.appendChild(link);
      }
    });
  };

  const discountPercent =
    originalPrice > 0 && originalPrice > currentPrice
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : 0;

  // Verifica se o produto tem frete grátis individual ou se atinge o threshold da loja
  const freeShippingThreshold = store?.free_shipping_threshold || 0;
  const hasFreeShipping = 
    product.has_free_shipping === true || 
    (freeShippingThreshold > 0 && currentPrice >= freeShippingThreshold);

  const imageUrl = getProductPrimaryImage(product);

  return (
    <Card
      onClick={handleCardClick}
      onMouseEnter={handleMouseEnter}
      className="group bg-white rounded-lg border border-slate-200 hover:shadow-lg h-full flex flex-col relative cursor-pointer transition-all duration-200 overflow-hidden"
    >
      {/* Image container */}
      <div className="relative aspect-square overflow-hidden bg-slate-50 flex-shrink-0">
        <LazyImage
          src={imageUrl || ''}
          alt={product.name}
          aspectRatio="aspect-square"
          className="group-hover:scale-105 transition-transform duration-300"
          fallback={
            <div className="w-full h-full flex items-center justify-center bg-slate-50">
              <Package className="w-12 h-12 sm:w-16 sm:h-16 text-slate-300" />
            </div>
          }
        />

        {/* Favorite button (top-right) */}
        <div className="absolute top-3 right-3 z-10">
          <FavoriteButton productId={product.id} size="sm" variant="overlay" />
        </div>

        {/* Featured badge (top-left) */}
        {featured && (
          <div
            className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-semibold text-white shadow-md"
            style={{ backgroundColor: primaryColor }}
          >
            Destaque
          </div>
        )}

        {/* Discount badge (top-left, below featured if exists) */}
        {product.discount_active && discountPercent > 0 && (
          <div 
            className={`absolute ${featured ? 'top-12' : 'top-3'} left-3 bg-red-500 text-white px-2 py-0.5 rounded text-xs font-semibold`}
          >
            -{discountPercent}%
          </div>
        )}

        {/* Free shipping badge (bottom-left) */}
        {hasFreeShipping && (
          <div className="absolute bottom-3 left-3 bg-green-600 text-white px-2 py-1 rounded text-xs font-medium flex items-center gap-1">
            <Truck className="w-3 h-3" />
            Frete Grátis
          </div>
        )}

        {/* Stock badges (bottom-right) */}
        {product.stock_quantity !== null &&
          product.stock_quantity <= 5 &&
          product.stock_quantity > 0 && (
            <div className="absolute bottom-3 right-3 bg-orange-500 text-white px-2 py-1 rounded text-xs font-medium">
              Últimas unidades
            </div>
          )}
        {product.stock_quantity === 0 && (
          <div className="absolute bottom-3 right-3 bg-red-500 text-white px-2 py-1 rounded text-xs font-medium">
            Esgotado
          </div>
        )}
      </div>

      {/* Card content */}
      <div className="p-3 space-y-1.5 flex-1 flex flex-col">
        {/* Product name */}
        <h3 className="font-bold text-slate-900 leading-tight line-clamp-2 text-base">
          {product.name}
        </h3>

        {/* Rating */}
        {product.rating_count > 0 && (
          <div className="flex items-center gap-1 text-sm">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            <span className="font-medium text-slate-700">
              {Number(product.rating_average).toFixed(1)}
            </span>
            <span className="text-slate-400 text-xs">
              ({product.rating_count})
            </span>
          </div>
        )}

        {/* Available colors */}
        {product.colors && product.colors.length > 0 && (
          <div className="flex items-center gap-1.5">
            {product.colors.slice(0, 4).map((color: string, index: number) => (
              <div
                key={index}
                className="w-4 h-4 rounded-full border border-slate-200 shadow-sm"
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
            {product.colors.length > 4 && (
              <span className="text-xs text-slate-500">
                +{product.colors.length - 4}
              </span>
            )}
          </div>
        )}

        {/* Price section */}
        <div className="space-y-0.5 mt-auto pt-1">
          {/* Show original price struck out if in promotion */}
          {product.discount_active && originalPrice > 0 && originalPrice > currentPrice && (
            <p className="text-xs text-slate-400 line-through">
              De R$ {originalPrice.toFixed(2).replace('.', ',')}
            </p>
          )}
          
          <p className="text-[10px] text-slate-500">Por apenas</p>
          
          <div className="flex items-baseline gap-2">
            <span 
              className="text-2xl sm:text-3xl font-bold leading-none"
              style={{ color: primaryColor }}
            >
              R$ {currentPrice.toFixed(2).replace('.', ',')}
            </span>
          </div>

          {/* Payment conditions - only show if specified */}
          {product.payment_conditions && (
            <p className="text-[10px] text-slate-600 line-clamp-2 leading-tight">
              {product.payment_conditions}
            </p>
          )}
        </div>

        {/* Description preview */}
        {product.description && (
          <p className="text-xs text-slate-500 line-clamp-2 mt-1">
            {product.description}
          </p>
        )}
      </div>
    </Card>
  );
};
