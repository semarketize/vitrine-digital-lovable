import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Minus, Plus, Trash2 } from "lucide-react";
import { CartItem, CartVariant, getVariantKey } from "@/contexts/CartContext";

interface CartItemCardProps {
  item: CartItem;
  onUpdateQuantity: (productId: string, quantity: number, variantKey?: string | null) => void;
  onRemoveItem: (productId: string, variantKey?: string | null) => void;
}

// Helper to format variant attributes for display
export function formatVariantAttributes(variant?: CartVariant): string | null {
  if (!variant) return null;
  
  const attributes = variant.attributes;
  if (attributes && typeof attributes === 'object' && Object.keys(attributes).length > 0) {
    return Object.entries(attributes)
      .map(([key, value]) => {
        // Handle both single (string) and multiple (string[]) selections
        if (Array.isArray(value)) {
          return `${key}: ${value.join(', ')}`;
        }
        return `${key}: ${value}`;
      })
      .join(' • ');
  }
  
  // Fallback to variant_name if no attributes
  return variant.variant_name || null;
}

// Helper to format addons for display
export function formatVariantAddons(variant?: CartVariant): { name: string; values: string[] }[] {
  if (!variant?.addons) return [];
  
  return Object.entries(variant.addons)
    .filter(([_, values]) => values && values.length > 0)
    .map(([name, values]) => ({ name, values }));
}

export const CartItemCard = ({
  item,
  onUpdateQuantity,
  onRemoveItem,
}: CartItemCardProps) => {
  if (!item.product || typeof item.product.current_price !== 'number') {
    console.error('CartItemCard: Item inválido', item);
    return (
      <div className="flex gap-3 p-3 bg-destructive/10 rounded-lg border-2 border-destructive/30">
        <div className="flex-1">
          <p className="text-sm text-destructive font-medium">
            ⚠️ Item indisponível
          </p>
          <p className="text-xs text-destructive/80">
            Este produto foi removido ou está temporariamente indisponível.
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-2 text-destructive hover:text-destructive/80 hover:bg-destructive/10"
            onClick={() => onRemoveItem(item.product?.id || '', null)}
          >
            <Trash2 className="h-3 w-3 mr-1" />
            Remover
          </Button>
        </div>
      </div>
    );
  }

  // Use consistent key generation for variant matching
  const variantKey = getVariantKey(item.variant);
  const minQty = item.product.minimum_order_quantity || 1;
  const hasInsufficientQty = item.quantity < minQty;
  
  // Get image - variant image takes priority
  const itemImage = item.variant?.image_url || item.product.product_images?.[0]?.image_url;
  
  // Calculate price with variant adjustment and promo
  const basePrice = item.product.current_price;
  const priceAdjustment = item.variant?.price_adjustment || 0;
  const promoDiscount = item.variant?.promo_discount || 0;
  
  // Calculate display price considering absolute mode and promo
  let displayPrice: number;
  if (item.variant?.absolute_price !== null && item.variant?.absolute_price !== undefined) {
    const otherAdjustments = priceAdjustment - (item.variant.absolute_price - basePrice);
    displayPrice = item.variant.absolute_price + otherAdjustments - promoDiscount;
  } else {
    displayPrice = basePrice + priceAdjustment - promoDiscount;
  }
  
  const totalPrice = displayPrice * item.quantity;
  
  // Get variant display info
  const variantDisplay = formatVariantAttributes(item.variant);
  const variantSku = item.variant?.sku;
  
  // Stock info for variant
  const variantStock = item.variant?.stock_quantity;
  const isLowStock = variantStock !== null && variantStock !== undefined && variantStock <= 5;

  return (
    <div 
      className={`flex gap-3 sm:gap-4 p-3 sm:p-4 bg-card rounded-lg border-2 transition-colors ${
        hasInsufficientQty 
          ? 'border-orange-400 bg-orange-50/30' 
          : 'border-border hover:border-primary/20'
      }`}
    >
      {/* Product Image - Responsive sizing */}
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-md overflow-hidden bg-muted flex-shrink-0">
        {itemImage ? (
          <img
            src={itemImage}
            alt={item.product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-muted" />
        )}
      </div>

      {/* Product Details */}
      <div className="flex-1 min-w-0 space-y-1">
        {/* Product Name */}
        <h4 className="font-semibold text-sm leading-tight line-clamp-2">
          {item.product.name}
        </h4>
        
        {/* Variant Info */}
        {variantDisplay && (
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
              {variantDisplay}
            </span>
          </div>
        )}
        
        {/* Addons Info */}
        {formatVariantAddons(item.variant).length > 0 && (
          <div className="flex flex-wrap gap-1">
            {formatVariantAddons(item.variant).map(({ name, values }) => (
              <Badge key={name} variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200">
                {name}: {values.join(', ')}
              </Badge>
            ))}
          </div>
        )}
        
        {/* SKU */}
        {variantSku && (
          <p className="text-[10px] text-muted-foreground font-mono">
            SKU: {variantSku}
          </p>
        )}
        
        {/* Price with promo */}
        <div className="flex items-center gap-2 flex-wrap">
          {item.variant?.has_promo && item.variant?.promo_discount && item.variant.promo_discount > 0 ? (
            <>
              <p className="text-sm font-bold text-primary">
                R$ {displayPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </p>
              <span className="text-[10px] text-muted-foreground line-through">
                R$ {(displayPrice + item.variant.promo_discount).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </span>
              <Badge variant="destructive" className="text-[9px] px-1 py-0">
                🔥 {item.variant.promo_percentage ? `-${item.variant.promo_percentage}%` : `-R$${item.variant.promo_discount.toFixed(2)}`}
              </Badge>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-primary">
                R$ {displayPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </p>
              {priceAdjustment > 0 && (
                <span className="text-[10px] text-muted-foreground">
                  (+R$ {priceAdjustment.toLocaleString("pt-BR", { minimumFractionDigits: 2 })})
                </span>
              )}
            </>
          )}
        </div>
        
        {/* Warnings */}
        {hasInsufficientQty && (
          <p className="text-xs text-orange-600 font-medium">
            ⚠️ Mín: {minQty} {minQty === 1 ? 'unidade' : 'unidades'}
          </p>
        )}
        
        {isLowStock && !hasInsufficientQty && (
          <p className="text-xs text-amber-600">
            ⚠️ Restam {variantStock} unidades
          </p>
        )}
        
        {/* Quantity Controls & Total */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1 sm:gap-2">
            <Button
              variant="outline"
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => {
                if (item.quantity <= 1) {
                  onRemoveItem(item.product.id, variantKey);
                } else {
                  onUpdateQuantity(item.product.id, item.quantity - 1, variantKey);
                }
              }}
            >
              <Minus className="h-3 w-3" />
            </Button>
            <span className="text-sm font-medium w-6 sm:w-8 text-center">
              {item.quantity}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1, variantKey)}
            >
              <Plus className="h-3 w-3" />
            </Button>
          </div>
          
          {/* Total & Remove */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold hidden sm:inline">
              R$ {totalPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground hover:text-destructive"
              onClick={() => onRemoveItem(item.product.id, variantKey)}
            >
              <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
