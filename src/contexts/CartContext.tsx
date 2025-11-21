import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { toast } from "sonner";

interface CartItem {
  product: any;
  quantity: number;
  variant?: any;
}

interface CartContextType {
  cartItems: CartItem[];
  cartCount: number;
  cartTotal: number;
  addToCart: (product: any, quantity: number, variant?: any) => void;
  updateQuantity: (productId: string, quantity: number, variantId?: string | null) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem("cart");
    return saved ? JSON.parse(saved) : [];
  });

  // Sync with localStorage
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = (product: any, quantity: number, variant?: any) => {
    setCartItems((prev) => {
      const itemKey = variant ? `${product.id}-${variant.id}` : product.id;
      const existing = prev.find((item) => {
        const existingKey = item.variant 
          ? `${item.product.id}-${item.variant.id}` 
          : item.product.id;
        return existingKey === itemKey;
      });

      if (existing) {
        return prev.map((item) => {
          const existingKey = item.variant 
            ? `${item.product.id}-${item.variant.id}` 
            : item.product.id;
          return existingKey === itemKey
            ? { ...item, quantity: item.quantity + quantity }
            : item;
        });
      }

      return [...prev, { product, quantity, variant }];
    });

    toast.success("Produto adicionado ao carrinho!", {
      position: "bottom-left",
      duration: 2000,
    });
  };

  const updateQuantity = (productId: string, quantity: number, variantId?: string | null) => {
    setCartItems((prev) =>
      prev.map((item) => {
        const matches = variantId
          ? item.product.id === productId && item.variant?.id === variantId
          : item.product.id === productId && !item.variant;
        return matches ? { ...item, quantity } : item;
      })
    );
  };

  const removeItem = (productId: string, variantId?: string | null) => {
    setCartItems((prev) =>
      prev.filter((item) => {
        const matches = variantId
          ? item.product.id === productId && item.variant?.id === variantId
          : item.product.id === productId && !item.variant;
        return !matches;
      })
    );
  };

  const clearCart = () => {
    setCartItems([]);
    localStorage.removeItem("cart");
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  
  const cartTotal = cartItems.reduce((sum, item) => {
    const price = item.product.current_price + (item.variant?.price_adjustment || 0);
    return sum + price * item.quantity;
  }, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        cartTotal,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
