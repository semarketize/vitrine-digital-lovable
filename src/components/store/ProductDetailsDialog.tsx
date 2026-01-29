import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Share2, Minus, Plus, ShoppingCart, AlertCircle, Check, Tag } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { useCart } from "@/contexts/CartContext";
import { getSkuForSelection, SkuSettings } from "@/lib/skuGenerator";

interface VariantTypeConfig {
  id: string;
  name: string;
  values: string[];
  is_required: boolean;
  allow_multiple: boolean;
  is_addon: boolean;
  price_type: "fixed" | "per_selection";
  prices_per_value: Record<string, number>;
  // Stock control fields
  track_stock?: boolean;
  stock_per_value?: Record<string, number | null>;
  low_stock_threshold?: number;
  // NEW: Price mode
  price_mode?: "adjustment" | "absolute";
  // NEW: Promo
  enable_promo?: boolean;
  promo_type?: "percentage" | "fixed_value";
  promo_per_value?: Record<string, number>;
  // NEW: Images
  enable_images?: boolean;
  images_per_value?: Record<string, string>;
}

interface ProductDetailsDialogProps {
  product: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ProductDetailsDialog = ({ product, open, onOpenChange }: ProductDetailsDialogProps) => {
  const { addToCart } = useCart();
  const minimumQty = product?.minimum_order_quantity || 1;
  const [quantity, setQuantity] = useState(minimumQty);
  const [selectedColor, setSelectedColor] = useState(product?.colors?.[0] || null);
  
  // New state for variant_settings - support both single and multiple selection
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string | string[]>>({});
  const [selectedAddons, setSelectedAddons] = useState<Record<string, string[]>>({});
  
  // State for variant image override
  const [variantImageUrl, setVariantImageUrl] = useState<string | null>(null);

  // Parse variant_settings from product
  const variantSettings: VariantTypeConfig[] = useMemo(() => {
    const settings = product?.variant_settings;
    if (settings && Array.isArray(settings) && settings.length > 0) {
      return settings as VariantTypeConfig[];
    }
    // Fallback to old format
    if (product?.variant_attribute_types && Array.isArray(product.variant_attribute_types)) {
      return product.variant_attribute_types.map((attr: any) => ({
        id: attr.name,
        name: attr.name,
        values: attr.values || [],
        is_required: true,
        allow_multiple: false,
        is_addon: false,
        price_type: "fixed" as const,
        prices_per_value: {},
      }));
    }
    return [];
  }, [product?.variant_settings, product?.variant_attribute_types]);

  // Separate regular variants from addons
  const regularVariants = useMemo(() => variantSettings.filter(v => !v.is_addon), [variantSettings]);
  const addonVariants = useMemo(() => variantSettings.filter(v => v.is_addon), [variantSettings]);

  // Reset selections when product changes
  useEffect(() => {
    if (product) {
      setQuantity(minimumQty);
      setSelectedColor(product.colors?.[0] || null);
      setSelectedVariants({});
      setSelectedAddons({});
      setVariantImageUrl(null);
    }
  }, [product?.id, minimumQty]);

  // Update variant image when selection changes
  useEffect(() => {
    let newImageUrl: string | null = null;
    
    for (const variant of regularVariants) {
      if (variant.enable_images && variant.images_per_value) {
        const selected = selectedVariants[variant.name];
        if (selected && !Array.isArray(selected) && variant.images_per_value[selected]) {
          newImageUrl = variant.images_per_value[selected];
          break;
        }
        // For multiple selection, return first selected image
        if (Array.isArray(selected)) {
          for (const value of selected) {
            if (variant.images_per_value[value]) {
              newImageUrl = variant.images_per_value[value];
              break;
            }
          }
          if (newImageUrl) break;
        }
      }
    }
    
    setVariantImageUrl(newImageUrl);
  }, [selectedVariants, regularVariants]);

  if (!product) return null;

  // VALIDAÇÃO CRÍTICA
  if (typeof product.current_price !== 'number' || isNaN(product.current_price)) {
    console.error('ProductDetailsDialog: Preço inválido', product);
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Erro ao carregar produto. Por favor, atualize a página.
            </AlertDescription>
          </Alert>
        </DialogContent>
      </Dialog>
    );
  }

  // Valores seguros
  const currentPrice = product.current_price ?? 0;
  const originalPrice = product.original_price ?? 0;

  const discount = originalPrice > 0 && originalPrice > currentPrice
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : 0;

  // Calculate price for a specific option (handles absolute mode)
  const getOptionPrice = (variant: VariantTypeConfig, value: string) => {
    const priceMode = variant.price_mode || "adjustment";
    const valuePrice = variant.prices_per_value?.[value] || 0;
    
    if (priceMode === "absolute" && valuePrice > 0) {
      return valuePrice; // Return absolute price
    }
    return currentPrice + valuePrice; // Return base + adjustment
  };

  // Calculate discounted price for a specific option
  const getOptionDiscountedPrice = (variant: VariantTypeConfig, value: string) => {
    if (!variant.enable_promo) return null;
    const promoValue = variant.promo_per_value?.[value] || 0;
    if (promoValue <= 0) return null;

    const price = getOptionPrice(variant, value);
    const promoType = variant.promo_type || "percentage";
    
    if (promoType === "percentage") {
      return price * (1 - promoValue / 100);
    }
    return Math.max(0, price - promoValue);
  };

  // Check if option has active promo
  const hasOptionPromo = (variant: VariantTypeConfig, value: string) => {
    if (!variant.enable_promo) return false;
    const promoValue = variant.promo_per_value?.[value] || 0;
    return promoValue > 0;
  };

  // Calculate total price with variant adjustments, addons, and promos
  const calculateTotalPrice = () => {
    let total = currentPrice;
    let totalPromoDiscount = 0;
    let hasAbsolutePrice = false;
    let absolutePrice = 0;
    
    // Process regular variants
    regularVariants.forEach(variant => {
      const selected = selectedVariants[variant.name];
      if (!selected) return;

      const priceMode = variant.price_mode || "adjustment";
      const selectedValues = Array.isArray(selected) ? selected : [selected];

      selectedValues.forEach(value => {
        const valuePrice = variant.prices_per_value?.[value] || 0;
        
        if (priceMode === "absolute" && valuePrice > 0) {
          // Absolute mode
          if (!hasAbsolutePrice) {
            absolutePrice = valuePrice;
            hasAbsolutePrice = true;
          } else {
            absolutePrice = Math.max(absolutePrice, valuePrice);
          }
        } else {
          // Adjustment mode
          total += valuePrice;
        }

        // Apply promotional discount
        if (variant.enable_promo && variant.promo_per_value?.[value]) {
          const promoValue = variant.promo_per_value[value];
          const promoType = variant.promo_type || "percentage";
          const priceForDiscount = priceMode === "absolute" ? valuePrice : (currentPrice + valuePrice);
          
          if (promoType === "percentage") {
            totalPromoDiscount += priceForDiscount * (promoValue / 100);
          } else {
            totalPromoDiscount += promoValue;
          }
        }
      });
    });
    
    // Process addons (always adjustment mode)
    addonVariants.forEach(addon => {
      const selected = selectedAddons[addon.name] || [];
      selected.forEach(value => {
        const valuePrice = addon.prices_per_value?.[value] || 0;
        total += valuePrice;

        // Apply promo for addons too
        if (addon.enable_promo && addon.promo_per_value?.[value]) {
          const promoValue = addon.promo_per_value[value];
          const promoType = addon.promo_type || "percentage";
          
          if (promoType === "percentage") {
            totalPromoDiscount += valuePrice * (promoValue / 100);
          } else {
            totalPromoDiscount += promoValue;
          }
        }
      });
    });

    // Calculate final price
    if (hasAbsolutePrice) {
      // Use absolute price as base, add other adjustments
      const adjustmentsOnly = total - currentPrice;
      return absolutePrice + adjustmentsOnly - totalPromoDiscount;
    }
    
    return total - totalPromoDiscount;
  };

  const finalPrice = calculateTotalPrice();
  const totalAddonPrice = finalPrice - currentPrice;

  // Check if all required variants are selected
  const allRequiredSelected = regularVariants
    .filter(v => v.is_required)
    .every(v => {
      const selected = selectedVariants[v.name];
      if (Array.isArray(selected)) {
        return selected.length > 0;
      }
      return !!selected;
    });

  // Check if all required addons are selected
  const allRequiredAddonsSelected = addonVariants
    .filter(v => v.is_required)
    .every(v => (selectedAddons[v.name] || []).length > 0);

  // Stock availability
  const availableStock = product.stock_quantity;
  const isOutOfStock = availableStock !== null && availableStock <= 0;
  const isLowStock = availableStock !== null && availableStock > 0 && availableStock <= (product.low_stock_threshold || 5);

  const canAddToCart = product.has_variants 
    ? allRequiredSelected && allRequiredAddonsSelected && !isOutOfStock 
    : !isOutOfStock;

  // Handle single selection for regular variants
  const handleVariantChange = (variantName: string, value: string) => {
    setSelectedVariants(prev => ({
      ...prev,
      [variantName]: value,
    }));
  };

  // Handle multiple selection
  const handleMultipleVariantChange = (variantName: string, value: string) => {
    setSelectedVariants(prev => {
      const current = prev[variantName];
      
      if (Array.isArray(current)) {
        if (current.includes(value)) {
          return { ...prev, [variantName]: current.filter(v => v !== value) };
        }
        return { ...prev, [variantName]: [...current, value] };
      }
      
      return { ...prev, [variantName]: [value] };
    });
  };

  const handleAddonToggle = (addonName: string, value: string) => {
    setSelectedAddons(prev => {
      const current = prev[addonName] || [];
      if (current.includes(value)) {
        return { ...prev, [addonName]: current.filter(v => v !== value) };
      }
      return { ...prev, [addonName]: [...current, value] };
    });
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: product.description,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copiado para a área de transferência!");
    }
  };

  const handleAddToCart = () => {
    if (product.has_variants && !allRequiredSelected) {
      const missing = regularVariants
        .filter(v => v.is_required && !selectedVariants[v.name])
        .map(v => v.name);
      toast.error(`Selecione: ${missing.join(', ')}`);
      return;
    }

    if (product.has_variants && !allRequiredAddonsSelected) {
      const missingAddons = addonVariants
        .filter(v => v.is_required && !(selectedAddons[v.name]?.length > 0))
        .map(v => v.name);
      toast.error(`Selecione ao menos uma opção de: ${missingAddons.join(', ')}`);
      return;
    }

    if (isOutOfStock) {
      toast.error("Produto sem estoque");
      return;
    }

    if (availableStock !== null && quantity > availableStock) {
      toast.error(`Apenas ${availableStock} unidades disponíveis`);
      return;
    }

    // Build variant info for cart
    const variantNameParts = Object.entries(selectedVariants).map(([k, v]) => {
      if (Array.isArray(v)) {
        return `${k}: ${v.join(', ')}`;
      }
      return `${k}: ${v}`;
    });

    // Calculate promo info for cart
    let promoDiscount = 0;
    let promoPercentage: number | null = null;
    let hasPromo = false;
    let absolutePrice: number | null = null;

    regularVariants.forEach(variant => {
      const selected = selectedVariants[variant.name];
      if (!selected) return;
      
      const selectedValues = Array.isArray(selected) ? selected : [selected];
      const priceMode = variant.price_mode || "adjustment";
      
      selectedValues.forEach(value => {
        const valuePrice = variant.prices_per_value?.[value] || 0;
        
        if (priceMode === "absolute" && valuePrice > 0) {
          absolutePrice = absolutePrice === null ? valuePrice : Math.max(absolutePrice, valuePrice);
        }
        
        if (variant.enable_promo && variant.promo_per_value?.[value]) {
          const promoValue = variant.promo_per_value[value];
          const promoType = variant.promo_type || "percentage";
          const priceForDiscount = priceMode === "absolute" ? valuePrice : (currentPrice + valuePrice);
          
          if (promoType === "percentage") {
            promoDiscount += priceForDiscount * (promoValue / 100);
            if (!promoPercentage) promoPercentage = promoValue;
          } else {
            promoDiscount += promoValue;
          }
          hasPromo = true;
        }
      });
    });

    // Get SKU for selected combination
    const skuSettings = product?.sku_settings as unknown as SkuSettings | null;
    const selectedSku = skuSettings?.enable_sku 
      ? getSkuForSelection(selectedVariants, skuSettings) 
      : null;

    const variantInfo = {
      id: null,
      attributes: selectedVariants,
      addons: selectedAddons,
      price_adjustment: finalPrice - currentPrice + promoDiscount, // Add back promo to get raw adjustment
      variant_name: variantNameParts.join(' | '),
      // Promo information
      promo_discount: promoDiscount,
      promo_percentage: promoPercentage,
      has_promo: hasPromo,
      absolute_price: absolutePrice,
      image_url: variantImageUrl,
      // SKU for the selected combination
      sku: selectedSku,
    };

    addToCart(
      product,
      quantity,
      product.has_variants ? variantInfo : undefined
    );
    
    setQuantity(minimumQty);
    onOpenChange(false);
  };

  const formatPrice = (price: number) => {
    return price > 0 ? `+R$ ${price.toFixed(2).replace('.', ',')}` : '';
  };

  const formatAbsolutePrice = (price: number) => {
    return `R$ ${price.toFixed(2).replace('.', ',')}`;
  };

  // Get the image to display (variant image takes priority)
  const displayImage = variantImageUrl || product.product_images?.[0]?.image_url;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto border-2">
        <VisuallyHidden>
          <DialogTitle>{product.name}</DialogTitle>
          <DialogDescription>Detalhes do produto {product.name}</DialogDescription>
        </VisuallyHidden>
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500" />
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="aspect-square rounded-lg overflow-hidden bg-muted relative">
              {displayImage ? (
                <img
                  src={displayImage}
                  alt={product.name}
                  className="w-full h-full object-cover transition-all duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  Sem imagem
                </div>
              )}
              {variantImageUrl && (
                <Badge className="absolute bottom-2 left-2 bg-purple-500 text-white text-xs">
                  Imagem da variação
                </Badge>
              )}
            </div>
            
            {/* Thumbnail gallery */}
            {product.product_images?.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {product.product_images.map((img: any, idx: number) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setVariantImageUrl(null)} // Reset to default
                    className={`flex-shrink-0 w-16 h-16 rounded border-2 overflow-hidden transition-all ${
                      !variantImageUrl && idx === 0
                        ? 'border-primary scale-105'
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

          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-4 text-slate-900">{product.name}</h2>
              <div className="flex items-center gap-4 flex-wrap">
                <div className="text-4xl font-bold text-green-600 flex items-center gap-1">
                  <span className="text-xl">R$</span>
                  {finalPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                {originalPrice > 0 && originalPrice > currentPrice && (
                  <div className="flex flex-col items-start gap-1">
                    <span className="text-lg text-slate-400 line-through font-medium">
                      R$ {originalPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <Badge className="bg-red-500 text-white border-0 shadow-md">
                      🔥 {discount}% OFF
                    </Badge>
                  </div>
                )}
              </div>
              {totalAddonPrice !== 0 && (
                <p className="text-sm text-muted-foreground mt-1">
                  {totalAddonPrice > 0 
                    ? `Preço base: R$ ${currentPrice.toFixed(2).replace('.', ',')} + R$ ${totalAddonPrice.toFixed(2).replace('.', ',')} em adicionais`
                    : `Inclui desconto promocional`
                  }
                </p>
              )}
              {product.payment_conditions && (
                <p className="text-sm text-green-600 mt-3 font-semibold">{product.payment_conditions}</p>
              )}
            </div>

            {product.description && (
              <div>
                <h3 className="font-semibold mb-2">Descrição</h3>
                <p className="text-muted-foreground whitespace-pre-wrap">
                  {product.description}
                </p>
              </div>
            )}

            {/* Regular Variants */}
            {product.has_variants && regularVariants.length > 0 && (
              <div className="space-y-4">
                {regularVariants.map((variant) => {
                  const allowMultiple = variant.allow_multiple;
                  const priceMode = variant.price_mode || "adjustment";
                  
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

                  const isValueSelected = (value: string) => {
                    const selected = selectedVariants[variant.name];
                    if (Array.isArray(selected)) {
                      return selected.includes(value);
                    }
                    return selected === value;
                  };

                  // Multiple selection mode
                  if (allowMultiple) {
                    return (
                      <div key={variant.id || variant.name}>
                        <h3 className="font-bold mb-3 text-slate-700 flex items-center gap-1">
                          {variant.name}
                          {variant.is_required && <span className="text-red-500">*</span>}
                          {!variant.is_required && <span className="text-xs font-normal text-muted-foreground">(opcional)</span>}
                          <span className="text-xs font-normal text-muted-foreground ml-1">
                            (escolha quantos quiser)
                          </span>
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          {variant.values.map((value) => {
                            const isSelected = isValueSelected(value);
                            const priceAdjust = variant.prices_per_value?.[value] || 0;
                            const outOfStock = isOptionOutOfStock(value);
                            const lowStock = isOptionLowStock(value);
                            const stock = getOptionStock(value);
                            const hasPromo = hasOptionPromo(variant, value);
                            const discountedPrice = getOptionDiscountedPrice(variant, value);
                            const hasImage = variant.enable_images && variant.images_per_value?.[value];

                            return (
                              <label
                                key={value}
                                className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all relative ${
                                  outOfStock
                                    ? "border-slate-200 bg-slate-100 cursor-not-allowed opacity-60"
                                    : isSelected
                                      ? "border-blue-500 bg-blue-50 cursor-pointer"
                                      : "border-slate-200 hover:border-blue-300 cursor-pointer"
                                }`}
                              >
                                {hasImage && (
                                  <img 
                                    src={variant.images_per_value![value]} 
                                    alt={value}
                                    className="w-8 h-8 rounded object-cover border"
                                  />
                                )}
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={() => !outOfStock && handleMultipleVariantChange(variant.name, value)}
                                  disabled={outOfStock}
                                  className="data-[state=checked]:bg-blue-500 data-[state=checked]:border-blue-500"
                                />
                                <span className={`flex-1 font-medium text-sm ${outOfStock ? "line-through text-slate-400" : ""}`}>
                                  {value}
                                </span>
                                {/* Price display */}
                                {!outOfStock && (
                                  <div className="flex flex-col items-end gap-0.5">
                                    {hasPromo && discountedPrice !== null ? (
                                      <>
                                        <span className="text-xs text-slate-400 line-through">
                                          {priceMode === "absolute" 
                                            ? formatAbsolutePrice(priceAdjust)
                                            : priceAdjust > 0 ? formatPrice(priceAdjust) : ''
                                          }
                                        </span>
                                        <span className="text-xs text-red-600 font-semibold flex items-center gap-1">
                                          <Tag className="h-3 w-3" />
                                          {priceMode === "absolute"
                                            ? formatAbsolutePrice(discountedPrice)
                                            : `+R$ ${(discountedPrice - currentPrice).toFixed(2).replace('.', ',')}`
                                          }
                                        </span>
                                      </>
                                    ) : (
                                      priceAdjust > 0 && (
                                        <span className="text-xs text-green-600 font-semibold">
                                          {priceMode === "absolute" 
                                            ? formatAbsolutePrice(priceAdjust)
                                            : formatPrice(priceAdjust)
                                          }
                                        </span>
                                      )
                                    )}
                                  </div>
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
                                {hasPromo && !outOfStock && (
                                  <Badge variant="destructive" className="absolute -top-2 -right-2 text-[9px] px-1 py-0">
                                    🔥 {variant.promo_type === "percentage" 
                                      ? `-${variant.promo_per_value?.[value]}%`
                                      : `-R$${variant.promo_per_value?.[value]}`
                                    }
                                  </Badge>
                                )}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  // Single selection mode
                  return (
                    <div key={variant.id || variant.name}>
                      <h3 className="font-bold mb-3 text-slate-700 flex items-center gap-1">
                        {variant.name}
                        {variant.is_required && <span className="text-red-500">*</span>}
                        {!variant.is_required && <span className="text-xs font-normal text-muted-foreground">(opcional)</span>}
                      </h3>
                      <div className="flex gap-2 flex-wrap">
                        {variant.values.map((value) => {
                          const isSelected = isValueSelected(value);
                          const priceAdjust = variant.prices_per_value?.[value] || 0;
                          const outOfStock = isOptionOutOfStock(value);
                          const lowStock = isOptionLowStock(value);
                          const stock = getOptionStock(value);
                          const hasPromo = hasOptionPromo(variant, value);
                          const discountedPrice = getOptionDiscountedPrice(variant, value);
                          const hasImage = variant.enable_images && variant.images_per_value?.[value];

                          return (
                            <button
                              key={value}
                              type="button"
                              onClick={() => !outOfStock && handleVariantChange(variant.name, value)}
                              disabled={outOfStock}
                              className={`px-4 py-2.5 rounded-lg border-2 font-semibold text-sm transition-all duration-200 relative flex items-center gap-2 ${
                                outOfStock
                                  ? "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed opacity-60"
                                  : isSelected
                                    ? "border-blue-500 bg-blue-50 text-blue-700 shadow-md scale-105"
                                    : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                              }`}
                            >
                              {hasImage && (
                                <img 
                                  src={variant.images_per_value![value]} 
                                  alt={value}
                                  className="w-6 h-6 rounded object-cover"
                                />
                              )}
                              <span className={outOfStock ? "line-through" : ""}>
                                {value}
                              </span>
                              {/* Price display */}
                              {!outOfStock && (
                                <>
                                  {hasPromo && discountedPrice !== null ? (
                                    <span className="flex items-center gap-1">
                                      <span className="text-xs text-slate-400 line-through">
                                        {priceMode === "absolute" 
                                          ? formatAbsolutePrice(priceAdjust)
                                          : priceAdjust > 0 ? formatPrice(priceAdjust) : ''
                                        }
                                      </span>
                                      <span className="text-xs text-red-600 font-normal">
                                        {priceMode === "absolute"
                                          ? formatAbsolutePrice(discountedPrice)
                                          : `+R$ ${(discountedPrice - currentPrice).toFixed(2).replace('.', ',')}`
                                        }
                                      </span>
                                    </span>
                                  ) : (
                                    priceAdjust > 0 && (
                                      <span className="ml-1 text-xs text-green-600 font-normal">
                                        {priceMode === "absolute" 
                                          ? formatAbsolutePrice(priceAdjust)
                                          : formatPrice(priceAdjust)
                                        }
                                      </span>
                                    )
                                  )}
                                </>
                              )}
                              {outOfStock && (
                                <Badge variant="destructive" className="absolute -top-2 -right-2 text-[9px] px-1 py-0">
                                  Esgotado
                                </Badge>
                              )}
                              {lowStock && !outOfStock && stock !== null && (
                                <Badge variant="secondary" className="absolute -top-2 -right-2 text-[9px] px-1 py-0 bg-yellow-100 text-yellow-800">
                                  Últimas {stock}
                                </Badge>
                              )}
                              {hasPromo && !outOfStock && (
                                <Badge variant="destructive" className="absolute -top-2 left-1/2 -translate-x-1/2 text-[9px] px-1 py-0">
                                  🔥 {variant.promo_type === "percentage" 
                                    ? `-${variant.promo_per_value?.[value]}%`
                                    : `-R$${variant.promo_per_value?.[value]}`
                                  }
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

            {/* Addon Variants */}
            {product.has_variants && addonVariants.length > 0 && (
              <div className="space-y-4 pt-4 border-t">
                <h3 className="font-bold text-slate-700 flex items-center gap-2">
                  <span>🎁</span> Adicionais
                </h3>
                {addonVariants.map((addon) => {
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
                      <p className="text-sm font-medium text-slate-600 flex items-center gap-1">
                        {addon.name}
                        {addon.is_required && <span className="text-red-500">*</span>}
                        <span className="text-xs font-normal text-muted-foreground ml-1">
                          (escolha quantos quiser)
                        </span>
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {addon.values.map((value) => {
                          const isSelected = (selectedAddons[addon.name] || []).includes(value);
                          const priceAdjust = addon.prices_per_value?.[value] || 0;
                          const outOfStock = isOptionOutOfStock(value);
                          const lowStock = isOptionLowStock(value);
                          const stock = getOptionStock(value);
                          const hasPromo = hasOptionPromo(addon, value);
                          const discountedPrice = getOptionDiscountedPrice(addon, value);

                          return (
                            <label
                              key={value}
                              className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all relative ${
                                outOfStock
                                  ? "border-slate-200 bg-slate-100 cursor-not-allowed opacity-60"
                                  : isSelected
                                    ? "border-amber-500 bg-amber-50 cursor-pointer"
                                    : "border-slate-200 hover:border-amber-300 cursor-pointer"
                              }`}
                            >
                              <Checkbox
                                checked={isSelected}
                                onCheckedChange={() => !outOfStock && handleAddonToggle(addon.name, value)}
                                disabled={outOfStock}
                                className="data-[state=checked]:bg-amber-500 data-[state=checked]:border-amber-500"
                              />
                              <span className={`flex-1 font-medium text-sm ${outOfStock ? "line-through text-slate-400" : ""}`}>
                                {value}
                              </span>
                              {!outOfStock && (
                                <div className="flex flex-col items-end gap-0.5">
                                  {hasPromo && discountedPrice !== null ? (
                                    <>
                                      <span className="text-xs text-slate-400 line-through">
                                        {formatPrice(priceAdjust)}
                                      </span>
                                      <span className="text-xs text-red-600 font-semibold">
                                        +R$ {(discountedPrice - currentPrice).toFixed(2).replace('.', ',')}
                                      </span>
                                    </>
                                  ) : (
                                    priceAdjust > 0 && (
                                      <span className="text-xs text-green-600 font-semibold">
                                        {formatPrice(priceAdjust)}
                                      </span>
                                    )
                                  )}
                                </div>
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
                              {hasPromo && !outOfStock && (
                                <Badge variant="destructive" className="absolute -top-2 -right-2 text-[9px] px-1 py-0">
                                  🔥 {addon.promo_type === "percentage" 
                                    ? `-${addon.promo_per_value?.[value]}%`
                                    : `-R$${addon.promo_per_value?.[value]}`
                                  }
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

            {/* Legacy colors support */}
            {!product.has_variants && Array.isArray(product.colors) && product.colors.length > 0 && (
              <div>
                <h3 className="font-bold mb-3 text-slate-700">Cores Disponíveis</h3>
                <div className="flex gap-2 flex-wrap">
                  {product.colors.map((color: string) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`px-4 py-2.5 rounded-lg border-2 font-semibold text-sm transition-all duration-200 ${
                        selectedColor === color
                          ? "border-blue-500 bg-blue-50 text-blue-700 shadow-md scale-105"
                          : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Stock Status Alert */}
            {availableStock !== null && (
              <Alert className={isOutOfStock ? "border-red-200 bg-red-50" : isLowStock ? "border-yellow-200 bg-yellow-50" : "border-green-200 bg-green-50"}>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {isOutOfStock ? (
                    <span className="text-red-700 font-semibold">Produto esgotado</span>
                  ) : isLowStock ? (
                    <span className="text-yellow-700 font-semibold">Últimas {availableStock} unidades!</span>
                  ) : (
                    <span className="text-green-700 font-semibold">{availableStock} unidades disponíveis</span>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {/* Warning if not all required selected */}
            {product.has_variants && (!allRequiredSelected || !allRequiredAddonsSelected) && (
              <Alert className="border-orange-200 bg-orange-50">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-orange-700">
                  {!allRequiredSelected && "Selecione as opções obrigatórias (*) para continuar"}
                  {allRequiredSelected && !allRequiredAddonsSelected && "Selecione ao menos uma opção de cada adicional obrigatório (*)"}
                </AlertDescription>
              </Alert>
            )}

            <div>
              <h3 className="font-bold mb-3 text-slate-700">Quantidade</h3>
              <div className="flex items-center gap-3 bg-slate-50 rounded-lg p-1 w-fit border-2 border-slate-200">
                <Button
                  variant="ghost"
                  size="icon"
                  type="button"
                  onClick={() => setQuantity(Math.max(minimumQty, quantity - 1))}
                  disabled={quantity <= minimumQty}
                  className="rounded-md hover:bg-white"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center font-bold text-lg">{quantity}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  type="button"
                  onClick={() => setQuantity(quantity + 1)}
                  className="rounded-md hover:bg-white"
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

            <div className="flex gap-3">
              <Button 
                className="flex-1 h-14 text-lg font-bold shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-0.5" 
                size="lg" 
                onClick={handleAddToCart}
                disabled={!canAddToCart}
              >
                <ShoppingCart className="mr-2 h-6 w-6" />
                {isOutOfStock ? "Produto Esgotado" : "Adicionar ao Carrinho"}
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                onClick={handleShare}
                className="h-14 px-5 border-2 hover:bg-slate-50"
              >
                <Share2 className="h-5 w-5" />
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t-2 border-slate-100">
              <div className="text-center p-3 rounded-lg bg-green-50 border border-green-100">
                <div className="text-3xl mb-2">🚚</div>
                <div className="text-xs font-bold text-green-700">Entrega Rápida</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-blue-50 border border-blue-100">
                <div className="text-3xl mb-2">✅</div>
                <div className="text-xs font-bold text-blue-700">Garantia de Qualidade</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-purple-50 border border-purple-100">
                <div className="text-3xl mb-2">💬</div>
                <div className="text-xs font-bold text-purple-700">Atendimento Especializado</div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};