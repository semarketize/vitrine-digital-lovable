import { useState, useEffect } from "react";
import { Store, Phone, Truck, Palette, BarChart3, Sparkles, Trash2, ArrowUp, ArrowDown, MapPin, Check, ChevronsUpDown } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BannerDialog } from "@/components/admin/BannerDialog";
import { DeliveryZoneDialog } from "@/components/admin/DeliveryZoneDialog";
import { CityFeeDialog } from "@/components/admin/CityFeeDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn, normalizeCity } from "@/lib/utils";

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

const Settings = () => {
  const isMobile = useIsMobile();
  const [isSaving, setIsSaving] = useState(false);
  const [isBannerDialogOpen, setIsBannerDialogOpen] = useState(false);
  const [isZoneDialogOpen, setIsZoneDialogOpen] = useState(false);
  const [isCityFeeDialogOpen, setIsCityFeeDialogOpen] = useState(false);
  const [minimumOrderEnabled, setMinimumOrderEnabled] = useState(false);
  const [stateValue, setStateValue] = useState("");
  const [stateOpen, setStateOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [cityValue, setCityValue] = useState("");

  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      return user;
    },
  });

  const { data: store, refetch: refetchStore } = useQuery({
    queryKey: ["store", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", user!.id)
        .single();
      if (error) throw error;
      
      // Initialize minimumOrderEnabled state
      if (data) {
        setMinimumOrderEnabled(data.minimum_order_enabled || false);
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

  const { data: marketplaceCities } = useQuery({
    queryKey: ["marketplaceCities"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_cities")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data || [];
    },
  });

  // Initialize city and state values when store data loads
  useEffect(() => {
    if (store?.city) {
      setCityValue(store.city);
    }
    if (store?.state) {
      setStateValue(store.state);
    }
  }, [store?.city, store?.state]);

  const handleSaveBasic = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!store) return;

    setIsSaving(true);
    const formData = new FormData(e.currentTarget);

    const { error } = await supabase
      .from("stores")
      .update({
        name: formData.get("name") as string,
        cnpj: formData.get("cnpj") as string || null,
        description: formData.get("description") as string || null,
        slug: formData.get("slug") as string,
      })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao salvar: " + error.message);
    } else {
      toast.success("Configurações salvas!");
      refetchStore();
    }

    setIsSaving(false);
  };

  const handleSaveContact = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!store) return;

    setIsSaving(true);
    const formData = new FormData(e.currentTarget);
    
    const zipCode = formData.get("zip_code") as string;

    // Validação de campos obrigatórios
    if (!stateValue) {
      toast.error("Estado é obrigatório");
      setIsSaving(false);
      return;
    }

    if (!cityValue || cityValue.trim() === "") {
      toast.error("Cidade é obrigatória");
      setIsSaving(false);
      return;
    }

    if (!zipCode || zipCode.trim() === "") {
      toast.error("CEP é obrigatório");
      setIsSaving(false);
      return;
    }

    // Normaliza a cidade antes de salvar (Title Case)
    const normalizedCity = normalizeCity(cityValue);

    const { error } = await supabase
      .from("stores")
      .update({
        whatsapp: formData.get("whatsapp") as string,
        address: formData.get("address") as string || null,
        state: stateValue,
        city: normalizedCity,
        zip_code: zipCode,
        business_segment: formData.get("business_segment") as string || null,
      })
      .eq("id", store.id);

    if (error) {
      toast.error("Erro ao salvar: " + error.message);
    } else {
      toast.success("Contato salvo!");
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

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!store || !e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    
    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error("Imagem muito grande. Tamanho máximo: 5MB");
      e.target.value = "";
      return;
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Formato inválido. Use JPG, PNG ou WEBP");
      e.target.value = "";
      return;
    }

    const fileExt = file.name.split('.').pop();
    const fileName = `${store.id}-${Date.now()}.${fileExt}`;

    setIsSaving(true);
    toast.loading("Fazendo upload do logo...");

    const { error: uploadError } = await supabase.storage
      .from('store-logos')
      .upload(fileName, file, { upsert: true });

    if (uploadError) {
      toast.dismiss();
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

    toast.dismiss();
    
    if (error) {
      toast.error("Erro ao atualizar logo: " + error.message);
    } else {
      toast.success("Logo atualizado com sucesso!");
      refetchStore();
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
      toast.success("Marketing salvo!");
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

  return (
    <div className="space-y-4 md:space-y-6 p-4 md:p-0">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold mb-1 md:mb-2">Configurações da Loja</h1>
        <p className="text-sm md:text-base text-muted-foreground">Gerencie as configurações da sua loja</p>
      </div>

      <Tabs defaultValue="basic" className="space-y-4 md:space-y-6">
        <div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
          <TabsList className="w-max md:w-auto">
            <TabsTrigger value="basic" className="gap-1.5 text-xs md:text-sm">
              <Store className="w-3.5 h-3.5 md:w-4 md:h-4" />
              {!isMobile && "Dados Básicos"}
              {isMobile && "Básico"}
            </TabsTrigger>
            <TabsTrigger value="contact" className="gap-1.5 text-xs md:text-sm">
              <Phone className="w-3.5 h-3.5 md:w-4 md:h-4" />
              Contato
            </TabsTrigger>
            <TabsTrigger value="delivery" className="gap-1.5 text-xs md:text-sm">
              <Truck className="w-3.5 h-3.5 md:w-4 md:h-4" />
              Entrega
            </TabsTrigger>
            <TabsTrigger value="appearance" className="gap-1.5 text-xs md:text-sm">
              <Palette className="w-3.5 h-3.5 md:w-4 md:h-4" />
              {!isMobile && "Aparência"}
              {isMobile && "Visual"}
            </TabsTrigger>
            <TabsTrigger value="marketing" className="gap-1.5 text-xs md:text-sm">
              <BarChart3 className="w-3.5 h-3.5 md:w-4 md:h-4" />
              {!isMobile && "Marketing"}
              {isMobile && "Anúncios"}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="basic">
          <form onSubmit={handleSaveBasic}>
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome da Loja *</Label>
                    <Input id="name" name="name" defaultValue={store?.name} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cnpj">CNPJ</Label>
                    <Input id="cnpj" name="cnpj" defaultValue={store?.cnpj || ""} placeholder="00.000.000/0000-00" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Descrição da Loja</Label>
                  <Textarea id="description" name="description" rows={4} defaultValue={store?.description || ""} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="slug">URL da Loja *</Label>
                  <Input id="slug" name="slug" defaultValue={store?.slug} required />
                  <p className="text-xs text-muted-foreground">
                    Sua loja estará em: {window.location.origin}/store/{store?.slug}
                  </p>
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
                <div className="space-y-2">
                  <Label htmlFor="whatsapp">WhatsApp *</Label>
                  <Input id="whatsapp" name="whatsapp" defaultValue={store?.whatsapp} required placeholder="(00) 00000-0000" />
                  <p className="text-xs text-muted-foreground">
                    Número para receber pedidos via WhatsApp
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Estado *</Label>
                  <Popover open={stateOpen} onOpenChange={setStateOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={stateOpen}
                        className="w-full justify-between"
                      >
                        {stateValue 
                          ? BRAZILIAN_STATES.find((state) => state.uf === stateValue)?.name 
                          : "Selecione o estado..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Buscar estado..." />
                        <CommandList>
                          <CommandEmpty>Nenhum estado encontrado.</CommandEmpty>
                          <CommandGroup>
                            {BRAZILIAN_STATES.map((state) => (
                              <CommandItem
                                key={state.uf}
                                value={`${state.uf} ${state.name}`}
                                onSelect={() => {
                                  setStateValue(state.uf);
                                  setStateOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    stateValue === state.uf ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {state.uf} - {state.name}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      Cidade *
                    </Label>
                    <Popover open={cityOpen} onOpenChange={setCityOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={cityOpen}
                          className="w-full justify-between"
                        >
                          {cityValue || "Digite a cidade..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0" align="start">
                        <Command>
                          <CommandInput 
                            placeholder="Buscar ou adicionar cidade..." 
                            value={cityValue}
                            onValueChange={setCityValue}
                          />
                          <CommandList>
                            <CommandEmpty>
                              <div className="p-2 text-sm">
                                Pressione Enter para adicionar "{cityValue}"
                              </div>
                            </CommandEmpty>
                            <CommandGroup>
                              {marketplaceCities?.map((city) => (
                                <CommandItem
                                  key={city.id}
                                  value={city.name}
                                  onSelect={(currentValue) => {
                                    setCityValue(currentValue);
                                    setCityOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      cityValue === city.name ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {city.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <p className="text-xs text-muted-foreground">
                      Cidade será normalizada automaticamente ao salvar
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="zip_code">CEP *</Label>
                    <Input 
                      id="zip_code" 
                      name="zip_code" 
                      defaultValue={store?.zip_code || ""} 
                      placeholder="00000-000"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Endereço Completo</Label>
                  <Textarea id="address" name="address" rows={3} defaultValue={store?.address || ""} placeholder="Rua, número, bairro" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="business_segment">Segmento do Negócio</Label>
                  <Input 
                    id="business_segment" 
                    name="business_segment" 
                    defaultValue={store?.business_segment || ""} 
                    placeholder="Ex: Moda, Eletrônicos, Alimentos" 
                  />
                  <p className="text-xs text-muted-foreground">
                    Descreva o tipo de produto que você vende
                  </p>
                </div>

                <Button type="submit" disabled={isSaving} className="w-full md:w-auto">
                  {isSaving ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </CardContent>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="delivery" className="space-y-6">
          <Card>
            <CardContent className="pt-6 space-y-6">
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
                              <p className="text-sm font-medium">
                                {index === 0 ? "Banner Principal" : `Banner ${index + 1}`}
                              </p>
                              {banner.link_url && (
                                <p className="text-xs text-muted-foreground truncate">{banner.link_url}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 pr-3">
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

                <Button type="submit" disabled={isSaving}>
                  {isSaving ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </CardContent>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="marketing">
          <form onSubmit={handleSaveMarketing}>
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="gtm_id">Google Tag Manager ID</Label>
                  <Input id="gtm_id" name="gtm_id" defaultValue={store?.google_tag_manager_id || ""} placeholder="GTM-XXXXXXX" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fb_pixel">Facebook Pixel ID</Label>
                  <Input id="fb_pixel" name="fb_pixel" defaultValue={store?.facebook_pixel_id || ""} placeholder="123456789012345" />
                </div>

                <Button type="submit" disabled={isSaving}>
                  {isSaving ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </CardContent>
            </Card>
          </form>
        </TabsContent>
      </Tabs>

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
};

export default Settings;
