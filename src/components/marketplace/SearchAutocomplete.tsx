import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Clock, Store, Package, Trash2, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useMarketplaceSearch } from "@/hooks/useMarketplaceSearch";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { cn } from "@/lib/utils";

interface SearchAutocompleteProps {
  className?: string;
  placeholder?: string;
  onResultClick?: () => void;
  autoFocus?: boolean;
  showInlineResults?: boolean;
}

export function SearchAutocomplete({
  className,
  placeholder = "Buscar lojas e produtos...",
  onResultClick,
  autoFocus = false,
  showInlineResults = false,
}: SearchAutocompleteProps) {
  const navigate = useNavigate();
  const { selectedCitySlug } = useMarketplace();
  const {
    query,
    setQuery,
    suggestions,
    searchHistory,
    saveSearch,
    clearHistory,
    debouncedQuery,
  } = useMarketplaceSearch();
  
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Combine history and suggestions
  const allItems = [
    ...searchHistory.map(h => ({ type: 'history' as const, name: h.query })),
    ...suggestions,
  ].slice(0, 8);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIndex >= 0 && allItems[selectedIndex]) {
      handleSearch(allItems[selectedIndex].name);
    } else if (query.trim()) {
      handleSearch(query);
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
    setQuery("");
    inputRef.current?.focus();
  };

  const getIcon = (type: 'history' | 'product' | 'store') => {
    switch (type) {
      case 'history':
        return <Clock className="h-4 w-4 text-muted-foreground" />;
      case 'store':
        return <Store className="h-4 w-4 text-primary" />;
      case 'product':
        return <Package className="h-4 w-4 text-muted-foreground" />;
    }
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
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            autoFocus={autoFocus}
            className="pl-11 pr-10 h-11 w-full bg-muted/40 border-border/50 rounded-full focus-visible:ring-1 focus-visible:ring-primary text-sm"
          />
          {query && (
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
      {isOpen && (query.length > 0 || searchHistory.length > 0) && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-background border border-border rounded-xl shadow-lg overflow-hidden z-50">
          {/* No query - show history */}
          {!query && searchHistory.length > 0 && (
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
                      "w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent transition-colors",
                      selectedIndex === index && "bg-accent"
                    )}
                    onClick={() => handleSearch(item.query)}
                  >
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="flex-1 text-sm">{item.query}</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </>
          )}

          {/* With query - show suggestions */}
          {query.length >= 2 && suggestions.length > 0 && (
            <div className="py-1">
              {suggestions.map((item, index) => (
                <button
                  key={`${item.type}-${item.name}-${index}`}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent transition-colors",
                    selectedIndex === index && "bg-accent"
                  )}
                  onClick={() => handleSearch(item.name)}
                >
                  {getIcon(item.type)}
                  <span className="flex-1 text-sm">
                    {highlightMatch(item.name, query)}
                  </span>
                  <span className="text-xs text-muted-foreground capitalize">
                    {item.type === 'store' ? 'Loja' : 'Produto'}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Query too short */}
          {query.length > 0 && query.length < 2 && (
            <div className="px-4 py-6 text-center text-sm text-muted-foreground">
              Digite pelo menos 2 caracteres para buscar
            </div>
          )}

          {/* No results */}
          {query.length >= 2 && suggestions.length === 0 && (
            <div className="py-2">
              <button
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent transition-colors"
                onClick={() => handleSearch(query)}
              >
                <Search className="h-4 w-4 text-primary" />
                <span className="flex-1 text-sm">
                  Buscar por "<span className="font-medium">{query}</span>"
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
          )}

          {/* Search button at bottom */}
          {query.length >= 2 && (
            <div className="border-t border-border/50 p-2">
              <Button
                variant="ghost"
                className="w-full justify-center gap-2 text-primary hover:text-primary hover:bg-primary/10"
                onClick={() => handleSearch(query)}
              >
                <Search className="h-4 w-4" />
                Ver todos os resultados para "{query}"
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
