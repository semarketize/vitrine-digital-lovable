import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Calendar,
  Lock,
  Unlock,
  Ban,
  AlertTriangle,
  EyeOff,
  Globe
} from "lucide-react";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
  is_blocked: boolean | null;
  blocked_at: string | null;
  blocked_reason: string | null;
  is_marketplace_visible: boolean | null;
}

const SuperAdminStores = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStore, setSelectedStore] = useState<StoreWithStats | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [unblockDialogOpen, setUnblockDialogOpen] = useState(false);
  const [storeToBlock, setStoreToBlock] = useState<StoreWithStats | null>(null);
  const [storeToUnblock, setStoreToUnblock] = useState<StoreWithStats | null>(null);
  const [blockReason, setBlockReason] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "blocked" | "hidden">("all");
  const queryClient = useQueryClient();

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

  // Block store mutation (also revokes the owner's access immediately)
  const blockStoreMutation = useMutation({
    mutationFn: async ({ storeId, reason }: { storeId: string; reason: string }) => {
      const { data, error } = await supabase.functions.invoke("admin-user-operations", {
        body: { action: "set_store_blocked", data: { store_id: storeId, blocked: true, reason } },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["superadmin-stores"] });
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
      toast.success("Loja bloqueada e acesso do lojista revogado");
      setBlockDialogOpen(false);
      setStoreToBlock(null);
      setBlockReason("");
    },
    onError: () => {
      toast.error("Erro ao bloquear loja");
    }
  });

  // Unblock store mutation
  const unblockStoreMutation = useMutation({
    mutationFn: async (storeId: string) => {
      const { data, error } = await supabase.functions.invoke("admin-user-operations", {
        body: { action: "set_store_blocked", data: { store_id: storeId, blocked: false } },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["superadmin-stores"] });
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
      toast.success("Loja desbloqueada e acesso restaurado");
      setUnblockDialogOpen(false);
      setStoreToUnblock(null);
    },
    onError: () => {
      toast.error("Erro ao desbloquear loja");
    }
  });

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["superadmin-stores"] });
      toast.success("Loja desbloqueada com sucesso");
      setUnblockDialogOpen(false);
      setStoreToUnblock(null);
    },
    onError: () => {
      toast.error("Erro ao desbloquear loja");
    }
  });

  // Toggle marketplace visibility mutation
  const toggleVisibilityMutation = useMutation({
    mutationFn: async ({ storeId, isVisible }: { storeId: string; isVisible: boolean }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from("stores")
        .update({ is_marketplace_visible: isVisible })
        .eq("id", storeId);

      if (error) throw error;

      // Log the action
      await supabase.from("admin_audit_logs").insert({
        admin_user_id: user?.id,
        action_type: "toggle_marketplace_visibility",
        target_type: "store",
        target_id: storeId,
        details: { is_marketplace_visible: isVisible }
      });
    },
    onSuccess: (_, { isVisible }) => {
      queryClient.invalidateQueries({ queryKey: ["superadmin-stores"] });
      toast.success(isVisible ? "Loja visível no marketplace" : "Loja oculta do marketplace");
    },
    onError: () => {
      toast.error("Erro ao alterar visibilidade");
    }
  });

  // Filter stores based on search and status
  const filteredStores = stores?.filter(store => {
    const matchesSearch = store.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      store.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      store.owner_email.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "all" ||
      (statusFilter === "active" && !store.is_blocked && store.is_marketplace_visible !== false) ||
      (statusFilter === "blocked" && store.is_blocked) ||
      (statusFilter === "hidden" && store.is_marketplace_visible === false && !store.is_blocked);

    return matchesSearch && matchesStatus;
  }) || [];

  // Count stores by status
  const blockedCount = stores?.filter(s => s.is_blocked).length || 0;
  const activeCount = stores?.filter(s => !s.is_blocked && s.is_marketplace_visible !== false).length || 0;
  const hiddenCount = stores?.filter(s => s.is_marketplace_visible === false && !s.is_blocked).length || 0;

  const showStoreDetails = (store: StoreWithStats) => {
    setSelectedStore(store);
    setDetailsOpen(true);
  };

  const viewStorePublic = (slug: string) => {
    window.open(`/store/${slug}`, "_blank");
  };

  const openBlockDialog = (store: StoreWithStats) => {
    setStoreToBlock(store);
    setBlockReason("");
    setBlockDialogOpen(true);
  };

  const openUnblockDialog = (store: StoreWithStats) => {
    setStoreToUnblock(store);
    setUnblockDialogOpen(true);
  };

  const handleBlockStore = () => {
    if (!storeToBlock || !blockReason.trim()) {
      toast.error("Informe o motivo do bloqueio");
      return;
    }
    blockStoreMutation.mutate({ storeId: storeToBlock.id, reason: blockReason });
  };

  const handleUnblockStore = () => {
    if (!storeToUnblock) return;
    unblockStoreMutation.mutate(storeToUnblock.id);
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
      <div className="grid gap-4 md:grid-cols-6">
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
              <Ban className="w-4 h-4 text-destructive" />
              Bloqueadas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{blockedCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <EyeOff className="w-4 h-4 text-amber-600" />
              Ocultas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{hiddenCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-600" />
              Produtos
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
              Pedidos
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
              Faturamento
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
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, cidade ou email do dono..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
              <TabsList>
                <TabsTrigger value="all">Todas ({stores?.length || 0})</TabsTrigger>
                <TabsTrigger value="active">Ativas ({activeCount})</TabsTrigger>
                <TabsTrigger value="hidden" className="text-amber-600">
                  Ocultas ({hiddenCount})
                </TabsTrigger>
                <TabsTrigger value="blocked" className="text-destructive">
                  Bloqueadas ({blockedCount})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Stores Table */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Loja</TableHead>
                <TableHead>Status</TableHead>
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
                <TableRow key={store.id} className={store.is_blocked ? "bg-destructive/5" : ""}>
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
                    <div className="flex flex-col gap-1">
                      {store.is_blocked ? (
                        <Badge variant="destructive" className="gap-1 w-fit">
                          <Ban className="w-3 h-3" />
                          Bloqueada
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1 border-green-500 text-green-600 w-fit">
                          <Unlock className="w-3 h-3" />
                          Ativa
                        </Badge>
                      )}
                      {/* Marketplace Visibility Badge */}
                      {!store.is_blocked && (
                        <Badge 
                          variant={store.is_marketplace_visible !== false ? "secondary" : "outline"}
                          className={`gap-1 w-fit cursor-pointer transition-colors ${
                            store.is_marketplace_visible !== false 
                              ? "bg-blue-100 text-blue-700 hover:bg-blue-200" 
                              : "border-amber-500 text-amber-600 hover:bg-amber-50"
                          }`}
                          onClick={() => toggleVisibilityMutation.mutate({ 
                            storeId: store.id, 
                            isVisible: store.is_marketplace_visible === false 
                          })}
                        >
                          {store.is_marketplace_visible !== false ? (
                            <>
                              <Globe className="w-3 h-3" />
                              Visível
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" />
                              Oculta
                            </>
                          )}
                        </Badge>
                      )}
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
                      {store.is_blocked ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openUnblockDialog(store)}
                          className="text-green-600 border-green-200 hover:bg-green-50"
                        >
                          <Unlock className="w-4 h-4" />
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openBlockDialog(store)}
                          className="text-destructive border-destructive/20 hover:bg-destructive/10"
                        >
                          <Lock className="w-4 h-4" />
                        </Button>
                      )}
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
                <div className="flex-1">
                  <h3 className="text-xl font-bold">{selectedStore.name}</h3>
                  <p className="text-sm text-muted-foreground">/{selectedStore.slug}</p>
                </div>
                {selectedStore.is_blocked ? (
                  <Badge variant="destructive" className="gap-1">
                    <Ban className="w-3 h-3" />
                    Bloqueada
                  </Badge>
                ) : (
                  <Badge variant="outline" className="gap-1 border-green-500 text-green-600">
                    <Unlock className="w-3 h-3" />
                    Ativa
                  </Badge>
                )}
              </div>

              {selectedStore.is_blocked && selectedStore.blocked_reason && (
                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-destructive font-medium text-sm mb-1">
                    <AlertTriangle className="w-4 h-4" />
                    Motivo do Bloqueio
                  </div>
                  <p className="text-sm">{selectedStore.blocked_reason}</p>
                  {selectedStore.blocked_at && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Bloqueado em: {new Date(selectedStore.blocked_at).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </p>
                  )}
                </div>
              )}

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
                  variant="outline"
                  className="flex-1"
                  onClick={() => viewStorePublic(selectedStore.slug)}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Ver Loja Pública
                </Button>
                {selectedStore.is_blocked ? (
                  <Button
                    className="flex-1"
                    onClick={() => {
                      setDetailsOpen(false);
                      openUnblockDialog(selectedStore);
                    }}
                  >
                    <Unlock className="w-4 h-4 mr-2" />
                    Desbloquear Loja
                  </Button>
                ) : (
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => {
                      setDetailsOpen(false);
                      openBlockDialog(selectedStore);
                    }}
                  >
                    <Lock className="w-4 h-4 mr-2" />
                    Bloquear Loja
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Block Store Dialog */}
      <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Ban className="w-5 h-5" />
              Bloquear Loja
            </DialogTitle>
            <DialogDescription>
              Esta ação irá suspender a loja "{storeToBlock?.name}". O lojista não poderá acessar o painel administrativo e a loja será ocultada do marketplace.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg p-3">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-medium text-sm mb-1">
                <AlertTriangle className="w-4 h-4" />
                Consequências do bloqueio
              </div>
              <ul className="text-sm text-amber-600 dark:text-amber-500 list-disc list-inside space-y-1">
                <li>Loja oculta do marketplace</li>
                <li>Produtos não aparecem nas buscas</li>
                <li>Lojista vê tela de suspensão ao tentar acessar</li>
                <li>Link direto da loja mostra "indisponível"</li>
              </ul>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                Motivo do bloqueio <span className="text-destructive">*</span>
              </label>
              <Textarea
                placeholder="Ex: Pagamento em atraso desde 01/12/2025"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                Este motivo será exibido ao lojista na tela de bloqueio.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setBlockDialogOpen(false)}>
              Cancelar
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleBlockStore}
              disabled={!blockReason.trim() || blockStoreMutation.isPending}
            >
              {blockStoreMutation.isPending ? "Bloqueando..." : "Bloquear Loja"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unblock Store Dialog */}
      <AlertDialog open={unblockDialogOpen} onOpenChange={setUnblockDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Unlock className="w-5 h-5 text-green-600" />
              Desbloquear Loja
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja desbloquear a loja "{storeToUnblock?.name}"? A loja voltará a aparecer no marketplace e o lojista poderá acessar o painel novamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleUnblockStore}
              disabled={unblockStoreMutation.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              {unblockStoreMutation.isPending ? "Desbloqueando..." : "Desbloquear"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SuperAdminStores;