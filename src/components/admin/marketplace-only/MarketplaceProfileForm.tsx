import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { 
  Save, Image as ImageIcon, MapPin, Phone, Globe, Instagram, 
  Facebook, ExternalLink
} from "lucide-react";
import { MarketplaceBusinessProfile } from "@/hooks/useMarketplaceProfile";
import { SegmentSelector } from "@/components/shared/SegmentSelector";
import { supabase } from "@/integrations/supabase/client";
import imageCompression from "browser-image-compression";
import { toast } from "sonner";

interface MarketplaceProfileFormProps {
  profile: MarketplaceBusinessProfile | null;
  onUpdate: (data: Partial<MarketplaceBusinessProfile>) => Promise<any>;
}

export function MarketplaceProfileForm({ profile, onUpdate }: MarketplaceProfileFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  const [zipCode, setZipCode] = useState("");
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    city: "",
    state: "",
    whatsapp: "",
    business_segment: "",
    cta_button_label: "Fale Conosco",
    cta_button_url: "",
    show_cta_button: true,
    show_offers: true,
    show_coupons: true,
    show_reviews: true,
    show_business_hours: true,
    show_gallery: true,
    show_contact_form: true,
    social_links: {
      instagram: "",
      facebook: "",
      website: "",
    },
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || "",
        description: profile.description || "",
        city: profile.city || "",
        state: profile.state || "",
        whatsapp: profile.whatsapp || "",
        business_segment: profile.business_segment || "",
        cta_button_label: profile.cta_button_label || "Fale Conosco",
        cta_button_url: profile.cta_button_url || "",
        show_cta_button: profile.show_cta_button ?? true,
        show_offers: profile.show_offers ?? true,
        show_coupons: profile.show_coupons ?? true,
        show_reviews: profile.show_reviews ?? true,
        show_business_hours: profile.show_business_hours ?? true,
        show_gallery: (profile as any).show_gallery ?? true,
        show_contact_form: (profile as any).show_contact_form ?? true,
        social_links: {
          instagram: (profile.social_links as any)?.instagram || "",
          facebook: (profile.social_links as any)?.facebook || "",
          website: (profile.social_links as any)?.website || "",
        },
      });
      setZipCode((profile as any).zip_code || "");
    }
  }, [profile]);

  const handleZipCodeChange = (value: string) => {
    const formatted = value.replace(/\D/g, "").slice(0, 8);
    const masked = formatted.length > 5 
      ? `${formatted.slice(0, 5)}-${formatted.slice(5)}` 
      : formatted;
    setZipCode(masked);
    
    // Auto-fetch when complete
    if (formatted.length === 8) {
      handleCepLookup(formatted);
    }
  };

  const handleCepLookup = async (cep: string) => {
    setIsLoadingCep(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await response.json();
      
      if (data.erro) {
        toast.error("CEP não encontrado");
        return;
      }
      
      setFormData(f => ({
        ...f,
        city: data.localidade || f.city,
        state: data.uf || f.state,
      }));
    } catch (error) {
      toast.error("Erro ao buscar CEP");
    } finally {
      setIsLoadingCep(false);
    }
  };

  const handleImageUpload = async (file: File, type: 'logo' | 'banner') => {
    const setUploading = type === 'logo' ? setIsUploadingLogo : setIsUploadingBanner;
    setUploading(true);
    
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.5,
        maxWidthOrHeight: type === 'logo' ? 400 : 1200,
        useWebWorker: true,
      });

      const fileName = `${profile?.id}-${type}-${Date.now()}.webp`;
      const bucket = type === 'logo' ? 'store-logos' : 'store-banners';
      
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(fileName, compressed, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(fileName);

      await onUpdate({ 
        [type === 'logo' ? 'logo_url' : 'banner_url']: publicUrl 
      });
      
      toast.success(`${type === 'logo' ? 'Logo' : 'Banner'} atualizado!`);
    } catch (error: any) {
      toast.error("Erro ao fazer upload: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await onUpdate({
        name: formData.name,
        description: formData.description || null,
        city: formData.city,
        state: formData.state || null,
        whatsapp: formData.whatsapp || null,
        business_segment: formData.business_segment || null,
        cta_button_label: formData.cta_button_label,
        cta_button_url: formData.cta_button_url || null,
        show_cta_button: formData.show_cta_button,
        show_offers: formData.show_offers,
        show_coupons: formData.show_coupons,
        show_reviews: formData.show_reviews,
        show_business_hours: formData.show_business_hours,
        show_gallery: formData.show_gallery,
        show_contact_form: formData.show_contact_form,
        social_links: formData.social_links,
        zip_code: zipCode.replace(/\D/g, "") || null,
      } as any);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Images Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ImageIcon className="w-5 h-5" />
            Imagens
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Logo */}
          <div className="flex items-start gap-4">
            <div className="w-24 h-24 rounded-xl bg-muted flex items-center justify-center overflow-hidden border">
              {profile?.logo_url ? (
                <img src={profile.logo_url} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <ImageIcon className="w-8 h-8 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1">
              <Label>Logo do Negócio</Label>
              <p className="text-sm text-muted-foreground mb-2">
                Recomendado: 400x400px, formato quadrado
              </p>
              <Input
                type="file"
                accept="image/*"
                disabled={isUploadingLogo}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageUpload(file, 'logo');
                }}
              />
            </div>
          </div>

          <Separator />

          {/* Banner */}
          <div>
            <Label>Banner do Marketplace</Label>
            <p className="text-sm text-muted-foreground mb-2">
              Recomendado: 1200x400px, formato paisagem
            </p>
            <div className="aspect-[3/1] rounded-xl bg-muted overflow-hidden border mb-3">
              {profile?.banner_url ? (
                <img src={profile.banner_url} alt="Banner" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <ImageIcon className="w-10 h-10 text-muted-foreground" />
                </div>
              )}
            </div>
            <Input
              type="file"
              accept="image/*"
              disabled={isUploadingBanner}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImageUpload(file, 'banner');
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Basic Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Informações Básicas
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome do Negócio *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={e => setFormData(f => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatsapp">WhatsApp</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="whatsapp"
                  placeholder="(00) 00000-0000"
                  className="pl-10"
                  value={formData.whatsapp}
                  onChange={e => setFormData(f => ({ ...f, whatsapp: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Segmento</Label>
            <SegmentSelector
              value={formData.business_segment}
              onChange={(value) => setFormData(f => ({ ...f, business_segment: value }))}
              showLabels={false}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              rows={3}
              placeholder="Conte sobre seu negócio..."
              value={formData.description}
              onChange={e => setFormData(f => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="zipcode">CEP</Label>
            <Input
              id="zipcode"
              placeholder="00000-000"
              value={zipCode}
              onChange={e => handleZipCodeChange(e.target.value)}
              disabled={isLoadingCep}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-2">
              <Label htmlFor="city">Cidade *</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={e => setFormData(f => ({ ...f, city: e.target.value }))}
                disabled={isLoadingCep}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="state">Estado</Label>
              <Input
                id="state"
                maxLength={2}
                placeholder="SP"
                value={formData.state}
                onChange={e => setFormData(f => ({ ...f, state: e.target.value.toUpperCase() }))}
                disabled={isLoadingCep}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Social Links */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Globe className="w-5 h-5" />
            Redes Sociais
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="instagram">Instagram</Label>
            <div className="relative">
              <Instagram className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="instagram"
                placeholder="https://instagram.com/seuperfil"
                className="pl-10"
                value={formData.social_links.instagram}
                onChange={e => setFormData(f => ({ 
                  ...f, 
                  social_links: { ...f.social_links, instagram: e.target.value } 
                }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="facebook">Facebook</Label>
            <div className="relative">
              <Facebook className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="facebook"
                placeholder="https://facebook.com/suapagina"
                className="pl-10"
                value={formData.social_links.facebook}
                onChange={e => setFormData(f => ({ 
                  ...f, 
                  social_links: { ...f.social_links, facebook: e.target.value } 
                }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="website">Website</Label>
            <div className="relative">
              <ExternalLink className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="website"
                placeholder="https://seusite.com.br"
                className="pl-10"
                value={formData.social_links.website}
                onChange={e => setFormData(f => ({ 
                  ...f, 
                  social_links: { ...f.social_links, website: e.target.value } 
                }))}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Display Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Configurações de Exibição</CardTitle>
          <CardDescription>
            Controle o que aparece na sua página do marketplace
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Mostrar Ofertas</Label>
              <p className="text-sm text-muted-foreground">
                Exibir seção de produtos/serviços em promoção
              </p>
            </div>
            <Switch
              checked={formData.show_offers}
              onCheckedChange={v => setFormData(f => ({ ...f, show_offers: v }))}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label>Mostrar Cupons</Label>
              <p className="text-sm text-muted-foreground">
                Exibir cupons de desconto disponíveis
              </p>
            </div>
            <Switch
              checked={formData.show_coupons}
              onCheckedChange={v => setFormData(f => ({ ...f, show_coupons: v }))}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label>Mostrar Galeria</Label>
              <p className="text-sm text-muted-foreground">
                Exibir fotos do seu negócio
              </p>
            </div>
            <Switch
              checked={formData.show_gallery}
              onCheckedChange={v => setFormData(f => ({ ...f, show_gallery: v }))}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label>Mostrar Formulário de Contato</Label>
              <p className="text-sm text-muted-foreground">
                Permitir solicitações de orçamento
              </p>
            </div>
            <Switch
              checked={formData.show_contact_form}
              onCheckedChange={v => setFormData(f => ({ ...f, show_contact_form: v }))}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label>Mostrar Avaliações</Label>
              <p className="text-sm text-muted-foreground">
                Exibir avaliações de clientes
              </p>
            </div>
            <Switch
              checked={formData.show_reviews}
              onCheckedChange={v => setFormData(f => ({ ...f, show_reviews: v }))}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label>Mostrar Horário de Funcionamento</Label>
              <p className="text-sm text-muted-foreground">
                Exibir horários de atendimento
              </p>
            </div>
            <Switch
              checked={formData.show_business_hours}
              onCheckedChange={v => setFormData(f => ({ ...f, show_business_hours: v }))}
            />
          </div>
        </CardContent>
      </Card>

      {/* CTA Button */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Botão de Ação (CTA)</CardTitle>
          <CardDescription>
            Configure o botão principal da sua página
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>Exibir botão de ação</Label>
            <Switch
              checked={formData.show_cta_button}
              onCheckedChange={v => setFormData(f => ({ ...f, show_cta_button: v }))}
            />
          </div>

          {formData.show_cta_button && (
            <>
              <div className="space-y-2">
                <Label htmlFor="cta_label">Texto do Botão</Label>
                <Input
                  id="cta_label"
                  placeholder="Ex: Fale Conosco, Agendar, Ver Cardápio..."
                  value={formData.cta_button_label}
                  onChange={e => setFormData(f => ({ ...f, cta_button_label: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cta_url">Link do Botão (opcional)</Label>
                <Input
                  id="cta_url"
                  placeholder="https://..."
                  value={formData.cta_button_url}
                  onChange={e => setFormData(f => ({ ...f, cta_button_url: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground">
                  Deixe vazio para usar o WhatsApp como destino
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSubmit} disabled={isSubmitting} size="lg">
          <Save className="w-4 h-4 mr-2" />
          {isSubmitting ? "Salvando..." : "Salvar Alterações"}
        </Button>
      </div>
    </div>
  );
}
