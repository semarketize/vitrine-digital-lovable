import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Eye, MessageCircle, Instagram, MapPin, MousePointer, Sparkles, Globe, Link, Ticket, ArrowRight, Store } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { format, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";

interface MarketplaceAnalyticsProps {
  storeId: string;
}

interface AnalyticsStats {
  views: number;
  whatsappClicks: number;
  instagramClicks: number;
  facebookClicks: number;
  websiteClicks: number;
  mapsClicks: number;
  highlightClicks: number;
  couponCopied: number;
  couponClickWhatsapp: number;
  couponClickStore: number;
}

export function MarketplaceAnalytics({ storeId }: MarketplaceAnalyticsProps) {
  // Fetch analytics for last 30 days
  const { data: analytics, isLoading } = useQuery({
    queryKey: ["marketplace-analytics", storeId],
    queryFn: async () => {
      const thirtyDaysAgo = subDays(new Date(), 30).toISOString();
      
      const { data, error } = await supabase
        .from("store_analytics")
        .select("event_type, created_at")
        .eq("store_id", storeId)
        .in("event_type", [
          "marketplace_view",
          "link_click_whatsapp",
          "link_click_instagram",
          "link_click_facebook",
          "link_click_website",
          "link_click_maps",
          "highlight_click",
          "coupon_copied",
          "coupon_click_whatsapp",
          "coupon_click_store"
        ])
        .gte("created_at", thirtyDaysAgo);

      if (error) throw error;

      // Count events by type
      const stats: AnalyticsStats = {
        views: 0,
        whatsappClicks: 0,
        instagramClicks: 0,
        facebookClicks: 0,
        websiteClicks: 0,
        mapsClicks: 0,
        highlightClicks: 0,
        couponCopied: 0,
        couponClickWhatsapp: 0,
        couponClickStore: 0,
      };

      data?.forEach((event) => {
        switch (event.event_type) {
          case "marketplace_view":
            stats.views++;
            break;
          case "link_click_whatsapp":
            stats.whatsappClicks++;
            break;
          case "link_click_instagram":
            stats.instagramClicks++;
            break;
          case "link_click_facebook":
            stats.facebookClicks++;
            break;
          case "link_click_website":
            stats.websiteClicks++;
            break;
          case "link_click_maps":
            stats.mapsClicks++;
            break;
          case "highlight_click":
            stats.highlightClicks++;
            break;
          case "coupon_copied":
            stats.couponCopied++;
            break;
          case "coupon_click_whatsapp":
            stats.couponClickWhatsapp++;
            break;
          case "coupon_click_store":
            stats.couponClickStore++;
            break;
        }
      });

      return stats;
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalClicks = (analytics?.whatsappClicks || 0) + 
    (analytics?.instagramClicks || 0) + 
    (analytics?.facebookClicks || 0) +
    (analytics?.websiteClicks || 0) + 
    (analytics?.mapsClicks || 0) +
    (analytics?.highlightClicks || 0);

  const statCards = [
    {
      label: "Visualizações",
      value: analytics?.views || 0,
      icon: Eye,
      color: "text-blue-500",
      bgColor: "bg-blue-50 dark:bg-blue-950/30",
    },
    {
      label: "WhatsApp",
      value: analytics?.whatsappClicks || 0,
      icon: MessageCircle,
      color: "text-green-500",
      bgColor: "bg-green-50 dark:bg-green-950/30",
    },
    {
      label: "Instagram",
      value: analytics?.instagramClicks || 0,
      icon: Instagram,
      color: "text-pink-500",
      bgColor: "bg-pink-50 dark:bg-pink-950/30",
    },
    {
      label: "Destaques",
      value: analytics?.highlightClicks || 0,
      icon: Sparkles,
      color: "text-amber-500",
      bgColor: "bg-amber-50 dark:bg-amber-950/30",
    },
  ];

  const secondaryStats = [
    { label: "Google Maps", value: analytics?.mapsClicks || 0, icon: MapPin },
    { label: "Website", value: analytics?.websiteClicks || 0, icon: Globe },
    { label: "Facebook", value: analytics?.facebookClicks || 0, icon: Link },
  ].filter(s => s.value > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MousePointer className="h-5 w-5" />
          Estatísticas do Marketplace
        </CardTitle>
        <CardDescription>
          Últimos 30 dias • Atualizado em {format(new Date(), "dd 'de' MMMM", { locale: ptBR })}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Main stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statCards.map((stat) => (
            <div
              key={stat.label}
              className={`${stat.bgColor} rounded-lg p-4 text-center`}
            >
              <stat.icon className={`h-6 w-6 mx-auto mb-2 ${stat.color}`} />
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Secondary stats */}
        {secondaryStats.length > 0 && (
          <div className="flex flex-wrap gap-4 pt-2 border-t">
            {secondaryStats.map((stat) => (
              <div key={stat.label} className="flex items-center gap-2 text-sm text-muted-foreground">
                <stat.icon className="h-4 w-4" />
                <span>{stat.label}: <strong className="text-foreground">{stat.value}</strong></span>
              </div>
            ))}
          </div>
        )}

        {/* Coupon Metrics */}
        {(analytics?.couponCopied || 0) > 0 && (() => {
          const copied = analytics?.couponCopied || 0;
          const clicksWa = analytics?.couponClickWhatsapp || 0;
          const clicksStore = analytics?.couponClickStore || 0;
          const totalCouponClicks = clicksWa + clicksStore;
          const conversionRate = copied > 0 ? Math.round((totalCouponClicks / copied) * 100) : 0;

          return (
            <div className="space-y-4 pt-2 border-t">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Ticket className="h-4 w-4 text-primary" />
                Métricas de Cupons
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="bg-purple-50 dark:bg-purple-950/30 rounded-lg p-3 text-center">
                  <Ticket className="h-5 w-5 mx-auto mb-1 text-purple-500" />
                  <p className="text-xl font-bold">{copied}</p>
                  <p className="text-xs text-muted-foreground">Copiados</p>
                </div>
                <div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-3 text-center">
                  <MessageCircle className="h-5 w-5 mx-auto mb-1 text-green-500" />
                  <p className="text-xl font-bold">{clicksWa}</p>
                  <p className="text-xs text-muted-foreground">WhatsApp</p>
                </div>
                <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 text-center">
                  <Store className="h-5 w-5 mx-auto mb-1 text-blue-500" />
                  <p className="text-xl font-bold">{clicksStore}</p>
                  <p className="text-xs text-muted-foreground">Vitrine</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <ArrowRight className="h-3 w-3" />
                    Taxa de conversão
                  </span>
                  <span className="font-semibold">{conversionRate}%</span>
                </div>
                <Progress value={conversionRate} className="h-2" />
                <p className="text-xs text-muted-foreground">
                  {totalCouponClicks} de {copied} cupons copiados geraram clique
                </p>
              </div>
            </div>
          );
        })()}

        {/* Summary */}
        <div className="flex items-center justify-between text-sm bg-muted/50 rounded-lg p-3">
          <span className="text-muted-foreground">Total de interações</span>
          <span className="font-semibold">{totalClicks} cliques</span>
        </div>
      </CardContent>
    </Card>
  );
}
