import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Minus, Plus, Share2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { StoreHeader } from "@/components/store/StoreHeader";
import { CategorySidebar } from "@/components/store/CategorySidebar";
import { SearchModal } from "@/components/store/SearchModal";
import { CartSidebar } from "@/components/store/CartSidebar";
import TrustSeals from "@/components/store/TrustSeals";
import WhatsAppButton from "@/components/store/WhatsAppButton";
import { StockInfo } from "@/components/store/StockInfo";
import { useProductVariants } from "@/hooks/use-product-variants";

const ProductDetails = () => {
  const { slug, productId } = useParams();
  const navigate = useNavigate();
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  
  // UI States for header interactions
  const [searchQuery, setSearchQuery] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);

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
    <>
      <SEOHead title={`${product.name} - ${store?.name}`} description={product.description || ""} />
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        <StoreHeader 
          store={store} 
          cartCount={cartCount} 
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onMenuClick={() => setIsSidebarOpen(true)}
          onCartClick={() => setIsCartOpen(true)}
          onSearchClick={() => setIsSearchModalOpen(true)}
        />
        <main className="container max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
          <TrustSeals store={store} />
          <div className="flex items-center justify-between mb-6">
            <Button variant="ghost" onClick={() => navigate(`/store/${slug}`)} className="flex items-center gap-2"><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Voltar para a loja</span><span className="sm:hidden">Voltar</span></Button>
            <Button variant="ghost" size="icon" onClick={handleShare}><Share2 className="h-5 w-5" /></Button>
          </div>
          <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
            <div className="space-y-4">
              <div className="aspect-square bg-white rounded-lg overflow-hidden border"><img src={currentImage} alt={product.name} className="w-full h-full object-cover" /></div>
              {images.length > 1 && <div className="flex gap-2 overflow-x-auto pb-2">{images.map((img: any, index: number) => <button key={img.id} onClick={() => setSelectedImageIndex(index)} className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 ${selectedImageIndex === index ? "border-slate-900" : "border-slate-200"}`}><img src={img.image_url} alt={`${product.name} ${index + 1}`} className="w-full h-full object-cover" /></button>)}</div>}
            </div>
            <div className="bg-white rounded-lg p-6 space-y-6 h-fit">
              <div><h2 className="text-2xl font-bold">{product.name}</h2>{product.product_categories?.name && <p className="text-sm text-slate-500 mt-1">{product.product_categories.name}</p>}</div>
              <div className="space-y-2"><div className="flex items-center gap-3 flex-wrap"><span className="text-3xl font-bold text-green-600">R$ {finalPrice.toFixed(2)}</span>{finalOriginalPrice && finalOriginalPrice > finalPrice && <div className="flex flex-col items-start gap-1"><span className="text-lg text-slate-400 line-through">R$ {finalOriginalPrice.toFixed(2)}</span><Badge className="bg-red-500 text-white border-0">🔥 {discountPercent}% OFF</Badge></div>}</div>{product.payment_conditions && <p className="text-sm text-green-600 font-semibold">{product.payment_conditions}</p>}</div>
              {product.description && <div><h3 className="font-semibold mb-2">Descrição</h3><p className="text-slate-600 text-sm leading-relaxed">{product.description}</p></div>}
              <StockInfo stockQuantity={availableStock} lowStockThreshold={product.low_stock_threshold || 5} />
              {product.has_variants && attributeTypes.length > 0 && <div className="space-y-4">{attributeTypes.map((attributeType) => { const attributeName = attributeType.name.toLowerCase(); const options = attributeType.values || []; return <div key={attributeName} className="space-y-3"><div className="flex items-center justify-between"><label className="text-sm font-medium capitalize">{attributeType.name}:</label>{selectedAttributes[attributeName] && <span className="text-sm text-slate-600">{selectedAttributes[attributeName]}</span>}</div><div className="flex flex-wrap gap-2">{options.map((option: string) => { const isSelected = selectedAttributes[attributeName] === option; const isAvailable = variants?.some((v: any) => { const attrs = v.attributes as Record<string, string>; return attrs[attributeName] === option && Object.entries(selectedAttributes).filter(([key]) => key !== attributeName).every(([key, value]) => attrs[key] === value) && v.is_active; }); return <button key={option} onClick={() => handleAttributeChange(attributeType.name, option)} disabled={!isAvailable} className={`px-4 py-2 rounded-lg border-2 transition-all ${isSelected ? "border-slate-900 bg-slate-100" : isAvailable ? "border-slate-200 hover:border-slate-300" : "border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed"}`}>{option}</button>; })}</div></div>; })}{product.has_variants && !selectedVariant && <Alert><AlertCircle className="h-4 w-4" /><AlertDescription>Por favor, selecione todas as opções do produto</AlertDescription></Alert>}</div>}
              {!product.has_variants && product.colors && product.colors.length > 0 && <div className="space-y-3"><div className="flex items-center justify-between"><label className="text-sm font-medium">Cor:</label>{selectedColor && <span className="text-sm text-slate-600">{selectedColor}</span>}</div><div className="flex flex-wrap gap-2">{product.colors.map((color: string) => <button key={color} onClick={() => setSelectedColor(color)} className={`px-4 py-2 rounded-lg border-2 transition-all ${selectedColor === color ? "border-slate-900 bg-slate-100" : "border-slate-200 hover:border-slate-300"}`}>{color}</button>)}</div></div>}
              <div className="space-y-3"><div className="flex items-center justify-between"><label className="text-sm font-medium">Quantidade:</label>{minimumQty > 1 && <span className="text-xs text-muted-foreground">Pedido mínimo: {minimumQty} un.</span>}</div><div className="flex items-center gap-3"><Button variant="outline" size="icon" onClick={() => setQuantity(Math.max(minimumQty, quantity - 1))} disabled={quantity <= minimumQty}><Minus className="h-4 w-4" /></Button><span className="text-lg font-semibold w-12 text-center">{quantity}</span><Button variant="outline" size="icon" onClick={() => setQuantity(quantity + 1)} disabled={availableStock !== null && quantity >= availableStock}><Plus className="h-4 w-4" /></Button></div></div>
              <Button className="w-full py-6 text-lg font-semibold" style={{ backgroundColor: primaryColor }} onClick={handleAddToCart} disabled={!canAddToCart}>{isOutOfStock ? "Produto Esgotado" : "Adicionar ao Carrinho"}</Button>
              <div className="pt-4 border-t space-y-2"><p className="text-sm text-slate-600">✓ Entrega em todo o Brasil</p><p className="text-sm text-slate-600">✓ Pagamento seguro</p><p className="text-sm text-slate-600">✓ Atendimento via WhatsApp</p></div>
            </div>
          </div>
        </main>
        
        <CategorySidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          store={store}
          categories={[]}
          selectedCategory={null}
          onSelectCategory={() => {}}
          genderFilters={[]}
          onToggleGender={() => {}}
        />

        <SearchModal
          isOpen={isSearchModalOpen}
          onClose={() => setIsSearchModalOpen(false)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <CartSidebar
          open={isCartOpen}
          onOpenChange={setIsCartOpen}
          items={[]}
          storeId={store?.id}
          storeSlug={slug}
          onUpdateQuantity={() => {}}
          onRemoveItem={() => {}}
          onCheckout={() => {}}
          storeWhatsapp={store?.whatsapp}
        />
        
        <WhatsAppButton storeWhatsapp={store?.whatsapp} storeName={store?.name} />
      </div>
    </>
  );
};

export default ProductDetails;
