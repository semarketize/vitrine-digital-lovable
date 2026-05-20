import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Bell, Settings, Trash2, Tag, Store, Sparkles, TrendingDown, Package, ShoppingBag, Check, ExternalLink } from "lucide-react";
import { useSmartNotifications, UserNotification } from "@/hooks/useSmartNotifications";
import { NotificationPreferences } from "./NotificationPreferences";
import { PushNotificationManager } from "@/components/pwa/PushNotificationManager";
import { formatDistanceToNow, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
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

export function NotificationsTab() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("all");
  const [selectedNotification, setSelectedNotification] = useState<UserNotification | null>(null);
  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    isMarkingAllRead,
  } = useSmartNotifications();

  const handleNotificationClick = async (notification: UserNotification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }
    setSelectedNotification(notification);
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

  const filteredNotifications = activeTab === "unread" 
    ? notifications.filter(n => !n.is_read)
    : notifications;

  const selected = selectedNotification;
  const selectedConfig = selected ? (typeConfig[selected.type] || typeConfig.order_update) : null;
  const SelectedIcon = selectedConfig?.icon || Bell;

  return (
    <div className="space-y-6">
      <Tabs defaultValue="notifications" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="h-4 w-4" />
            Notificações
            {unreadCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-destructive text-destructive-foreground">
                {unreadCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="h-4 w-4" />
            Configurações
          </TabsTrigger>
        </TabsList>

        <TabsContent value="notifications" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <Button
                variant={activeTab === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab("all")}
              >
                Todas
              </Button>
              <Button
                variant={activeTab === "unread" ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab("unread")}
              >
                Não lidas ({unreadCount})
              </Button>
            </div>
            <div className="flex gap-2">
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => markAllAsRead()}
                  disabled={isMarkingAllRead}
                >
                  <Check className="h-4 w-4 mr-1" />
                  Marcar lidas
                </Button>
              )}
              {notifications.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => clearAll()}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Limpar
                </Button>
              )}
            </div>
          </div>

          <Card>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="p-8 text-center text-muted-foreground">
                  Carregando notificações...
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="p-12 text-center">
                  <Bell className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                  <p className="text-muted-foreground">
                    {activeTab === "unread" 
                      ? "Nenhuma notificação não lida"
                      : "Nenhuma notificação"}
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-[500px]">
                  <div className="divide-y">
                    {filteredNotifications.map((notification) => {
                      const config = typeConfig[notification.type] || typeConfig.order_update;
                      const Icon = config.icon;

                      return (
                        <div
                          key={notification.id}
                          className={cn(
                            "flex items-start gap-4 p-4 cursor-pointer hover:bg-muted/50 transition-colors group",
                            !notification.is_read && "bg-primary/5"
                          )}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className={cn("p-2.5 rounded-xl shrink-0", config.className)}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <span className={cn("text-xs px-2 py-0.5 rounded-full", config.className)}>
                                {config.label}
                              </span>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 opacity-0 group-hover:opacity-100 shrink-0"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteNotification(notification.id);
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-muted-foreground" />
                              </Button>
                            </div>
                            <p className={cn(
                              "text-sm line-clamp-2",
                              !notification.is_read && "font-medium"
                            )}>
                              {notification.title}
                            </p>
                            <p className="text-sm text-muted-foreground line-clamp-3">
                              {notification.message}
                            </p>
                            <p className="text-xs text-muted-foreground/70">
                              {formatDistanceToNow(new Date(notification.created_at), {
                                addSuffix: true,
                                locale: ptBR,
                              })}
                            </p>
                          </div>
                          {!notification.is_read && (
                            <div className="h-2.5 w-2.5 rounded-full bg-primary shrink-0 mt-2" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <NotificationPreferences />
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Notificações Push</CardTitle>
              <CardDescription>
                Receba notificações mesmo quando não estiver usando o app
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PushNotificationManager />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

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
    </div>
  );
}
