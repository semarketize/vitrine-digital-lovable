import { Link, useNavigate } from "react-router-dom";
import { MapPin, User, LogOut, ShoppingBag, ChevronDown, Search, Store, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import logoImage from "@/assets/vitrine-digital-logo.png";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator } from
"@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger } from
"@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { CreateCustomerProfileModal } from "@/components/customer/CreateCustomerProfileModal";
import { SmartNotificationBell } from "@/components/customer/SmartNotificationBell";
import { SearchAutocomplete } from "@/components/marketplace/SearchAutocomplete";
import { MobileSearchModal } from "@/components/marketplace/MobileSearchModal";
import { useQueryClient } from "@tanstack/react-query";
import { performFullLogout } from "@/lib/authUtils";

interface City {
  id: string;
  name: string;
  slug: string;
  stores_count: number;
}

export function MarketplaceHeader() {
  const { selectedCity, setSelectedCity } = useMarketplace();
  const { userId, userEmail, isAuthenticated, isCustomer, isStoreOwner, displayName } = useUnifiedAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [cities, setCities] = useState<City[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredCities, setFilteredCities] = useState<City[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [showCreateCustomerModal, setShowCreateCustomerModal] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  useEffect(() => {
    loadCities();
  }, []);

  useEffect(() => {
    if (searchTerm.trim()) {
      const filtered = cities.filter((city) =>
      city.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredCities(filtered);
    } else {
      setFilteredCities(cities);
    }
  }, [searchTerm, cities]);

  async function loadCities() {
    const { data, error } = await supabase.
    from("marketplace_cities").
    select("*").
    gt("stores_count", 0).
    eq("is_active", true).
    order("stores_count", { ascending: false });

    if (error) {
      console.error("Error loading cities:", error);
      return;
    }

    setCities(data || []);
    setFilteredCities(data || []);
  }

  const handleLogout = async () => {
    await performFullLogout(queryClient, navigate, "/");
    toast.success("Logout realizado com sucesso");
  };

  const getInitials = (name: string) => {
    return name.
    split(" ").
    map((n) => n[0]).
    join("").
    toUpperCase().
    slice(0, 2);
  };

  const handleCreateCustomerProfile = () => {
    setShowCreateCustomerModal(true);
  };

  const handleCustomerProfileSuccess = () => {
    toast.success("Agora você pode fazer compras no marketplace!");
    window.location.reload();
  };

  const handleCitySelect = (cityName: string, citySlug: string) => {
    setSelectedCity(cityName, citySlug);
    setIsOpen(false);
    setSearchTerm("");
  };

  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navigate to search results - will be implemented later
      toast.info(`Buscando por "${searchQuery}"...`);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-background shadow-sm">
        <div className="container mx-auto px-3 sm:px-4 flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-4">
          {/* Left section - Logo */}
          <Link to="/" className="flex-shrink-0">
            <img
              src={logoImage}
              alt="Vitrine Digital"
              className="h-10 sm:h-10 lg:h-11 w-auto object-contain" />

          </Link>

          {/* Center section - City Selector (mobile centered) */}
          <div className="flex-1 flex justify-center sm:justify-start sm:flex-none">
            <Popover open={isOpen} onOpenChange={setIsOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1 sm:gap-2 flex-shrink-0 h-8 sm:h-10 px-2 sm:px-4 bg-muted/50 hover:bg-muted border border-border/50 rounded-full">

                  <MapPin className="h-4 w-4 text-primary flex-shrink-0" />
                  <span className="max-w-[100px] sm:max-w-[120px] lg:max-w-[160px] truncate text-xs sm:text-sm font-medium">
                    {selectedCity || "Cidade"}
                  </span>
                  <ChevronDown className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0 bg-background border shadow-lg" align="center">
                <div className="p-3 border-b">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Buscar cidade..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9 h-9" />

                  </div>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {filteredCities.length > 0 ?
                  <div className="p-2">
                      {filteredCities.map((city) =>
                    <button
                      key={city.id}
                      onClick={() => handleCitySelect(city.name, city.slug)}
                      className="w-full p-3 text-left hover:bg-accent rounded-md transition-colors">

                          <div className="font-medium">{city.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {city.stores_count} {city.stores_count === 1 ? "loja" : "lojas"}
                          </div>
                        </button>
                    )}
                    </div> :

                  <div className="p-8 text-center text-sm text-muted-foreground">
                      {searchTerm ? `Nenhuma cidade encontrada para "${searchTerm}"` : "Carregando..."}
                    </div>
                  }
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {/* Center section - Search Bar */}
          <div className="hidden md:flex flex-1 max-w-2xl justify-center">
            <SearchAutocomplete className="w-full" />
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {isAuthenticated && <SmartNotificationBell />}

            {/* User menu */}
            {isAuthenticated ?
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                        {displayName ? getInitials(displayName) : "?"}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-background border shadow-lg">
                  {/* Store owner options */}
                  {isStoreOwner &&
                <>
                      <DropdownMenuItem onClick={() => navigate("/admin")}>
                        <Store className="mr-2 h-4 w-4" />
                        {isCustomer ? "Painel da Loja" : "Painel Administrativo"}
                      </DropdownMenuItem>
                      
                      {!isCustomer &&
                  <DropdownMenuItem onClick={handleCreateCustomerProfile}>
                          <Plus className="mr-2 h-4 w-4" />
                          Criar perfil de comprador
                        </DropdownMenuItem>
                  }
                      
                      {isCustomer && <DropdownMenuSeparator />}
                    </>
                }

                  {/* Customer options */}
                  {isCustomer &&
                <>
                      <DropdownMenuItem onClick={() => navigate("/minha-conta")}>
                        <User className="mr-2 h-4 w-4" />
                        Minha Conta
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate("/minha-conta?tab=orders")}>
                        <ShoppingBag className="mr-2 h-4 w-4" />
                        Minhas Compras
                      </DropdownMenuItem>
                    </>
                }

                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Sair
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu> :

            <Button
              onClick={() => navigate("/cliente/auth")}
              size="sm"
              className="h-9 px-4 rounded-full">

                Entrar
              </Button>
            }
          </div>
        </div>
      </header>

      {/* Welcome banner - only for authenticated */}
      {isAuthenticated && displayName &&
      <div className="w-full">
          <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4">
            <h2 className="font-bold text-3xl sm:text-4xl">
              Olá, <span className="text-primary">{displayName.split(" ")[0]}</span> 👋
            </h2>
          </div>
        </div>
      }

      {/* Mobile search bar - always visible */}
      <div className="md:hidden w-full">
        <div className="container mx-auto px-3 sm:px-4 py-3">
          <div
            className="flex items-center gap-3 rounded-xl bg-muted px-4 py-3 cursor-pointer"
            onClick={() => setShowMobileSearch(true)}>
            <Search className="h-5 w-5 text-muted-foreground flex-shrink-0" />
            <span className="text-sm text-muted-foreground">O que você está procurando?</span>
          </div>
        </div>
      </div>

      {/* Create Customer Profile Modal */}
      {showCreateCustomerModal && userId && userEmail &&
      <CreateCustomerProfileModal
        open={showCreateCustomerModal}
        onOpenChange={setShowCreateCustomerModal}
        userId={userId}
        userEmail={userEmail}
        onSuccess={handleCustomerProfileSuccess} />
      }

      <MobileSearchModal isOpen={showMobileSearch} onClose={() => setShowMobileSearch(false)} />
    </>);

}