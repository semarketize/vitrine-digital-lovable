import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { 
  Save, Image as ImageIcon, MapPin, Phone, Globe, Instagram, 
  Facebook, ExternalLink, Link2, Settings, RefreshCw, Loader2
} from "lucide-react";
import { AIDescriptionBriefing, BriefingData } from "../AIDescriptionBriefing";
import { MarketplaceBusinessProfile, ContactFormConfig } from "@/hooks/useMarketplaceProfile";
import { SegmentSelector } from "@/components/shared/SegmentSelector";
import { supabase } from "@/integrations/supabase/client";
import { compressImage, formatFileSize } from "@/lib/imageCompression";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { ContactFormConfigSection, getDefaultContactFormConfig } from "./ContactFormConfigSection";

interface MarketplaceProfileFormProps {
  profile: MarketplaceBusinessProfile | null;
  onUpdate: (data: Partial<MarketplaceBusinessProfile>) => Promise<any>;
}

export function MarketplaceProfileForm({ profile, onUpdate }: MarketplaceProfileFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  const [zipCode, setZipCode] = useState("");
  const [useStoreData, setUseStoreData] = useState(true);
  const [contactFormConfig, setContactFormConfig] = useState<ContactFormConfig>(getDefaultContactFormConfig());
  
  // Buscar dados da loja para comparação/sincronização
  const { data: storeData } = useQuery({
    queryKey: ["store-for-sync", profile?.store_id],
    enabled: !!profile?.store_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("id, name, logo_url, city, state, whatsapp, business_segment, description, zip_code, street, neighborhood, street_number, complement")
        .eq("id", profile!.store_id!)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
  });
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    city: "",
    state: "",
    whatsapp: "",
    business_segment: "",
    street: "",
    neighborhood: "",
    street_number: "",
    complement: "",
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
      setUseStoreData(profile.use_store_data ?? true);
      setFormData({
        name: profile.name || "",
        description: profile.description || "",
        city: profile.city || "",
        state: profile.state || "",
        whatsapp: profile.whatsapp || "",
        business_segment: profile.business_segment || "",
        street: profile.street || "",
        neighborhood: profile.neighborhood || "",
        street_number: profile.street_number || "",
        complement: profile.complement || "",
        cta_button_label: profile.cta_button_label || "Fale Conosco",
        cta_button_url: profile.cta_button_url || "",
        show_cta_button: profile.show_cta_button ?? true,
        show_offers: profile.show_offers ?? true,
        show_coupons: profile.show_coupons ?? true,
        show_reviews: profile.show_reviews ?? true,
        show_business_hours: profile.show_business_hours ?? true,
        show_gallery: profile.show_gallery ?? true,
        show_contact_form: profile.show_contact_form ?? true,
        social_links: {
          instagram: (profile.social_links as any)?.instagram || "",
          facebook: (profile.social_links as any)?.facebook || "",
          website: (profile.social_links as any)?.website || "",
        },
      });
      setZipCode(profile.zip_code || "");
      
      // Load contact form config from profile
      if (profile.contact_form_config) {
        setContactFormConfig(profile.contact_form_config);
      }
    }
  }, [profile]);

  // Sincronizar dados da loja quando toggle é ativado
  const handleToggleSync = async (enabled: boolean) => {
    setUseStoreData(enabled);
    
    if (enabled && storeData) {
      // Atualizar form com dados da loja
      setFormData(f => ({
        ...f,
        name: storeData.name || f.name,
        city: storeData.city || f.city,
        state: storeData.state || f.state,
        whatsapp: storeData.whatsapp || f.whatsapp,
        business_segment: storeData.business_segment || f.business_segment,
        description: storeData.description || f.description,
        street: storeData.street || f.street,
        neighborhood: storeData.neighborhood || f.neighborhood,
        street_number: storeData.street_number || f.street_number,
        complement: storeData.complement || f.complement,
      }));
      if (storeData.zip_code) {
        setZipCode(storeData.zip_code);
      }
      
      // Salvar imediatamente com use_store_data = true
      try {
        await onUpdate({ 
          use_store_data: true,
          name: storeData.name || formData.name,
          logo_url: storeData.logo_url || profile?.logo_url,
          city: storeData.city || formData.city,
          state: storeData.state || formData.state,
          whatsapp: storeData.whatsapp || formData.whatsapp,
          business_segment: storeData.business_segment || formData.business_segment,
          description: storeData.description || formData.description,
          zip_code: storeData.zip_code || zipCode.replace(/\D/g, "") || null,
          street: storeData.street || formData.street || null,
          neighborhood: storeData.neighborhood || formData.neighborhood || null,
          street_number: storeData.street_number || formData.street_number || null,
          complement: storeData.complement || formData.complement || null,
        } as any);
        toast.success("Dados sincronizados com as configurações da loja!");
      } catch {
        toast.error("Erro ao sincronizar dados");
      }
    } else {
      // Apenas salvar a preferência
      await onUpdate({ use_store_data: false } as any);
      toast.info("Sincronização desativada. Dados personalizados.");
    }
  };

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
      const compressionType = type === 'logo' ? 'logo' : 'banner';
      const result = await compressImage(file, compressionType);
      
      if (result.savings > 0) {
        toast.success(`Imagem otimizada: ${formatFileSize(result.originalSize)} → ${formatFileSize(result.compressedSize)} (${result.savings}% economia)`);
      }

      // Use store_id for RLS policy compliance, fallback to profile id
      const storeIdForUpload = profile?.store_id || profile?.id;
      const fileName = `${storeIdForUpload}-${type}-${Date.now()}.webp`;
      const bucket = type === 'logo' ? 'store-logos' : 'store-banners';
      
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(fileName, result.file, { upsert: true, contentType: 'image/webp' });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(fileName);

      await onUpdate({ 
        [type === 'logo' ? 'logo_url' : 'banner_url']: publicUrl 
      });
      
      toast.success(`${type === 'logo' ? 'Logo' : 'Banner'} atualizado!`);
    } catch (error: any) {
      console.error("Erro no upload:", error);
      toast.error("Erro ao fazer upload: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const updateData: any = {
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
        use_store_data: useStoreData,
        contact_form_config: contactFormConfig,
      };
      
      // Só inclui dados básicos se não estiver sincronizando com a loja
      if (!useStoreData) {
        updateData.name = formData.name;
        updateData.description = formData.description || null;
        updateData.city = formData.city;
        updateData.state = formData.state || null;
        updateData.whatsapp = formData.whatsapp || null;
        updateData.business_segment = formData.business_segment || null;
        updateData.zip_code = zipCode.replace(/\D/g, "") || null;
        updateData.street = formData.street || null;
        updateData.neighborhood = formData.neighborhood || null;
        updateData.street_number = formData.street_number || null;
        updateData.complement = formData.complement || null;
      }
      
      await onUpdate(updateData);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Verificar se dados estão sincronizados
  const isSynced = useStoreData && storeData;

  return (
    <div className="space-y-6">
      {/* Sync Settings Card - Only show if store exists */}
      {profile?.store_id && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Link2 className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <Label className="text-base font-medium flex items-center gap-2">
                    Sincronizar com Configurações da Loja
                    {isSynced && (
                      <Badge variant="secondary" className="gap-1">
                        <RefreshCw className="w-3 h-3" />
                        Sincronizado
                      </Badge>
                    )}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Usar automaticamente nome, logo, cidade e contato das configurações gerais
                  </p>
                </div>
              </div>
              <Switch
                checked={useStoreData}
                onCheckedChange={handleToggleSync}
              />
            </div>
            
            {useStoreData && (
              <div className="mt-4 pt-4 border-t border-primary/10">
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  <span>
                    Para editar nome, logo, cidade e WhatsApp, vá em{" "}
                    <Link to="/admin/settings" className="text-primary hover:underline font-medium">
                      Configurações
                    </Link>
                  </span>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Images Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ImageIcon className="w-5 h-5" />
            Imagens
            {isSynced && <Badge variant="outline" className="text-xs">Da loja</Badge>}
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
                {isSynced 
                  ? "Logo sincronizado das configurações da loja" 
                  : "Recomendado: 400x400px, formato quadrado"
                }
              </p>
              {!useStoreData && (
                <Input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingLogo}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageUpload(file, 'logo');
                  }}
                />
              )}
            </div>
          </div>

          <Separator />

          {/* Banner - Always editable, specific to marketplace */}
          <div>
            <Label>Banner do Marketplace</Label>
            <p className="text-sm text-muted-foreground mb-2">
              Recomendado: 1920x1080px (proporção 16:9)
            </p>
            <div className="aspect-[16/9] rounded-xl bg-muted overflow-hidden border mb-3">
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
            {isSynced && <Badge variant="outline" className="text-xs">Da loja</Badge>}
          </CardTitle>
          {isSynced && (
            <CardDescription>
              Estes dados são sincronizados automaticamente das configurações da loja
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome do Negócio *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={e => setFormData(f => ({ ...f, name: e.target.value }))}
                disabled={useStoreData}
                className={useStoreData ? "bg-muted" : ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatsapp">WhatsApp</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="whatsapp"
                  placeholder="(00) 00000-0000"
                  className={`pl-10 ${useStoreData ? "bg-muted" : ""}`}
                  value={formData.whatsapp}
                  onChange={e => setFormData(f => ({ ...f, whatsapp: e.target.value }))}
                  disabled={useStoreData}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Segmento</Label>
            <div className={useStoreData ? "pointer-events-none opacity-70" : ""}>
              <SegmentSelector
                value={formData.business_segment}
                onChange={(value) => setFormData(f => ({ ...f, business_segment: value }))}
                showLabels={false}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              rows={3}
              placeholder="Conte sobre seu negócio..."
              value={formData.description}
              onChange={e => setFormData(f => ({ ...f, description: e.target.value }))}
              disabled={useStoreData}
              className={useStoreData ? "bg-muted" : ""}
            />
            <AIDescriptionBriefing
              type="store"
              isGenerating={isGeneratingDescription}
              disabled={useStoreData}
              onGenerate={async (briefing: BriefingData) => {
                if (!formData.name?.trim()) {
                  toast.error("Digite o nome do negócio primeiro");
                  return;
                }
                setIsGeneratingDescription(true);
                try {
                  const { data, error } = await supabase.functions.invoke('generate-description', {
                    body: { 
                      type: 'store', 
                      name: formData.name, 
                      segment: formData.business_segment || undefined, 
                      city: formData.city || undefined,
                      briefing: briefing.differentials || undefined,
                      target_audience: briefing.target_audience || undefined,
                      tone: briefing.tone || undefined,
                    }
                  });
                  if (error) throw error;
                  if (data?.description) {
                    setFormData(f => ({ ...f, description: data.description }));
                    toast.success("Descrição gerada com IA!");
                  }
                } catch (err: any) {
                  toast.error(err?.message || "Erro ao gerar descrição");
                } finally {
                  setIsGeneratingDescription(false);
                }
              }}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="zipcode">CEP</Label>
            <Input
              id="zipcode"
              placeholder="00000-000"
              value={zipCode}
              onChange={e => handleZipCodeChange(e.target.value)}
              disabled={isLoadingCep || useStoreData}
              className={useStoreData ? "bg-muted" : ""}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-2">
              <Label htmlFor="city">Cidade *</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={e => setFormData(f => ({ ...f, city: e.target.value }))}
                disabled={isLoadingCep || useStoreData}
                className={useStoreData ? "bg-muted" : ""}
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
                disabled={isLoadingCep || useStoreData}
                className={useStoreData ? "bg-muted" : ""}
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

      {/* Contact Form Configuration - only show when contact form is enabled */}
      {formData.show_contact_form && (
        <ContactFormConfigSection
          config={contactFormConfig}
          onChange={setContactFormConfig}
        />
      )}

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
