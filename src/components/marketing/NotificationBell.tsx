import { useState } from "react";
import { Bell, Info, AlertTriangle, CheckCircle, XCircle, ExternalLink, CheckCheck, Clock } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const typeConfig: Record<string, { icon: any; color: string; label: string }> = {
  info: { icon: Info, color: "text-blue-500", label: "Informação" },
  warning: { icon: AlertTriangle, color: "text-yellow-500", label: "Aviso" },
  success: { icon: CheckCircle, color: "text-green-500", label: "Sucesso" },
  error: { icon: XCircle, color: "text-red-500", label: "Erro" },
};

export function NotificationBell() {
  const { userId } = useUnifiedAuth();
  const queryClient = useQueryClient();
  const [selectedNotification, setSelectedNotification] = useState<any>(null);

  const { data: notifications } = useQuery({
    queryKey: ["user-notifications", userId],
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from("marketing_notifications")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) throw error;

      return data || [];
    },
    enabled: !!userId,
  });

  // Per-user read receipts (only the current user's rows are visible via RLS)
  const { data: readIds } = useQuery({
    queryKey: ["notification-read-receipts", userId],
    queryFn: async () => {
      if (!userId) return new Set<string>();
      const { data, error } = await supabase
        .from("notification_read_receipts")
        .select("notification_id")
        .eq("user_id", userId);
      if (error) throw error;
      return new Set((data || []).map((r: any) => r.notification_id as string));
    },
    enabled: !!userId,
  });

  const unreadNotifications = (notifications || []).filter(
    (n) => !readIds?.has(n.id)
  );

  const unreadCount = unreadNotifications.length;

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      if (!userId) return;
      if (readIds?.has(notificationId)) return;

      const { error } = await supabase
        .from("notification_read_receipts")
        .insert({ notification_id: notificationId, user_id: userId });

      // Ignore duplicate-key errors (already marked as read in another tab)
      if (error && (error as any).code !== "23505") throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notification-read-receipts", userId] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      if (!userId || !unreadNotifications.length) return;

      const rows = unreadNotifications.map((n) => ({
        notification_id: n.id,
        user_id: userId,
      }));

      const { error } = await supabase
        .from("notification_read_receipts")
        .insert(rows);

      if (error && (error as any).code !== "23505") throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notification-read-receipts", userId] });
      toast.success("Todas notificações marcadas como lidas");
    },
  });

  const handleNotificationClick = (notification: any) => {
    markAsReadMutation.mutate(notification.id);
    setSelectedNotification(notification);
  };

  const handleGoToLink = () => {
    if (selectedNotification?.link_url) {
      window.open(selectedNotification.link_url, "_blank");
      setSelectedNotification(null);
    }
  };

  const isRead = (notification: any) => !!readIds?.has(notification.id);

  if (!userId) return null;

  const selected = selectedNotification;
  const selectedType = selected ? (typeConfig[selected.type || "info"] || typeConfig.info) : null;
  const SelectedIcon = selectedType?.icon || Info;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <Badge
                variant="destructive"
                className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
              >
                {unreadCount > 9 ? "9+" : unreadCount}
              </Badge>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <div className="p-2 font-semibold border-b flex items-center justify-between">
            <span>Notificações</span>
            {unreadCount > 0 && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-auto p-1 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => markAllAsReadMutation.mutate()}
              >
                <CheckCheck className="h-3 w-3 mr-1" />
                Marcar todas como lidas
              </Button>
            )}
          </div>
          
          {notifications?.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              Nenhuma notificação
            </div>
          ) : (
            <>
              {notifications?.map((notification) => {
                const type = typeConfig[notification.type || "info"] || typeConfig.info;
                const TypeIcon = type.icon;
                const read = isRead(notification);
                
                return (
                  <DropdownMenuItem 
                    key={notification.id} 
                    className={`group flex items-start gap-3 p-3 cursor-pointer ${read ? "opacity-60" : ""}`}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <TypeIcon className={`h-5 w-5 mt-0.5 flex-shrink-0 ${type.color} group-focus:text-white group-data-[highlighted]:text-white`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-medium text-sm line-clamp-2 ${read ? "" : "font-semibold"}`}>
                          {notification.title}
                        </span>
                        {!read && (
                          <span className="h-2 w-2 rounded-full bg-primary group-focus:bg-white group-data-[highlighted]:bg-white flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground group-focus:text-white/80 group-data-[highlighted]:text-white/80 line-clamp-3 mt-0.5">
                        {notification.message}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-muted-foreground/70 group-focus:text-white/60 group-data-[highlighted]:text-white/60 flex items-center gap-1">
                          <Clock className="h-2.5 w-2.5" />
                          {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true, locale: ptBR })}
                        </span>
                        {notification.link_url && (
                          <span className="text-xs text-primary group-focus:text-white group-data-[highlighted]:text-white flex items-center gap-1">
                            <ExternalLink className="h-3 w-3" />
                            Ver mais
                          </span>
                        )}
                      </div>
                    </div>
                  </DropdownMenuItem>
                );
              })}
              
              {notifications && notifications.length > 5 && (
                <>
                  <DropdownMenuSeparator />
                  <div className="p-2 text-center">
                    <span className="text-xs text-muted-foreground">
                      Mostrando últimas {notifications.length} notificações
                    </span>
                  </div>
                </>
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Sheet open={!!selectedNotification} onOpenChange={(open) => !open && setSelectedNotification(null)}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          {selected && selectedType && (
            <>
              <SheetHeader className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className={cn("p-3 rounded-xl", `${selectedType.color} bg-muted`)}>
                    <SelectedIcon className="h-5 w-5" />
                  </div>
                  <span className={cn("text-xs px-2.5 py-1 rounded-full font-medium bg-muted", selectedType.color)}>
                    {selectedType.label}
                  </span>
                </div>
                <SheetTitle className="text-xl font-semibold leading-snug text-left">{selected.title}</SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground/70 text-left">
                  {format(new Date(selected.created_at), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })}
                </SheetDescription>
              </SheetHeader>

              <ScrollArea className="mt-6 max-h-[calc(100vh-16rem)]">
                <div className="space-y-6 pr-4">
                  <p className="text-base text-foreground leading-relaxed whitespace-pre-wrap">
                    {selected.message}
                  </p>
                </div>
              </ScrollArea>

              <div className="flex flex-col gap-2 pt-4 mt-4 border-t">
                {selected.link_url && (
                  <Button onClick={handleGoToLink} className="w-full gap-2">
                    <ExternalLink className="h-4 w-4" />
                    Ver mais detalhes
                  </Button>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
