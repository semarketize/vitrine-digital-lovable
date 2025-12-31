import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { 
  Store, Package, Wrench, ArrowRight, ArrowLeft, MapPin, Phone, 
  CheckCircle2, Sparkles, Info
} from "lucide-react";
import { useMarketplaceProfile } from "@/hooks/useMarketplaceProfile";
import { SegmentSelector } from "@/components/shared/SegmentSelector";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface MarketplaceOnboardingWizardProps {
  userId?: string;
}

export function MarketplaceOnboardingWizard({ userId }: MarketplaceOnboardingWizardProps) {
  const { createProfile, isCreatingProfile } = useMarketplaceProfile(userId);
  
  const [step, setStep] = useState(1);
  const [zipCode, setZipCode] = useState("");
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  const [prefilled, setPrefilled] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "",
    business_type: "product" as "product" | "service" | "both",
    business_segment: "",
    city: "",
    state: "",
    whatsapp: "",
    description: "",
  });

  // Fetch existing store data to pre-fill
  const { data: storeData } = useQuery({
    queryKey: ["store-for-prefill", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("name, city, state, zip_code, whatsapp, business_segment")
        .eq("user_id", userId!)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
  });

  // Pre-fill from store data when available
  useEffect(() => {
    if (storeData && !prefilled) {
      setFormData(f => ({
        ...f,
        name: storeData.name || f.name,
        city: storeData.city || f.city,
        state: storeData.state || f.state,
        whatsapp: storeData.whatsapp || f.whatsapp,
        business_segment: storeData.business_segment || f.business_segment,
      }));
      if (storeData.zip_code) {
        setZipCode(storeData.zip_code);
      }
      setPrefilled(true);
    }
  }, [storeData, prefilled]);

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

  const handleNext = () => {
    if (step === 1 && !formData.name) {
      toast.error("Digite o nome do seu negócio");
      return;
    }
    if (step === 1 && !formData.business_segment) {
      toast.error("Selecione o segmento do seu negócio");
      return;
    }
    if (step === 2 && !formData.city) {
      toast.error("Digite a cidade do seu negócio");
      return;
    }
    setStep(s => s + 1);
  };

  const handleBack = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    try {
      // Generate slug from name
      const slug = formData.name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");

      await createProfile({
        name: formData.name,
        slug: slug + "-" + Date.now().toString(36),
        business_type: formData.business_type,
        business_segment: formData.business_segment || null,
        city: formData.city,
        state: formData.state || null,
        whatsapp: formData.whatsapp || null,
        description: formData.description || null,
        zip_code: zipCode.replace(/\D/g, "") || null,
        // Se dados foram pré-preenchidos da loja, ativar sincronização
        use_store_data: prefilled,
      });
    } catch (error) {
      // Error handled in hook
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <Store className="w-7 h-7 text-primary" />
          </div>
          <CardTitle className="text-2xl">Criar seu Perfil no Marketplace</CardTitle>
          <CardDescription>
            Configure seu negócio para aparecer no Vitrine Digital
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6">
          {/* Pre-fill notice */}
          {prefilled && step === 1 && (
            <div className="flex items-start gap-2 p-3 bg-primary/5 border border-primary/20 rounded-lg mb-6">
              <Info className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              <p className="text-sm text-muted-foreground">
                Importamos os dados da sua vitrine. Você pode editar se preferir.
              </p>
            </div>
          )}

          {/* Progress */}
          <div className="flex items-center justify-center gap-2 mb-8">
            {[1, 2, 3].map(s => (
              <div
                key={s}
                className={`w-3 h-3 rounded-full transition-colors ${
                  s === step ? "bg-primary" : s < step ? "bg-primary/50" : "bg-muted"
                }`}
              />
            ))}
          </div>

          {/* Step 1: Basic Info */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Nome do Negócio *</Label>
                <Input
                  id="name"
                  placeholder="Ex: Salão da Maria"
                  value={formData.name}
                  onChange={e => setFormData(f => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div className="space-y-3">
                <Label>Tipo de Negócio *</Label>
                <RadioGroup
                  value={formData.business_type}
                  onValueChange={(v) => setFormData(f => ({ ...f, business_type: v as any }))}
                  className="grid grid-cols-1 gap-3"
                >
                  <Label
                    htmlFor="type-product"
                    className={`flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                      formData.business_type === "product" ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                    }`}
                  >
                    <RadioGroupItem value="product" id="type-product" />
                    <Package className="w-5 h-5 text-primary" />
                    <div>
                      <p className="font-medium">Produtos</p>
                      <p className="text-sm text-muted-foreground">Vendo produtos físicos ou digitais</p>
                    </div>
                  </Label>

                  <Label
                    htmlFor="type-service"
                    className={`flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                      formData.business_type === "service" ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                    }`}
                  >
                    <RadioGroupItem value="service" id="type-service" />
                    <Wrench className="w-5 h-5 text-primary" />
                    <div>
                      <p className="font-medium">Serviços</p>
                      <p className="text-sm text-muted-foreground">Ofereço serviços e atendimentos</p>
                    </div>
                  </Label>

                  <Label
                    htmlFor="type-both"
                    className={`flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                      formData.business_type === "both" ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                    }`}
                  >
                    <RadioGroupItem value="both" id="type-both" />
                    <Sparkles className="w-5 h-5 text-primary" />
                    <div>
                      <p className="font-medium">Ambos</p>
                      <p className="text-sm text-muted-foreground">Produtos e serviços</p>
                    </div>
                  </Label>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label>Segmento *</Label>
                <SegmentSelector
                  value={formData.business_segment}
                  onChange={(value) => setFormData(f => ({ ...f, business_segment: value }))}
                  required
                  showLabels={false}
                />
              </div>
            </div>
          )}

          {/* Step 2: Location */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                <MapPin className="w-5 h-5 text-primary" />
                <div>
                  <p className="font-medium">Localização</p>
                  <p className="text-sm text-muted-foreground">Onde seu negócio está localizado?</p>
                </div>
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
                <p className="text-xs text-muted-foreground">
                  Digite o CEP para preencher cidade e estado automaticamente
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="city">Cidade *</Label>
                  <Input
                    id="city"
                    placeholder="Ex: São Paulo"
                    value={formData.city}
                    onChange={e => setFormData(f => ({ ...f, city: e.target.value }))}
                    disabled={isLoadingCep}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">Estado</Label>
                  <Input
                    id="state"
                    placeholder="SP"
                    maxLength={2}
                    value={formData.state}
                    onChange={e => setFormData(f => ({ ...f, state: e.target.value.toUpperCase() }))}
                    disabled={isLoadingCep}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="whatsapp">WhatsApp (opcional)</Label>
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
                <p className="text-xs text-muted-foreground">
                  Clientes poderão entrar em contato diretamente
                </p>
              </div>
            </div>
          )}

          {/* Step 3: Description */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                <div>
                  <p className="font-medium">Quase lá!</p>
                  <p className="text-sm text-muted-foreground">Adicione uma descrição para seu negócio</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição (opcional)</Label>
                <Textarea
                  id="description"
                  placeholder="Conte um pouco sobre seu negócio, o que você oferece, diferenciais..."
                  rows={4}
                  value={formData.description}
                  onChange={e => setFormData(f => ({ ...f, description: e.target.value }))}
                />
              </div>

              {/* Summary */}
              <div className="p-4 bg-primary/5 rounded-lg space-y-2">
                <p className="font-medium text-sm">Resumo:</p>
                <div className="text-sm space-y-1">
                  <p><strong>Nome:</strong> {formData.name}</p>
                  <p><strong>Tipo:</strong> {formData.business_type === 'product' ? 'Produtos' : formData.business_type === 'service' ? 'Serviços' : 'Produtos e Serviços'}</p>
                  {formData.business_segment && <p><strong>Segmento:</strong> {formData.business_segment}</p>}
                  <p><strong>Localização:</strong> {formData.city}{formData.state ? `, ${formData.state}` : ''}</p>
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8">
            {step > 1 ? (
              <Button variant="outline" onClick={handleBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <Button onClick={handleNext}>
                Continuar
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={isCreatingProfile}>
                {isCreatingProfile ? "Criando..." : "Criar Perfil"}
                <CheckCircle2 className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
