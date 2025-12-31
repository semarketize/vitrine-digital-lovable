import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Globe, 
  Package, 
  Tag, 
  Sparkles, 
  Settings, 
  BarChart3,
  Eye,
  EyeOff,
  ExternalLink,
  Copy,
  Store as StoreIcon
} from "lucide-react";
import { toast } from "sonner";
import { MarketplaceSettings } from "@/components/admin/MarketplaceSettings";
import { useSubscription } from "@/hooks/useSubscription";

export default function MyMarketplace() {
  const [activeTab, setActiveTab] = useState("settings");

  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

  const { data: store, isLoading: isLoadingStore } = useQuery({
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

  const { data: marketplaceProfile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ["marketplace-profile", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_store_profiles")
        .select("*")
        .eq("store_id", store!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: highlights } = useQuery({
    queryKey: ["marketplace-highlights-count", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_highlights")
        .select("id", { count: "exact" })
        .eq("store_id", store!.id)
        .eq("is_active", true);
      if (error) throw error;
      return data;
    },
  });

  const { data: promotionBanners } = useQuery({
    queryKey: ["promotion-banners-count", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("promotion_banners")
        .select("id", { count: "exact" })
        .eq("store_id", store!.id)
        .eq("is_active", true);
      if (error) throw error;
      return data;
    },
  });

  const { subscription } = useSubscription(user?.id);

  const isLoading = isLoadingStore || isLoadingProfile;

  const copyMarketplaceLink = () => {
    if (store?.city && store?.slug) {
      const citySlug = store.city.toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "-");
      const link = `${window.location.origin}/${citySlug}/${store.slug}`;
      navigator.clipboard.writeText(link);
      toast.success("Link do marketplace copiado!");
    } else {
      toast.error("Configure a cidade da loja primeiro");
    }
  };

  const viewMarketplacePage = () => {
    if (store?.city && store?.slug) {
      const citySlug = store.city.toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "-");
      window.open(`/${citySlug}/${store.slug}`, "_blank");
    } else {
      toast.error("Configure a cidade da loja primeiro");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const highlightsCount = highlights?.length || 0;
  const promoBannersCount = promotionBanners?.length || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Globe className="w-6 h-6 text-primary" />
            Meu Negócio no Marketplace
          </h1>
          <p className="text-muted-foreground mt-1">
            Configure sua página de divulgação no Vitrine Digital
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={copyMarketplaceLink}
            disabled={!store?.city}
          >
            <Copy className="w-4 h-4 mr-2" />
            Copiar Link
          </Button>
          <Button 
            variant="default" 
            size="sm" 
            onClick={viewMarketplacePage}
            disabled={!store?.city || !marketplaceProfile?.is_published}
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            Ver Página
          </Button>
        </div>
      </div>

      {/* Status Card */}
      <Card className="border-0 shadow-sm bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                {marketplaceProfile?.is_published ? (
                  <Eye className="w-6 h-6 text-primary" />
                ) : (
                  <EyeOff className="w-6 h-6 text-muted-foreground" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">Status da Página</h2>
                  {marketplaceProfile?.is_published ? (
                    <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">
                      Publicado
                    </Badge>
                  ) : (
                    <Badge variant="secondary">
                      Rascunho
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {marketplaceProfile?.is_published 
                    ? "Sua página está visível no marketplace"
                    : "Sua página ainda não está visível publicamente"
                  }
                </p>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="flex items-center gap-6">
              <div className="text-center">
                <div className="text-2xl font-bold">{highlightsCount}</div>
                <div className="text-xs text-muted-foreground">Destaques</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{promoBannersCount}</div>
                <div className="text-xs text-muted-foreground">Banners</div>
              </div>
            </div>
          </div>

          {!store?.city && (
            <div className="mt-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <p className="text-sm text-amber-700 dark:text-amber-400">
                ⚠️ Configure a cidade da sua loja em <strong>Configurações → Localização</strong> para aparecer no marketplace.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2 lg:w-auto lg:inline-flex">
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Configurações</span>
          </TabsTrigger>
          <TabsTrigger value="analytics" className="gap-2">
            <BarChart3 className="w-4 h-4" />
            <span className="hidden sm:inline">Analytics</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="mt-6">
          {store?.id ? (
            <MarketplaceSettings storeId={store.id} />
          ) : (
            <Card>
              <CardContent className="p-6 text-center">
                <StoreIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-semibold mb-2">Loja não encontrada</h3>
                <p className="text-sm text-muted-foreground">
                  Você precisa criar uma loja antes de configurar o marketplace.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="mt-6">
          {store?.id && marketplaceProfile?.is_published ? (
            <Card>
              <CardContent className="p-6">
                <div className="text-center py-8">
                  <BarChart3 className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="font-semibold mb-2">Analytics do Marketplace</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Visualize métricas de visualizações e cliques da sua página.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Em breve: gráficos detalhados de performance
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-6 text-center">
                <EyeOff className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-semibold mb-2">Página não publicada</h3>
                <p className="text-sm text-muted-foreground">
                  Publique sua página no marketplace para ver as métricas.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
