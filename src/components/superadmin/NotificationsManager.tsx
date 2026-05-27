import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { 
  Bell, Plus, Trash2, Edit, Info, AlertTriangle, CheckCircle, XCircle, 
  Users, Store, Calendar, ExternalLink, Eye
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string | null;
  target_audience: string | null;
  target_store_id: string | null;
  link_url: string | null;
  is_active: boolean | null;
  read_count?: number;
  start_date: string | null;
  end_date: string | null;
  created_at: string | null;
}

const typeConfig: Record<string, { label: string; color: string; icon: any }> = {
  info: { label: "Info", color: "bg-blue-500", icon: Info },
  warning: { label: "Aviso", color: "bg-yellow-500", icon: AlertTriangle },
  success: { label: "Sucesso", color: "bg-green-500", icon: CheckCircle },
  error: { label: "Alerta", color: "bg-red-500", icon: XCircle },
};

const audienceConfig: Record<string, { label: string; icon: any }> = {
  all: { label: "Todos", icon: Users },
  customers: { label: "Clientes", icon: Users },
  store_owners: { label: "Lojistas", icon: Store },
};

export default function NotificationsManager() {
  const queryClient = useQueryClient();
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [hasDateRange, setHasDateRange] = useState(false);

  // Fetch notifications
  const { data: notifications, isLoading } = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketing_notifications")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;

      // Fetch per-notification read counts from the receipts table
      const ids = (data || []).map((n: any) => n.id);
      const counts: Record<string, number> = {};
      if (ids.length > 0) {
        const { data: receipts } = await supabase
          .from("notification_read_receipts")
          .select("notification_id")
          .in("notification_id", ids);
        (receipts || []).forEach((r: any) => {
          counts[r.notification_id] = (counts[r.notification_id] || 0) + 1;
        });
      }

      return (data || []).map((n: any) => ({
        ...n,
        read_count: counts[n.id] || 0,
      })) as Notification[];
    },
  });

  // Fetch stores for targeting
  const { data: stores } = useQuery({
    queryKey: ["all-stores-simple"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("id, name")
        .order("name", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // Save notification mutation
  const saveNotificationMutation = useMutation({
    mutationFn: async (data: Partial<Notification> & { has_date_range?: boolean }) => {
      if (data.id) {
        const { error } = await supabase
          .from("marketing_notifications")
          .update({
            title: data.title,
            message: data.message,
            type: data.type,
            target_audience: data.target_audience,
            target_store_id: data.target_store_id || null,
            link_url: data.link_url || null,
            is_active: data.is_active,
            has_date_range: data.has_date_range,
            start_date: data.has_date_range ? data.start_date || null : null,
            end_date: data.has_date_range ? data.end_date || null : null,
          })
          .eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("marketing_notifications")
          .insert({
            title: data.title,
            message: data.message,
            type: data.type || "info",
            target_audience: data.target_audience || "all",
            target_store_id: data.target_store_id || null,
            link_url: data.link_url || null,
            is_active: data.is_active ?? true,
            has_date_range: data.has_date_range ?? false,
            start_date: data.has_date_range ? data.start_date || null : null,
            end_date: data.has_date_range ? data.end_date || null : null,
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      toast.success("Notificação salva com sucesso!");
      setDialogOpen(false);
      setSelectedNotification(null);
      setHasDateRange(false);
    },
    onError: (error) => {
      toast.error("Erro ao salvar notificação");
      console.error(error);
    },
  });

  // Delete notification mutation
  const deleteNotificationMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("marketing_notifications")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      toast.success("Notificação excluída!");
    },
  });

  // Toggle active mutation
  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("marketing_notifications")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      toast.success("Status atualizado!");
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    saveNotificationMutation.mutate({
      id: selectedNotification?.id,
      title: formData.get("title") as string,
      message: formData.get("message") as string,
      type: formData.get("type") as string,
      target_audience: formData.get("target_audience") as string,
      target_store_id: formData.get("target_store_id") === "none" ? null : formData.get("target_store_id") as string || null,
      link_url: formData.get("link_url") as string || null,
      is_active: formData.get("is_active") === "on",
      has_date_range: hasDateRange,
      start_date: hasDateRange ? formData.get("start_date") as string || null : null,
      end_date: hasDateRange ? formData.get("end_date") as string || null : null,
    });
  };

  const openNewDialog = () => {
    setSelectedNotification(null);
    setHasDateRange(false);
    setDialogOpen(true);
  };

  const openEditDialog = (notification: Notification) => {
    setSelectedNotification(notification);
    setHasDateRange((notification as any).has_date_range || false);
    setDialogOpen(true);
  };

  // Stats
  const totalNotifications = notifications?.length || 0;
  const activeNotifications = notifications?.filter(n => n.is_active)?.length || 0;
  const totalReads = notifications?.reduce((acc, n) => {
    const readBy = Array.isArray(n.read_by) ? n.read_by : [];
    return acc + readBy.length;
  }, 0) || 0;
  const scheduledNotifications = notifications?.filter(n => {
    if (!n.start_date) return false;
    return new Date(n.start_date) > new Date();
  })?.length || 0;

  // Filtered notifications
  const filteredNotifications = notifications?.filter(n => {
    if (filter === "all") return true;
    if (filter === "active") return n.is_active;
    if (filter === "inactive") return !n.is_active;
    return true;
  });

  const getReadCount = (notification: Notification) => {
    const readBy = Array.isArray(notification.read_by) ? notification.read_by : [];
    return readBy.length;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return null;
    return new Date(dateStr).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10">
                <Bell className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalNotifications}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-green-500/10">
                <CheckCircle className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeNotifications}</p>
                <p className="text-xs text-muted-foreground">Ativas</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-blue-500/10">
                <Eye className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalReads}</p>
                <p className="text-xs text-muted-foreground">Leituras</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-yellow-500/10">
                <Calendar className="h-5 w-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{scheduledNotifications}</p>
                <p className="text-xs text-muted-foreground">Agendadas</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Filtrar por status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            <SelectItem value="active">Ativas</SelectItem>
            <SelectItem value="inactive">Inativas</SelectItem>
          </SelectContent>
        </Select>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNewDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Nova Notificação
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {selectedNotification?.id ? "Editar" : "Nova"} Notificação
              </DialogTitle>
              <DialogDescription className="sr-only">
                Gerenciar notificação de marketing
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Título *</Label>
                <Input 
                  id="title" 
                  name="title" 
                  required 
                  defaultValue={selectedNotification?.title || ""} 
                  placeholder="Ex: Promoção de Black Friday"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="message">Mensagem *</Label>
                <Textarea 
                  id="message" 
                  name="message" 
                  required 
                  defaultValue={selectedNotification?.message || ""} 
                  placeholder="Conteúdo da notificação..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Tipo</Label>
                  <Select name="type" defaultValue={selectedNotification?.type || "info"}>
                    <SelectTrigger>
                      <SelectValue placeholder="Tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="info">ℹ️ Info</SelectItem>
                      <SelectItem value="warning">⚠️ Aviso</SelectItem>
                      <SelectItem value="success">✅ Sucesso</SelectItem>
                      <SelectItem value="error">🚨 Alerta</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="target_audience">Público-alvo</Label>
                  <Select name="target_audience" defaultValue={selectedNotification?.target_audience || "all"}>
                    <SelectTrigger>
                      <SelectValue placeholder="Público" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">👥 Todos</SelectItem>
                      <SelectItem value="customers">🛒 Clientes</SelectItem>
                      <SelectItem value="store_owners">🏪 Lojistas</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="target_store_id">Loja específica (opcional)</Label>
                <Select name="target_store_id" defaultValue={selectedNotification?.target_store_id || "none"}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma loja (opcional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhuma (todos do público)</SelectItem>
                    {stores?.map(store => (
                      <SelectItem key={store.id} value={store.id}>
                        {store.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="link_url">Link de ação (opcional)</Label>
                <Input 
                  id="link_url" 
                  name="link_url" 
                  type="url"
                  defaultValue={selectedNotification?.link_url || ""} 
                  placeholder="https://..."
                />
              </div>

              {/* Date Range Section */}
              <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base font-medium">Período de Vigência</Label>
                    <p className="text-xs text-muted-foreground">
                      {hasDateRange ? "Definir datas de início e término" : "Vitalício (ativo até desativar)"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="has_date_range"
                      checked={hasDateRange}
                      onCheckedChange={setHasDateRange}
                    />
                    <Label htmlFor="has_date_range" className="text-sm">
                      {hasDateRange ? "Com período" : "Vitalício"}
                    </Label>
                  </div>
                </div>
                
                {hasDateRange && (
                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div className="space-y-2">
                      <Label htmlFor="start_date">Data início</Label>
                      <Input 
                        id="start_date" 
                        name="start_date" 
                        type="date"
                        defaultValue={selectedNotification?.start_date?.split("T")[0] || ""} 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="end_date">Data fim</Label>
                      <Input 
                        id="end_date" 
                        name="end_date" 
                        type="date"
                        defaultValue={selectedNotification?.end_date?.split("T")[0] || ""} 
                      />
                    </div>
                  </div>
                )}
                
                {!hasDateRange && (
                  <Badge variant="secondary" className="mt-2">
                    <Calendar className="h-3 w-3 mr-1" />
                    Notificação vitalícia
                  </Badge>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Switch 
                  id="is_active" 
                  name="is_active" 
                  defaultChecked={selectedNotification?.is_active !== false} 
                />
                <Label htmlFor="is_active">Notificação ativa</Label>
              </div>

              <Button type="submit" className="w-full" disabled={saveNotificationMutation.isPending}>
                {saveNotificationMutation.isPending ? "Salvando..." : "Salvar Notificação"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Notifications List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : filteredNotifications?.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Bell className="h-12 w-12 mb-4" />
            <p>Nenhuma notificação encontrada</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredNotifications?.map((notification) => {
            const type = typeConfig[notification.type || "info"] || typeConfig.info;
            const audience = audienceConfig[notification.target_audience || "all"] || audienceConfig.all;
            const TypeIcon = type.icon;
            const AudienceIcon = audience.icon;
            const readCount = getReadCount(notification);
            
            const now = new Date();
            const startDate = notification.start_date ? new Date(notification.start_date) : null;
            const endDate = notification.end_date ? new Date(notification.end_date) : null;
            const isScheduled = startDate && startDate > now;
            const isExpired = endDate && endDate < now;

            return (
              <Card key={notification.id} className={isExpired ? "opacity-60" : ""}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-full ${type.color} text-white`}>
                        <TypeIcon className="h-4 w-4" />
                      </div>
                      <div className="space-y-1">
                        <CardTitle className="text-base">{notification.title}</CardTitle>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="outline" className="gap-1 text-xs">
                            <AudienceIcon className="h-3 w-3" />
                            {audience.label}
                          </Badge>
                          <Badge variant="secondary" className="gap-1 text-xs">
                            <Eye className="h-3 w-3" />
                            {readCount} leitura{readCount !== 1 ? "s" : ""}
                          </Badge>
                          {notification.link_url && (
                            <Badge variant="outline" className="gap-1 text-xs">
                              <ExternalLink className="h-3 w-3" />
                              Link
                            </Badge>
                          )}
                          {isScheduled && <Badge className="bg-yellow-500 text-xs">Agendada</Badge>}
                          {isExpired && <Badge className="bg-red-500 text-xs">Expirada</Badge>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={notification.is_active || false}
                        onCheckedChange={(checked) => 
                          toggleActiveMutation.mutate({ id: notification.id, is_active: checked })
                        }
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {notification.message}
                  </p>
                  {(startDate || endDate) && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                      <Calendar className="h-3 w-3" />
                      {startDate && endDate ? (
                        <span>{formatDate(notification.start_date)} até {formatDate(notification.end_date)}</span>
                      ) : startDate ? (
                        <span>A partir de {formatDate(notification.start_date)}</span>
                      ) : endDate ? (
                        <span>Até {formatDate(notification.end_date)}</span>
                      ) : null}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEditDialog(notification)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Editar
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive" 
                      onClick={() => deleteNotificationMutation.mutate(notification.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Excluir
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
