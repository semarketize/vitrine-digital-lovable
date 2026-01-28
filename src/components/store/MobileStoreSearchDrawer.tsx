import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Clock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Product {
  id: string;
  name: string;
  current_price: number;
  original_price?: number | null;
  product_images?: { image_url: string }[];
}

interface MobileStoreSearchDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  products?: Product[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onProductClick?: (product: Product) => void;
}

const SEARCH_HISTORY_KEY = "store-search-history";
const MAX_HISTORY_ITEMS = 5;

export const MobileStoreSearchDrawer = ({
  isOpen,
  onClose,
  products = [],
  searchQuery,
  onSearchChange,
  onProductClick,
}: MobileStoreSearchDrawerProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  // Load search history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(SEARCH_HISTORY_KEY);
      if (stored) {
        setSearchHistory(JSON.parse(stored));
      }
    } catch (e) {
      console.warn("Failed to load search history:", e);
    }
  }, []);

  // Track visual viewport height for keyboard handling
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;

    const updateHeight = () => {
      if (window.visualViewport) {
        setViewportHeight(window.visualViewport.height);
      }
    };

    updateHeight();

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', updateHeight);
      window.visualViewport.addEventListener('scroll', updateHeight);
    }

    return () => {
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', updateHeight);
        window.visualViewport.removeEventListener('scroll', updateHeight);
      }
    };
  }, [isOpen]);

  // Focus input when drawer opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      // Small delay to ensure the drawer is rendered
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  // Block body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      document.body.style.position = "fixed";
      document.body.style.width = "100%";
      document.body.style.top = `-${window.scrollY}px`;
    } else {
      const scrollY = document.body.style.top;
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.width = "";
      document.body.style.top = "";
      window.scrollTo(0, parseInt(scrollY || "0") * -1);
    }
    return () => {
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.width = "";
      document.body.style.top = "";
    };
  }, [isOpen]);

  // Filter products based on search query - with defensive Array check
  const safeProducts = Array.isArray(products) ? products : [];
  const filteredProducts = searchQuery.trim()
    ? safeProducts.filter((product) =>
        product?.name?.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 8)
    : [];

  // Save search term to history
  const saveToHistory = useCallback((term: string) => {
    if (!term.trim()) return;
    
    setSearchHistory((prev) => {
      const filtered = prev.filter((t) => t.toLowerCase() !== term.toLowerCase());
      const updated = [term, ...filtered].slice(0, MAX_HISTORY_ITEMS);
      try {
        localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to save search history:", e);
      }
      return updated;
    });
  }, []);

  // Remove item from history
  const removeFromHistory = useCallback((term: string) => {
    setSearchHistory((prev) => {
      const updated = prev.filter((t) => t !== term);
      try {
        localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to update search history:", e);
      }
      return updated;
    });
  }, []);

  // Clear all history
  const clearHistory = useCallback(() => {
    setSearchHistory([]);
    try {
      localStorage.removeItem(SEARCH_HISTORY_KEY);
    } catch (e) {
      console.warn("Failed to clear search history:", e);
    }
  }, []);

  // Handle product click
  const handleProductClick = (product: Product) => {
    saveToHistory(product.name);
    onProductClick?.(product);
    onClose();
  };

  // Handle history item click
  const handleHistoryClick = (term: string) => {
    onSearchChange(term);
    saveToHistory(term);
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
      return;
    }

    if (filteredProducts.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => 
        prev < filteredProducts.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => 
        prev > 0 ? prev - 1 : filteredProducts.length - 1
      );
    } else if (e.key === "Enter" && selectedIndex >= 0) {
      e.preventDefault();
      handleProductClick(filteredProducts[selectedIndex]);
    }
  };

  // Format price
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(price);
  };

  // Highlight matching text
  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return text;
    
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, i) => 
      regex.test(part) ? (
        <span key={i} className="font-semibold text-primary">{part}</span>
      ) : (
        part
      )
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            className="fixed inset-0 z-[55] bg-black/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.div
            className="fixed top-0 left-0 right-0 z-[60] bg-background shadow-2xl rounded-b-2xl flex flex-col"
            style={{
              maxHeight: viewportHeight 
                ? `${Math.min(viewportHeight * 0.92, viewportHeight - 20)}px` 
                : '85dvh',
            }}
            initial={{ y: "-100%" }}
            animate={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{ 
              type: "spring", 
              damping: 28, 
              stiffness: 350,
              mass: 0.8
            }}
          >
            {/* Search Header */}
            <div className="flex items-center gap-3 p-4 border-b bg-background flex-shrink-0">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <input
                  ref={inputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setSelectedIndex(-1);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Busque em nossa loja..."
                  className="w-full h-12 pl-11 pr-4 text-base bg-muted/50 border border-input rounded-xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                />
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="h-12 w-12 rounded-xl hover:bg-muted flex-shrink-0"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Content Area - Scrollable */}
            <div 
              className="flex-1 overflow-y-auto overscroll-contain pb-6"
              style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
            >
              {/* Search Results */}
              {searchQuery.trim() && filteredProducts.length > 0 && (
                <div className="p-2">
                  <p className="px-3 py-2 text-xs text-muted-foreground font-medium">
                    {filteredProducts.length} produto{filteredProducts.length !== 1 ? "s" : ""} encontrado{filteredProducts.length !== 1 ? "s" : ""}
                  </p>
                  <div className="space-y-1">
                    {filteredProducts.map((product, index) => (
                      <motion.button
                        key={product.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                        onClick={() => handleProductClick(product)}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors ${
                          selectedIndex === index 
                            ? "bg-primary/10" 
                            : "hover:bg-muted/80 active:bg-muted"
                        }`}
                      >
                        {/* Product Image */}
                        <div className="w-14 h-14 rounded-lg bg-muted overflow-hidden flex-shrink-0">
                          {product.product_images?.[0]?.image_url ? (
                            <img
                              src={product.product_images[0].image_url}
                              alt={product.name}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                              <Search className="h-5 w-5" />
                            </div>
                          )}
                        </div>

                        {/* Product Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {highlightMatch(product.name, searchQuery)}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-sm font-semibold text-primary">
                              {formatPrice(product.current_price)}
                            </span>
                            {product.original_price && product.original_price > product.current_price && (
                              <span className="text-xs text-muted-foreground line-through">
                                {formatPrice(product.original_price)}
                              </span>
                            )}
                          </div>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}

              {/* No Results */}
              {searchQuery.trim() && filteredProducts.length === 0 && (
                <div className="p-8 text-center">
                  <Search className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                  <p className="text-muted-foreground">
                    Nenhum produto encontrado para "{searchQuery}"
                  </p>
                  <p className="text-sm text-muted-foreground/70 mt-1">
                    Tente buscar por outro termo
                  </p>
                </div>
              )}

              {/* Empty State - Show History */}
              {!searchQuery.trim() && (
                <div className="p-4">
                  {/* Search History */}
                  {searchHistory.length > 0 && (
                    <div className="mb-6">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          Buscas recentes
                        </h3>
                        <button
                          onClick={clearHistory}
                          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                        >
                          Limpar
                        </button>
                      </div>
                      <div className="space-y-1">
                        {searchHistory.map((term, index) => (
                          <motion.div
                            key={term}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className="flex items-center group"
                          >
                            <button
                              onClick={() => handleHistoryClick(term)}
                              className="flex-1 flex items-center gap-3 p-3 rounded-xl hover:bg-muted/80 active:bg-muted text-left transition-colors"
                            >
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm text-foreground">{term}</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                removeFromHistory(term);
                              }}
                              className="p-2 opacity-0 group-hover:opacity-100 hover:text-destructive transition-all"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty History State */}
                  {searchHistory.length === 0 && (
                    <div className="py-8 text-center">
                      <Search className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                      <p className="text-muted-foreground text-sm">
                        Digite para buscar produtos
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
