import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, Tag, Store, Sparkles, TrendingDown, Package } from "lucide-react";
import { useNotificationPreferences } from "@/hooks/useNotificationPreferences";

export function NotificationPreferences() {
  const { preferences, isLoading, togglePreference, isUpdating } = useNotificationPreferences();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const notificationTypes = [
    {
      key: 'coupon_expiring' as const,
      label: 'Cupons expirando',
      description: 'Receba alertas quando cupons de lojas favoritas estiverem prestes a expirar',
      icon: Tag,
    },
    {
      key: 'store_promotions' as const,
      label: 'Promoções de lojas favoritas',
      description: 'Novidades e promoções das lojas que você segue',
      icon: Store,
    },
    {
      key: 'product_recommendations' as const,
      label: 'Recomendações de produtos',
      description: 'Sugestões personalizadas baseadas no seu histórico',
      icon: Sparkles,
    },
    {
      key: 'price_drops' as const,
      label: 'Alertas de queda de preço',
      description: 'Saiba quando produtos favoritos ficarem mais baratos',
      icon: TrendingDown,
    },
    {
      key: 'back_in_stock' as const,
      label: 'Produto de volta ao estoque',
      description: 'Avise-me quando produtos esgotados voltarem',
      icon: Package,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          <CardTitle>Preferências de Notificação</CardTitle>
        </div>
        <CardDescription>
          Escolha quais tipos de notificações você deseja receber
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {notificationTypes.map(({ key, label, description, icon: Icon }) => (
          <div
            key={key}
            className="flex items-start justify-between gap-4 pb-4 border-b border-border last:border-0 last:pb-0"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-primary/10 mt-0.5">
                <Icon className="h-4 w-4 text-primary" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={key} className="text-sm font-medium cursor-pointer">
                  {label}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {description}
                </p>
              </div>
            </div>
            <Switch
              id={key}
              checked={preferences[key]}
              onCheckedChange={() => togglePreference(key)}
              disabled={isUpdating}
            />
          </div>
        ))}

        {/* Push Notifications Toggle */}
        <div className="pt-4 border-t border-border">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-secondary">
                <Bell className="h-4 w-4 text-secondary-foreground" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="push_enabled" className="text-sm font-medium cursor-pointer">
                  Notificações Push
                </Label>
                <p className="text-xs text-muted-foreground">
                  Receba notificações mesmo com o app fechado
                </p>
              </div>
            </div>
            <Switch
              id="push_enabled"
              checked={preferences.push_enabled}
              onCheckedChange={() => togglePreference('push_enabled')}
              disabled={isUpdating}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
