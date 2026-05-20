import { useState } from "react";
import { Bell, Tag, Store, Sparkles, TrendingDown, Package, ShoppingBag, Check, Trash2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useSmartNotifications, UserNotification } from "@/hooks/useSmartNotifications";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { getSafeNavigationPath } from "@/lib/safeNavigate";

const typeConfig: Record<UserNotification['type'], { icon: typeof Bell; className: string; label: string }> = {
  coupon_expiring: { icon: Tag, className: "text-orange-500 bg-orange-100", label: "Cupom" },
  store_promotion: { icon: Store, className: "text-blue-500 bg-blue-100", label: "Promoção" },
  product_recommendation: { icon: Sparkles, className: "text-purple-500 bg-purple-100", label: "Sugestão" },
  price_drop: { icon: TrendingDown, className: "text-green-500 bg-green-100", label: "Preço" },
  back_in_stock: { icon: Package, className: "text-teal-500 bg-teal-100", label: "Estoque" },
  new_product: { icon: Sparkles, className: "text-indigo-500 bg-indigo-100", label: "Novo" },
  order_update: { icon: ShoppingBag, className: "text-primary bg-primary/10", label: "Pedido" },
};

export function SmartNotificationBell() {
  const navigate = useNavigate();
  const [selectedNotification, setSelectedNotification] = useState<UserNotification | null>(null);
  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    isMarkingAllRead,
  } = useSmartNotifications();

  const handleNotificationClick = async (notification: UserNotification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }
    setSelectedNotification(notification);
  };

  const handleDelete = async (e: React.MouseEvent, notificationId: string) => {
    e.stopPropagation();
    await deleteNotification(notificationId);
  };

  const handleSheetDelete = async () => {
    if (selectedNotification) {
      await deleteNotification(selectedNotification.id);
      setSelectedNotification(null);
    }
  };

  const handleGoToLink = () => {
    if (selectedNotification?.link_url) {
      navigate(getSafeNavigationPath(selectedNotification.link_url));
      setSelectedNotification(null);
    }
  };

  const selected = selectedNotification;
  const selectedConfig = selected ? (typeConfig[selected.type] || typeConfig.order_update) : null;
  const SelectedIcon = selectedConfig?.icon || Bell;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <div className="flex items-center justify-between px-3 py-2 border-b">
            <h3 className="font-semibold text-sm">Notificações</h3>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs"
                onClick={() => markAllAsRead()}
                disabled={isMarkingAllRead}
              >
                <Check className="h-3 w-3 mr-1" />
                Marcar todas como lidas
              </Button>
            )}
          </div>

          <ScrollArea className="h-[400px]">
            {isLoading ? (
              <div className="p-4 text-center text-sm text-muted-foreground">
                Carregando...
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center">
                <Bell className="h-10 w-10 mx-auto text-muted-foreground/50 mb-2" />
                <p className="text-sm text-muted-foreground">
                  Nenhuma notificação
                </p>
              </div>
            ) : (
              notifications.map((notification) => {
                const config = typeConfig[notification.type] || typeConfig.order_update;
                const Icon = config.icon;

                return (
                  <DropdownMenuItem
                    key={notification.id}
                    className={cn(
                      "flex items-start gap-3 p-3 cursor-pointer group",
                      !notification.is_read && "bg-primary/5"
                    )}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <div className={cn("p-2 rounded-lg shrink-0", config.className)}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className={cn(
                          "text-sm line-clamp-2",
                          !notification.is_read && "font-medium"
                        )}>
                          {notification.title}
                        </p>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 shrink-0"
                          onClick={(e) => handleDelete(e, notification.id)}
                        >
                          <Trash2 className="h-3 w-3 text-muted-foreground" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-3">
                        {notification.message}
                      </p>
                      <p className="text-[10px] text-muted-foreground/70">
                        {formatDistanceToNow(new Date(notification.created_at), {
                          addSuffix: true,
                          locale: ptBR,
                        })}
                      </p>
                    </div>
                    {!notification.is_read && (
                      <div className="h-2 w-2 rounded-full bg-primary shrink-0 mt-2" />
                    )}
                  </DropdownMenuItem>
                );
              })
            )}
          </ScrollArea>

          {notifications.length > 0 && (
            <>
              <DropdownMenuSeparator />
              <div className="p-2">
                <Button
                  variant="ghost"
                  className="w-full text-xs h-8"
                  onClick={() => navigate("/minha-conta?tab=notifications")}
                >
                  Ver todas as notificações
                </Button>
              </div>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Sheet open={!!selectedNotification} onOpenChange={(open) => !open && setSelectedNotification(null)}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          {selected && selectedConfig && (
            <>
              <SheetHeader className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className={cn("p-3 rounded-xl", selectedConfig.className)}>
                    <SelectedIcon className="h-5 w-5" />
                  </div>
                  <span className={cn("text-xs px-2.5 py-1 rounded-full font-medium", selectedConfig.className)}>
                    {selectedConfig.label}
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
                <Button variant="outline" className="w-full gap-2 text-destructive hover:text-destructive" onClick={handleSheetDelete}>
                  <Trash2 className="h-4 w-4" />
                  Excluir notificação
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
