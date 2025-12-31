import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Store, Package, Tag, Settings, Globe, EyeOff, 
  MapPin, Sparkles, Info, ArrowRight
} from "lucide-react";
import { useMarketplaceProfile } from "@/hooks/useMarketplaceProfile";
import { MarketplaceItemsManager } from "@/components/admin/marketplace-only/MarketplaceItemsManager";
import { MarketplaceCouponsManager } from "@/components/admin/marketplace-only/MarketplaceCouponsManager";
import { MarketplaceProfileForm } from "@/components/admin/marketplace-only/MarketplaceProfileForm";
import { MarketplaceOnboardingWizard } from "@/components/admin/marketplace-only/MarketplaceOnboardingWizard";
import { Skeleton } from "@/components/ui/skeleton";
import { useSubscription } from "@/hooks/useSubscription";
import { Link } from "react-router-dom";

export default function MarketplaceOnly() {
  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

  const { 
    profile, 
    items, 
    coupons, 
    isLoading, 
    hasProfile,
    updateProfile,
    isUpdatingProfile,
  } = useMarketplaceProfile(user?.id);

  const { plan } = useSubscription(user?.id);
  const isBasicPlan = plan?.slug === "basico";

  const [activeTab, setActiveTab] = useState("profile");

  // Count items that are synced from vitrine vs manually added
  const syncedItems = items?.filter(i => i.product_id) || [];
  const manualItems = items?.filter(i => !i.product_id) || [];

  // Count coupons that are synced from vitrine vs manually added
  const syncedCoupons = coupons?.filter(c => c.coupon_id) || [];
  const manualCoupons = coupons?.filter(c => !c.coupon_id) || [];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  // Show onboarding wizard if no profile
  if (!hasProfile) {
    return <MarketplaceOnboardingWizard userId={user?.id} />;
  }

  const activeItems = items?.filter(i => i.is_active) || [];
  const promotionItems = items?.filter(i => i.is_promotion && i.is_active) || [];
  const activeCoupons = coupons?.filter(c => c.is_active) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Store className="w-6 h-6 text-primary" />
            Meu Negócio no Marketplace
          </h1>
          <p className="text-muted-foreground mt-1">
            Gerencie sua presença no Vitrine Digital
          </p>
        </div>
        
        {/* Publication Status */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="flex items-center gap-2">
              {profile?.is_published ? (
                <>
                  <Globe className="w-5 h-5 text-emerald-500" />
                  <span className="font-medium text-emerald-600">Publicado</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-5 h-5 text-muted-foreground" />
                  <span className="font-medium text-muted-foreground">Rascunho</span>
                </>
              )}
            </div>
            <Switch
              checked={profile?.is_published || false}
              onCheckedChange={(checked) => updateProfile({ is_published: checked })}
              disabled={isUpdatingProfile}
            />
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Package className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeItems.length}</p>
                <p className="text-sm text-muted-foreground">
                  {profile?.business_type === 'service' ? 'Serviços' : 'Produtos'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-orange-500/10">
                <Sparkles className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{promotionItems.length}</p>
                <p className="text-sm text-muted-foreground">Em Promoção</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/10">
                <Tag className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeCoupons.length}</p>
                <p className="text-sm text-muted-foreground">Cupons Ativos</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <MapPin className="w-5 h-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-lg font-semibold truncate">{profile?.city || '-'}</p>
                <p className="text-sm text-muted-foreground">Localização</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-flex">
          <TabsTrigger value="profile" className="gap-2">
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Perfil</span>
          </TabsTrigger>
          <TabsTrigger value="items" className="gap-2">
            <Package className="w-4 h-4" />
            <span className="hidden sm:inline">
              {profile?.business_type === 'service' ? 'Serviços' : 'Produtos'}
            </span>
            {activeItems.length > 0 && (
              <Badge variant="secondary" className="ml-1">{activeItems.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="coupons" className="gap-2">
            <Tag className="w-4 h-4" />
            <span className="hidden sm:inline">Cupons</span>
            {activeCoupons.length > 0 && (
              <Badge variant="secondary" className="ml-1">{activeCoupons.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-6">
          <MarketplaceProfileForm profile={profile} onUpdate={updateProfile} />
        </TabsContent>

        <TabsContent value="items" className="mt-6 space-y-4">
          {/* Info card for Professional plan users with synced products */}
          {!isBasicPlan && syncedItems.length > 0 && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>
                  {syncedItems.length} {syncedItems.length === 1 ? 'produto sincronizado' : 'produtos sincronizados'} da vitrine. 
                  Para editar, vá até a seção Produtos.
                </span>
                <Link to="/admin/products">
                  <Button variant="link" size="sm" className="gap-1 p-0 h-auto">
                    Ir para Produtos <ArrowRight className="w-3 h-3" />
                  </Button>
                </Link>
              </AlertDescription>
            </Alert>
          )}
          
          {!isBasicPlan && syncedItems.length === 0 && manualItems.length === 0 && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                Seus produtos da vitrine aparecerão automaticamente aqui quando você ativar 
                "Exibir no Marketplace" ao cadastrar um produto.
              </AlertDescription>
            </Alert>
          )}
          
          <MarketplaceItemsManager 
            profileId={profile?.id} 
            businessType={profile?.business_type || 'product'} 
          />
        </TabsContent>

        <TabsContent value="coupons" className="mt-6 space-y-4">
          {/* Info card for Professional plan users with synced coupons */}
          {!isBasicPlan && syncedCoupons.length > 0 && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>
                  {syncedCoupons.length} {syncedCoupons.length === 1 ? 'cupom sincronizado' : 'cupons sincronizados'} da vitrine. 
                  Para editar, vá até a seção Cupons.
                </span>
                <Link to="/admin/coupons">
                  <Button variant="link" size="sm" className="gap-1 p-0 h-auto">
                    Ir para Cupons <ArrowRight className="w-3 h-3" />
                  </Button>
                </Link>
              </AlertDescription>
            </Alert>
          )}
          
          {!isBasicPlan && syncedCoupons.length === 0 && manualCoupons.length === 0 && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                Seus cupons da vitrine aparecerão automaticamente aqui quando você criá-los 
                na seção Cupons.
              </AlertDescription>
            </Alert>
          )}
          
          <MarketplaceCouponsManager profileId={profile?.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
