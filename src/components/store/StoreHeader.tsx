import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Menu, Search, ShoppingBag, BadgeCheck, X, Ticket } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";

interface StoreHeaderProps {
  store: any;
  storeSlug?: string;
  cartCount: number;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onMenuClick: () => void;
  onCartClick: () => void;
  onSearchClick: () => void;
  couponsCount?: number;
  onCouponsClick?: () => void;
}

export const StoreHeader = ({
  store,
  storeSlug,
  cartCount,
  searchQuery,
  onSearchChange,
  onMenuClick,
  onCartClick,
  onSearchClick,
  couponsCount = 0,
  onCouponsClick,
}: StoreHeaderProps) => {
  const [localSearchValue, setLocalSearchValue] = useState(searchQuery);
  const [showClearButton, setShowClearButton] = useState(searchQuery.length > 0);
  const [isCartAnimating, setIsCartAnimating] = useState(false);
  const debouncedSearchValue = useDebounce(localSearchValue, 300);

  // Listener para evento de item adicionado ao carrinho
  useEffect(() => {
    const handleCartItemAdded = () => {
      setIsCartAnimating(true);
      setTimeout(() => setIsCartAnimating(false), 600);
    };
    
    window.addEventListener('cart-item-added', handleCartItemAdded);
    return () => window.removeEventListener('cart-item-added', handleCartItemAdded);
  }, []);

  // Sync debounced value to parent
  useEffect(() => {
    onSearchChange(debouncedSearchValue);
  }, [debouncedSearchValue, onSearchChange]);

  // Preload store logo for faster LCP
  useEffect(() => {
    if (store?.logo_url) {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = store.logo_url;
      link.fetchPriority = 'high';
      document.head.appendChild(link);
      return () => {
        if (link.parentNode) {
          link.parentNode.removeChild(link);
        }
      };
    }
  }, [store?.logo_url]);

  // Sync external searchQuery to local state
  useEffect(() => {
    setLocalSearchValue(searchQuery);
    setShowClearButton(searchQuery.length > 0);
  }, [searchQuery]);

  const handleSearchChange = (value: string) => {
    setLocalSearchValue(value);
    setShowClearButton(value.length > 0);
  };

  const handleClearSearch = () => {
    setLocalSearchValue("");
    onSearchChange("");
    setShowClearButton(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100/60 shadow-sm">
      <div className="container max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
        <div className="flex items-center justify-between gap-2 sm:gap-4 h-16 sm:h-18 lg:h-20">
          {/* Left side - Menu, Logo, Store Name */}
          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0 min-w-0">
            {/* Hamburger menu - always visible */}
            <Button
              variant="ghost"
              size="icon"
              onClick={onMenuClick}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg hover:bg-slate-50 transition-all duration-200"
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6 text-slate-700" />
            </Button>

            {/* Store Logo and Name - Linked to store home */}
            <Link 
              to={storeSlug ? `/store/${storeSlug}` : store?.slug ? `/store/${store.slug}` : "#"}
              className="flex items-center gap-2 sm:gap-4 min-w-0"
            >
              {/* Store Logo */}
              <div className="relative flex-shrink-0">
                {store?.logo_url ? (
                  <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-full overflow-hidden bg-white ring-2 ring-slate-200 shadow-md">
                    <img
                      src={store.logo_url}
                      alt={store?.name || "Logo"}
                      className="w-full h-full object-cover object-center"
                      loading="eager"
                    />
                  </div>
                ) : (
                  <div
                    className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base lg:text-lg shadow-md"
                    style={{
                      backgroundColor: store?.primary_color || "#1e40af",
                    }}
                  >
                    {store?.name?.[0]?.toUpperCase() || "L"}
                  </div>
                )}
              </div>

              {/* Store Name and Badge */}
              <div className="flex flex-col justify-center min-w-0 flex-1">
                <h1 className="text-base sm:text-lg lg:text-xl font-bold leading-tight truncate text-slate-900">
                  {store?.name || "Loja"}
                </h1>
                <div className="flex items-center gap-1.5 mt-0.5 px-2 py-0.5 bg-blue-50 rounded-full w-fit">
                  <BadgeCheck className="w-3 h-3 text-blue-600 flex-shrink-0" />
                  <span className="text-xs font-semibold text-blue-600 tracking-wide">
                    Verificada
                  </span>
                </div>
              </div>
            </Link>
          </div>

          {/* Right side - Search, Coupons and Cart */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {/* Mobile: Search icon button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={onSearchClick}
              className="sm:hidden h-9 w-9 rounded-full hover:bg-slate-50 transition-all duration-200"
            >
              <Search className="w-5 h-5 text-slate-600" />
            </Button>

            {/* Desktop: Search field */}
            <div className="hidden sm:block w-full max-w-md">
              <div className="relative w-full rounded-full border-2 border-slate-200 bg-white hover:border-blue-300 focus-within:border-blue-400 focus-within:shadow-lg transition-all duration-300">
                <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 sm:w-5 sm:h-5 pointer-events-none" />
              <Input
                  placeholder="Buscar produtos..."
                  value={localSearchValue}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="pl-9 sm:pl-12 pr-10 bg-transparent border-0 text-sm sm:text-base h-10 sm:h-12 placeholder:text-slate-400 focus:ring-0 focus-visible:ring-0 focus:border-0 font-medium rounded-full"
                />
                {showClearButton && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearSearch}
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 sm:h-8 sm:w-8 rounded-full hover:bg-slate-100 p-0"
                  >
                    <X className="w-3 h-3 sm:w-4 sm:h-4" />
                  </Button>
                )}
              </div>
            </div>

            {/* Coupons button - only show when coupons available, positioned left of cart */}
            {couponsCount > 0 && onCouponsClick && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onCouponsClick}
                className="relative h-9 w-9 sm:h-10 sm:w-10 rounded-full transition-all duration-200"
                style={{
                  backgroundColor: `${store?.primary_color || '#3b82f6'}15`,
                }}
              >
                <Ticket 
                  className="w-5 h-5" 
                  style={{ color: store?.primary_color || '#3b82f6' }}
                />
                <span 
                  className="absolute -top-0.5 -right-0.5 text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center ring-1 ring-white"
                  style={{ backgroundColor: store?.primary_color || '#3b82f6' }}
                >
                  {couponsCount > 9 ? "9+" : couponsCount}
                </span>
              </Button>
            )}

            {/* Cart button */}
            <Button
              onClick={onCartClick}
              data-animating={isCartAnimating}
              className={`relative flex items-center gap-2 h-10 sm:h-12 px-3 sm:px-4 rounded-full font-bold text-white bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-sm transition-all duration-200 flex-shrink-0 shadow-lg hover:shadow-xl hover:-translate-y-0.5 ${isCartAnimating ? 'animate-bounce scale-110' : ''}`}
            >
              {cartCount > 0 && (
                <div className="absolute inset-0 rounded-full bg-green-400 animate-ping opacity-20 pointer-events-none" />
              )}
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 relative z-10" />
              <span className="hidden sm:inline font-bold tracking-wide relative z-10">
                Carrinho
              </span>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 sm:h-6 sm:w-6 flex items-center justify-center ring-2 ring-white animate-pulse z-20">
                  {cartCount}
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};
