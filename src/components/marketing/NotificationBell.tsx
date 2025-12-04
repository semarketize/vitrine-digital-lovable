import { Bell, Info, AlertTriangle, CheckCircle, XCircle, ExternalLink, CheckCheck, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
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
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { toast } from "sonner";

const typeConfig: Record<string, { icon: any; color: string }> = {
  info: { icon: Info, color: "text-blue-500" },
  warning: { icon: AlertTriangle, color: "text-yellow-500" },
  success: { icon: CheckCircle, color: "text-green-500" },
  error: { icon: XCircle, color: "text-red-500" },
};

export function NotificationBell() {
  const { userId } = useUnifiedAuth();
  const queryClient = useQueryClient();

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

  // Get unread notifications
  const unreadNotifications = notifications?.filter((n) => {
    const readBy = Array.isArray(n.read_by) ? n.read_by : [];
    return !readBy.includes(userId);
  }) || [];

  const unreadCount = unreadNotifications.length;

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const notification = notifications?.find(n => n.id === notificationId);
      if (!notification || !userId) return;
      
      const readBy = Array.isArray(notification.read_by) ? notification.read_by : [];
      if (readBy.includes(userId)) return;
      
      const { error } = await supabase
        .from("marketing_notifications")
        .update({ read_by: [...readBy, userId] })
        .eq("id", notificationId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-notifications", userId] });
    },
  });

  // Mark all as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      if (!userId || !unreadNotifications.length) return;
      
      const updates = unreadNotifications.map(n => {
        const readBy = Array.isArray(n.read_by) ? n.read_by : [];
        return supabase
          .from("marketing_notifications")
          .update({ read_by: [...readBy, userId] })
          .eq("id", n.id);
      });
      
      await Promise.all(updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-notifications", userId] });
      toast.success("Todas notificações marcadas como lidas");
    },
  });

  const handleNotificationClick = (notification: any) => {
    markAsReadMutation.mutate(notification.id);
    
    if (notification.link_url) {
      window.open(notification.link_url, "_blank");
    }
  };

  const isRead = (notification: any) => {
    const readBy = Array.isArray(notification.read_by) ? notification.read_by : [];
    return readBy.includes(userId);
  };

  if (!userId) return null;

  return (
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
                      <span className={`font-medium text-sm ${read ? "" : "font-semibold"}`}>
                        {notification.title}
                      </span>
                      {!read && (
                        <span className="h-2 w-2 rounded-full bg-primary group-focus:bg-white group-data-[highlighted]:bg-white flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground group-focus:text-white/80 group-data-[highlighted]:text-white/80 line-clamp-2 mt-0.5">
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
  );
}
