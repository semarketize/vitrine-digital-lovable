import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useMarketplace } from "@/contexts/MarketplaceContext";

interface City {
  id: string;
  name: string;
  slug: string;
  stores_count: number;
}

export function CitySearch() {
  const [searchTerm, setSearchTerm] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [filteredCities, setFilteredCities] = useState<City[]>([]);
  const { setSelectedCity } = useMarketplace();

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

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Digite o nome da sua cidade..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 h-14 text-lg"
        />
      </div>

      {filteredCities.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCities.map((city) => (
            <button
              key={city.id}
              onClick={() => setSelectedCity(city.name, city.slug)}
              className="p-6 border rounded-lg hover:border-primary hover:bg-accent transition-all text-left group"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                    {city.name}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {city.stores_count} {city.stores_count === 1 ? "loja" : "lojas"}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {searchTerm && filteredCities.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          Nenhuma cidade encontrada para "{searchTerm}"
        </div>
      )}
    </div>
  );
}
