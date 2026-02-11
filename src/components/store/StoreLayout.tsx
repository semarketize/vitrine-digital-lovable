import { useState, ReactNode, useEffect } from "react";
import { useParams, useSearchParams, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { StoreHeader } from "./StoreHeader";
import { CategorySidebar } from "./CategorySidebar";
import { SearchModal } from "./SearchModal";
import { MobileStoreSearchDrawer } from "./MobileStoreSearchDrawer";
import { CartSidebar } from "./CartSidebar";
import WhatsAppButton from "./WhatsAppButton";
import { OrderSuccessModal } from "./OrderSuccessModal";
import { StoreFooter } from "./StoreFooter";
import { StoreCouponsModal } from "./StoreCouponsModal";
import { FreeShippingBanner } from "./FreeShippingBanner";
import { useCart } from "@/contexts/CartContext";
import { useIsMobile } from "@/hooks/use-mobile";

interface Product {
  id: string;
  name: string;
  current_price: number;
  original_price?: number | null;
  product_images?: { image_url: string }[];
}

interface StoreLayoutProps {
  children: ReactNode;
  store: any;
  categories?: any[];
  selectedCategory?: string | null;
  onSelectCategory?: (category: string | null) => void;
  genderFilters?: string[];
  onToggleGender?: (gender: string) => void;
  hideHeader?: boolean;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  products?: Product[];
  onProductClick?: (product: Product) => void;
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
  searchQuery: externalSearchQuery,
  onSearchChange: externalOnSearchChange,
  products = [],
  onProductClick,
}: StoreLayoutProps) => {
  const { slug } = useParams();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const { cartItems, cartCount, updateQuantity, removeItem, setCurrentStore, clearCart } = useCart();
  const isMobile = useIsMobile();
  
  // Use external state if provided, otherwise use internal state (backward compatibility)
  const [internalSearchQuery, setInternalSearchQuery] = useState("");
  const searchQuery = externalSearchQuery ?? internalSearchQuery;
  const setSearchQuery = externalOnSearchChange ?? setInternalSearchQuery;
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isOrderSuccessOpen, setIsOrderSuccessOpen] = useState(false);
  const [isCouponsModalOpen, setIsCouponsModalOpen] = useState(false);
  const [orderData, setOrderData] = useState<any>(null);

  // Definir a loja atual quando o componente montar ou a loja mudar
  useEffect(() => {
    if (store?.id) {
      setCurrentStore(store.id);
    }
  }, [store?.id, setCurrentStore]);

  // Prefetch About page data when store loads
  useEffect(() => {
    if (store?.slug) {
      queryClient.prefetchQuery({
        queryKey: ["store-about", store.slug],
        queryFn: async () => {
          const { data } = await supabase
            .from("stores_public")
            .select("*")
            .eq("slug", store.slug)
            .maybeSingle();
          return data;
        },
        staleTime: 10 * 60 * 1000,
      });
    }
  }, [store?.slug, queryClient]);

  // Listener para abrir carrinho via toast action
  useEffect(() => {
    const handleOpenCart = () => setIsCartOpen(true);
    window.addEventListener('open-cart', handleOpenCart);
    return () => window.removeEventListener('open-cart', handleOpenCart);
  }, []);

  // Handle URL param to open coupons modal (from footer link)
  useEffect(() => {
    if (searchParams.get("cupons") === "1") {
      setIsCouponsModalOpen(true);
      // Remove the param from URL
      searchParams.delete("cupons");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Auto-open cart after login redirect
  useEffect(() => {
    if (searchParams.get("openCart") === "true") {
      setIsCartOpen(true);
      // Remove the param from URL to prevent reopening on refresh
      searchParams.delete("openCart");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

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

  // Get coupons count for header badge
  const { data: couponsCount = 0 } = useQuery({
    queryKey: ["store-coupons-count", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { count } = await supabase
        .from("discount_coupons")
        .select("*", { count: "exact", head: true })
        .eq("store_id", store!.id)
        .eq("is_active", true)
        .eq("show_on_store", true)
        .or("valid_until.is.null,valid_until.gte.now()");
      return count || 0;
    },
  });

  return (
    <>
      <div 
        className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20"
        style={{ contain: 'layout style' }}
      >
        {/* Free Shipping Banner - Above Header */}
        <FreeShippingBanner 
          threshold={store?.free_shipping_threshold} 
          primaryColor={store?.primary_color} 
        />

        {!hideHeader && (
          <StoreHeader
            store={store}
            storeSlug={slug}
            cartCount={cartCount}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onMenuClick={() => setIsSidebarOpen(true)}
            onCartClick={() => setIsCartOpen(true)}
            onSearchClick={() => setIsSearchModalOpen(true)}
            couponsCount={couponsCount}
            onCouponsClick={() => setIsCouponsModalOpen(true)}
            products={products}
            onProductClick={onProductClick}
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

        {/* Search - Mobile Drawer vs Desktop Modal */}
        {isMobile ? (
          <MobileStoreSearchDrawer
            isOpen={isSearchModalOpen}
            onClose={() => setIsSearchModalOpen(false)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            products={products}
            onProductClick={onProductClick}
          />
        ) : (
          <SearchModal
            isOpen={isSearchModalOpen}
            onClose={() => setIsSearchModalOpen(false)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            products={products}
            onProductClick={onProductClick}
          />
        )}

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

        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "tween", ease: "easeOut", duration: 0.2 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>

        {/* Coupons Modal */}
        {store?.id && (
          <StoreCouponsModal
            open={isCouponsModalOpen}
            onOpenChange={setIsCouponsModalOpen}
            storeId={store.id}
            primaryColor={store.primary_color}
          />
        )}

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
            hasCoupons={couponsCount > 0}
            onCouponsClick={() => setIsCouponsModalOpen(true)}
          />
        )}
      </div>

      {/* WhatsApp Button - Outside container to fix position:fixed */}
      <WhatsAppButton storeWhatsapp={store?.whatsapp} storeName={store?.name} />
    </>
  );
};
