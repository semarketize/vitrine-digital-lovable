import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Share2, Minus, Plus, ShoppingCart, AlertCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useProductVariants } from "@/hooks/use-product-variants";
import { useCart } from "@/contexts/CartContext";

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

  // Fetch variants if product has variants
  const { data: variants } = useQuery({
    queryKey: ["product-variants", product?.id],
    queryFn: async () => {
      if (!product?.has_variants) return [];
      
      const { data, error } = await supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", product.id)
        .eq("is_active", true)
        .order("order_position");

      if (error) throw error;
      return data || [];
    },
    enabled: !!product?.id && product?.has_variants,
  });

  const attributeTypes = product?.variant_attribute_types || [];

  // Use custom hook for variant logic
  const {
    selectedAttributes,
    selectedVariant,
    allAttributesSelected,
    handleAttributeChange,
    resetSelection,
    effectiveAttributeTypes,
  } = useProductVariants({
    productHasVariants: product?.has_variants || false,
    variants,
    attributeTypes,
  });

  // Use effective types (auto-derived from variants if there's inconsistency)
  const displayAttributeTypes = effectiveAttributeTypes || attributeTypes;

  // Reset selections when product changes
  useEffect(() => {
    if (product) {
      setQuantity(minimumQty);
      setSelectedColor(product.colors?.[0] || null);
      resetSelection();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // Calculate final price with variant adjustment
  const finalPrice = currentPrice + (selectedVariant?.price_adjustment || 0);
  const finalOriginalPrice = originalPrice > 0
    ? originalPrice + (selectedVariant?.price_adjustment || 0)
    : null;

  // Check stock availability
  const availableStock = product.has_variants && selectedVariant
    ? selectedVariant.stock_quantity
    : product.stock_quantity;

  const isOutOfStock = availableStock !== null && availableStock <= 0;
  const isLowStock = availableStock !== null && availableStock > 0 && availableStock <= (product.low_stock_threshold || 5);

  const canAddToCart = product.has_variants 
    ? selectedVariant && !isOutOfStock 
    : !isOutOfStock;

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
    if (product.has_variants && !selectedVariant) {
      toast.error("Por favor, selecione todas as opções do produto");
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

    addToCart(
      product,
      quantity,
      selectedVariant
        ? {
            ...selectedVariant,
            attributes: selectedAttributes,
          }
        : undefined
    );
    
    setQuantity(minimumQty);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto border-2">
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
                {finalOriginalPrice && (
                  <div className="flex flex-col items-start gap-1">
                    <span className="text-lg text-slate-400 line-through font-medium">
                      R$ {finalOriginalPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <Badge className="bg-red-500 text-white border-0 shadow-md">
                      🔥 {discount}% OFF
                    </Badge>
                  </div>
                )}
              </div>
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

            {/* Variant Attribute Selectors */}
            {product.has_variants && displayAttributeTypes.length > 0 && (
              <div className="space-y-4">
                {displayAttributeTypes.map((type: any) => {
                  const attributeKey = type.name.toLowerCase();
                  const availableValues = type.values || [];

                  return (
                    <div key={type.name}>
                      <h3 className="font-bold mb-3 text-slate-700">{type.name} *</h3>
                      <div className="flex gap-2 flex-wrap">
                        {availableValues.map((value: string) => {
                          const isSelected = selectedAttributes[attributeKey] === value;
                          
                          // Check if this value is available in any variant
                          const isAvailable = variants?.some((v: any) => {
                            const attrs = v.attributes as Record<string, string>;
                            return attrs[attributeKey] === value && v.is_active;
                          });

                          return (
                            <button
                              key={value}
                              onClick={() => handleAttributeChange(type.name, value)}
                              disabled={!isAvailable}
                              className={`px-4 py-2.5 rounded-lg border-2 font-semibold text-sm transition-all duration-200 ${
                                isSelected
                                  ? "border-blue-500 bg-blue-50 text-blue-700 shadow-md scale-105"
                                  : isAvailable
                                  ? "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                                  : "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
                              }`}
                            >
                              {value}
                              {!isAvailable && " (Indisponível)"}
                            </button>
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
            {product.has_variants && selectedVariant && (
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

            {/* Warning if not all attributes selected */}
            {product.has_variants && !selectedVariant && Object.keys(selectedAttributes).length > 0 && (
              <Alert className="border-orange-200 bg-orange-50">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-orange-700">
                  Selecione todas as opções para continuar
                </AlertDescription>
              </Alert>
            )}

            <div>
              <h3 className="font-bold mb-3 text-slate-700">Quantidade</h3>
              <div className="flex items-center gap-3 bg-slate-50 rounded-lg p-1 w-fit border-2 border-slate-200">
                <Button
                  variant="ghost"
                  size="icon"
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