import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Upload, Trash2, Plus, GripVertical, Pencil, Globe, ExternalLink, ImageIcon } from "lucide-react";
import { MarketplaceHighlightDialog } from "./MarketplaceHighlightDialog";
import { PromotionBannerDialog } from "./PromotionBannerDialog";
import { MarketplacePreview } from "./MarketplacePreview";
import { MarketplaceAnalytics } from "./MarketplaceAnalytics";
import { compressImage } from "@/lib/imageCompression";
import { Badge } from "@/components/ui/badge";

interface MarketplaceSettingsProps {
  storeId: string;
}

interface MarketplaceProfile {
  id?: string;
  store_id: string;
  banner_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  tiktok_url: string | null;
  website_url: string | null;
  google_maps_url: string | null;
  show_coupons: boolean;
  show_offers: boolean;
  show_reviews: boolean;
  show_business_hours: boolean;
  is_published: boolean;
  cta_button_label: string;
  cta_button_url: string | null;
  show_cta_button: boolean;
}

interface Highlight {
  id: string;
  title: string | null;
  image_url: string;
  destination_type: string;
  destination_url: string | null;
  destination_message: string | null;
  order_position: number;
  is_active: boolean;
}

interface PromotionBanner {
  id: string;
  title: string | null;
  image_url: string;
  destination_type: string;
  destination_url: string | null;
  destination_message: string | null;
  order_position: number;
  is_active: boolean;
}

export function MarketplaceSettings({ storeId }: MarketplaceSettingsProps) {
  const queryClient = useQueryClient();
  const [highlightDialogOpen, setHighlightDialogOpen] = useState(false);
  const [editingHighlight, setEditingHighlight] = useState<Highlight | null>(null);
  const [promoBannerDialogOpen, setPromoBannerDialogOpen] = useState(false);
  const [editingPromoBanner, setEditingPromoBanner] = useState<PromotionBanner | null>(null);

  const [formData, setFormData] = useState<MarketplaceProfile>({
    store_id: storeId,
    banner_url: null,
    instagram_url: null,
    facebook_url: null,
    tiktok_url: null,
    website_url: null,
    google_maps_url: null,
    show_coupons: true,
    show_offers: true,
    show_reviews: true,
    show_business_hours: true,
    is_published: false,
    cta_button_label: "Ver Vitrine",
    cta_button_url: null,
    show_cta_button: true,
  });

  // Fetch store data to check if city is configured
  const { data: storeData } = useQuery({
    queryKey: ["store-city-check", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("city, slug")
        .eq("id", storeId)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });

  const hasCity = Boolean(storeData?.city && storeData.city.trim() !== "");

  // Fetch profile
  const { data: profile, isLoading } = useQuery({
    queryKey: ["marketplace-profile-admin", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_store_profiles")
        .select("*")
        .eq("store_id", storeId)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });

  // Fetch highlights
  const { data: highlights } = useQuery({
    queryKey: ["marketplace-highlights-admin", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_highlights")
        .select("*")
        .eq("store_id", storeId)
        .order("order_position");

      if (error) throw error;
      return data as Highlight[];
    },
  });

  // Fetch promotion banners
  const { data: promotionBanners } = useQuery({
    queryKey: ["promotion-banners-admin", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("promotion_banners")
        .select("*")
        .eq("store_id", storeId)
        .order("order_position");

      if (error) throw error;
      return data as PromotionBanner[];
    },
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        ...formData,
        id: profile.id,
        banner_url: profile.banner_url,
        instagram_url: profile.instagram_url,
        facebook_url: profile.facebook_url,
        tiktok_url: profile.tiktok_url,
        website_url: profile.website_url,
        google_maps_url: profile.google_maps_url,
        show_coupons: profile.show_coupons ?? true,
        show_offers: profile.show_offers ?? true,
        show_reviews: profile.show_reviews ?? true,
        show_business_hours: profile.show_business_hours ?? true,
        is_published: profile.is_published ?? false,
        cta_button_label: profile.cta_button_label ?? "Ver Vitrine",
        cta_button_url: profile.cta_button_url ?? null,
        show_cta_button: profile.show_cta_button ?? true,
      });
    }
  }, [profile]);

  // Save profile mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (formData.id) {
        const { error } = await supabase
          .from("marketplace_store_profiles")
          .update(formData)
          .eq("id", formData.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("marketplace_store_profiles")
          .insert(formData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Configurações salvas!");
      queryClient.invalidateQueries({ queryKey: ["marketplace-profile-admin", storeId] });
      queryClient.invalidateQueries({ queryKey: ["marketplace-profile-overview", storeId] });
    },
    onError: () => {
      toast.error("Erro ao salvar configurações");
    },
  });

  // Delete highlight mutation
  const deleteHighlightMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("marketplace_highlights")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Destaque removido!");
      queryClient.invalidateQueries({ queryKey: ["marketplace-highlights-admin", storeId] });
    },
  });

  // Delete promotion banner mutation
  const deletePromoBannerMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("promotion_banners")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Banner removido!");
      queryClient.invalidateQueries({ queryKey: ["promotion-banners-admin", storeId] });
    },
  });

  // Banner upload
  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      let result;
      try {
        result = await compressImage(file, "banner");
      } catch (compressionError) {
        console.warn('Fallback: usando arquivo original', compressionError);
        result = { file };
      }
      
      const fileName = `${storeId}/marketplace-banner-${Date.now()}.webp`;

      const { error: uploadError } = await supabase.storage
        .from("store-banners")
        .upload(fileName, result.file, { contentType: "image/webp", upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("store-banners").getPublicUrl(fileName);
      
      setFormData({ ...formData, banner_url: urlData.publicUrl });
      toast.success("Banner enviado!");
    } catch (error: any) {
      console.error("Erro no upload:", error);
      toast.error("Erro ao enviar banner: " + error.message);
    }
  };

  if (isLoading) {
    return <div className="p-4">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Publication Status Card */}
      <Card className={formData.is_published ? "border-green-200 bg-green-50/50 dark:bg-green-950/20" : "border-amber-200 bg-amber-50/50 dark:bg-amber-950/20"}>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${formData.is_published ? "bg-green-100 text-green-600" : "bg-amber-100 text-amber-600"}`}>
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">Publicar no Marketplace</h3>
                  {formData.is_published ? (
                    <Badge className="bg-green-100 text-green-700 border-green-200">Publicado</Badge>
                  ) : (
                    <Badge variant="outline" className="bg-amber-100 text-amber-700 border-amber-200">Não publicado</Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {!hasCity 
                    ? "Configure a cidade da loja em Localização para publicar"
                    : formData.is_published 
                      ? "Sua loja está visível no marketplace" 
                      : "Ative para aparecer no marketplace"}
                </p>
                {formData.is_published && hasCity && storeData?.slug && (
                  <a
                    href={`/${storeData.city?.toLowerCase().replace(/\s+/g, '-')}/${storeData.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-primary hover:underline mt-1"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Ver minha página no Marketplace
                  </a>
                )}
              </div>
            </div>
            <Switch
              checked={formData.is_published}
              onCheckedChange={(checked) => {
                if (checked && !hasCity) {
                  toast.error("Configure a cidade da loja em Configurações → Localização antes de publicar");
                  return;
                }
                setFormData({ ...formData, is_published: checked });
              }}
              disabled={!hasCity && !formData.is_published}
            />
          </div>
        </CardContent>
      </Card>

      {/* Analytics - only show if published */}
      {formData.is_published && <MarketplaceAnalytics storeId={storeId} />}

      {/* Preview */}
      <MarketplacePreview storeId={storeId} />

      {/* Banner */}
      <Card>
        <CardHeader>
          <CardTitle>Banner do Marketplace</CardTitle>
          <CardDescription>
            Imagem exibida no topo da sua página no marketplace
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {formData.banner_url ? (
              <div className="relative aspect-[16/5] rounded-lg overflow-hidden bg-muted">
                <img
                  src={formData.banner_url}
                  alt="Banner"
                  className="w-full h-full object-cover"
                />
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2"
                  onClick={() => setFormData({ ...formData, banner_url: null })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50">
                <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">
                  Clique para enviar banner
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleBannerUpload}
                />
              </label>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Highlights */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Destaques</CardTitle>
            <CardDescription>
              Imagens clicáveis exibidas na seção "Em Destaque"
            </CardDescription>
          </div>
          <Button onClick={() => { setEditingHighlight(null); setHighlightDialogOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            Adicionar
          </Button>
        </CardHeader>
        <CardContent>
          {highlights?.length ? (
            <div className="space-y-2">
              {highlights.map((highlight) => (
                <div
                  key={highlight.id}
                  className="flex items-center gap-4 p-3 border rounded-lg"
                >
                  <GripVertical className="h-5 w-5 text-muted-foreground cursor-grab" />
                  <div className="w-16 h-16 rounded overflow-hidden bg-muted">
                    <img
                      src={highlight.image_url}
                      alt={highlight.title || "Destaque"}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{highlight.title || "Sem título"}</p>
                    <p className="text-sm text-muted-foreground capitalize">
                      {highlight.destination_type.replace("_", " ")}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => { setEditingHighlight(highlight); setHighlightDialogOpen(true); }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => deleteHighlightMutation.mutate(highlight.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-4">
              Nenhum destaque adicionado
            </p>
          )}
        </CardContent>
      </Card>

      {/* Promotion Banners */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-orange-500" />
              Banners Promocionais
            </CardTitle>
            <CardDescription>
              Banners verticais (3:4) exibidos na seção "Ofertas do Dia"
            </CardDescription>
          </div>
          <Button onClick={() => { setEditingPromoBanner(null); setPromoBannerDialogOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            Adicionar
          </Button>
        </CardHeader>
        <CardContent>
          {promotionBanners?.length ? (
            <div className="space-y-2">
              {promotionBanners.map((banner) => (
                <div
                  key={banner.id}
                  className="flex items-center gap-4 p-3 border rounded-lg"
                >
                  <GripVertical className="h-5 w-5 text-muted-foreground cursor-grab" />
                  <div className="w-12 h-16 rounded-lg overflow-hidden bg-muted border-2 border-orange-200">
                    <img
                      src={banner.image_url}
                      alt={banner.title || "Banner"}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{banner.title || "Sem título"}</p>
                    <p className="text-sm text-muted-foreground capitalize">
                      {banner.destination_type.replace("_", " ")}
                    </p>
                  </div>
                  <Badge variant={banner.is_active ? "default" : "secondary"}>
                    {banner.is_active ? "Ativo" : "Inativo"}
                  </Badge>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => { setEditingPromoBanner(banner); setPromoBannerDialogOpen(true); }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => deletePromoBannerMutation.mutate(banner.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-4">
              Nenhum banner promocional adicionado
            </p>
          )}
        </CardContent>
      </Card>

      {/* Social Links */}
      <Card>
        <CardHeader>
          <CardTitle>Redes Sociais e Links</CardTitle>
          <CardDescription>
            Links exibidos na sua página do marketplace
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Instagram</Label>
              <Input
                placeholder="https://instagram.com/seuuser"
                value={formData.instagram_url || ""}
                onChange={(e) => setFormData({ ...formData, instagram_url: e.target.value || null })}
              />
            </div>
            <div className="space-y-2">
              <Label>Facebook</Label>
              <Input
                placeholder="https://facebook.com/suapagina"
                value={formData.facebook_url || ""}
                onChange={(e) => setFormData({ ...formData, facebook_url: e.target.value || null })}
              />
            </div>
            <div className="space-y-2">
              <Label>TikTok</Label>
              <Input
                placeholder="https://tiktok.com/@seuuser"
                value={formData.tiktok_url || ""}
                onChange={(e) => setFormData({ ...formData, tiktok_url: e.target.value || null })}
              />
            </div>
            <div className="space-y-2">
              <Label>Website</Label>
              <Input
                placeholder="https://seusite.com"
                value={formData.website_url || ""}
                onChange={(e) => setFormData({ ...formData, website_url: e.target.value || null })}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Google Maps</Label>
              <Input
                placeholder="https://goo.gl/maps/..."
                value={formData.google_maps_url || ""}
                onChange={(e) => setFormData({ ...formData, google_maps_url: e.target.value || null })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* CTA Button Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Botão de Destaque</CardTitle>
          <CardDescription>
            Configure o botão principal exibido no topo da sua página
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="show_cta_button">Mostrar botão de destaque</Label>
            <Switch
              id="show_cta_button"
              checked={formData.show_cta_button}
              onCheckedChange={(checked) => setFormData({ ...formData, show_cta_button: checked })}
            />
          </div>
          {formData.show_cta_button && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-2">
                <Label>Texto do botão</Label>
                <Input
                  placeholder="Ex: Ver Vitrine, Acessar Loja, Saiba Mais"
                  value={formData.cta_button_label}
                  onChange={(e) => setFormData({ ...formData, cta_button_label: e.target.value || "Ver Vitrine" })}
                />
              </div>
              <div className="space-y-2">
                <Label>Link de destino</Label>
                <Input
                  placeholder="https://seusite.com ou /store/slug"
                  value={formData.cta_button_url || ""}
                  onChange={(e) => setFormData({ ...formData, cta_button_url: e.target.value || null })}
                />
                <p className="text-xs text-muted-foreground">
                  Deixe em branco para direcionar à vitrine padrão
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Display Options */}
      <Card>
        <CardHeader>
          <CardTitle>Opções de Exibição</CardTitle>
          <CardDescription>
            Controle o que é exibido na sua página do marketplace
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="show_coupons">Mostrar cupons disponíveis</Label>
            <Switch
              id="show_coupons"
              checked={formData.show_coupons}
              onCheckedChange={(checked) => setFormData({ ...formData, show_coupons: checked })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="show_offers">Mostrar ofertas do dia</Label>
            <Switch
              id="show_offers"
              checked={formData.show_offers}
              onCheckedChange={(checked) => setFormData({ ...formData, show_offers: checked })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="show_reviews">Mostrar avaliações</Label>
            <Switch
              id="show_reviews"
              checked={formData.show_reviews}
              onCheckedChange={(checked) => setFormData({ ...formData, show_reviews: checked })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="show_business_hours">Mostrar horário de funcionamento</Label>
            <Switch
              id="show_business_hours"
              checked={formData.show_business_hours}
              onCheckedChange={(checked) => setFormData({ ...formData, show_business_hours: checked })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <Button
        onClick={() => saveMutation.mutate()}
        disabled={saveMutation.isPending}
        className="w-full"
        size="lg"
      >
        {saveMutation.isPending ? "Salvando..." : "Salvar Configurações"}
      </Button>

      {/* Highlight Dialog */}
      <MarketplaceHighlightDialog
        open={highlightDialogOpen}
        onOpenChange={setHighlightDialogOpen}
        storeId={storeId}
        highlight={editingHighlight}
        onSuccess={() => {
          setHighlightDialogOpen(false);
          queryClient.invalidateQueries({ queryKey: ["marketplace-highlights-admin", storeId] });
        }}
      />

      {/* Promotion Banner Dialog */}
      <PromotionBannerDialog
        open={promoBannerDialogOpen}
        onOpenChange={setPromoBannerDialogOpen}
        storeId={storeId}
        banner={editingPromoBanner}
        onSuccess={() => {
          setPromoBannerDialogOpen(false);
          queryClient.invalidateQueries({ queryKey: ["promotion-banners-admin", storeId] });
        }}
      />
    </div>
  );
}
