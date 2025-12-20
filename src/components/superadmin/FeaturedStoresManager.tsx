import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Trash2, ArrowUp, ArrowDown, Search, Store, Star, MapPin, Calendar, Loader2 } from "lucide-react";

interface FeaturedStore {
  id: string;
  store_id: string;
  display_order: number;
  is_active: boolean;
  start_date: string | null;
  end_date: string | null;
  has_date_range: boolean;
  stores: {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
    city: string | null;
    business_segment: string | null;
    store_rating_average: number | null;
  };
}

interface AvailableStore {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  city: string | null;
  business_segment: string | null;
  store_rating_average: number | null;
}

export default function FeaturedStoresManager() {
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStore, setSelectedStore] = useState<FeaturedStore | null>(null);
  const [hasDateRange, setHasDateRange] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Fetch featured stores
  const { data: featuredStores, isLoading } = useQuery({
    queryKey: ["featured-stores-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("featured_stores")
        .select(`
          id,
          store_id,
          display_order,
          is_active,
          start_date,
          end_date,
          has_date_range,
          stores (
            id,
            name,
            slug,
            logo_url,
            city,
            business_segment,
            store_rating_average
          )
        `)
        .order("display_order", { ascending: true });

      if (error) throw error;
      return data as FeaturedStore[];
    },
  });

  // Fetch available stores (not already featured)
  const { data: availableStores } = useQuery({
    queryKey: ["available-stores-for-featured", searchQuery],
    queryFn: async () => {
      const featuredIds = featuredStores?.map(f => f.store_id) || [];
      
      let query = supabase
        .from("stores")
        .select("id, name, slug, logo_url, city, business_segment, store_rating_average")
        .eq("is_blocked", false)
        .order("name", { ascending: true })
        .limit(50);

      if (searchQuery) {
        query = query.ilike("name", `%${searchQuery}%`);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Filter out already featured stores
      return (data as AvailableStore[]).filter(s => !featuredIds.includes(s.id));
    },
    enabled: isAddDialogOpen,
  });

  // Add store to featured
  const addMutation = useMutation({
    mutationFn: async (storeId: string) => {
      const maxOrder = Math.max(...(featuredStores?.map(f => f.display_order) || [0]), 0);
      
      const { error } = await supabase
        .from("featured_stores")
        .insert({
          store_id: storeId,
          display_order: maxOrder + 1,
          is_active: true,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["featured-stores-admin"] });
      toast.success("Loja adicionada aos destaques!");
      setIsAddDialogOpen(false);
    },
    onError: (error) => {
      toast.error("Erro ao adicionar loja");
      console.error(error);
    },
  });

  // Remove store from featured
  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("featured_stores")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["featured-stores-admin"] });
      toast.success("Loja removida dos destaques!");
    },
  });

  // Toggle active status
  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { error } = await supabase
        .from("featured_stores")
        .update({ is_active: isActive })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["featured-stores-admin"] });
    },
  });

  // Update order
  const updateOrderMutation = useMutation({
    mutationFn: async ({ id, newOrder }: { id: string; newOrder: number }) => {
      const { error } = await supabase
        .from("featured_stores")
        .update({ display_order: newOrder })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["featured-stores-admin"] });
    },
  });

  // Update date range
  const updateDatesMutation = useMutation({
    mutationFn: async ({ id, hasDateRange, startDate, endDate }: { 
      id: string; 
      hasDateRange: boolean; 
      startDate: string | null; 
      endDate: string | null;
    }) => {
      const { error } = await supabase
        .from("featured_stores")
        .update({ 
          has_date_range: hasDateRange,
          start_date: hasDateRange ? startDate : null,
          end_date: hasDateRange ? endDate : null,
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["featured-stores-admin"] });
      toast.success("Datas atualizadas!");
      setSelectedStore(null);
    },
  });

  const moveUp = (index: number) => {
    if (index === 0 || !featuredStores) return;
    const current = featuredStores[index];
    const previous = featuredStores[index - 1];
    
    updateOrderMutation.mutate({ id: current.id, newOrder: previous.display_order });
    updateOrderMutation.mutate({ id: previous.id, newOrder: current.display_order });
  };

  const moveDown = (index: number) => {
    if (!featuredStores || index === featuredStores.length - 1) return;
    const current = featuredStores[index];
    const next = featuredStores[index + 1];
    
    updateOrderMutation.mutate({ id: current.id, newOrder: next.display_order });
    updateOrderMutation.mutate({ id: next.id, newOrder: current.display_order });
  };

  const getStatusBadge = (store: FeaturedStore) => {
    if (!store.is_active) {
      return <Badge variant="secondary">Inativo</Badge>;
    }
    if (store.has_date_range) {
      const now = new Date();
      const start = store.start_date ? new Date(store.start_date) : null;
      const end = store.end_date ? new Date(store.end_date) : null;
      
      if (start && now < start) {
        return <Badge variant="outline" className="text-blue-600 border-blue-300">Agendado</Badge>;
      }
      if (end && now > end) {
        return <Badge variant="outline" className="text-orange-600 border-orange-300">Expirado</Badge>;
      }
    }
    return <Badge className="bg-emerald-500">Ativo</Badge>;
  };

  useEffect(() => {
    if (selectedStore) {
      setHasDateRange(selectedStore.has_date_range);
      setStartDate(selectedStore.start_date?.split('T')[0] || "");
      setEndDate(selectedStore.end_date?.split('T')[0] || "");
    }
  }, [selectedStore]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Vitrines Famosas</CardTitle>
          <CardDescription>
            Gerencie as lojas em destaque no marketplace
          </CardDescription>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Loja
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Adicionar Loja em Destaque</DialogTitle>
              <DialogDescription>
                Busque e selecione uma loja para adicionar aos destaques
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nome..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <ScrollArea className="h-[300px] border rounded-lg">
                <div className="p-2 space-y-2">
                  {availableStores?.map((store) => (
                    <button
                      key={store.id}
                      onClick={() => addMutation.mutate(store.id)}
                      disabled={addMutation.isPending}
                      className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors text-left"
                    >
                      <div className="w-10 h-10 rounded-full bg-muted overflow-hidden flex-shrink-0">
                        {store.logo_url ? (
                          <img src={store.logo_url} alt={store.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Store className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{store.name}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          {store.city && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {store.city}
                            </span>
                          )}
                          {store.store_rating_average && store.store_rating_average > 0 && (
                            <span className="flex items-center gap-1">
                              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                              {store.store_rating_average.toFixed(1)}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                  {availableStores?.length === 0 && (
                    <p className="text-center text-muted-foreground py-8">
                      Nenhuma loja encontrada
                    </p>
                  )}
                </div>
              </ScrollArea>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : featuredStores?.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Store className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>Nenhuma loja em destaque</p>
            <p className="text-sm">Adicione lojas para exibi-las na seção "Vitrines Famosas"</p>
          </div>
        ) : (
          <div className="space-y-3">
            {featuredStores?.map((featured, index) => (
              <div
                key={featured.id}
                className="flex items-center gap-4 p-4 border rounded-lg bg-card"
              >
                {/* Order Controls */}
                <div className="flex flex-col gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => moveUp(index)}
                    disabled={index === 0}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => moveDown(index)}
                    disabled={index === featuredStores.length - 1}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                </div>

                {/* Store Info */}
                <div className="w-12 h-12 rounded-full bg-muted overflow-hidden flex-shrink-0">
                  {featured.stores?.logo_url ? (
                    <img
                      src={featured.stores.logo_url}
                      alt={featured.stores.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Store className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium truncate">{featured.stores?.name}</p>
                    {getStatusBadge(featured)}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    {featured.stores?.city && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {featured.stores.city}
                      </span>
                    )}
                    {featured.stores?.business_segment && (
                      <span>{featured.stores.business_segment}</span>
                    )}
                    {featured.stores?.store_rating_average && featured.stores.store_rating_average > 0 && (
                      <span className="flex items-center gap-1">
                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                        {featured.stores.store_rating_average.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setSelectedStore(featured)}
                      >
                        <Calendar className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Configurar Período</DialogTitle>
                        <DialogDescription>
                          Defina um período de exibição para esta loja em destaque
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={hasDateRange}
                            onCheckedChange={setHasDateRange}
                          />
                          <Label>Definir período de exibição</Label>
                        </div>
                        {hasDateRange && (
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label>Data de início</Label>
                              <Input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                              />
                            </div>
                            <div>
                              <Label>Data de fim</Label>
                              <Input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                              />
                            </div>
                          </div>
                        )}
                        <Button
                          onClick={() => {
                            if (selectedStore) {
                              updateDatesMutation.mutate({
                                id: selectedStore.id,
                                hasDateRange,
                                startDate: startDate || null,
                                endDate: endDate || null,
                              });
                            }
                          }}
                          disabled={updateDatesMutation.isPending}
                        >
                          Salvar
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Switch
                    checked={featured.is_active}
                    onCheckedChange={(checked) => 
                      toggleActiveMutation.mutate({ id: featured.id, isActive: checked })
                    }
                  />

                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => removeMutation.mutate(featured.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
