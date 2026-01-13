import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo } from "react";
import { toast } from "sonner";

export interface CartVariant {
  id: string | null; // Can be null for new variant model
  variant_name: string;
  sku?: string | null;
  price_adjustment?: number | null;
  stock_quantity?: number | null;
  image_url?: string | null;
  // Support both single selection (string) and multiple selection (string[])
  attributes?: Record<string, string | string[]>;
  // New model support for addons
  addons?: Record<string, string[]>;
  // Promo fields for new variant model
  promo_discount?: number;        // Total promotional discount applied
  promo_percentage?: number | null; // Percentage if percentage-based promo
  has_promo?: boolean;            // Whether promo is active
  absolute_price?: number | null; // Absolute price if using absolute mode
}

export interface CartItem {
  product: any;
  quantity: number;
  variant?: CartVariant;
}

// Estrutura do carrinho com suporte a múltiplas lojas
interface StoreCartData {
  [storeId: string]: CartItem[];
}

interface CartContextType {
  currentStoreId: string | null;
  setCurrentStore: (storeId: string) => void;
  cartItems: CartItem[]; // Apenas itens da loja atual
  cartCount: number;
  cartTotal: number;
  addToCart: (product: any, quantity: number, variant?: any) => void;
  updateQuantity: (productId: string, quantity: number, variantId?: string | null) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  clearCart: () => void;
  getCartForStore: (storeId: string) => CartItem[];
  getCartCountForStore: (storeId: string) => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = "carts_v3";

// Carregar todos os carrinhos do localStorage
const loadAllCarts = (): StoreCartData => {
  try {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    if (!saved) return {};
    
    const parsed = JSON.parse(saved) as StoreCartData;
    
    // Validar e limpar dados inválidos
    const cleanedCarts: StoreCartData = {};
    
    for (const [storeId, items] of Object.entries(parsed)) {
      if (!Array.isArray(items)) continue;
      
      const validItems = items.filter((item: any) => {
        const isValid = (
          item &&
          item.product &&
          typeof item.product.id === 'string' &&
          typeof item.product.current_price === 'number' &&
          !isNaN(item.product.current_price) &&
          typeof item.quantity === 'number' &&
          item.quantity > 0
        );
        
        if (!isValid && import.meta.env.DEV) {
          console.warn('Item inválido removido do carrinho:', storeId, item);
        }
        
        return isValid;
      });
      
      if (validItems.length > 0) {
        cleanedCarts[storeId] = validItems;
      }
    }
    
    return cleanedCarts;
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('Erro ao carregar carrinhos:', error);
    }
    localStorage.removeItem(CART_STORAGE_KEY);
    return {};
  }
};

// Salvar todos os carrinhos no localStorage
const saveAllCarts = (carts: StoreCartData) => {
  try {
    // Remover carrinhos vazios
    const nonEmptyCarts: StoreCartData = {};
    for (const [storeId, items] of Object.entries(carts)) {
      if (items.length > 0) {
        nonEmptyCarts[storeId] = items;
      }
    }
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nonEmptyCarts));
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('Erro ao salvar carrinhos:', error);
    }
  }
};

// Utility function to generate unique key for cart items
const getItemKey = (productId: string, variant?: CartVariant): string => {
  if (!variant) return productId;
  // For real variants with UUID, use the ID
  if (variant.id) return `${productId}-${variant.id}`;
  // For new model (null ID), use attributes hash to differentiate
  if (variant.attributes) {
    return `${productId}-new-${JSON.stringify(variant.attributes)}`;
  }
  return productId;
};

// Generate variant key for matching (used by CartItemCard)
export const getVariantKey = (variant?: CartVariant): string | null => {
  if (!variant) return null;
  if (variant.id) return variant.id;
  if (variant.attributes) return `new-${JSON.stringify(variant.attributes)}`;
  return null;
};

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [allCarts, setAllCarts] = useState<StoreCartData>(() => loadAllCarts());
  const [currentStoreId, setCurrentStoreId] = useState<string | null>(null);

  // Migrar dados antigos do formato v2 para v3 (se existir)
  useEffect(() => {
    const migrated = localStorage.getItem('cart_migrated_v3');
    if (!migrated) {
      const oldCart = localStorage.getItem('cart');
      if (oldCart) {
        // Não podemos migrar sem saber o storeId, então apenas limpamos
        localStorage.removeItem('cart');
        localStorage.removeItem('cart_version');
      }
      localStorage.setItem('cart_migrated_v3', 'true');
    }
  }, []);

  // Sync with localStorage quando os carrinhos mudam
  useEffect(() => {
    saveAllCarts(allCarts);
  }, [allCarts]);

  // Definir a loja atual
  const setCurrentStore = useCallback((storeId: string) => {
    setCurrentStoreId(storeId);
  }, []);

  // Obter itens do carrinho para a loja atual
  const cartItems = currentStoreId ? (allCarts[currentStoreId] || []) : [];

  // Obter itens do carrinho para uma loja específica
  const getCartForStore = useCallback((storeId: string): CartItem[] => {
    return allCarts[storeId] || [];
  }, [allCarts]);

  // Obter contagem de itens para uma loja específica
  const getCartCountForStore = useCallback((storeId: string): number => {
    const items = allCarts[storeId] || [];
    return items.reduce((sum, item) => sum + item.quantity, 0);
  }, [allCarts]);

  const addToCart = useCallback((product: any, quantity: number, variant?: any) => {
    if (!currentStoreId) {
      if (import.meta.env.DEV) {
        console.error('Nenhuma loja definida para adicionar ao carrinho');
      }
      toast.error("Erro: Loja não identificada.");
      return;
    }

    // VALIDAÇÃO CRÍTICA - Produto
    if (!product || !product.id || typeof product.current_price !== 'number') {
      if (import.meta.env.DEV) {
        console.error('Tentativa de adicionar produto inválido:', product);
      }
      toast.error("Erro: Produto inválido. Atualize a página e tente novamente.");
      return;
    }
    
    if (isNaN(product.current_price) || product.current_price < 0) {
      if (import.meta.env.DEV) {
        console.error('Preço inválido:', product.current_price);
      }
      toast.error("Erro: Preço do produto inválido.");
      return;
    }

    // VALIDAÇÃO DE ESTOQUE - Variante
    if (variant && variant.stock_quantity !== null && variant.stock_quantity !== undefined) {
      const currentVariantInCart = allCarts[currentStoreId]
        ?.filter(item => item.variant?.id === variant.id)
        .reduce((sum, item) => sum + item.quantity, 0) || 0;
      
      const availableStock = variant.stock_quantity - currentVariantInCart;
      
      if (quantity > availableStock) {
        toast.error(`Estoque insuficiente. Disponível: ${availableStock > 0 ? availableStock : 0} unidade(s)`);
        return;
      }
    } 
    // VALIDAÇÃO DE ESTOQUE - Produto (quando não tem variante ou variante não controla estoque)
    else if (!variant && product.stock_quantity !== null && product.stock_quantity !== undefined) {
      const currentProductInCart = allCarts[currentStoreId]
        ?.filter(item => item.product.id === product.id && !item.variant)
        .reduce((sum, item) => sum + item.quantity, 0) || 0;
      
      const availableStock = product.stock_quantity - currentProductInCart;
      
      if (quantity > availableStock) {
        toast.error(`Estoque insuficiente. Disponível: ${availableStock > 0 ? availableStock : 0} unidade(s)`);
        return;
      }
    }

    setAllCarts((prev) => {
      const storeCart = prev[currentStoreId] || [];
      
      const itemKey = getItemKey(product.id, variant);
      
      const existing = storeCart.find((item) => {
        const existingKey = getItemKey(item.product.id, item.variant);
        return existingKey === itemKey;
      });

      let newStoreCart: CartItem[];
      
      if (existing) {
        newStoreCart = storeCart.map((item) => {
          const existingKey = getItemKey(item.product.id, item.variant);
          return existingKey === itemKey
            ? { ...item, quantity: item.quantity + quantity }
            : item;
        });
      } else {
        newStoreCart = [...storeCart, { product, quantity, variant }];
      }

      return {
        ...prev,
        [currentStoreId]: newStoreCart,
      };
    });

    // Emitir evento para animação do header
    window.dispatchEvent(new CustomEvent('cart-item-added'));

    // Toast aprimorado com imagem e ação
    toast.success(
      <div className="flex items-center gap-3">
        {product.product_images?.[0]?.image_url && (
          <img 
            src={product.product_images[0].image_url} 
            alt="" 
            className="w-10 h-10 rounded object-cover flex-shrink-0"
          />
        )}
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm">Adicionado ao carrinho!</p>
          <p className="text-xs text-muted-foreground truncate">
            {product.name}
          </p>
        </div>
      </div>,
      {
        duration: 3000,
        action: {
          label: "Ver carrinho",
          onClick: () => {
            window.dispatchEvent(new CustomEvent('open-cart'));
          },
        },
      }
    );
  }, [currentStoreId, allCarts]);

  const updateQuantity = useCallback((productId: string, quantity: number, variantKey?: string | null) => {
    if (!currentStoreId) return;

    // Build target key for matching
    const targetKey = variantKey 
      ? `${productId}-${variantKey}`
      : productId;

    // Encontrar item no carrinho para validar estoque
    const storeCart = allCarts[currentStoreId] || [];
    const item = storeCart.find(i => getItemKey(i.product.id, i.variant) === targetKey);

    if (item) {
      // Validação de estoque para variante
      if (item.variant && item.variant.stock_quantity !== null && item.variant.stock_quantity !== undefined) {
        if (quantity > item.variant.stock_quantity) {
          toast.error(`Estoque insuficiente. Máximo: ${item.variant.stock_quantity} unidade(s)`);
          return;
        }
      }
      // Validação de estoque para produto
      else if (!item.variant && item.product.stock_quantity !== null && item.product.stock_quantity !== undefined) {
        if (quantity > item.product.stock_quantity) {
          toast.error(`Estoque insuficiente. Máximo: ${item.product.stock_quantity} unidade(s)`);
          return;
        }
      }
    }

    setAllCarts((prev) => {
      const storeCart = prev[currentStoreId] || [];
      const newStoreCart = storeCart.map((item) => {
        const itemKey = getItemKey(item.product.id, item.variant);
        return itemKey === targetKey ? { ...item, quantity } : item;
      });

      return {
        ...prev,
        [currentStoreId]: newStoreCart,
      };
    });
  }, [currentStoreId, allCarts]);

  const removeItem = useCallback((productId: string, variantKey?: string | null) => {
    if (!currentStoreId) return;

    // Build target key for matching
    const targetKey = variantKey 
      ? `${productId}-${variantKey}`
      : productId;

    setAllCarts((prev) => {
      const storeCart = prev[currentStoreId] || [];
      const newStoreCart = storeCart.filter((item) => {
        const itemKey = getItemKey(item.product.id, item.variant);
        return itemKey !== targetKey;
      });

      return {
        ...prev,
        [currentStoreId]: newStoreCart,
      };
    });
  }, [currentStoreId]);

  const clearCart = useCallback(() => {
    if (!currentStoreId) return;

    setAllCarts((prev) => {
      const newCarts = { ...prev };
      delete newCarts[currentStoreId];
      return newCarts;
    });
  }, [currentStoreId]);

  // Memoized calculations to prevent unnecessary re-renders
  const cartCount = useMemo(() => 
    cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );
  
  const cartTotal = useMemo(() => 
    cartItems.reduce((sum, item) => {
      if (!item.product || typeof item.product.current_price !== 'number') {
        if (import.meta.env.DEV) {
          console.warn('Item inválido no cálculo do total:', item);
        }
        return sum;
      }
      
      let price: number;
      
      // If using absolute price mode, use it as base
      if (item.variant?.absolute_price !== null && item.variant?.absolute_price !== undefined) {
        // Absolute price already includes the base, just add other adjustments
        const otherAdjustments = (item.variant?.price_adjustment || 0) - (item.variant.absolute_price - item.product.current_price);
        price = item.variant.absolute_price + otherAdjustments;
      } else {
        price = item.product.current_price + (item.variant?.price_adjustment || 0);
      }
      
      // Subtract promo discount if present
      if (item.variant?.promo_discount && item.variant.promo_discount > 0) {
        price -= item.variant.promo_discount;
      }
      
      return sum + price * item.quantity;
    }, 0),
    [cartItems]
  );

  return (
    <CartContext.Provider
      value={{
        currentStoreId,
        setCurrentStore,
        cartItems,
        cartCount,
        cartTotal,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        getCartForStore,
        getCartCountForStore,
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
