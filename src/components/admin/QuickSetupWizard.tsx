import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { MapPin, Truck, Package, Sparkles, ArrowRight, ArrowLeft, Loader2, Check, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

interface QuickSetupWizardProps {
  open: boolean;
  onComplete: () => void;
  storeId: string;
  storeSlug: string;
}

interface LocationData {
  cep: string;
  city: string;
  state: string;
  street: string;
  neighborhood: string;
}

type DeliveryOption = "delivery" | "pickup" | "both";

export function QuickSetupWizard({ open, onComplete, storeId, storeSlug }: QuickSetupWizardProps) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  
  // Step 1 - Location
  const [location, setLocation] = useState<LocationData>({
    cep: "",
    city: "",
    state: "",
    street: "",
    neighborhood: "",
  });
  const [isFetchingCep, setIsFetchingCep] = useState(false);
  
  // Step 2 - Delivery
  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>("delivery");
  const [defaultDeliveryFee, setDefaultDeliveryFee] = useState("10");
  
  // Step 3 - First Product
  const [product, setProduct] = useState({
    name: "",
    price: "",
  });

  const totalSteps = 4;
  const progress = (step / totalSteps) * 100;

  const fetchCep = async () => {
    if (location.cep.length < 8) return;
    
    setIsFetchingCep(true);
    try {
      const cleanCep = location.cep.replace(/\D/g, "");
      const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await response.json();
      
      if (data.erro) {
        toast.error("CEP não encontrado");
        return;
      }
      
      setLocation({
        cep: cleanCep,
        city: data.localidade,
        state: data.uf,
        street: data.logradouro || "",
        neighborhood: data.bairro || "",
      });
    } catch {
      toast.error("Erro ao buscar CEP");
    } finally {
      setIsFetchingCep(false);
    }
  };

  const handleNext = async () => {
    if (step === 1) {
      // Save location
      if (!location.city || !location.cep) {
        toast.error("Preencha o CEP para continuar");
        return;
      }
      
      setIsLoading(true);
      try {
        const { error } = await supabase
          .from("stores")
          .update({
            zip_code: location.cep,
            city: location.city,
            state: location.state,
            street: location.street,
            neighborhood: location.neighborhood,
          })
          .eq("id", storeId);
        
        if (error) throw error;
        queryClient.invalidateQueries({ queryKey: ["store-setup-status"] });
        setStep(2);
      } catch {
        toast.error("Erro ao salvar localização");
      } finally {
        setIsLoading(false);
      }
    } else if (step === 2) {
      // Save delivery config
      setIsLoading(true);
      try {
        const updates: Record<string, unknown> = {
          pickup_enabled: deliveryOption === "pickup" || deliveryOption === "both",
        };
        
        if (deliveryOption === "delivery" || deliveryOption === "both") {
          updates.default_shipping_fee = parseFloat(defaultDeliveryFee) || 10;
          
          // Create a default delivery zone
          await supabase
            .from("delivery_zones")
            .insert({
              store_id: storeId,
              km_start: 0,
              km_end: 10,
              price: parseFloat(defaultDeliveryFee) || 10,
            });
        }
        
        await supabase
          .from("stores")
          .update(updates)
          .eq("id", storeId);
        
        queryClient.invalidateQueries({ queryKey: ["store-setup-status"] });
        setStep(3);
      } catch {
        toast.error("Erro ao salvar configuração de entrega");
      } finally {
        setIsLoading(false);
      }
    } else if (step === 3) {
      // Save first product (optional)
      if (product.name && product.price) {
        setIsLoading(true);
        try {
          const { error } = await supabase
            .from("products")
            .insert({
              store_id: storeId,
              name: product.name,
              current_price: parseFloat(product.price),
              is_active: true,
            });
          
          if (error) throw error;
          queryClient.invalidateQueries({ queryKey: ["store-setup-status"] });
        } catch {
          toast.error("Erro ao criar produto");
        } finally {
          setIsLoading(false);
        }
      }
      setStep(4);
    } else if (step === 4) {
      onComplete();
    }
  };

  const handleSkip = () => {
    if (step < 4) {
      setStep(step + 1);
    } else {
      onComplete();
    }
  };

  const copyStoreLink = () => {
    const link = `${window.location.origin}/store/${storeSlug}`;
    navigator.clipboard.writeText(link);
    toast.success("Link copiado!");
  };

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-primary mb-4">
              <div className="p-2.5 rounded-xl bg-primary/10">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">Onde fica sua loja?</h3>
                <p className="text-sm text-muted-foreground">
                  Isso ajuda clientes a encontrar você no marketplace
                </p>
              </div>
            </div>
            
            <div className="space-y-3">
              <div>
                <Label htmlFor="cep">CEP</Label>
                <div className="flex gap-2">
                  <Input
                    id="cep"
                    placeholder="00000-000"
                    value={location.cep}
                    onChange={(e) => setLocation({ ...location, cep: e.target.value })}
                    maxLength={9}
                  />
                  <Button 
                    variant="outline" 
                    onClick={fetchCep}
                    disabled={isFetchingCep || location.cep.length < 8}
                    className="shadow-sm hover:shadow-md transition-all"
                  >
                    {isFetchingCep ? <Loader2 className="h-4 w-4 animate-spin" /> : "Buscar"}
                  </Button>
                </div>
              </div>
              
              {location.city && (
                <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 flex items-center gap-2">
                  <div className="p-1 rounded-full bg-green-500/10">
                    <Check className="h-4 w-4 text-green-600" />
                  </div>
                  <span className="text-sm font-medium text-green-700 dark:text-green-400">
                    {location.city}, {location.state}
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      
      case 2:
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-primary mb-4">
              <div className="p-2.5 rounded-xl bg-primary/10">
                <Truck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">Como você entrega?</h3>
                <p className="text-sm text-muted-foreground">
                  Você pode ajustar depois nas configurações
                </p>
              </div>
            </div>
            
            <RadioGroup value={deliveryOption} onValueChange={(v) => setDeliveryOption(v as DeliveryOption)}>
              <div className="space-y-2">
                <Label className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-primary/5">
                  <RadioGroupItem value="delivery" />
                  <div className="flex-1">
                    <span className="font-medium">Entrega própria</span>
                    <p className="text-xs text-muted-foreground">Você entrega na casa do cliente</p>
                  </div>
                </Label>
                <Label className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-primary/5">
                  <RadioGroupItem value="pickup" />
                  <div className="flex-1">
                    <span className="font-medium">Somente retirada</span>
                    <p className="text-xs text-muted-foreground">Cliente retira na sua loja</p>
                  </div>
                </Label>
                <Label className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-primary/5">
                  <RadioGroupItem value="both" />
                  <div className="flex-1">
                    <span className="font-medium">Entrega e retirada</span>
                    <p className="text-xs text-muted-foreground">Ofereça ambas opções</p>
                  </div>
                </Label>
              </div>
            </RadioGroup>
            
            {(deliveryOption === "delivery" || deliveryOption === "both") && (
              <div className="pt-2">
                <Label htmlFor="fee">Taxa de entrega padrão (R$)</Label>
                <Input
                  id="fee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={defaultDeliveryFee}
                  onChange={(e) => setDefaultDeliveryFee(e.target.value)}
                  placeholder="10.00"
                />
              </div>
            )}
          </div>
        );
      
      case 3:
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-primary mb-4">
              <div className="p-2.5 rounded-xl bg-primary/10">
                <Package className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">Adicione seu primeiro produto</h3>
                <p className="text-sm text-muted-foreground">
                  Você pode pular e adicionar depois
                </p>
              </div>
            </div>
            
            <div className="space-y-3">
              <div>
                <Label htmlFor="productName">Nome do produto</Label>
                <Input
                  id="productName"
                  placeholder="Ex: Hambúrguer Artesanal"
                  value={product.name}
                  onChange={(e) => setProduct({ ...product, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="productPrice">Preço (R$)</Label>
                <Input
                  id="productPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="29.90"
                  value={product.price}
                  onChange={(e) => setProduct({ ...product, price: e.target.value })}
                />
              </div>
            </div>
            
            <p className="text-xs text-muted-foreground">
              💡 Dica: Você pode adicionar fotos e descrição completa depois em Produtos
            </p>
          </div>
        );
      
      case 4:
        return (
          <div className="space-y-4 text-center">
            <div className="flex justify-center mb-4">
              <div className="p-4 rounded-xl bg-green-100 dark:bg-green-950/50">
                <Sparkles className="h-8 w-8 text-green-600" />
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold text-lg">Sua loja está pronta!</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Compartilhe o link com seus clientes para começar a vender
              </p>
            </div>
            
            <div className="p-4 rounded-lg bg-muted/50 border">
              <p className="text-sm font-mono break-all mb-3">
                {window.location.origin}/store/{storeSlug}
              </p>
              <div className="flex gap-2 justify-center">
                <Button variant="outline" size="sm" onClick={copyStoreLink} className="shadow-sm hover:shadow-md transition-all">
                  Copiar Link
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => window.open(`/store/${storeSlug}`, "_blank")}
                  className="shadow-sm hover:shadow-md transition-all"
                >
                  <ExternalLink className="h-4 w-4 mr-1" />
                  Visualizar
                </Button>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="flex items-center justify-between mb-2">
            <DialogTitle className="text-base text-muted-foreground">
              Configuração Rápida
            </DialogTitle>
            <span className="text-sm text-muted-foreground">
              Etapa {step} de {totalSteps}
            </span>
          </div>
          <Progress value={progress} className="h-1.5" />
        </DialogHeader>
        
        <div className="py-4">
          {renderStepContent()}
        </div>
        
        <div className="flex justify-between pt-2">
          {step > 1 && step < 4 ? (
            <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={isLoading}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Voltar
            </Button>
          ) : (
            <div />
          )}
          
          <div className="flex gap-2">
            {step === 3 && (
              <Button variant="ghost" onClick={handleSkip}>
                Pular
              </Button>
            )}
            <Button onClick={handleNext} disabled={isLoading} className="shadow-sm hover:shadow-md transition-all">
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
              ) : null}
              {step === 4 ? "Começar a Vender" : "Próximo"}
              {step !== 4 && <ArrowRight className="h-4 w-4 ml-1" />}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
