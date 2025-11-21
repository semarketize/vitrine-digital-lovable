import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SEOHead } from "@/components/SEOHead";
import { ArrowLeft, Minus, Plus, Share2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { StoreLayout } from "@/components/store/StoreLayout";
import TrustSeals from "@/components/store/TrustSeals";
import { StockInfo } from "@/components/store/StockInfo";
import { useProductVariants } from "@/hooks/use-product-variants";
import { useCart } from "@/contexts/CartContext";

const ProductDetails = () => {
  const { slug, productId } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const { data: store } = useQuery({
    queryKey: ["store", slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("stores").select("*").eq("slug", slug).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*, product_images(*), product_categories(*)").eq("id", productId).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: variants } = useQuery({
    queryKey: ["product-variants", product?.id],
    queryFn: async () => {
      if (!product?.has_variants) return [];
      const { data, error } = await supabase.from("product_variants").select("*").eq("product_id", product.id).eq("is_active", true).order("order_position");
      if (error) throw error;
      return data || [];
    },
    enabled: !!product?.id && product?.has_variants,
  });

  const attributeTypes = (product?.variant_attribute_types || []) as Array<{name: string, values: string[]}>;
  const minimumQty = product?.minimum_order_quantity || 1;
  const [quantity, setQuantity] = useState(minimumQty);

  // Use custom hook for variant logic
  const {
    selectedAttributes,
    selectedVariant,
    allAttributesSelected,
    handleAttributeChange,
    resetSelection,
  } = useProductVariants({
    productHasVariants: product?.has_variants || false,
    variants,
    attributeTypes,
  });

  useEffect(() => {
    if (product) {
      setQuantity(minimumQty);
      setSelectedColor(product.colors?.[0] || "");
      resetSelection();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id, minimumQty]);

  const primaryColor = store?.primary_color || "#2563eb";
  const finalPrice = (product?.current_price || 0) + (selectedVariant?.price_adjustment || 0);
  const finalOriginalPrice = product?.original_price ? product.original_price + (selectedVariant?.price_adjustment || 0) : null;
  const availableStock = product?.has_variants && selectedVariant ? selectedVariant.stock_quantity : product?.stock_quantity;
  const isOutOfStock = availableStock !== null && availableStock <= 0;
  const canAddToCart = product?.has_variants ? selectedVariant && !isOutOfStock : !isOutOfStock;

  const handleAddToCart = () => {
    if (!product) return;
    if (product.has_variants && !selectedVariant) { toast.error("Por favor, selecione todas as opções do produto"); return; }
    if (isOutOfStock) { toast.error("Produto sem estoque"); return; }
    if (availableStock !== null && quantity > availableStock) { toast.error(`Apenas ${availableStock} unidades disponíveis`); return; }
    if (!product.has_variants && product.colors && product.colors.length > 0 && !selectedColor) { toast.error("Por favor, selecione uma cor"); return; }
    
    const cartItem = { ...product, selectedColor: product.has_variants ? null : selectedColor, variant: selectedVariant, selectedAttributes, finalPrice, quantity };
    const existingCart = JSON.parse(localStorage.getItem("cart") || "[]");
    const existingItemIndex = existingCart.findIndex((item: any) => item.id === product.id && item.selectedColor === selectedColor && JSON.stringify(item.selectedAttributes) === JSON.stringify(selectedAttributes));
    if (existingItemIndex > -1) { existingCart[existingItemIndex].quantity += quantity; } else { existingCart.push(cartItem); }
    localStorage.setItem("cart", JSON.stringify(existingCart));
    toast.success("Produto adicionado ao carrinho!");
    navigate(`/store/${slug}`);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title: product?.name, text: product?.description, url }); } catch (error) { console.log("Error sharing:", error); } } 
    else { try { await navigator.clipboard.writeText(url); toast.success("Link copiado!"); } catch (error) { toast.error("Erro ao copiar link"); } }
  };

  const discountPercent = finalOriginalPrice && finalOriginalPrice > finalPrice ? Math.round(((finalOriginalPrice - finalPrice) / finalOriginalPrice) * 100) : 0;

  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" /></div>;
  if (!product) return <div className="min-h-screen flex items-center justify-center"><p>Produto não encontrado</p></div>;

  const images = product.product_images || [];
  const currentImage = images[selectedImageIndex]?.image_url || "";
  const cartCount = JSON.parse(localStorage.getItem("cart") || "[]").reduce((sum: number, item: any) => sum + item.quantity, 0);

  return (
    <StoreLayout store={store}>
      <SEOHead title={`${product.name} - ${store?.name}`} description={product.description || ""} />
      
      <main className="container max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
        <TrustSeals store={store} />
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate(`/store/${slug}`)}
            className="flex items-center gap-2 hover:bg-slate-100"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para a loja
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Product images - left side */}
          <div className="space-y-4">
            {/* ... existing image code ... */}
          </div>

          {/* Product info - right side */}
          <div className="space-y-6">
            {/* ... existing product info code ... */}
          </div>
        </div>
      </main>
    </StoreLayout>
  );
};

export default ProductDetails;
