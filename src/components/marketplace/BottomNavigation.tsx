import { Link, useLocation } from "react-router-dom";
import { Home, Flame, Search, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { useMarketplaceAuth } from "@/contexts/MarketplaceAuthContext";
import { useState } from "react";
import { MobileSearchModal } from "./MobileSearchModal";

interface NavItem {
  icon: React.ReactNode;
  label: string;
  href?: string | ((citySlug: string) => string);
  isPromotions?: boolean;
  isSearch?: boolean;
}

const navItems: NavItem[] = [
  {
    icon: <Home className="h-5 w-5" />,
    label: "Início",
    href: (citySlug) => citySlug ? `/${citySlug}` : "/",
  },
  {
    icon: <Flame className="h-5 w-5" />,
    label: "Promoções",
    href: (citySlug) => citySlug ? `/${citySlug}/promocoes` : "/",
    isPromotions: true,
  },
  {
    icon: <Search className="h-5 w-5" />,
    label: "Buscar",
    isSearch: true,
  },
  {
    icon: <User className="h-5 w-5" />,
    label: "Conta",
    href: "/minha-conta",
  },
];

export function BottomNavigation() {
  const location = useLocation();
  const { selectedCitySlug } = useMarketplace();
  const { isAuthenticated, openLoginModal } = useMarketplaceAuth();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const getHref = (item: NavItem) => {
    if (item.isSearch) return "#";
    if (typeof item.href === "function") {
      return item.href(selectedCitySlug || "");
    }
    return item.href || "/";
  };

  const isActive = (item: NavItem) => {
    if (item.isSearch) return isSearchOpen;
    const href = getHref(item);
    if (item.isPromotions) {
      return location.pathname.includes("/promocoes");
    }
    return location.pathname === href;
  };

  const handleItemClick = (item: NavItem, e: React.MouseEvent) => {
    if (item.isSearch) {
      e.preventDefault();
      setIsSearchOpen(true);
    }
  };

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border md:hidden">
        <div className="flex items-center justify-around py-2">
          {navItems.map((item) => {
            const href = getHref(item);
            const active = isActive(item);

            if (item.isSearch) {
              return (
                <button
                  key={item.label}
                  onClick={() => setIsSearchOpen(true)}
                  className={cn(
                    "flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors min-w-[64px]",
                    active
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <div className={cn(
                    "p-1 rounded-full transition-colors",
                    active && "bg-primary/10"
                  )}>
                    {item.icon}
                  </div>
                  <span className="text-xs font-medium">{item.label}</span>
                </button>
              );
            }

            // Handle account link - require auth
            if (item.label === "Conta" && !isAuthenticated) {
              return (
                <button
                  key={item.label}
                  onClick={() => openLoginModal()}
                  className={cn(
                    "flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors min-w-[64px]",
                    "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <div className="p-1 rounded-full transition-colors">
                    {item.icon}
                  </div>
                  <span className="text-xs font-medium">{item.label}</span>
                </button>
              );
            }

            return (
              <Link
                key={item.label}
                to={href}
                onClick={(e) => handleItemClick(item, e)}
                className={cn(
                  "flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors min-w-[64px]",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <div className={cn(
                  "p-1 rounded-full transition-colors",
                  active && item.isPromotions && "bg-destructive/10",
                  active && !item.isPromotions && "bg-primary/10"
                )}>
                  {item.icon}
                </div>
                <span className="text-xs font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
        {/* Safe area for iOS */}
        <div className="h-safe-area-inset-bottom bg-background" />
      </nav>

      {/* Mobile Search Modal */}
      <MobileSearchModal 
        isOpen={isSearchOpen} 
        onClose={() => setIsSearchOpen(false)} 
      />
    </>
  );
}
