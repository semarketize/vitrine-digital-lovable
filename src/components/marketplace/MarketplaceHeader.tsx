import { Link, useNavigate } from "react-router-dom";
import { MapPin, User, LogOut, ShoppingBag, ChevronDown, Search, Store, Plus, X } from "lucide-react";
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
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { useState, useEffect, useRef } from "react";
import { CreateCustomerProfileModal } from "@/components/customer/CreateCustomerProfileModal";
import { NotificationBell } from "@/components/marketing/NotificationBell";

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
  const [cities, setCities] = useState<City[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredCities, setFilteredCities] = useState<City[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [showCreateCustomerModal, setShowCreateCustomerModal] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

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
    const { data, error } = await supabase
      .from("marketplace_cities")
      .select("*")
      .gt("stores_count", 0)
      .eq("is_active", true)
      .order("stores_count", { ascending: false });

    if (error) {
      console.error("Error loading cities:", error);
      return;
    }

    setCities(data || []);
    setFilteredCities(data || []);
  }

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Logout realizado com sucesso");
    navigate("/");
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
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

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (globalSearchQuery.trim()) {
      // TODO: Implement global search navigation
      toast.info("Busca em desenvolvimento");
    }
  };

  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-background border-b border-border/50 shadow-sm">
        {/* Main header row */}
        <div className="container flex h-14 sm:h-16 items-center justify-between gap-3 sm:gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center flex-shrink-0">
            <img src={logoImage} alt="Vitrine Digital" className="h-7 sm:h-8" />
          </Link>

          {/* Search bar - Desktop */}
          <form 
            onSubmit={handleGlobalSearch}
            className="hidden md:flex flex-1 max-w-xl mx-4"
          >
            <div className="relative w-full group">
              <div className="absolute left-0 top-0 bottom-0 flex items-center">
                <Popover open={isOpen} onOpenChange={setIsOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="flex items-center gap-1.5 h-full pl-3 pr-2 text-sm text-muted-foreground hover:text-foreground transition-colors border-r border-border/50"
                    >
                      <MapPin className="h-4 w-4 text-primary" />
                      <span className="max-w-[100px] truncate text-xs font-medium">
                        {selectedCity || "Cidade"}
                      </span>
                      <ChevronDown className="h-3 w-3" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-80 p-0" align="start">
                    <div className="p-3 border-b">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="text"
                          placeholder="Buscar cidade..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-9 h-9"
                        />
                      </div>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {filteredCities.length > 0 ? (
                        <div className="p-2">
                          {filteredCities.map((city) => (
                            <button
                              key={city.id}
                              onClick={() => handleCitySelect(city.name, city.slug)}
                              className="w-full p-3 text-left hover:bg-accent rounded-md transition-colors"
                            >
                              <div className="font-medium">{city.name}</div>
                              <div className="text-sm text-muted-foreground">
                                {city.stores_count} {city.stores_count === 1 ? "loja" : "lojas"}
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center text-sm text-muted-foreground">
                          {searchTerm ? `Nenhuma cidade encontrada para "${searchTerm}"` : "Carregando..."}
                        </div>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
              
              <Input
                ref={searchInputRef}
                type="text"
                placeholder="Buscar lojas, produtos..."
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                className="pl-[140px] pr-10 h-11 rounded-full bg-muted/50 border-muted focus:bg-background focus:border-primary/50 transition-all"
              />
              
              <button
                type="submit"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </form>

          {/* Right actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Mobile city selector */}
            <Popover open={isOpen} onOpenChange={setIsOpen}>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className="md:hidden gap-1 px-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  <ChevronDown className="h-3 w-3" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0 md:hidden" align="end">
                <div className="p-3 border-b">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Buscar cidade..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9 h-9"
                    />
                  </div>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {filteredCities.length > 0 ? (
                    <div className="p-2">
                      {filteredCities.map((city) => (
                        <button
                          key={city.id}
                          onClick={() => handleCitySelect(city.name, city.slug)}
                          className="w-full p-3 text-left hover:bg-accent rounded-md transition-colors"
                        >
                          <div className="font-medium">{city.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {city.stores_count} {city.stores_count === 1 ? "loja" : "lojas"}
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-sm text-muted-foreground">
                      {searchTerm ? `Nenhuma cidade encontrada para "${searchTerm}"` : "Carregando..."}
                    </div>
                  )}
                </div>
              </PopoverContent>
            </Popover>

            <NotificationBell />

            {/* User menu */}
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {displayName ? getInitials(displayName) : "?"}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {isStoreOwner && (
                    <>
                      <DropdownMenuItem onClick={() => navigate("/admin")}>
                        <Store className="mr-2 h-4 w-4" />
                        {isCustomer ? "Painel da Loja" : "Painel Administrativo"}
                      </DropdownMenuItem>
                      {!isCustomer && (
                        <DropdownMenuItem onClick={handleCreateCustomerProfile}>
                          <Plus className="mr-2 h-4 w-4" />
                          Criar perfil de comprador
                        </DropdownMenuItem>
                      )}
                      {isCustomer && <DropdownMenuSeparator />}
                    </>
                  )}

                  {isCustomer && (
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
                  )}

                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Sair
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button onClick={() => navigate("/cliente/auth")} size="sm" className="rounded-full px-4">
                Entrar
              </Button>
            )}
          </div>
        </div>

        {/* Mobile search bar */}
        <div className="md:hidden px-3 pb-3">
          <form onSubmit={handleGlobalSearch} className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar lojas, produtos..."
              value={globalSearchQuery}
              onChange={(e) => setGlobalSearchQuery(e.target.value)}
              className="pl-10 pr-4 h-10 rounded-full bg-muted/50 border-muted focus:bg-background focus:border-primary/50"
            />
          </form>
        </div>
      </header>

      {/* Create Customer Profile Modal */}
      {showCreateCustomerModal && userId && userEmail && (
        <CreateCustomerProfileModal
          open={showCreateCustomerModal}
          onOpenChange={setShowCreateCustomerModal}
          userId={userId}
          userEmail={userEmail}
          onSuccess={handleCustomerProfileSuccess}
        />
      )}
    </>
  );
}
