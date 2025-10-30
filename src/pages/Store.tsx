import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { LoadingProductCard } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Package } from "lucide-react";
import StoreBanner from "@/components/store/StoreBanner";
import TrustSeals from "@/components/store/TrustSeals";
import WhatsAppButton from "@/components/store/WhatsAppButton";
import { ProductDetailsDialog } from "@/components/store/ProductDetailsDialog";
import { CartSidebar } from "@/components/store/CartSidebar";
import { OrderConfirmationDialog } from "@/components/store/OrderConfirmationDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Search } from "lucide-react";
import { toast } from "sonner";

const Store = () => {
  const { slug } = useParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [isOrderConfirmOpen, setIsOrderConfirmOpen] = useState(false);
  const [orderData, setOrderData] = useState<any>(null);

  const { data: store, isLoading: isLoadingStore } = useQuery({
    queryKey: ["store", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const { data: products, isLoading: isLoadingProducts } = useQuery({
    queryKey: ["store-products", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(*), product_categories(*)")
        .eq("store_id", store!.id)
        .eq("is_active", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const handleAddToCart = (product: any, quantity: number) => {
    const existing = cartItems.find((item) => item.product.id === product.id);
    if (existing) {
      setCartItems(cartItems.map((item) =>
        item.product.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
      ));
    } else {
      setCartItems([...cartItems, { product, quantity }]);
    }
    toast.success("Produto adicionado ao carrinho!");
    setSelectedProduct(null);
  };

  const filteredProducts = products?.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={store?.name || "Loja"}
        description={`Confira os produtos de ${store?.name || "nossa loja"}. Compre online com entrega rápida e segura.`}
        image={store?.logo_url}
        type="website"
      />
      <header className="sticky top-0 z-50 bg-background border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {store?.logo_url && <img src={store.logo_url} alt={store.name} className="h-10 w-auto" />}
            <h1 className="text-xl font-bold">{store?.name}</h1>
          </div>
          <div className="flex-1 max-w-md relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar produtos..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
          </div>
          <Button variant="outline" size="icon" className="relative" onClick={() => setIsCartOpen(true)}>
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">{cartCount}</span>}
          </Button>
        </div>
      </header>

      <StoreBanner />
      <TrustSeals />

      <section className="py-12 bg-background">
        <div className="container mx-auto px-4">
          {isLoadingProducts ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <LoadingProductCard key={i} />
              ))}
            </div>
          ) : filteredProducts && filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.map((product) => (
              <Card key={product.id} className="overflow-hidden group cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setSelectedProduct(product)}>
                <div className="aspect-square overflow-hidden">
                   <img 
                    src={product.product_images?.[0]?.image_url || ""} 
                    alt={product.name} 
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-semibold mb-2 line-clamp-2">{product.name}</h3>
                  <div className="text-2xl font-bold text-secondary">R$ {product.current_price.toFixed(2)}</div>
                  <Button className="w-full mt-3" onClick={(e) => { e.stopPropagation(); handleAddToCart(product, 1); }}>Adicionar</Button>
                </div>
              </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Package}
              title="Nenhum produto encontrado"
              description={searchQuery ? "Tente ajustar sua busca ou navegar pelas categorias." : "Esta loja ainda não possui produtos cadastrados."}
            />
          )}
        </div>
      </section>

      <WhatsAppButton storeWhatsapp={store?.whatsapp} storeName={store?.name} />
      <ProductDetailsDialog product={selectedProduct} open={!!selectedProduct} onOpenChange={(open) => !open && setSelectedProduct(null)} onAddToCart={handleAddToCart} />
      <CartSidebar open={isCartOpen} onOpenChange={setIsCartOpen} items={cartItems} onUpdateQuantity={(id, q) => setCartItems(cartItems.map(i => i.product.id === id ? {...i, quantity: q} : i))} onRemoveItem={(id) => setCartItems(cartItems.filter(i => i.product.id !== id))} onCheckout={async (data) => { setOrderData(data); setCartItems([]); setIsCartOpen(false); setIsOrderConfirmOpen(true); }} storeWhatsapp={store?.whatsapp} />
      <OrderConfirmationDialog open={isOrderConfirmOpen} onOpenChange={setIsOrderConfirmOpen} orderData={orderData} storeWhatsapp={store?.whatsapp} storeName={store?.name} />
    </div>
  );
};

export default Store;
