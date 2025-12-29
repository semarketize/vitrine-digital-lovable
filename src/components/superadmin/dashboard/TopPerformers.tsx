import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Store, MapPin, TrendingUp } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

export const TopPerformers = () => {
  const { data: topStores, isLoading: loadingStores } = useQuery({
    queryKey: ["top-stores-today"],
    queryFn: async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const { data: orders } = await supabase
        .from("orders")
        .select("store_id, total_amount")
        .gte("created_at", today.toISOString());

      // Agrupar por loja
      const storeRevenue = new Map<string, number>();
      orders?.forEach(order => {
        const current = storeRevenue.get(order.store_id) || 0;
        storeRevenue.set(order.store_id, current + (order.total_amount || 0));
      });

      // Ordenar e pegar top 5
      const sortedStores = Array.from(storeRevenue.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

      // Buscar detalhes das lojas
      const storeIds = sortedStores.map(s => s[0]);
      if (storeIds.length === 0) return [];

      const { data: storesData } = await supabase
        .from("stores")
        .select("id, name, logo_url, city")
        .in("id", storeIds);

      return sortedStores.map(([storeId, revenue]) => {
        const store = storesData?.find(s => s.id === storeId);
        return {
          id: storeId,
          name: store?.name || "Loja",
          logo: store?.logo_url,
          city: store?.city,
          revenue,
        };
      });
    },
  });

  const { data: topCities, isLoading: loadingCities } = useQuery({
    queryKey: ["top-cities-today"],
    queryFn: async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const { data: orders } = await supabase
        .from("orders")
        .select("store_id, total_amount")
        .gte("created_at", today.toISOString());

      // Buscar cidades das lojas
      const storeIds = [...new Set(orders?.map(o => o.store_id))];
      if (storeIds.length === 0) return [];

      const { data: stores } = await supabase
        .from("stores")
        .select("id, city")
        .in("id", storeIds);

      const storeCity = new Map<string, string>();
      stores?.forEach(s => storeCity.set(s.id, s.city || 'Desconhecida'));

      // Agrupar por cidade
      const cityRevenue = new Map<string, { revenue: number; orders: number }>();
      orders?.forEach(order => {
        const city = storeCity.get(order.store_id) || 'Desconhecida';
        const current = cityRevenue.get(city) || { revenue: 0, orders: 0 };
        cityRevenue.set(city, {
          revenue: current.revenue + (order.total_amount || 0),
          orders: current.orders + 1,
        });
      });

      return Array.from(cityRevenue.entries())
        .sort((a, b) => b[1].revenue - a[1].revenue)
        .slice(0, 5)
        .map(([city, data]) => ({
          city,
          revenue: data.revenue,
          orders: data.orders,
        }));
    },
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Top Performance Hoje
        </CardTitle>
        <CardDescription>Melhores resultados do dia</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="stores">
          <TabsList className="w-full">
            <TabsTrigger value="stores" className="flex-1">
              <Store className="h-4 w-4 mr-2" />
              Lojas
            </TabsTrigger>
            <TabsTrigger value="cities" className="flex-1">
              <MapPin className="h-4 w-4 mr-2" />
              Cidades
            </TabsTrigger>
          </TabsList>

          <TabsContent value="stores" className="mt-4">
            {loadingStores ? (
              <div className="text-center py-4 text-muted-foreground">Carregando...</div>
            ) : topStores && topStores.length > 0 ? (
              <div className="space-y-3">
                {topStores.map((store, index) => (
                  <div key={store.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-sm font-bold">
                      {index + 1}
                    </div>
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={store.logo} />
                      <AvatarFallback>{store.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{store.name}</p>
                      <p className="text-xs text-muted-foreground">{store.city}</p>
                    </div>
                    <Badge variant="secondary" className="font-mono">
                      {formatCurrency(store.revenue)}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Store className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nenhuma venda hoje</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="cities" className="mt-4">
            {loadingCities ? (
              <div className="text-center py-4 text-muted-foreground">Carregando...</div>
            ) : topCities && topCities.length > 0 ? (
              <div className="space-y-3">
                {topCities.map((city, index) => (
                  <div key={city.city} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-sm font-bold">
                      {index + 1}
                    </div>
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                      <MapPin className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{city.city}</p>
                      <p className="text-xs text-muted-foreground">{city.orders} pedidos</p>
                    </div>
                    <Badge variant="secondary" className="font-mono">
                      {formatCurrency(city.revenue)}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <MapPin className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nenhuma venda hoje</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
