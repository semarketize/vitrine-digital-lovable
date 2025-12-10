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
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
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
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center gap-4">
          {/* Logo */}
          <Link to="/" className="flex-shrink-0">
            <img src={logoImage} alt="Vitrine Digital" className="h-8" width={120} height={32} />
          </Link>

          {/* City Selector */}
          <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 flex-shrink-0">
                <MapPin className="h-4 w-4" />
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {selectedCity || "Cidade"}
                </span>
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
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

          {/* Search Bar - Visible on desktop */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Buscar lojas e produtos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-10 w-full bg-muted/50 border-0 focus-visible:ring-1"
              />
            </div>
          </form>

          {/* Mobile Search Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden flex-shrink-0"
            onClick={() => toast.info("Busca em desenvolvimento")}
          >
            <Search className="h-5 w-5" />
          </Button>

          {/* Spacer */}
          <div className="flex-1 md:hidden" />

          {/* Right side actions */}
          <div className="flex items-center gap-2">
            <NotificationBell />

            {/* User menu - Dynamic based on user type */}
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar>
                      <AvatarFallback>
                        {displayName ? getInitials(displayName) : "?"}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {/* Store owner options */}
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

                  {/* Customer options */}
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
              <Button onClick={() => navigate("/cliente/auth")}>
                Entrar
              </Button>
            )}
          </div>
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
