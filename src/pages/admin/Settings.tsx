import { useState, useEffect } from "react";
import { Store, Phone, Truck, Palette, Sparkles, Trash2, ArrowUp, ArrowDown, MapPin, Check, Loader2, CheckCircle2, LayoutGrid, ChevronLeft, Bell, History, Lock, AlertTriangle, Pencil, Smartphone, CreditCard } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BannerDialog } from "@/components/admin/BannerDialog";
import { EditBannerDialog } from "@/components/admin/EditBannerDialog";
import { DeliveryZoneDialog } from "@/components/admin/DeliveryZoneDialog";
import { CityFeeDialog } from "@/components/admin/CityFeeDialog";
import { cn, generateCitySlug } from "@/lib/utils";
import { getCityFromZipCode, formatZipCode } from "@/lib/shipping";
import { SettingsOverview } from "@/components/admin/settings/SettingsOverview";
import { compressImage, formatFileSize } from "@/lib/imageCompression";
import { SegmentSelector } from "@/components/shared/SegmentSelector";
import { useNavigate, useSearchParams } from "react-router-dom";

import { ActivityLogsTab } from "@/components/admin/settings/ActivityLogsTab";
import { PushNotificationManager } from "@/components/pwa/PushNotificationManager";
import { BusinessHoursEditor } from "@/components/admin/BusinessHoursEditor";
import { Json } from "@/integrations/supabase/types";
import { useFeatureAccess } from "@/components/admin/FeatureGate";
import { PaymentMethodsEditor } from "@/components/admin/PaymentMethodsEditor";
import { IntegrationsTab } from "@/components/admin/settings/IntegrationsTab";
import { Plug } from "lucide-react";

const BRAZILIAN_STATES = [
  { uf: "AC", name: "Acre" },
  { uf: "AL", name: "Alagoas" },
  { uf: "AP", name: "Amapá" },
  { uf: "AM", name: "Amazonas" },
  { uf: "BA", name: "Bahia" },
  { uf: "CE", name: "Ceará" },
  { uf: "DF", name: "Distrito Federal" },
  { uf: "ES", name: "Espírito Santo" },
  { uf: "GO", name: "Goiás" },
  { uf: "MA", name: "Maranhão" },
  { uf: "MT", name: "Mato Grosso" },
  { uf: "MS", name: "Mato Grosso do Sul" },
  { uf: "MG", name: "Minas Gerais" },
  { uf: "PA", name: "Pará" },
  { uf: "PB", name: "Paraíba" },
  { uf: "PR", name: "Paraná" },
  { uf: "PE", name: "Pernambuco" },
  { uf: "PI", name: "Piauí" },
  { uf: "RJ", name: "Rio de Janeiro" },
  { uf: "RN", name: "Rio Grande do Norte" },
  { uf: "RS", name: "Rio Grande do Sul" },
  { uf: "RO", name: "Rondônia" },
  { uf: "RR", name: "Roraima" },
  { uf: "SC", name: "Santa Catarina" },
  { uf: "SP", name: "São Paulo" },
  { uf: "SE", name: "Sergipe" },
  { uf: "TO", name: "Tocantins" },
];

const normalizeSettingsTab = (tab: string | null): string => {
  if (!tab) return "overview";
  if (tab === "marketing") return "integrations";
  return tab;
};

const Settings = () => {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<string>(normalizeSettingsTab(searchParams.get("tab")));
  const [isSaving, setIsSaving] = useState(false);
  const [isBannerDialogOpen, setIsBannerDialogOpen] = useState(false);
  const [isEditBannerDialogOpen, setIsEditBannerDialogOpen] = useState(false);
  const [selectedBanner, setSelectedBanner] = useState<any>(null);
  const [isZoneDialogOpen, setIsZoneDialogOpen] = useState(false);
  const [isCityFeeDialogOpen, setIsCityFeeDialogOpen] = useState(false);
  const [minimumOrderEnabled, setMinimumOrderEnabled] = useState(false);
  const [freeShippingEnabled, setFreeShippingEnabled] = useState(false);
  const [stateValue, setStateValue] = useState("");
  const [cityValue, setCityValue] = useState("");
  const [zipCodeValue, setZipCodeValue] = useState("");
  const [streetValue, setStreetValue] = useState("");
  const [neighborhoodValue, setNeighborhoodValue] = useState("");
  const [streetNumberValue, setStreetNumberValue] = useState("");
  const [complementValue, setComplementValue] = useState("");
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  const [isCepVerified, setIsCepVerified] = useState(false);
  const [segmentValue, setSegmentValue] = useState("");
  const [isSyncingMarketplace, setIsSyncingMarketplace] = useState(false);
  const [showSlugWarning, setShowSlugWarning] = useState(false);
  const [pendingSlugSave, setPendingSlugSave] = useState(false);
  
  // Validation errors state
  const [contactErrors, setContactErrors] = useState<{
    whatsapp?: string;
    zipCode?: string;
    city?: string;
    state?: string;
  }>({});
  
  // Controlled inputs for basic and contact forms
  const [nameValue, setNameValue] = useState("");
  const [cnpjValue, setCnpjValue] = useState("");
  const [descriptionValue, setDescriptionValue] = useState("");
  const [slugValue, setSlugValue] = useState("");
  const [slugError, setSlugError] = useState("");
  const [whatsappValue, setWhatsappValue] = useState("");

  // Check feature access for advanced settings
  const { isBasicPlan, hasAccess: hasAdvancedSettings } = useFeatureAccess("advanced_settings");

  const { data: user, isLoading: isLoadingUser, error: userError } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      console.log("[Settings] Buscando usuário autenticado...");
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      console.log("[Settings] Usuário encontrado:", user.id);
      return user;
    },
  });

  const { data: store, refetch: refetchStore, isLoading: isLoadingStore, error: storeError, isFetched: isStoreFetched } = useQuery({
    queryKey: ["store", user?.id],
    enabled: !!user?.id,
    staleTime: 0, // Sempre buscar dados frescos
    refetchOnMount: 'always', // Forçar refetch ao montar
    queryFn: async () => {
      console.log("[Settings] Buscando store para user:", user!.id);
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      
      if (error) {
        console.error("[Settings] Erro ao buscar store:", error);
        throw error;
      }
      
      console.log("[Settings] Store carregada:", {
        id: data?.id,
        name: data?.name,
        city: data?.city,
        state: data?.state,
        zip_code: data?.zip_code,
        whatsapp: data?.whatsapp
      });
      
      // Initialize minimumOrderEnabled and freeShippingEnabled states
      if (data) {
        setMinimumOrderEnabled(data.minimum_order_enabled || false);
        setFreeShippingEnabled(data.free_shipping_threshold != null && data.free_shipping_threshold > 0);
      }
      
      return data;
    },
  });

  const { data: banners, refetch: refetchBanners } = useQuery({
    queryKey: ["banners", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_banners")
        .select("*")
        .eq("store_id", store!.id)
        .order("order_position");
      if (error) throw error;
      return data;
    },
  });

  const { data: zones, refetch: refetchZones } = useQuery({
    queryKey: ["zones", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("delivery_zones")
        .select("*")
        .eq("store_id", store!.id)
        .order("km_start");
      if (error) throw error;
      return data;
    },
  });

  const { data: cityFees, refetch: refetchCityFees } = useQuery({
    queryKey: ["cityFees", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("city_delivery_fees")
        .select("*")
        .eq("store_id", store!.id)
        .order("city_name");
      if (error) throw error;
      return data;
    },
  });


  // Initialize all form values when store data loads
  useEffect(() => {
    console.log("[Settings] useEffect de inicialização executou. store:", store ? "presente" : "ausente", "isStoreFetched:", isStoreFetched);
    
    if (store) {
      console.log("[Settings] Inicializando campos com dados da store:", {
        whatsapp: store.whatsapp,
        city: store.city,
        state: store.state,
        zip_code: store.zip_code,
        street: store.street,
        neighborhood: store.neighborhood
      });
      
      // Basic form fields
      setNameValue(store.name || "");
      setCnpjValue(store.cnpj || "");
      setDescriptionValue(store.description || "");
      setSlugValue(store.slug || "");
      
      // Contact form fields
      setWhatsappValue(store.whatsapp || "");
      setCityValue(store.city || "");
      setStateValue(store.state || "");
      setZipCodeValue(store.zip_code ? formatZipCode(store.zip_code) : "");
      setStreetValue(store.street || "");
      setNeighborhoodValue(store.neighborhood || "");
      setStreetNumberValue(store.street_number || "");
      setComplementValue(store.complement || "");
      
      // Se tem CEP e estado, marcar como verificado
      setIsCepVerified(!!(store.zip_code && store.state));
      
      console.log("[Settings] Campos inicializados com sucesso");
    }
  }, [store, isStoreFetched]);

  // Initialize segment value from store
  useEffect(() => {
    if (store?.business_segment) {
      setSegmentValue(store.business_segment);
    }
  }, [store?.business_segment]);

  // Auto-fetch CEP data when store has zip_code but no state (legacy data)
  useEffect(() => {
    const autoFetchCepData = async () => {
      if (store?.zip_code && !store?.state && !isLoadingCep) {
        setIsLoadingCep(true);
        
        const cityData = await getCityFromZipCode(store.zip_code);
        
        if (cityData) {
          setCityValue(cityData.city);
          setStateValue(cityData.state);
          setStreetValue(cityData.street || "");
          setNeighborhoodValue(cityData.neighborhood || "");
          setIsCepVerified(true);
        }
        
        setIsLoadingCep(false);
      }
    };
    
    autoFetchCepData();
  }, [store?.zip_code, store?.state]);

  const checkMarketplaceCoverage = async (cityName: string) => {
    const slug = generateCitySlug(cityName);

    const { data } = await supabase
      .from('marketplace_cities')
      .select('name, stores_count')
      .eq('slug', slug)
      .maybeSingle();

    return data;
  };

  const handleCepLookup = async () => {
    const cleaned = zipCodeValue.replace(/\D/g, '');
    if (cleaned.length !== 8) {
      toast.error("Digite um CEP válido (8 dígitos)");
      return;
    }
    
    setIsLoadingCep(true);
    setIsCepVerified(false);
    
    const cityData = await getCityFromZipCode(cleaned);
    
    if (cityData) {
      setCityValue(cityData.city);
      setStateValue(cityData.state);
      setStreetValue(cityData.street || "");
      setNeighborhoodValue(cityData.neighborhood || "");
      setIsCepVerified(true);
      
      // Check marketplace coverage
      const marketplaceCity = await checkMarketplaceCoverage(cityData.city);
      
      if (marketplaceCity && marketplaceCity.stores_count > 0) {
        toast.success(`${cityData.city}/${cityData.state} - ${marketplaceCity.stores_count} loja(s) no marketplace`);
      } else {
        toast.info(`${cityData.city}/${cityData.state} - Cidade nova no marketplace!`, {
          duration: 4000,
        });
      }
    } else {
      toast.error("CEP não encontrado. Verifique se digitou corretamente.");
      setIsCepVerified(false);
    }
    
    setIsLoadingCep(false);
  };

  const handleZipCodeChange = (value: string) => {
    const formatted = formatZipCode(value);
    setZipCodeValue(formatted);
    setIsCepVerified(false);
  };

  const formatWhatsApp = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    
    if (digits.length === 0) return "";
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  };

  const handleWhatsAppChange = (value: string) => {
    const formatted = formatWhatsApp(value);
    setWhatsappValue(formatted);
    if (contactErrors.whatsapp) setContactErrors(prev => ({ ...prev, whatsapp: undefined }));
  };

  // Slug validation and formatting
  const formatSlug = (value: string): string => {
    // Convert to lowercase, remove accents, replace spaces with hyphens, remove invalid chars
    return value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // Remove accents
      .replace(/[^a-z0-9-]/g, "") // Only allow letters, numbers, and hyphens
      .replace(/--+/g, "-") // Replace multiple hyphens with single
      .replace(/^-|-$/g, ""); // Remove leading/trailing hyphens
  };

  const handleSlugChange = (value: string) => {
    const formatted = formatSlug(value);
    setSlugValue(formatted);
    setSlugError("");
  };

  const validateSlug = async (slug: string): Promise<boolean> => {
    if (!slug || slug.trim() === "") {
      setSlugError("URL da loja é obrigatória");
      return false;
    }

    if (slug.length < 3) {
      setSlugError("URL deve ter pelo menos 3 caracteres");
      return false;
    }

    if (!/^[a-z0-9-]+$/.test(slug)) {
      setSlugError("Use apenas letras minúsculas, números e hífen");
      return false;
    }

    // Check if slug already exists (excluding current store)
    const { data } = await supabase
      .from("stores")
      .select("id")
      .eq("slug", slug)
      .neq("id", store?.id || "")
      .maybeSingle();

    if (data) {
      setSlugError("Esta URL já está em uso por outra loja");
      return false;
    }

    setSlugError("");
    return true;
  };

  const handleSaveBasic = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!store) return;

    // Validate slug before saving
    const isSlugValid = await validateSlug(slugValue);
    if (!isSlugValid) {
      toast.error("Corrija a URL da loja antes de salvar");
      return;
    }

    // Check if slug is being changed
    const isSlugChanging = slugValue !== store.slug;
    
    // If slug is changing and user hasn't confirmed yet, show warning
    if (isSlugChanging && !pendingSlugSave) {
      setShowSlugWarning(true);
      return;
    }

    setIsSaving(true);
    setShowSlugWarning(false);
    setPendingSlugSave(false);

    const { error } = await supabase
      .from("stores")
      .update({
        name: nameValue,
        cnpj: cnpjValue || null,
        description: descriptionValue || null,
        slug: slugValue,
      })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao salvar: " + error.message);
    } else {
      if (isSlugChanging) {
        toast.success("URL alterada! Links antigos redirecionarão automaticamente.");
      } else {
        toast.success("Configurações salvas!");
      }
      refetchStore();
    }

    setIsSaving(false);
  };

  const confirmSlugChange = () => {
    setPendingSlugSave(true);
    setShowSlugWarning(false);
    // Trigger form submit programmatically
    const form = document.getElementById('basic-settings-form') as HTMLFormElement;
    if (form) form.requestSubmit();
  };

  const cancelSlugChange = () => {
    setShowSlugWarning(false);
    setPendingSlugSave(false);
    // Reset slug to original value
    setSlugValue(store?.slug || "");
  };

  const handleSaveContact = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!store) return;

    // Reset errors
    setContactErrors({});
    
    // Validate required fields
    const errors: typeof contactErrors = {};
    
    if (!whatsappValue || whatsappValue.trim() === "") {
      errors.whatsapp = "WhatsApp é obrigatório para receber pedidos";
    } else if (whatsappValue.replace(/\D/g, "").length < 10) {
      errors.whatsapp = "Digite um número de WhatsApp válido com DDD";
    }

    if (!zipCodeValue || zipCodeValue.trim() === "") {
      errors.zipCode = "CEP é obrigatório para configurar entregas";
    } else if (zipCodeValue.replace(/\D/g, "").length !== 8) {
      errors.zipCode = "CEP deve ter 8 dígitos";
    }

    if (!cityValue || cityValue.trim() === "") {
      errors.city = "Busque o CEP para preencher a cidade";
    }

    if (!stateValue) {
      errors.state = "Busque o CEP para preencher o estado";
    }

    if (Object.keys(errors).length > 0) {
      setContactErrors(errors);
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    setIsSaving(true);
    setIsSyncingMarketplace(true);

    // Preparar dados para salvar (usar null para valores vazios)
    const cleanZipCode = zipCodeValue.replace(/\D/g, '');
    const updateData = {
      whatsapp: whatsappValue?.trim() || null,
      state: stateValue?.trim() || null,
      city: cityValue?.trim() || null,
      zip_code: cleanZipCode || null,
      street: streetValue?.trim() || null,
      neighborhood: neighborhoodValue?.trim() || null,
      street_number: streetNumberValue?.trim() || null,
      complement: complementValue?.trim() || null,
      business_segment: segmentValue || null,
    };

    console.log("[Settings] Salvando dados de contato:", updateData);

    const { error } = await supabase
      .from("stores")
      .update(updateData)
      .eq("id", store.id);

    if (error) {
      console.error("[Settings] Erro ao salvar:", error);
      toast.error("Erro ao salvar: " + error.message);
    } else {
      console.log("[Settings] Dados salvos com sucesso, recarregando store...");
      
      // Forçar refetch imediato para garantir sincronização
      const { data: updatedStore } = await supabase
        .from("stores")
        .select("*")
        .eq("id", store.id)
        .single();
      
      console.log("[Settings] Store recarregada após salvar:", {
        city: updatedStore?.city,
        state: updatedStore?.state,
        zip_code: updatedStore?.zip_code,
        whatsapp: updatedStore?.whatsapp
      });
      
      // Verificar sincronização com marketplace
      const { data: marketplaceProfile } = await supabase
        .from("marketplace_business_profiles")
        .select("zip_code, city, state, use_store_data")
        .eq("store_id", store.id)
        .maybeSingle();

      if (marketplaceProfile?.use_store_data) {
        console.log("[Settings] Perfil marketplace após sincronização:", marketplaceProfile);
        if (cleanZipCode && marketplaceProfile.zip_code !== cleanZipCode) {
          console.warn("[Settings] CEP não sincronizou corretamente. Store:", cleanZipCode, "Marketplace:", marketplaceProfile.zip_code);
        }
      }

      toast.success("Contato salvo e sincronizado com o Marketplace!");
      
      // Refetch para atualizar o React Query cache
      await refetchStore();
      console.log("[Settings] Cache do React Query atualizado");
    }

    setIsSaving(false);
    // Delay sync indicator to show it briefly
    setTimeout(() => setIsSyncingMarketplace(false), 1000);
  };

  const handleSaveBusinessHours = async (hours: Record<string, string>) => {
    if (!store) return;

    setIsSaving(true);

    const { error } = await supabase
      .from("stores")
      .update({ business_hours: hours as unknown as Json })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao salvar horários: " + error.message);
    } else {
      toast.success("Horários salvos com sucesso!");
      refetchStore();
    }

    setIsSaving(false);
  };

  const handleTogglePickup = async (checked: boolean) => {
    if (!store) return;

    const { error } = await supabase
      .from("stores")
      .update({ pickup_enabled: checked })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao atualizar");
    } else {
      toast.success("Configuração atualizada!");
      refetchStore();
    }
  };

  const handleToggleMinimumOrder = async (checked: boolean) => {
    if (!store) return;
    
    setMinimumOrderEnabled(checked);
    
    const { error } = await supabase
      .from("stores")
      .update({ 
        minimum_order_enabled: checked,
        minimum_order_value: checked ? store.minimum_order_value : null
      })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao atualizar");
      setMinimumOrderEnabled(!checked);
    } else {
      toast.success(checked ? "Pedido mínimo ativado" : "Pedido mínimo desativado");
      refetchStore();
    }
  };

  const handleSaveMinimumValue = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!store) return;
    
    setIsSaving(true);
    const formData = new FormData(e.currentTarget);
    const value = formData.get("minimum_order_value");
    
    const { error } = await supabase
      .from("stores")
      .update({ minimum_order_value: value ? parseFloat(value as string) : null })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao salvar");
    } else {
      toast.success("Valor mínimo salvo!");
      refetchStore();
    }
    
    setIsSaving(false);
  };

  const handleToggleFreeShipping = async (checked: boolean) => {
    if (!store) return;
    
    setFreeShippingEnabled(checked);
    
    // Usar valor existente ou padrão de 100.00 quando ativar
    const thresholdValue = checked 
      ? (store.free_shipping_threshold || 100.00)
      : null;
    
    const { error } = await supabase
      .from("stores")
      .update({ 
        free_shipping_threshold: thresholdValue
      })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao atualizar");
      setFreeShippingEnabled(!checked);
    } else {
      toast.success(checked ? "Frete grátis ativado" : "Frete grátis desativado");
      refetchStore();
    }
  };

  const handleSaveFreeShippingValue = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!store) return;
    
    setIsSaving(true);
    const formData = new FormData(e.currentTarget);
    const value = formData.get("free_shipping_threshold");
    
    const { error } = await supabase
      .from("stores")
      .update({ free_shipping_threshold: value ? parseFloat(value as string) : null })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao salvar");
    } else {
      toast.success("Valor para frete grátis salvo!");
      refetchStore();
    }
    
    setIsSaving(false);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!store || !e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    
    // Validate file type
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Formato inválido. Use JPG, PNG ou WEBP");
      e.target.value = "";
      return;
    }

    setIsSaving(true);
    const toastId = toast.loading("Otimizando e fazendo upload do logo...");

    try {
      // Compress image
      const compressionResult = await compressImage(file, 'logo');
      const compressedFile = compressionResult.file;
      
      const fileName = `${store.id}-${Date.now()}.webp`;

      const { error: uploadError } = await supabase.storage
        .from('store-logos')
        .upload(fileName, compressedFile, { upsert: true });

      if (uploadError) {
        toast.dismiss(toastId);
        toast.error("Erro ao fazer upload: " + uploadError.message);
        setIsSaving(false);
        return;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('store-logos')
        .getPublicUrl(fileName);

      const { error } = await supabase
        .from("stores")
        .update({ logo_url: publicUrl })
        .eq("id", store.id);

      toast.dismiss(toastId);
      
      if (error) {
        toast.error("Erro ao atualizar logo: " + error.message);
      } else {
        if (compressionResult.savings > 0) {
          toast.success(`✓ Logo otimizado: ${formatFileSize(compressionResult.originalSize)} → ${formatFileSize(compressionResult.compressedSize)} (${compressionResult.savings}% menor)`);
        } else {
          toast.success("Logo atualizado com sucesso!");
        }
        refetchStore();
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Erro ao processar imagem");
      console.error(error);
    }

    setIsSaving(false);
    e.target.value = "";
  };

  const handleSaveAppearance = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!store) return;

    setIsSaving(true);
    const formData = new FormData(e.currentTarget);

    const { error } = await supabase
      .from("stores")
      .update({
        primary_color: formData.get("primary_color") as string,
        secondary_color: formData.get("secondary_color") as string,
      })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao salvar: " + error.message);
    } else {
      toast.success("Aparência salva!");
      refetchStore();
    }

    setIsSaving(false);
  };

  const handleToggleGenderFilter = async (checked: boolean) => {
    if (!store) return;

    const { error } = await supabase
      .from("stores")
      .update({ enable_gender_filter: checked })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao atualizar");
    } else {
      toast.success("Filtro atualizado!");
      refetchStore();
    }
  };

  const handleToggleRecentlyViewed = async (checked: boolean) => {
    if (!store) return;

    const { error } = await supabase
      .from("stores")
      .update({ show_recently_viewed: checked })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao atualizar");
    } else {
      toast.success(checked ? "Seção ativada!" : "Seção desativada!");
      refetchStore();
    }
  };

  const handleToggleFooter = async (checked: boolean) => {
    if (!store) return;

    const { error } = await supabase
      .from("stores")
      .update({ show_footer: checked })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao atualizar");
    } else {
      toast.success(checked ? "Rodapé ativado!" : "Rodapé desativado!");
      refetchStore();
    }
  };

  const handleSaveMarketing = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!store) return;

    setIsSaving(true);
    const formData = new FormData(e.currentTarget);

    const { error } = await supabase
      .from("stores")
      .update({
        google_tag_manager_id: formData.get("gtm_id") as string || null,
        facebook_pixel_id: formData.get("fb_pixel") as string || null,
      })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao salvar: " + error.message);
    } else {
      toast.success("Integrações salvas!");
      refetchStore();
    }

    setIsSaving(false);
  };

  const handleDeleteBanner = async (id: string) => {
    if (!confirm("Deseja excluir este banner?")) return;

    const { error } = await supabase
      .from("store_banners")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("Erro ao excluir banner");
    } else {
      toast.success("Banner excluído!");
      refetchBanners();
    }
  };

  const handleReorderBanner = async (bannerId: string, direction: 'up' | 'down') => {
    if (!banners) return;
    
    const currentIndex = banners.findIndex(b => b.id === bannerId);
    if (currentIndex === -1) return;
    
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= banners.length) return;

    const currentBanner = banners[currentIndex];
    const targetBanner = banners[targetIndex];

    const updates = [
      supabase.from("store_banners").update({ order_position: targetBanner.order_position }).eq("id", currentBanner.id),
      supabase.from("store_banners").update({ order_position: currentBanner.order_position }).eq("id", targetBanner.id)
    ];

    const results = await Promise.all(updates);
    
    if (results.some(r => r.error)) {
      toast.error("Erro ao reordenar banners");
    } else {
      toast.success("Ordem atualizada!");
      refetchBanners();
    }
  };

  const handleDeleteZone = async (id: string) => {
    if (!confirm("Deseja excluir esta zona?")) return;

    const { error } = await supabase
      .from("delivery_zones")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("Erro ao excluir zona");
    } else {
      toast.success("Zona excluída!");
      refetchZones();
    }
  };

  const handleDeleteCityFee = async (id: string) => {
    if (!confirm("Deseja excluir este frete?")) return;

    const { error } = await supabase
      .from("city_delivery_fees")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("Erro ao excluir frete");
    } else {
      toast.success("Frete excluído!");
      refetchCityFees();
    }
  };

  const handleNavigateToSection = (tab: string) => {
    const normalizedTab = normalizeSettingsTab(tab);
    setActiveTab(normalizedTab);
    if (normalizedTab === "overview") {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab: normalizedTab }, { replace: true });
    }
  };

  const handleBackToOverview = () => {
    setActiveTab("overview");
    setSearchParams({}, { replace: true });
  };

  // Sync activeTab when URL ?tab= changes (e.g. external nav)
  useEffect(() => {
    const urlTab = normalizeSettingsTab(searchParams.get("tab"));
    if (urlTab !== activeTab) {
      setActiveTab(urlTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Show error state if there's a problem loading data
  if (storeError) {
    console.error("[Settings] Erro ao carregar store:", storeError);
    return (
      <div className="space-y-4 md:space-y-6 p-2 sm:p-4 md:p-0 w-full max-w-full overflow-x-hidden">
        <div className="p-4 bg-destructive/10 text-destructive rounded-lg">
          <p className="font-medium">Erro ao carregar configurações</p>
          <p className="text-sm mt-1">{storeError.message}</p>
          <Button 
            variant="outline" 
            size="sm" 
            className="mt-3"
            onClick={() => refetchStore()}
          >
            Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  // Show overview when no tab is selected
  if (!activeTab) {
    return (
      <div className="space-y-4 md:space-y-6 p-2 sm:p-4 md:p-0 w-full max-w-full overflow-x-hidden">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-1 md:mb-2">Configurações da Loja</h1>
          <p className="text-xs sm:text-sm md:text-base text-muted-foreground">
            Configure sua vitrine de forma simples e rápida
          </p>
        </div>

        <SettingsOverview
          store={store}
          zones={zones || []}
          cityFees={cityFees || []}
          banners={banners || []}
          onNavigate={handleNavigateToSection}
          isLoading={isLoadingStore}
          isBasicPlan={isBasicPlan}
          onUpgrade={() => navigate("/admin/my-plan")}
        />

        <BannerDialog
          open={isBannerDialogOpen}
          onOpenChange={setIsBannerDialogOpen}
          storeId={store?.id}
          onSuccess={refetchBanners}
        />
        <DeliveryZoneDialog
          open={isZoneDialogOpen}
          onOpenChange={setIsZoneDialogOpen}
          storeId={store?.id}
          onSuccess={refetchZones}
        />
        <CityFeeDialog
          open={isCityFeeDialogOpen}
          onOpenChange={setIsCityFeeDialogOpen}
          storeId={store?.id}
          onSuccess={refetchCityFees}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6 p-2 sm:p-4 md:p-0 w-full max-w-full overflow-x-hidden">
      {/* Header with back button */}
      <div className="flex items-center gap-2 sm:gap-3">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={handleBackToOverview}
          className="shrink-0 h-8 w-8 sm:h-10 sm:w-10"
        >
          <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight truncate">
            <span className="text-gradient-primary">
              {activeTab === 'basic' && 'Dados Básicos'}
              {activeTab === 'contact' && 'Localização e Contato'}
              {activeTab === 'delivery' && 'Entrega'}
              {activeTab === 'appearance' && 'Aparência'}
              {activeTab === 'notifications' && 'Notificações'}
              {activeTab === 'payments' && 'Formas de Pagamento'}
              {activeTab === 'integrations' && 'Integrações'}
              {activeTab === 'logs' && 'Logs de Atividade'}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground truncate">
            {activeTab === 'basic' && 'Nome, CNPJ e URL'}
            {activeTab === 'contact' && 'Endereço e contato'}
            {activeTab === 'delivery' && 'Frete e retirada'}
            {activeTab === 'appearance' && 'Logo e cores'}
            {activeTab === 'notifications' && 'Configure alertas de pedidos'}
            {activeTab === 'payments' && 'PIX, cartão e boleto'}
            {activeTab === 'integrations' && 'Google Tag Manager, Facebook Pixel e Marketize'}
            {activeTab === 'logs' && 'Histórico de alterações'}
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setSearchParams({ tab: v }, { replace: true }); }} className="space-y-4 md:space-y-6 w-full">
        <div className="overflow-x-auto -mx-2 sm:-mx-4 px-2 sm:px-4 md:mx-0 md:px-0 scrollbar-hide">
          <TabsList className="w-max md:w-auto">
            <TabsTrigger value="basic" className="gap-1 sm:gap-1.5 text-[10px] sm:text-xs md:text-sm px-2 sm:px-3">
              <Store className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4" />
              Básico
            </TabsTrigger>
            <TabsTrigger value="contact" className="gap-1 sm:gap-1.5 text-[10px] sm:text-xs md:text-sm px-2 sm:px-3">
              <Phone className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4" />
              Contato
            </TabsTrigger>
            <TabsTrigger value="integrations" className="gap-1 sm:gap-1.5 text-[10px] sm:text-xs md:text-sm px-2 sm:px-3">
              <Plug className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4" />
              Integrações
            </TabsTrigger>
            {!isBasicPlan && (
              <>
                <TabsTrigger value="delivery" className="gap-1 sm:gap-1.5 text-[10px] sm:text-xs md:text-sm px-2 sm:px-3">
                  <Truck className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4" />
                  Entrega
                </TabsTrigger>
                <TabsTrigger value="appearance" className="gap-1 sm:gap-1.5 text-[10px] sm:text-xs md:text-sm px-2 sm:px-3">
                  <Palette className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4" />
                  Visual
                </TabsTrigger>
                <TabsTrigger value="notifications" className="gap-1 sm:gap-1.5 text-[10px] sm:text-xs md:text-sm px-2 sm:px-3">
                  <Bell className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4" />
                  Push
                </TabsTrigger>
                <TabsTrigger value="payments" className="gap-1 sm:gap-1.5 text-[10px] sm:text-xs md:text-sm px-2 sm:px-3">
                  <CreditCard className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4" />
                  Pagamentos
                </TabsTrigger>
                <TabsTrigger value="logs" className="gap-1 sm:gap-1.5 text-[10px] sm:text-xs md:text-sm px-2 sm:px-3">
                  <History className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4" />
                  Logs
                </TabsTrigger>
              </>
            )}
          </TabsList>
        </div>

        <TabsContent value="basic">
          {/* Slug Change Warning Dialog */}
          {showSlugWarning && (
            <Card className="mb-4 border-amber-500 bg-amber-50 dark:bg-amber-950/20">
              <CardContent className="pt-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 space-y-3">
                    <div>
                      <h4 className="font-semibold text-amber-800 dark:text-amber-200">
                        Confirmar alteração de URL?
                      </h4>
                      <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                        Você está alterando a URL da sua loja de <strong>/{store?.slug}</strong> para <strong>/{slugValue}</strong>.
                      </p>
                      <p className="text-sm text-amber-700 dark:text-amber-300 mt-2">
                        Links antigos que você já compartilhou continuarão funcionando e serão redirecionados automaticamente para a nova URL.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm"
                        onClick={cancelSlugChange}
                      >
                        Cancelar
                      </Button>
                      <Button 
                        type="button" 
                        size="sm"
                        onClick={confirmSlugChange}
                        className="bg-amber-600 hover:bg-amber-700"
                      >
                        Confirmar Alteração
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
          
          <form id="basic-settings-form" onSubmit={handleSaveBasic}>
            <Card className="shadow-sm hover:shadow-md transition-all duration-200">
              <CardContent className="pt-6 space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome da Loja *</Label>
                    <Input 
                      id="name" 
                      name="name" 
                      value={nameValue} 
                      onChange={(e) => setNameValue(e.target.value)} 
                      required 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cnpj">CNPJ</Label>
                    <Input 
                      id="cnpj" 
                      name="cnpj" 
                      value={cnpjValue} 
                      onChange={(e) => setCnpjValue(e.target.value)} 
                      placeholder="00.000.000/0000-00" 
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Descrição da Loja</Label>
                  <Textarea 
                    id="description" 
                    name="description" 
                    rows={4} 
                    value={descriptionValue} 
                    onChange={(e) => setDescriptionValue(e.target.value)} 
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="slug">URL da Loja *</Label>
                  <Input 
                    id="slug" 
                    name="slug" 
                    value={slugValue} 
                    onChange={(e) => handleSlugChange(e.target.value)}
                    className={slugError ? "border-destructive" : ""}
                    required 
                  />
                  {slugError ? (
                    <p className="text-xs text-destructive">{slugError}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Sua loja estará em: {window.location.origin}/store/{slugValue || "sua-loja"}
                    </p>
                  )}
                </div>

                <Button type="submit" disabled={isSaving}>
                  {isSaving ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </CardContent>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="contact">
          <form onSubmit={handleSaveContact}>
            <Card>
              <CardContent className="pt-6 space-y-4">
                {/* Loading State */}
                {isLoadingStore && (
                  <div className="space-y-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                )}
                
                {/* Sync Indicator */}
                {isSyncingMarketplace && (
                  <div className="flex items-center gap-2 p-3 bg-primary/10 border border-primary/20 rounded-lg animate-pulse">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-sm text-primary font-medium">
                      Sincronizando com o Marketplace...
                    </span>
                  </div>
                )}
                
                {/* Form Fields - only show when not loading */}
                {!isLoadingStore && (
                  <>
                
                <div className="space-y-2">
                  <Label htmlFor="whatsapp" className={contactErrors.whatsapp ? "text-destructive" : ""}>
                    WhatsApp *
                  </Label>
                  <Input 
                    id="whatsapp" 
                    name="whatsapp" 
                    value={whatsappValue} 
                    onChange={(e) => handleWhatsAppChange(e.target.value)} 
                    placeholder="(00) 00000-0000"
                    maxLength={16}
                    className={contactErrors.whatsapp ? "border-destructive focus-visible:ring-destructive" : ""}
                  />
                  {contactErrors.whatsapp ? (
                    <p className="text-xs text-destructive font-medium">{contactErrors.whatsapp}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Número para receber pedidos via WhatsApp
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="zip_code" className={cn("flex items-center gap-2", contactErrors.zipCode && "text-destructive")}>
                    CEP *
                    {isLoadingCep && <Loader2 className="h-3 w-3 animate-spin" />}
                    {isCepVerified && !contactErrors.zipCode && <CheckCircle2 className="h-3 w-3 text-green-500" />}
                  </Label>
                  <div className="flex gap-2">
                    <Input 
                      id="zip_code" 
                      value={zipCodeValue}
                      onChange={(e) => {
                        handleZipCodeChange(e.target.value);
                        if (contactErrors.zipCode) setContactErrors(prev => ({ ...prev, zipCode: undefined }));
                      }}
                      placeholder="00000-000"
                      maxLength={9}
                      className={cn("flex-1", contactErrors.zipCode && "border-destructive focus-visible:ring-destructive")}
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={handleCepLookup}
                      disabled={isLoadingCep}
                    >
                      {isLoadingCep ? <Loader2 className="h-4 w-4 animate-spin" /> : "Buscar"}
                    </Button>
                  </div>
                  {contactErrors.zipCode ? (
                    <p className="text-xs text-destructive font-medium">{contactErrors.zipCode}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Clique em "Buscar" para preencher automaticamente cidade e estado
                    </p>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label className={cn("flex items-center gap-1.5", contactErrors.city && "text-destructive")}>
                      <MapPin className="w-3.5 h-3.5" />
                      Cidade *
                      {isCepVerified && !contactErrors.city && <span className="text-xs text-green-600">✓ Verificada</span>}
                    </Label>
                    <Input
                      value={cityValue}
                      readOnly
                      className={cn(
                        "bg-muted/50", 
                        !cityValue && "text-muted-foreground",
                        contactErrors.city && "border-destructive"
                      )}
                      placeholder="Preenchido pelo CEP"
                    />
                    {contactErrors.city && (
                      <p className="text-xs text-destructive font-medium">{contactErrors.city}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className={cn("flex items-center gap-1.5", contactErrors.state && "text-destructive")}>
                      Estado *
                      {isCepVerified && !contactErrors.state && <span className="text-xs text-green-600">✓ Verificado</span>}
                    </Label>
                    <Input
                      value={stateValue ? BRAZILIAN_STATES.find(s => s.uf === stateValue)?.name || stateValue : ""}
                      readOnly
                      className={cn(
                        "bg-muted/50", 
                        !stateValue && "text-muted-foreground",
                        contactErrors.state && "border-destructive"
                      )}
                      placeholder="Preenchido pelo CEP"
                    />
                    {contactErrors.state && (
                      <p className="text-xs text-destructive font-medium">{contactErrors.state}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    Rua
                    {isCepVerified && streetValue && <span className="text-xs text-green-600">✓</span>}
                  </Label>
                  <Input
                    value={streetValue}
                    onChange={(e) => setStreetValue(e.target.value)}
                    className={cn(isCepVerified && streetValue && "bg-muted/50")}
                    placeholder="Preenchido pelo CEP ou digite manualmente"
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5">
                      Bairro
                      {isCepVerified && neighborhoodValue && <span className="text-xs text-green-600">✓</span>}
                    </Label>
                    <Input
                      value={neighborhoodValue}
                      onChange={(e) => setNeighborhoodValue(e.target.value)}
                      className={cn(isCepVerified && neighborhoodValue && "bg-muted/50")}
                      placeholder="Preenchido pelo CEP"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="street_number">Número</Label>
                    <Input
                      id="street_number"
                      value={streetNumberValue}
                      onChange={(e) => setStreetNumberValue(e.target.value)}
                      placeholder="Ex: 123"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="complement">Complemento</Label>
                  <Input
                    id="complement"
                    value={complementValue}
                    onChange={(e) => setComplementValue(e.target.value)}
                    placeholder="Ex: Sala 101, Bloco A (opcional)"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Segmento do Negócio</Label>
                  <SegmentSelector
                    value={segmentValue}
                    onChange={setSegmentValue}
                  />
                  <p className="text-xs text-muted-foreground">
                    Selecione a categoria e subcategoria da sua loja
                  </p>
                </div>

                <div className="flex flex-col md:flex-row gap-3 pt-2">
                  <Button type="submit" disabled={isSaving} className="w-full md:w-auto">
                    {isSaving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Salvando...
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 mr-2" />
                        Salvar Alterações
                      </>
                    )}
                  </Button>
                  
                  {isCepVerified && cityValue && stateValue && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      <span>Dados sincronizados automaticamente com o Marketplace</span>
                    </div>
                  )}
                </div>
                </>
                )}
              </CardContent>
            </Card>
          </form>

          {/* Business Hours Editor */}
          <div className="mt-6">
            <BusinessHoursEditor
              initialHours={store?.business_hours as Record<string, string> | null}
              onSave={handleSaveBusinessHours}
              isSaving={isSaving}
            />
          </div>
        </TabsContent>

        <TabsContent value="delivery" className="space-y-6">
          <Card>
            <CardContent className="pt-6 space-y-6">
              {/* Loading State */}
              {isLoadingStore && (
                <div className="space-y-4">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              )}
              
              {!isLoadingStore && (
                <>
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <Label htmlFor="pickup">Permitir retirada na loja/local</Label>
                    <p className="text-xs text-muted-foreground">Clientes poderão escolher retirar o pedido pessoalmente</p>
                  </div>
                  <Switch id="pickup" checked={store?.pickup_enabled || false} onCheckedChange={handleTogglePickup} />
                </div>
              </div>

              <div className="space-y-4 border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Habilitar Pedido Mínimo</Label>
                    <p className="text-xs text-muted-foreground">
                      Definir valor mínimo de compra para pedidos
                    </p>
                  </div>
                  <Switch
                    checked={minimumOrderEnabled}
                    onCheckedChange={handleToggleMinimumOrder}
                  />
                </div>

                {minimumOrderEnabled && (
                  <form onSubmit={handleSaveMinimumValue} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="minimum_order_value">Valor Mínimo (R$) *</Label>
                      <Input
                        id="minimum_order_value"
                        name="minimum_order_value"
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="Ex: 50.00"
                        defaultValue={store?.minimum_order_value || ""}
                        required
                      />
                      <p className="text-xs text-muted-foreground">
                        Valor mínimo que os clientes devem atingir para finalizar a compra
                      </p>
                    </div>

                    <Button type="submit" disabled={isSaving}>
                      {isSaving ? "Salvando..." : "Salvar Valor Mínimo"}
                    </Button>
                  </form>
                )}
              </div>

              <div className="space-y-4 border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Frete Grátis</Label>
                    <p className="text-xs text-muted-foreground">
                      Oferecer frete grátis para compras acima de um valor mínimo
                    </p>
                  </div>
                  <Switch
                    checked={freeShippingEnabled}
                    onCheckedChange={handleToggleFreeShipping}
                  />
                </div>

                {freeShippingEnabled && (
                  <form onSubmit={handleSaveFreeShippingValue} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="free_shipping_threshold">Valor Mínimo para Frete Grátis (R$) *</Label>
                      <Input
                        id="free_shipping_threshold"
                        name="free_shipping_threshold"
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="Ex: 150.00"
                        defaultValue={store?.free_shipping_threshold || ""}
                        required
                      />
                      <p className="text-xs text-muted-foreground">
                        Clientes com compras acima deste valor terão frete gratuito
                      </p>
                    </div>

                    <Button type="submit" disabled={isSaving}>
                      {isSaving ? "Salvando..." : "Salvar Valor de Frete Grátis"}
                    </Button>
                  </form>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Truck className="w-5 h-5" />
                    Frete por Raio de Distância
                  </h3>
                  <Button variant="outline" size="sm" onClick={() => setIsZoneDialogOpen(true)}>
                    + Adicionar Faixa
                  </Button>
                </div>
                {zones && zones.length > 0 ? (
                  <div className="space-y-2">
                    {zones.map((zone) => (
                      <div key={zone.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <span className="font-medium">{zone.km_start}km - {zone.km_end}km</span>
                          <span className="text-muted-foreground ml-2">R$ {Number(zone.price).toFixed(2)}</span>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteZone(zone.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Nenhuma zona configurada</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">Frete Fixo por Cidade</h3>
                  <Button variant="outline" size="sm" onClick={() => setIsCityFeeDialogOpen(true)}>
                    + Adicionar Cidade
                  </Button>
                </div>
                {cityFees && cityFees.length > 0 ? (
                  <div className="space-y-2">
                    {cityFees.map((fee) => (
                      <div key={fee.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <span className="font-medium">{fee.city_name}</span>
                          <span className="text-muted-foreground ml-2">R$ {Number(fee.price).toFixed(2)}</span>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteCityFee(fee.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Nenhuma cidade configurada</p>
                )}
              </div>
              </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance">
          <form onSubmit={handleSaveAppearance}>
            <Card>
              <CardContent className="pt-6 space-y-6">
                  <div>
                  <h3 className="font-semibold mb-4">Logo da Loja</h3>
                  <div className="space-y-2">
                    <Label htmlFor="logo_upload">Fazer Upload do Logo</Label>
                    <Input 
                      id="logo_upload" 
                      type="file" 
                      accept="image/jpeg,image/jpg,image/png,image/webp" 
                      onChange={handleLogoUpload}
                      disabled={isSaving}
                    />
                    <p className="text-xs text-muted-foreground">
                      Dimensões recomendadas: 200x200px ou 400x400px (formato quadrado)<br />
                      Tamanho máximo: 5MB | Formatos: JPG, PNG, WEBP
                    </p>
                    {store?.logo_url && (
                      <div className="mt-2">
                        <img src={store.logo_url} alt="Logo" className="h-16 w-auto object-contain" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="primary_color">Cor Primária</Label>
                    <Input id="primary_color" name="primary_color" type="color" defaultValue={store?.primary_color || "#3b82f6"} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="secondary_color">Cor Secundária</Label>
                    <Input id="secondary_color" name="secondary_color" type="color" defaultValue={store?.secondary_color || "#10b981"} />
                  </div>
                </div>

                {/* Banners Promocionais - PRO ONLY */}
                {isBasicPlan ? (
                  <div className="flex items-center justify-between p-3 border border-dashed rounded-lg bg-muted/30">
                    <div className="flex items-center gap-3 opacity-60">
                      <Palette className="w-5 h-5" />
                      <div>
                        <p className="text-sm font-medium">Banners Promocionais</p>
                        <p className="text-xs text-muted-foreground">Configure banners para sua vitrine</p>
                      </div>
                    </div>
                    <Button 
                      type="button"
                      variant="outline" 
                      size="sm"
                      className="gap-1.5 shrink-0"
                      onClick={() => navigate("/admin/my-plan")}
                    >
                      <Lock className="w-3 h-3" />
                      PRO
                    </Button>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold flex items-center gap-2">
                        <Palette className="w-5 h-5" />
                        Banners Promocionais
                      </h3>
                      <Button type="button" variant="outline" size="sm" onClick={() => setIsBannerDialogOpen(true)}>
                        + Adicionar Banner
                      </Button>
                    </div>
                    {banners && banners.length > 0 ? (
                      <div className="space-y-3">
                        <p className="text-xs text-muted-foreground">
                          Dimensões recomendadas: 1200x400px (proporção 3:1) - O primeiro banner será o principal
                        </p>
                        {banners.map((banner, index) => (
                          <div key={banner.id} className="relative group border rounded-lg overflow-hidden">
                            <div className="flex items-center gap-3">
                              <img src={banner.image_url} alt="Banner" className="w-32 h-24 object-cover" />
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-medium">
                                    {index === 0 ? "Banner Principal" : `Banner ${index + 1}`}
                                  </p>
                                  {banner.mobile_image_url && (
                                    <Badge variant="secondary" className="text-xs gap-1">
                                      <Smartphone className="h-3 w-3" />
                                      Mobile
                                    </Badge>
                                  )}
                                </div>
                                {banner.link_url && (
                                  <p className="text-xs text-muted-foreground truncate">{banner.link_url}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-1 pr-3">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedBanner(banner);
                                    setIsEditBannerDialogOpen(true);
                                  }}
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  disabled={index === 0}
                                  onClick={() => handleReorderBanner(banner.id, 'up')}
                                >
                                  <ArrowUp className="w-4 h-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  disabled={index === banners.length - 1}
                                  onClick={() => handleReorderBanner(banner.id, 'down')}
                                >
                                  <ArrowDown className="w-4 h-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteBanner(banner.id)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">Nenhum banner adicionado</p>
                    )}
                  </div>
                )}

                {/* Recursos PRO - Layout compacto */}
                {isBasicPlan ? (
                  <div className="space-y-2 border border-dashed rounded-lg p-3 bg-muted/30">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 opacity-60">
                        <span className="text-sm">Filtro por Gênero</span>
                      </div>
                      <Badge variant="outline" className="gap-1 text-xs">
                        <Lock className="w-3 h-3" />
                        PRO
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 opacity-60">
                        <span className="text-sm">Visto Recentemente</span>
                      </div>
                      <Badge variant="outline" className="gap-1 text-xs">
                        <Lock className="w-3 h-3" />
                        PRO
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 opacity-60">
                        <span className="text-sm">Rodapé na Vitrine</span>
                      </div>
                      <Badge variant="outline" className="gap-1 text-xs">
                        <Lock className="w-3 h-3" />
                        PRO
                      </Badge>
                    </div>
                    <Button 
                      type="button"
                      variant="outline" 
                      size="sm"
                      className="w-full mt-2 gap-1.5"
                      onClick={() => navigate("/admin/my-plan")}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Desbloquear recursos PRO
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Filtro por Gênero */}
                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="gender_filter">Habilitar filtro por Gênero</Label>
                        <p className="text-xs text-muted-foreground">
                          Exibe o filtro de gênero no catálogo
                        </p>
                      </div>
                      <Switch
                        id="gender_filter"
                        checked={store?.enable_gender_filter || false}
                        onCheckedChange={handleToggleGenderFilter}
                      />
                    </div>

                    {/* Visto Recentemente */}
                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="recently_viewed">Exibir "Visto Recentemente"</Label>
                        <p className="text-xs text-muted-foreground">
                          Mostra produtos que o cliente visualizou recentemente na loja
                        </p>
                      </div>
                      <Switch
                        id="recently_viewed"
                        checked={store?.show_recently_viewed !== false}
                        onCheckedChange={handleToggleRecentlyViewed}
                      />
                    </div>

                    {/* Rodapé */}
                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="show_footer">Exibir Rodapé na Vitrine</Label>
                        <p className="text-xs text-muted-foreground">
                          Mostra rodapé com informações da loja, contato e redes sociais
                        </p>
                      </div>
                      <Switch
                        id="show_footer"
                        checked={store?.show_footer !== false}
                        onCheckedChange={handleToggleFooter}
                      />
                    </div>
                  </>
                )}

                <Button type="submit" disabled={isSaving}>
                  {isSaving ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </CardContent>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="notifications">
          <div className="space-y-6">
            <PushNotificationManager storeId={store?.id} />
          </div>
        </TabsContent>

        <TabsContent value="payments">
          {store?.id && (
            <Card>
              <CardContent className="pt-6">
                <PaymentMethodsEditor
                  storeId={store.id}
                  initialConfig={store.payment_methods}
                  onSave={() => refetchStore()}
                />
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="integrations">
          <div className="space-y-6">
            <form onSubmit={handleSaveMarketing}>
              <Card>
                <CardContent className="pt-6 space-y-4">
                  <div>
                    <h2 className="text-base font-semibold">Pixels e rastreamento</h2>
                    <p className="text-sm text-muted-foreground">
                      Configure as integrações de anúncios e mensuração da sua vitrine.
                    </p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="gtm_id">Google Tag Manager ID</Label>
                      <Input id="gtm_id" name="gtm_id" defaultValue={store?.google_tag_manager_id || ""} placeholder="GTM-XXXXXXX" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="fb_pixel">Facebook Pixel ID</Label>
                      <Input id="fb_pixel" name="fb_pixel" defaultValue={store?.facebook_pixel_id || ""} placeholder="123456789012345" />
                    </div>
                  </div>

                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? "Salvando..." : "Salvar Integrações"}
                  </Button>
                </CardContent>
              </Card>
            </form>

            <IntegrationsTab />
          </div>
        </TabsContent>

        <TabsContent value="logs">
          {store?.id && <ActivityLogsTab storeId={store.id} />}
        </TabsContent>
      </Tabs>

      <BannerDialog
        open={isBannerDialogOpen}
        onOpenChange={setIsBannerDialogOpen}
        storeId={store?.id}
        onSuccess={refetchBanners}
      />
      <EditBannerDialog
        open={isEditBannerDialogOpen}
        onOpenChange={setIsEditBannerDialogOpen}
        banner={selectedBanner}
        onSuccess={() => {
          refetchBanners();
          setIsEditBannerDialogOpen(false);
          setSelectedBanner(null);
        }}
      />
      <DeliveryZoneDialog
        open={isZoneDialogOpen}
        onOpenChange={setIsZoneDialogOpen}
        storeId={store?.id}
        onSuccess={refetchZones}
      />
      <CityFeeDialog
        open={isCityFeeDialogOpen}
        onOpenChange={setIsCityFeeDialogOpen}
        storeId={store?.id}
        onSuccess={refetchCityFees}
      />
    </div>
  );
};

export default Settings;
