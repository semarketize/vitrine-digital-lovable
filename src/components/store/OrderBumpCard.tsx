import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Check, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

interface OrderBumpProduct {
  id: string;
  name: string;
  current_price: number;
  original_price: number | null;
  discount_active: boolean;
  has_variants: boolean;
  variant_settings: any;
  product_images: { image_url: string }[];
}

interface Variant {
  id: string;
  variant_name: string;
  sku: string | null;
  price_adjustment: number | null;
  stock_quantity: number | null;
  image_url: string | null;
  attributes: Record<string, string>;
}

interface OrderBumpCardProps {
  product: OrderBumpProduct;
  cartProductIds: string[];
  onAddToCart: (product: any, quantity: number, variant?: any) => void;
}

export function OrderBumpCard({ product, cartProductIds, onAddToCart }: OrderBumpCardProps) {
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const isInCart = cartProductIds.includes(product.id);

  // Fetch variants if product has variants
  const { data: variants } = useQuery({
    queryKey: ["product-variants", product.id],
    enabled: product.has_variants,
    queryFn: async () => {
      const { data } = await supabase
        .from("product_variants")
        .select("id, variant_name, sku, price_adjustment, stock_quantity, image_url, attributes")
        .eq("product_id", product.id)
        .eq("is_active", true)
        .order("variant_name");
      
      return (data || []) as Variant[];
    },
  });

  // Extract unique attribute types from variants
  const attributeTypes = variants?.reduce((acc, variant) => {
    if (variant.attributes && typeof variant.attributes === "object") {
      Object.entries(variant.attributes).forEach(([key, value]) => {
        if (!acc[key]) acc[key] = new Set<string>();
        acc[key].add(value as string);
      });
    }
    return acc;
  }, {} as Record<string, Set<string>>) || {};

  const attributeEntries = Object.entries(attributeTypes).map(([name, values]) => ({
    name,
    values: Array.from(values),
  }));

  // Find matching variant when attributes change
  useEffect(() => {
    if (!variants || !product.has_variants) return;
    
    const requiredAttrs = Object.keys(attributeTypes);
    const allSelected = requiredAttrs.every(attr => selectedAttributes[attr]);
    
    if (!allSelected) {
      setSelectedVariant(null);
      return;
    }

    const match = variants.find(v => {
      if (!v.attributes) return false;
      return requiredAttrs.every(attr => 
        v.attributes[attr] === selectedAttributes[attr]
      );
    });

    setSelectedVariant(match || null);
  }, [selectedAttributes, variants, product.has_variants]);

  const handleAdd = async () => {
    if (product.has_variants && !selectedVariant) return;
    
    setIsAdding(true);
    
    // Build product data for cart
    const productData = {
      id: product.id,
      name: product.name,
      current_price: product.current_price,
      image_url: product.product_images?.[0]?.image_url || null,
      product_images: product.product_images,
    };

    const variantData = selectedVariant ? {
      id: selectedVariant.id,
      variant_name: selectedVariant.variant_name,
      sku: selectedVariant.sku,
      price_adjustment: selectedVariant.price_adjustment,
      stock_quantity: selectedVariant.stock_quantity,
      image_url: selectedVariant.image_url,
      attributes: selectedVariant.attributes,
    } : undefined;

    onAddToCart(productData, 1, variantData);
    
    setJustAdded(true);
    setTimeout(() => {
      setIsAdding(false);
      setJustAdded(false);
      setSelectedAttributes({});
      setSelectedVariant(null);
    }, 1500);
  };

  const displayPrice = product.current_price + (selectedVariant?.price_adjustment || 0);
  const hasDiscount = product.discount_active && product.original_price && product.original_price > product.current_price;
  const discountPercent = hasDiscount 
    ? Math.round(((product.original_price! - product.current_price) / product.original_price!) * 100)
    : 0;

  const canAdd = !product.has_variants || selectedVariant !== null;
  const imageUrl = selectedVariant?.image_url || product.product_images?.[0]?.image_url;

  return (
    <div 
      className={`relative flex flex-col p-2.5 rounded-lg border transition-all w-[160px] min-h-[220px] flex-shrink-0 ${
        justAdded 
          ? "bg-green-50 border-green-300 dark:bg-green-950/30" 
          : "bg-card border-border hover:border-primary/30"
      }`}
    >
      {/* Product Image with Badges */}
      <div className="relative aspect-square w-full rounded-md overflow-hidden bg-muted mb-2">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-muted" />
        )}
        
        {/* Discount Badge - inside image */}
        {hasDiscount && (
          <Badge className="absolute top-1 right-1 bg-destructive text-destructive-foreground text-[9px] px-1.5 py-0.5 h-auto">
            -{discountPercent}%
          </Badge>
        )}

        {/* In Cart Badge - inside image */}
        {isInCart && !justAdded && (
          <Badge className="absolute top-1 left-1 bg-green-600 text-white text-[9px] px-1 py-0.5 h-auto">
            <Check className="h-2.5 w-2.5" />
          </Badge>
        )}
      </div>

      {/* Product Name */}
      <h4 className="text-xs font-medium line-clamp-2 leading-tight mb-1">
        {product.name}
      </h4>

      {/* Price */}
      <div className="flex items-center gap-1.5 mb-2">
        {hasDiscount && (
          <span className="text-[10px] text-muted-foreground line-through">
            R$ {product.original_price!.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </span>
        )}
        <span className="text-xs font-bold text-primary">
          R$ {displayPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
        </span>
      </div>

      {/* Spacer + Variant Selectors - pushes button to bottom */}
      <div className="flex-grow flex flex-col justify-end">
        {product.has_variants && attributeEntries.length > 0 && (
          <div className="flex flex-col gap-1 mb-2">
            {attributeEntries.map(({ name, values }) => (
              <Select
                key={name}
                value={selectedAttributes[name] || ""}
                onValueChange={(value) => 
                  setSelectedAttributes(prev => ({ ...prev, [name]: value }))
                }
              >
                <SelectTrigger className="h-6 text-[10px] px-2 w-full">
                  <SelectValue placeholder={name} />
                </SelectTrigger>
                <SelectContent>
                  {values.map((value) => (
                    <SelectItem key={value} value={value} className="text-xs">
                      {value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ))}
          </div>
        )}
      </div>

      {/* Add Button */}
      <Button
        variant={justAdded ? "default" : "outline"}
        size="sm"
        className={`w-full h-7 text-xs transition-all ${
          justAdded 
            ? "bg-green-600 hover:bg-green-600 text-white" 
            : ""
        }`}
        disabled={!canAdd || isAdding || justAdded}
        onClick={handleAdd}
      >
        {isAdding ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : justAdded ? (
          <>
            <Check className="h-3 w-3 mr-1" />
            Adicionado
          </>
        ) : (
          <>
            <Plus className="h-3 w-3 mr-1" />
            Adicionar
          </>
        )}
      </Button>
    </div>
  );
}
