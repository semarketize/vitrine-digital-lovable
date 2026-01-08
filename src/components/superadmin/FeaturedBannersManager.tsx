import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Trash2, Edit, Calendar, Eye, X, RefreshCw, AlertTriangle, CheckCircle2, Loader2, Image as ImageIcon, MapPin, Map, Globe } from "lucide-react";
import { validateImage, IMAGE_REQUIREMENTS, type ImageValidationResult } from "@/lib/imageValidation";
import { compressImage } from "@/lib/imageCompression";
import { resizeToAspectRatio } from "@/lib/imageResize";

const BRAZILIAN_STATES = [
  { value: "AC", label: "Acre" },
  { value: "AL", label: "Alagoas" },
  { value: "AP", label: "Amapá" },
  { value: "AM", label: "Amazonas" },
  { value: "BA", label: "Bahia" },
  { value: "CE", label: "Ceará" },
  { value: "DF", label: "Distrito Federal" },
  { value: "ES", label: "Espírito Santo" },
  { value: "GO", label: "Goiás" },
  { value: "MA", label: "Maranhão" },
  { value: "MT", label: "Mato Grosso" },
  { value: "MS", label: "Mato Grosso do Sul" },
  { value: "MG", label: "Minas Gerais" },
  { value: "PA", label: "Pará" },
  { value: "PB", label: "Paraíba" },
  { value: "PR", label: "Paraná" },
  { value: "PE", label: "Pernambuco" },
  { value: "PI", label: "Piauí" },
  { value: "RJ", label: "Rio de Janeiro" },
  { value: "RN", label: "Rio Grande do Norte" },
  { value: "RS", label: "Rio Grande do Sul" },
  { value: "RO", label: "Rondônia" },
  { value: "RR", label: "Roraima" },
  { value: "SC", label: "Santa Catarina" },
  { value: "SP", label: "São Paulo" },
  { value: "SE", label: "Sergipe" },
  { value: "TO", label: "Tocantins" },
];

interface FeaturedBanner {
  id: string;
  title: string;
  image_url: string;
  mobile_image_url: string | null;
  link_url: string | null;
  start_date: string | null;
  end_date: string | null;
  has_date_range: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  target_type: string | null;
  target_states: string[] | null;
  target_cities: string[] | null;
}

interface MarketplaceCity {
  id: string;
  name: string;
  slug: string;
  state: string | null;
}

export default function FeaturedBannersManager() {
  const queryClient = useQueryClient();
  const [selectedBanner, setSelectedBanner] = useState<Partial<FeaturedBanner> | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerFilePreview, setBannerFilePreview] = useState<string | null>(null);
  const [bannerValidation, setBannerValidation] = useState<ImageValidationResult | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  
  // Mobile image state
  const [mobileBannerFile, setMobileBannerFile] = useState<File | null>(null);
  const [mobileBannerFilePreview, setMobileBannerFilePreview] = useState<string | null>(null);
  const [isCompressingMobile, setIsCompressingMobile] = useState(false);
  
  const [hasDateRange, setHasDateRange] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    link_url: "",
    display_order: 0,
    is_active: true,
    start_date: "",
    end_date: "",
  });

  // Geo-targeting states
  const [targetType, setTargetType] = useState<string>("all");
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);

  // Fetch banners
  const { data: banners, isLoading } = useQuery({
    queryKey: ["superadmin-featured-banners"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_featured_banners")
        .select("*")
        .order("display_order", { ascending: true });
      if (error) throw error;
      return data as FeaturedBanner[];
    },
  });

  // Fetch cities for geo-targeting
  const { data: cities = [] } = useQuery({
    queryKey: ["marketplace-cities-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_cities")
        .select("id, name, slug, state")
        .eq("is_active", true)
        .gt("stores_count", 0)
        .order("name", { ascending: true });
      if (error) throw error;
      return data as MarketplaceCity[];
    },
  });

  // Reset form when banner changes
  useEffect(() => {
    if (selectedBanner) {
      setFormData({
        title: selectedBanner.title || "",
        link_url: selectedBanner.link_url || "",
        display_order: selectedBanner.display_order || 0,
        is_active: selectedBanner.is_active ?? true,
        start_date: selectedBanner.start_date ? new Date(selectedBanner.start_date).toISOString().slice(0, 16) : "",
        end_date: selectedBanner.end_date ? new Date(selectedBanner.end_date).toISOString().slice(0, 16) : "",
      });
      setHasDateRange(selectedBanner.has_date_range || false);
      setBannerFilePreview(selectedBanner.image_url || null);
      setMobileBannerFilePreview(selectedBanner.mobile_image_url || null);
      // Load geo-targeting data
      setTargetType(selectedBanner.target_type || "all");
      setSelectedStates(selectedBanner.target_states || []);
      setSelectedCities(selectedBanner.target_cities || []);
    } else {
      setFormData({
        title: "",
        link_url: "",
        display_order: (banners?.length || 0) + 1,
        is_active: true,
        start_date: "",
        end_date: "",
      });
      setHasDateRange(false);
      setBannerFile(null);
      setBannerFilePreview(null);
      setBannerValidation(null);
      setMobileBannerFile(null);
      setMobileBannerFilePreview(null);
      // Reset geo-targeting
      setTargetType("all");
      setSelectedStates([]);
      setSelectedCities([]);
    }
  }, [selectedBanner, banners?.length]);

  // Handle file preview
  useEffect(() => {
    if (bannerFile) {
      const url = URL.createObjectURL(bannerFile);
      setBannerFilePreview(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [bannerFile]);

  // Handle mobile file preview
  useEffect(() => {
    if (mobileBannerFile) {
      const url = URL.createObjectURL(mobileBannerFile);
      setMobileBannerFilePreview(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [mobileBannerFile]);

  // Handle file selection with compression and auto-resize (featured banner - 2:1 aspect ratio)
  const handleFileChange = async (file: File | null) => {
    if (!file) {
      setBannerFile(null);
      setBannerValidation(null);
      return;
    }

    setIsCompressing(true);
    const toastId = toast.loading("Otimizando imagem desktop...");

    try {
      // Compress first
      const compressionResult = await compressImage(file, "banner");
      
      // Then resize to featured banner 2:1 aspect ratio
      const resizedFile = await resizeToAspectRatio(compressionResult.file, "featuredDesktop");
      setBannerFile(resizedFile);

      const result = await validateImage(resizedFile, IMAGE_REQUIREMENTS.featuredBannerDesktop);
      setBannerValidation(result);

      toast.dismiss(toastId);
      toast.success("✓ Imagem desktop otimizada e ajustada para 600x300");

      if (result.severity === "error") {
        toast.error(result.message);
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Erro ao processar imagem");
      console.error(error);
    } finally {
      setIsCompressing(false);
    }
  };

  // Handle mobile file selection with auto-resize (featured banner - 2:1 aspect ratio)
  const handleMobileFileChange = async (file: File | null) => {
    if (!file) {
      setMobileBannerFile(null);
      return;
    }

    setIsCompressingMobile(true);
    const toastId = toast.loading("Otimizando imagem mobile...");

    try {
      // Compress first
      const compressionResult = await compressImage(file, "banner");
      
      // Then resize to featured banner 2:1 aspect ratio for mobile
      const resizedFile = await resizeToAspectRatio(compressionResult.file, "featuredMobile");
      setMobileBannerFile(resizedFile);

      toast.dismiss(toastId);
      toast.success("✓ Imagem mobile otimizada e ajustada para 400x200");
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Erro ao processar imagem mobile");
      console.error(error);
    } finally {
      setIsCompressingMobile(false);
    }
  };

  // Upload image
  const uploadImage = async (file: File) => {
    const fileExt = file.name.split(".").pop();
    const fileName = `featured-${Date.now()}-${Math.random()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("marketing-assets")
      .upload(fileName, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from("marketing-assets")
      .getPublicUrl(fileName);

    return publicUrl;
  };

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      let imageUrl = selectedBanner?.image_url;
      let mobileImageUrl = selectedBanner?.mobile_image_url || null;

      if (bannerFile) {
        imageUrl = await uploadImage(bannerFile);
      }

      if (mobileBannerFile) {
        mobileImageUrl = await uploadImage(mobileBannerFile);
      }

      if (!imageUrl) {
        throw new Error("Imagem desktop é obrigatória");
      }

      const bannerData = {
        title: formData.title,
        image_url: imageUrl,
        mobile_image_url: mobileImageUrl,
        link_url: formData.link_url || null,
        display_order: formData.display_order,
        is_active: formData.is_active,
        has_date_range: hasDateRange,
        start_date: hasDateRange && formData.start_date ? new Date(formData.start_date).toISOString() : null,
        end_date: hasDateRange && formData.end_date ? new Date(formData.end_date).toISOString() : null,
        target_type: targetType,
        target_states: targetType === "state" ? selectedStates : [],
        target_cities: targetType === "city" ? selectedCities : [],
      };

      if (selectedBanner?.id) {
        const { error } = await supabase
          .from("marketplace_featured_banners")
          .update(bannerData)
          .eq("id", selectedBanner.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("marketplace_featured_banners")
          .insert(bannerData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["superadmin-featured-banners"] });
      toast.success("Banner salvo com sucesso!");
      setSelectedBanner(null);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Erro ao salvar banner");
      console.error(error);
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("marketplace_featured_banners")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["superadmin-featured-banners"] });
      toast.success("Banner excluído!");
    },
    onError: () => {
      toast.error("Erro ao excluir banner");
    },
  });

  const getStatusBadge = (banner: FeaturedBanner) => {
    if (!banner.is_active) {
      return <Badge variant="secondary">Inativo</Badge>;
    }
    if (banner.has_date_range) {
      const now = new Date();
      const start = banner.start_date ? new Date(banner.start_date) : null;
      const end = banner.end_date ? new Date(banner.end_date) : null;
      
      if (start && now < start) {
        return <Badge variant="outline" className="text-yellow-600">Agendado</Badge>;
      }
      if (end && now > end) {
        return <Badge variant="secondary">Expirado</Badge>;
      }
    }
    return <Badge variant="default" className="bg-green-600">Ativo</Badge>;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={!!selectedBanner} onOpenChange={(open) => !open && setSelectedBanner(null)}>
          <DialogTrigger asChild>
            <Button onClick={() => setSelectedBanner({})}>
              <Plus className="mr-2 h-4 w-4" />
              Novo Banner
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedBanner?.id ? "Editar" : "Novo"} Banner em Destaque</DialogTitle>
              <DialogDescription className="sr-only">
                Gerenciar banner em destaque do marketplace
              </DialogDescription>
            </DialogHeader>
            
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <Label htmlFor="title">Título *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  required
                  placeholder="Ex: Black Friday, Promoção de Natal..."
                />
              </div>

              <div>
                <Label htmlFor="link_url">Link do Banner (opcional)</Label>
                <Input
                  id="link_url"
                  type="url"
                  value={formData.link_url}
                  onChange={(e) => setFormData(prev => ({ ...prev, link_url: e.target.value }))}
                  placeholder="https://..."
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {/* Desktop Image */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <ImageIcon className="h-4 w-4" />
                    Imagem Desktop *
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Recomendado: 600x300px (2:1) | Máx: 1MB
                  </p>
                  
                  {bannerFilePreview ? (
                    <div className="space-y-2">
                      <div className="relative inline-block">
                        <img
                          src={bannerFilePreview}
                          alt="Preview Desktop"
                          className="h-24 rounded-lg border object-cover"
                        />
                      </div>
                      {bannerValidation && (
                        <Alert variant={bannerValidation.severity === "error" ? "destructive" : "default"} className="py-2">
                          {bannerValidation.severity === "error" ? (
                            <AlertTriangle className="h-4 w-4" />
                          ) : bannerValidation.severity === "warning" ? (
                            <AlertTriangle className="h-4 w-4 text-yellow-500" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          )}
                          <AlertDescription className="text-xs">
                            {bannerValidation.message}
                          </AlertDescription>
                        </Alert>
                      )}
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isCompressing}
                          onClick={() => document.getElementById("banner-image-input")?.click()}
                        >
                          {isCompressing ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <RefreshCw className="h-3 w-3 mr-1" />}
                          Trocar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            setBannerFile(null);
                            setBannerFilePreview(null);
                            setBannerValidation(null);
                          }}
                        >
                          <X className="h-3 w-3 mr-1" />
                          Remover
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors"
                      onClick={() => document.getElementById("banner-image-input")?.click()}
                    >
                      {isCompressing ? (
                        <Loader2 className="h-6 w-6 mx-auto text-muted-foreground animate-spin" />
                      ) : (
                        <ImageIcon className="h-6 w-6 mx-auto text-muted-foreground" />
                      )}
                      <p className="text-xs text-muted-foreground mt-2">
                        Clique para selecionar
                      </p>
                    </div>
                  )}
                  <input
                    id="banner-image-input"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                  />
                </div>

                {/* Mobile Image */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <ImageIcon className="h-4 w-4" />
                    Imagem Mobile (opcional)
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Recomendado: 400x200px (2:1) | Máx: 1MB
                  </p>
                  
                  {mobileBannerFilePreview ? (
                    <div className="space-y-2">
                      <div className="relative inline-block">
                        <img
                          src={mobileBannerFilePreview}
                          alt="Preview Mobile"
                          className="h-24 rounded-lg border object-cover"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isCompressingMobile}
                          onClick={() => document.getElementById("mobile-banner-image-input")?.click()}
                        >
                          {isCompressingMobile ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <RefreshCw className="h-3 w-3 mr-1" />}
                          Trocar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            setMobileBannerFile(null);
                            setMobileBannerFilePreview(null);
                          }}
                        >
                          <X className="h-3 w-3 mr-1" />
                          Remover
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="border-2 border-dashed border-blue-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-500 transition-colors"
                      onClick={() => document.getElementById("mobile-banner-image-input")?.click()}
                    >
                      {isCompressingMobile ? (
                        <Loader2 className="h-6 w-6 mx-auto text-muted-foreground animate-spin" />
                      ) : (
                        <ImageIcon className="h-6 w-6 mx-auto text-muted-foreground" />
                      )}
                      <p className="text-xs text-muted-foreground mt-2">
                        Clique para selecionar
                      </p>
                    </div>
                  )}
                  <input
                    id="mobile-banner-image-input"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleMobileFileChange(e.target.files?.[0] || null)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="display_order">Ordem de exibição</Label>
                  <Input
                    id="display_order"
                    type="number"
                    min={0}
                    value={formData.display_order}
                    onChange={(e) => setFormData(prev => ({ ...prev, display_order: Number(e.target.value) }))}
                  />
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <Switch
                    id="is_active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_active: checked }))}
                  />
                  <Label htmlFor="is_active">Ativo</Label>
                </div>
              </div>

              {/* Date range toggle */}
              <div className="flex items-center gap-2">
                <Switch
                  id="has_date_range"
                  checked={hasDateRange}
                  onCheckedChange={setHasDateRange}
                />
                <Label htmlFor="has_date_range" className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Definir período de exibição
                </Label>
              </div>

              {hasDateRange && (
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                  <div>
                    <Label htmlFor="start_date">Data início</Label>
                    <Input
                      id="start_date"
                      type="datetime-local"
                      value={formData.start_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="end_date">Data fim</Label>
                    <Input
                      id="end_date"
                      type="datetime-local"
                      value={formData.end_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                    />
                  </div>
                </div>
              )}

              {/* Geo-targeting section */}
              <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
                <Label className="text-base font-medium flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Segmentação Geográfica
                </Label>
                <RadioGroup value={targetType} onValueChange={setTargetType} className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="all" id="target-all" />
                    <Label htmlFor="target-all" className="flex items-center gap-2 font-normal cursor-pointer">
                      <Globe className="h-4 w-4 text-muted-foreground" />
                      Geral (todos veem)
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="state" id="target-state" />
                    <Label htmlFor="target-state" className="flex items-center gap-2 font-normal cursor-pointer">
                      <Map className="h-4 w-4 text-muted-foreground" />
                      Por Estado
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="city" id="target-city" />
                    <Label htmlFor="target-city" className="flex items-center gap-2 font-normal cursor-pointer">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      Por Cidade
                    </Label>
                  </div>
                </RadioGroup>

                {/* State selector */}
                {targetType === "state" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm text-muted-foreground">
                        Selecione os estados ({selectedStates.length} selecionados)
                      </Label>
                      {selectedStates.length > 0 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedStates([])}
                          className="h-auto py-1 px-2 text-xs"
                        >
                          Limpar
                        </Button>
                      )}
                    </div>
                    <ScrollArea className="h-48 border rounded-md p-3">
                      <div className="space-y-2">
                        {BRAZILIAN_STATES.map((state) => (
                          <div key={state.value} className="flex items-center space-x-2">
                            <Checkbox
                              id={`state-${state.value}`}
                              checked={selectedStates.includes(state.value)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedStates((prev) => [...prev, state.value]);
                                } else {
                                  setSelectedStates((prev) => prev.filter((s) => s !== state.value));
                                }
                              }}
                            />
                            <Label
                              htmlFor={`state-${state.value}`}
                              className="text-sm font-normal cursor-pointer"
                            >
                              {state.label} ({state.value})
                            </Label>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                )}

                {/* City selector */}
                {targetType === "city" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm text-muted-foreground">
                        Selecione as cidades ({selectedCities.length} selecionadas)
                      </Label>
                      {selectedCities.length > 0 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedCities([])}
                          className="h-auto py-1 px-2 text-xs"
                        >
                          Limpar
                        </Button>
                      )}
                    </div>
                    <ScrollArea className="h-48 border rounded-md p-3">
                      {cities.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          Nenhuma cidade cadastrada
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {cities.map((city) => (
                            <div key={city.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`city-${city.slug}`}
                                checked={selectedCities.includes(city.slug)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    setSelectedCities((prev) => [...prev, city.slug]);
                                  } else {
                                    setSelectedCities((prev) => prev.filter((c) => c !== city.slug));
                                  }
                                }}
                              />
                              <Label
                                htmlFor={`city-${city.slug}`}
                                className="text-sm font-normal cursor-pointer"
                              >
                                {city.name} {city.state && `(${city.state})`}
                              </Label>
                            </div>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedBanner(null)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={saveMutation.isPending || isCompressing || (!bannerFile && !selectedBanner?.image_url)}
                >
                  {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Salvar
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Banners list */}
      <div className="grid gap-4">
        {isLoading ? (
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground">
              Carregando...
            </CardContent>
          </Card>
        ) : banners?.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground">
              Nenhum banner em destaque cadastrado
            </CardContent>
          </Card>
        ) : (
          banners?.map((banner) => (
            <Card key={banner.id}>
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <img
                    src={banner.image_url}
                    alt={banner.title}
                    className="h-20 w-36 object-cover rounded-lg border"
                  />
                  <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-medium truncate">{banner.title}</h3>
                      {getStatusBadge(banner)}
                      {/* Geo-targeting badges */}
                      {banner.target_type === "state" && banner.target_states && banner.target_states.length > 0 && (
                        <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50">
                          <Map className="h-3 w-3 mr-1" />
                          {banner.target_states.length} estado(s)
                        </Badge>
                      )}
                      {banner.target_type === "city" && banner.target_cities && banner.target_cities.length > 0 && (
                        <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                          <MapPin className="h-3 w-3 mr-1" />
                          {banner.target_cities.length} cidade(s)
                        </Badge>
                      )}
                      {(!banner.target_type || banner.target_type === "all") && (
                        <Badge variant="outline" className="text-muted-foreground">
                          <Globe className="h-3 w-3 mr-1" />
                          Geral
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {banner.link_url || "Sem link"}
                    </p>
                    {banner.has_date_range && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <Calendar className="h-3 w-3" />
                        {banner.start_date && new Date(banner.start_date).toLocaleDateString("pt-BR")}
                        {" - "}
                        {banner.end_date && new Date(banner.end_date).toLocaleDateString("pt-BR")}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">#{banner.display_order}</Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setSelectedBanner(banner)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => {
                        if (confirm("Excluir este banner?")) {
                          deleteMutation.mutate(banner.id);
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
