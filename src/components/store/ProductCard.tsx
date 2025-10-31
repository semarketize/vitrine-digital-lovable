import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShoppingCart, Eye, Package } from "lucide-react";
import { toast } from "sonner";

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
  const primaryColor = store?.primary_color || "#2563eb";

  const handleViewDetails = (e: React.MouseEvent) => {
    e.stopPropagation();
    onProductClick(product);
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
      className={`group bg-white rounded-xl border border-slate-100 hover:border-slate-200 hover:shadow-lg h-full flex flex-col relative cursor-pointer transition-all duration-200 ${
        featured ? "ring-1 ring-slate-200" : ""
      }`}
    >
      {/* Image container */}
      <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-slate-50 to-slate-100 flex-shrink-0 rounded-t-xl">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-12 h-12 sm:w-16 sm:h-16 text-slate-300" />
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />

        {/* Badges container (top-left) */}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-2 z-10">
          {/* Featured badge */}
          {featured && (
            <div
              className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold shadow-xl border border-white/30 transition-all duration-300 hover:scale-105 overflow-hidden animate-shimmer"
              style={{
                background: `linear-gradient(135deg, ${primaryColor} 0%, ${primaryColor}dd 100%)`,
                color: "#ffffff",
              }}
            >
              <span className="relative z-10 tracking-wide">DESTAQUE</span>
            </div>
          )}

          {/* Discount badge */}
          {discountPercent > 0 && (
            <div className="bg-gradient-to-r from-red-500 to-pink-600 text-white px-2 py-1 rounded-full text-xs font-bold shadow-md">
              -{discountPercent}%
            </div>
          )}
        </div>

        {/* View details button (top-right) */}
        <Button
          variant="secondary"
          size="sm"
          onClick={handleViewDetails}
          className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20 backdrop-blur-sm bg-white/90 hover:bg-white text-slate-700"
        >
          <Eye className="w-4 h-4" />
        </Button>

        {/* Stock badges (bottom-right) */}
        {product.stock_quantity !== null &&
          product.stock_quantity <= 5 &&
          product.stock_quantity > 0 && (
            <div className="absolute bottom-3 right-3 bg-orange-500 text-white px-2 py-1 rounded-full text-xs font-medium shadow-md">
              Últimas unidades
            </div>
          )}
        {product.stock_quantity === 0 && (
          <div className="absolute bottom-3 right-3 bg-red-500 text-white px-2 py-1 rounded-full text-xs font-medium shadow-md">
            Esgotado
          </div>
        )}
      </div>

      {/* Card content */}
      <div className="p-3 sm:p-4 space-y-3 flex-1 flex flex-col">
        {/* Product name */}
        <h3 className="font-bold text-slate-900 leading-tight line-clamp-2 text-sm sm:text-base">
          {product.name}
        </h3>

        {/* Prices */}
        <div className="space-y-1 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="text-green-600 text-lg sm:text-xl font-bold">
              R$ {product.current_price.toFixed(2)}
            </span>

            {product.original_price &&
              product.original_price > product.current_price && (
                <span className="text-red-400 text-xs line-through">
                  R$ {product.original_price.toFixed(2)}
                </span>
              )}
          </div>

          {/* Payment conditions */}
          {product.payment_conditions && (
            <p className="text-green-600 font-medium leading-tight line-clamp-1 text-xs">
              {product.payment_conditions}
            </p>
          )}
        </div>

        {/* Available colors */}
        {product.colors && product.colors.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-xs text-slate-500">Cores:</span>
            <div className="flex gap-1">
              {product.colors.slice(0, 4).map((color: string, index: number) => (
                <div
                  key={index}
                  className="w-3 h-3 sm:w-4 sm:h-4 rounded-full border border-slate-200"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
              {product.colors.length > 4 && (
                <span className="text-xs text-slate-500 ml-1">
                  +{product.colors.length - 4}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Add to cart button */}
        <Button
          onClick={handleAddToCart}
          disabled={product.stock_quantity === 0 || isAdding}
          className={`w-full font-semibold transition-colors duration-200 mt-auto text-white ${
            product.stock_quantity === 0
              ? "bg-slate-400 hover:bg-slate-400 cursor-not-allowed"
              : "hover:opacity-90"
          }`}
          style={
            product.stock_quantity !== 0
              ? { backgroundColor: primaryColor }
              : {}
          }
          size="sm"
        >
          {isAdding ? (
            <div className="flex items-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              <span>Adicionando...</span>
            </div>
          ) : product.stock_quantity === 0 ? (
            "Esgotado"
          ) : (
            <div className="flex items-center justify-center gap-2">
              <ShoppingCart className="w-4 h-4" />
              <span>Adicionar</span>
            </div>
          )}
        </Button>
      </div>
    </Card>
  );
};
