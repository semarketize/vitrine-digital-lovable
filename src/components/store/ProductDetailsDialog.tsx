import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Share2, Minus, Plus, ShoppingCart, AlertCircle, Check } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { useCart } from "@/contexts/CartContext";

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
    }
  }, [product?.id, minimumQty]);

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

  // Calculate total price with variant adjustments and addons
  const calculateTotalPrice = () => {
    let total = currentPrice;
    
    // Add prices from regular variants (support both single and multiple selection)
    regularVariants.forEach(variant => {
      const selected = selectedVariants[variant.name];
      if (selected && variant.prices_per_value) {
        if (Array.isArray(selected)) {
          // Multiple selection: sum all selected values
          selected.forEach(value => {
            if (variant.prices_per_value[value]) {
              total += variant.prices_per_value[value];
            }
          });
        } else if (variant.prices_per_value[selected]) {
          // Single selection
          total += variant.prices_per_value[selected];
        }
      }
    });
    
    // Add prices from addons (multiple selection allowed)
    addonVariants.forEach(addon => {
      const selected = selectedAddons[addon.name] || [];
      selected.forEach(value => {
        if (addon.prices_per_value && addon.prices_per_value[value]) {
          total += addon.prices_per_value[value];
        }
      });
    });
    
    return total;
  };

  const finalPrice = calculateTotalPrice();
  const totalAddonPrice = finalPrice - currentPrice;

  // Check if all required variants are selected
  const allRequiredSelected = regularVariants
    .filter(v => v.is_required)
    .every(v => {
      const selected = selectedVariants[v.name];
      // For multiple selection, at least one must be selected
      if (Array.isArray(selected)) {
        return selected.length > 0;
      }
      return !!selected;
    });

  // Check if all required addons are selected (at least one option)
  const allRequiredAddonsSelected = addonVariants
    .filter(v => v.is_required)
    .every(v => (selectedAddons[v.name] || []).length > 0);

  // Check stock availability (simplified - no variant-level stock for new model)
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

  // Handle multiple selection for regular variants with allow_multiple = true
  const handleMultipleVariantChange = (variantName: string, value: string) => {
    setSelectedVariants(prev => {
      const current = prev[variantName];
      
      if (Array.isArray(current)) {
        if (current.includes(value)) {
          // Remove if already selected
          return { ...prev, [variantName]: current.filter(v => v !== value) };
        }
        // Add to selection
        return { ...prev, [variantName]: [...current, value] };
      }
      
      // Initialize as array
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

    // Build variant info for cart - use null ID for new model (no real variant in DB)
    // Generate variant_name from selected values
    const variantNameParts = Object.entries(selectedVariants).map(([k, v]) => {
      if (Array.isArray(v)) {
        return `${k}: ${v.join(', ')}`;
      }
      return `${k}: ${v}`;
    });

    const variantInfo = {
      id: null, // NULL for new model - no real variant exists in database
      attributes: selectedVariants,
      addons: selectedAddons,
      price_adjustment: totalAddonPrice,
      variant_name: variantNameParts.join(' | '),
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
            <div className="aspect-square rounded-lg overflow-hidden bg-muted">
              {product.product_images?.[0] ? (
                <img
                  src={product.product_images[0].image_url}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  Sem imagem
                </div>
              )}
            </div>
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
              {totalAddonPrice > 0 && (
                <p className="text-sm text-muted-foreground mt-1">
                  Preço base: R$ {currentPrice.toFixed(2).replace('.', ',')} + R$ {totalAddonPrice.toFixed(2).replace('.', ',')} em adicionais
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

            {/* Regular Variants (Single or Multiple Selection based on allow_multiple) */}
            {product.has_variants && regularVariants.length > 0 && (
              <div className="space-y-4">
                {regularVariants.map((variant) => {
                  const allowMultiple = variant.allow_multiple;
                  
                  // Helper to check if option is out of stock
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
                    const selected = selectedVariants[variant.name];
                    if (Array.isArray(selected)) {
                      return selected.includes(value);
                    }
                    return selected === value;
                  };

                  // Multiple selection mode - render as checkboxes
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
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={() => !outOfStock && handleMultipleVariantChange(variant.name, value)}
                                  disabled={outOfStock}
                                  className="data-[state=checked]:bg-blue-500 data-[state=checked]:border-blue-500"
                                />
                                <span className={`flex-1 font-medium text-sm ${outOfStock ? "line-through text-slate-400" : ""}`}>
                                  {value}
                                </span>
                                {priceAdjust > 0 && !outOfStock && (
                                  <span className="text-xs text-green-600 font-semibold">
                                    {formatPrice(priceAdjust)}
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

                          return (
                            <button
                              key={value}
                              type="button"
                              onClick={() => !outOfStock && handleVariantChange(variant.name, value)}
                              disabled={outOfStock}
                              className={`px-4 py-2.5 rounded-lg border-2 font-semibold text-sm transition-all duration-200 relative ${
                                outOfStock
                                  ? "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed opacity-60"
                                  : isSelected
                                    ? "border-blue-500 bg-blue-50 text-blue-700 shadow-md scale-105"
                                    : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                              }`}
                            >
                              <span className={outOfStock ? "line-through" : ""}>
                                {value}
                              </span>
                              {priceAdjust > 0 && !outOfStock && (
                                <span className="ml-1 text-xs text-green-600 font-normal">
                                  {formatPrice(priceAdjust)}
                                </span>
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
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Addon Variants (Multiple Selection) */}
            {product.has_variants && addonVariants.length > 0 && (
              <div className="space-y-4 pt-4 border-t">
                <h3 className="font-bold text-slate-700 flex items-center gap-2">
                  <span>🎁</span> Adicionais
                </h3>
                {addonVariants.map((addon) => {
                  // Helper to check if option is out of stock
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
                              {priceAdjust > 0 && !outOfStock && (
                                <span className="text-xs text-green-600 font-semibold">
                                  {formatPrice(priceAdjust)}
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

            {/* Legacy colors support for products without variants */}
            {!product.has_variants && product.colors && product.colors.length > 0 && (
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
