import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { 
  Globe, 
  Package, 
  Tag, 
  Sparkles, 
  Settings, 
  Eye,
  EyeOff,
  ExternalLink,
  Copy,
  Store as StoreIcon,
  Image,
  MessageSquare,
  ImageIcon
} from "lucide-react";
import { toast } from "sonner";
import { useSubscription } from "@/hooks/useSubscription";
import { useMarketplaceProfile } from "@/hooks/useMarketplaceProfile";

// Components for each tab
import { MarketplaceProfileForm } from "@/components/admin/marketplace-only/MarketplaceProfileForm";
import { MarketplaceItemsManager } from "@/components/admin/marketplace-only/MarketplaceItemsManager";
import { MarketplaceCouponsManager } from "@/components/admin/marketplace-only/MarketplaceCouponsManager";
import { MarketplaceGalleryManager } from "@/components/admin/marketplace/MarketplaceGalleryManager";
import { MarketplaceContactManager } from "@/components/admin/marketplace/MarketplaceContactManager";
import { MarketplaceHighlightDialog } from "@/components/admin/MarketplaceHighlightDialog";
import { MarketplaceOnboardingWizard } from "@/components/admin/marketplace-only/MarketplaceOnboardingWizard";

// Highlights management component
import { MarketplaceHighlightsTab } from "@/components/admin/marketplace/MarketplaceHighlightsTab";

export default function MyMarketplace() {
  const [activeTab, setActiveTab] = useState("profile");

  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

  // Use the unified marketplace profile hook
  const { 
    profile, 
    items, 
    coupons, 
    isLoading: isLoadingProfile, 
    hasProfile,
    updateProfile,
    isUpdatingProfile,
    deleteItem,
    deleteCoupon,
  } = useMarketplaceProfile(user?.id);

  const { plan, subscription } = useSubscription(user?.id);
  const isProfessionalPlan = plan?.slug === "profissional";

  // For PRO users, also fetch store data
  const { data: store, isLoading: isLoadingStore } = useQuery({
    queryKey: ["store", user?.id],
    enabled: !!user?.id && isProfessionalPlan,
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

  // Fetch gallery count
  const { data: galleryCount } = useQuery({
    queryKey: ["marketplace-gallery-count", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("marketplace_gallery")
        .select("*", { count: "exact", head: true })
        .eq("profile_id", profile!.id)
        .eq("is_active", true);
      if (error) throw error;
      return count || 0;
    },
  });

  // Fetch contact requests count
  const { data: contactCount } = useQuery({
    queryKey: ["marketplace-contact-count", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("marketplace_contact_requests")
        .select("*", { count: "exact", head: true })
        .eq("profile_id", profile!.id)
        .eq("status", "pending");
      if (error) throw error;
      return count || 0;
    },
  });

  // Fetch highlights count
  const { data: highlightsCount } = useQuery({
    queryKey: ["marketplace-highlights-count", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("marketplace_highlights")
        .select("*", { count: "exact", head: true })
        .eq("profile_id", profile!.id)
        .eq("is_active", true);
      if (error) throw error;
      return count || 0;
    },
  });

  const isLoading = isLoadingProfile || (isProfessionalPlan && isLoadingStore);

  const copyMarketplaceLink = () => {
    if (profile?.city && profile?.slug) {
      const citySlug = profile.city.toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "-");
      const link = `${window.location.origin}/${citySlug}/${profile.slug}`;
      navigator.clipboard.writeText(link);
      toast.success("Link do marketplace copiado!");
    } else {
      toast.error("Configure a cidade primeiro");
    }
  };

  const viewMarketplacePage = () => {
    if (profile?.city && profile?.slug) {
      const citySlug = profile.city.toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "-");
      window.open(`/${citySlug}/${profile.slug}`, "_blank");
    } else {
      toast.error("Configure a cidade primeiro");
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

  // Show onboarding wizard if no profile
  if (!hasProfile) {
    return <MarketplaceOnboardingWizard userId={user?.id} />;
  }

  // Calculate stats
  const activeItems = items?.filter(i => i.is_active) || [];
  const promotionItems = items?.filter(i => i.is_promotion && i.is_active) || [];
  const activeCoupons = coupons?.filter(c => c.is_active) || [];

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
            Gerencie sua presença no Vitrine Digital
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={copyMarketplaceLink}
            disabled={!profile?.city}
          >
            <Copy className="w-4 h-4 mr-2" />
            Copiar Link
          </Button>
          <Button 
            variant="default" 
            size="sm" 
            onClick={viewMarketplacePage}
            disabled={!profile?.city || !profile?.is_published}
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            Ver Página
          </Button>
        </div>
      </div>

      {/* Status Card */}
      <Card className={`border-0 shadow-sm ${profile?.is_published ? 'bg-gradient-to-r from-emerald-500/5 via-emerald-500/10 to-emerald-500/5' : 'bg-gradient-to-r from-amber-500/5 via-amber-500/10 to-amber-500/5'}`}>
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${profile?.is_published ? 'bg-emerald-500/20' : 'bg-amber-500/20'}`}>
                {profile?.is_published ? (
                  <Eye className="w-6 h-6 text-emerald-600" />
                ) : (
                  <EyeOff className="w-6 h-6 text-amber-600" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">Status da Página</h2>
                  {profile?.is_published ? (
                    <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">
                      Publicado
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-amber-100 text-amber-700 border-amber-200">
                      Rascunho
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {profile?.is_published 
                    ? "Sua página está visível no marketplace"
                    : "Sua página ainda não está visível publicamente"
                  }
                </p>
              </div>
            </div>

            {/* Toggle + Quick Stats */}
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">Publicar</span>
                <Switch
                  checked={profile?.is_published || false}
                  onCheckedChange={(checked) => {
                    if (checked && !profile?.city) {
                      toast.error("Configure a cidade primeiro");
                      return;
                    }
                    updateProfile({ is_published: checked });
                  }}
                  disabled={isUpdatingProfile}
                />
              </div>
            </div>
          </div>

          {!profile?.city && (
            <div className="mt-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <p className="text-sm text-amber-700 dark:text-amber-400">
                ⚠️ Configure a cidade do seu negócio na aba <strong>Perfil</strong> para aparecer no marketplace.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-primary" />
              <span className="text-lg font-bold">{activeItems.length}</span>
              <span className="text-xs text-muted-foreground">Itens</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <span className="text-lg font-bold">{promotionItems.length}</span>
              <span className="text-xs text-muted-foreground">Promoções</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-purple-500" />
              <span className="text-lg font-bold">{activeCoupons.length}</span>
              <span className="text-xs text-muted-foreground">Cupons</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Image className="w-4 h-4 text-blue-500" />
              <span className="text-lg font-bold">{galleryCount || 0}</span>
              <span className="text-xs text-muted-foreground">Fotos</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-500" />
              <span className="text-lg font-bold">{contactCount || 0}</span>
              <span className="text-xs text-muted-foreground">Contatos</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6 lg:w-auto lg:inline-flex">
          <TabsTrigger value="profile" className="gap-1.5">
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Perfil</span>
          </TabsTrigger>
          <TabsTrigger value="catalog" className="gap-1.5">
            <Package className="w-4 h-4" />
            <span className="hidden sm:inline">Catálogo</span>
            {activeItems.length > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 text-xs">{activeItems.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="gallery" className="gap-1.5">
            <ImageIcon className="w-4 h-4" />
            <span className="hidden sm:inline">Galeria</span>
          </TabsTrigger>
          <TabsTrigger value="highlights" className="gap-1.5">
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline">Destaques</span>
          </TabsTrigger>
          <TabsTrigger value="coupons" className="gap-1.5">
            <Tag className="w-4 h-4" />
            <span className="hidden sm:inline">Cupons</span>
            {activeCoupons.length > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 text-xs">{activeCoupons.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="contacts" className="gap-1.5">
            <MessageSquare className="w-4 h-4" />
            <span className="hidden sm:inline">Contatos</span>
            {(contactCount || 0) > 0 && (
              <Badge variant="default" className="ml-1 h-5 text-xs bg-emerald-500">{contactCount}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile" className="mt-6">
          <MarketplaceProfileForm profile={profile} onUpdate={updateProfile} />
        </TabsContent>

        {/* Catalog Tab */}
        <TabsContent value="catalog" className="mt-6">
          <MarketplaceItemsManager 
            profileId={profile?.id} 
            storeId={profile?.store_id}
            businessType={profile?.business_type || 'product'}
            items={items || []}
            deleteItem={deleteItem}
          />
        </TabsContent>

        {/* Gallery Tab */}
        <TabsContent value="gallery" className="mt-6">
          {profile?.id && (
            <MarketplaceGalleryManager profileId={profile.id} storeId={profile?.store_id} />
          )}
        </TabsContent>

        {/* Highlights Tab */}
        <TabsContent value="highlights" className="mt-6">
          {profile?.id && (
            <MarketplaceHighlightsTab profileId={profile.id} storeId={profile?.store_id} />
          )}
        </TabsContent>

        {/* Coupons Tab */}
        <TabsContent value="coupons" className="mt-6">
          <MarketplaceCouponsManager 
            profileId={profile?.id}
            coupons={coupons || []}
            deleteCoupon={deleteCoupon}
          />
        </TabsContent>

        {/* Contacts Tab */}
        <TabsContent value="contacts" className="mt-6">
          {profile?.id && (
            <MarketplaceContactManager profileId={profile.id} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
