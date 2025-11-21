import { useState, ReactNode } from "react";
import { useParams } from "react-router-dom";
import { StoreHeader } from "./StoreHeader";
import { CategorySidebar } from "./CategorySidebar";
import { SearchModal } from "./SearchModal";
import { CartSidebar } from "./CartSidebar";
import WhatsAppButton from "./WhatsAppButton";
import { OrderSuccessModal } from "./OrderSuccessModal";
import { useCart } from "@/contexts/CartContext";

interface StoreLayoutProps {
  children: ReactNode;
  store: any;
  categories?: any[];
  selectedCategory?: string | null;
  onSelectCategory?: (category: string | null) => void;
  genderFilters?: string[];
  onToggleGender?: (gender: string) => void;
}

export const StoreLayout = ({
  children,
  store,
  categories = [],
  selectedCategory = null,
  onSelectCategory = () => {},
  genderFilters = [],
  onToggleGender = () => {},
}: StoreLayoutProps) => {
  const { slug } = useParams();
  const { cartItems, cartCount, updateQuantity, removeItem } = useCart();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isOrderSuccessOpen, setIsOrderSuccessOpen] = useState(false);
  const [orderData, setOrderData] = useState<any>(null);

  return (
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

      <WhatsAppButton storeWhatsapp={store?.whatsapp} storeName={store?.name} />
    </div>
  );
};
