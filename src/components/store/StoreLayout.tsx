import { useState, ReactNode, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { StoreHeader } from "./StoreHeader";
import { CategorySidebar } from "./CategorySidebar";
import { SearchModal } from "./SearchModal";
import { CartSidebar } from "./CartSidebar";
import WhatsAppButton from "./WhatsAppButton";
import { OrderSuccessModal } from "./OrderSuccessModal";
import { StoreFooter } from "./StoreFooter";
import { useCart } from "@/contexts/CartContext";

interface StoreLayoutProps {
  children: ReactNode;
  store: any;
  categories?: any[];
  selectedCategory?: string | null;
  onSelectCategory?: (category: string | null) => void;
  genderFilters?: string[];
  onToggleGender?: (gender: string) => void;
  hideHeader?: boolean;
}

export const StoreLayout = ({
  children,
  store,
  categories = [],
  selectedCategory = null,
  onSelectCategory = () => {},
  genderFilters = [],
  onToggleGender = () => {},
  hideHeader = false,
}: StoreLayoutProps) => {
  const { slug } = useParams();
  const { cartItems, cartCount, updateQuantity, removeItem, setCurrentStore, clearCart } = useCart();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isOrderSuccessOpen, setIsOrderSuccessOpen] = useState(false);
  const [orderData, setOrderData] = useState<any>(null);

  // Definir a loja atual quando o componente montar ou a loja mudar
  useEffect(() => {
    if (store?.id) {
      setCurrentStore(store.id);
    }
  }, [store?.id, setCurrentStore]);

  // Fetch social links from marketplace profile
  const { data: marketplaceProfile } = useQuery({
    queryKey: ["marketplace-profile-footer", store?.id],
    enabled: !!store?.id && store?.show_footer !== false,
    queryFn: async () => {
      const { data } = await supabase
        .from("marketplace_store_profiles")
        .select("instagram_url, facebook_url, tiktok_url, website_url")
        .eq("store_id", store!.id)
        .maybeSingle();
      return data;
    },
  });

  // Check if store has active coupons
  const { data: hasCoupons } = useQuery({
    queryKey: ["store-has-coupons-footer", store?.id],
    enabled: !!store?.id && store?.show_footer !== false,
    queryFn: async () => {
      const { count } = await supabase
        .from("discount_coupons")
        .select("*", { count: "exact", head: true })
        .eq("store_id", store!.id)
        .eq("is_active", true);
      return (count || 0) > 0;
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      {!hideHeader && (
        <StoreHeader
          store={store}
          cartCount={cartCount}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onMenuClick={() => setIsSidebarOpen(true)}
          onCartClick={() => setIsCartOpen(true)}
          onSearchClick={() => setIsSearchModalOpen(true)}
        />
      )}

      <CategorySidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        store={store}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        genderFilters={genderFilters}
        onToggleGender={onToggleGender}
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
        items={cartItems}
        storeId={store?.id}
        storeSlug={slug}
        onUpdateQuantity={(id, q, variantId) => updateQuantity(id, q, variantId)}
        onRemoveItem={(id, variantId) => removeItem(id, variantId)}
        onCheckout={async (data) => {
          setOrderData(data);
          setIsCartOpen(false);
          setIsOrderSuccessOpen(true);
          // Limpar o carrinho da loja atual após pedido bem-sucedido
          clearCart();
        }}
        storeWhatsapp={store?.whatsapp}
      />

      <OrderSuccessModal
        open={isOrderSuccessOpen}
        onClose={() => setIsOrderSuccessOpen(false)}
        orderData={orderData}
        store={store}
      />

      {children}

      {/* Store Footer */}
      {store?.show_footer !== false && store && (
        <StoreFooter 
          store={{
            id: store.id,
            name: store.name,
            slug: store.slug,
            logo_url: store.logo_url,
            description: store.description,
            primary_color: store.primary_color,
            whatsapp: store.whatsapp,
            phone: store.phone,
            contact_email: store.contact_email,
            business_hours: store.business_hours as Record<string, { open: string; close: string }> | null,
            cnpj: store.cnpj,
            city: store.city,
            state: store.state,
            payment_methods: store.payment_methods as string[] | null,
            youtube_url: store.youtube_url,
          }}
          socialLinks={marketplaceProfile}
          hasCoupons={hasCoupons}
        />
      )}

      <WhatsAppButton storeWhatsapp={store?.whatsapp} storeName={store?.name} />
    </div>
  );
};
