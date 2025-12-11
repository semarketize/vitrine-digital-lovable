import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { toast } from "sonner";

export interface CartVariant {
  id: string;
  variant_name: string;
  sku?: string | null;
  price_adjustment?: number | null;
  stock_quantity?: number | null;
  image_url?: string | null;
  attributes?: Record<string, string>;
}

export interface CartItem {
  product: any;
  quantity: number;
  variant?: CartVariant;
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
    try {
      const saved = localStorage.getItem("cart");
      if (!saved) return [];
      
      const parsed = JSON.parse(saved);
      
      // Filtrar itens inválidos
      const validItems = parsed.filter((item: any) => {
        const isValid = (
          item &&
          item.product &&
          typeof item.product.id === 'string' &&
          typeof item.product.current_price === 'number' &&
          !isNaN(item.product.current_price) &&
          typeof item.quantity === 'number' &&
          item.quantity > 0
        );
        
        if (!isValid) {
          console.warn('Item inválido removido do carrinho:', item);
        }
        
        return isValid;
      });
      
      // Salvar carrinho limpo se houve mudanças
      if (validItems.length !== parsed.length) {
        localStorage.setItem("cart", JSON.stringify(validItems));
      }
      
      return validItems;
    } catch (error) {
      console.error('Erro ao carregar carrinho:', error);
      localStorage.removeItem("cart");
      return [];
    }
  });

  // Limpeza do localStorage corrompido (uma vez)
  useEffect(() => {
    const CART_VERSION = 'v2';
    const lastVersion = localStorage.getItem('cart_version');
    
    if (lastVersion !== CART_VERSION) {
      console.log('Limpando carrinho antigo...');
      localStorage.removeItem('cart');
      localStorage.setItem('cart_version', CART_VERSION);
      setCartItems([]);
    }
  }, []);

  // Sync with localStorage
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = (product: any, quantity: number, variant?: any) => {
    // VALIDAÇÃO CRÍTICA
    if (!product || !product.id || typeof product.current_price !== 'number') {
      console.error('Tentativa de adicionar produto inválido:', product);
      toast.error("Erro: Produto inválido. Atualize a página e tente novamente.");
      return;
    }
    
    if (isNaN(product.current_price) || product.current_price < 0) {
      console.error('Preço inválido:', product.current_price);
      toast.error("Erro: Preço do produto inválido.");
      return;
    }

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
    // Validar item antes de calcular
    if (!item.product || typeof item.product.current_price !== 'number') {
      console.warn('Item inválido no cálculo do total:', item);
      return sum;
    }
    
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
