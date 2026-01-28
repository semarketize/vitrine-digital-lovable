import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Search, X, Package, ArrowRight, Clock, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Product {
  id: string;
  name: string;
  current_price: number;
  original_price?: number | null;
  product_images?: { image_url: string }[];
}

interface StoreSearchAutocompleteProps {
  products: Product[];
  className?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onProductClick?: (product: Product) => void;
  autoFocus?: boolean;
  inputClassName?: string;
}

const HISTORY_KEY = "store_search_history";
const MAX_HISTORY = 5;

export function StoreSearchAutocomplete({
  products,
  className,
  placeholder = "Buscar produtos...",
  value,
  onChange,
  onProductClick,
  autoFocus = false,
  inputClassName,
}: StoreSearchAutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load search history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY);
      if (stored) {
        setSearchHistory(JSON.parse(stored));
      }
    } catch {
      // Ignore parsing errors
    }
  }, []);

  // Filter products based on search value
  const suggestions = useMemo(() => {
    if (!value || value.length < 2) return [];
    
    // Defensive check for products array
    const safeProducts = Array.isArray(products) ? products : [];
    const query = value.toLowerCase();
    return safeProducts
      .filter(p => p?.name?.toLowerCase().includes(query))
      .slice(0, 6);
  }, [products, value]);

  // Handle outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Reset selected index when suggestions change
  useEffect(() => {
    setSelectedIndex(-1);
  }, [suggestions, searchHistory]);

  const saveSearch = useCallback((term: string) => {
    if (!term.trim()) return;
    
    const newHistory = [
      term,
      ...searchHistory.filter(h => h.toLowerCase() !== term.toLowerCase())
    ].slice(0, MAX_HISTORY);
    
    setSearchHistory(newHistory);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
  }, [searchHistory]);

  const clearHistory = useCallback(() => {
    setSearchHistory([]);
    localStorage.removeItem(HISTORY_KEY);
  }, []);

  const removeFromHistory = useCallback((term: string) => {
    const newHistory = searchHistory.filter(h => h !== term);
    setSearchHistory(newHistory);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
  }, [searchHistory]);

  const handleProductSelect = (product: Product) => {
    saveSearch(product.name);
    setIsOpen(false);
    onProductClick?.(product);
  };

  const handleHistorySelect = (term: string) => {
    onChange(term);
    setIsOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) {
      saveSearch(value);
      setIsOpen(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const allItems = value.length >= 2 ? suggestions : [];
    const historyItems = !value ? searchHistory : [];
    const totalItems = allItems.length + historyItems.length;

    if (!isOpen || totalItems === 0) {
      if (e.key === 'ArrowDown') {
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < totalItems - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : totalItems - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0) {
          if (!value && selectedIndex < historyItems.length) {
            handleHistorySelect(historyItems[selectedIndex]);
          } else if (allItems[selectedIndex]) {
            handleProductSelect(allItems[selectedIndex]);
          }
        } else if (value.trim()) {
          saveSearch(value);
          setIsOpen(false);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        break;
    }
  };

  const handleClear = () => {
    onChange("");
    inputRef.current?.focus();
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(price);
  };

  const showDropdown = isOpen && (
    (value.length >= 2 && suggestions.length > 0) ||
    (!value && searchHistory.length > 0) ||
    (value.length >= 2 && suggestions.length === 0)
  );

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground pointer-events-none" />
          <Input
            ref={inputRef}
            type="text"
            placeholder={placeholder}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            autoFocus={autoFocus}
            className={cn(
              "pl-10 sm:pl-12 pr-10 h-10 sm:h-12 w-full",
              inputClassName
            )}
          />
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 h-7 w-7 sm:h-8 sm:w-8 rounded-full"
              onClick={handleClear}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </form>

      {/* Dropdown */}
      {showDropdown && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-background border border-border rounded-xl shadow-lg overflow-hidden z-[60] max-h-[50vh] overflow-y-auto animate-in fade-in-0 slide-in-from-top-2 duration-200">
          {/* No query - show history */}
          {!value && searchHistory.length > 0 && (
            <>
              <div className="flex items-center justify-between px-4 py-2 border-b border-border/50">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Buscas recentes
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-muted-foreground hover:text-destructive"
                  onClick={clearHistory}
                >
                  <Trash2 className="h-3 w-3 mr-1" />
                  Limpar
                </Button>
              </div>
              <div className="py-1">
                {searchHistory.map((term, index) => (
                  <button
                    key={`history-${term}-${index}`}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent transition-colors group",
                      selectedIndex === index && "bg-accent"
                    )}
                    onClick={() => handleHistorySelect(term)}
                  >
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="flex-1 text-sm">{term}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromHistory(term);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 rounded transition-opacity"
                    >
                      <X className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                    </button>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* With query - show product suggestions */}
          {value.length >= 2 && suggestions.length > 0 && (
            <>
              <div className="px-4 py-2 border-b border-border/50">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Produtos
                </span>
              </div>
              <div className="py-1">
                {suggestions.map((product, index) => (
                  <button
                    key={`product-${product.id}`}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent transition-colors",
                      selectedIndex === index && "bg-accent"
                    )}
                    onClick={() => handleProductSelect(product)}
                  >
                    {product.product_images?.[0]?.image_url ? (
                      <img 
                        src={product.product_images[0].image_url} 
                        alt={product.name}
                        className="h-10 w-10 rounded-lg object-cover border border-border"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                        <Package className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {highlightMatch(product.name, value)}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-primary">
                          {formatPrice(product.current_price)}
                        </span>
                        {product.original_price && product.original_price > product.current_price && (
                          <span className="text-xs text-muted-foreground line-through">
                            {formatPrice(product.original_price)}
                          </span>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  </button>
                ))}
              </div>
            </>
          )}

          {/* No results */}
          {value.length >= 2 && suggestions.length === 0 && (
            <div className="px-4 py-6 text-center">
              <Package className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                Nenhum produto encontrado para "{value}"
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Helper function to highlight matching text
function highlightMatch(text: string, query: string) {
  if (!query) return text;
  
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);
  
  return (
    <>
      {parts.map((part, i) => 
        regex.test(part) ? (
          <span key={i} className="font-semibold text-primary">{part}</span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}