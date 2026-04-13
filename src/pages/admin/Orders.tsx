import { useState, useMemo } from "react";
import { SEOHead } from "@/components/SEOHead";
import { Search, Info, Plus, Phone, Calendar, DollarSign, Trash2, FileText, LayoutGrid, List, ShoppingCart, Filter } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format, subDays, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { OrderDetailsDialog } from "@/components/admin/OrderDetailsDialog";
import { CreateOrderDialog } from "@/components/admin/CreateOrderDialog";
import { SalesPipelineBoard } from "@/components/admin/sales-pipeline/SalesPipelineBoard";
import { PipelineMetrics } from "@/components/admin/sales-pipeline/PipelineMetrics";
import { AbandonedCartsTable } from "@/components/admin/abandoned-carts/AbandonedCartsTable";
import { AbandonedCartsPipelineBoard } from "@/components/admin/abandoned-carts/AbandonedCartsPipelineBoard";
import { CartMetricsCards } from "@/components/admin/abandoned-carts/CartMetricsCards";
import { CartStatusFilterButtons, type CartStatusFilter } from "@/components/admin/abandoned-carts/CartStatusFilter";
import { toast } from "sonner";
import { exportOrdersToPDF } from "@/lib/exports";
import { FeatureGate } from "@/components/admin/FeatureGate";
import { formatCurrency } from "@/lib/utils";

type PeriodFilter = "today" | "7days" | "30days" | "90days" | "all";

const periodOptions: { value: PeriodFilter; label: string }[] = [
  { value: "today", label: "Hoje" },
  { value: "7days", label: "7 dias" },
  { value: "30days", label: "30 dias" },
  { value: "90days", label: "90 dias" },
  { value: "all", label: "Máximo" },
];

const getDateFromPeriod = (period: PeriodFilter): Date | null => {
  const now = new Date();
  switch (period) {
    case "today":
      return startOfDay(now);
    case "7days":
      return subDays(now, 7);
    case "30days":
      return subDays(now, 30);
    case "90days":
      return subDays(now, 90);
    case "all":
      return null;
  }
};

const Orders = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [deleteOrderId, setDeleteOrderId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"pipeline" | "list">("pipeline");
  const [cartViewMode, setCartViewMode] = useState<"pipeline" | "list">("pipeline");
  const [activeTab, setActiveTab] = useState("orders");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("30days");
  const [cartStatusFilter, setCartStatusFilter] = useState<CartStatusFilter>("all");
  const [selectedAbandonedCart, setSelectedAbandonedCart] = useState<any>(null);
  const isMobile = useIsMobile();

  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      return user;
    },
  });

  const { data: store } = useQuery({
    queryKey: ["store", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
  });

  const { data: orders = [], refetch: refetchOrders } = useQuery({
    queryKey: ["orders", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("store_id", store!.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  const { data: abandonedCarts = [], refetch: refetchCarts } = useQuery({
    queryKey: ["abandoned-carts", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("abandoned_carts")
        .select("*")
        .eq("store_id", store!.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  // Filter carts by status
  const filterCartsByStatus = (carts: typeof abandonedCarts) => {
    if (cartStatusFilter === "all") return carts;
    
    return carts.filter(cart => {
      if (cartStatusFilter === "recovered") {
        return cart.status === "recovered" || cart.recovered_at;
      }
      if (cartStatusFilter === "abandoned") {
        return (!cart.status || cart.status === "abandoned") && !cart.recovered_at;
      }
      return cart.status === cartStatusFilter;
    });
  };

  // Get counts for filter badges
  const getCartStatusCounts = (carts: typeof abandonedCarts) => {
    const abandoned = carts.filter(c => (!c.status || c.status === "abandoned") && !c.recovered_at).length;
    const contacted = carts.filter(c => c.status === "contacted").length;
    const recovered = carts.filter(c => c.status === "recovered" || c.recovered_at).length;
    const lost = carts.filter(c => c.status === "lost").length;
    const expired = carts.filter(c => c.status === "expired").length;
    
    return {
      all: carts.length,
      abandoned,
      contacted,
      recovered,
      lost,
      expired,
    };
  };

  // Filter data by period
  const filterByPeriod = <T extends { created_at: string | null }>(items: T[]): T[] => {
    const startDate = getDateFromPeriod(periodFilter);
    if (!startDate) return items;
    
    return items.filter(item => {
      if (!item.created_at) return false;
      return new Date(item.created_at) >= startDate;
    });
  };

  const filteredOrdersByPeriod = useMemo(() => filterByPeriod(orders), [orders, periodFilter]);
  const filteredCartsByPeriod = useMemo(() => filterByPeriod(abandonedCarts), [abandonedCarts, periodFilter]);
  const filteredCartsByStatusAndPeriod = useMemo(
    () => filterCartsByStatus(filteredCartsByPeriod), 
    [filteredCartsByPeriod, cartStatusFilter]
  );
  const cartStatusCounts = useMemo(
    () => getCartStatusCounts(filteredCartsByPeriod), 
    [filteredCartsByPeriod]
  );

  const filteredOrders = filteredOrdersByPeriod.filter((order) => {
    const query = searchQuery.toLowerCase();
    return (
      order.order_number.toLowerCase().includes(query) ||
      order.customer_name.toLowerCase().includes(query) ||
      order.customer_phone.includes(query)
    );
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      pending: { variant: "secondary", label: "Pendente" },
      converted: { variant: "default", label: "Convertido" },
      cancelled: { variant: "destructive", label: "Cancelado" },
    };
    const config = variants[status] || variants.pending;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from("orders")
        .update({ status: newStatus as "pending" | "converted" | "cancelled" })
        .eq("id", orderId);

      if (error) throw error;

      toast.success("Status atualizado com sucesso!");
      refetchOrders();
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Erro ao atualizar status");
    }
  };

  const handleDeleteOrder = async () => {
    if (!deleteOrderId) return;

    try {
      const { error } = await supabase
        .from("orders")
        .delete()
        .eq("id", deleteOrderId);

      if (error) throw error;

      toast.success("Pedido excluído com sucesso!");
      setDeleteOrderId(null);
      refetchOrders();
    } catch (error) {
      console.error("Error deleting order:", error);
      toast.error("Erro ao excluir pedido");
    }
  };

  const exportToPDF = () => {
    if (!orders || orders.length === 0) {
      toast.error("Não há pedidos para exportar");
      return;
    }

    exportOrdersToPDF(orders, `pedidos_${format(new Date(), "dd-MM-yyyy")}.pdf`, store?.name);
    toast.success("PDF gerado com sucesso!");
  };

  const refetch = () => {
    refetchOrders();
    refetchCarts();
  };

  return (
    <FeatureGate 
      feature="orders_management" 
      featureLabel="Gestão de Pedidos"
      description="Receba e gerencie pedidos da sua vitrine online."
      benefits={["Pipeline de vendas", "Recuperação de carrinhos", "Notificações de pedidos", "Relatórios de vendas"]}
    >
      <div className="space-y-6">
      <SEOHead
        title="Pedidos - Admin"
        description="Gerencie seus pedidos e carrinhos abandonados"
        noindex={true}
      />
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-gradient-primary">Pipeline de Vendas</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Gerencie pedidos e recupere carrinhos abandonados</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button onClick={() => setCreateDialogOpen(true)} className="gap-2 flex-1 sm:flex-initial shadow-sm hover:shadow-md transition-all" size={isMobile ? "sm" : "default"}>
            <Plus className="w-4 h-4" />
            {!isMobile && "Lançar Pedido"}
          </Button>
          <Button variant="outline" size="sm" className="gap-2 flex-1 sm:flex-initial shadow-sm hover:shadow-md transition-all" onClick={exportToPDF}>
            <FileText className="w-4 h-4" />
            {!isMobile ? "Exportar PDF" : "PDF"}
          </Button>
        </div>
      </div>

      {/* Period Filter */}
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Período:</span>
        <div className="flex gap-1 flex-wrap">
          {periodOptions.map((option) => (
            <Button
              key={option.value}
              variant={periodFilter === option.value ? "default" : "outline"}
              size="sm"
              onClick={() => setPeriodFilter(option.value)}
              className="h-8"
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Metrics */}
      <PipelineMetrics orders={filteredOrdersByPeriod} abandonedCarts={filteredCartsByPeriod} />

      {/* Tabs: Orders vs Abandoned Carts */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <TabsList>
            <TabsTrigger value="orders" className="gap-2">
              <DollarSign className="w-4 h-4" />
              Pedidos
            </TabsTrigger>
            <TabsTrigger value="abandoned" className="gap-2">
              <ShoppingCart className="w-4 h-4" />
              Abandonados
              {abandonedCarts.length > 0 && (
                <Badge variant="secondary" className="ml-1">{abandonedCarts.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {activeTab === "orders" && (
            <div className="flex gap-2">
              <Button
                variant={viewMode === "pipeline" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("pipeline")}
                className="gap-2"
              >
                <LayoutGrid className="w-4 h-4" />
                {!isMobile && "Kanban"}
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="gap-2"
              >
                <List className="w-4 h-4" />
                {!isMobile && "Lista"}
              </Button>
            </div>
          )}

          {activeTab === "abandoned" && (
            <div className="flex gap-2">
              <Button
                variant={cartViewMode === "pipeline" ? "default" : "outline"}
                size="sm"
                onClick={() => setCartViewMode("pipeline")}
                className="gap-2"
              >
                <LayoutGrid className="w-4 h-4" />
                {!isMobile && "Kanban"}
              </Button>
              <Button
                variant={cartViewMode === "list" ? "default" : "outline"}
                size="sm"
                onClick={() => setCartViewMode("list")}
                className="gap-2"
              >
                <List className="w-4 h-4" />
                {!isMobile && "Lista"}
              </Button>
            </div>
          )}
        </div>

        <TabsContent value="orders" className="mt-4 space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por número, cliente ou telefone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Pipeline or List View */}
          {viewMode === "pipeline" ? (
            <SalesPipelineBoard
              orders={filteredOrders || []}
              onViewDetails={setSelectedOrderId}
              onStatusChange={handleStatusChange}
            />
          ) : isMobile ? (
            <div className="space-y-3">
              {filteredOrders?.map((order) => (
                <Card key={order.id} className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="font-bold text-sm">{order.order_number}</div>
                      <div className="text-sm text-muted-foreground">{order.customer_name}</div>
                    </div>
                    {getStatusBadge(order.status)}
                  </div>
                  
                  <div className="space-y-2 text-sm mb-3">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      {format(new Date(order.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="w-4 h-4" />
                      {order.customer_phone}
                    </div>
                    <div className="flex items-center gap-2 font-semibold text-green-600">
                      <DollarSign className="w-4 h-4" />
                      R$ {order.total_amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Select
                      value={order.status}
                      onValueChange={(value) => handleStatusChange(order.id, value)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue>
                          {getStatusBadge(order.status)}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">
                          <Badge variant="secondary">Pendente</Badge>
                        </SelectItem>
                        <SelectItem value="converted">
                          <Badge variant="default">Convertido</Badge>
                        </SelectItem>
                        <SelectItem value="cancelled">
                          <Badge variant="destructive">Cancelado</Badge>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedOrderId(order.id)}
                    >
                      <Info className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteOrderId(order.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Número</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders?.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">{order.order_number}</TableCell>
                      <TableCell>{order.customer_name}</TableCell>
                      <TableCell>
                        {format(new Date(order.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                      </TableCell>
                      <TableCell>R$ {order.total_amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                      <TableCell>
                        <Select
                          value={order.status}
                          onValueChange={(value) => handleStatusChange(order.id, value)}
                        >
                          <SelectTrigger className="w-[140px]">
                            <SelectValue>
                              {getStatusBadge(order.status)}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary">Pendente</Badge>
                              </div>
                            </SelectItem>
                            <SelectItem value="converted">
                              <div className="flex items-center gap-2">
                                <Badge variant="default">Convertido</Badge>
                              </div>
                            </SelectItem>
                            <SelectItem value="cancelled">
                              <div className="flex items-center gap-2">
                                <Badge variant="destructive">Cancelado</Badge>
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedOrderId(order.id)}
                            title="Ver detalhes"
                          >
                            <Info className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteOrderId(order.id)}
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            title="Excluir pedido"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="abandoned" className="mt-4 space-y-4">
          {/* Cart Metrics */}
          <CartMetricsCards carts={filteredCartsByPeriod} />
          
          {cartViewMode === "pipeline" ? (
            <AbandonedCartsPipelineBoard
              carts={filteredCartsByPeriod}
              onViewDetails={(cart) => {
                // Use the table's detail dialog by setting it as selected
                setSelectedAbandonedCart(cart);
              }}
              onWhatsApp={(cart) => {
                if (!cart.customer_phone) {
                  toast.error("Este carrinho não tem telefone de contato");
                  return;
                }
                const phone = cart.customer_phone.replace(/\D/g, "");
                const message = encodeURIComponent(
                  `Olá${cart.customer_name ? ` ${cart.customer_name}` : ""}! 👋\n\nVi que você deixou alguns itens no carrinho.\n\n💰 Total: ${formatCurrency(cart.cart_total)}\n\nPosso ajudar a finalizar sua compra?`
                );
                window.open(`https://wa.me/55${phone}?text=${message}`, "_blank");
              }}
              onRefetch={refetchCarts}
            />
          ) : (
            <>
              {/* Status Filter */}
              <CartStatusFilterButtons
                value={cartStatusFilter}
                onChange={setCartStatusFilter}
                counts={cartStatusCounts}
              />

              {/* Carts Table */}
              <AbandonedCartsTable
                carts={filteredCartsByStatusAndPeriod}
                storeWhatsapp={store?.whatsapp || ""}
                onRefetch={refetchCarts}
              />
            </>
          )}
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <OrderDetailsDialog
        orderId={selectedOrderId}
        open={!!selectedOrderId}
        onOpenChange={(open) => !open && setSelectedOrderId(null)}
        onRefetch={refetchOrders}
        onDelete={(orderId) => setDeleteOrderId(orderId)}
      />

      <CreateOrderDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        storeId={store?.id}
        onSuccess={refetch}
      />

      <AlertDialog open={!!deleteOrderId} onOpenChange={(open) => !open && setDeleteOrderId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este pedido? Esta ação não pode ser desfeita.
              Todos os itens e informações do pedido serão permanentemente removidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteOrder}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir Pedido
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </div>
    </FeatureGate>
  );
};

export default Orders;
