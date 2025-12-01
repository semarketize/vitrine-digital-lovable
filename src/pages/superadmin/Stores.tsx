import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Search, 
  Store as StoreIcon, 
  Eye, 
  ExternalLink,
  MapPin,
  Package,
  ShoppingBag,
  DollarSign,
  Calendar
} from "lucide-react";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";

interface StoreWithStats {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  state: string | null;
  logo_url: string | null;
  whatsapp: string;
  created_at: string;
  user_id: string;
  owner_email: string;
  products_count: number;
  orders_count: number;
  total_revenue: number;
}

const SuperAdminStores = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStore, setSelectedStore] = useState<StoreWithStats | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const navigate = useNavigate();

  // Fetch all stores with statistics
  const { data: stores, isLoading } = useQuery({
    queryKey: ["superadmin-stores"],
    queryFn: async () => {
      // Get all stores
      const { data: storesData, error: storesError } = await supabase
        .from("stores")
        .select("*")
        .order("created_at", { ascending: false });

      if (storesError) throw storesError;

      // Get customers to find emails for store owners
      const { data: customers } = await supabase
        .from("customers")
        .select("id, email");

      const customerEmailMap = new Map<string, string>(
        customers?.map(c => [c.id, c.email]) || []
      );

      // Get statistics for each store
      const storesWithStats: StoreWithStats[] = await Promise.all(
        storesData.map(async (store) => {
          // Count products
          const { count: productsCount } = await supabase
            .from("products")
            .select("*", { count: "exact", head: true })
            .eq("store_id", store.id);

          // Count orders and total revenue
          const { data: orders } = await supabase
            .from("orders")
            .select("total_amount")
            .eq("store_id", store.id);

          const ordersCount = orders?.length || 0;
          const totalRevenue = orders?.reduce((sum, order) => sum + Number(order.total_amount), 0) || 0;

          return {
            ...store,
            owner_email: customerEmailMap.get(store.user_id) || "Não cadastrado",
            products_count: productsCount || 0,
            orders_count: ordersCount,
            total_revenue: totalRevenue,
          };
        })
      );

      return storesWithStats;
    },
  });

  // Filter stores based on search
  const filteredStores = stores?.filter(store => 
    store.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    store.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    store.owner_email.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const showStoreDetails = (store: StoreWithStats) => {
    setSelectedStore(store);
    setDetailsOpen(true);
  };

  const viewStorePublic = (slug: string) => {
    window.open(`/store/${slug}`, "_blank");
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
          Gestão de Lojas
        </h1>
        <p className="text-muted-foreground mt-1">
          {stores?.length || 0} lojas cadastradas na plataforma
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <StoreIcon className="w-4 h-4 text-purple-600" />
              Total de Lojas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stores?.length || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-600" />
              Total de Produtos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stores?.reduce((sum, store) => sum + store.products_count, 0) || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-green-600" />
              Total de Pedidos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stores?.reduce((sum, store) => sum + store.orders_count, 0) || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-orange-600" />
              Faturamento Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {(stores?.reduce((sum, store) => sum + store.total_revenue, 0) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <StoreIcon className="w-5 h-5" />
            Todas as Lojas
          </CardTitle>
          <CardDescription>
            Gerencie e visualize todas as lojas da plataforma
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, cidade ou email do dono..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {/* Stores Table */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Loja</TableHead>
                <TableHead>Localização</TableHead>
                <TableHead>Dono</TableHead>
                <TableHead>Produtos</TableHead>
                <TableHead>Vendas</TableHead>
                <TableHead>Faturamento</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStores.map((store) => (
                <TableRow key={store.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        {store.logo_url ? (
                          <img src={store.logo_url} alt={store.name} className="object-cover" />
                        ) : (
                          <AvatarFallback className="bg-purple-100 text-purple-600">
                            {store.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      <div>
                        <div className="font-medium text-sm">{store.name}</div>
                        <div className="text-xs text-muted-foreground">/{store.slug}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-sm">
                      <MapPin className="w-3 h-3 text-muted-foreground" />
                      {store.city ? `${store.city}, ${store.state || ""}` : "Não informado"}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {store.owner_email}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono">
                      {store.products_count}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono">
                      {store.orders_count}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm font-medium">
                    R$ {store.total_revenue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => showStoreDetails(store)}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => viewStorePublic(store.slug)}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredStores.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              Nenhuma loja encontrada
            </div>
          )}
        </CardContent>
      </Card>

      {/* Store Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalhes da Loja</DialogTitle>
            <DialogDescription>
              Informações completas sobre esta loja
            </DialogDescription>
          </DialogHeader>
          {selectedStore && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  {selectedStore.logo_url ? (
                    <img src={selectedStore.logo_url} alt={selectedStore.name} className="object-cover" />
                  ) : (
                    <AvatarFallback className="bg-purple-100 text-purple-600 text-xl">
                      {selectedStore.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  )}
                </Avatar>
                <div>
                  <h3 className="text-xl font-bold">{selectedStore.name}</h3>
                  <p className="text-sm text-muted-foreground">/{selectedStore.slug}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Dono</div>
                  <div className="text-sm">{selectedStore.owner_email}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">WhatsApp</div>
                  <div className="text-sm">{selectedStore.whatsapp}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Localização</div>
                  <div className="text-sm">
                    {selectedStore.city ? `${selectedStore.city}, ${selectedStore.state}` : "Não informado"}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Data de Cadastro
                  </div>
                  <div className="text-sm">
                    {new Date(selectedStore.created_at).toLocaleDateString("pt-BR")}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">{selectedStore.products_count}</div>
                  <div className="text-xs text-muted-foreground">Produtos</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{selectedStore.orders_count}</div>
                  <div className="text-xs text-muted-foreground">Pedidos</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    R$ {selectedStore.total_revenue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-xs text-muted-foreground">Faturamento</div>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  onClick={() => viewStorePublic(selectedStore.slug)}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Ver Loja Pública
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SuperAdminStores;
