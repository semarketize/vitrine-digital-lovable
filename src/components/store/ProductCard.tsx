import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Package } from "lucide-react";

interface ProductCardProps {
  product: any;
  store: any;
  featured?: boolean;
  onProductClick: (product: any) => void;
  onAddToCart: (product: any, quantity: number) => void;
}

export const ProductCard = ({
  product,
  store,
  featured = false,
  onProductClick,
  onAddToCart,
}: ProductCardProps) => {
  const [isAdding, setIsAdding] = useState(false);
  const navigate = useNavigate();
  const { slug } = useParams();
  const primaryColor = store?.primary_color || "#2563eb";

  const handleViewDetails = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/store/${slug}/product/${product.id}`);
  };

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.stock_quantity === 0) return;

    setIsAdding(true);
    try {
      await onAddToCart(product, 1);
    } finally {
      setIsAdding(false);
    }
  };

  const discountPercent =
    product.original_price && product.original_price > product.current_price
      ? Math.round(
          ((product.original_price - product.current_price) /
            product.original_price) *
            100
        )
      : 0;

  const imageUrl = product.product_images?.[0]?.image_url || "";

  return (
    <Card
      onClick={handleViewDetails}
      className="group bg-white rounded-lg border border-slate-200 hover:shadow-lg h-full flex flex-col relative cursor-pointer transition-all duration-200 overflow-hidden"
    >
      {/* Image container */}
      <div className="relative aspect-square overflow-hidden bg-slate-50 flex-shrink-0">
        {imageUrl ? (
          <>
            <img
              src={imageUrl}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
              decoding="async"
            />
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-12 h-12 sm:w-16 sm:h-16 text-slate-300" />
          </div>
        )}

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
            className={`absolute ${featured ? 'top-12' : 'top-3'} left-3 bg-gradient-to-r from-red-500 to-pink-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg`}
          >
            🔥 -{discountPercent}%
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
          {product.discount_active && product.original_price && product.original_price > product.current_price && (
            <p className="text-xs text-slate-400 line-through">
              De R$ {product.original_price.toFixed(2).replace('.', ',')}
            </p>
          )}
          
          <p className="text-[10px] text-slate-500">Por apenas</p>
          
          <div className="flex items-baseline gap-2">
            <span 
              className="text-2xl sm:text-3xl font-bold leading-none"
              style={{ color: primaryColor }}
            >
              R$ {product.current_price.toFixed(2).replace('.', ',')}
            </span>
          </div>

          {/* Payment conditions - only show if specified */}
          {product.payment_conditions && (
            <p className="text-[10px] text-slate-600 line-clamp-2 leading-tight">
              {product.payment_conditions}
            </p>
          )}
        </div>

        {/* Add to cart button */}
        <Button
          onClick={handleAddToCart}
          disabled={product.stock_quantity === 0 || isAdding}
          className={`w-full font-semibold transition-all duration-200 text-white rounded-md text-xs sm:text-sm h-10 mt-2 ${
            product.stock_quantity === 0
              ? "bg-slate-400 hover:bg-slate-400 cursor-not-allowed"
              : "hover:opacity-90"
          }`}
          style={
            product.stock_quantity !== 0
              ? { backgroundColor: primaryColor }
              : {}
          }
        >
          {isAdding ? (
            <div className="flex items-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              <span>Adicionando...</span>
            </div>
          ) : product.stock_quantity === 0 ? (
            "Esgotado"
          ) : (
            "Adicionar ao carrinho"
          )}
        </Button>
      </div>
    </Card>
  );
};
