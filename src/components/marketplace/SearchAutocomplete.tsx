import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Clock, Store, Package, Trash2, ArrowRight, Tag, TrendingUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useMarketplaceSearch, SearchSuggestion } from "@/hooks/useMarketplaceSearch";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { cn } from "@/lib/utils";

interface SearchAutocompleteProps {
  className?: string;
  placeholder?: string;
  onResultClick?: () => void;
  autoFocus?: boolean;
  showInlineResults?: boolean;
  /** Controlled value - when provided, component uses this instead of internal state */
  value?: string;
  /** Callback when value changes - required when using controlled mode */
  onChange?: (value: string) => void;
}

export function SearchAutocomplete({
  className,
  placeholder = "Buscar por vitrines, produtos, serviços...",
  onResultClick,
  autoFocus = false,
  showInlineResults = false,
  value: controlledValue,
  onChange: onControlledChange,
}: SearchAutocompleteProps) {
  const navigate = useNavigate();
  const { selectedCitySlug } = useMarketplace();
  
  // Use internal state for autocomplete's own query (for suggestions/history)
  const [internalQuery, setInternalQuery] = useState(controlledValue || "");
  
  // Determine if we're in controlled mode
  const isControlled = controlledValue !== undefined;
  const displayValue = isControlled ? controlledValue : internalQuery;
  
  const {
    suggestions,
    searchHistory,
    trending,
    saveSearch,
    clearHistory,
    removeFromHistory,
  } = useMarketplaceSearch({ initialQuery: displayValue });
  
  // Sync internal query when controlled value changes
  useEffect(() => {
    if (isControlled && controlledValue !== internalQuery) {
      setInternalQuery(controlledValue);
    }
  }, [controlledValue, isControlled]);
  
  const handleQueryChange = (newValue: string) => {
    setInternalQuery(newValue);
    onControlledChange?.(newValue);
  };
  
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Group suggestions by type
  const groupedSuggestions = {
    categories: suggestions.filter(s => s.type === 'category'),
    stores: suggestions.filter(s => s.type === 'store'),
    products: suggestions.filter(s => s.type === 'product'),
  };

  // Combine history and suggestions for keyboard nav
  const allItems = [
    ...searchHistory.map(h => ({ type: 'history' as const, name: h.query })),
    ...suggestions,
  ].slice(0, 12);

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

  const handleSearch = useCallback((searchTerm: string) => {
    if (!searchTerm.trim()) return;
    
    saveSearch(searchTerm);
    setIsOpen(false);
    
    const searchPath = selectedCitySlug 
      ? `/${selectedCitySlug}/busca?q=${encodeURIComponent(searchTerm)}`
      : `/busca?q=${encodeURIComponent(searchTerm)}`;
    
    navigate(searchPath);
    onResultClick?.();
  }, [navigate, selectedCitySlug, saveSearch, onResultClick]);

  const handleCategoryClick = (categoryId: string, categoryName: string) => {
    setIsOpen(false);
    const categoryPath = selectedCitySlug 
      ? `/${selectedCitySlug}/categoria/${categoryId}`
      : `/categoria/${categoryId}`;
    navigate(categoryPath);
    onResultClick?.();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIndex >= 0 && allItems[selectedIndex]) {
      handleSearch(allItems[selectedIndex].name);
    } else if (displayValue.trim()) {
      handleSearch(displayValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || allItems.length === 0) {
      if (e.key === 'ArrowDown') {
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < allItems.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : allItems.length - 1
        );
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        break;
    }
  };

  const handleClear = () => {
    handleQueryChange("");
    inputRef.current?.focus();
  };

  const handleRemoveHistoryItem = (e: React.MouseEvent, query: string) => {
    e.stopPropagation();
    removeFromHistory(query);
  };

  const getIcon = (type: SearchSuggestion['type']) => {
    switch (type) {
      case 'history':
        return <Clock className="h-4 w-4 text-muted-foreground" />;
      case 'store':
        return <Store className="h-4 w-4 text-primary" />;
      case 'product':
        return <Package className="h-4 w-4 text-muted-foreground" />;
      case 'category':
        return <Tag className="h-4 w-4 text-primary" />;
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(price);
  };

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            ref={inputRef}
            type="text"
            placeholder={placeholder}
            value={displayValue}
            onChange={(e) => {
              handleQueryChange(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            autoFocus={autoFocus}
            className="pl-11 pr-10 h-11 w-full bg-muted/40 border-border/50 rounded-full focus-visible:ring-1 focus-visible:ring-primary text-sm"
          />
          {displayValue && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full"
              onClick={handleClear}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </form>

      {/* Dropdown */}
      {isOpen && (displayValue.length > 0 || searchHistory.length > 0 || trending.length > 0) && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-background border border-border rounded-xl shadow-lg overflow-hidden z-[60] max-h-[50vh] sm:max-h-[70vh] overflow-y-auto animate-in fade-in-0 slide-in-from-top-2 duration-200">
          {/* No query - show history and trending */}
          {!displayValue && (
            <>
              {/* Recent searches */}
              {searchHistory.length > 0 && (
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
                    {searchHistory.map((item, index) => (
                      <button
                        key={`history-${item.query}-${index}`}
                        className={cn(
                          "w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent transition-colors group",
                          selectedIndex === index && "bg-accent"
                        )}
                        onClick={() => handleSearch(item.query)}
                      >
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="flex-1 text-sm">{item.query}</span>
                        <button
                          onClick={(e) => handleRemoveHistoryItem(e, item.query)}
                          className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 rounded transition-opacity"
                        >
                          <X className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                        </button>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* Trending searches */}
              {trending.length > 0 && (
                <>
                  <div className="px-4 py-2 border-t border-border/50">
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                      <TrendingUp className="h-3 w-3" />
                      Em alta
                    </span>
                  </div>
                  <div className="py-1">
                    {trending.map((term, index) => (
                      <button
                        key={`trending-${term}-${index}`}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent transition-colors"
                        onClick={() => handleSearch(term)}
                      >
                        <TrendingUp className="h-4 w-4 text-primary" />
                        <span className="flex-1 text-sm capitalize">{term}</span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {/* With query - show grouped suggestions */}
          {displayValue.length >= 2 && suggestions.length > 0 && (
            <>
              {/* Categories */}
              {groupedSuggestions.categories.length > 0 && (
                <>
                  <div className="px-4 py-2 border-b border-border/50">
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Categorias
                    </span>
                  </div>
                  <div className="py-1">
                    {groupedSuggestions.categories.map((item, index) => (
                      <button
                        key={`category-${item.id}-${index}`}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent transition-colors"
                        onClick={() => item.id && handleCategoryClick(item.id, item.name)}
                      >
                        <Tag className="h-4 w-4 text-primary" />
                        <span className="flex-1 text-sm">
                          {highlightMatch(item.name, displayValue)}
                        </span>
                        <span className="text-xs text-muted-foreground">Categoria</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* Stores */}
              {groupedSuggestions.stores.length > 0 && (
                <>
                  <div className="px-4 py-2 border-b border-border/50">
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Lojas
                    </span>
                  </div>
                  <div className="py-1">
                    {groupedSuggestions.stores.map((item, index) => (
                      <button
                        key={`store-${item.id}-${index}`}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent transition-colors"
                        onClick={() => handleSearch(item.name)}
                      >
                        {item.image_url ? (
                          <img 
                            src={item.image_url} 
                            alt={item.name}
                            className="h-8 w-8 rounded-full object-cover border border-border"
                          />
                        ) : (
                          <Store className="h-4 w-4 text-primary" />
                        )}
                        <span className="flex-1 text-sm">
                          {highlightMatch(item.name, displayValue)}
                        </span>
                        <span className="text-xs text-muted-foreground">Loja</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* Products */}
              {groupedSuggestions.products.length > 0 && (
                <>
                  <div className="px-4 py-2 border-b border-border/50">
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Produtos
                    </span>
                  </div>
                  <div className="py-1">
                    {groupedSuggestions.products.map((item, index) => (
                      <button
                        key={`product-${item.id}-${index}`}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent transition-colors"
                        onClick={() => handleSearch(item.name)}
                      >
                        <Package className="h-4 w-4 text-muted-foreground" />
                        <span className="flex-1 text-sm">
                          {highlightMatch(item.name, displayValue)}
                        </span>
                        {item.price && (
                          <span className="text-xs font-medium text-primary">
                            {formatPrice(item.price)}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {/* Query too short */}
          {displayValue.length > 0 && displayValue.length < 2 && (
            <div className="px-4 py-6 text-center text-sm text-muted-foreground">
              Digite pelo menos 2 caracteres para buscar
            </div>
          )}

          {/* No results */}
          {displayValue.length >= 2 && suggestions.length === 0 && (
            <div className="py-2">
              <button
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent transition-colors"
                onClick={() => handleSearch(displayValue)}
              >
                <Search className="h-4 w-4 text-primary" />
                <span className="flex-1 text-sm">
                  Buscar por "<span className="font-medium">{displayValue}</span>"
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
          )}

          {/* Search button at bottom */}
          {displayValue.length >= 2 && (
            <div className="border-t border-border/50 p-2">
              <Button
                variant="ghost"
                className="w-full justify-center gap-2 text-primary hover:text-primary hover:bg-primary/10"
                onClick={() => handleSearch(displayValue)}
              >
                <Search className="h-4 w-4" />
                Ver todos os resultados para "{displayValue}"
              </Button>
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
  
  const regex = new RegExp(`(${query})`, 'gi');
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
